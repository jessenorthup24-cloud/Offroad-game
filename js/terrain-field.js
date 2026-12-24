// Sub-grid ground: turns the 2 m world grids into a continuous surface with decimetre relief, trail ruts, ledges and the soft layer.
// DOM-free. The runtime fills its near-field windows from evalAt(), so tyres and pixels see exactly the same ground.
import { mulberry, sat, smooth, lerp, clamp } from './noise.js';
import { N, CELL, HALF, AMPN, rutWander } from './terrain-gen.js';

// ---------------------------------------------------------------- tileable detail heights (CPU only)
export const TS = 256;
function periodic(seed) {                           // tileable gradient noise: f(u,v,period)
  const r = mulberry(seed), G = new Float32Array(512 * 2), P = new Uint8Array(1024); for (let i = 0; i < 256; i++) { P[i] = i; const a = r() * 6.2832; G[i * 2] = Math.cos(a); G[i * 2 + 1] = Math.sin(a); } for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0, t = P[i]; P[i] = P[j]; P[j] = t; } for (let i = 256; i < 1024; i++) P[i] = P[i & 255];
  return (u, v, p) => { const i = Math.floor(u), j = Math.floor(v), x = u - i, y = v - j, i0 = ((i % p) + p) % p, j0 = ((j % p) + p) % p, i1 = (i0 + 1) % p, j1 = (j0 + 1) % p, fx = x * x * x * (x * (x * 6 - 15) + 10), fy = y * y * y * (y * (y * 6 - 15) + 10), g = (a, b, dx, dy) => { const h = P[P[a] + b] * 2; return G[h] * dx + G[h + 1] * dy; };
    return 1.55 * lerp(lerp(g(i0, j0, x, y), g(i1, j0, x - 1, y), fx), lerp(g(i0, j1, x, y - 1), g(i1, j1, x - 1, y - 1), fx), fy); };
}
function worley(seed, p) {                           // tileable cellular: returns [f1, f2, cell random]
  const r = mulberry(seed), X = [], Y = [], R = []; for (let i = 0; i < p * p; i++) { X.push(r()); Y.push(r()); R.push(r()); }
  return (u, v, o) => { const i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, c = 0; for (let q = -1; q < 2; q++)for (let t = -1; t < 2; t++) { const k = (((j + q) % p + p) % p) * p + ((i + t) % p + p) % p, dx = i + t + X[k] - u, dy = j + q + Y[k] - v, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; c = R[k]; } else if (d < b) b = d; } o[0] = Math.sqrt(a); o[1] = Math.sqrt(b); o[2] = c; return o; };
}
// tile edge length in metres per detail type: hummock, clod, cobble, sastrugi, block, rope
export const TILE = [41, 17, 13, 23, 19, 15];
let cache = null;
export function detailTiles() {
  if (cache) return cache; const T = TILE.map(() => new Float32Array(TS * TS)), n1 = periodic(11), n2 = periodic(23), n3 = periodic(37), w1 = worley(5, 26), w2 = worley(8, 11), w3 = worley(9, 24), o = [0, 0, 0];
  for (let j = 0, k = 0; j < TS; j++) for (let i = 0; i < TS; i++, k++) { const u = i / TS, v = j / TS;
    // hummocks / moguls: 1.5 – 5 m rounded bumps with tighter hollows
    { const a = n1(u * 12, v * 12, 12), b = n2(u * 23, v * 23, 23), c = n3(u * 41, v * 41, 41); const q = a * .62 + b * .5 + c * .22; T[0][k] = q > 0 ? q * .9 : q * 1.15; }
    // clods and roots: lumps plus thin meandering ridges
    { const a = n1(u * 21, v * 21, 21), b = n2(u * 38, v * 38, 38), root = 1 - Math.abs(n3(u * 9 + a * .12, v * 9, 9)) * 9; T[1][k] = a * .55 + b * .55 + Math.max(0, root) * .75 - .12; }
    // cobbles: packed rounded stones of ~0.5 m, a third of them missing
    { w1(u * 26, v * 26, o); const s = o[2] > .34 ? Math.sqrt(Math.max(0, 1 - (o[0] / .62) ** 2)) * (.45 + .75 * o[2]) : 0; T[2][k] = s * .95 - .32 + .25 * n2(u * 31, v * 31, 31); }
    // sastrugi: wind-carved, steep on the lee side, broken up along the crest (wind along +X)
    { const ph = u * 17 + .9 * n1(u * 7, v * 11, 77) + .35 * n2(u * 13, v * 29, 377), t = ph - Math.floor(ph), s = t < .74 ? Math.sin(t / .74 * 1.5708) : (1 - t) / .26; T[3][k] = (s - .5) * (.35 + .9 * sat(.55 + n3(u * 9, v * 14, 126))); }
    // clinker: tilted angular blocks of different heights with gaps
    { w2(u * 11 + .12 * n1(u * 30, v * 30, 30), v * 11, o); const gap = smooth(.02, .16, o[1] - o[0]), h2 = o[2]; w3(u * 24, v * 24, o); const g2 = smooth(.03, .2, o[1] - o[0]); T[4][k] = (h2 * 1.5 - .45) * gap + (o[2] * .6 - .2) * g2 * gap - .25; }
    // pahoehoe: bunched rope folds
    { const b = n1(u * 5, v * 5, 5), ph = (u * 0 + v * 15 + 1.8 * b + .5 * n2(u * 10, v * 10, 10)), s = Math.abs(Math.sin(ph * Math.PI)); T[5][k] = (Math.pow(s, .7) - .55) * (.5 + .7 * sat(.5 + n3(u * 4, v * 4, 4))) + .5 * b; }
  }
  // 1-2-1 filter keeps the relief representable by the near mesh
  for (const A of T) { const B = A.slice(), m = TS - 1; for (let j = 0; j < TS; j++)for (let i = 0; i < TS; i++) { const k = j * TS + i, l = j * TS + ((i - 1) & m), r = j * TS + ((i + 1) & m), u = ((j - 1) & m) * TS + i, d = ((j + 1) & m) * TS + i; A[k] = .4 * B[k] + .15 * (B[l] + B[r] + B[u] + B[d]); } }
  return cache = T;
}

