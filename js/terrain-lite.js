// Light terrain path for budget and mid-range phones, and the safety net when a GPU driver rejects the full clipmap shader.
//  - CpuTerrain: nested height rings built on the CPU (no vertex texture fetch, no instancing), one small mesh per ring, cut to the view, 20-35 k triangles.
//  - liteMaterial: straight-line splat shader. No arrays, no dynamic indexing, constant layer numbers, one branch per layer.
//  - basicMaterial: stock MeshStandardMaterial with a baked colour map. Uses no custom GLSL at all.
import * as THREE from 'three';
import { LOOK } from './terrain-shader.js';

const Q = 64, V = Q + 1, NV = V * V, SEC = 16, RING = (Q * Q - Q * Q / 4) * 6, FULL = Q * Q * 6;
// One index buffer serves every ring and is never rewritten. A ring has a 32x32 hole that sits in one of four places (grid snapping); its cells are
// sorted into 16 compass sectors and the list is stored twice in a row, so any run of neighbouring sectors is a single draw range.
function sharedIndex() { const I = new Uint16Array(FULL + RING * 8), from = [], box = []; let p = 0; const cell = (i, j) => { const a = j * V + i, b = a + 1, c = a + V, d = c + 1; if (i + j & 1) { I[p++] = a; I[p++] = c; I[p++] = b; I[p++] = b; I[p++] = c; I[p++] = d; } else { I[p++] = a; I[p++] = c; I[p++] = d; I[p++] = a; I[p++] = d; I[p++] = b; } };
  for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) cell(i, j);
  for (let h = 0; h < 4; h++) { const x0 = 16 + (h & 1), z0 = 16 + (h >> 1), S = Array.from({ length: SEC }, () => []); for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) if (!(i >= x0 && i < x0 + 32 && j >= z0 && j < z0 + 32)) S[Math.floor((Math.atan2(j - 31.5, i - 31.5) / (2 * Math.PI) + 1) * SEC) % SEC].push([i, j]);
    from[h] = []; box[h] = S.map(c => [Math.min(...c.map(q => q[0])) - 32, Math.min(...c.map(q => q[1])) - 32, Math.max(...c.map(q => q[0])) - 31, Math.max(...c.map(q => q[1])) - 31]); for (let r = 0; r < SEC * 2; r++) { from[h].push(p); for (const c of S[r % SEC]) cell(c[0], c[1]); } from[h].push(p); }
  return { attr: new THREE.BufferAttribute(I, 1), from, box }; }
