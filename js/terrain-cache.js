// Cached ground for mobile GPUs. The expensive 12-layer splat is painted into three wrap-around texture windows that follow the truck
// (1.6 cm, 6 cm and 25 cm per texel) plus one whole-map colour sheet. Each frame only new strips and fresh wheel tracks are repainted,
// and the visible surface shader is reduced to a handful of reads.
import * as THREE from 'three';
import { FRAG, strataSrc } from './terrain-lite.js';
import { LIT } from './env-common.js';

const S = 1024, CELLS = [1 / 64, 1 / 16, 1 / 4], SNAP = [32, 32, 64], MAXR = 256;
const TREAD = /* glsl */`
  vec2 tr = vec2( 0. ); if( uLevel < .5 && churn > .04 ){ ivec2 tc = ivec2( floor( P.xz * 8. + .5 ) ); vec4 t = texelFetch( tTrk, tc & 511, 0 ); if( t.a > .02 ){ float an2 = t.r * 6.28319; vec2 D = vec2( cos( an2 ), sin( an2 ) ), d2 = P.xz - vec2( tc ) * .125; float al = t.g + dot( d2, D ) / .19, la = ( t.b * 2. - 1. ) + dot( d2, vec2( -D.y, D.x ) ) / .2, side2 = step( 0., la ), aa = abs( la );
    vec3 lug = vec3( fract( al + side2 * .5 + aa * .55 ), fract( al + .06 + side2 * .5 + aa * .55 ), fract( al + side2 * .5 + ( aa + .1 ) * .55 ) ); lug = smoothstep( .10, .22, lug ) * smoothstep( .64, .52, lug ) * smoothstep( .05, .13, aa ) * smoothstep( 1.02, .92, aa );
    float str = t.a * smoothstep( .04, .3, churn ) * ( .45 + .55 * max( mud, max( snow, sand * .8 ) ) ); vec2 dl = vec2( ( lug.y - lug.x ) / .0114, ( lug.z - lug.x ) / .02 * ( side2 * 2. - 1. ) ) * -.02 * str; tr = D * dl.x + vec2( -D.y, D.x ) * dl.y; col *= 1. - .30 * str * lug.x; } }
`;
// the paint shader is the light splat with positions supplied by the texel grid
const bakeFrag = FRAG.replace('varying highp vec3 vP; varying vec3 vOuter;', 'highp vec3 vP; const vec3 vOuter = vec3( 0. ); uniform highp float uDist, uLevel; uniform highp sampler2D tBase, tTrk;').replace('dist = length( cameraPosition - P )', 'dist = uDist')
  .replace(/sideK = step\([^;]*?\);/, 'sideK = 0.;').replace('float press =', TREAD + '  float press =').replace('vec3( -sl.x, 1., -sl.y )', 'vec3( -sl.x - tr.x, 1., -sl.y - tr.y )');
const BAKE_VS = `precision highp float; in vec2 position; in vec4 iR; in vec2 iW; uniform float uSize; out highp vec2 vI; void main(){ vI = iW + position * iR.zw; gl_Position = vec4( ( iR.xy + position * iR.zw ) / uSize * 2. - 1., 0., 1. ); }`;
const BAKE_FS = two => `precision highp float; precision highp int; precision highp sampler2D; precision mediump sampler2DArray;
#define varying in
layout(location=0) out vec4 o0; ${two ? 'layout(location=1) out vec4 o1;' : ''} in highp vec2 vI; uniform highp float uCell; uniform highp vec2 uOrg;
${bakeFrag}
float hb( highp vec2 p ){ highp vec2 u = clamp( ( p + 1024. ) * .5, 0., 1022. ); ivec2 i = ivec2( u ); vec2 f = u - vec2( i ); return mix( mix( texelFetch( tBase, i, 0 ).r, texelFetch( tBase, i + ivec2(1,0), 0 ).r, f.x ), mix( texelFetch( tBase, i + ivec2(0,1), 0 ).r, texelFetch( tBase, i + ivec2(1,1), 0 ).r, f.x ), f.y ); }
void main(){ highp vec2 xz = uOrg + vI * uCell; vP = vec3( xz.x, hb( xz ), xz.y ); vec3 c; terrainSurface( c ); o0 = vec4( sqrt( clamp( c, 0., 1. ) ), gRough );
${two ? 'vec4 a1 = texture( tMaps, vec3( ( xz + 1025. ) / 2048., 1. ) ), a2 = texture( tMaps, vec3( ( xz + 1025. ) / 2048., 2. ) ); float s = a1.g + a1.b + a2.b + 1e-4; o1 = vec4( gN.xz * .5 + .5, gAO, clamp( ( a1.g * .5 + a2.b + .5e-4 ) / s, 0., 1. ) );' : ''} }`;

