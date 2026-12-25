// DEEPRUT world generator. DOM-free and deterministic: runs in the browser and in node (tools/terrain_check.mjs).
// Produces 2 m grids (1024²). Grid vertex i sits at x = -1024 + 2 i (same for z). Everything finer than 2 m lives in terrain-field.js.
import { COURSES, carveCourses } from './courses.js';
import { WORLD, LAYER as L, BIOMES, POIS, TRAILS, LINKS, SURFACE } from './config.js';
import { Simplex, mulberry, clamp, lerp, sat, smooth } from './noise.js';

export const N = 1024, CELL = 2, HALF = 1024;          // playable heightfield
export const CN = 256, CCELL = 32, CHALF = 4096;       // horizon heightfield (beyond the map edge)
export const BN = 257, BCELL = 8;                      // biome weight grid
export const AMP = { HUM: 0, CLOD: 1, COBBLE: 2, SAST: 3, BLOCK: 4, ROPE: 5, STEP: 6, STRATA: 7, SOFT: 8, WETNESS: 9 }, AMPN = 10;

// ---------------------------------------------------------------- authored layout
// Elevation guide for the trail control points (same order as TRAILS[].pts). The landforms are shaped around this surface.
const GUIDE = {
  taiga_main: [20, 19, 17, 19, 22, 18, 14, 12], taiga_bog: [22, 15, 12, 14, 30],
  canyon_main: [20, 20, 21, 23, 25, 27, 29, 30, 32], canyon_rim: [32, 43, 59, 55, 41, 23],
  alpine_main: [20, 34, 50, 66, 84, 106], alpine_top: [106, 118, 126, 120, 142, 158, 176],
  volc_main: [20, 22, 24, 28, 31, 35], volc_crawl: [35, 40, 47, 52, 46, 42, 50, 42, 35],
  dunes_main: [20, 18, 16, 15, 14, 12], dunes_run: [12, 17, 20, 15, 18, 22, 31, 20, 12],
  alpine_switch: [106, 116, 126, 138, 150, 163, 176],
};
// Extra signed-off track that the contract list does not have: the switchback bench road from the lodge to the summit lookout.
export const EXTRA_TRAILS = [
  { id: 'alpine_switch', name: 'Frostfang Switchbacks', biome: 2, w: 5.5, diff: 3, pts: [[130, -520], [238, -556], [166, -602], [272, -642], [184, -690], [282, -732], [190, -800]] },
];
export const ALL_TRAILS = [...TRAILS, ...EXTRA_TRAILS];
const ANCHORS = [[900, -420, 40], [930, 200, 45], [560, 330, 24], [900, 900, 24], [300, 900, 20], [0, 760, 22], [-500, 900, 20], [-930, 300, 24], [-930, -80, 40], [-900, -600, 48], [-650, -760, 70], [-300, -520, 80], [-420, -900, 130], [60, -960, 170], [420, -880, 140], [420, -560, 80], [330, -330, 50], [-930, 800, 16], [250, 160, 21], [-260, -330, 52]];
export const RIVER_PTS = [[-215, -420], [-190, -300], [-178, -190], [-172, -60], [-152, 50], [-118, 128], [-95, 235], [-150, 350], [-235, 432], [-330, 486], [-420, 512], [-492, 470], [-590, 492], [-700, 486], [-800, 560], [-850, 690]];
const RIVER_Y = [41, 34, 27.5, 19.8, 17.2, 15.4, 14.3, 13.5, 12.9, 12.3, 11.9, 11.5, 11.1, 10.7, 10.2, 9.6];       // authored water levels: the valley is graded to them
const SLOTS = [[[700, -150], [730, -235], [705, -320], [745, -410]], [[450, -190], [395, -262], [410, -345], [372, -420]], [[610, -265], [600, -170], [560, -105], [575, -40]], [[790, -60], [868, -92], [905, -170]]];
const FISSURES = [[[-720, -230], [-790, -215], [-868, -240]], [[-560, -400], [-520, -375], [-505, -350]], [[-845, -330], [-880, -400], [-860, -480]], [[-640, -560], [-600, -600], [-520, -610]]];
const CONE = { x: -612, z: -335, r: 150, rim: 30, h: 62 };
const LAKES = [
  { id: 'blackwater', x: -862, z: 712, r: 84, kind: 'lake', depth: 3.2 },
  { id: 'frozen', x: -132, z: -716, r: 60, kind: 'ice', depth: 0 },
  { id: 'oasis', x: 372, z: 548, r: 25, kind: 'oasis', depth: 1.7 },
];
const BOGS = [[-322, 590, 46], [-262, 652, 34], [-412, 640, 44], [-585, 585, 38], [-505, 610, 36], [-430, 330, 30], [-215, 540, 32], [-90, 420, 34], [-700, 590, 36], [-560, 300, 34]];

