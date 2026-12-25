// Javelina rolling stock, authored at the shared 0.51 x 0.36 m size (axle = X, outer face +X): a round-shouldered six-ply 27-inch tyre with deep swept lugs that
// clean themselves outwards, on a 14-inch cast alloy wheel with a beadlock-style ring. aSur.z on the tyre = lug height.
import { MathUtils } from 'three';
import { mat } from '../truck-geo.js';
import { M, C } from './javelina-parts.js';
const TAU = Math.PI * 2, R = .51, face = mat('#25282b', .38, .7, { wear: .7, k: 3 }), cut = mat('#aeb0af', .27, 1, { wear: .2 }), barrel = mat('#4a4c4e', .45, .85, { k: 3 });

const PROF = [[0, .4765], [.05, .4755], [.095, .4725], [.130, .4655], [.153, .4540], [.168, .4375], [.1770, .4150], [.1800, .3900], [.1790, .3650], [.1750, .3420], [.1690, .3210], [.1625, .3030], [.1570, .2890], [.1535, .2780], [.149, .2690], [.138, .2615]];
const AL = [0]; for (let i = 1; i < PROF.length; i++) AL.push(AL[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
function sec(v, h, o) { const s = v < 0 ? -1 : 1; v = Math.abs(v); let i = 1; while (i < AL.length - 1 && AL[i] < v) i++; const f = (v - AL[i - 1]) / (AL[i] - AL[i - 1]), nrm = k => { const a = PROF[Math.max(0, k - 1)], b = PROF[Math.min(PROF.length - 1, k + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; if (k === 0) { nx = 0; nr = 1; } const l = Math.hypot(nx, nr); return [nx / l, nr / l]; }, A = PROF[i - 1], D = PROF[i], n0 = nrm(i - 1), n1 = nrm(i); let nx = n0[0] + (n1[0] - n0[0]) * f, nr = n0[1] + (n1[1] - n0[1]) * f; const l = Math.hypot(nx, nr); nx /= l; nr /= l; o.nx = nx * s; o.nr = nr; o.x = (A[0] + (D[0] - A[0]) * f + nx * h) * s; o.r = A[1] + (D[1] - A[1]) * f + nr * h; return o; }

export function buildTyre(T) {
  const lo = T.detail < .7, pitches = 15, H = .0335, S = {}, N = lo ? 30 : 38; T.use(M.rubber);
  const V = (a, v, h, hc, nx, nt, nr, uu, vv) => { sec(v, h, S); const c = Math.cos(a), s = Math.sin(a); return T.vert(S.x, S.r * c, S.r * s, nx, nr * c - nt * s, nr * s + nt * c, uu, vv, hc); };
  const bands = [[[0, 0], [2, 0], [4, 0]], [[4, 1], [5, .985], [7, .752]], [[7, .278], [9, .278], [10, .278]], [[10, .352], [11, .300]], [[11, .278], [13, .070], [15, 0]]];
  for (const side of [-1, 1]) bands.forEach((Bn, bi) => { let prev = null; for (const [j, vv] of Bn) { const row = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU; sec(side * AL[j], 0, S); row.push(bi ? V(a, side * AL[j], 0, j < 5 ? 0 : .12, S.nx, 0, S.nr, i / N * 3 * side * .999, vv) : V(a, side * AL[j] || side * 1e-6, 0, 0, S.nx, 0, S.nr, 4 + i / N * 4, 2 + side * AL[j] * 4)); } if (prev) for (let i = 0; i < N; i++) T.quad(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row; } });
  const lug = (secs, ac, side) => { // sections [v, a0, a1, h] across the tread, a = metres of circumference
    if (lo && secs.length > 2) secs = secs.length > 4 ? [secs[0], secs[2], secs[secs.length - 1]] : [secs[0], secs[secs.length - 1]];
    const rows = secs.map(([v, a0, a1, h], k) => { const f = k === 0 ? 1 : k === secs.length - 1 ? -1 : 0, d = .006, ch = .0035, vv = side * v, vt = side * (v + f * .005), A = x => (ac + x) / R; sec(vt, h, S); const nx = S.nx, nr = S.nr, u0 = 4 + k / (secs.length - 1) * .9;
      return [V(A(a0 - d), vv, -.004, 0, 0, -1, .25, u0, 0), V(A(a0), side * (v + f * .001), h - ch, .8, 0, -1, .35, u0, .02), V(A(a0 + ch), vt, h, 1, nx, -.12, nr, u0, .05), V(A(a1 - ch), vt, h, 1, nx, .12, nr, u0, .95), V(A(a1), side * (v + f * .001), h - ch, .8, 0, 1, .35, u0, .98), V(A(a1 + d), vv, -.004, 0, 0, 1, .25, u0, 1)]; });
    for (let k = 0; k < rows.length - 1; k++) for (const [p, q] of lo ? [[0, 2], [2, 3], [3, 5]] : [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) T.quad(rows[k][p], rows[k][q], rows[k + 1][q], rows[k + 1][p]);
    for (const [k, f] of [[0, -1], [rows.length - 1, 1]]) { const [v, a0, a1, h] = secs[k], A = x => (ac + x) / R; sec(side * v, 0, S); const n = [side * f * Math.max(.2, S.nr), 0, -f * Math.abs(S.nx) + .25]; const b0 = V(A(a0 - .004), side * (v + f * .004), -.004, 0, ...n, 5, 0), c0 = V(A(a1 + .004), side * (v + f * .004), -.004, 0, ...n, 5, 1), t1 = V(A(a1 - .001), side * (v - f * .001), h - .002, .8, ...n, 5.1, 1), t0 = V(A(a0 + .001), side * (v - f * .001), h - .002, .8, ...n, 5.1, 0); T.quad(b0, c0, t1, t0); if (!lo) T.quad(t0, t1, rows[k][3], rows[k][2]); }
  };
  // directional: every bar leads at the crown and trails to the shoulder. Long and short bars alternate and interlock over the centre line
  const P = TAU * R / pitches; // 0.214
  for (let i = 0; i < pitches; i++) for (const s of [-1, 1]) {
    const c = i * P + (s > 0 ? P * .5 : 0), j = (i * 5 % 3 - 1) * .0024;
    lug([[-.012, -.052, -.012, H], [.022, -.040, .004, H], [.060, -.022, .020, H], [.092, -.004, .036, H]], c + j, s);
    lug([[.108, .002, .046, H], [.140, .016, .062, H], [.172, .026, .072, H * .95], [.206, .032, .074, H * .70], [i & 1 ? .262 : .244, .038, .068, H * .36]], c + j, s);
    if (!lo) lug([[.064, .056, .092, H * .92], [.098, .070, .108, H * .92]], c - j, s);
    lug([[.150, .100, .134, H * .92], [.182, .106, .140, H * .80], [i & 1 ? .222 : .238, .112, .138, H * .42]], c + j, s);
  }
}

export function buildWheel(W) {
  const lo = W.detail < .7, sg = lo ? 24 : 32, ns = 7, w = MathUtils.smoothstep;
  W.use(barrel).lathe([[.252, .130], [.240, .122], [.234, .100], [.231, .05], [.222, .01], [.222, -.07], [.232, -.100], [.238, -.130], [.252, -.140]], sg, { axis: 'x', crease: 50 });
  W.lathe([[.268, -.146], [.268, -.134], [.254, -.130], [.254, -.08]], sg, { axis: 'x', crease: 40 });
  // ring: machined outer lip, painted band, twelve cap screws in raised lands
  const so = lo ? 40 : sg; W.use(cut).lathe(lo ? [[.281, .143], [.280, .154], [.273, .160]] : [[.276, .134], [.281, .143], [.280, .154], [.273, .160]], so, { axis: 'x', crease: 38, wear: 1 }); W.use(M.paint).lathe([[.273, .160], [.250, .1605]], so, { axis: 'x', crease: 38, wear: 1 }); W.use(cut).lathe(lo ? [[.250, .1605], [.236, .130]] : [[.250, .1605], [.241, .156], [.236, .130]], so, { axis: 'x', crease: 38, wear: 1 });
  if (!lo) for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * TAU, c = Math.cos(a), s = Math.sin(a); W.use(M.zinc).at([.1605, .2615 * c, .2615 * s], null, g => g.lathe([[.0105, 0], [.0095, .005], [.006, .0062], [0, .0052]], 6, { axis: 'x', crease: 50 })); }
  // cast face: seven split spokes between big windows
  const fx = r => .092 + .030 * w(r, .185, .232) - .018 * w(r, .055, .110) + .012 * w(r, .110, .185), holes = [], rot = (a, L, o) => { const c = Math.cos(a), s = Math.sin(a); return L.map(([r, t]) => [r * c - t * s, r * s + t * c, o]); };
  for (let i = 0; i < ns; i++) { const a = i / ns * TAU; holes.push(rot(a, [[.098, -.018], [.205, -.052], [.213, 0], [.205, .052], [.098, .018]], { c: lo ? .008 : .013, r: .006, d: .034 })); if (0) holes.push(rot(a + Math.PI / ns, [[.150, -.0035], [.204, -.013], [.204, .013], [.150, .0035]], { c: .004, r: .003, d: .020 })); }
  const n = lo ? 21 : 36; W.use(face).panel(Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [.236 * Math.cos(a), .236 * Math.sin(a), { c: 0, r: .001, d: .002 }]; }), (u, v, o) => o.set(fx(Math.hypot(u, v)), u, v), { hint: [1, 0, 0], holes, tol: .0022, maxLen: .09, step: 9, wear: .9 });
  // hub: four conical nuts, dust cap, castle nut
  for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; W.use(M.zinc).at([.088, .060 * Math.cos(a), .060 * Math.sin(a)], null, g => g.lathe([[.0150, 0], [.0145, .010], [.0125, .026], [.007, .031], [0, .031]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  W.use(C.alu).lathe([[.040, .082], [.040, .112], [.035, .121], [.018, .124], [0, .124]], lo ? 12 : 20, { axis: 'x', crease: 35, wear: 1 });
  // hub flange and petal disc turn with the wheel
  W.use(C.castDk).lathe([[.028, .000], [.074, .004], [.080, .012], [.080, .060], [.040, .088]], lo ? 12 : 20, { axis: 'x', crease: 30 });
  const m = lo ? 12 : 30, petal = Array.from({ length: m }, (_, i) => { const a = i / m * TAU, r = i % 3 ? .162 : .154; return [r * Math.cos(a), r * Math.sin(a), { c: 0, r: .0005, d: .0065 }]; }), bore = []; if (!lo) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = .112 + (i & 1) * .022; bore.push(Array.from({ length: 5 }, (_, k) => [q * Math.cos(a) + .009 * Math.cos(k * TAU / 5), q * Math.sin(a) + .009 * Math.sin(k * TAU / 5), { c: 0, r: .0005, d: .0065 }])); }
  bore.push(Array.from({ length: 14 }, (_, k) => [.076 * Math.cos(k * TAU / 14), .076 * Math.sin(k * TAU / 14), { c: 0, r: .0005, d: .0065 }]));
  for (const sd of [1, -1]) W.use(M.disc).panel(petal, (u, v, o) => o.set(sd > 0 ? .0165 : .0100, u, v), { hint: [sd, 0, 0], holes: bore, step: 9, maxLen: 9, tol: .01, k: 1, wear: 0 });
  if (!lo) W.use(M.hose).tube([[.112, .214, .02], [.140, .206, .02]], .0045, { seg: 5 });
}
