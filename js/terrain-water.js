// Rivers, lakes, bog pools, oasis and mud-hole puddles. One merged mesh per 256 m tile, built from the 2 m water-level grid.
// Depth is evaluated per pixel against the same height windows the tyres use, so shorelines follow every rut.
import * as THREE from 'three'; import { SSR, ssrUniforms } from './pc-look.js';
import { N, CELL, HALF } from './terrain-gen.js';

const VERT = /* glsl */`
attribute vec4 aWater;            // flow x,z ; kind ; -
varying highp vec3 vP; varying vec3 vW;
`;
const FRAG = /* glsl */`
uniform highp sampler2D tBase, tH0, tH1; uniform sampler2D tSun, tNoise; uniform highp vec4 uFocus; uniform float uTime, uWet;
varying highp vec3 vP; varying vec3 vW; float gSun, gA, gRough; vec3 gN;
float bilF( highp sampler2D t, highp vec2 u, int m ){ highp vec2 f = floor( u ); ivec2 i = ivec2( f ); vec2 q = u - f; ivec2 a = i, b = i + ivec2(1,0), c = i + ivec2(0,1), d = i + 1; if( m > 0 ){ a &= m; b &= m; c &= m; d &= m; } return mix( mix( texelFetch( t, a, 0 ).r, texelFetch( t, b, 0 ).r, q.x ), mix( texelFetch( t, c, 0 ).r, texelFetch( t, d, 0 ).r, q.x ), q.y ); }
float groundY( highp vec2 p ){ float d = length( p - uFocus.xy ); if( uFocus.w > .5 && d < 29. ) return bilF( tH0, p * 8., 511 ); if( d < 118. && uFocus.z < 140. ) return bilF( tH1, p * 2., 511 ); return bilF( tBase, clamp( ( p + 1024. ) * .5, 0., 1022. ), 0 ); }
void waterSurface( out vec3 col ){
  float depth = vP.y - groundY( vP.xz ), dist = length( cameraPosition - vP ), kind = vW.z; if( depth < .002 ) discard;
  bool riv = kind < 1.5; vec2 fl = vW.xy; float sp = length( fl ); vec2 p = vP.xz; float t = uTime;
  vec2 n = vec2( 0. ); float fade = 1. / ( 1. + dist * .035 );
  if( riv ){ vec2 F = fl / max( sp, .01 ); float a = fract( t * .35 ), b = fract( t * .35 + .5 ), w = abs( a * 2. - 1. ); vec2 q = p * .17; vec4 s1 = texture( tNoise, q - fl * a * .9 ), s2 = texture( tNoise, q * 1.03 + .4 - fl * b * .9 ), s3 = texture( tNoise, p * .95 - F * t * .55 ), s4 = texture( tNoise, p * .07 - F * t * .05 ); vec4 s = mix( s1, s2, w ); float rif = smoothstep( .55, .12, depth ); n = ( s.rg - .5 ) * ( .10 + .34 * rif ) + ( s3.rg - .5 ) * .035 * exp( -dist * .06 ) + ( s4.rg - .5 ) * .06; gRough = .035 + .07 * rif; }
  else { float amp = kind < 2.5 ? .16 : kind < 3.5 ? .035 : kind < 5.5 ? .07 : .02; vec4 s1 = texture( tNoise, p * .21 + t * vec2( .017, .009 ) ), s2 = texture( tNoise, p.yx * .47 - t * vec2( .013, .021 ) ); n = ( s1.rg + s2.gr - 1. ) * amp; gRough = kind > 2.5 && kind < 3.5 ? .10 : .05; }
  if( uWet > .2 && dist < 40. ){ vec2 c = p * 5., ci = floor( c ); float h = fract( sin( dot( ci, vec2( 12.98, 78.2 ) ) ) * 43758.5 ), ph = fract( t * 1.4 + h ), r = length( fract( c ) - .5 ), ring = sin( ( r - ph * .5 ) * 60. ) * smoothstep( .06, 0., abs( r - ph * .5 ) ) * ( 1. - ph ); n += normalize( fract( c ) - .5 + 1e-4 ) * ring * .35 * uWet; }
  gRough += .06 * smoothstep( 20., 250., dist ); n *= fade; gN = normalize( vec3( n.x, 1., n.y ) );
  // murk: tannin-brown bogs and mud holes, green-grey river, clear oasis
  vec3 deep = riv ? vec3( .020, .021, .013 ) : kind < 2.5 ? vec3( .018, .028, .028 ) : kind < 3.5 ? vec3( .030, .022, .012 ) : kind < 5.5 ? vec3( .020, .055, .048 ) : vec3( .080, .050, .024 ), shal = riv ? vec3( .062, .055, .034 ) : kind < 2.5 ? vec3( .06, .065, .05 ) : kind < 3.5 ? vec3( .062, .045, .024 ) : kind < 5.5 ? vec3( .12, .15, .11 ) : vec3( .115, .074, .038 );
  float k = riv ? 1.9 : kind < 2.5 ? 1.5 : kind < 3.5 ? 5. : kind < 5.5 ? 1.5 : 11.; float ab = 1. - exp( -depth * k ); col = mix( shal, deep, smoothstep( 0., 1.3, depth ) ); float edge = smoothstep( .0, .05, depth );
  if( kind > 2.5 && kind < 3.5 ){ float sc = smoothstep( .60, .74, texture( tNoise, p * .11 ).r + .25 * ( texture( tNoise, p * .9 ).g - .5 ) ); col = mix( col, vec3( .085, .090, .030 ), sc * .75 ); gRough = mix( gRough, .75, sc ); ab = max( ab, sc * .85 ); }     // duckweed mats
  if( riv ){ float fo = smoothstep( .74, .92, texture( tNoise, p * .62 - fl * t * .55 ).r + .26 * texture( tNoise, p * 1.9 - fl * t * .9 ).g ) * smoothstep( .30, .05, depth ) * smoothstep( .25, .9, sp ); col = mix( col, vec3( .62, .64, .62 ), fo * .55 ); ab = max( ab, fo * .6 ); gRough = mix( gRough, .6, fo ); }
  float fr = pow( 1. - max( 0., dot( normalize( cameraPosition - vP ), gN ) ), 5. ); gA = edge * clamp( max( ab, .16 ) + fr * .8, 0., .985 ); gSun = texture( tSun, ( p + 1025. ) / 2048. ).r; }
`;