export class CpuTerrain {
  // height(x,z): visible surface. coarse(x,z): horizon height field beyond the playable map. Each ring is its own small mesh, so moving
  // uploads only the rings that changed, near rings are drawn first, and rings are cut down to the sectors in view.
  constructor(height, coarse, d0 = .25, levels = 10) {
    this.height = height; this.coarse = coarse; this.d = Array.from({ length: levels }, (_, k) => d0 * 2 ** k); this.cx = new Float64Array(levels).fill(NaN); this.cz = new Float64Array(levels).fill(NaN); this.hole = new Int32Array(levels); this.wantNormals = false; this.frame = 0; this.ix = sharedIndex(); this.group = new THREE.Group(); this.group.name = 'terrain-rings';
    this.R = this.d.map(() => { const g = new THREE.BufferGeometry(), P = new Float32Array(NV * 3), O = new Float32Array(NV * 3), N = new Float32Array(NV * 3), T = new Float32Array(NV * 2), at = (a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); return b; }; for (let i = 0; i < NV; i++) N[i * 3 + 1] = 1; const r = { g, P, O, N, T, lo: 0, hi: 0, aP: at(P, 3), aO: at(O, 3), aN: at(N, 3), aT: at(T, 2) };
      g.setAttribute('position', r.aP); g.setAttribute('aOuter', r.aO); g.setAttribute('normal', r.aN); g.setAttribute('uv', r.aT); g.setIndex(this.ix.attr); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.setDrawRange(0, FULL); r.mesh = new THREE.Mesh(g); r.mesh.frustumCulled = false; r.mesh.receiveShadow = true; r.mesh.castShadow = false; r.mesh.renderOrder = -3; r.mesh.matrixAutoUpdate = false; this.group.add(r.mesh); return r; });
  }
  set material(m) { this._m = m; this.group.material = m; for (const r of this.R) r.mesh.material = m; }
  get material() { return this._m; }
  fill(k) { const d = this.d[k], r = this.R[k], P = r.P, O = r.O, x0 = this.cx[k] - 32 * d, z0 = this.cz[k] - 32 * d, H = this.height, C = this.coarse; let p = 0, lo = 1e9, hi = -1e9;
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++, p += 3) { const x = x0 + i * d, z = z0 + j * d, h = H(x, z); P[p] = x; P[p + 1] = h; P[p + 2] = z; if (h < lo) lo = h; if (h > hi) hi = h; const m = Math.max(Math.abs(x), Math.abs(z)); if (m > 985) { O[p] = (C(x + 24, z) - C(x - 24, z)) / 48; O[p + 1] = (C(x, z + 24) - C(x, z - 24)) / 48; O[p + 2] = Math.min(1, (m - 985) / 30); r.outer = true; } else if (O[p + 2]) { O[p] = O[p + 1] = O[p + 2] = 0; r.outer = true; } } r.lo = lo; r.hi = hi;
    if (this.wantNormals) { const N = r.N, T = r.T; for (let t = 0; t < NV; t++) { T[t * 2] = P[t * 3] / 2048 + .5; T[t * 2 + 1] = P[t * 3 + 2] / 2048 + .5; } for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) { const q = (j * V + i) * 3, l = i ? q - 3 : q, e = i < Q ? q + 3 : q, u = j ? q - V * 3 : q, v = j < Q ? q + V * 3 : q, sx = (P[e + 1] - P[l + 1]) / (P[e] - P[l]), sz = (P[v + 1] - P[u + 1]) / (P[v + 2] - P[u + 2]), m = 1 / Math.hypot(sx, 1, sz); N[q] = -sx * m; N[q + 1] = m; N[q + 2] = -sz * m; } }
  }
  // Weld level k to the next coarser ring: shared border vertices take the coarse ring's exact height, and the in-between vertices
  // collapse onto a shared one. No gap and no T-junction is left for the sky to show through.
  weld(k) { const P = this.R[k].P, C = this.R[k + 1].P, d = this.d[k], D = this.d[k + 1], ox = Math.round((this.cx[k] - this.cx[k + 1]) / D) + 16, oz = Math.round((this.cz[k] - this.cz[k + 1]) / D) + 16, x0 = this.cx[k] - 32 * d, z0 = this.cz[k] - 32 * d;
    const set = (i, j) => { const q = (j * V + i) * 3; i &= ~1; j &= ~1; P[q] = x0 + i * d; P[q + 2] = z0 + j * d; P[q + 1] = C[((oz + (j >> 1)) * V + ox + (i >> 1)) * 3 + 1]; };
    for (let t = 0; t <= Q; t++) { set(t, 0); set(t, Q); set(0, t); set(Q, t); } }
  update(x, z, rutsChanged, frustum) { const L = this.d.length, mv = []; for (let k = 0; k < L; k++) { const s = this.d[k] * 2, cx = Math.floor(x / s) * s, cz = Math.floor(z / s) * s; if (cx !== this.cx[k] || cz !== this.cz[k]) { this.cx[k] = cx; this.cz[k] = cz; mv[k] = 1; } }
    if (mv[0]) mv[1] = mv[2] = 1; if (mv[2] === 1 && this.cx2 !== this.cx[2] + this.cz[2] * 1e4) { this.cx2 = this.cx[2] + this.cz[2] * 1e4; mv[3] = mv[4] = mv[5] = 1; } if (rutsChanged && (++this.frame & 1)) mv[0] = mv[1] = 1;
    for (let k = 0; k < L; k++) if (mv[k]) this.fill(k); for (let k = L - 2; k >= 0; k--) if (mv[k] || mv[k + 1]) { this.weld(k); mv[k] = mv[k] || 2; }
    for (let k = 0; k < L; k++) if (mv[k]) { const r = this.R[k]; r.aP.needsUpdate = true; if (r.outer) { r.outer = false; r.aO.needsUpdate = true; } if (this.wantNormals) r.aN.needsUpdate = r.aT.needsUpdate = true; }
    for (let k = 1; k < L; k++) this.hole[k] = Math.round((this.cx[k - 1] - this.cx[k]) / this.d[k]) + Math.round((this.cz[k - 1] - this.cz[k]) / this.d[k]) * 2;
    this.cull(frustum); }
  // keep the shortest run of sectors that covers everything in view
  cull(fr) { const see = this._see ||= new Uint8Array(SEC), pl = fr?.planes; let tris = FULL / 3; for (let k = 1; k < this.d.length; k++) { const r = this.R[k], F = this.ix.from[this.hole[k]], B = this.ix.box[this.hole[k]], d = this.d[k], cx = this.cx[k], cz = this.cz[k], lo = Math.min(r.lo, this.R[k + 1]?.lo ?? r.lo) - 1, hi = Math.max(r.hi, this.R[k + 1]?.hi ?? r.hi) + 1; let n = 0;
      for (let s = 0; s < SEC; s++) { let v = 1; if (pl) { const b = B[s], x0 = cx + (b[0] - 1) * d, z0 = cz + (b[1] - 1) * d, x1 = cx + (b[2] + 1) * d, z1 = cz + (b[3] + 1) * d; for (let i = 0; i < 4 && v; i++) { const N = pl[i].normal; if (N.x * (N.x > 0 ? x1 : x0) + N.y * (N.y > 0 ? hi : lo) + N.z * (N.z > 0 ? z1 : z0) + pl[i].constant < 0) v = 0; } } see[s] = v; n += v; }
      if (!n) { r.mesh.visible = false; continue; } r.mesh.visible = true; if (n === SEC) { r.g.setDrawRange(F[0], F[SEC] - F[0]); tris += RING / 3; continue; }
      let best = 0, at = 0, run = 0; for (let s = 0; s < SEC * 2; s++) { if (see[s % SEC]) run = 0; else if (++run > best) { best = run; at = s; } } const a = (at + 1) % SEC, m = SEC - best; r.g.setDrawRange(F[a], F[a + m] - F[a]); tris += (F[a + m] - F[a]) / 3; } this.tris = tris; }
  refresh() { this.cx.fill(NaN); this.cx2 = NaN; for (const r of this.R) r.outer = true; }
}

