// 48-inch agricultural bar-tread tyre on a pressed-steel wheel with planetary hub and central tyre-inflation line.
// Authored at the shared 0.51 x 0.36 m size (scaled by truck.js). Axle = X, outer face towards +X. aSur.z on the tyre = lug height.
import * as THREE from 'three';
import { mat } from '../truck-geo.js';
import { M } from '../truck-parts.js';
import { X } from './ironhorn-body.js';

const R = .51, TAU = Math.PI * 2;
// carcass section without lugs, x from centre -> radius: rounder crown and taller, straighter wall than a road-biased tyre
const PROF = [[0, .4840], [.05, .4832], [.10, .4795], [.132, .4735], [.154, .4630], [.168, .4460], [.1755, .4240], [.1790, .3980], [.1790, .3700], [.1760, .3420], [.1690, .3140], [.1600, .2900], [.1530, .2710], [.1505, .2555], [.146, .2440], [.132, .2350]];
const AL = [0]; for (let i = 1; i < PROF.length; i++) AL.push(AL[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
function sec(v, h, o) { const s = v < 0 ? -1 : 1; v = Math.abs(v); let i = 1; while (i < AL.length - 1 && AL[i] < v) i++; const f = (v - AL[i - 1]) / (AL[i] - AL[i - 1]), nrm = k => { const a = PROF[Math.max(0, k - 1)], b = PROF[Math.min(PROF.length - 1, k + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; if (k === 0) { nx = 0; nr = 1; } const l = Math.hypot(nx, nr); return [nx / l, nr / l]; }, A = PROF[i - 1], C = PROF[i], n0 = nrm(i - 1), n1 = nrm(i); let nx = n0[0] + (n1[0] - n0[0]) * f, nr = n0[1] + (n1[1] - n0[1]) * f; const l = Math.hypot(nx, nr); nx /= l; nr /= l; o.nx = nx * s; o.nr = nr; o.x = (A[0] + (C[0] - A[0]) * f + nx * h) * s; o.r = A[1] + (C[1] - A[1]) * f + nr * h; return o; }

export function buildTyre(T) {
  const lo = T.detail < .7, S = {}, pitches = 19, N = pitches * (lo ? 2 : 4), H = .0262; T.use(M.rubber); // T.wearNow doubles as the lug-height channel
  const V = (a, v, h, hc, nx, nt, nr, uu, vv) => { sec(v, h, S); const c = Math.cos(a), s = Math.sin(a); return T.vert(S.x, S.r * c, S.r * s, nx, nr * c - nt * s, nr * s + nt * c, uu, vv, hc); };
  // carcass in three bands. The relief map is only used where it carries plain ribs and rings, so the wall stays unlettered
  const bands = [[[0, 0], [2, 0], [3, 0], [4, 0]], [[4, 1], [5, .985], [6, .815], [7, .752]], [[7, .278], [8, .278], [9, .278], [10, .278]], [[10, .352], [11, .300]], [[11, .278], [12, .278], [13, .070], [14, .03], [15, 0]]];
  for (const side of [-1, 1]) bands.forEach((B, bi) => { let prev = null; for (const [j, vv] of lo && B.length > 3 ? B.filter((_, i) => i !== 2) : B) { const row = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU; sec(side * AL[j], 0, S); row.push(bi ? V(a, side * AL[j], 0, j < 5 ? 0 : .12, S.nx, 0, S.nr, i / N * 3 * side * .999, vv) : V(a, side * AL[j] || side * 1e-6, 0, 0, S.nx, 0, S.nr, 4 + i / N * 4, 2 + side * AL[j] * 4)); } if (prev) for (let i = 0; i < N; i++) T.quad(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row; } });
  // one bar: sections [v, a0, a1, h] running from the crown over the shoulder; a in metres of circumference
  const lug = (secs, ac, side) => {
    if (lo && secs.length > 2) secs = secs.length > 4 ? [secs[0], secs[2], secs[4], secs[secs.length - 1]] : [secs[0], secs[secs.length - 1]];
    const rows = secs.map(([v, a0, a1, h], k) => { const f = k === 0 ? 1 : k === secs.length - 1 ? -1 : 0, d = .0065, ch = .003, vv = side * v, vt = side * (v + f * .004), A = x => (ac + x) / R; sec(vt, h, S); const nx = S.nx, nr = S.nr, u0 = 4 + k / (secs.length - 1) * .9;
      return [V(A(a0 - d), vv, -.004, 0, 0, -1, .25, u0, 0), V(A(a0), side * (v + f * .001), h - ch, .8, 0, -1, .35, u0, .02), V(A(a0 + ch), vt, h, 1, nx, -.12, nr, u0, .05), V(A(a1 - ch), vt, h, 1, nx, .12, nr, u0, .95), V(A(a1), side * (v + f * .001), h - ch, .8, 0, 1, .35, u0, .98), V(A(a1 + d), vv, -.004, 0, 0, 1, .25, u0, 1)]; });
    for (let k = 0; k < rows.length - 1; k++) for (const [p, q] of lo ? [[0, 2], [2, 3], [3, 5]] : [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) T.quad(rows[k][p], rows[k][q], rows[k + 1][q], rows[k + 1][p]);
    for (const [k, f] of [[0, -1], [rows.length - 1, 1]]) { const [v, a0, a1, h] = secs[k], A = x => (ac + x) / R; sec(side * v, 0, S); const n = [side * f * Math.max(.2, S.nr), 0, -f * Math.abs(S.nx) + .25]; const b0 = V(A(a0 - .005), side * (v + f * .003), -.004, 0, ...n, 5, 0), c0 = V(A(a1 + .005), side * (v + f * .003), -.004, 0, ...n, 5, 1), t1 = V(A(a1 - .001), side * (v - f * .001), h - .002, .8, ...n, 5.1, 1), t0 = V(A(a0 + .001), side * (v - f * .001), h - .002, .8, ...n, 5.1, 0); T.quad(b0, c0, t1, t0); if (!lo) T.quad(t0, t1, rows[k][3], rows[k][2]); }
  };
  const P = TAU * R / pitches;
  for (let i = 0; i < pitches; i++) for (const s of [-1, 1]) {
    const c = i * P + (s > 0 ? P * .5 : 0), j = (i * 7 % 3 - 1) * .003;
    // tall upright bar, swept back ~35 degrees at the crown, straightening over the shoulder and running well down the wall
    lug([[.004, -.060, -.018, H], [.040, -.036, .008, H], [.080, -.012, .034, H], [.118, .004, .052, H], [.150, .012, .060, H * .97], [.182, .016, .062, H * .74], [.222, .022, .058, H * .40]], c + j, s);
    // short intermediate bar at the shoulder and a low clean-out step in the groove
    lug([[.104, .078, .112, H * .82], [.140, .086, .120, H * .80], [.172, .090, .120, H * .58], [.200, .094, .116, H * .32]], c + j, s);
    if (!lo) lug([[.030, .040, .062, H * .30], [.074, .066, .088, H * .30]], c, s);
  }
}

export function buildWheel(W) {
  const lo = W.detail < .7, sg = lo ? 30 : 52, st = X.rimSteel, circ = (r, n, o) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [r * Math.cos(a), r * Math.sin(a), { c: 0, ...o }]; });
  // barrel: three-piece rim with a loose flange and lock ring outside
  W.use(st).lathe([[.244, .132], [.226, .126], [.212, .112], [.206, .06], [.192, .03], [.192, -.05], [.204, -.09], [.210, -.125], [.228, -.134]], sg, { axis: 'x', crease: 45 });
  W.lathe([[.250, -.142], [.250, -.132], [.230, -.128], [.226, -.02]], sg, { axis: 'x', crease: 40, wear: 1 });
  W.lathe([[.252, .128], [.257, .136], [.256, .148], [.249, .154], [.240, .152], [.236, .144], [.230, .146], [.226, .150], [.218, .148], [.214, .138], [.212, .112]], sg, { axis: 'x', crease: 34, wear: 1 });
  if (!lo) W.use(M.voidBlack).at([.1492, .229 * Math.cos(.6), .229 * Math.sin(.6)], [-.6, 0, 0], g => g.rbox(0, 0, 0, .004, .012, .010, 0)); // split in the lock ring
  // pressed disc with eight hand holes, folded edges
  const fx = r => .086 - .058 * THREE.MathUtils.smoothstep(r, .100, .170), holes = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a); holes.push([[.134, -.030], [.172, -.036], [.172, .036], [.134, .030]].map(([r, t]) => [r * c - t * s, r * s + t * c, { c: .016, r: .004, d: .014 }])); }
  W.use(st).panel(circ(.208, lo ? 30 : 48, { r: .001, d: .002 }), (u, v, o) => o.set(fx(Math.hypot(u, v)), u, v), { hint: [1, 0, 0], holes: lo ? holes.map(h => h.map(p => [p[0], p[1], { c: 0, r: .003, d: .010 }])) : holes, tol: .0016, maxLen: .07, step: lo ? 9 : .05, wear: .6 });
  // ten studs, planetary carrier, domed cover
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .16; W.use(M.lug).at([.086, .094 * Math.cos(a), .094 * Math.sin(a)], null, g => g.lathe([[.0135, 0], [.0125, .004], [.0098, .006], [.0092, .018], [.005, .022], [.005, .028], [0, .028]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  W.use(X.hub).lathe([[.080, .080], [.080, .112], [.074, .120], [.062, .122], [.060, .136], [.050, .148], [.030, .154], [0, .155]], lo ? 14 : 30, { axis: 'x', crease: 34, wear: 1 }); if (!lo) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; W.use(M.zinc).bolt([.1205, .068 * Math.cos(a), .068 * Math.sin(a)], [1, 0, 0], .0052); }
  // tyre-inflation union, armoured line to the valve
  W.use(X.hub).lathe([[.020, .150], [.020, .162], [.014, .168], [0, .168]], 12, { axis: 'x', wear: 1 }); W.use(M.hose).tube([[.160, .010, 0], [.163, .035, 0], [.150, .085, 0], [.120, .150, 0], [.120, .190, 0], [.105, .205, 0]], .0050, { seg: lo ? 5 : 8, f: .02 }); W.use(M.brass); for (const y of [.030, .186]) W.at([y < .1 ? .1625 : .120, y, 0], null, g => g.cyl(.0085, .012, 6)); W.use(st).bar([.135, .110, 0], [.116, .176, 0], .026, .004, .001, [0, 0, 1]);
  // brake rotor rides with the wheel
  W.use(M.disc).lathe([[.070, -.086], [.172, -.086], [.174, -.083], [.174, -.056], [.172, -.053], [.100, -.053]], lo ? 18 : 40, { axis: 'x', crease: 40 }); W.use(M.cast).lathe([[.100, -.053], [.094, -.040], [.090, .02], [.06, .07]], 20, { axis: 'x' });
}