export class GroundCache {
  constructor(renderer, tex, U, aniso) {
    this.r = renderer; const rt = (n, count, wrap, an) => { const t = new THREE.WebGLRenderTarget(n, n, { count, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: wrap, wrapT: wrap, anisotropy: an, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, colorSpace: THREE.NoColorSpace }); return t; };
    this.L = CELLS.map((c, i) => ({ c, i, rt: rt(S, 2, THREE.RepeatWrapping, i ? aniso : 2), ix: null, iz: null, q: [], cells: new Map(), t: 0, ctr: new THREE.Vector2(1e6, 1e6) })); for (const l of this.L) l.rt.textures[1].anisotropy = Math.min(2, l.rt.textures[1].anisotropy); this.world = rt(2048, 1, THREE.MirroredRepeatWrapping, 2);   // surface bumps do not need the slanted-view filter, colour does
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAXR * 4), 4); this.w = new THREE.InstancedBufferAttribute(new Float32Array(MAXR * 2), 2); this.a.setUsage(THREE.DynamicDrawUsage); this.w.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iR', this.a); g.setAttribute('iW', this.w);
    const u = { uFocus: U.uFocus, uWet: { value: 0 }, uDist: { value: 5 }, uLevel: { value: 0 }, uCell: { value: 1 }, uSize: { value: S }, uOrg: { value: new THREE.Vector2() } }; for (const k of ['tAlb', 'tNrm', 'tMaps', 'tSlope', 'tSun', 'tS0', 'tS1', 'tNoise', 'tBase', 'tTrk']) u[k] = { value: tex[k] }; this.u = u;
    const mk = (two, name) => new THREE.RawShaderMaterial({ name, glslVersion: THREE.GLSL3, vertexShader: BAKE_VS, fragmentShader: BAKE_FS(two), uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }); this.m2 = mk(true, 'ground-paint'); this.m1 = mk(false, 'ground-sheet');
    this.mesh = new THREE.Mesh(g, this.m2); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.cam = new THREE.Camera(); this.painted = 0;
  }
  draw(rt, mips) { const r = this.r, old = r.getRenderTarget(), ac = r.autoClear, sa = r.shadowMap.autoUpdate, sn = r.shadowMap.needsUpdate; r.autoClear = false; r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; for (const t of rt.textures) t.generateMipmaps = mips; r.setRenderTarget(rt); r.render(this.scene, this.cam); r.setRenderTarget(old); r.autoClear = ac; r.shadowMap.autoUpdate = sa; r.shadowMap.needsUpdate = sn; }
  // whole-map colour sheet, painted once in strips
  async sheet(yieldTo) { const n = 2048, u = this.u; this.mesh.material = this.m1; u.uCell.value = 1; u.uSize.value = n; u.uOrg.value.set(-1025, -1025); u.uDist.value = 260; u.uLevel.value = 3; this.g.instanceCount = 1; for (let y = 0; y < 16; y++) { this.a.array.set([0, y * 128, n, 128]); this.w.array.set([0, y * 128]); this.a.needsUpdate = this.w.needsUpdate = true; this.draw(this.world, y === 15); if (y % 4 === 3) await yieldTo?.(); } this.mesh.material = this.m2; u.uSize.value = S; u.uOrg.value.set(0, 0); }
  // clip to the window, split at the wrap seam, queue. World texel units.
  add(l, x, z, w, h) { const x1 = Math.min(l.ix + S, x + w), z1 = Math.min(l.iz + S, z + h); x = Math.max(l.ix, x); z = Math.max(l.iz, z); if (x1 <= x || z1 <= z) return; for (let b = z; b < z1;) { const tb = b & S - 1, hh = Math.min(z1 - b, S - tb); for (let a = x; a < x1;) { const ta = a & S - 1, ww = Math.min(x1 - a, S - ta); l.q.push(ta, tb, ww, hh, a, b); a += ww; } b += hh; } }
  flush(l) { if (!l.q.length) return; const u = this.u; u.uCell.value = l.c; u.uDist.value = [5, 18, 90][l.i]; u.uLevel.value = l.i; for (let p = 0; p < l.q.length;) { const n = Math.min(MAXR, (l.q.length - p) / 6); for (let k = 0; k < n; k++, p += 6) { const q = l.q; this.a.array.set([q[p], q[p + 1], q[p + 2], q[p + 3]], k * 4); this.w.array.set([q[p + 4], q[p + 5]], k * 2); this.painted += q[p + 2] * q[p + 3]; } this.a.needsUpdate = this.w.needsUpdate = true; this.g.instanceCount = n; this.draw(l.rt, p >= l.q.length); } l.q.length = 0; }
  // ruts: list of [x,z,w,h] in metres repainted this frame
  update(x, z, ruts, dt) { this.f = (this.f || 0) + 1;
    for (const l of this.L) { const sn = SNAP[l.i], nx = Math.round(x / l.c / sn) * sn - S / 2, nz = Math.round(z / l.c / sn) * sn - S / 2, c = l.c; if (l.ix === null || Math.abs(nx - l.ix) >= S || Math.abs(nz - l.iz) >= S) { l.ix = nx; l.iz = nz; l.q.length = 0; l.cells.clear(); this.add(l, nx, nz, S, S); this.flush(l); } else { const dx = nx - l.ix, dz = nz - l.iz; if (dx || dz) { l.ix = nx; l.iz = nz; if (dx) this.add(l, dx > 0 ? nx + S - dx : nx, nz, Math.abs(dx), S); if (dz) this.add(l, nx, dz > 0 ? nz + S - dz : nz, S, Math.abs(dz)); } }
      l.ctr.set((l.ix + S / 2) * c, (l.iz + S / 2) * c); if (l.i === 0) for (const r of ruts) this.add(l, Math.floor((r[0] - .2) / c), Math.floor((r[1] - .2) / c), Math.ceil((r[2] + .4) / c), Math.ceil((r[3] + .4) / c)); else for (const r of ruts) for (let j = Math.floor(r[1]); j <= Math.floor(r[1] + r[3]); j++) for (let i = Math.floor(r[0]); i <= Math.floor(r[0] + r[2]); i++) l.cells.set(i * 8192 + j, [i, j]);
      l.t += dt; if (l.i && l.cells.size && l.t > (l.i === 1 ? .3 : 2)) { l.t = 0; const k = 1 / c; for (const [i, j] of l.cells.values()) this.add(l, i * k, j * k, k, k); l.cells.clear(); }
      if (l.q.length && (l.i || this.f & 1 || l.q.length > 60)) this.flush(l); } }
  invalidate() { for (const l of this.L) l.ix = null; }
}