const f = v => { const s = String(+v.toFixed(4)); return s.includes('.') ? s : s + '.'; };
const TONE = ['.80,.84,.86', '1.02,.93,.74', '.92,.95,1.', '1.,1.,1.', '.96,.98,1.', '.84,.83,.83', '.88,.98,1.08', '.93,.98,1.04', '1.,.97,.97', '1.,1.,1.', '1.30,1.36,1.42', '1.28,1.34,1.42'], SAT = [.62, .86, .74, .8, .8, .8, .84, .84, .9, 1, .3, .3];
// one unrolled block per layer: skipped unless the layer is present here
const block = i => { const [tile, ro, ns, po, sp] = LOOK[i], rock = i === 5 || i === 6 || i === 10; return `
  if( w${i} > .045 ){ highp vec2 uv = ${rock ? 'quv' : 'P.zx'} * ${f(1 / tile)}; vec2 gx = ${rock ? 'qgx' : 'px'} * ${f(1 / tile)}, gy = ${rock ? 'qgy' : 'py'} * ${f(1 / tile)};
    vec3 a = textureGrad( tAlb, vec3( uv, ${i}. ), gx, gy ).rgb, n = textureGrad( tNrm, vec3( uv, ${i}. ), gx, gy ).xyz;
    a = mix( a, textureGrad( tAlb, vec3( uv.yx * .2253 + .37, ${i}. ), gx.yx * .2253, gy.yx * .2253 ).rgb, ${i === 8 ? '.55 * farK' : '.28 + .52 * farK'} );
    ${i === 6 ? 'a = strata( P.y, P.xz, a );' : ''} a *= vec3( ${TONE[i]} ); a = mix( vec3( dot( a, vec3( .3, .59, .11 ) ) ), a, ${f(SAT[i])} );
    float b = w${i} * w${i} * ( .12 + n.z ); vec2 q = vec2( n.x * 2. - 1., 1. - n.y * 2. ) * ${f(ns)} * b; ${rock ? 'g += mix( vec3( q.y, 0., q.x ), side.x > side.y ? vec3( 0., -q.y, q.x ) : vec3( q.x, -q.y, 0. ), sideK );' : 'g += vec3( q.y, 0., q.x );'}
    col += a * b; mh += n.z * b; rough += ${f(ro)} * b; poro += ${f(po)} * b; spec += ${f(sp)} * b; sum += b;${i === 3 ? ' mud = b;' : i === 9 ? ' snow = b;' : i === 7 || i === 8 || i === 11 ? ' sand += b;' : ''} }`; };

