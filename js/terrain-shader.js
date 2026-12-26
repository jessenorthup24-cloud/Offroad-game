// Terrain surface shader: MeshStandardMaterial patched with clipmap displacement + a 12-layer, height-blended, distance-rescaled splat.
import * as THREE from 'three'; import { SSR, ssrUniforms } from './pc-look.js';

// per-layer look, LAYER order: tile edge (m), roughness, normal strength, porosity (how much rain darkens it), specular scale, relief depth (m, desktop only)
export const LOOK = [
  [2.3, .93, 1.15, .75, .55, 0.03], [2.6, .95, .9, .7, .45, 0.028], [2.8, .95, 1.1, .85, .5, 0.02], [3.2, .50, 1.0, .55, .62, 0.024], [2.4, .88, 1.15, .55, .8, 0.04], [6.5, .86, 1.3, .5, .8, 0.08],
  [8.0, .90, 1.25, .6, .55, 0.07], [3.2, .95, 1.1, .8, .45, 0.02], [3.6, .92, .75, .7, .5, 0.016], [5.5, .72, .55, .1, .75, 0.014], [3.8, .80, 1.35, .35, .95, 0.075], [2.7, .94, 1.0, .6, .5, 0.022],
];
const f = v => { const s = String(+v.toFixed(4)); return s.includes('.') ? s : s + '.'; }, arr = i => `float[12](${LOOK.map(l => f(l[i])).join(',')})`;

const COMMON = /* glsl */`
uniform highp vec4 uFocus;      // window centre x,z ; camera altitude term ; 1 = near window usable
uniform highp float uRange;     // LOD range / patch size
`;
const VERT_PARS = /* glsl */`
attribute vec3 iPatch;          // patch origin x,z ; vertex spacing
uniform highp sampler2D tBase, tCoarse, tH0, tH1;
varying highp vec3 vP; varying vec3 vOuter;
${COMMON}
float coarseH( vec2 p ){ vec2 u = clamp( ( p + 4096. ) / 32., 0., 254.99 ); ivec2 i = ivec2( u ); vec2 f = u - vec2( i );
  return mix( mix( texelFetch( tCoarse, i, 0 ).r, texelFetch( tCoarse, i + ivec2(1,0), 0 ).r, f.x ), mix( texelFetch( tCoarse, i + ivec2(0,1), 0 ).r, texelFetch( tCoarse, i + ivec2(1,1), 0 ).r, f.x ), f.y ); }
// height source by vertex spacing: 0.125 m window, 0.5 m window, 2 m world grid, 32 m horizon grid
float heightSrc( vec2 p, float d ){
  if( d < .4 ) return texelFetch( tH0, ivec2( floor( p * 8. + .5 ) ) & 511, 0 ).r;
  if( d < 1.5 ) return texelFetch( tH1, ivec2( floor( p * 2. + .5 ) ) & 511, 0 ).r;
  ivec2 i = ivec2( floor( ( p + 1024. ) * .5 + .5 ) ); if( i.x < 0 || i.y < 0 || i.x > 1023 || i.y > 1023 ) return coarseH( p );
  return texelFetch( tBase, i, 0 ).r; }
`;
const VERT_MAIN = /* glsl */`
  float gd = iPatch.z; vec2 gp = iPatch.xy + position.xz * gd;
  float gD = length( vec3( gp - uFocus.xy, uFocus.z ) ), gR = uRange * 32. * gd, gm = clamp( ( gD - .76 * gR ) / ( .2 * gR ), 0., 1. );
  vec2 gq = floor( gp / ( 2. * gd ) + .001 ) * 2. * gd;                       // where this vertex collapses to in the parent grid
  float gh = heightSrc( gp, gd ); if( gm > 0. ) gh = mix( gh, heightSrc( gq, gd * 2. ), gm );
  vP = vec3( mix( gp, gq, gm ), gh ).xzy; vOuter = vec3( 0. );
  if( max( abs( vP.x ), abs( vP.z ) ) > 990. ){ vOuter = vec3( coarseH( vP.xz + vec2(24.,0.) ) - coarseH( vP.xz - vec2(24.,0.) ), coarseH( vP.xz + vec2(0.,24.) ) - coarseH( vP.xz - vec2(0.,24.) ), 0. ) / 48.; vOuter.z = smoothstep( 995., 1016., max( abs( vP.x ), abs( vP.z ) ) ); }
  vec3 transformed = vP;
`;