const hsh = (i, s) => { let h = Math.imul(i | 0, 374761393) + Math.imul(s | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const n1d = (x, s) => { const i = Math.floor(x), t = x - i, f = t * t * (3 - 2 * t); return lerp(hsh(i, s), hsh(i + 1, s), f); };      // [0,1]

// Per-trail character: rut depth, washboard, potholes, mogul boost
export function trailChar(p) { const b = p.biome, d = p.diff; return { rut: [.075 + .05 * d, .085, .11 + .02 * d, .075 + .008 * d, .14][b] * (p.id === 'canyon_rim' ? .2 : 1), wash: [.010, .020, .004, .016, 0][b] * (d < 4 ? 1 : 0), pot: [.09, .05, .05, .05, 0][b], mog: [0, .0, .03, .05, .11, .07][d] * (b === 4 ? .8 : 1), crown: d < 3 ? .05 : .02, whoop: [.17, .15, .14, .15, .20][b] * (d > 4 ? 0 : 1), ditch: [.24, .26, .14, .20, 0][b] * (d > 4 ? .5 : 1) }; }

/** Build the evaluator. out = {h, soft, churn, rut}: visible surface, soft depth, pre-existing churn 0..1, pre-existing rut depth (<=0). */
export function createField(W) {
  const { H, A, tI, paths } = W, T = detailTiles(), chars = paths.map(trailChar), a = new Float32Array(AMPN), T0 = T[0], T1 = T[1], T2 = T[2], T3 = T[3], T4 = T[4], T5 = T[5], M = TS - 1, K = TILE.map(t => TS / t);
  const tile = (A, x, z, q) => { let u = x * q + 65536, v = z * q + 65536; const i = u | 0, j = v | 0; u -= i; v -= j; const r0 = (j & M) * TS, r1 = ((j + 1) & M) * TS, c0 = i & M, c1 = (i + 1) & M; return (A[r0 + c0] * (1 - u) + A[r0 + c1] * u) * (1 - v) + (A[r1 + c0] * (1 - u) + A[r1 + c1] * u) * v; };
  const out = { h: 0, soft: 0, churn: 0, rut: 0 };
  // Catmull-Rom through the 2 m grid (interpolating, so distant grid-spaced vertices agree with it)
  function baseAt(x, z) {
    let u = (x + HALF) / CELL, v = (z + HALF) / CELL; if (u < 1 || v < 1 || u >= N - 2 || v >= N - 2) return W.coarse(x, z);
    const i = u | 0, j = v | 0; u -= i; v -= j; const u2 = u * u, u3 = u2 * u, a0 = -.5 * u + u2 - .5 * u3, a1 = 1 - 2.5 * u2 + 1.5 * u3, a2 = .5 * u + 2 * u2 - 1.5 * u3, a3 = -.5 * u2 + .5 * u3, v2 = v * v, v3 = v2 * v;
    let k = (j - 1) * N + i - 1; const r0 = H[k] * a0 + H[k + 1] * a1 + H[k + 2] * a2 + H[k + 3] * a3; k += N; const r1 = H[k] * a0 + H[k + 1] * a1 + H[k + 2] * a2 + H[k + 3] * a3; k += N; const r2 = H[k] * a0 + H[k + 1] * a1 + H[k + 2] * a2 + H[k + 3] * a3; k += N; const r3 = H[k] * a0 + H[k + 1] * a1 + H[k + 2] * a2 + H[k + 3] * a3;
    return r0 * (-.5 * v + v2 - .5 * v3) + r1 * (1 - 2.5 * v2 + 1.5 * v3) + r2 * (.5 * v + 2 * v2 - 1.5 * v3) + r3 * (-.5 * v2 + .5 * v3);
  }
  // strata ledges: remaps elevation so slopes break into treads and near-vertical risers
  const stair = (e, P, riser) => { const u = e / P, i = Math.floor(u), t = u - i; return (i + (t < 1 - riser ? t * .12 : .12 * (1 - riser) + (1 - .12 * (1 - riser)) * smooth(0, 1, (t - 1 + riser) / riser))) * P; };
  function evalAt(x, z, coarse = false) {
    let h = baseAt(x, z), u = (x + HALF) / CELL, v = (z + HALF) / CELL; out.soft = out.churn = out.rut = 0;
    if (!(u >= 1 && v >= 1 && u < N - 2 && v < N - 2)) { out.h = h; return out; }
    const i = u | 0, j = v | 0; u -= i; v -= j; const k0 = (j * N + i) * AMPN, k1 = k0 + N * AMPN, w0 = (1 - u) * (1 - v) / 255, w1 = u * (1 - v) / 255, w2 = (1 - u) * v / 255, w3 = u * v / 255; for (let q = 0; q < AMPN; q++) a[q] = A[k0 + q] * w0 + A[k0 + AMPN + q] * w1 + A[k1 + q] * w2 + A[k1 + AMPN + q] * w3;
    let soft = a[8] * .75; const hum = tile(T0, x, z, K[0]); let mog = 0, lat = 99, tr = 0, ch = null, s = 0, gy = 0;
    // ---- trail space
    const ti = tI[(v > .5 ? j + 1 : j) * N + (u > .5 ? i + 1 : i)];
    if (ti >= 0) { const p = paths[ti >> 13]; let b = ti & 8191, bd = 1e9; const n = p.n; for (let q = Math.max(0, b - 3), e = Math.min(n - 1, b + 3); q <= e; q++) { const dx = p.x[q] - x, dz = p.z[q] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = q; } } const dx = x - p.x[b], dz = z - p.z[b], al = dx * p.tx[b] + dz * p.tz[b]; s = b * p.ds + al; lat = -dx * p.tz[b] + dz * p.tx[b]; const e = Math.min(s, p.len - s); tr = smooth(p.hw + 1.2, p.hw - .6, Math.abs(lat)) * smooth(16, 34, e); if (tr > 0) { gy = (p.y[Math.min(n - 1, b + 4)] - p.y[Math.max(0, b - 4)]) / (8 * p.ds); ch = chars[ti >> 13]; mog = ch.mog * tr; } else lat = 99; }
    // ---- relief
    let r = (a[0] * .3 + mog) * hum; if (a[2] > .004) r += a[2] * .3 * tile(T2, x, z, K[2]); if (a[3] > .004) r += a[3] * .3 * tile(T3, x, z, K[3]); if (a[4] > .004) r += a[4] * .3 * tile(T4, x, z, K[4]); if (a[5] > .004) r += a[5] * .3 * tile(T5, x, z, K[5]);
    const clod = coarse ? 0 : tile(T1, x, z, K[1]); r += a[1] * .3 * clod;
    if (a[6] > .02 || a[7] > .02) { const m = tile(T0, x + 9.3, z - 4.1, K[0] * .45); if (a[7] > .02) { const e = h + m * 1.1; h += a[7] * (stair(e, 2.7, .3) - e); } if (a[6] > .02) { const P = .46, e = h + m * .3 + r * .5; h += a[6] * (stair(e, P, .16) - e + m * .15); } }
    // ---- ruts, washboard, potholes, crown
    if (ch) { const wn = rutWander(s), dp = ch.rut * (.3 + 1.0 * n1d(s / 8.3, 7)) * (.5 + .9 * sat(soft * 4)), g = x => { const q = Math.abs(Math.abs(x) - .87); return smooth(.37, .13, q) - .30 * smooth(.22, 0, Math.abs(q - .52)); }; const r1 = g(lat - wn), r2 = g(lat - wn - (n1d(s / 27, 9) - .5) * 1.7) * .55, rr = Math.max(r1, r2) + Math.min(0, Math.min(r1, r2)); const D = dp * rr * tr; h -= D; if (D > 0) { out.rut = -D; soft = Math.max(soft - D * .75, soft * .3); out.churn = tr * sat(rr) * sat(.35 + soft * 2.2) * .8; }
      h += ch.crown * tr * (1 - Math.min(1, Math.abs(lat) / 3)); if (!coarse && ch.wash) { const wb = smooth(.52, .7, n1d(s / 23, 21)) * tr; if (wb > 0) h += ch.wash * wb * Math.sin((s + .12 * hum) * 8.6); }
      // whoops: trains of 4-7 rollers driven up by traffic; ditches: runoff cutting across the road. Only on gentle grades.
      const gr = Math.abs(gy), fl = smooth(.13, .06, gr); if (fl > 0) { if (ch.whoop) { const wv = smooth(.56, .74, n1d(s / 31, 41)) * fl * tr; if (wv > 0) h += ch.whoop * wv * .5 * Math.sin(s * 1.28 + .3 * lat * (n1d(s / 40, 43) - .5)) * (.7 + .6 * n1d(s / 5, 44)); }
        if (ch.ditch) { const c = Math.floor(s / 21), q = hsh(c, 51); if (q > .42) { const ds = s - (c + .3 + .4 * hsh(c, 52)) * 21 - lat * (hsh(c, 53) - .5) * .9 - .35 * hum, wd = .75 + .7 * hsh(c, 54); const e = ds / wd; if (e > -2.2 && e < 2.2) h -= ch.ditch * (.45 + .8 * (q - .42)) * (Math.exp(-e * e * 1.6) - .22 * Math.exp(-(e - 1.55) * (e - 1.55) * 3)) * fl * tr; } } }
      if (ch.pot) { const c = Math.floor(s / 5.5), q = hsh(c, 77); if (q > .6) { const px = (c + .5) * 5.5 - s, pl = (hsh(c, 5) - .5) * 4.4 - lat, rr2 = (px * px + pl * pl) / ((.35 + .5 * hsh(c, 6)) ** 2); if (rr2 < 2) h -= ch.pot * (q - .3) * smooth(1.5, .2, rr2) * tr; } } }
    // ---- soft layer: levels itself a little over the rough firm ground
    soft = Math.max(0, soft * (1 - .22 * hum)); out.h = h + r * (1 - .45 * sat(soft * 2.2)); out.soft = soft; return out;
  }
  // firm layer irregularity under mud/snow (stones, roots): always <= visible surface
  return { evalAt, baseAt, tile: (q, x, z) => tile(T[q], x, z, K[q]), chars };
}

/** Tileable RGBA8 noise for the shaders. R: 8-cycle fBm, G: 5-cycle fBm (other seed), B: cellular fracture lines, A: fine grain. */
export function noiseTile() {
  const n1 = periodic(101), n2 = periodic(211), wc = worley(77, 7), oc = [0, 0, 0], D = new Uint8Array(TS * TS * 4), fb = (n, u, v, p, o) => { let a = .5, s = 0; for (let k = 0; k < o; k++) { s += a * n(u * p, v * p, p); a *= .55; p *= 2; } return s; };
  for (let j = 0, k = 0; j < TS; j++) for (let i = 0; i < TS; i++, k += 4) { const u = i / TS, v = j / TS; D[k] = clamp(.5 + .62 * fb(n1, u, v, 8, 4), 0, 1) * 255; D[k + 1] = clamp(.5 + .62 * fb(n2, u, v, 5, 4), 0, 1) * 255; wc(u * 7 + .10 * n1(u * 22, v * 22, 22), v * 7 + .10 * n2(u * 22, v * 22, 22), oc); D[k + 2] = clamp(1 - (oc[1] - oc[0]) * 1.6, 0, 1) * 255; D[k + 3] = clamp(.5 + .7 * fb(n2, u, v, 48, 2), 0, 1) * 255; }
  return D;
}