const DRAW = /* glsl */`
precision mediump sampler2DArray;
uniform sampler2D tA0, tB0, tA1, tB1, tA2, tB2, tW, tSlope, tSun, tNoise; uniform sampler2DArray tAlb; uniform highp vec4 uC01; uniform highp vec2 uC2; uniform float uWet; uniform vec3 uIrrU, uIrrD, uIrrS;
varying highp vec3 vP; varying vec3 vOuter; float gRough, gAO, gSun, gGloss; vec3 gN; float nzS, sLod;
uniform highp vec3 uTruck; uniform vec3 uTruckF;
// sky light that cannot get under the truck: a soft box in the truck's own axes
float drUnder( highp vec3 P ){ highp vec2 d = P.xz - uTruck.xz; if( dot( d, d ) > 13. ) return 1.; vec2 e = max( abs( vec2( dot( d, uTruckF.xy ), d.x * uTruckF.y - d.y * uTruckF.x ) ) - vec2( 1.25, .50 ), 0. ); return 1. - uTruckF.z * ( 1. - smoothstep( 0., 1.10, length( e ) ) ); }
${strataSrc}
float inside( highp vec2 p, highp vec2 c, float r ){ highp vec2 d = abs( p - c ); return 1. - smoothstep( r * .88, r, max( d.x, d.y ) ); }
void terrainSurface( out vec3 col ){
  highp vec3 P = vP; highp vec2 u0 = P.xz / 16., u1 = P.xz / 64., u2 = P.xz / 256., muv = ( P.xz + 1025. ) / 2048.; float dist = length( cameraPosition - P ), outer = vOuter.z;
  vec4 bs = texture2D( tSlope, muv ); float w0 = inside( P.xz, uC01.xy, 7.45 ), w1 = inside( P.xz, uC01.zw, 31. ), w2 = inside( P.xz, uC2, 124. );
  vec2 sm = mix( bs.xy, vOuter.xy, outer ); vec3 nf = normalize( vec3( -sm.x, 1., -sm.y ) ); vec4 A = vec4( 0. ), B = vec4( 0. ); float r = 1.;
  if( w0 > 0. ){ A += w0 * texture2D( tA0, u0 ); B += w0 * texture2D( tB0, u0 ); r -= w0; }
  if( r > .002 ){ float k = r * w1; if( k > 0. ){ A += k * texture2D( tA1, u1 ); B += k * texture2D( tB1, u1 ); r -= k; } }
  if( r > .002 ){ float k = r * w2; if( k > 0. ){ A += k * texture2D( tA2, u2 ); B += k * texture2D( tB2, u2 ); r -= k; } }
  if( r > .002 ){ vec4 t = texture2D( tW, muv ); float d2 = .80 + .40 * mix( texture2D( tNoise, P.xz * .031 ).g, texture2D( tNoise, P.xz * .0083 ).r, smoothstep( 200., 600., dist ) ); t.rgb *= d2; A += r * t; float red = t.r * t.r / ( t.b * t.b + .012 ), lm = dot( t.rgb, vec3( .33 ) ); B += r * vec4( nf.xz * .5 + .5, .3 + .7 * mix( bs.z, 1., outer ), .5 + .5 * ( 1. - outer ) * ( smoothstep( .36, .30, lm ) * smoothstep( 1.7, 1.35, red ) - smoothstep( 1.7, 2.3, red ) ) ); }
  col = A.rgb * A.rgb; gRough = A.a; gAO = B.z; vec2 nx = B.xy * 2. - 1.; gN = normalize( vec3( nx.x, sqrt( max( .04, 1. - dot( nx, nx ) ) ), nx.y ) );
  // cliffs: a top-down sheet stretches on steep rock, so faces are re-textured from the side
  float sl = length( sm ); if( sl > .66 && dist < 900. ){ vec4 nz = texture2D( tNoise, P.xz * .031 ); float st = smoothstep( .80, 1.05, sl + .25 * ( nz.r - .5 ) ); if( st > .01 ){ bool sx = abs( sm.x ) > abs( sm.y ); highp vec2 q = vec2( sx ? P.z : P.x, -P.y ) * .14; float L = B.w < .25 ? 6. : B.w < .75 ? 5. : 10.; vec3 a = texture( tAlb, vec3( q, L ) ).rgb, a2 = texture( tAlb, vec3( q.yx * .19 + .3, L ) ).rgb; a = mix( a, a2, .35 + .45 * smoothstep( 30., 160., dist ) ); nzS = nz.r; sLod = max( 0., log2( dist / 30. ) );
    if( L > 5.5 && L < 6.5 ) a = strata( P.y, P.xz, a ) * vec3( .88, .98, 1.08 ); else if( L > 9. ) a = vec3( dot( a, vec3( .4 ) ) ) * 1.3; else a *= .84; a *= .8 + .4 * nz.g; col = mix( col, a, st ); float lum = dot( a, vec3( .33 ) ); gN = normalize( mix( gN, nf + .8 * vec3( dFdx( lum ), 0., dFdy( lum ) ), st ) ); gAO *= mix( 1., .65 + 1.1 * lum, st ); gRough = mix( gRough, .85, st ); } }
  float bright = dot( col, vec3( .33 ) ), dry = smoothstep( .75, .5, bright ); col *= mix( 1., .60, uWet * dry ); gRough = mix( gRough, gRough * .5, uWet * dry * .8 );
  gGloss = smoothstep( .62, .10, gRough ); gSun = mix( texture2D( tSun, muv ).r, 1., outer ); gAO *= drUnder( P ); }
`;
const LIGHT = /* glsl */`
void RE_Direct_Ground( const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in LambertMaterial m, inout ReflectedLight r ){ float d = saturate( dot( n, l.direction ) ); r.directDiffuse += d * l.color * RECIPROCAL_PI * m.diffuseColor * mix( 1., gAO, .35 );
  if( gGloss > .01 && d > 0. ){ vec3 h = normalize( l.direction + v ); float a = gRough * gRough, e = max( 2. / ( a * a + 1e-3 ) - 2., 1. ); e = min( e, 900. ); float f = .04 + .96 * pow( 1. - saturate( dot( v, h ) ), 5. ); r.directDiffuse += l.color * ( d * f * ( e + 2. ) * .125 * pow( saturate( dot( n, h ) ), e ) * RECIPROCAL_PI * gGloss ); } }
#undef RE_Direct
#define RE_Direct RE_Direct_Ground
`;
export function cachedMaterial(ctx, tex, U, cache) {
  const m = new THREE.MeshLambertMaterial(); m.name = 'terrain-cached'; const L = cache.L;
  const uC01 = { value: new THREE.Vector4() }, uC2 = { value: new THREE.Vector2() }; m.userData.sync = () => { uC01.value.set(L[0].ctr.x, L[0].ctr.y, L[1].ctr.x, L[1].ctr.y); uC2.value.copy(L[2].ctr); };
  m.onBeforeCompile = s => { L.forEach((l, i) => { s.uniforms['tA' + i] = { value: l.rt.textures[0] }; s.uniforms['tB' + i] = { value: l.rt.textures[1] }; }); Object.assign(s.uniforms, { tW: { value: cache.world.texture }, uC01, uC2, uWet: ctx.uniforms.uWet, uTruck: ctx.uniforms.uTruck, uTruckF: ctx.uniforms.uTruckF, uIrrU: LIT.up, uIrrD: LIT.down, uIrrS: LIT.side }); for (const k of ['tSlope', 'tSun', 'tNoise', 'tAlb']) s.uniforms[k] = { value: tex[k] };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOuter; varying highp vec3 vP; varying vec3 vOuter;').replace('#include <begin_vertex>', 'vec3 transformed = position; vP = position; vOuter = aOuter;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DRAW).replace('#include <map_fragment>', 'vec3 tCol; terrainSurface( tCol ); diffuseColor.rgb = tCol;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( gN, 0. ) ).xyz ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;').replace('#include <normal_fragment_maps>', '').replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + LIGHT)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\(\s*directionalLight,\s*directLight\s*\);/g, '$& directLight.color *= gSun;') + `\n irradiance += 1.35 * mix( uIrrD, uIrrU, .5 + .5 * gN.y ) + uIrrS * max( 0., dot( gN.xz, normalize( uFogSun.xz + 1e-4 ) ) ) * .6;`)
      .replace('#include <aomap_fragment>', `{ vec3 al = material.diffuseColor, k1 = 2.0404 * al - .3324, k2 = -4.7951 * al + .6417, k3 = 2.7552 * al + .6903; reflectedLight.indirectDiffuse *= max( vec3( gAO ), ( ( gAO * k1 + k2 ) * gAO + k3 ) * gAO ); reflectedLight.directDiffuse *= .62 + .38 * gAO; if( gGloss > .01 ){ vec3 V = normalize( cameraPosition - vP ), R = reflect( -V, gN ); float f = .03 + .75 * pow( 1. - saturate( dot( V, gN ) ), 5. ); reflectedLight.directDiffuse += mix( fogColor, uIrrU * RECIPROCAL_PI, smoothstep( 0., .6, R.y ) ) * smoothstep( -.02, .32, R.y ) * f * gGloss * gAO; } }`); };
  m.customProgramCacheKey = () => 'deeprut-terrain-cached'; return m;
}