const FRAG_PARS = /* glsl */`
uniform mediump sampler2DArray tAlb, tNrm, tMaps; uniform sampler2D tSlope, tSun, tS0, tS1, tNoise; uniform highp sampler2D tTrk;
uniform float uWet, uTime; uniform vec3 uSunDir;
varying highp vec3 vP; varying vec3 vOuter;
${COMMON}
const float TILEM[12] = ${arr(0)}; const float ROUGH[12] = ${arr(1)}; const float NSTR[12] = ${arr(2)}; const float PORO[12] = ${arr(3)}; const float SPEC[12] = ${arr(4)};
const vec3 TONE[12] = vec3[12]( vec3(.80,.84,.86), vec3(1.02,.93,.74), vec3(.92,.95,1.), vec3(1.), vec3(.96,.98,1.), vec3(.84,.83,.83), vec3(.88,.98,1.08), vec3(.93,.98,1.04), vec3(1.,.97,.97), vec3(1.), vec3(1.30,1.36,1.42), vec3(1.28,1.34,1.42) );
const float SAT[12] = float[12]( .62, .86, .74, .8, .8, .8, .84, .84, .9, 1., .30, .30 );
uniform highp vec3 uTruck; uniform vec3 uTruckF;
#if TERRAIN_TIER > 2
const float DEEP[12] = ${arr(5)};               // relief of each scan in metres
float gMicro, gDen;
const float STN[12] = float[12]( .10, .22, .80, .22, .95, .30, .32, .80, .0, .0, .50, .85 );   // how stony each ground is
// loose gravel pressed into the surface (layer 12 of the normal array): normal, height, and a mask that thins out with the local density
vec4 stone( int L, vec2 q, vec2 dx, vec2 dy, out float id ){ vec4 t = textureGrad( tNrm, vec3( q / 2.2, 12. ), dx / 2.2, dy / 2.2 ); id = ( texelFetch( tNrm, ivec3( ivec2( floor( q / 2.2 * 1024. ) ) & 1023, 12 ), 0 ).a - .36 ) / .58; float m = smoothstep( .015, .06, t.z ) * step( id, gDen * STN[L] ); return vec4( t.x * 2. - 1., 1. - t.y * 2., t.z, m ); }
// height of one layer exactly as planar() will draw it up close
float relief( int L, vec2 q, float k, vec2 dx, vec2 dy ){ float s = 1. / TILEM[L]; vec2 uv = q * s; dx *= s * 2.2; dy *= s * 2.2; float l = floor( k ), f = smoothstep( .28, .72, k - l ); vec2 oa = sin( vec2( 3., 7. ) * l ), ob = sin( vec2( 3., 7. ) * ( l + 1. ) ); float h = 0.; if( f < .99 ) h += ( 1. - f ) * textureGrad( tNrm, vec3( uv + oa, float(L) ), dx, dy ).z; if( f > .01 ) h += f * textureGrad( tNrm, vec3( uv + ob, float(L) ), dx, dy ).z; if( STN[L] > 0. ){ float id; vec4 t = stone( L, q, dx / s, dy / s, id ); h = max( h * .62, t.w * ( .30 + .80 * t.z ) ); } return h; }
#endif
// sky light that cannot get under the truck: a soft box in the truck's own axes
float drUnder( highp vec3 P ){ highp vec2 d = P.xz - uTruck.xz; if( dot( d, d ) > 13. ) return 1.; vec2 e = max( abs( vec2( dot( d, uTruckF.xy ), d.x * uTruckF.y - d.y * uTruckF.x ) ) - vec2( 1.25, .50 ), 0. ); return 1. - uTruckF.z * ( 1. - smoothstep( 0., 1.10, length( e ) ) ); }
float gRough, gAO, gSun, gSpec, gGlint; vec3 gN;
float lodF, lodI; vec4 nzA;                       // texture-scale level (log distance), its crossfade; low-frequency noise

void tap( int L, vec2 uv, vec2 dx, vec2 dy, inout vec4 A, inout vec2 g, float w, float c, float s ){
#if TERRAIN_TIER > 2
  dx *= .72; dy *= .72;                            // sharper scans: this tier renders with room to spare
#endif
  vec4 a = textureGrad( tAlb, vec3( uv, float(L) ), dx, dy ); vec3 n = textureGrad( tNrm, vec3( uv, float(L) ), dx, dy ).xyz;
  vec2 q = vec2( n.x * 2. - 1., 1. - n.y * 2. ); g += w * vec2( c * q.x + s * q.y, -s * q.x + c * q.y ); A += w * vec4( a.rgb, n.z ); }

// One projection of one layer. Two-offset stochastic tiling up close, then octave-rescaled copies with distance so neither tiling nor shimmer appears.
void planar( int L, vec2 q, vec2 qx, vec2 qy, float k, float turn, out vec4 A, out vec2 g ){
  A = vec4( 0. ); g = vec2( 0. ); float s0 = 1. / TILEM[L]; bool rockL = L == 5 || L == 6 || L == 10;
  for( int o = 0; o < 2; o++ ){ float w = o == 0 ? 1. - lodF : lodF; if( w < .01 ) continue;
    float lv = lodI + float(o), gk = rockL ? 1. : exp2( -1.1 * lv ), an = lv * .67 * turn, c = cos( an ), sn = sin( an ), s = s0 * exp2( -2.15 * lv ); mat2 M = mat2( c, sn, -sn, c ) * s; vec2 uv = M * q + lv * .37, dx = M * qx, dy = M * qy;
#if TERRAIN_TIER > 0
    if( lv < 1.5 ){ float l = floor( k ), f = smoothstep( .28, .72, k - l ); vec2 oa = sin( vec2( 3., 7. ) * l ), ob = sin( vec2( 3., 7. ) * ( l + 1. ) );
      if( f < .99 ) tap( L, uv + oa, dx, dy, A, g, w * ( 1. - f ), c, sn ); if( f > .01 ) tap( L, uv + ob, dx, dy, A, g, w * f, c, sn ); } else
#endif
    { vec4 B = vec4( 0. ); vec2 gb = vec2( 0. ); tap( L, uv, dx, dy, B, gb, w, c, sn ); if( L == 8 && lv > .5 ) B = mix( vec4( .50, .335, .175, .5 ) * w, B, lv > 1.5 ? .25 : .5 ); A += B; g += gb * gk; } }
}

#if TERRAIN_TIER > 2
// what only shows up close, added once, to the layer that wins: contrast, a finer copy of the scan, and gravel
void fineGrain( int L, vec2 q, vec2 qx, vec2 qy, float k, bool top, inout vec3 C, inout vec2 g, inout float H ){
  bool rockL = L == 5 || L == 6 || L == 10; float s0 = 1. / TILEM[L], f5 = s0 * ( rockL ? 5.3 : 4.1 ), k5 = k * ( rockL ? .85 : .45 ); vec2 uv = q * f5 + .37, dx = qx * f5, dy = qy * f5; vec4 d = textureGrad( tAlb, vec3( uv, float(L) ), dx, dy ); vec3 m = max( textureLod( tAlb, vec3( uv, float(L) ), 8. ).rgb, .02 ), n = textureGrad( tNrm, vec3( uv, float(L) ), dx, dy ).xyz;
  C = m * pow( max( C / m, .02 ), vec3( 1. + .38 * k ) ); C *= mix( vec3( 1. ), clamp( d.rgb / m, .35, 1.9 ), k5 * .8 ); g += k5 * .8 * vec2( n.x * 2. - 1., 1. - n.y * 2. ); H += k5 * .18 * ( n.z - .5 );
  if( top ){ float id; vec4 t = stone( L, q, qx, qy, id ); t.w *= k; float r1 = fract( id * 7.3 ), r2 = fract( id * 13.7 ); vec3 sc = mix( vec3( dot( m, vec3( .36, .5, .14 ) ) ), m, .88 ) * ( .62 + .75 * r1 * r1 + .3 * r2 ); sc *= mix( vec3( 1.10, 1., .90 ), vec3( .97, 1., 1.03 ), r2 ) * mix( vec3( 1. ), clamp( d.rgb / m, .5, 1.6 ), .55 ) * ( .72 + .45 * t.z ); C = mix( C, sc, t.w ); g = mix( g, t.xy * 1.35, t.w ); H = mix( H, .55 + .45 * t.z, t.w ); } }
#endif

vec3 strataTint( float y, vec2 p, vec3 c ){       // sedimentary banding: thick beds + thin laminae, slightly dipping
  float yy = y + 1.4 * ( nzA.r - .5 ) + p.x * .012 + p.y * .006, a = texture( tNoise, vec2( yy * .0068, .31 ) ).g, b = texture( tNoise, vec2( yy * .043, .77 ) ).r, d = texture( tNoise, vec2( yy * .21, .13 ) ).g;
  vec3 t = mix( vec3( .60, .47, .42 ), vec3( 1.06, 1., .95 ), smoothstep( .34, .56, a ) ); t = mix( t, vec3( 1.22, 1.32, 1.38 ), smoothstep( .57, .66, a ) * .75 ); t *= .84 + .32 * smoothstep( .35, .65, b ); t *= .92 + .16 * d; return c * t; }

void terrainSurface( out vec3 col ){
  highp vec3 P = vP; vec2 rel = P.xz - uFocus.xy; float dF = length( rel ), dist = length( cameraPosition - P ); vec2 muv = ( P.xz + 1025. ) / 2048.; float outer = vOuter.z;
  nzA = texture( tNoise, P.xz * .0213 ); vec4 nzB = texture( tNoise, P.zx * .0037 + .21 ), nzC = texture( tNoise, P.xz * .131 );
  // ---- slopes: near window -> mid window -> world grid
  vec4 bs = texture( tSlope, muv ); vec2 sl = mix( bs.xy, vOuter.xy, outer ), macro = sl; gAO = mix( bs.z, 1., outer ); float rut = 0., churn = 0., f0 = uFocus.w * ( 1. - smoothstep( 22., 29., dF ) ), f1 = 1. - smoothstep( 88., 118., max( dF, uFocus.z * .7 ) );
  if( f1 > 0. ){ vec4 t = vec4( 0. ); if( f0 < 1. ) t += ( 1. - f0 ) * texture( tS1, ( P.xz * 2. + .5 ) / 512. ); if( f0 > 0. ) t += f0 * texture( tS0, ( P.xz * 8. + .5 ) / 512. ); sl = mix( sl, t.xy, f1 ); rut = t.z * f1; churn = t.w * f1; }
  float sm = length( macro ), steep = length( sl );
  // ---- layer weights: keep the three strongest
  vec4 w0 = texture( tMaps, vec3( muv, 0. ) ), w1 = texture( tMaps, vec3( muv, 1. ) ), w2 = texture( tMaps, vec3( muv, 2. ) ), aux = texture( tMaps, vec3( muv, 3. ) );
  float rk = smoothstep( .75, 1.15, sm ) * outer; w1.g += rk * ( 1. - w1.b ) * 2.;
  float w[12] = float[12]( w0.r, w0.g, w0.b, w0.a, w1.r, w1.g, w1.b, w1.a, w2.r, w2.g, w2.b, w2.a );
  float earth = w0.r + w0.g + w0.b * .8; w[3] += churn * earth * 1.6; w[0] *= 1. - .7 * churn; w[1] *= 1. - .85 * churn;
  if( w[9] > .02 ){ float shed = smoothstep( .75, 1.25, steep + ( nzC.g - .5 ) * .5 ) * f1 * ( 1. - smoothstep( .0, .08, churn ) ) * ( 1. - smoothstep( .006, .03, abs( rut ) ) ); w[5] += w[9] * shed; w[9] *= 1. - shed; }           // snow will not cling to steep facets
  // ---- road reading: compacted wheel lines, stony crown between them
  float lat = abs( bs.w ), road = aux.g * ( 1. - outer ), wheel = road * smoothstep( .50, .12, abs( lat - .87 + .16 * ( nzC.g - .5 ) ) + .30 * ( nzC.r - .5 ) ), crown = road * smoothstep( .5, .22, lat ) * smoothstep( .30, .55, nzC.r ); w[4] += crown * .55 * ( 1. - w[8] ) * ( 1. - w[6] ) * ( 1. - .75 * min( 1., w[10] + w[11] + .8 * w[7] ) ); w[3] += wheel * earth * .7;
  int i0 = 0, i1 = 0, i2 = 0; float v0 = -1., v1 = -1., v2 = -1.;
  for( int i = 0; i < 12; i++ ){ float v = w[i]; if( v > v0 ){ v2 = v1; i2 = i1; v1 = v0; i1 = i0; v0 = v; i0 = i; } else if( v > v1 ){ v2 = v1; i2 = i1; v1 = v; i1 = i; } else if( v > v2 ){ v2 = v; i2 = i; } }
  int id[3] = int[3]( i0, i1, i2 ); vec3 ww = vec3( v0, v1, v2 );
#if TERRAIN_TIER == 0
  ww.z = 0.;
#endif
  // ---- sample
  float lod = max( 0., log2( max( dist, 1. ) / 17. ) / 2.15 ); lodI = floor( lod ); lodF = smoothstep( .55, 1., lod - lodI );
  highp vec2 qt = P.zx; vec2 qx = dFdx( qt ), qy = dFdy( qt ); float yx = dFdx( P.y ), yy = dFdy( P.y ), kT = nzA.g * 9.;
  float sideW = smoothstep( .62, 1.0, steep * .5 + sm * .5 ); vec2 an = abs( sl ); float xw = smoothstep( .42, .58, an.x / ( an.x + an.y + 1e-4 ) );
  vec4 A[3]; vec3 G[3]; vec2 qp = qt;
#if TERRAIN_TIER > 2
  gDen = clamp( .30 + 1.5 * ( nzC.r - .42 ) + 1.1 * ( nzA.g - .45 ), .10, 1. ); gMicro = 1.; vec3 Nm = normalize( vec3( -sl.x, 1., -sl.y ) ), Vw = normalize( cameraPosition - P ); float Vn = max( dot( Vw, Nm ), .16 ), Ln = dot( uSunDir, Nm ), pf = uPL.x > 2.5 ? 1. - smoothstep( 15., 27., dist ) : 0.; vec2 Vt = ( Vw - Nm * dot( Vw, Nm ) ).zx / Vn, Lt = ( uSunDir - Nm * Ln ).zx / max( Ln, .10 );
  if( pf > .01 && ( sideW < .6 || !( i0 == 5 || i0 == 6 || i0 == 10 ) ) ){ float hs = DEEP[i0] * pf, h = 1., ph = 1., t1 = 0., t0 = 0.; int N = int( mix( 16., 7., Vn ) ); float st = 1. / float(N);
    for( int i = 0; i <= N; i++ ){ h = 1. - float(i) * st; t1 = relief( i0, qt + Vt * ( h - .62 ) * hs, kT, qx, qy ); if( t1 >= h ) break; ph = h; t0 = t1; }
    float a0 = ph - t0, a1 = t1 - h; h = mix( ph, h, clamp( a0 / max( a0 + a1, 1e-4 ), 0., 1. ) ); qp = qt + Vt * ( h - .62 ) * hs;
    float o = 0.; int M = Ln > .03 ? 6 : 0; for( int i = 1; i <= M; i++ ){ float f = float(i) / 6.; f *= f; float hh = h + ( 1.02 - h ) * f; o = max( o, ( relief( i0, qp + Lt * ( hh - h ) * hs, kT, qx, qy ) - hh ) * ( 1. - f * .6 ) ); }
    gMicro = mix( 1., 1. - .85 * smoothstep( .01, .11, o ), pf * smoothstep( .1, .5, v0 ) ); }
#endif
  for( int n = 0; n < 3; n++ ){ A[n] = vec4( .5 ); G[n] = vec3( 0. ); if( ww[n] < .015 ) continue; int L = id[n]; bool rock = L == 5 || L == 6 || L == 10; float sw = rock ? sideW : 0.; vec4 a = vec4( 0. ), t; vec3 g3 = vec3( 0. ); vec2 g;
    if( sw < .98 ){ planar( L, qp, qx, qy, kT, L == 8 ? 0. : 1., t, g ); a += ( 1. - sw ) * t; g3 += ( 1. - sw ) * vec3( g.y, 0., g.x ); }
    if( sw > .02 ){ if( xw > .02 ){ planar( L, vec2( P.z, -P.y ), vec2( qx.x, -yx ), vec2( qy.x, -yy ), kT, 0., t, g ); a += sw * xw * t; g3 += sw * xw * vec3( 0., -g.y, g.x ); } if( xw < .98 ){ planar( L, vec2( P.x, -P.y ), vec2( qx.y, -yx ), vec2( qy.y, -yy ), kT, 0., t, g ); a += sw * ( 1. - xw ) * t; g3 += sw * ( 1. - xw ) * vec3( g.x, -g.y, 0. ); } }
#if TERRAIN_TIER > 2
    if( n == 0 && lodI < .5 && lodF < .98 ){ bool side = sw > .5, px = side && xw > .5; vec2 g1 = side ? px ? vec2( g3.z, -g3.y ) : vec2( g3.x, -g3.y ) : vec2( g3.z, g3.x ); fineGrain( L, side ? px ? vec2( P.z, -P.y ) : vec2( P.x, -P.y ) : qp, side ? px ? vec2( qx.x, -yx ) : vec2( qx.y, -yx ) : qx, side ? px ? vec2( qy.x, -yy ) : vec2( qy.y, -yy ) : qy, 1. - lodF, !side, a.rgb, g1, a.a ); g3 = side ? px ? vec3( 0., -g1.y, g1.x ) : vec3( g1.x, -g1.y, 0. ) : vec3( g1.y, 0., g1.x ); }
#endif
    if( L == 6 ){ a.rgb = strataTint( P.y, P.xz, a.rgb ); if( sw > 0. ){ float st = texture( tNoise, vec2( ( xw > .5 ? P.z : P.x ) * .045, P.y * .0035 ) ).r; a.rgb *= 1. - .42 * sw * smoothstep( .54, .72, st ); } }         // desert varnish streaks
    a.rgb *= TONE[L]; a.rgb = mix( vec3( dot( a.rgb, vec3( .3, .59, .11 ) ) ), a.rgb, SAT[L] * ( 1. - .16 * smoothstep( 60., 500., dist ) ) ); if( L == 5 ) a.rgb *= .84 + .3 * texture( tNoise, vec2( P.y * .02 + nzA.r * .1, .5 ) ).g;
    A[n] = a; G[n] = g3; }
  // ---- height blend
  vec3 hh = vec3( A[0].a, A[1].a, A[2].a ), on = smoothstep( .0, .14, ww ), s3 = ww + hh * .42 * on; float top = max( s3.x, max( s3.y, s3.z ) ) - mix( .16, .45, clamp( dist / 220., 0., 1. ) ); vec3 b3 = max( s3 - top, 0. ) * on; b3 /= b3.x + b3.y + b3.z + 1e-5;
  vec4 mix4 = A[0] * b3.x + A[1] * b3.y + A[2] * b3.z; vec3 g = G[0] * b3.x * NSTR[id[0]] + G[1] * b3.y * NSTR[id[1]] + G[2] * b3.z * NSTR[id[2]];
  float rough = ROUGH[id[0]] * b3.x + ROUGH[id[1]] * b3.y + ROUGH[id[2]] * b3.z, poro = PORO[id[0]] * b3.x + PORO[id[1]] * b3.y + PORO[id[2]] * b3.z, spec = SPEC[id[0]] * b3.x + SPEC[id[1]] * b3.y + SPEC[id[2]] * b3.z;
  float mud = 0., snow = 0., sand = 0.; for( int n = 0; n < 3; n++ ){ if( id[n] == 3 ) mud += b3[n]; if( id[n] == 9 ) snow += b3[n]; if( id[n] == 8 || id[n] == 11 || id[n] == 7 ) sand += b3[n]; }
  col = mix4.rgb; float mh = mix4.a;
  // ---- macro variation breaks up what is left of the repetition
  float mv = ( nzA.r - .5 ) * .34 + ( nzB.r - .5 ) * .42 + ( aux.r - .5 ) * .55; col *= 1. + mv * ( 1. - .72 * snow ); float hue = ( nzB.g - .5 ) * .5 ; col *= mix( vec3( 1. ), vec3( 1. + .22 * hue, 1., 1. - .30 * hue ), 1. - .6 * snow );
  { float keep = smoothstep( 520., 200., dist ), dark = clamp( w[10] + w[11], 0., 1. ), verge = road * ( 1. - wheel ), ragged = ( .45 + 1.1 * nzC.r ) * ( 1.15 - .45 * mh );
    vec3 dust = mix( vec3( 1.16, 1.13, 1.08 ), vec3( 1.42, 1.40, 1.36 ), dark ) * ( 1. - .12 * snow ); col *= mix( vec3( 1. ), dust, verge * keep * ragged * ( 1. - .8 * mud ) );
    col *= 1. - wheel * keep * ragged * ( .46 - .22 * snow - .08 * sand ); col = mix( col, vec3( .30, .265, .225 ) * ( .6 + .8 * mh ), snow * wheel * keep * .42 * smoothstep( .35, .6, nzC.g ) ); rough = mix( rough, rough * .72, wheel * ( 1. - snow ) * ( 1. - dark ) * ( 1. - sand ) ); }
  // ---- volcanic accents: oxidised scoria and sulphur crust around the vents
  { float v = clamp( w[10] + w[11] + .4 * w[4], 0., 1. ) * ( 1. - outer ) * step( P.x, 0. ); if( v > .3 ){ float cone = smoothstep( 125., 30., length( P.xz - vec2( -612., -335. ) ) ), vent = smoothstep( 46., 8., length( P.xz - vec2( -800., -420. ) ) ), rust = smoothstep( .60, .74, nzB.g + .22 * ( nzA.r - .5 ) + .16 * cone ), sul = smoothstep( .56, .70, nzC.r * .6 + nzA.g * .4 + .10 * vent ) * max( vent, smoothstep( .72, 1., cone ) );
      col = mix( col, col * vec3( 1.75, 1.02, .80 ), v * rust * .75 ); col = mix( col, vec3( .42, .36, .12 ) * ( .5 + .9 * mh ), v * sul * .62 ); } }
  // ---- soft-ground disturbance: wheel troughs, berms, tread print
  float film = 0., press = clamp( -rut * 5., 0., 1. ); vec2 tr = vec2( 0. );
#if TERRAIN_TIER > 0
  if( f0 > .3 && churn > .04 && dist < 26. ){ ivec2 tc = ivec2( floor( P.xz * 8. + .5 ) ); vec4 t = texelFetch( tTrk, tc & 511, 0 );
    if( t.a > .02 ){ float an2 = t.r * 6.28319; vec2 D = vec2( cos( an2 ), sin( an2 ) ), d2 = P.xz - vec2( tc ) * .125; float al = t.g + dot( d2, D ) / .19, la = ( t.b * 2. - 1. ) + dot( d2, vec2( -D.y, D.x ) ) / .2, side = step( 0., la ), aa = abs( la );
      vec3 e = vec3( 0., .06, .1 ); vec3 lug; for( int q = 0; q < 3; q++ ){ float ph = fract( al + ( q == 1 ? e.y : 0. ) + side * .5 + ( aa + ( q == 2 ? e.z : 0. ) ) * .55 ), l = smoothstep( .10, .22, ph ) * smoothstep( .64, .52, ph ); l *= smoothstep( .05, .13, aa ) * smoothstep( 1.02, .92, aa ); lug[q] = l; }
      float str = t.a * smoothstep( 26., 14., dist ) * smoothstep( .04, .3, churn ) * ( .35 + .65 * max( mud, max( snow, sand * .8 ) ) ); vec2 dl = vec2( ( lug.y - lug.x ) / ( e.y * .19 ), ( lug.z - lug.x ) / ( e.z * .2 ) * ( side * 2. - 1. ) ) * -.017 * str; tr = D * dl.x + vec2( -D.y, D.x ) * dl.y; col *= 1. - .28 * str * lug.x; } }
#endif
  if( churn > 0. ){ col *= mix( vec3( 1. ), vec3( .70, .66, .62 ), churn * ( mud + .35 * sand ) ); col = mix( col, col * vec3( .80, .84, .90 ), snow * press * .8 ); col = mix( col, vec3( .30, .25, .20 ) * ( .7 + .6 * mh ), snow * churn * smoothstep( .30, .55, press * churn + .25 * ( nzC.r - .5 ) ) * .55 ); rough = mix( rough, .5, churn * mud * .8 ); }
  // ---- water: damp ground, seep in deep mud ruts, rain puddles
  float wet = clamp( max( aux.a * ( 1. - outer ), uWet * ( .55 + .45 * nzC.r ) ) + churn * mud * .45, 0., 1. ) * ( 1. - snow );
  film = mud * smoothstep( .055, .12, -rut + .05 * ( nzC.g - .5 ) - .04 * mh ) * smoothstep( .3, .6, wet );
  film = max( film, uWet * smoothstep( .62, .78, nzA.g * .55 + ( 1. - mh ) * .25 + press * .3 + mud * .12 ) * smoothstep( .16, .05, steep ) * ( 1. - snow ) * ( 1. - sand * .6 ) );
  col *= mix( 1., .46, wet * poro ); rough = mix( rough, rough * .55, wet * .8 ); spec = mix( spec, 1., wet );
  g *= 1. - ( TERRAIN_TIER > 2 ? .78 : .45 ) * wet * mud;
  // ---- lake ice: dark glass with pressure cracks under wind-blown snow
  float ice = aux.b * ( 1. - outer ); if( ice > .02 ){ vec4 c1 = texture( tNoise, P.xz * .024 + .5 ), c2 = texture( tNoise, P.zx * .083 ); float drift = smoothstep( .47, .60, nzA.r * .6 + nzC.r * .25 + nzB.g * .2 - churn * .2 ), crack = smoothstep( .93, .985, c1.b ) * ( .35 + .65 * c2.g ) + .5 * smoothstep( .93, .985, c2.b ) * smoothstep( .5, .62, c1.g ), cloud = smoothstep( .35, .7, c2.r ); vec3 ic = mix( vec3( .022, .042, .050 ), vec3( .15, .19, .205 ), cloud * .55 ) + crack * vec3( .34, .38, .40 ); float k = smoothstep( .3, .7, ice ) * ( 1. - drift ); col = mix( col, ic, k ); rough = mix( rough, .10 + .35 * crack + .12 * cloud, k ); spec = mix( spec, 1., k ); g *= 1. - k * .96; snow *= 1. - k; sl *= 1. - k * .9; }
  // ---- normal, occlusion
  float nf = mix( 1., .75, smoothstep( 60., 400., dist ) ); gN = normalize( normalize( vec3( -sl.x - tr.x, 1., -sl.y - tr.y ) ) + g * nf );
  if( film > 0. ){ vec2 rp = ( texture( tNoise, P.xz * .55 + uTime * .02 ).rg - .5 ) * ( .03 + .12 * uWet ); gN = normalize( mix( gN, vec3( rp.x, 1., rp.y ), film ) ); col = mix( col, col * .55 + vec3( .012, .010, .007 ), film ); rough = mix( rough, .06, film ); spec = mix( spec, 1., film ); }
  gAO = .30 + .70 * gAO; gAO *= mix( 1., .70 + .30 * smoothstep( .05, .6, mh ), .8 ) * ( 1. - .30 * press ); gRough = clamp( rough, .05, 1. ); gSpec = spec;
  gSun = mix( texture( tSun, muv ).r, 1., outer );
  gAO *= drUnder( P );
#if TERRAIN_TIER > 2
  gSun *= gMicro;
#endif
  gGlint = 0.; if( snow > .3 && dist < 45. ){ vec2 cp = P.xz * 95.; vec2 ci = floor( cp ); vec3 h3 = fract( sin( vec3( dot( ci, vec2( 12.99, 78.23 ) ), dot( ci, vec2( 39.35, 11.13 ) ), dot( ci, vec2( 73.16, 52.24 ) ) ) ) * 43758.55 ); vec3 mn = normalize( vec3( h3.x - .5, .45, h3.y - .5 ) ), hv = normalize( uSunDir + normalize( cameraPosition - P ) ); gGlint = snow * smoothstep( .985, .999, dot( mn, hv ) ) * smoothstep( .45, .1, length( fract( cp ) - .5 ) ) * smoothstep( 30., 8., dist ) * 2.2; }
}
`;