export function createWater(ctx, W, tex, U) {
  const { H, waterY, wkind, tI } = W, group = new THREE.Group(); group.name = 'water'; const riv = W.river, tiles = new Map(), lvl = (i, j) => waterY[j * N + i];
  // flow direction per vertex: nearest river sample
  const flow = (x, z) => { let b = 0, bd = 1e9; for (let i = 0; i < riv.n; i += 4) { const d = (riv.x[i] - x) ** 2 + (riv.z[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } const sp = Math.min(1.6, .45 + Math.abs(riv.y[Math.max(0, b - 4)] - riv.y[Math.min(riv.n - 1, b + 4)]) * 3); return [riv.tx[b] * sp, riv.tz[b] * sp]; };
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const k = j * N + i; let s = 0, c = 0, lo = 1e9, kind = 0; for (const q of [k, k + 1, k + N, k + N + 1]) { if (waterY[q] > -1e8) { s += waterY[q]; c++; kind = kind || wkind[q]; } if (H[q] < lo) lo = H[q]; } if (!c || lo > s / c + .25) continue; const key = (j >> 7) * 16 + (i >> 7); let t = tiles.get(key); if (!t) tiles.set(key, t = { p: [], w: [], ix: [], m: new Map() });
    const v = (a, b) => { const q = b * N + a; let r = t.m.get(q); if (r !== undefined) return r; let y = lvl(a, b); if (y < -1e8) { let e = 0, f = 0; for (let v2 = -1; v2 < 2; v2++)for (let u = -1; u < 2; u++) { const aa = a + u, bb = b + v2; if (aa < 0 || bb < 0 || aa >= N || bb >= N) continue; const l = lvl(aa, bb); if (l > -1e8) { e += l; f++; } } y = f ? e / f : s / c; } r = t.p.length / 3; t.m.set(q, r); const x = a * CELL - HALF, z = b * CELL - HALF, kd = wkind[q] || kind; t.p.push(x, y, z); const fl = kd === 1 ? flow(x, z) : [0, 0]; t.w.push(fl[0], fl[1], kd, 0); return r; };
    const a = v(i, j), b = v(i + 1, j), d = v(i, j + 1), e = v(i + 1, j + 1); t.ix.push(a, d, b, b, d, e); }
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, depthWrite: false, roughness: .05, metalness: 0 }); m.name = 'water';
  m.onBeforeCompile = s => { for (const k in tex) s.uniforms[k] = { value: tex[k] }; s.uniforms.uFocus = U.uFocus; s.uniforms.uTime = ctx.uniforms.uTime; s.uniforms.uWet = ctx.uniforms.uWet;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vec3 transformed = position; vP = position; vW = aWater.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <map_fragment>', 'vec3 wCol; waterSurface( wCol ); diffuseColor = vec4( wCol, gA );').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( gN, 0. ) ).xyz ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;').replace('#include <normal_fragment_maps>', '')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\(\s*directionalLight,\s*directLight\s*\);/g, '$& directLight.color *= gSun;')); };
  // no planar reflection: at grazing angles real water mirrors the far bank, not the sky, so low reflections are darkened toward vegetation/rock
  const obc = m.onBeforeCompile; m.onBeforeCompile = s => { obc(s); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', 'float bank = reflect( normalize( vP - cameraPosition ), gN ).y; reflectedLight.indirectSpecular *= mix( vec3( .20, .21, .17 ), vec3( 1. ), smoothstep( .02, .34, bank ) );'); };
  if (ctx.q.pc > 1) { const o2 = m.onBeforeCompile; m.onBeforeCompile = s => { o2(s); ssrUniforms(s); s.fragmentShader = s.fragmentShader.replace('varying highp vec3 vP; varying vec3 vW; float gSun', SSR + 'varying highp vec3 vP; varying vec3 vW; float gSun').replace('#include <opaque_fragment>', `{ vec3 V = normalize( cameraPosition - vP ), R = reflect( -V, gN ); R.y = max( R.y, .01 ); vec4 q = drSSR( vP, R, .15, 260. ); q.a *= smoothstep( .5, .15, gRough ); float F = drFr( dot( V, gN ) ); outgoingLight += ( q.rgb * F - reflectedLight.indirectSpecular ) * q.a; diffuseColor.a = max( diffuseColor.a, F * q.a ); }\n#include <opaque_fragment>`); }; }
  m.customProgramCacheKey = () => 'deeprut-water' + (ctx.q.pc || 0);
  for (const t of tiles.values()) { const g = new THREE.BufferGeometry(), n = t.p.length / 3, nm = new Float32Array(n * 3); for (let i = 0; i < n; i++) nm[i * 3 + 1] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nm, 3)); g.setAttribute('aWater', new THREE.Float32BufferAttribute(t.w, 4)); g.setIndex(t.ix); g.computeBoundingSphere(); const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.matrixAutoUpdate = false; me.renderOrder = 2; group.add(me); }
  return { group, material: m, update() { } };
}
