// Jackrabbit rolling stock. Tyre: a round-profile knobbly shared by both wheels (90 mm front, 132 mm rear by scale). Rims differ too much between a 21 and an
// 18 inch wheel to be scaled from one part, so rims, spokes, hubs, discs and the sprocket are built at true size on two spinning bones (see jackrabbit-rig.js).
import { v3 } from '../truck-geo.js'; import { M, BONE as B } from '../truck-parts.js';
import { C, HUBF, HUBR, RSR, CX, screw } from './jackrabbit-parts.js';
const R = .51, TAU = Math.PI * 2;
// carcass section, x from centre -> radius: high crown, shoulders that fall away, walls drawing in to a narrow bead hidden by the rim flange
const PROF = [[0, .4800], [.038, .4785], [.076, .4735], [.110, .4650], [.138, .4540], [.157, .4420], [.166, .4300], [.163, .4180], [.146, .4085], [.122, .4020], [.104, .3930], [.094, .3800], [.086, .3630]];
const AL = [0]; for (let i = 1; i < PROF.length; i++) AL.push(AL[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
const nrm = k => { const a = PROF[Math.max(0, k - 1)], b = PROF[Math.min(PROF.length - 1, k + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; if (!k) { nx = 0; nr = 1; } const l = Math.hypot(nx, nr); return [nx / l, nr / l]; };
function sec(v, h, o) { const s = v < 0 ? -1 : 1; v = Math.abs(v); let i = 1; while (i < AL.length - 1 && AL[i] < v) i++; const f = Math.min(1, (v - AL[i - 1]) / (AL[i] - AL[i - 1])), a = nrm(i - 1), b = nrm(i); let nx = a[0] + (b[0] - a[0]) * f, nr = a[1] + (b[1] - a[1]) * f; const l = Math.hypot(nx, nr); nx /= l; nr /= l; o.x = s * (PROF[i - 1][0] + (PROF[i][0] - PROF[i - 1][0]) * f + nx * h); o.r = PROF[i - 1][1] + (PROF[i][1] - PROF[i - 1][1]) * f + nr * h; o.nx = s * nx; o.nr = nr; return o; }

export function buildTyre(T) {
  const lo = T.detail < .7, S = {}, pitches = lo ? 28 : 36, N = pitches * 2; T.use(M.rubber);
  const V = (a, v, h, hc, nx, nt, nr, uu, vv) => { sec(v, h, S); const c = Math.cos(a), s = Math.sin(a); return T.vert(S.x, S.r * c, S.r * s, nx, nr * c - nt * s, nr * s + nt * c, uu, vv, hc); };
  const js = lo ? [0, 3, 5, 7, 9, 12] : PROF.map((_, i) => i);
  for (const side of [-1, 1]) { let prev = null; for (const j of js) { const row = [], n = lo ? 40 : N; for (let i = 0; i <= n; i++) { const a = i / n * TAU; sec(side * AL[j], 0, S); const r = PROF[j][1]; row.push(V(a, side * AL[j] || side * 1e-6, 0, j < 6 ? 0 : .12, S.nx, 0, S.nr, -i / n * 3 * side, j < 5 ? 2 : Math.min(.90, Math.max(0, (r - .36) / .085)))); } if (prev) for (let i = 0; i < n; i++) T.quad(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row; } }
  // one knob: centre arc position v, half length across dv, half length around da (metres at the tread), height, skew
  const P = TAU * R / pitches;
  const knob = (c, v, dv, da, h, sk = 0, buttress = 0) => {
    const base = .0035, top = .0022, ring = (e, hh, hc, n) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([q, w]) => { const vv = v + q * (dv + e) + (hh < 0 && q * Math.sign(v || 1) > 0 ? buttress : 0) * Math.sign(q), aa = (c + w * (da + e) + sk * q * dv) / R; return [vv, aa, hh, hc, q, w]; });
    const A = ring(base, -.004, 0), K = ring(0, h - (lo ? 0 : .003), .85), U = ring(-top, h, 1);
    const put = (p, nq, nw, up) => { sec(p[0], 0, S); const nx = S.nx * up + nq * Math.max(.25, S.nr), nr = S.nr * up - nq * S.nx; return V(p[1], p[0], p[2], p[3], nx, nw, nr, 4 + (p[4] * .5 + .5) * .3, .5); };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, nq = [0, 1, 0, -1][i], nw = [-1, 0, 1, 0][i]; T.quad(put(A[i], nq, nw, .12), put(A[j], nq, nw, .12), put(K[j], nq, nw, .2), put(K[i], nq, nw, .2)); if (!lo) T.quad(put(K[i], nq * .7, nw * .7, .7), put(K[j], nq * .7, nw * .7, .7), put(U[j], nq * .4, nw * .4, 1), put(U[i], nq * .4, nw * .4, 1)); }
    const t = (lo ? K : U).map(p => put([p[0], p[1], p[2], 1, p[4], p[5]], 0, 0, 1)); T.quad(...t);
  };
  for (let i = 0; i < pitches; i++) { const c = i * P, j = (i * 5 % 3 - 1) * .0014, odd = i & 1;
    if (odd) { for (const s of [-1, 1]) { knob(c + j, s * .040, .026, .0165, .0300, s * .10); knob(c - j + .004, s * .138, .0195, .0195, .0285, -s * .12, .004); } }
    else { knob(c, 0, .024, .0150, .0300); for (const s of [-1, 1]) { knob(c + j, s * .086, .0205, .0160, .0295, s * .16); if (!lo) knob(c, s * .1705, .0085, .0110, .0170, 0, .003); } } }
}

// only what both ends share exactly after scaling: the spacer tube round the axle
export function buildWheel(W) { W.use(C.hub).lathe([[.022, -.17], [.026, -.16], [.026, .16], [.022, .17]], 12, { axis: 'x', crease: 30 }); }

export function buildRims(O) { const lo = O.detail < .7;
  O.rigid(B.KNL3, () => O.at(HUBF, null, g => { rim(g, lo, .2667, .0300, .044, .0225, .046, 36); // 21 x 1.60 front
    disc(g, lo, -.0640, .130, .098, [-.029, .044]); }));
  O.rigid(B.KNR3, () => O.at(HUBR, null, g => { rim(g, lo, .2286, .0325, .052, .0300, .052, 32); // 18 x 2.15 rear
    disc(g, lo, .0780, .110, .082, [.037, .048]); sprocket(g, lo); }));
}
// rr bead radius, hw half width, fr hub flange radius, fx flange offset, hr barrel
function rim(g, lo, rr, hw, fr, fx, hr, ns) {
  const sg = lo ? 28 : 56, o = rr + .0100, i = rr - .0165; if (lo) ns = 18;
  g.use(C.rim).lathe([[rr - .002, -hw + .0040], [o - .001, -hw + .0030], [o, -hw + .0012], [o - .001, -hw - .0008], [rr + .002, -hw - .0016], [rr - .004, -hw + .001], [i + .003, -hw * .45], [i, 0], [i + .003, hw * .45], [rr - .004, hw - .001], [rr + .002, hw + .0016], [o - .001, hw + .0008], [o, hw - .0012], [o - .001, hw - .0030], [rr - .002, hw - .0040]].map(([a, b]) => [a, -b]), sg, { axis: 'x', crease: 48, wear: .5 });
  // hub: waisted barrel, drilled flanges, bearing seats, axle ends
  g.use(C.hub).lathe([[.012, -fx - .010], [.028, -fx - .009], [.030, -fx - .004], [fr, -fx - .0035], [fr + .001, -fx], [fr, fx * -1 + .0035], [.026, -fx + .010], [.021, -.006], [.021, .006], [.026, fx - .010], [fr, fx - .0035], [fr + .001, fx], [fr, fx + .0035], [.030, fx + .004], [.028, fx + .009], [.012, fx + .010]], lo ? 12 : 26, { axis: 'x', crease: 34, wear: .5 });
  // spokes: laced in crossing pairs, alternately from the left and the right flange
  const cross = lo ? .62 : .72; for (let k = 0; k < ns; k++) { const side = k & 1 ? 1 : -1, pr = k >> 1, a = (k + .5) / ns * TAU, dir = pr & 1 ? 1 : -1, b = a + dir * cross, sx = side * (fx - .001 + (dir > 0 ? .0022 : -.0022)), p0 = [sx, (fr - .005) * Math.cos(b), (fr - .005) * Math.sin(b)], p1 = [side * .004, (i + .001) * Math.cos(a), (i + .001) * Math.sin(a)];
    g.use(C.spoke).tube([p0, p1], lo ? .0030 : .0020, { seg: 4, caps: false }); if (!lo) { const q = [0, 1, 2].map(n => p1[n] + (p0[n] - p1[n]) * .075); g.use(C.nipple).tube([p1, q], .0034, { seg: 5, caps: false }); } }
  // rim lock and valve
  if (!lo) { g.use(C.zinc).at([0, i * Math.cos(1.1), i * Math.sin(1.1)], [1.1, 0, 0], q => { q.lathe([[.0075, -.004], [.0075, -.010], [.004, -.011], [.004, -.026], [0, -.027]].reverse(), 8, { crease: 30 }); }); g.use(C.zinc).at([0, i * Math.cos(-1.3), i * Math.sin(-1.3)], [-1.3, 0, 0], q => q.lathe([[0, -.034], [.0035, -.033], [.0035, -.010], [.006, -.009], [.006, -.002]], 7, { crease: 30 })); }
}
// floating wave disc on an alloy spider
function disc(g, lo, x, r, ri, [hx, hr]) {
  const n = lo ? 24 : 72, w = 8, rad = a => r - .0035 + .0035 * Math.cos(a * w), rin = a => ri + .004 * Math.cos(a * w + .6), th = .0022; g.use(C.disc);
  for (const s of [-1, 1]) { const A = [], D = []; for (let k = 0; k <= n; k++) { const a = k / n * TAU; for (const [q, rr] of [[A, rad(a)], [D, rin(a)]]) q.push(g.vert(x + s * th, rr * Math.cos(a), rr * Math.sin(a), s, 0, 0, a * rr, rr, 0)); } for (let k = 0; k < n; k++) g.quad(A[k], A[k + 1], D[k + 1], D[k]); }
  for (const [f, s] of [[rad, 1], [rin, -1]]) { let p = null; for (let k = 0; k <= n; k++) { const a = k / n * TAU, c = Math.cos(a), t = Math.sin(a), q = [g.vert(x - th, f(a) * c, f(a) * t, 0, c * s, t * s, a, 0, .6), g.vert(x + th, f(a) * c, f(a) * t, 0, c * s, t * s, a, th, .6)]; if (p) g.quad(p[0], q[0], q[1], p[1]); p = q; } }
  if (!lo) { g.use(C.hole); for (let k = 0; k < 24; k++) for (const j of [0, 1]) { const a = (k + j * .5) / 24 * TAU + .1, rr = ri + .009 + j * .0105; for (const s of [-1, 1]) { const id = []; for (let m = 0; m < 6; m++) { const b = m / 6 * TAU; id.push(g.vert(x + s * (th + .0002), rr * Math.cos(a) + .0032 * Math.cos(b), rr * Math.sin(a) + .0032 * Math.sin(b), s, 0, 0, 0, 0, 0)); } for (let m = 1; m < 5; m++) g.tri(id[0], id[m], id[m + 1]); } } }
  const ns = 6; for (let k = 0; k < ns; k++) { const a = k / ns * TAU + .2; g.use(C.billet); const p = (rr, da) => [rr * Math.cos(a + da), rr * Math.sin(a + da)]; const [y0, z0] = p(hr * .55, 0), [y1, z1] = p(ri + .004, .10); g.bar([hx, y0, z0], [x, y1, z1], .016, .005, .001, [1, 0, 0]); if (!lo) g.use(C.zinc).at([x, y1, z1], null, q => q.lathe([[0, -.0042], [.0062, -.0040], [.0062, .0040], [0, .0042]], 8, { axis: 'x' })); }
}
function sprocket(g, lo) {
  const N = lo ? 24 : 47, th = .0032, x = CX, A = [[], []], n = N * 2; g.use(C.sprk); const ri = .086, rt = k => RSR + (k & 1 ? .0052 : -.0050);
  for (const s of [0, 1]) for (let k = 0; k <= n; k++) { const a = k / n * TAU; A[s].push([g.vert(x + (s ? th : -th) * .8, rt(k) * Math.cos(a), rt(k) * Math.sin(a), s ? 1 : -1, 0, 0, a * .1, 0, .7), g.vert(x + (s ? th : -th), ri * Math.cos(a), ri * Math.sin(a), s ? 1 : -1, 0, 0, a * .1, .03, 0)]); }
  for (const s of [0, 1]) for (let k = 0; k < n; k++) g.quad(A[s][k][0], A[s][k + 1][0], A[s][k + 1][1], A[s][k][1]);
  for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, am = (a0 + a1) / 2, q = (a, r, X) => g.vert(X, r * Math.cos(a), r * Math.sin(a), 0, Math.cos(am), Math.sin(am), 0, 0, .8); g.quad(q(a0, rt(k), x - th), q(a1, rt(k + 1), x - th), q(a1, rt(k + 1), x + th), q(a0, rt(k), x + th)); }
  g.lathe([[ri, -th], [ri, th]].map(([r, h]) => [r, x + h]).reverse(), lo ? 16 : 36, { axis: 'x' });
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, p = r => [r * Math.cos(a), r * Math.sin(a)], [y0, z0] = p(.036), [y1, z1] = p(ri + .004); g.use(C.sprk).bar([x, y0, z0], [x, y1, z1], .020, .0056, .001, [1, 0, 0]); const [yb, zb] = p(.050); screw(g, [x - .003, yb, zb], [-1, 0, 0], .0052); }
  g.use(C.hub).lathe([[.022, x - .006], [.044, x - .004], [.046, x + .004], [.050, x + .010], [.040, -.030]], lo ? 12 : 24, { axis: 'x', crease: 30 });
}