// hooks a terrainSurface() implementation into the standard lighting model; shared with terrain-lite.js
export function patchFragment(src, pars) {
  const lights = THREE.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\(\s*directionalLight,\s*directLight\s*\);/g, '$& directLight.color *= gSun;');
  return src.replace('#include <common>', '#include <common>\n' + pars)
    .replace('#include <map_fragment>', 'vec3 tCol; terrainSurface( tCol ); diffuseColor.rgb = tCol;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
    .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( ( viewMatrix * vec4( gN, 0. ) ).xyz ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
    .replace('#include <normal_fragment_maps>', '')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= gSpec;')
    .replace('#include <lights_fragment_begin>', lights)
    .replace('#include <aomap_fragment>', `{ vec3 al = material.diffuseColor, k1 = 2.0404 * al - .3324, k2 = -4.7951 * al + .6417, k3 = 2.7552 * al + .6903, ao3 = max( vec3( gAO ), ( ( gAO * k1 + k2 ) * gAO + k3 ) * gAO ); reflectedLight.indirectDiffuse *= ao3; reflectedLight.indirectSpecular *= gAO; reflectedLight.directDiffuse *= mix( 1., gAO, .35 ); reflectedLight.directSpecular += gGlint * gSun * reflectedLight.directDiffuse; }`);
}

// the pixel this fragment lands on, worked out from its view position (see DRPX in pc-look.js)
const PIXEL = '#define DRPX ( floor( ( .5 - .5 * vViewPosition.xy * uPJ.xy / vViewPosition.z ) * vec2( textureSize( tPrev, 0 ) ) ) + .5 )\n';
export function terrainMaterial(ctx, tex, U) {
  const pc = ctx.q.pc > 1, tier = pc ? 3 : { low: 0, medium: 1 }[ctx.q.name] ?? 2, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }); m.name = 'terrain';
  m.defines = { ...m.defines, TERRAIN_TIER: tier };
  m.onBeforeCompile = s => {
    for (const k in tex) s.uniforms[k] = { value: tex[k] }; Object.assign(s.uniforms, U, { uWet: ctx.uniforms.uWet, uTime: ctx.uniforms.uTime, uSunDir: ctx.uniforms.uSunDir });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0., 1., 0. );').replace('#include <begin_vertex>', VERT_MAIN);
    s.fragmentShader = patchFragment(s.fragmentShader, (pc ? PIXEL + SSR : '') + FRAG_PARS);
    // wet ruts, puddles and lake ice mirror whatever stood behind them in the last frame
    if (pc) { ssrUniforms(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float mir = smoothstep( .34, .12, gRough ); if( mir > .02 ){ vec3 V = normalize( cameraPosition - vP ), N = gN; N.y = max( N.y, .05 ); vec3 R = reflect( -V, N ); R.y = max( R.y, .015 ); vec4 q = drSSR( vP + N * .03, R, .12, 160. ); outgoingLight += ( q.rgb * drFr( dot( V, N ) ) * gAO - reflectedLight.indirectSpecular ) * q.a * mir; } }\n#include <opaque_fragment>`); }
    m.userData.shader = s;
  };
  m.customProgramCacheKey = () => 'deeprut-terrain-' + tier; return m;
}
