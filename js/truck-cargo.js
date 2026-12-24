// Mission loads for the tray, strapped down. One merged mesh each, drawn with the shared opaque material.
import { Geo, mat } from './truck-geo.js';
import { M } from './truck-parts.js';
import { mulberry } from './noise.js';

const C = { bark: mat('#66564a', .95, 0, { k: 7 }), barkD: mat('#4f4339', .96, 0, { k: 7 }), wood: mat('#b08d5e', .85, 0), pine: mat('#a58457', .84, 0), pineD: mat('#a07f54', .86, 0), drum: mat('#2f4a55', .46, .3, { wear: 1 }), drumB: mat('#6d2a1c', .5, .3, { wear: 1 }), steel: mat('#6c6d6b', .5, .9, { wear: .5, k: 3 }), yellow: mat('#b4871f', .5, .1, { wear: 1 }), black: M.blackPoly };
const FLOOR = .138;

export function buildCargo(kind, detail = 1) {
  const g = new Geo(detail), r = mulberry(kind.length * 77 + 5); ({ timber, barrels, crate, drill })[kind]?.(g, r); if (!g.count) return null; g.ao = Array.from({ length: g.count }, (_, i) => 235 - 90 * Math.max(0, -g.nor[i * 3 + 1])); return g;
}
const strapOver = (g, z, pts) => { g.use(M.strap); for (let i = 0; i < pts.length - 1; i++) g.bar([pts[i][0], pts[i][1], z], [pts[i + 1][0], pts[i + 1][1], z], .045, .004, .001, [pts[i][1] - pts[i + 1][1], pts[i + 1][0] - pts[i][0], 0]); };

