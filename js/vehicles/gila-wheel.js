// Gila rolling stock: 17-inch slotted alloy wheel with a bolted clamp ring, and a 42-inch competition crawler tyre. Authored at the shared 0.51 x 0.36 m size,
// axle = X, outer face +X. On the tyre aSur.z = lug height (T.wearNow is reused for it).
import { Matrix4, MathUtils } from 'three';
import { mat } from '../truck-geo.js';
import { M } from '../truck-parts.js';
const TAU = Math.PI * 2, R = .51, rotX = a => new Matrix4().makeRotationX(a);
const alloy = mat('#b3b2ac', .30, 1, { wear: .3, mud: .9 }), barrel = mat('#77777a', .42, .9, { k: 3 }), ring = mat('#1d1f20', .42, .5, { wear: 1, k: 3 }), cap = mat('#c4bfae', .40, .1, { wear: .8 });

// carcass without lugs, x from centre -> radius: broad flat crown, square shoulder, short stiff bead
const PROF = [[0, .4820], [.05, .4818], [.10, .4805], [.135, .4760], [.157, .4660], [.170, .4490], [.1765, .4270], [.1795, .4000], [.1795, .3700], [.1762, .3420], [.1690, .3140], [.1600, .2900], [.1530, .2710], [.1505, .2555], [.146, .2440], [.132, .2350]];
const AL = [0]; for (let i = 1; i < PROF.length; i++) AL.push(AL[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
function sec(v, h, o) { const s = v < 0 ? -1 : 1; v = Math.abs(v); let i = 1; while (i < AL.length - 1 && AL[i] < v) i++; const f = (v - AL[i - 1]) / (AL[i] - AL[i - 1]), nrm = k => { const a = PROF[Math.max(0, k - 1)], b = PROF[Math.min(PROF.length - 1, k + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; if (k === 0) { nx = 0; nr = 1; } const l = Math.hypot(nx, nr); return [nx / l, nr / l]; }, A = PROF[i - 1], C = PROF[i], n0 = nrm(i - 1), n1 = nrm(i); let nx = n0[0] + (n1[0] - n0[0]) * f, nr = n0[1] + (n1[1] - n0[1]) * f; const l = Math.hypot(nx, nr); nx /= l; nr /= l; o.nx = nx * s; o.nr = nr; o.x = (A[0] + (C[0] - A[0]) * f + nx * h) * s; o.r = A[1] + (C[1] - A[1]) * f + nr * h; return o; }

export const buildTyre = T => crawlerTyre(T, 18, .0282, (lug, c, j, s, H) => {
    lug([[.006, -.062, -.004, H], [.036, -.058, .004, H], [.066, -.046, .010, H]], c + j, s);                     // centre block, swept like an arrowhead
    lug([[.028, .034, .074, H * .96], [.062, .040, .082, H * .96], [.084, .046, .084, H * .96]], c - j, s);         // filler block that keeps the middle closed
    lug([[.088, -.040, .012, H], [.120, -.034, .020, H], [.152, -.030, .024, H * .98], [.186, -.027, .022, H * .72], [.232, -.020, .014, H * .42]], c + j, s); // long shoulder claw
    lug([[.106, .046, .092, H], [.140, .050, .096, H * .98], [.168, .052, .096, H * .66], [.196, .056, .090, H * .34]], c + j, s);              // short claw
});
export function crawlerTyre(T, pitches, H, tread) {
  const lo = T.detail < .7, S = {}, N = pitches * (lo ? 2 : 4); T.use(M.rubber);
  const V = (a, v, h, hc, nx, nt, nr, uu, vv) => { sec(v, h, S); const c = Math.cos(a), s = Math.sin(a); return T.vert(S.x, S.r * c, S.r * s, nx, nr * c - nt * s, nr * s + nt * c, uu, vv, hc); };
  const bands = [[[0, 0], [2, 0], [3, 0], [4, 0]], [[4, 1], [5, .985], [6, .815], [7, .752]], [[7, .278], [8, .278], [9, .278], [10, .278]], [[10, .352], [11, .300]], [[11, .278], [12, .278], [13, .070], [14, .03], [15, 0]]];
  for (const side of [-1, 1]) bands.forEach((B, bi) => { let prev = null; for (const [j, vv] of lo && B.length > 3 ? B.filter((_, i) => i !== 2) : B) { const row = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU; sec(side * AL[j], 0, S); row.push(bi ? V(a, side * AL[j], 0, j < 5 ? 0 : .12, S.nx, 0, S.nr, i / N * 3 * side * .999, vv) : V(a, side * AL[j] || side * 1e-6, 0, 0, S.nx, 0, S.nr, 4 + i / N * 4, 2 + side * AL[j] * 4)); } if (prev) for (let i = 0; i < N; i++) T.quad(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row; } });
  // a block: sections [v, a0, a1, h] across the tread, a in metres of circumference
  const lug = (secs, ac, side) => {
    if (lo && secs.length > 2) secs = secs.length > 4 ? [secs[0], secs[2], secs[secs.length - 1]] : [secs[0], secs[secs.length - 1]];
    const rows = secs.map(([v, a0, a1, h], k) => { const f = k === 0 ? 1 : k === secs.length - 1 ? -1 : 0, d = .005, ch = .003, vv = side * v, vt = side * (v + f * .004), A = x => (ac + x) / R; sec(vt, h, S); const nx = S.nx, nr = S.nr, u0 = 4 + k / (secs.length - 1) * .9;
      return [V(A(a0 - d), vv, -.004, 0, 0, -1, .25, u0, 0), V(A(a0), side * (v + f * .001), h - ch, .8, 0, -1, .35, u0, .02), V(A(a0 + ch), vt, h, 1, nx, -.12, nr, u0, .05), V(A(a1 - ch), vt, h, 1, nx, .12, nr, u0, .95), V(A(a1), side * (v + f * .001), h - ch, .8, 0, 1, .35, u0, .98), V(A(a1 + d), vv, -.004, 0, 0, 1, .25, u0, 1)]; });
    for (let k = 0; k < rows.length - 1; k++) for (const [p, q] of lo ? [[0, 2], [2, 3], [3, 5]] : [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) T.quad(rows[k][p], rows[k][q], rows[k + 1][q], rows[k + 1][p]);
    for (const [k, f] of [[0, -1], [rows.length - 1, 1]]) { const [v, a0, a1, h] = secs[k], A = x => (ac + x) / R; sec(side * v, 0, S); const n = [side * f * Math.max(.2, S.nr), 0, -f * Math.abs(S.nx) + .25]; const b0 = V(A(a0 - .004), side * (v + f * .003), -.004, 0, ...n, 5, 0), c0 = V(A(a1 + .004), side * (v + f * .003), -.004, 0, ...n, 5, 1), t1 = V(A(a1 - .001), side * (v - f * .001), h - .002, .8, ...n, 5.1, 1), t0 = V(A(a0 + .001), side * (v - f * .001), h - .002, .8, ...n, 5.1, 0); T.quad(b0, c0, t1, t0); if (!lo) T.quad(t0, t1, rows[k][3], rows[k][2]); }
  };
  const P = TAU * R / pitches;
  for (let i = 0; i < pitches; i++) for (const s of [-1, 1]) {
    const c = i * P + (s > 0 ? P * .5 : 0), j = (i * 7 % 3 - 1) * .0028;
    tread(lug, c, j, s, H, i);
  }
}

export function buildWheel(W) {
  const lo = W.detail < .7, sg = lo ? 32 : 46, ns = 6;
  W.use(barrel).lathe([[.224, .128], [.212, .122], [.205, .105], [.199, .06], [.187, .02], [.187, -.05], [.200, -.09], [.206, -.125], [.224, -.134]], sg, { axis: 'x', crease: 50 });
  W.lathe([[.236, -.140], [.236, -.130], [.226, -.128], [.226, -.02]], sg, { axis: 'x', crease: 40 });
  // clamp ring: three wide rock-guard bands and 24 cap screws
  W.use(ring).lathe([[.250, .136], [.256, .147], [.254, .156], [.247, .161], [.219, .161], [.212, .155], [.209, .13]], sg, { axis: 'x', crease: 38, wear: 1 });
  if (!lo) for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; W.use(M.zinc).bolt([.1605, .234 * Math.cos(a), .234 * Math.sin(a)], [1, 0, 0], .0066); }
  // dished face with six big rounded slots, machined lip
  const fx = r => .084 + .030 * MathUtils.smoothstep(r, .165, .200) - .030 * MathUtils.smoothstep(r, .070, .125) + .016 * MathUtils.smoothstep(r, .125, .165), circ = (r, n, o) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [r * Math.cos(a), r * Math.sin(a), { c: 0, ...o }]; }), holes = [];
  for (let i = 0; i < ns; i++) { const a = i / ns * TAU, c = Math.cos(a), s = Math.sin(a); holes.push([[.112, -.026], [.172, -.047], [.180, 0], [.172, .047], [.112, .026]].map(([r, t]) => [r * c - t * s, r * s + t * c, { c: .017, r: .007, d: .030 }])); }
  W.use(alloy).panel(circ(.204, lo ? 28 : 48, { r: .001, d: .002 }), (u, v, o) => o.set(fx(Math.hypot(u, v)), u, v), { hint: [1, 0, 0], holes: lo ? holes.map(h => h.map(p => [p[0], p[1], { c: .012, r: .004, d: .020 }])) : holes, tol: .0014, maxLen: .06, step: lo ? 9 : .04, wear: .8 });
  W.lathe([[.200, .100], [.203, .113], [.208, .121]], sg, { axis: 'x', crease: 30, wear: 1 });
  // eight studs, locking hub with a cream dial
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; W.use(M.lug).at([.080, .078 * Math.cos(a), .078 * Math.sin(a)], null, g => g.lathe([[.0125, 0], [.0115, .006], [.0105, .024], [.006, .028], [0, .028]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  W.use(M.castAlu).lathe([[.054, .070], [.054, .112], [.050, .120], [.041, .122]], lo ? 14 : 28, { axis: 'x', crease: 35, wear: 1 }); W.use(cap).lathe([[.041, .120], [.040, .129], [.034, .133], [0, .134]], lo ? 14 : 28, { axis: 'x', crease: 35, wear: 1 }); W.use(ring).rbox(.1355, 0, 0, .008, .062, .014, .003); if (!lo) for (let i = 0; i < 6; i++) W.use(M.zinc).bolt([.120, .0465 * Math.cos(i * 1.047), .0465 * Math.sin(i * 1.047)], [1, 0, 0], .0034);
  W.use(M.disc).lathe([[.060, -.082], [.160, -.082], [.161, -.080], [.161, -.060], [.160, -.058], [.095, -.058]], lo ? 18 : 40, { axis: 'x', crease: 40 }); W.use(M.cast).lathe([[.095, -.058], [.090, -.054], [.085, -.030], [.03, -.02]], 18, { axis: 'x' });
  if (!lo) W.use(M.hose).tube([[.118, .190, 0], [.140, .184, 0]], .004, { seg: 6 });
}