// ---------------------------------------------------------------- small helpers
export function spline(pts, step = 1) {           // uniform Catmull-Rom through pts, resampled at ~step m
  const P = i => pts[clamp(i, 0, pts.length - 1)], xs = [], zs = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const a = P(k - 1), b = P(k), c = P(k + 1), d = P(k + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.6));
    for (let i = 0; i < n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); xs.push(f(0)); zs.push(f(1)); }
  }
  xs.push(P(1e9)[0]); zs.push(P(1e9)[1]);
  const cum = [0]; for (let i = 1; i < xs.length; i++) cum.push(cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], zs[i] - zs[i - 1]));
  const len = cum[cum.length - 1], n = Math.round(len / step) + 1, x = new Float32Array(n), z = new Float32Array(n), tx = new Float32Array(n), tz = new Float32Array(n); let j = 0;
  for (let i = 0; i < n; i++) { const s = len * i / (n - 1); while (j < cum.length - 2 && cum[j + 1] < s) j++; const t = sat((s - cum[j]) / (cum[j + 1] - cum[j] || 1)); x[i] = lerp(xs[j], xs[j + 1], t); z[i] = lerp(zs[j], zs[j + 1], t); }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = x[b] - x[a], dz = z[b] - z[a], l = Math.hypot(dx, dz) || 1; tx[i] = dx / l; tz[i] = dz / l; }
  return { n, len, ds: len / (n - 1), x, z, tx, tz, y: new Float32Array(n) };
}
function guideAt(pts, g, path) {                   // guide elevation per spline sample (nearest control points, linear in arc length)
  const at = pts.map(p => { let b = 0, bd = 1e9; for (let i = 0; i < path.n; i++) { const d = (path.x[i] - p[0]) ** 2 + (path.z[i] - p[1]) ** 2; if (d < bd - 1e-3) { bd = d; b = i; } } return b; });
  at[0] = 0; at[at.length - 1] = path.n - 1; for (let i = 0; i < path.n; i++) { let k = 0; while (k < at.length - 2 && at[k + 1] < i) k++; path.y[i] = lerp(g[k], g[k + 1], smooth(at[k], at[k + 1], i)); }
}
function polyDist(poly, x, z) { let b = 1e9; for (let i = 0; i < poly.length - 1; i++) { const ax = poly[i][0], az = poly[i][1], ex = poly[i + 1][0] - ax, ez = poly[i + 1][1] - az, t = sat(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)), dx = ax + ex * t - x, dz = az + ez * t - z, d = dx * dx + dz * dz; if (d < b) b = d; } return Math.sqrt(b); }
const h1 = i => { let h = Math.imul(i | 0, 374761393) + Math.imul(3, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** Slow side-to-side wander of the wheel tracks along a trail (m). Shared by geometry and shading. */
export const rutWander = s => { const u = s / 19, i = Math.floor(u), t = u - i, f = t * t * (3 - 2 * t); return (h1(i) + (h1(i + 1) - h1(i)) * f - .5) * .5; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
// Canyon stratigraphy: soft potential -> stepped elevation. Flat segments are shale benches, steep ones are sandstone cliffs, the ramps under cliffs are talus.
const STRATA = [[-99, -99], [27, 27], [30, 30.2], [33, 35.5], [34.1, 44.5], [47, 48.5], [50, 53], [51.2, 63.5], [76, 67], [80, 73], [81.4, 88], [110, 91], [900, 95]];
function strata(e) { let i = 1; while (STRATA[i][0] < e) i++; const a = STRATA[i - 1], b = STRATA[i]; return a[1] + (b[1] - a[1]) * (e - a[0]) / (b[0] - a[0]); }

export async function generateWorld({ seed = WORLD.seed, onProgress = null } = {}) {
  const S = new Simplex(seed), S2 = new Simplex(seed ^ 0x51ed), rng = mulberry(seed * 7 + 3), now = () => performance.now(), t0 = now(); let tl = t0; const timing = {}; let tm = t0;
  const mark = k => { const t = now(); timing[k] = Math.round(t - tm); tm = t; };
  const tick = async p => { if (now() - tl > 70) { onProgress?.(p); await new Promise(r => setTimeout(r, 0)); tl = now(); } };
  const NN = N * N, H = new Float32Array(NN);
  const paths = ALL_TRAILS.map(t => { const p = spline(t.pts, 1); guideAt(t.pts, GUIDE[t.id], p); return Object.assign(p, { id: t.id, name: t.name, biome: t.biome, w: t.w, diff: t.diff, pts: t.pts }); });
  const river = spline(RIVER_PTS, 1);

  // ---- biome weights on an 8 m grid: softmax of noise-warped distances. Channel 5 = hub meadow.
  const B = new Float32Array(BN * BN * 6), dTrail = new Float32Array(BN * BN).fill(1e4);
  for (let j = 0, k = 0; j < BN; j++) for (let i = 0; i < BN; i++, k += 6) {
    const x = i * BCELL - HALF, z = j * BCELL - HALF, wx = x + 75 * S.fbm(x / 300, z / 300, 3) + 14 * S.n(x / 46, z / 46), wz = z + 75 * S.fbm(x / 300 + 40, z / 300 - 7, 3) + 14 * S.n(x / 46 + 9, z / 46); let m = 1e9; const d = [];
    for (const b of BIOMES) d.push(Math.hypot(wx - b.x, wz - b.z)); d.push(Math.hypot(wx, wz) * 1.95 + 40); for (const v of d) m = Math.min(m, v);
    let s = 0; for (let q = 0; q < 6; q++) s += B[k + q] = Math.exp(-(d[q] - m) / 42); for (let q = 0; q < 6; q++) B[k + q] /= s;
  }
  // chamfer distance to the nearest trail (8 m grid) = corridor field
  for (const p of paths) for (let i = 0; i < p.n; i += 3) { const gi = Math.round((p.x[i] + HALF) / BCELL), gj = Math.round((p.z[i] + HALF) / BCELL); for (let a = -1; a < 2; a++)for (let b = -1; b < 2; b++) { const u = gi + a, v = gj + b; if (u < 0 || v < 0 || u >= BN || v >= BN) continue; const d = Math.hypot(u * BCELL - HALF - p.x[i], v * BCELL - HALF - p.z[i]); if (d < dTrail[v * BN + u]) dTrail[v * BN + u] = d; } }
  { const D = BCELL, E = BCELL * 1.4142, T = dTrail; for (let j = 0; j < BN; j++)for (let i = 0; i < BN; i++) { const k = j * BN + i; let v = T[k]; if (i) v = Math.min(v, T[k - 1] + D); if (j) { v = Math.min(v, T[k - BN] + D); if (i) v = Math.min(v, T[k - BN - 1] + E); if (i < BN - 1) v = Math.min(v, T[k - BN + 1] + E); } T[k] = v; }
    for (let j = BN - 1; j >= 0; j--)for (let i = BN - 1; i >= 0; i--) { const k = j * BN + i; let v = T[k]; if (i < BN - 1) v = Math.min(v, T[k + 1] + D); if (j < BN - 1) { v = Math.min(v, T[k + BN] + D); if (i < BN - 1) v = Math.min(v, T[k + BN + 1] + E); if (i) v = Math.min(v, T[k + BN - 1] + E); } T[k] = v; } }
  // guide surface (32 m grid) by inverse-distance weighting of trail elevations and hand-placed anchors
  const GN = 65, G = new Float32Array(GN * GN), src = []; for (const p of paths) for (let i = 0; i < p.n; i += 24) src.push(p.x[i], p.z[i], p.y[i], 1); for (const a of ANCHORS) src.push(a[0], a[1], a[2], 5);
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = i * 32 - HALF, z = j * 32 - HALF; let s = 0, w = 0; for (let k = 0; k < src.length; k += 4) { const d2 = (src[k] - x) ** 2 + (src[k + 1] - z) ** 2 + 500, q = src[k + 3] / (d2 * Math.sqrt(d2)); s += q * src[k + 2]; w += q; } G[j * GN + i] = s / w; }
  const bil = (A, n, cell, x, z) => { let u = (x + HALF) / cell, v = (z + HALF) / cell; u = clamp(u, 0, n - 1.001); v = clamp(v, 0, n - 1.001); const i = u | 0, j = v | 0, k = j * n + i; u -= i; v -= j; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + n] * (1 - u) + A[k + n + 1] * u) * v; };
  mark('layout'); await tick(.03);

  // ---- horizon: natural ranges beyond the map, on a 32 m grid
  const horizonH = (x, z) => { const r = Math.max(Math.abs(x), Math.abs(z)), a = smooth(960, 1700, r), b = smooth(1200, 3400, r), wx = x + 160 * S2.n(x / 700, z / 700), wz = z + 160 * S2.n(x / 700 + 5, z / 700); return 34 + 50 * a + 125 * Math.exp(-(((x - 20) / 640) ** 2)) * smooth(-500, -1000, z) + (S2.ridged(wx / 1250, wz / 1250, 3, 2.1, .40) * .84 + S2.ridged(wx / 520 + 9, wz / 520, 2, 2, .4) * .16) * (95 + 130 * a + 300 * b) - 30 * b; };
  const C = new Float32Array(CN * CN); for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) C[j * CN + i] = horizonH(i * CCELL - CHALF, j * CCELL - CHALF);
  for (let p = 0; p < 2; p++) { const T = C.slice(); for (let j = 1; j < CN - 1; j++) for (let i = 1; i < CN - 1; i++) { const k = j * CN + i; C[k] = .4 * T[k] + .1 * (T[k - 1] + T[k + 1] + T[k - CN] + T[k + CN]) + .05 * (T[k - CN - 1] + T[k - CN + 1] + T[k + CN - 1] + T[k + CN + 1]); } }
  const coarse = (x, z) => { let u = clamp((x + CHALF) / CCELL, 0, CN - 1.001), v = clamp((z + CHALF) / CCELL, 0, CN - 1.001); const i = u | 0, j = v | 0, k = j * CN + i; u -= i; v -= j; return (C[k] * (1 - u) + C[k + 1] * u) * (1 - v) + (C[k + CN] * (1 - u) + C[k + CN + 1] * u) * v; };

  // ---- landforms
  const wash = TRAILS.find(t => t.id === 'canyon_main').pts.slice(1), washY = GUIDE.canyon_main.slice(1);
  const washAt = (x, z, o) => { let b = 1e9; for (let i = 0; i < wash.length - 1; i++) { const ax = wash[i][0], az = wash[i][1], ex = wash[i + 1][0] - ax, ez = wash[i + 1][1] - az, t = sat(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)), dx = ax + ex * t - x, dz = az + ez * t - z, d = dx * dx + dz * dz; if (d < b) { b = d; o.y = lerp(washY[i], washY[i + 1], t); } } o.d = Math.sqrt(b); }, wo = { d: 0, y: 0 };
  const taiga = (x, z, g, c) => { const u = (x * .82 + z * .57), v = (-x * .57 + z * .82), dr = S.n(u / 185 + 3, v / 72), dr2 = S.n(u / 105 - 8, v / 44 + 2);     // drumlins elongated along the old ice flow
    return g + (.3 + .7 * c) * (8 * S.fbm(x / 330, z / 330, 3) + 9 * smooth(-.35, .95, dr) + 2.2 * smooth(-.3, .9, dr2) * c - 2) + 2.1 * S.fbm(x / 62, z / 62, 3) * (.35 + .65 * c) + .35 * S.n(x / 15, z / 15); };
  const hub = (x, z, g) => g + 1.5 * S.fbm(x / 110, z / 110, 3) + .34 * S.n(x / 21, z / 21) + .17 * S.n(x / 8.5, z / 8.5) - .5 * smooth(.09, .0, Math.abs(S.n(x / 75 + 4, z / 75) + .15 * S.n(x / 15, z / 15)));
  const canyon = (x, z, g, c) => { const wx = x + 17 * S.fbm(x / 85, z / 85, 3) + 4 * S.n(x / 19, z / 19), wz = z + 17 * S.fbm(x / 85 + 31, z / 85, 3) + 4 * S.n(x / 19 + 7, z / 19); washAt(wx, wz, wo);
    const fw = 15 + 15 * sat(.5 + S.n(x / 150 + 2, z / 150)), d = wo.d - fw; let e = wo.y + Math.max(0, d) * .5 + 9 * S.fbm(x / 95 + 7, z / 95, 3) * smooth(0, 50, d) + 30 * smooth(-.05, .4, S.n(x / 165 + 1.7, z / 165 - 3.1)) * smooth(45, 120, d) - 30 * smooth(.0, .55, S.n(x / 150 - 8, z / 150 + 5)) * smooth(40, 110, d);
    e = lerp(lerp(g, wo.y, smooth(60, 24, d + fw)), Math.min(e, 104), smooth(.05, 1, Math.max(c, smooth(30, 12, wo.d) * .6)));
    for (let k = 0; k < SLOTS.length; k++) { if (polyDist(SLOTS[k], x, z) > 62) continue; const sd = polyDist(SLOTS[k], wx * .4 + x * .6 + 6 * S.n(x / 23, z / 23 + k), wz * .4 + z * .6), sw = 3.6 + 1.6 * S.n(x / 40, z / 40); if (sd < 40) e = smin(e, Math.min(wo.y + 3 + sd * .02, 32) + Math.max(0, sd - sw) * 3.4, 4); }
    let h = strata(e); const top = smooth(36, 46, h); const df = top * c * smooth(-.1, .45, S.n(x / 120 + 11, z / 120)); if (df > 0) h += df * (5.2 * Math.pow(Math.abs(S.n(x / 52, z / 40)), .8) + .8 * Math.abs(S.n(x / 17 + 4, z / 17))); h += (1 - df) * .5 * S.fbm(x / 34, z / 34, 2);      // petrified-dune domes on benches and caps
    const rill = Math.abs(S.n(x / 38 + 3, z / 38) + .3 * S.n(x / 13, z / 13)), low = smooth(40, 33, h); h += low * (.45 * S.fbm(x / 13, z / 13, 2) - .55 * smooth(.16, .02, rill) * (.4 + .6 * c));      // washed-out rills and gravel bars on the canyon floor
    return h + .3 * S.n(x / 17, z / 17); };
  const alpine = (x, z, g, c, edge) => { const wx = x + 38 * S.n(x / 210, z / 210), wz = z + 38 * S.n(x / 210 + 17, z / 210), r0 = S.ridged(wx / 640 + 1.3, wz / 640 - 2.2, 5, 2.05, .46), r = r0 < .48 ? r0 : .48 + (1 - Math.exp(-(r0 - .48) * 2.6)) / 2.6, r2 = S.ridged(wx / 130 - 4, wz / 130 + 8, 3); let c2 = smooth(.02, 1, c);
    return g + smooth(.12, .8, edge) * (c2 * 40 + c2 * c2 * 150 * (r - .28)) + c2 * (11 + 16 * smooth(.35, .7, r)) * (r2 - .4) + (1 - c2) * 3 * S.fbm(x / 60, z / 60, 2) + 1.3 * S.fbm(x / 26, z / 26, 2) * (.3 + .7 * c); };
  const volcanic = (x, z, g, c) => { const dx = x - CONE.x, dz = z - CONE.z, an = Math.atan2(dz, dx), r = Math.hypot(dx, dz) * (1 + .07 * S.n(Math.cos(an) * 1.5, Math.sin(an) * 1.5 + 3) + .03 * S.n(x / 28, z / 28)), ba = ((an - 2.35 + Math.PI * 3) % (Math.PI * 2) - Math.PI) / .42, breach = Math.exp(-ba * ba); let cone = 0;
    if (r < CONE.r) { const q = (r - CONE.rim) / (CONE.r - CONE.rim); cone = q > 0 ? CONE.h * Math.pow(1 - q, 1.28) : CONE.h - 25 * (1 - (r / CONE.rim) ** 2); cone -= breach * 24 * smooth(95, 28, r); }
    const fl = S.n(x / 95 + 2, z / 95) + .45 * S.n(x / 36, z / 36) + .15 * S.n(x / 14, z / 14) + .5 * breach * smooth(260, 60, r), flow = smooth(.05, .2, fl) * (1 - smooth(20, 45, cone)), flow2 = smooth(.42, .55, fl + .1 * S.n(x / 20, z / 20)) * (1 - smooth(5, 20, cone)), rough = flow * (1.5 * Math.abs(S.n(x / 21, z / 21)) + .8 * Math.abs(S.n(x / 9, z / 9)) + .35 * S.n(x / 5, z / 5));
    const teph = (1 - flow) * smooth(-.1, .5, S.n(x / 160 + 9, z / 160)) * (1.5 * tri(x / 24 + .8 * S.n(x / 50, z / 50), .7)); let h = g + 5 * S.fbm(x / 210, z / 210, 3) * c + cone + (4.6 * flow + 3 * flow2) * (.15 + .85 * c) + rough * (.35 + .65 * c) + teph * (.4 + .6 * c);
    for (const f of FISSURES) { if (polyDist(f, x, z) > 26) continue; const fd = polyDist(f, x + 7 * S.n(x / 22, z / 22) + 2 * S.n(x / 6, z / 6), z + 7 * S.n(x / 22 + 5, z / 22)); if (fd < 12) h += 1.1 * smooth(12, 4, fd) - 6 * smooth(3.4, .6, fd); } return h; };
  // asymmetric dune profile: long convex windward ramp (wind blows +X), slip face at the angle of repose
  const dune = (ph, A, lam, slip) => { const t = ph - Math.floor(ph), lee = Math.min(.5, A / slip / lam), cst = 1 - lee - .03; if (t < cst) { const u = t / cst; return A * Math.pow(Math.sin(u * 1.5708), 1.55); } return Math.max(0, A - (t - cst) * lam * slip); };
  function tri(p, c) { const t = p - Math.floor(p); return t < c ? t / c : (1 - t) / (1 - c); }
  const dunes = (x, z, g, c) => { const wv = .7 * S.n(x / 420, z / 260) + .30 * S.n(x / 210 + 4, z / 120) + .035 * S.n(x / 80, z / 40), env = .5 + .5 * smooth(-.6, .7, S.n(x / 260 - 5, z / 150 + 1)), A = (6 + 21 * env * smooth(.05, 1, c)) * (.32 + .68 * smooth(.0, .8, c)), lam = 104; const big = dune(x / lam + wv, A, lam, .62);
    const A2 = 3.1 * smooth(-.4, .6, S.n(x / 90 + 7, z / 90)) * (.3 + .7 * c), small = dune(x / 31 + .5 * S.n(x / 60, z / 40 + 6) + .16 * S.n(x / 24, z / 15), A2, 31, .55); const lee = sat((x / lam + wv) - Math.floor(x / lam + wv) - (.97 - A / .62 / lam)) > 0 ? .12 : 1; return g - 4 + 2.2 * S.fbm(x / 260, z / 260, 2) + big + small * lee; };
  const cor = (x, z, a, b) => smooth(a, b, bil(dTrail, BN, BCELL, x, z)), bw = new Float32Array(6), CA = [[8, 80], [16, 74], [9, 150], [7, 60], [12, 95], [0, 1]];
  const weights = (x, z, o) => { let u = clamp((x + HALF) / BCELL, 0, BN - 1.001), v = clamp((z + HALF) / BCELL, 0, BN - 1.001); const i = u | 0, j = v | 0, k = (j * BN + i) * 6, k2 = k + BN * 6; u -= i; v -= j; const a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, d = u * v; for (let q = 0; q < 6; q++) o[q] = B[k + q] * a + B[k + 6 + q] * b + B[k2 + q] * c + B[k2 + 6 + q] * d; return o; };
  const LF = [taiga, canyon, alpine, volcanic, dunes, hub];
  const landRow = j => { let k = j * N; const z = j * CELL - HALF; for (let i = 0; i < N; i++, k++) { const x = i * CELL - HALF; weights(x, z, bw); const g = bil(G, GN, 32, x, z), rd = Math.max(Math.abs(x), Math.abs(z)); let h = 0, s = 0; for (let q = 0; q < 6; q++) { const w = bw[q]; if (w < .012) continue; h += w * LF[q](x, z, g, cor(x, z, CA[q][0], CA[q][1]), w); s += w; } h /= s;
      const t = rd < 770 ? 0 : smooth(795, 1010, rd + 30 * S.n(x / 120, z / 120) - 6) * smooth(26, 120, bil(dTrail, BN, BCELL, x, z)); if (t > 0) { const hh = coarse(x, z) + (1 - smooth(960, 1016, rd)) * (34 * (S2.ridged(x / 110, z / 110, 4) - .45)); h = lerp(h, Math.max(hh, h * .6), t); } H[k] = h; } };
  for (let j = 0; j < N; j++) { landRow(j); if (!(j & 7)) await tick(.05 + .3 * j / N); }
  mark('landforms');

  // ---- hydraulic erosion (droplets). `flow` keeps the drainage pattern for wetness, gravel fans and tint.
  const erod = new Float32Array(BN * BN), flow = new Float32Array(NN), sedim = new Float32Array(NN), ER = [.22, .34, .95, .55, 0, .12]; for (let k = 0; k < BN * BN; k++) { let e = 0; for (let q = 0; q < 6; q++) e += B[k * 6 + q] * ER[q]; const x = (k % BN) * BCELL - HALF, z = (k / BN | 0) * BCELL - HALF; erod[k] = lerp(e, .85, smooth(810, 940, Math.max(Math.abs(x), Math.abs(z)))); }
  { const br = []; let bs = 0; for (let a = -2; a <= 2; a++)for (let b = -2; b <= 2; b++) { const w = 2.3 - Math.hypot(a, b); if (w > 0) { br.push(b * N + a, w); bs += w; } } for (let i = 1; i < br.length; i += 2) br[i] /= bs; const M = 4;
    const drop = () => { let px = M + rng() * (N - 2 * M), pz = M + rng() * (N - 2 * M); const er = erod[(pz / 4 | 0) * BN + (px / 4 | 0)]; if (rng() > er * 1.1) return; let dx = 0, dz = 0, v = 1, wat = 1, sed = 0;
      for (let st = 0; st < 48; st++) { const i = px | 0, j = pz | 0, k = j * N + i, u = px - i, w = pz - j, h00 = H[k], h10 = H[k + 1], h01 = H[k + N], h11 = H[k + N + 1], gx = (h10 - h00) * (1 - w) + (h11 - h01) * w, gz = (h01 - h00) * (1 - u) + (h11 - h10) * u, h = h00 * (1 - u) * (1 - w) + h10 * u * (1 - w) + h01 * (1 - u) * w + h11 * u * w; dx = dx * .12 - gx * .88; dz = dz * .12 - gz * .88; const l = Math.hypot(dx, dz); if (l < 1e-4) break; dx /= l; dz /= l; px += dx; pz += dz; if (px < M || pz < M || px > N - M - 1 || pz > N - M - 1) break;
        flow[k] += wat; const i2 = px | 0, j2 = pz | 0, k2 = j2 * N + i2, u2 = px - i2, w2 = pz - j2, h2 = H[k2] * (1 - u2) * (1 - w2) + H[k2 + 1] * u2 * (1 - w2) + H[k2 + N] * (1 - u2) * w2 + H[k2 + N + 1] * u2 * w2, dh = h2 - h, cap = Math.max(-dh, .012) * v * wat * 5;
        if (dh > 0 || sed > cap) { const q = dh > 0 ? Math.min(dh, sed) : (sed - cap) * .28; sed -= q; H[k] += q * (1 - u) * (1 - w); H[k + 1] += q * u * (1 - w); H[k + N] += q * (1 - u) * w; H[k + N + 1] += q * u * w; sedim[k] += q; }
        else { const q = Math.min((cap - sed) * .26, -dh) * er; for (let b = 0; b < br.length; b += 2) H[k + br[b]] -= q * br[b + 1]; sed += q; }
        v = Math.sqrt(Math.max(.05, v * v - dh * 3)); if (v > 6) v = 6; wat *= .975; } };
    for (let d = 0; d < 105000; d++) { drop(); if (!(d & 2047)) await tick(.36 + .16 * d / 105000); } }
  // settle single-cell spikes left by the droplets
  (() => { const T = H.slice(); for (let j = 1; j < N - 1; j++)for (let i = 1; i < N - 1; i++) { const k = j * N + i, e = erod[(j >> 2) * BN + (i >> 2)]; if (e > .05) H[k] = lerp(T[k], (T[k - 1] + T[k + 1] + T[k - N] + T[k + N]) * .25, .45 * e); } })();
  mark('erosion'); await tick(.53);

  const hAt = (x, z) => { let u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001); const i = u | 0, j = v | 0, k = j * N + i; u -= i; v -= j; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + N] * (1 - u) + H[k + N + 1] * u) * v; };
  const cells = (x, z, r, f) => { const r2 = r * r, i0 = clamp(Math.ceil((x - r + HALF) / CELL), 0, N - 1), i1 = clamp(Math.floor((x + r + HALF) / CELL), 0, N - 1), j0 = clamp(Math.ceil((z - r + HALF) / CELL), 0, N - 1), j1 = clamp(Math.floor((z + r + HALF) / CELL), 0, N - 1); for (let j = j0; j <= j1; j++)for (let i = i0; i <= i1; i++) { const X = i * CELL - HALF, Z = j * CELL - HALF, q = (X - x) * (X - x) + (Z - z) * (Z - z); if (q <= r2) f(j * N + i, Math.sqrt(q), X, Z); } };

  // ---- water: levels first, then beds. waterY holds a level a little beyond the shoreline; water exists where waterY > ground.
  const waterY = new Float32Array(NN).fill(-1e9), wkind = new Uint8Array(NN), rD = new Float32Array(NN).fill(1e3), rI = new Int32Array(NN).fill(-1), ice = new Float32Array(NN);     // wkind 1 river 2 lake 3 bog 4 ice 5 oasis 6 puddle
  (() => { const n = river.n, y = river.y; guideAt(RIVER_PTS, RIVER_Y, river); for (let p = 0; p < 400; p++) for (let i = 1; i < n - 1; i++) y[i] = .5 * y[i] + .25 * (y[i - 1] + y[i + 1]);
    river.w = new Float32Array(n); for (let i = 0; i < n; i++) { const s = i / n, br = smooth(735, 790, i) * smooth(1010, 950, i); river.w[i] = lerp(4.2 + 3.4 * s + 1.4 * S.n(i / 60, 5), 21, br); }
    for (let i = 0; i < n; i++) if (!(i & 1)) cells(river.x[i], river.z[i], i & 7 ? 22 : 63, (k, d) => { if (d < rD[k]) { rD[k] = d; rI[k] = i; } });
    for (let k = 0; k < NN; k++) if (rI[k] >= 0) { let i = rI[k], d = rD[k]; const x = (k % N) * CELL - HALF, z = (k / N | 0) * CELL - HALF, ra = d < 22 ? 1 : 8; for (let a = Math.max(0, i - ra), e = Math.min(n - 1, i + ra); a <= e; a++) { const q = Math.hypot(river.x[a] - x, river.z[a] - z); if (q < d) { d = q; i = a; } } rI[k] = i; rD[k] = d; const w = river.w[i], lv = y[i], up = smooth(0, 90, i); let h = H[k]; const bend = 1.2 * S.n(x / 26, z / 26); if (d < w + 9) { waterY[k] = lv; wkind[k] = 1; }
      const cap = lv + .55 + .25 * bend + Math.max(0, d - w - 2) * .16 + Math.max(0, d - w - 16) * .3; h = smin(h, cap, 1.2); if (d < w + 12) h = Math.max(h, lv + .3 + .02 * (d - w)); const e = (d + bend) / w; if (e < 1.25) { let bed; if (w > 12) { const side = (x - river.x[i]) * river.tz[i] - (z - river.z[i]) * river.tx[i], b = S.n(i / 46 + 3, side / 9) + .5 * S.n(i / 20, side / 5 + 9); bed = lv - .28 + .62 * smooth(-.25, .55, b) - .75 * smooth(-.15, -.75, b); bed = lerp(bed, lv + .4, smooth(.82, 1.1, e)); } else bed = lv - (.85 + .5 * S.n(i / 33, 1)) * Math.pow(Math.max(0, 1 - e * e), .65) + smooth(.9, 1.25, e) * .5; h = lerp(h, bed, smooth(1.25, 1.02, e)); } H[k] = lerp(H[k], h, Math.max(up, .02) * smooth(63, 34, d)); } })();
  for (const l of LAKES) { let lv; if (l.id === 'blackwater') lv = river.y[river.n - 1] - .02; else { let s = 0, c = 0, mn = 1e9; cells(l.x, l.z, l.r, k => { s += H[k]; c++; mn = Math.min(mn, H[k]); }); lv = l.kind === 'ice' ? s / c - 1 : lerp(s / c, mn, .4) - 1.6; } l.y = lv;
    cells(l.x, l.z, l.r * 1.1 + 78, (k, d, x, z) => { const a = Math.atan2(z - l.z, x - l.x), r = l.r * (1 + .2 * S.n(Math.cos(a) * 1.3 + l.x, Math.sin(a) * 1.3) + .07 * S.n(x / 14, z / 14)), e = d / r; if (l.kind === 'ice') { const t = smooth(1.12, .99, e); const o = Math.max(0, d - r); H[k] = lerp(smax(smin(H[k], lv + .5 + o * .3 + o * o * .02, 2), lv + .4 * smooth(1, 1.1, e) - o * .3 - o * o * .02, .5), lv, t); ice[k] = smooth(1.03, .985, e); if (ice[k] > .3) wkind[k] = 4; return; }
      const slope = l.kind === 'oasis' ? .24 : .16; const o = Math.max(0, d - r); let h = smin(H[k], lv + .35 + o * slope + o * o * .012, 1.5); if (e < 1.35) h = Math.max(h, lv + .25 * smooth(1, 1.12, e)); if (e < 1.1) h = lerp(h, lv - l.depth * Math.pow(Math.max(0, 1 - e * e), .8) - .02 + .25 * smooth(.98, 1.1, e), smooth(1.1, .97, e)); H[k] = h; if (e < 1.2) { waterY[k] = lv; wkind[k] = l.kind === 'oasis' ? 5 : 2; } }); }
  const bogs = BOGS.map(([x, z, r]) => { let s = 0, c = 0, mn = 1e9; cells(x, z, r, k => { s += H[k]; c++; mn = Math.min(mn, H[k]); }); return { x, z, r, y: Math.min(s / c - .8, mn + 2.6) }; });
  for (let it = 0; it < 40; it++) for (const a of bogs) for (const b of bogs) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < (a.r + b.r) * 1.45) a.y = b.y = (a.y + b.y) * .5;      // touching bogs share one water table
  const bogA = new Float32Array(NN); for (const b of bogs) cells(b.x, b.z, b.r + 62, (k, d, x, z) => { if (rD[k] < river.w[Math.max(0, rI[k])] + 6) return; const e = (d + 21 * S.n(x / 41, z / 41 + b.x) + 8 * S.n(x / 15, z / 15)) / b.r, t = smooth(1.15, .7, e), hum = .42 * S.n(x / 7.5, z / 7.5) + .3 * S.n(x / 17 + 5, z / 17) + .06, bed = b.y + hum - .12; const o = Math.max(0, d - b.r * 1.15), cap = b.y + .4 + o * .17 + o * o * .006, low = b.y + .2 - o * .16 - o * o * .006; const h = smax(smin(H[k], cap, .3 + o * .1), low, .3 + o * .1); H[k] = lerp(h, bed, t); bogA[k] = Math.max(bogA[k], t); if (e < 1.02) { waterY[k] = b.y; wkind[k] = 3; } });
  mark('water'); await tick(.6);

  // ---- POI pads
  for (const p of POIS) { let s = 0, c = 0; const v = []; cells(p.x, p.z, p.r * .9, k => { s += H[k]; c++; v.push(H[k]); }); v.sort((a, b) => a - b); let y = p.kind === 'tower' ? v[v.length * .7 | 0] : s / c; if (p.id === 'lake') y = LAKES[1].y + .9; if (p.id === 'oasis') y = Math.max(y, LAKES[2].y + 1.1); if (p.id === 'bogcamp') y += .5; p._y = y; const steep = p.biome === 1 ? 1.6 : p.biome === 4 ? .42 : .62;
    cells(p.x, p.z, p.r * 3.4, (k, d, x, z) => { if (ice[k] > .5 || waterY[k] > y - .1 && d > p.r) return; const o = Math.max(0, d - p.r * 1.02), lo = y - o * steep * .8 - .12, hi = y + o * steep + .12; let h = smax(smin(H[k], hi, .8 + o * .1), lo, .8 + o * .1); h = lerp(h, y + .10 * S.n(x / 9, z / 9), smooth(p.r * 1.12, p.r * .8, d)); H[k] = h; if (d < p.r * 1.1) waterY[k] = -1e9; }); }
  const pads = POIS.map(p => ({ id: p.id, x: p.x, z: p.z, r: p.r, y: p._y, kind: p.kind, biome: p.biome })); for (const p of POIS) delete p._y;

  // ---- trails: grade-limited profile, then cut-and-fill bench
  const tD = new Float32Array(NN).fill(1e3), tI = new Int32Array(NN).fill(-1), touched = [], locD = new Float32Array(NN).fill(1e9), locI = new Int32Array(NN), GR = [0, .20, .215, .29, .35, .44], holes = [];
  const order = paths.map((_, i) => i).sort((a, b) => paths[a].diff - paths[b].diff);
  const carve = pi => { const p = paths[pi], n = p.n, y = p.y, fix = new Float32Array(n).fill(NaN), T = new Float32Array(n), gmax = (p.link ? .19 : GR[p.diff]) * p.ds; for (let i = 0; i < n; i++) { let m = 0; for (let a = -2; a <= 2; a++) m += hAt(p.x[i] + p.tz[i] * a * p.w * .22, p.z[i] - p.tx[i] * a * p.w * .22); T[i] = m / 5; }
    for (let i = 0; i < n; i++) { const gi = Math.round((p.x[i] + HALF) / CELL), gj = Math.round((p.z[i] + HALF) / CELL), k = gj * N + gi; if (wkind[k] === 1 && rI[k] >= 0 && rD[k] < river.w[rI[k]] * .9) fix[i] = river.y[rI[k]] - (river.w[rI[k]] > 12 ? .34 : .46); else if (bogA[k] > .62) { for (const b of bogs) if (Math.hypot(b.x - p.x[i], b.z - p.z[i]) < b.r * 1.1) fix[i] = b.y - .12 - .1 * S.n(i / 14, 3); } else if (ice[k] > .6) fix[i] = LAKES[1].y;
      for (const q of pads) if (Math.hypot(q.x - p.x[i], q.z - p.z[i]) < q.r * .9) fix[i] = q.y; }
    const lowest = new Float32Array(n).fill(-1e9); for (let i = 0; i < n; i++) for (const b of bogs) if (Math.hypot(b.x - p.x[i], b.z - p.z[i]) < b.r * 1.45) lowest[i] = Math.max(lowest[i], b.y - .3);
    if (isNaN(fix[0])) fix[0] = hAt(p.x[0], p.z[0]); if (isNaN(fix[n - 1])) fix[n - 1] = hAt(p.x[n - 1], p.z[n - 1]);
    y.set(T); const R = p.biome === 4 ? 9 : p.diff >= 4 ? 7 : 16, sm = new Float32Array(n); for (let it = 0; it < 3; it++) { for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let a = -R; a <= R; a++) { const q = clamp(i + a, 0, n - 1), g = 1 - Math.abs(a) / (R + 1); s += y[q] * g; w += g; } sm[i] = s / w; } y.set(sm); }
    // project onto {fixed points} ∩ {|grade| <= gmax}: envelopes from the fixed points clip the smoothed line, then relax
    for (let it = 0; it < 60; it++) { for (let i = 0; i < n; i++) if (fix[i] === fix[i]) y[i] = fix[i]; for (let i = 1; i < n; i++) y[i] = clamp(y[i], y[i - 1] - gmax, y[i - 1] + gmax); for (let i = 0; i < n; i++) if (fix[i] === fix[i]) y[i] = fix[i]; for (let i = n - 2; i >= 0; i--) y[i] = clamp(y[i], y[i + 1] - gmax, y[i + 1] + gmax); for (let i = 1; i < n - 1; i++) sm[i] = .25 * (y[i - 1] + y[i + 1]) + .5 * y[i]; for (let i = 1; i < n - 1; i++) y[i] = Math.max(lowest[i], lerp(y[i], sm[i], .8)); }
    const cut = p.link && p.biome ? 2.4 : [.75, 2.6, .95, .9, .5][p.biome], fill = [.55, .8, .7, .65, .46][p.biome], hw = p.w * .5; touched.length = 0;
    for (let i = 0; i < n; i++) if (!(i & 1)) cells(p.x[i], p.z[i], i % 6 ? 14 : 42, (k, d) => { if (locD[k] > 1e8) touched.push(k); if (d < locD[k]) { locD[k] = d; locI[k] = i; } });
    for (const k of touched) { let i = locI[k], d = locD[k]; locD[k] = 1e9; const x = (k % N) * CELL - HALF, z = (k / N | 0) * CELL - HALF, ra = d < 14 ? 2 : 7; for (let a = Math.max(0, i - ra), e = Math.min(n - 1, i + ra); a <= e; a++) { const ex = p.x[a] - x, ez = p.z[a] - z, q = Math.sqrt(ex * ex + ez * ez); if (q < d) { d = q; i = a; } } const o = Math.max(0, d - hw - .5); if (ice[k] > .6) continue; const jit = 1 + .3 * S.n(x / 13, z / 13), hi = y[i] + o * cut * jit + o * o * .012, lo = y[i] - .1 - o * fill * jit; let h = smax(smin(H[k], hi, .5 + o * .12), lo, .5 + o * .12); h = lerp(h, y[i], smooth(hw + 1.6, hw - .4, d)); let c = smooth(41, 26, d); if (waterY[k] > -1e8 && d > hw) c = smooth(hw + 9, hw + 1, d); H[k] = lerp(H[k], h, c); if (d < tD[k] && d < 22) { tD[k] = d; tI[k] = pi * 8192 + i; } } p.hw = hw;
    // mud holes on wet, level stretches
    if (!p.link && (p.biome === 0 || p.id === 'volc_main')) { let i = 60; while (i < n - 40) { const g = Math.abs(y[Math.min(n - 1, i + 6)] - y[i - 6]) / (12 * p.ds), k = Math.round((p.z[i] + HALF) / CELL) * N + Math.round((p.x[i] + HALF) / CELL), taigaW = weights(p.x[i], p.z[i], bw)[0] + bw[5] * .4; let nearPad = false; for (const q of pads) if (Math.hypot(q.x - p.x[i], q.z - p.z[i]) < q.r + 14) nearPad = true;
        if (g < .08 && !nearPad && !(rI[k] >= 0 && rD[k] < river.w[rI[k]] + 20) && bogA[k] < .3 && waterY[k] < -1e8 && taigaW > .5 && Math.hypot(p.x[i], p.z[i]) > 120) { const r = 7 + rng() * 4 + p.diff * .6, dp = .40 + rng() * .22 + (p.diff > 2 ? .12 : 0); let lv = 1e9, hv = -1e9; for (let a = -Math.ceil(r); a <= r; a++) { const v = y[clamp(i + a, 0, n - 1)]; lv = Math.min(lv, v); hv = Math.max(hv, v); } if (hv - lv > .6) { i += 5; continue; } holes.push({ x: p.x[i], z: p.z[i], r, dp, y: lv - .06 - rng() * .1, tx: p.tx[i], tz: p.tz[i], w: hw + .6 }); i += Math.round(r * 2 + 8 + rng() * 32); } else i += 6; } } };
  for (const pi of order) { carve(pi); await tick(.62 + .1 * order.indexOf(pi) / order.length); }
  // ---- lost roads: same bench, then the gorge or the ridge that closes them. Nothing here touches the random stream, so the older world stays put.
  const sites = {}; for (const t of LINKS) { const p = Object.assign(spline(t.pts, 1), { id: t.id, name: t.name, biome: t.biome, w: t.w, diff: t.diff, pts: t.pts, link: true }), c = Math.round(t.at * (p.n - 1)), cx = p.x[c], cz = p.z[c], tx = p.tx[c], tz = p.tz[c]; p.gap = [c, (t.gorge ? t.gorge.half : 14) + 5]; paths.push(p);
    if (t.notch) cells(cx, cz, 125, (k, d, x, z) => { const u = Math.abs((x - cx) * tx + (z - cz) * tz), v = Math.abs((x - cx) * tz - (z - cz) * tx); H[k] += t.notch.h * smooth(52, 16, u + 5 * S.n(x / 21, z / 21)) * smooth(t.w * .5 + 1, t.w * .5 + 11, v + 2 * S.n(x / 9, z / 9)) * smooth(118, 55, v) * (1 + .28 * S.n(x / 26, z / 26)); });
    carve(paths.length - 1); const g = t.gorge, yc = p.y[c]; sites[t.id] = { x: cx, z: cz, tx, tz, y: yc, half: g ? g.half : 0, path: p, c };
    if (g) { const yF = yc - g.deep, wl = yF + (g.water || 0); cells(cx, cz, g.len + 20, (k, d, x, z) => { const u = (x - cx) * tx + (z - cz) * tz, v = (x - cx) * tz - (z - cz) * tx, av = Math.abs(v), tp = smooth(g.len, g.len * .5, av); if (tp <= 0) return; const off = smooth(9, 26, av), wig = off * (9 * S.n(v / 47, t.at * 90) + 3 * S.n(v / 17, 4)), hw = g.half * (1 + off * .22 * S.n(v / 33, 8)) * (.45 + .55 * tp), into = hw - Math.abs(u - wig); if (into <= 0) return;
        const drop = into < 10 ? .12 * into * into : 12 + (into - 10) * 2.4, fl = yF + (1 - tp) * g.deep * 1.25 + .5 * S.n(x / 7, z / 7) + (g.water ? .35 * S.n(x / 15, z / 15) : .9 * Math.abs(S.n(x / 13, z / 13))), h = Math.max(fl, H[k] - drop); if (h < H[k]) { H[k] = h; if (drop > .8) { tI[k] = -1; tD[k] = 1e3; } if (g.water && h < wl + .5 && tp > .8) { waterY[k] = wl; wkind[k] = 2; } } }); } }
  // ---- rock crawling courses
  const crawl = carveCourses(H, hAt, N, CELL, HALF, (a, b) => S.n(a, b)); for (let k = 0; k < NN; k++) if (crawl.bed[k] > .3) { tI[k] = -1; tD[k] = 1e3; }
  await tick(.735);
  const holeA = new Float32Array(NN); for (const h of holes) cells(h.x, h.z, h.r + 5, (k, d, x, z) => { const dx = x - h.x, dz = z - h.z, a = (dx * h.tx + dz * h.tz) / h.r, b = (dx * h.tz - dz * h.tx) / h.w, e = Math.sqrt(a * a + b * b) + .16 * S.n(x / 5, z / 5), t = smooth(1.12, .22, e); holeA[k] = Math.max(holeA[k], smooth(1.25, .5, e)); if (wkind[k] && wkind[k] !== 6) return; H[k] = lerp(H[k], h.y + .05 - h.dp, t); if (e > .9 && e < 1.7) H[k] = Math.max(H[k], h.y + .16 * smooth(.9, 1.15, e)); if (e < 1.2) { waterY[k] = h.y - .02; wkind[k] = 6; } });
  // weld to the horizon grid along the outer frame
  const weld = () => { for (let j = 0; j < N; j++)for (let i = 0; i < N; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, rd = Math.max(Math.abs(x), Math.abs(z)); if (rd > 968) H[j * N + i] = lerp(H[j * N + i], coarse(x, z), smooth(968, 1016, rd)); } }; weld();
  mark('trails'); await tick(.74);

  // ---- analysis: slopes, hollows, ambient occlusion
  const slope = new Float32Array(NN * 2), ao = new Float32Array(NN), RELD = [0, .5, .65, .85, 1.1, 1.25]; (() => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, l = i ? k - 1 : k, r = i < N - 1 ? k + 1 : k, u = j ? k - N : k, d = j < N - 1 ? k + N : k; slope[k * 2] = (H[r] - H[l]) / ((r - l) * CELL); slope[k * 2 + 1] = (H[d] - H[u]) / ((d - u) / N * CELL); } })();
  const blur = (A, r) => { const T = new Float32Array(NN), O = new Float32Array(NN), q = 1 / (2 * r + 1); for (let j = 0; j < N; j++) { let s = 0; const b = j * N; for (let a = -r; a <= r; a++) s += A[b + clamp(a, 0, N - 1)]; for (let i = 0; i < N; i++) { T[b + i] = s * q; s += A[b + Math.min(N - 1, i + r + 1)] - A[b + Math.max(0, i - r)]; } } const s = new Float64Array(N); for (let a = -r; a <= r; a++) for (let i = 0; i < N; i++) s[i] += T[clamp(a, 0, N - 1) * N + i]; for (let j = 0; j < N; j++) { const p = Math.min(N - 1, j + r + 1) * N, m = Math.max(0, j - r) * N, b = j * N; for (let i = 0; i < N; i++) { O[b + i] = s[i] * q; s[i] += T[p + i] - T[m + i]; } } return O; };
  const b2 = blur(H, 2), b7 = blur(H, 7), b20 = blur(b7, 20); await tick(.8);
  (() => { for (let k = 0; k < NN; k++) { const a = Math.max(0, b2[k] - H[k]) * .16 + Math.max(0, b7[k] - H[k]) * .062 + Math.max(0, b20[k] - H[k]) * .016; ao[k] = 1 / (1 + a * 1.15); } })();
  mark('analysis');

  // ---- materials, soft layer, detail amplitudes
  const W = [new Uint8Array(NN * 4), new Uint8Array(NN * 4), new Uint8Array(NN * 4)], AUX = new Uint8Array(NN * 4), A = new Uint8Array(NN * AMPN), mu = new Float32Array(NN), surf = new Uint8Array(NN), w = new Float32Array(12), tw = new Float32Array(12), wetG = new Float32Array(NN);
  // detail relief per layer: hummock, clod, cobble, sastrugi, block, rope (metres of amplitude)
  const REL = [[.11, .042, 0, 0, 0, 0], [.125, .026, 0, 0, 0, 0], [.075, .034, 0, 0, 0, 0], [.08, .055, 0, 0, 0, 0], [.055, .012, .066, 0, 0, 0], [.05, 0, .03, 0, .15, 0], [.045, 0, 0, 0, .025, 0], [.105, .026, .016, 0, .045, 0], [.055, 0, 0, .035, 0, 0], [.085, 0, 0, .10, 0, 0], [.05, 0, 0, 0, .13, .075], [.09, .024, .018, .02, .02, 0]];
  const lowN = f => { const M = 257, T = new Float32Array(M * M); for (let j = 0; j < M; j++)for (let i = 0; i < M; i++) T[j * M + i] = f(i * 8 - HALF, j * 8 - HALF); return T; }, Q1 = lowN((x, z) => S.n(x / 31, z / 31)), Q3 = lowN((x, z) => S.fbm(x / 120 - 9, z / 120, 2)), amp = new Float32Array(6), padI = new Int8Array(NN).fill(-1); pads.forEach((p, q) => cells(p.x, p.z, p.r * 1.3, k => padI[k] = q));
  const RELF = new Float32Array(REL.flat()), MU = Float32Array.from(SURFACE, s => s.mu), WA = W[0], WB = W[1], WC = W[2];
  const SOFTL = [.035, .035, .025, .46, .012, 0, 0, .025, .24, .42, 0, .17];
  // Split into small functions on purpose: one big row function overruns the JIT's inlining budget and runs 3x slower.
  let wet = 0, tint = 0, soft = 0, strat = 0, step = 0, rel = 0, bed = 0, softCap = 9; const V = new Float64Array(9);     // V: n1 n2 n3 h slope hollow hollow2 flow rim-distance
  const mTaiga = (T, hubW) => { const n1 = V[0], n2 = V[1], n3 = V[2], sl = V[4], fl = V[7], rock = smooth(.62, .95, sl + .12 * n2), damp = sat(V[5] * .5 + fl * .5 + .1), gz = smooth(.1, .45, n3 + .5 * n1 + .25 * n2) * (1 - hubW / T * .85); w[L.CLIFF] += T * rock; let q = T * (1 - rock); const dirt = sat(smooth(.42, .7, sl) * .8 + smooth(.55, .8, n2 * .6 + n1 * .5) * .6) * q; w[L.DIRT] += dirt; q -= dirt; w[L.FOREST] += q * gz; w[L.MOSS] += q * (1 - gz); wet += T * damp * .35; };
  const mCanyon = (q, x, z) => { const n1 = V[0], n2 = V[1], h = V[3], sl = V[4], hol = V[5], rock = sat(smooth(.36, .7, sl + .1 * n2) + smooth(.25, .6, Math.abs(S.n(x / 44, z / 44)) + .2 * n2) * smooth(37, 45, h) * .9), sand = smooth(.2, .8, hol * .4 + n1 * .5) * (1 - rock) * .5; w[L.SANDSTONE] += q * rock; w[L.GRAVEL] += q * (1 - rock) * sat(V[7] * .6 + smooth(.5, .9, n2) * .35); w[L.DUNE] += q * sand * .55; w[L.DESERT] += q * (1 - rock) * (1 - sand * .55); strat = q * rock; };
  const mAlpine = q => { const n1 = V[0], n2 = V[1], n3 = V[2], h = V[3], sl = V[4], hol = V[5], windy = sat(-hol * .16), line = smooth(38, 74, h + 16 * n1 + 9 * n2 - sl * 14), rock = smooth(.74, 1.12, sl + .16 * n2 + windy * .25 - V[7] * .22), scree = smooth(.50, .66, sl + .1 * n1) * (1 - rock) * smooth(.1, .5, n2 + .2) * .8; w[L.CLIFF] += q * rock; const r = q * (1 - rock), bare = sat(scree + windy * .5 * smooth(.0, .6, n2)); w[L.SNOW] += r * line * (1 - bare); w[L.GRAVEL] += r * line * bare + r * (1 - line) * .22 * smooth(-.2, .5, n1); const lo = r * (1 - line); w[L.MOSS] += lo * .48; w[L.FOREST] += lo * .42 * smooth(-.4, .4, n3); w[L.DIRT] += lo * .12; strat = Math.max(strat, q * rock * .45); };
  const mVolcanic = (q, x, z) => { const n1 = V[0], n2 = V[1], cone = smooth(150, 110, Math.sqrt((x - CONE.x) * (x - CONE.x) + (z - CONE.z) * (z - CONE.z))), fln = S.n(x / 95 + 2, z / 95) + .45 * S.n(x / 36, z / 36) + .15 * S.n(x / 14, z / 14), flowM = smooth(.02, .2, fln) * (1 - cone), rock = sat(Math.max(flowM * (.8 + .4 * n2), smooth(.72, 1, V[4]))), sc = smooth(.1, .6, n1 + .3 * n2) * .35; w[L.BASALT] += q * rock; w[L.GRAVEL] += q * (1 - rock) * sc * .4; w[L.ASH] += q * (1 - rock) * (1 - sc * .4); };
  const mDunes = q => { const flat = smooth(.12, .03, V[4]) * smooth(.0, .7, V[5] * .25 + V[0] * .5); w[L.DESERT] += q * flat * .75; w[L.DUNE] += q * (1 - flat * .75); };
  // rim ranges: rock and scree, snow above ~150 m
  const mRim = () => { const n1 = V[0], rm = smooth(850, 950, V[8] + 14 * n1); if (rm <= 0) return; const rk = smooth(.5, .85, V[4] + .15 * V[1]), snowy = smooth(130, 200, V[3] + 25 * n1 + 260 * (bw[2] - .5)) * (1 - rk), red = bw[1] + bw[4] * .5; for (let q = 0; q < 12; q++) w[q] *= 1 - rm; w[L.CLIFF] += rm * rk * (1 - red); w[L.SANDSTONE] += rm * rk * red; w[L.SNOW] += rm * snowy; const o = rm * (1 - rk) * (1 - snowy); w[L.GRAVEL] += o * .35; w[bw[4] + bw[1] > .5 ? L.DESERT : bw[3] > .5 ? L.ASH : L.FOREST] += o * .65; };
  const scale = f => { for (let q = 0; q < 12; q++) w[q] *= f; };
  const mShore = (k, wl) => { const kd = wkind[k], above = V[3] - wl, near = smooth(1.1, .1, above); wet = Math.max(wet, smooth(.75, .05, above)); const g = kd === 1 ? L.GRAVEL : kd === 5 ? L.DUNE : L.MUD, f = near * (kd === 1 ? .92 : kd === 5 ? .3 : .85); scale(1 - f); w[g] += f; };
  const mOasis = (x, z) => { const gd = Math.sqrt((x - 372) * (x - 372) + (z - 548) * (z - 548)); if (gd > 72) return; const g = smooth(60, 34, gd + 9 * V[1]) * smooth(.05, .35, V[3] - LAKES[2].y) * .9; scale(1 - g); w[L.MOSS] += g * .8; w[L.DIRT] += g * .2; };
  const mBog = (b, wl) => { const above = V[3] - (wl > -1e8 ? wl : V[3] - .3), m = b * smooth(.45, .05, above); scale(1 - b * .95); w[L.MUD] += b * .95 * (.35 + .65 * m); w[L.MOSS] += b * .95 * (.65 - .65 * m); wet = Math.max(wet, b * .85); };
  // softCap: haul roads slow a stock truck down, they do not swallow it
  const mTrail = (k, ti, wl) => { const p = paths[ti >> 13], n1 = V[0], n2 = V[1], h = V[3]; bed = smooth(p.hw + 1.5, p.hw - .9, tD[k] + .9 * n2) * (wkind[k] === 1 && wl > h ? .25 : 1) * (1 - ice[k]); if (bed <= 0) return; softCap = p.diff <= 2 ? .25 : p.diff === 3 ? .4 : 9; tw.fill(0); const b = p.biome, q = n1 * .5 + .5, hard = p.diff > 3;
    if (b === 0) { const m = sat(holeA[k] * 1.3 + wet * .8 + (p.diff > 2 ? .35 : .05) + .3 * n2); tw[L.MUD] = m; tw[L.DIRT] = (1 - m) * .8; tw[L.GRAVEL] = (1 - m) * .2; wet = Math.max(wet, m * .7); } else if (b === 1) { if (hard) { tw[L.SANDSTONE] = .85; tw[L.DESERT] = .15 + .2 * q; step = 1; } else { tw[L.DESERT] = .6; tw[L.GRAVEL] = .35 * q; tw[L.DUNE] = .2 * (1 - q); } } else if (b === 2) { const sn = smooth(40, 70, h + 9 * n1) * (p.link ? .42 : 1); tw[L.SNOW] = sn * (hard ? .85 : .62); tw[L.GRAVEL] = (1 - sn * .7) * .45; tw[L.DIRT] = (1 - sn * .7) * .4; } else if (b === 3) { if (hard) { tw[L.BASALT] = .5 + .4 * q; tw[L.ASH] = .5 - .3 * q; } else { tw[L.ASH] = .62; tw[L.GRAVEL] = .3; } } else tw[L.DUNE] = 1;
    const hb = bw[5]; if (hb > .02) { for (let a = 0; a < 12; a++) tw[a] *= 1 - hb * .9; tw[L.GRAVEL] += hb * .5; tw[L.DIRT] += hb * .4; }     // near the hub every road is graded gravel
    let st = 0; for (let a = 0; a < 12; a++) st += tw[a]; const g = bed * (b === 1 && hard ? .8 : .93); for (let a = 0; a < 12; a++) w[a] = w[a] * (1 - g) + tw[a] / st * g; rel = lerp(rel, RELD[p.diff], bed); };
  const CRAWL = [[L.GRAVEL, .42, L.DIRT, .34, L.CLIFF, .24], [L.SANDSTONE, .85, L.DESERT, .15, L.GRAVEL, 0], [L.CLIFF, .46, L.GRAVEL, .30, L.SNOW, .24], [L.BASALT, .80, L.ASH, .20, L.GRAVEL, 0], [L.SANDSTONE, .60, L.DUNE, .40, L.GRAVEL, 0]];
  const mCrawl = k => { const g = crawl.bed[k] * .94, m = CRAWL[COURSES[crawl.id[k] - 1].biome], j = .7 + .6 * (V[1] * .5 + .5); if (g <= .01) return; scale(1 - g); w[m[0]] += g * m[1] * j; w[m[2]] += g * m[3] * (2 - j); w[m[4]] += g * m[5]; rel = lerp(rel, .55, g); softCap = .09; bed = Math.max(bed, g); };
  const PADM = [L.DIRT, L.DESERT, L.SNOW, L.ASH, L.DESERT], mPad = (k, p, x, z) => { const d = Math.sqrt((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)), g = smooth(p.r * 1.06, p.r * .78, d + 3 * V[1]) * .85 * (1 - ice[k]); if (g <= 0) return; scale(1 - g); w[PADM[p.biome]] += g * (p.biome === 2 ? .55 : .5); w[L.GRAVEL] += g * (p.biome === 2 ? .45 : .5); rel = lerp(rel, .35, g); bed = Math.max(bed, g * .8); };
  // normalise, then derive friction, soft depth and relief amplitudes
  const mFinish = (k, x, z, wl) => { let s = 0; for (let q = 0; q < 12; q++) s += w[q]; s = 1 / s; let best = 0, bv = 0, m = 0; amp.fill(0); const n1 = V[0], n2 = V[1], hol = V[5], sl = V[4];
    for (let q = 0; q < 12; q++) { const v = w[q] *= s; if (v < .002) continue; if (v > bv) { bv = v; best = q; } m += v * MU[q]; soft += v * SOFTL[q]; const r = q * 6; for (let a = 0; a < 6; a++) amp[a] += v * RELF[r + a]; (q < 4 ? WA : q < 8 ? WB : WC)[k * 4 + (q & 3)] = v * 255 + .5; }
    // drifts in hollows, scoured on ridges, compacted on roads, bottomless in holes and bogs
    const sv = w[L.SNOW]; soft *= 1 + clamp(V[6] * .8, -.35, .5) + .22 * n2; if (sv > .3) soft = soft * lerp(1, clamp(1 + hol * .1 - sl * .45, .35, 1.45), sv); if (w[L.MUD] > .2) soft = Math.max(soft, w[L.MUD] * (.26 + .34 * Math.max(holeA[k], bogA[k] * .9))); if (bed > 0 && holeA[k] < .4 && bogA[k] < .4) soft *= lerp(1, sv > .4 ? .55 : .62, bed); if (soft > softCap) soft = lerp(soft, softCap, smooth(0, .35, bed));
    if (ice[k] > .1) { const pk = smooth(.0, .6, n1); soft = lerp(soft, .035 * pk, ice[k]); rel *= 1 - ice[k]; m = lerp(m, .13 + .11 * pk, ice[k]); } if (wl > V[3] && wkind[k] === 1) { soft *= .3; rel = Math.max(rel, 1.2) * (bed > .5 ? .7 : 1); }
    surf[k] = best; mu[k] = m; wetG[k] = sat(wet); const kA = k * AMPN; for (let a = 0; a < 6; a++) A[kA + a] = Math.min(255, amp[a] * rel * 850); if (w[L.BASALT] > .2) { const rp = smooth(-.15, .25, S.n(x / 40 + 60, z / 40)); A[kA + 4] *= 1 - .75 * rp; A[kA + 5] *= rp; }
    A[kA + 6] = 255 * sat(step * bed + w[L.SANDSTONE] * .35 * (1 - bed) * smooth(.8, .3, sl)); A[kA + 7] = 255 * sat(strat * smooth(.5, .95, sl)); A[kA + 8] = Math.min(255, soft * 340); A[kA + 9] = 255 * sat(wet); };
  const matRow = j => { let k = j * N; const z = j * CELL - HALF; for (let i = 0; i < N; i++, k++) { const x = i * CELL - HALF, h = H[k], sx = slope[k * 2], sz = slope[k * 2 + 1], n1 = bil(Q1, 257, 8, x, z), n3 = bil(Q3, 257, 8, x, z), fl = sat(flow[k] * .05); weights(x, z, bw); w.fill(0); V[0] = n1; V[1] = S.n(x / 9 + 5, z / 9); V[2] = n3; V[3] = h; V[4] = Math.sqrt(sx * sx + sz * sz); V[5] = b7[k] - h; V[6] = b2[k] - h; V[7] = fl; V[8] = Math.max(Math.abs(x), Math.abs(z)); wet = soft = strat = step = bed = 0; rel = 1.35; softCap = 9;
      const T = bw[0] + bw[5]; if (T > .01) mTaiga(T, bw[5]); if (bw[1] > .01) mCanyon(bw[1], x, z); if (bw[2] > .01) mAlpine(bw[2]); if (bw[3] > .01) mVolcanic(bw[3], x, z); if (bw[4] > .01) mDunes(bw[4]); if (V[8] > 835) mRim();
      const wl = waterY[k], ti = tI[k], pd = padI[k]; if (wl > -1e8 && wkind[k] !== 6) mShore(k, wl); if (bw[4] > .05) mOasis(x, z); if (bogA[k] > 0) mBog(bogA[k], wl); if (ti >= 0) mTrail(k, ti, wl); if (pd >= 0) mPad(k, pads[pd], x, z); if (crawl.id[k]) mCrawl(k); if (ice[k] > 0) { scale(1 - ice[k]); w[L.SNOW] += ice[k]; } mFinish(k, x, z, wl);
      tint = .5 + .22 * n3 + .1 * n1 + .16 * sat(sedim[k] * .6) - .18 * fl * (1 - w[L.SNOW]); AUX[k * 4] = 255 * sat(tint); AUX[k * 4 + 1] = pd >= 0 && (pads[pd].x - x) ** 2 + (pads[pd].z - z) ** 2 < pads[pd].r ** 2 ? 0 : 255 * bed; AUX[k * 4 + 2] = 255 * ice[k]; AUX[k * 4 + 3] = 255 * sat(wet); } };
  for (let j = 0; j < N; j++) { matRow(j); if (!(j & 7)) await tick(.8 + .18 * j / N); }
  mark('materials');
  const maskAll = tMask => { for (let k = 0; k < NN; k++) if (tI[k] >= 0) { const p = paths[tI[k] >> 13]; tMask[k] = 255 * smooth(p.hw + 3, p.hw - .5, tD[k]); } };
  // signed lateral offset from the trail centre line, following the same wander as the carved ruts: lets the shader draw wheel tracks at any distance
  const lat = new Float32Array(NN).fill(12), tMask = new Uint8Array(NN); (() => { for (let k = 0; k < NN; k++) if (tI[k] >= 0 && tD[k] < 12) { const p = paths[tI[k] >> 13], i = tI[k] & 8191, x = (k % N) * CELL - HALF, z = (k / N | 0) * CELL - HALF; lat[k] = -(x - p.x[i]) * p.tz[i] + (z - p.z[i]) * p.tx[i] - rutWander(i * p.ds); } })();
  maskAll(tMask); timing.total = Math.round(now() - t0); onProgress?.(1);
  return { seed, N, CELL, H, C, coarse, B, weights, paths, river, lakes: LAKES.map(l => ({ ...l })), bogs, holes, pads, waterY, wkind, ice, slope, ao, W, AUX, A, mu, surf, wet: wetG, tI, tD, tMask, lat, flow, timing, sites };
}