export function log(g, x, y, z0, z1, R, r) { // slightly crooked trunk with branch stubs and sawn ends with growth rings
  const n = 9, w = Array.from({ length: n }, () => [(r() - .5) * .018, (r() - .5) * .018]), ph = r() * 6; g.use(r() > .5 ? C.bark : C.barkD);
  const seg = g.detail > .7 ? 18 : 9, rows = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), row = []; for (let j = 0; j <= seg; j++) { const a = j / seg * 6.2832, k = R * (1 + .035 * Math.sin(a * 3 + ph) + .025 * Math.sin(a * 7 + ph * 2 + t * 5)) * (1.04 - .1 * t); row.push(g.vert(x + w[i][0] + Math.cos(a) * k, y + w[i][1] + Math.sin(a) * k, z0 + (z1 - z0) * t, Math.cos(a), Math.sin(a), 0, a * R * .6, t * 2.4)); } rows.push(row); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) g.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  for (const [i, s] of [[0, -1], [n - 1, 1]]) { const k = R * (s > 0 ? .92 : 1.02), cx = x + w[i][0], cy = y + w[i][1], z = i ? z1 : z0; const nr = g.detail > .7 ? 7 : 1; for (let q = nr; q > 0; q--) { g.use(q === nr && nr > 1 ? C.barkD : q % 2 ? C.wood : C.pineD); g.at([cx, cy, z + s * (.0005 + (nr - q) * .0004)], null, h => h.lathe(s > 0 ? [[k * q / nr, 0], [0, .0001]] : [[0, -.0001], [k * q / nr, 0]], 18, { axis: 'z' })); } }
}
function timber(g, r) { // steel bunks over the bed rails clear the spare wheel; seven logs in a hex stack
  g.use(M.blackSteel); const y0 = 1.02; for (const z of [1.18, 2.02]) { g.rbox(0, y0 - .025, z, 1.62, .05, .06, .004); for (const s of [-1, 1]) { g.bar([s * .80, .66, z], [s * .80, 1.62, z], .05, .05, .004, [1, 0, 0]); g.rbox(s * .80, .664, z, .10, .012, .12, .003); g.bar([s * .79, .72, z], [s * .45, y0 - .04, z], .03, .03, .003, [0, 0, 1]); } }
  const R = .148, rows = [[-.60, -.30, 0, .30, .60], [-.45, -.15, .15, .45], [-.30, 0, .30]]; const tall = []; rows.forEach((q, i) => q.forEach(x => { const k = R * (.90 + .14 * r()); log(g, x + (r() - .5) * .01, y0 + R * .96 + i * R * 1.72, .94 + r() * .10, 2.86 + r() * .22, k, r); }));
  for (const z of [1.42, 1.86, 2.5]) strapOver(g, z, z > 2.2 ? [[-.76, y0 + .05], [-.745, y0 + .22], [-.45, y0 + .57], [-.28, y0 + .685], [.28, y0 + .685], [.45, y0 + .57], [.745, y0 + .22], [.76, y0 + .05], [.6, y0 - .01], [-.6, y0 - .01], [-.76, y0 + .05]] : [[-.83, .66], [-.77, y0 + .20], [-.45, y0 + .57], [-.28, y0 + .685], [.28, y0 + .685], [.45, y0 + .57], [.77, y0 + .20], [.83, .66]]);
}
function barrels(g, r) {
  for (const [x, z, m] of [[-.30, 1.20, C.drum], [.30, 1.20, C.drum], [-.30, 1.80, C.drumB], [.30, 1.80, C.drum]]) g.at([x, FLOOR, z], [0, r() * 6, 0], q => { const R = .286, H = .88, b = y => [[R, y - .030], [R + .010, y - .010], [R + .010, y + .010], [R, y + .030]]; q.use(m).lathe([[0, .012], [R - .012, .012], [R - .008, 0], [R + .005, .002], [R + .005, .016], [R, .022], ...b(.30), ...b(.59), [R, H - .022], [R + .005, H - .016], [R + .005, H - .002], [R - .008, H], [R - .012, H - .014], [0, H - .014]], 34, { crease: 48, wear: 1 }); q.use(C.steel).at([.19, H - .014, 0], null, k => k.lathe([[.034, 0], [.034, .012], [.026, .016], [0, .016]], 12, { wear: 1 })); q.at([-.20, H - .014, .04], null, k => k.lathe([[.018, 0], [.018, .010], [0, .011]], 10)); });
  for (const z of [1.20, 1.80]) strapOver(g, z, [[-.80, .52], [-.592, 1.000], [-.585, 1.024], [.585, 1.024], [.592, 1.000], [.80, .52]]); g.use(C.pine).rbox(0, FLOOR + .02, .905, 1.3, .04, .04, .003);
}
function crate(g, r) {
  const W = 1.10, H = .74, z0 = .94, z1 = 2.06, zc = (z0 + z1) / 2, D = z1 - z0, y = FLOOR + .09; const plank = () => g.use(r() > .55 ? C.pine : r() > .4 ? C.wood : C.pineD);
  for (const x of [-.42, 0, .42]) { plank(); g.rbox(x, FLOOR + .045, zc, .09, .088, D, .004); }
  for (let i = 0; i < 6; i++) { const h = H / 6, yy = y + h * (i + .5); for (const s of [-1, 1]) { plank(); g.rbox(s * (W / 2 - .011), yy, zc, .020, h - .005, D - .01, .002); plank(); g.rbox(0, yy, zc + s * (D / 2 - .011), W - .044, h - .005, .020, .002); } } for (let i = 0; i < 8; i++) { plank(); g.rbox(-W / 2 + W / 8 * (i + .5), y + H + .010, zc, W / 8 - .005, .020, D, .002); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { plank(); g.rbox(sx * (W / 2 + .010), y + H / 2, zc + sz * (D / 2 - .05), .022, H, .09, .003); plank(); g.rbox(sx * (W / 2 - .05), y + H / 2, zc + sz * (D / 2 + .010), .09, H, .022, .003); }
  for (const s of [-1, 1]) { plank(); g.bar([s * (W / 2 + .010), y + .08, z0 + .10], [s * (W / 2 + .010), y + H - .08, z1 - .10], .020, .085, .003); plank(); g.rbox(0, y + H - .045, zc + s * (D / 2 + .010), W - .16, .085, .022, .003); plank(); g.rbox(0, y + .045, zc + s * (D / 2 + .010), W - .16, .085, .022, .003); }
  g.use(C.steel); for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const yy of [y + .03, y + H - .03]) g.rbox(sx * (W / 2 + .012), yy, zc + sz * (D / 2 + .012), .022, .075, .022, .002);
  for (const z of [1.22, 1.78]) strapOver(g, z, [[-.80, .52], [-.575, y + H + .01], [-.56, y + H + .024], [.56, y + H + .024], [.575, y + H + .01], [.80, .52]]);
}
function drill(g, r) { // skid-mounted core rig: engine, mast lying over the headboard, rod rack, hoses
  g.use(C.steel); for (const s of [-1, 1]) g.rbox(s * .40, FLOOR + .05, 1.50, .08, .10, 1.18, .005); for (const z of [1.0, 1.5, 2.0]) g.rbox(0, FLOOR + .05, z, .74, .07, .08, .004);
  g.use(C.yellow).rbox(-.22, FLOOR + .36, 1.72, .44, .48, .52, .025); g.use(C.black); for (let i = 0; i < 8; i++) g.rbox(-.22, FLOOR + .22 + i * .042, 1.985, .34, .018, .012, .002); g.rbox(-.22, FLOOR + .615, 1.72, .38, .03, .44, .01); g.use(C.steel).tube([[-.32, FLOOR + .62, 1.62], [-.32, FLOOR + .84, 1.62], [-.32, FLOOR + .90, 1.70]], .026, { seg: 10, f: .05 });
  g.use(C.yellow).rbox(.26, FLOOR + .28, 1.30, .36, .34, .40, .02); g.use(C.black).at([.26, FLOOR + .56, 1.30], null, q => q.cyl(.15, .22, 20)); g.use(C.steel).at([.26, FLOOR + .69, 1.30], null, q => q.cyl(.09, .08, 16));
  g.use(C.yellow); const A = [.10, FLOOR + .74, 2.10], T = [.10, 1.72, .30]; for (const [dx, dy] of [[-.09, 0], [.09, 0], [-.09, .16], [.09, .16]]) g.bar([A[0] + dx, A[1] + dy, A[2]], [T[0] + dx, T[1] + dy, T[2]], .028, .028, .003); for (let i = 0; i < 10; i++) { const t = i / 10, u = (i + 1) / 10, P = (k, dx, dy) => [A[0] + (T[0] - A[0]) * k + dx, A[1] + (T[1] - A[1]) * k + dy, A[2] + (T[2] - A[2]) * k]; for (const s of [-.09, .09]) g.bar(P(t, s, i % 2 ? .16 : 0), P(u, s, i % 2 ? 0 : .16), .014, .014, 0); g.bar(P(u, -.09, .16), P(u, .09, .16), .014, .014, 0); }
  g.use(C.steel); for (let i = 0; i < 5; i++) g.tube([[.34 + (i % 3) * .062, FLOOR + .15 + (i > 2 ? .056 : 0), 1.56], [.34 + (i % 3) * .062, FLOOR + .15 + (i > 2 ? .056 : 0), 2.08]], .029, { seg: 10 }); g.use(M.hose); for (const x of [0, .06]) g.tube([[.0 + x, FLOOR + .45, 1.62], [.14 + x, FLOOR + .72, 1.50], [.18 + x, FLOOR + .50, 1.38]], .015, { seg: 7, f: .12 });
  strapOver(g, 1.10, [[-.80, .52], [-.40, FLOOR + .12], [.40, FLOOR + .12], [.80, .52]]); strapOver(g, 1.80, [[-.80, .52], [-.45, FLOOR + .60], [-.42, FLOOR + .64], [0, FLOOR + .64], [.02, FLOOR + .60], [.80, .52]]);
}
