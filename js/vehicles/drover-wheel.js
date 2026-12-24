// Drover wheel and tyre, authored at the shared master size R 0.51 x W 0.36 (truck.js scales them to SPEC.tyreR/tyreW).
// Tyre: 34-inch narrow bar-tread. Wheel: one-piece pressed steel, five clusters of three small round vents.
import { Matrix4 } from 'three';
import { mat } from '../truck-geo.js';
import { M } from '../truck-parts.js';

const R = .51, TAU = Math.PI * 2, rotX = a => new Matrix4().makeRotationX(a), steel = mat('#9b9582', .52, .1, { wear: .55, k: 3 }), steelIn = mat('#6f6b60', .6, .2, { wear: .4, k: 3 });
// carcass section (as the shared tyre, so the contact flattening in the shader fits): x -> radius
const PROF = [[0, .4905], [.05, .4900], [.10, .4875], [.132, .4830], [.152, .4745], [.166, .4590], [.1745, .4360], [.179, .4080], [.1800, .3780], [.1775, .3480], [.1705, .3180], [.1610, .2920], [.1530, .2720], [.1505, .2560], [.146, .2440], [.132, .2350]];
const AL = [0]; for (let i = 1; i < PROF.length; i++) AL.push(AL[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
const NR = PROF.map((_, k) => { const a = PROF[Math.max(0, k - 1)], b = PROF[Math.min(PROF.length - 1, k + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; if (!k) { nx = 0; nr = 1; } const l = Math.hypot(nx, nr); return [nx / l, nr / l]; });
function sec(v, h, o) { const s = v < 0 ? -1 : 1; v = Math.abs(v); let i = 1; while (i < AL.length - 1 && AL[i] < v) i++; const f = (v - AL[i - 1]) / (AL[i] - AL[i - 1]), A = PROF[i - 1], B = PROF[i]; let nx = NR[i - 1][0] + (NR[i][0] - NR[i - 1][0]) * f, nr = NR[i - 1][1] + (NR[i][1] - NR[i - 1][1]) * f; const l = Math.hypot(nx, nr); nx /= l; nr /= l; o.x = s * (A[0] + (B[0] - A[0]) * f + nx * h); o.r = A[1] + (B[1] - A[1]) * f + nr * h; o.nx = s * nx; o.nr = nr; return o; }

export function buildTyre(T) { // aSur.z (wearNow slot) carries the lug height for the shared tyre shader
  const lo = T.detail < .7, S = {}, pitches = lo ? 20 : 22, N = pitches * (lo ? 2 : 4); T.use(M.rubber);
  const V = (a, v, h, hc, nx, nt, nr, uu, vv) => { sec(v, h, S); const c = Math.cos(a), s = Math.sin(a); return T.vert(S.x, S.r * c, S.r * s, nx, nr * c - nt * s, nr * s + nt * c, uu, vv, hc); };
  const js = lo ? [0, 2, 4, 5, 7, 9, 11, 13, 15] : PROF.map((_, i) => i); for (const side of [-1, 1]) { let prev = null; for (const j of js) { const row = []; for (let i = 0; i <= N; i++) { sec(side * AL[j], 0, S); row.push(V(i / N * TAU, side * AL[j] || side * 1e-6, 0, j < 5 ? 0 : .12, S.nx, 0, S.nr, -i / N * 3 * side, (j < 3 ? 2 : 0) + Math.max(0, Math.min(1, (PROF[j][1] - .245) / .23)))); } if (prev) for (let i = 0; i < N; i++) T.quad(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row; } }
  const lug = (secs, ac, side) => { // sections [v, a0, a1, h] across the tread; a = metres of circumference
    if (lo && secs.length > 2) secs = secs.length > 4 ? [secs[0], secs[2], secs[secs.length - 1]] : [secs[0], secs[secs.length - 1]];
    const rows = secs.map(([v, a0, a1, h], k) => { const f = k === 0 ? 1 : k === secs.length - 1 ? -1 : 0, vv = side * v, vt = side * (v + f * .003), A = x => (ac + x) / R; sec(vt, h, S); const nx = S.nx, nr = S.nr, u0 = 4 + k / (secs.length - 1) * .9, vb = side * (v + f * .001); return [V(A(a0 - .0035), vv, -.004, 0, 0, -1, .25, u0, 0), V(A(a0), vb, h - .0025, .8, 0, -1, .35, u0, .02), V(A(a0 + .0025), vt, h, 1, nx, -.12, nr, u0, .05), V(A(a1 - .0025), vt, h, 1, nx, .12, nr, u0, .95), V(A(a1), vb, h - .0025, .8, 0, 1, .35, u0, .98), V(A(a1 + .0035), vv, -.004, 0, 0, 1, .25, u0, 1)]; });
    for (let k = 0; k < rows.length - 1; k++) { const a = rows[k], b = rows[k + 1]; if (lo) { T.quad(a[0], a[2], b[2], b[0]); T.quad(a[2], a[3], b[3], b[2]); T.quad(a[3], a[5], b[5], b[3]); } else for (let i = 0; i < 5; i++) T.quad(a[i], a[i + 1], b[i + 1], b[i]); }
    for (const [k, f] of [[0, -1], [rows.length - 1, 1]]) { const [v, a0, a1, h] = secs[k], A = x => (ac + x) / R; sec(side * v, 0, S); const n = [side * f * Math.max(.2, S.nr), 0, -f * Math.abs(S.nx) + .25], w = side * (v + f * .003), u = side * (v - f * .001), b0 = V(A(a0 - .003), w, -.004, 0, ...n, 5, 0), b1 = V(A(a1 + .003), w, -.004, 0, ...n, 5, 1), t1 = V(A(a1 - .001), u, h - .002, .8, ...n, 5.1, 1), t0 = V(A(a0 + .001), u, h - .002, .8, ...n, 5.1, 0); T.quad(b0, b1, t1, t0); if (!lo) T.quad(t0, t1, rows[k][3], rows[k][2]); }
  };
  const P = TAU * R / pitches, H = .0185;
  for (let i = 0; i < pitches; i++) for (const s of [-1, 1]) {
    const c = i * P + (s > 0 ? P * .5 : 0) + (i * 5 % 3 - 1) * .002;
    // zig-zag centre rib made of stepped blocks, then a broad straight bar running out over the shoulder
    lug([[.004, -.050, .032, H], [.030, -.036, .046, H], [.052, -.022, .040, H]], c, s);
    lug([[.066, -.040, .024, H], [.100, -.036, .026, H], [.136, -.034, .026, H * .98], [.160, -.032, .026, H * .86], [.192, -.028, .022, H * .5]], c, s);
    lug([[.070, .046, .072, H * .72], [.112, .048, .074, H * .72], [.150, .048, .074, H * .60]], c, s); // cleaning bar between the big lugs
    if (!lo) { lug([[.204, -.024, .018, .0075], [.244, -.018, .012, .0050]], c, s); }
  }
}

export function buildWheel(W) {
  const lo = W.detail < .7, sg = lo ? 32 : 38;
  W.use(steelIn).lathe([[.226, .150], [.212, .142], [.206, .110], [.200, .06], [.188, .02], [.188, -.05], [.202, -.09], [.208, -.128], [.226, -.140]], sg, { axis: 'x', crease: 50 }); W.lathe([[.238, -.146], [.238, -.134], [.228, -.130], [.228, -.02]], sg, { axis: 'x', crease: 40 });
  // rolled outer flange
  W.use(steel).lathe([[.228, .100], [.240, .118], [.243, .140], [.241, .152], [.235, .157], [.229, .154], [.226, .146], [.214, .138], [.211, .100]], sg, { axis: 'x', crease: 45, wear: .6 });
  // disc: dished pressing with real holes (panel on a surface of revolution, one fifth at a time)
  const prof = r => .052 + .046 * Math.exp(-(((r - .150) / .036) ** 2)) + .020 * Math.max(0, 1 - Math.abs(r - .062) / .05), hc = [];
  for (let k = 0; k < 5; k++) for (const [da, r, q] of [[-.275, .158, .0135], [0, .153, .0185], [.275, .158, .0135]]) hc.push([k * TAU / 5 + da, r, q]);
  const circ = (cx, cy, r, n, o) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * TAU), cy + r * Math.sin(i / n * TAU), { c: 0, ...o }]);
  W.panel(circ(0, 0, .2125, lo ? 24 : 36, { r: .003, d: .02 }), (y, z, o) => o.set(prof(Math.hypot(y, z)), y, z), { hint: [1, 0, 0], tol: lo ? .0022 : .0013, maxLen: lo ? .16 : .11, wear: .5, holes: [circ(0, 0, .046, lo ? 10 : 20, { r: .003, d: .012 }), ...hc.map(([a, r, q]) => circ(r * Math.cos(a), r * Math.sin(a), q, lo ? 5 : 11, { r: .003, d: .014 }))] });
  W.use(M.voidBlack).lathe([[.186, .018], [.050, .020]], lo ? 12 : 24, { axis: 'x' }); // shadow behind the vents
  // nuts, drive flange with rubber dust cap
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + TAU / 10; W.use(M.lug).at([.068, .072 * Math.cos(a), .072 * Math.sin(a)], null, g => g.lathe([[.0165, 0], [.0145, .006], [.0125, .010], [.0115, .026], [.007, .030], [0, .030]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  W.use(M.hubcap).lathe([[.045, .030], [.045, .086], [.042, .091], [.030, .092]], lo ? 12 : 24, { axis: 'x', crease: 35, wear: 1 }); if (!lo) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; W.use(M.zinc).bolt([.091, .036 * Math.cos(a), .036 * Math.sin(a)], [1, 0, 0], .0052); } W.use(M.bush).lathe([[.027, .090], [.026, .112], [.021, .118], [0, .119]], lo ? 10 : 18, { axis: 'x', crease: 40 });
  // brake disc and bell
  W.use(M.disc).lathe([[.060, -.092], [.158, -.092], [.159, -.090], [.159, -.066], [.158, -.064], [.095, -.064]], lo ? 18 : 40, { axis: 'x', crease: 40 }); W.use(M.cast).lathe([[.095, -.064], [.090, -.058], [.085, -.030], [.045, .030]], 20, { axis: 'x' });
  if (!lo) { W.use(M.hose).tube([[.118, .200, 0], [.150, .196, 0]], .0045, { seg: 6 }); W.use(M.zinc).rbox(.158, 0, .226, .008, .034, .008, .002); }
}
