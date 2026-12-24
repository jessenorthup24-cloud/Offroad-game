// 52-inch low-pressure balloon tyre with curved chevron grousers, on a machined ten-spoke wheel with a clamped outer ring and planetary hub.
// Authored at the shared 0.51 x 0.36 m size (scaled by truck.js). Axle = X, outer face towards +X. aSur.z on the tyre = lug height.
import * as THREE from 'three';
import { mat } from '../truck-geo.js';
import { M } from '../truck-parts.js';
import { X } from './behemoth-body.js';

const R = .51, TAU = Math.PI * 2;
// carcass section without lugs, x from centre -> radius: rounder crown and taller, straighter wall than a road-biased tyre
const PROF = [[0, .4900], [.05, .4893], [.10, .4862], [.135, .4805], [.158, .4690], [.1715, .4500], [.1785, .4240], [.1808, .3940], [.1795, .3640], [.1750, .3370], [.1680, .3140], [.1600, .2960], [.1545, .2820], [.1520, .2700], [.148, .2600], [.134, .2520]];
const AL = [0]; for (let i = 1; i < PROF.length; i++) AL.push(AL[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
function sec(v, h, o) { const s = v < 0 ? -1 : 1; v = Math.abs(v); let i = 1; while (i < AL.length - 1 && AL[i] < v) i++; const f = (v - AL[i - 1]) / (AL[i] - AL[i - 1]), nrm = k => { const a = PROF[Math.max(0, k - 1)], b = PROF[Math.min(PROF.length - 1, k + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; if (k === 0) { nx = 0; nr = 1; } const l = Math.hypot(nx, nr); return [nx / l, nr / l]; }, A = PROF[i - 1], C = PROF[i], n0 = nrm(i - 1), n1 = nrm(i); let nx = n0[0] + (n1[0] - n0[0]) * f, nr = n0[1] + (n1[1] - n0[1]) * f; const l = Math.hypot(nx, nr); nx /= l; nr /= l; o.nx = nx * s; o.nr = nr; o.x = (A[0] + (C[0] - A[0]) * f + nx * h) * s; o.r = A[1] + (C[1] - A[1]) * f + nr * h; return o; }

export function buildTyre(T) {
  const lo = T.detail < .7, S = {}, pitches = 22, N = pitches * (lo ? 2 : 4), H = .0205; T.use(M.rubber); // T.wearNow doubles as the lug-height channel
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
    // curved grouser: starts on the centre line, sweeps back and wraps over the shoulder like a rover cleat
    lug([[.003, -.046, -.010, H], [.036, -.036, .000, H], [.072, -.016, .020, H], [.108, .010, .046, H], [.140, .030, .062, H * .98], [.172, .040, .068, H * .80], [.214, .044, .064, H * .42]], c + j, s);
    // block in the pocket behind it, and a low tie bar that keeps the crown stiff
    lug([[.070, .044, .074, H * .86], [.106, .070, .098, H * .86], [.140, .086, .110, H * .76], [.176, .090, .108, H * .44]], c + j, s);
    if (!lo) lug([[.018, .016, .046, H * .42], [.050, .030, .056, H * .42]], c, s);
  }
}


export function buildWheel(W) {
  const lo = W.detail < .7, sg = lo ? 28 : 52, at = (r, t, x, c, s) => [x, r * c - t * s, r * s + t * c];
  // barrel: deep outer half, inner flange
  W.use(X.brushed).lathe([[.262, .128], [.250, .120], [.232, .100], [.226, .05], [.214, .02], [.212, -.05], [.220, -.09], [.228, -.125], [.246, -.134]], sg, { axis: 'x', crease: 45 });
  W.lathe([[.268, -.142], [.268, -.132], [.248, -.128], [.244, -.02]], sg, { axis: 'x', crease: 40, wear: 1 });
  // clamp ring with bolts and a painted witness band
  W.use(X.silver).lathe([[.272, .130], [.278, .138], [.277, .152], [.268, .160], [.246, .160], [.238, .154], [.234, .130]], sg, { axis: 'x', crease: 34, wear: 1 }); W.use(X.orange).lathe([[.2600, .1605], [.2525, .1605]], sg, { axis: 'x' });
  if (!lo) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, c = Math.cos(a), s = Math.sin(a); W.use(M.zinc).at([.160, .2445 * c, .2445 * s], null, g => g.lathe([[.0082, 0], [.0076, .005], [.004, .0062], [0, .0062]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  // ten chunky spokes, forked at the rim, open between them so the brake shows
  W.use(X.brushed); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = Math.cos(a), s = Math.sin(a), p = (r, t, x) => at(r, t, x, c, s);
    W.hexa([p(.095, -.026, .030), p(.095, -.024, .092), p(.095, .026, .030), p(.095, .024, .092), p(.178, -.017, .062), p(.178, -.014, .112), p(.178, .017, .062), p(.178, .014, .112)], lo ? 0 : .004);
    for (const k of [-1, 1]) W.hexa([p(.170, k * .003 - .012, .064), p(.170, k * .003 - .010, .113), p(.170, k * .003 + .012, .064), p(.170, k * .003 + .010, .113), p(.234, k * .034 - .012, .080), p(.234, k * .034 - .010, .122), p(.234, k * .034 + .012, .080), p(.234, k * .034 + .010, .122)], lo ? 0 : .003); }
  W.lathe([[.104, .028], [.106, .090], [.098, .098], [.074, .100]], lo ? 16 : 36, { axis: 'x', crease: 34, wear: 1 });
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; W.use(M.lug).at([.096, .088 * Math.cos(a), .088 * Math.sin(a)], null, g => g.lathe([[.0125, 0], [.0115, .004], [.0090, .006], [.0084, .018], [.0045, .022], [0, .022]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  // planetary reduction hub
  W.use(X.hub).lathe([[.074, .094], [.074, .132], [.068, .142], [.056, .144], [.054, .156], [.044, .166], [.024, .171], [0, .172]], lo ? 14 : 30, { axis: 'x', crease: 34, wear: 1 }); if (!lo) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; W.use(M.zinc).bolt([.1425, .061 * Math.cos(a), .061 * Math.sin(a)], [1, 0, 0], .0050); }
  W.use(X.orange).lathe([[.0135, .1705], [.012, .176], [0, .1765]], 6, { axis: 'x', crease: 20 });
  // tyre-inflation line on an armoured clip
  W.use(M.hose).tube([[.176, .004, 0], [.182, .030, 0], [.166, .082, 0], [.140, .150, .012], [.150, .214, .016], [.142, .230, .016]], .0050, { seg: lo ? 5 : 8, f: .02 }); W.use(M.brass); W.at([.150, .205, .016], null, g => g.cyl(.0085, .014, 6));
  // brake rotor rides with the wheel
  W.use(M.disc).lathe([[.070, -.104], [.186, -.104], [.188, -.101], [.188, -.070], [.186, -.067], [.100, -.067]], lo ? 18 : 40, { axis: 'x', crease: 40 }); W.use(M.cast).lathe([[.100, -.067], [.094, -.050], [.096, .03]], 20, { axis: 'x' });
}