export const strataSrc = /* glsl */`vec3 strata( float y, vec2 p, vec3 c ){ float yy = y + 1.4 * ( nzS - .5 ) + p.x * .012 + p.y * .006, a = textureLod( tNoise, vec2( yy * .0068, .31 ), 0. ).g, b = textureLod( tNoise, vec2( yy * .043, .77 ), sLod ).r;
  vec3 t = mix( vec3( .60, .47, .42 ), vec3( 1.06, 1., .95 ), smoothstep( .34, .56, a ) ); t = mix( t, vec3( 1.22, 1.32, 1.38 ), smoothstep( .57, .66, a ) * .75 ); return c * t * ( .84 + .32 * smoothstep( .35, .65, b ) ); }`;
export const FRAG = /* glsl */`
uniform mediump sampler2DArray tAlb; uniform mediump sampler2DArray tNrm; uniform mediump sampler2DArray tMaps;
uniform mediump sampler2D tSlope; uniform mediump sampler2D tSun; uniform mediump sampler2D tS0; uniform mediump sampler2D tS1; uniform mediump sampler2D tNoise;
uniform highp vec4 uFocus; uniform float uWet;
uniform highp vec3 uTruck; uniform vec3 uTruckF;
// sky light that cannot get under the truck: a soft box in the truck's own axes
float drUnder( highp vec3 P ){ highp vec2 d = P.xz - uTruck.xz; if( dot( d, d ) > 13. ) return 1.; vec2 e = max( abs( vec2( dot( d, uTruckF.xy ), d.x * uTruckF.y - d.y * uTruckF.x ) ) - vec2( 1.25, .50 ), 0. ); return 1. - uTruckF.z * ( 1. - smoothstep( 0., 1.10, length( e ) ) ); }

varying highp vec3 vP; varying vec3 vOuter;
float gRough; float gAO; float gSun; float gSpec; float gGlint; vec3 gN; float sLod; float nzS;
${strataSrc}
void terrainSurface( out vec3 col ){
  highp vec3 P = vP; float dF = length( P.xz - uFocus.xy ), dist = length( cameraPosition - P ), outer = vOuter.z, inn = 1. - outer; highp vec2 muv = ( P.xz + 1025. ) / 2048.;
  vec4 nzA = texture( tNoise, P.xz * .0213 ), nzB = texture( tNoise, P.zx * .0037 + .21 ), nzC = texture( tNoise, P.xz * .131 ); nzS = nzA.r; sLod = max( 0., log2( dist / 30. ) );
  vec4 bs = texture( tSlope, muv ), s0 = texture( tS0, ( P.xz * 8. + .5 ) / 512. ), s1 = texture( tS1, ( P.xz * 2. + .5 ) / 512. );
  vec2 macro = mix( bs.xy, vOuter.xy, outer ); float f0 = uFocus.w * ( 1. - smoothstep( 22., 29., dF ) ), f1 = 1. - smoothstep( 88., 118., max( dF, uFocus.z * .7 ) ); vec4 nr = mix( s1, s0, f0 ); vec2 sl = mix( macro, nr.xy, f1 ); float rut = nr.z * f1, churn = clamp( nr.w * f1, 0., 1. ), sm = length( macro ), steep = length( sl );
  vec4 A0 = texture( tMaps, vec3( muv, 0. ) ), A1 = texture( tMaps, vec3( muv, 1. ) ), A2 = texture( tMaps, vec3( muv, 2. ) ), aux = texture( tMaps, vec3( muv, 3. ) );
  float earth = A0.r + A0.g + A0.b * .8, lat = abs( bs.w ), road = aux.g * inn, wheel = road * smoothstep( .50, .12, abs( lat - .87 + .16 * ( nzC.g - .5 ) ) + .30 * ( nzC.r - .5 ) ), crown = road * smoothstep( .5, .22, lat ) * smoothstep( .30, .55, nzC.r );
  float shed = A2.g * smoothstep( .75, 1.25, steep ) * f1 * ( 1. - smoothstep( 0., .08, churn ) );
  float w0 = A0.r * ( 1. - .7 * churn ), w1 = A0.g * ( 1. - .85 * churn ), w2 = A0.b, w3 = A0.a + churn * earth * 1.6 + wheel * earth * .7, w4 = A1.r + crown * .45 * earth, w5 = A1.g + smoothstep( .75, 1.15, sm ) * outer * ( 1. - A1.b ) * 2. + shed, w6 = A1.b, w7 = A1.a, w8 = A2.r, w9 = A2.g - shed, w10 = A2.b, w11 = A2.a;
  highp vec2 px = dFdx( P.zx ), py = dFdy( P.zx ), side = abs( sl ); float yx = dFdx( P.y ), yy = dFdy( P.y ), sideK = step( .8, steep * .5 + sm * .5 + .3 * ( nzC.g - .5 ) ); bool sx = side.x > side.y;
  highp vec2 quv = sideK > .5 ? ( sx ? vec2( P.z, -P.y ) : vec2( P.x, -P.y ) ) : P.zx; vec2 qgx = sideK > .5 ? vec2( sx ? px.x : px.y, -yx ) : px, qgy = sideK > .5 ? vec2( sx ? py.x : py.y, -yy ) : py;
  float farK = smoothstep( 9., 55., dist ), mh = 0., rough = 0., poro = 0., spec = 0., sum = 1e-4, mud = 0., snow = 0., sand = 0.; vec3 g = vec3( 0. ); col = vec3( 0. );
${Array.from({ length: 12 }, (_, i) => block(i)).join('')}
  float k = 1. / sum; col *= k; g *= k; mh *= k; rough *= k; poro *= k; spec *= k; mud *= k; snow *= k; sand *= k;
  float mv = ( nzA.r - .5 ) * .34 + ( nzB.r - .5 ) * .42 + ( aux.r - .5 ) * .55, hue = ( nzB.g - .5 ) * .5; col *= 1. + mv * ( 1. - .72 * snow ); col *= mix( vec3( 1. ), vec3( 1. + .22 * hue, 1., 1. - .30 * hue ), 1. - .6 * snow );
  float keep = smoothstep( 520., 200., dist ), dark = clamp( w10 + w11, 0., 1. ), verge = road * ( 1. - wheel ), rag = ( .45 + 1.1 * nzC.r ) * ( 1.15 - .45 * mh );
  col *= mix( vec3( 1. ), mix( vec3( 1.16, 1.13, 1.08 ), vec3( 1.42, 1.40, 1.36 ), dark ), verge * keep * rag * ( 1. - .8 * mud ) ); col *= 1. - wheel * keep * rag * ( .46 - .22 * snow - .08 * sand ); col = mix( col, vec3( .30, .265, .225 ) * ( .6 + .8 * mh ), snow * wheel * keep * .42 * smoothstep( .35, .6, nzC.g ) );
  if( dark > .3 && P.x < 0. ){ float cone = smoothstep( 125., 30., length( P.xz - vec2( -612., -335. ) ) ); col = mix( col, col * vec3( 1.75, 1.02, .80 ), dark * smoothstep( .60, .74, nzB.g + .22 * ( nzA.r - .5 ) + .16 * cone ) * .75 ); }
  float press = clamp( -rut * 5., 0., 1. ); col *= mix( vec3( 1. ), vec3( .70, .66, .62 ), churn * ( mud + .35 * sand ) ); col = mix( col, col * vec3( .80, .84, .90 ), snow * press * .8 ); col = mix( col, vec3( .30, .25, .20 ) * ( .7 + .6 * mh ), snow * churn * press * .5 );
  float wet = clamp( max( aux.a * inn, uWet * ( .55 + .45 * nzC.r ) ) + churn * mud * .45, 0., 1. ) * ( 1. - snow ), film = max( mud * smoothstep( .055, .12, -rut + .05 * ( nzC.g - .5 ) - .04 * mh ) * smoothstep( .3, .6, wet ), uWet * smoothstep( .62, .78, nzA.g * .55 + ( 1. - mh ) * .25 + press * .3 ) * smoothstep( .16, .05, steep ) * ( 1. - snow ) * ( 1. - sand * .6 ) );
  col *= mix( 1., .46, wet * poro ); rough = mix( rough, rough * .55, wet * .8 ); spec = mix( spec, 1., wet );
  float ice = aux.b * inn; if( ice > .02 ){ float drift = smoothstep( .47, .60, nzA.r * .6 + nzC.r * .25 + nzB.g * .2 - churn * .2 ), ck = smoothstep( .3, .7, ice ) * ( 1. - drift ); vec3 ic = mix( vec3( .022, .042, .050 ), vec3( .15, .19, .205 ), smoothstep( .35, .7, nzC.g ) * .55 ) + smoothstep( .93, .985, nzA.b ) * vec3( .34, .38, .40 ); col = mix( col, ic, ck ); rough = mix( rough, .14, ck ); spec = mix( spec, 1., ck ); g *= 1. - ck * .96; sl *= 1. - ck * .9; }
  gN = normalize( normalize( vec3( -sl.x, 1., -sl.y ) ) + g * mix( .95, .55, farK ) ); if( film > 0. ){ gN = normalize( mix( gN, vec3( 0., 1., 0. ), film ) ); col = mix( col, col * .55 + vec3( .012, .010, .007 ), film ); rough = mix( rough, .08, film ); spec = mix( spec, 1., film ); }
  gAO = ( .30 + .70 * mix( bs.z, 1., outer ) ) * mix( 1., .70 + .30 * smoothstep( .05, .6, mh ), .8 ) * ( 1. - .30 * press ); gRough = clamp( rough, .06, 1. ); gSpec = spec; gSun = mix( texture( tSun, muv ).r, 1., outer ); gGlint = 0.; gAO *= drUnder( P );
}
`;
export function liteMaterial(ctx, tex, U, patchFragment) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'terrain-lite'; const names = ['tAlb', 'tNrm', 'tMaps', 'tSlope', 'tSun', 'tS0', 'tS1', 'tNoise'];
  m.onBeforeCompile = s => { for (const k of names) s.uniforms[k] = { value: tex[k] }; s.uniforms.uFocus = U.uFocus; s.uniforms.uWet = ctx.uniforms.uWet; s.uniforms.uTruck = ctx.uniforms.uTruck; s.uniforms.uTruckF = ctx.uniforms.uTruckF; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOuter; varying highp vec3 vP; varying vec3 vOuter;').replace('#include <begin_vertex>', 'vec3 transformed = position; vP = position; vOuter = aOuter;'); s.fragmentShader = patchFragment(s.fragmentShader, FRAG); };
  m.customProgramCacheKey = () => 'deeprut-terrain-lite'; return m;
}
export function basicMaterial(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .95, metalness: 0 }); m.name = 'terrain-basic'; return m; }
