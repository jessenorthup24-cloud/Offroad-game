// Behemoth coachwork: long-nose cab, open wings, blade grille, twin stacks, equipment rack with sensor mast, flat deck.
// Truck-local metres, forward -Z, right +X, origin at the top of the frame rails (1.12 m above ground).
import * as THREE from 'three';
import { v3, mat } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { hook } from '../truck-body.js';
import { smooth } from '../noise.js';
import { shell, plane, rail, letters, inset } from './ironhorn-kit.js';
import { SPEC } from './behemoth-spec.js';

export const X = { // materials this truck adds to the shared palette
  bright: mat('#c3c5c6', .20, 1, { wear: .2, mud: .8 }), brushed: mat('#9da0a2', .36, .95, { wear: .3 }), tankAlu: mat('#a4a6a6', .30, .95, { wear: .3 }), heat: mat('#aeb0b1', .24, 1, { wear: .2, mud: .6 }), blued: mat('#6f6a72', .34, .95, { wear: .2 }),
  chequer: mat('#6d6f6e', .52, .85, { wear: .8, k: 3 }), plank: mat('#6a5946', .86, 0, { wear: .3 }), plankD: mat('#584937', .88, 0, { wear: .3 }), galv: mat('#7f827f', .52, .85, { wear: .4, k: 3 }), white: mat('#c9c6b8', .6, 0, { wear: .5 }), stencil: mat('#d8d4c4', .6, 0, { wear: .2 }), black: mat('#141414', .7, 0),
  cell: mat('#0c1526', .12, .35, { mud: .5 }), cellLine: mat('#8d959b', .35, .9, { mud: .5 }), foil: mat('#a87f34', .30, .95, { wear: .3, mud: .7 }), sensor: mat('#d3d4d0', .48, 0, { wear: .5 }), lensDark: mat('#07090c', .04, .1, { mud: .3 }), orange: mat('#b4480e', .5, 0, { wear: .8 }),
  axle: mat('#3f403d', .62, .4, { wear: .7, k: 3 }), hub: mat('#55554f', .60, .6, { wear: .6, k: 3 }), beam: mat('#7a7d7e', .46, .8, { wear: .7, k: 3 }), silver: mat('#8a8b86', .5, .55, { wear: .8, k: 3 }),
  screenClean: mat('#1c211c', .04, 0, { mud: .10, k: 1 }), screen: mat('#1c211c', .04, 0, { mud: .8, k: 1 }), lens: mat('#dfe6ea', .05, 0, { k: 0, mud: .30 }),
};
const LH = mat('#eef2f5', .06, 0, { k: 1, mud: .4 });
export const BELT = 1.16, TOP = 1.96, FLOOR = .40, DECK = .68;
export const sideX = y => y <= BELT ? 1.04 : 1.04 - .10 * (y - BELT) / (TOP - BELT);
const D = [-.14, 0, -.16], Q = [-.12, 0, .10], add = (p, d, k = 1, y = p[1]) => [p[0] + d[0] * k, y, p[2] + d[2] * k];
// cab corners: b belt, r roof edge, t roof top, p bottom, s sill. 0 back, 1 front, 2 windscreen side of the canted pillar, R rear wall
const b0 = [1.04, BELT, .02], b1 = [1.04, BELT, -1.36], b2 = add(b1, D), bR = add(b0, Q);
const r0 = [.94, TOP, .02], r1 = [.94, TOP, -1.09], r2 = add(r1, D, .9), rR = add(r0, Q);
const t0 = [.80, 2.10, -.05], t1 = [.80, 2.10, -1.01], t2 = add(t1, D, .72), tR = add(t0, Q, .8);
const PB = .34, p1 = [1.04, PB, -1.36], p2 = add(p1, D), s0 = [1.04, PB, .02], sR = add(s0, Q);
const mx = p => [-p[0], ...p.slice(1)], mir = f => ({ ...f, p: f.p.map(mx), h: f.h && f.h.map(h => h.map(mx)) });
export const SD = L => L.map(p => [sideX(p[1]), p[1], p[0], ...(p[2] ? [p[2]] : [])]);
export const scrZ = y => b2[2] + (y - BELT) / (TOP - BELT) * (r2[2] - b2[2]);
const DF = -1.285, DR = -.415, DB = .42, DT = 1.905, dz = y => y <= BELT ? DF : DF + (y - BELT) * .26;
export const WIN = [[DR - .085, 1.225], [dz(1.225) + .085, 1.225], [dz(1.83) + .085, 1.83], [DR - .085, 1.83]], BUNK = [[-.300, 1.32], [-.300, 1.74], [-.085, 1.74], [-.085, 1.32]];
const wS = y => b2[0] + (r2[0] - b2[0]) * (y - BELT) / (TOP - BELT) - .040;
export const SCREENS = [-1, 1].map(s => { const y0 = 1.225, y1 = 1.885, q = [[s * .026, y0], [s * wS(y0), y0], [s * wS(y1), y1], [s * .026, y1]]; return q.map(([x, y]) => [x, y, scrZ(y)]); });
export const RWIN = [[-.50, 1.27], [.50, 1.27], [.50, 1.77], [-.50, 1.77]].map(([x, y]) => [x, y, .12]);
export const WIPE = [[-.66, 1.185], [.16, 1.185]], IN = [0, 1.2, -.7];

export function flat(g, pts, inside) { const q = plane(pts, inside), id = pts.map(p => g.vert(p[0], p[1], p[2], q.n.x, q.n.y, q.n.z, p[0] + p[2], p[1] + p[2] * .3, 0)); for (let i = 1; i < id.length - 1; i++) g.tri(id[0], id[i], id[i + 1]); return g; }
const both = (gs, fn) => { fn(1); const m = new THREE.Matrix4().makeScale(-1, 1, 1); for (const g of gs) g.push(m); fn(-1); for (const g of gs) g.pop(); };
const ring = (g, y, r, h, n) => g.lathe([[r - .003, y - h], [r, y - h + .002], [r, y + h - .002], [r - .003, y + h]], n, { crease: 30, wear: .6 });

export function buildBody(G) {
  const { P, O, L, W } = G, lo = O.detail < .7, sym = fn => both([P, O, L, W], fn);
  cab(P, O, L, W, sym, lo); roof(P, O, L, W, sym, lo); hood(P, O, sym, lo); grille(O, lo); wings(P, O, L, W, sym, lo); bumper(P, O, L, W, sym, lo); stacks(P, O, sym, lo); rack(P, O, L, sym, lo); deck(P, O, L, sym, lo);
}

// ======================================================================================================================= cab
function cab(P, O, L, W, sym, lo) {
  const g = .005, soft = L_ => L_.map(p => [...p, { c: .06, r: .008, d: .026 }]), pr = M.paint;
  const low = SD([[.02, BELT], [DR + g, BELT], [DR + g, DB - g], [DF - g, DB - g], [DF - g, BELT]]).concat([b1, p1, s0]);
  const up = [b0, r0, r1, b1, ...SD([[DF - g, BELT], [dz(DT + g) - g, DT + g], [DR + g, DT + g], [DR + g, BELT]])];
  const half = [{ p: low }, { p: up, h: [SD(soft(BUNK))] }, { p: [b1, r1, r2, b2] }, { p: [b1, b2, p2, p1] }, { p: [r0, r1, t1, t0], m: M.roof }, { p: [r1, r2, t2, t1], m: M.roof }, { p: [r0, rR, tR, t0], m: M.roof }, { p: [b0, bR, rR, r0] }, { p: [b0, bR, sR, s0] }];
  shell([...half, ...half.map(mir), { p: [b2, r2, mx(r2), mx(b2)], h: SCREENS.map(s => s.map(p => [...p, { c: .07, r: .010, d: .026 }])) }, { p: [b2, mx(b2), mx(p2), p2] },
    { p: [r2, mx(r2), mx(t2), t2], m: M.roof }, { p: [t0, t1, t2, mx(t2), mx(t1), mx(t0), mx(tR), tR], m: M.roof }, { p: [rR, mx(rR), mx(tR), tR], m: M.roof }, { p: [bR, rR, mx(rR), mx(bR)], h: [RWIN.map(p => [...p, { c: .06, r: .008, d: .026 }])] }, { p: [bR, mx(bR), mx(sR), sR] }], { g: P, m: pr, b: .030, inside: IN });
  // dark structure behind the shut lines
  sym(() => { O.use(M.jamb); for (const [q, h] of [[[[-.34, FLOOR - .02], [-1.33, FLOOR - .02], [-1.33, BELT + .002], [-.34, BELT + .002]], null], [[[-.34, BELT], [-1.33, BELT], [-1.10, TOP - .01], [-.34, TOP - .01]], WIN]]) { const pl = plane(SD(q), IN); O.panel(pl.uv(SD(q)).map(p => [...p, { c: 0 }]), pl.S(-.030), { hint: pl.hint, r: .001, d: .002, wear: 0, maxLen: 9, step: 9, holes: h ? [pl.uv(SD(h)).map(p => [...p, { c: .05 }])] : [] }); } });
  sym(side => {
    const d1 = SD([[DR, BELT], [DR, DB], [DF, DB], [DF, BELT]]), d2 = SD([[DR, BELT], [DF, BELT], [dz(DT), DT], [DR, DT]]);
    shell([{ p: d1 }, { p: d2, h: [SD(soft(WIN))] }], { g: P, m: pr, b: .016, r: .007, d: .03, inside: IN });
    // pressed swage along the door and the cab flank, lower door guard plate
    for (const [z0, z1] of [[DF + .05, DR - .05], [DR + .06, -.02]]) P.use(pr).at([1.0395, .985, (z0 + z1) / 2], [0, Math.PI / 2, 0], h => { const w = (z1 - z0) / 2; h.prism([[-w, -.022], [w, -.022], [w, .022], [-w, .022]], .010, { r: .008, c: .018, back: false }); });
    O.use(X.chequer).at([1.0425, .515, (DF + DR) / 2], [0, Math.PI / 2, 0], h => { const w = (DR - DF) / 2 - .05; h.prism([[-w, -.075], [w, -.075], [w, .075], [-w, .075]], .003, { r: .001, c: .02, back: false }); if (!lo) for (const x of [-w + .02, 0, w - .02]) for (const y of [-.058, .058]) h.use(M.zinc).at([x, y, .001], null, q => q.lathe([[.006, 0], [.005, .002], [0, .003]], 7, { axis: 'z' })); });
    // window seals and glass
    for (const w of [WIN, BUNK]) { const S3 = SD(w), pl = plane(S3, IN), q = pl.uv(S3); W.use(M.glass).panel(q.map(p => [...p, { c: .055 }]), pl.S(-.014), { hint: pl.hint, r: .001, d: .002, wear: 0, maxLen: .5 }); O.use(M.rubber).rim(q.map(p => [...p, { c: .06 }]), pl.S(-.002), .010, { hint: pl.hint, inset: .006, depth: .002, hole: true, seg: 6 }); }
    if (!lo) { const S3 = SD([[-1.02, 1.225], [-1.02, 1.83]]); O.use(M.rubber).bar([S3[0][0] - .008, 1.232, -1.02], [S3[1][0] - .008, 1.824, -1.02], .012, .014, .002, [0, 0, 1]); } // quarter light post
    // paddle handle, hinges, long grab rail, marker lamp
    O.use(X.bright).at([1.0425, 1.085, -.525], [0, Math.PI / 2, 0], h => { h.prism([[-.075, -.030], [.075, -.030], [.075, .030], [-.075, .030]], .004, { r: .002, c: .014 }); h.use(M.voidBlack).at([0, -.004, .0012], null, q => q.prism([[-.058, -.019], [.058, -.019], [.058, .019], [-.058, .019]], .001, { r: 0, c: .008, wear: 0 })); h.use(X.bright).rbox(-.004, .006, .013, .100, .016, .008, .003); });
    for (const y of [.56, 1.06, 1.70]) { const x = sideX(y), z = dz(y); O.use(M.blackSteel).at([x + .012, y, z - .003], [0, 0, y > BELT ? .124 : 0], h => { h.cyl(.012, .10, 10, { wear: 1 }); h.rbox(-.004, 0, .032, .008, .070, .055, .003); h.rbox(-.006, 0, -.020, .008, .070, .030, .003); }); }
    O.use(X.bright); for (const [z, a, e] of [[-.345, .60, 1.72], [-1.335, .56, 1.10]]) { const xa = sideX(a), xe = sideX(e); O.tube([[xa - .004, a, z], [xa + .058, a + .035, z], [xe + .058, e - .035, z], [xe - .004, e, z]], .014, { seg: 9, f: .03 }); for (const [x, y] of [[xa, a], [xe, e]]) O.at([x + .002, y, z], [0, 0, -Math.PI / 2], h => h.lathe([[.028, 0], [.027, .004], [.016, .006]], 12, { wear: 1 })); }
    // gutter over the door
    P.use(M.roof); rail(P, [[-.004, -.014], [.022, -.014], [.026, -.006], [.026, .012], [.020, .012], [.020, -.004], [-.004, -.004]], [[sideX(1.938), 1.938, -1.09], [sideX(1.938), 1.938, .01]], [1, 0, 0], { wear: .8 });
    // west-coast mirrors on tube arms
    O.use(X.bright).tube([[1.035, 1.13, -1.335], [1.25, 1.19, -1.46], [1.36, 1.24, -1.49], [1.36, 1.86, -1.44], [1.22, 1.92, -1.30], [.945, 1.90, -1.10]], .0125, { seg: 9, f: .06 });
    O.at([1.36, 1.63, -1.445], [0, -.12, 0], h => { h.use(X.bright).panel([[-.110, -.205], [.110, -.205], [.110, .205], [-.110, .205]], (x, y, o) => o.set(x, y, -.044 + 1.1 * x * x + .30 * y * y), { hint: [0, 0, -1], r: .022, d: .050, c: .045, maxLen: .2 }); h.use(M.blackPoly).prism([[-.109, -.204], [.109, -.204], [.109, .204], [-.109, .204]], .004, { r: .002, c: .045 }); h.at([0, 0, .005], null, q => q.use(M.mirror).prism([[-.097, -.190], [.097, -.190], [.097, .190], [-.097, .190]], .004, { r: .001, c: .036 })); });
    O.at([1.36, 1.315, -1.475], null, h => { h.use(M.blackPoly).at([0, 0, -.02], null, q => q.lathe([[0, -.034], [.055, -.028], [.088, -.008], [.092, .012], [.086, .016]], lo ? 12 : 22, { axis: 'z', wear: 1 })); h.use(M.mirror).lathe([[.086, -.004], [.05, .004], [0, .007]], lo ? 12 : 22, { axis: 'z', crease: 60 }); });
  });
  // split windscreen: the wiped sectors use a glass that collects little mud
  { const pl = plane([b2, r2, mx(r2), mx(b2)], IN), R_ = .60, cl = (x, y) => WIPE.some(([px, py]) => { const r = Math.hypot(x - px, (y - py) * 1.05), a = Math.atan2(y - py, x - px); return r > .10 && r < R_ && a > .03 && a < 1.75; });
    for (const S3 of SCREENS) { const nx = lo ? 10 : 22, ny = lo ? 9 : 20, id = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const y = 1.225 + .66 * j / ny, x0 = S3[0][0], x1 = Math.sign(x0) * wS(y), x = x0 + (x1 - x0) * i / nx; W.use(cl(x, y) ? X.screenClean : X.screen); const p = pl.at([x, y, scrZ(y)], -.014); id.push(W.vert(p.x, p.y, p.z, pl.n.x, pl.n.y, pl.n.z, x, y, 0)); } for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j; W.quad(id[a], id[a + ny + 1], id[a + ny + 2], id[a + 1]); }
      O.use(M.rubber).rim(pl.uv(S3).map(p => [...p, { c: .07 }]), pl.S(-.002), .012, { hint: pl.hint, inset: .006, depth: .002, hole: true, seg: 6 }); }
    const at = (x, y, off) => pl.at([x, y, scrZ(y)], off).toArray(); // wipers, parked pointing right
    for (const [b, [px, py]] of [[BONE.WIPL, WIPE[0]], [BONE.WIPR, WIPE[1]]]) O.rigid(b, () => { O.use(M.blackSteel).at(at(px, py, .012), [-Math.PI / 2 + .32, 0, 0], h => h.cyl(.016, .030, 14, { wear: 1 })); O.tube([at(px, py, .026), at(px + .12, py + .020, .032), at(px + .30, py + .036, .022)], .0064, { seg: 6, f: .03 }); O.bar(at(px + .04, py + .034, .010), at(px + .57, py + .042, .010), .008, .015, .002); O.use(M.rubber).bar(at(px + .035, py + .032, -.002), at(px + .575, py + .040, -.002), .016, .004, 0); });
    const R3 = plane(RWIN, IN); W.use(M.glass).panel(R3.uv(RWIN).map(p => [...p, { c: .05 }]), R3.S(-.012), { hint: R3.hint, r: .001, d: .002, maxLen: .6 }); O.use(M.rubber).rim(R3.uv(RWIN).map(p => [...p, { c: .06 }]), R3.S(-.002), .010, { hint: R3.hint, inset: .006, hole: true }); }
  // cab floor from below, mounts
  O.use(M.liner); flat(O, [[-1.03, PB + .004, .02], [1.03, PB + .004, .02], [1.03, PB + .004, -1.36], [.89, PB + .004, -1.51], [-.89, PB + .004, -1.51], [-1.03, PB + .004, -1.36]], [0, 1, -.7]); O.use(M.blackSteel); for (const z of [-1.38, -.66, -.04]) O.rbox(0, .295, z, 1.66, .09, .07, .006); for (const s of [-1, 1]) for (const z of [-1.38, -.04]) { O.use(M.frame).rbox(s * .47, .12, z, .13, .24, .10, .008); O.use(M.bush).at([s * .47, .250, z], null, h => h.cyl(.052, .040, 14)); }
}

// ====================================================================================================================== roof
function roof(P, O, L, W, sym, lo) {
  const y = 2.10;
  // drop visor across both screens: one bent sheet with a lip, painted like the body
  { const z = r2[2]; P.use(M.paint); P.grid(12, 5, (u, v, o) => { const x = (u - .5) * 1.72, e = Math.abs(x) / .86; o.set(x, 1.955 - .115 * v - .012 * v * v, z - .004 - .235 * v + .085 * e * e * v); }, [0, 1, -.4], { two: true }); O.use(X.bright).tube(Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - .5) * 1.72, e = Math.abs(x) / .86; return [x, 1.828, z - .239 + .085 * e * e]; }), .008, { seg: 7, f: 0 }); O.use(M.blackSteel); for (const s of [-1, 0, 1]) O.bar([s * .62, 1.955, z - .02], [s * .62, 1.85, z - .16], .012, .030, .002, [0, 0, 1]); }
  // lamp bar with four round working lamps
  O.use(M.blackSteel).tube([[-.80, y - .05, -1.06], [-.80, y + .055, -1.09], [.80, y + .055, -1.09], [.80, y - .05, -1.06]], .018, { seg: 9, f: .05 });
  for (const [x, ly] of SPEC.roofLights) { O.at([x, ly, -1.10], null, g => { g.use(M.blackSteel).lathe([[0, .070], [.044, .068], [.078, .042], [.092, .004], [.096, -.004], [.096, -.018], [.086, -.020]], lo ? 12 : 24, { axis: 'z', crease: 30, wear: 1 }); g.use(M.chrome).lathe([[.086, -.016], [.066, .012], [.028, .032], [0, .034]], lo ? 10 : 20, { axis: 'z' }); g.use(M.blackSteel); for (const s of [-1, 1]) g.bar([s * .100, .0, .012], [s * .070, -.105, .010], .006, .026, .001, [0, 0, 1]); }); L.at([x, ly, -1.115], [-Math.PI / 2, 0, 0], g => g.use(M.lampRoof).lathe([[.084, .000], [.066, .009], [.034, .014], [0, .016]], lo ? 12 : 24, { crease: 80 })); }
  // five amber markers in the roof brow
  for (let i = -2; i <= 2; i++) { const x = i * .17; O.use(M.blackPoly).at([x, 2.042, -1.186], [-.7, 0, 0], g => g.rbox(0, 0, 0, .086, .030, .024, .008)); L.use(M.lampIndF).at([x, 2.047, -1.196], [-.7, 0, 0], g => g.rbox(0, 0, 0, .070, .022, .020, .008)); }
  // solar array: framed cells on stand-offs, with conductor grid
  O.at([0, y + .034, -.47], null, g => { const w = 1.30, d = .72, nx = lo ? 4 : 8, nz = lo ? 2 : 4; g.use(M.blackSteel); for (const s of [-1, 1]) for (const t of [-1, 1]) g.rbox(s * .58, -.024, t * .30, .05, .030, .05, .004); g.use(X.brushed).rbox(0, 0, 0, w, .022, d, .004); g.use(X.cell); const a = (w - .06) / nx, b = (d - .06) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.rbox(-w / 2 + .03 + a * (i + .5), .0115, -d / 2 + .03 + b * (j + .5), a - .010, .005, b - .010, .002); if (!lo) { g.use(X.cellLine); for (let i = 0; i < nx; i++) for (const k of [-.022, .022]) g.rbox(-w / 2 + .03 + a * (i + .5) + k, .0144, 0, .0022, .0006, d - .07, 0); } });
  O.use(M.hose).tube([[.60, y + .03, -.12], [.70, y + .01, -.02], [.72, 2.00, .10], [.72, 1.70, .13]], .007, { seg: 6, f: .05 });
  // twin air horns and whip aerial
  for (const [x, l] of [[-.76, .52], [.76, .44]]) O.at([x, y + .010, -.60 + (.52 - l)], null, g => { g.use(X.bright).lathe([[0, .012], [.026, .012], [.030, .004], [.028, -.012], [.013, -.034], [.012, -l + .16], [.022, -l + .07], [.042, -l + .02], [.052, -l]], lo ? 9 : 18, { axis: 'z', crease: 40, wear: 1 }); g.use(M.voidBlack).lathe([[.050, -l + .006], [0, -l + .08]], 12, { axis: 'z' }); g.use(M.blackSteel).rbox(0, -.032, -.16, .034, .036, .034, .003); });
  const A = [-.72, y - .02, .0]; O.use(M.blackSteel).at(A, null, g => g.lathe([[.030, -.03], [.030, .006], [.016, .014], [.012, .06], [0, .062]], 12)); O.blend(0, BONE.ANT, (x, yy) => Math.max(0, (yy - A[1] - .06) / 1.2) ** 1.8, 0, () => { const n = lo ? 6 : 12; O.use(M.blackPoly).tube(Array.from({ length: n + 1 }, (_, i) => [A[0], A[1] + .06 + 1.2 * i / n, A[2] + .03 * (i / n) ** 2]), .0036, { seg: 5, f: 0, rad: t => 1.2 - .6 * t }); });
}

// ====================================================================================================================== hood
const HZ0 = -3.175, HZ1 = -1.505, WT = .56, RH = .17, kx = z => .765 + (z - HZ0) / (HZ1 - HZ0) * .285, hy = z => 1.095 + .145 * smooth(HZ0 - .2, HZ1, z);
const hoodS = (u, z, o) => { const s = Math.sign(u) || 1, a = Math.abs(u), h = hy(z); let x, y; if (a < WT) { x = a; y = h - .030 * (a / WT) ** 2; } else if (a < WT + RH * Math.PI / 2) { const t = (a - WT) / RH; x = WT + RH * Math.sin(t); y = h - .030 - RH * (1 - Math.cos(t)); } else { const d = a - WT - RH * Math.PI / 2; x = WT + RH + .05 * d; y = h - .030 - RH - d; }
  y += .034 * smooth(.30, .235, a) * smooth(HZ0 + .02, HZ0 + .42, z); return o.set(s * x * kx(z), y, z); };
export const HU = WT + RH * Math.PI / 2 + .47;
function hood(P, O, sym, lo) {
  const vent = s => [[s * .935, -2.42], [s * 1.175, -2.42], [s * 1.175, -1.80], [s * .935, -1.80]].map(p => [...p, { c: .045, r: .007, d: .03 }]);
  // top skin: rows of vertices follow the power bulge and the rolled shoulders; sides are flat panels with the vents cut out
  const UA = WT + RH * Math.PI / 2, ST = lo ? [0, .16, .235, .300, .43, WT, WT + RH * .55, WT + RH * 1.1, UA] : [0, .12, .20, .235, .252, .268, .284, .302, .36, .46, WT, WT + RH * .26, WT + RH * .52, WT + RH * .78, WT + RH * 1.05, WT + RH * 1.31, UA], nS = ST.length - 1;
  { const nz = lo ? 7 : 16, id = [], a = v3(0, 0, 0), b = v3(0, 0, 0), c = v3(0, 0, 0), e = .003, U = [...ST.slice(1).reverse().map(u => -u), ...ST]; P.use(M.paint); for (const u of U) for (let j = 0; j <= nz; j++) { const f = j / nz, z = HZ0 + (HZ1 - HZ0) * f; hoodS(u, z, c); const n = hoodS(u + e, z, a).sub(hoodS(u - e, z, b)).clone(); hoodS(u, z + e, a); hoodS(u, z - e, b); n.cross(a.sub(b)).normalize(); if (n.dot(v3(c.x * .6, 1, -.1)) < 0) n.negate(); id.push(P.vert(c.x, c.y, c.z, n.x, n.y, n.z, u, z, j === 0 || j === nz ? .6 : 0)); }
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < nz; j++) { const k = i * (nz + 1) + j; P.quad(id[k], id[k + nz + 1], id[k + nz + 2], id[k + 1]); } }
  for (const s of [-1, 1]) P.use(M.paint).panel([[s * UA, HZ0], [s * HU, HZ0], [s * HU, HZ1], [s * UA, HZ1]], hoodS, { hint: [s, .1, 0], r: .008, d: .035, c: .012, tol: .003, maxLen: .5, step: .16, holes: [vent(s)] });
  const p = v3(0, 0, 0), q = v3(0, 0, 0);
  O.use(X.bright); for (const s of [-1, 1]) O.tube(Array.from({ length: lo ? 5 : 11 }, (_, i, n = lo ? 4 : 10) => { hoodS(s * (UA + .003), HZ0 + .012 + (HZ1 - HZ0 - .024) * i / n, p); return [p.x + s * .001, p.y, p.z]; }), .0065, { seg: 6, f: 0 }); // trim strip over the seam
  for (const s of [-1, 1]) { // louvre pack, liner, lock-downs, badge strip
    O.use(M.voidBlack); { const c = [[.92, -2.44], [1.19, -2.44], [1.19, -1.78], [.92, -1.78]].map(([u, z]) => { hoodS(s * u, z, p); return [p.x - s * .055, p.y, p.z]; }); flat(O, c, [0, .7, -2.1]); }
    O.use(X.brushed); const n = lo ? 5 : 9; for (let i = 0; i < n; i++) { const z = -2.38 + i * (.54 / (n - 1)); hoodS(s * .94, z, p); hoodS(s * 1.17, z, q); O.hexa([[p.x - s * .030, p.y, z - .030], [p.x - s * .002, p.y, z + .012], [q.x - s * .030, q.y, z - .030], [q.x - s * .002, q.y, z + .012], [p.x - s * .030, p.y, z - .024], [p.x - s * .002, p.y, z + .018], [q.x - s * .030, q.y, z - .024], [q.x - s * .002, q.y, z + .018]], .001); }
    for (const z of [-2.86, -1.62]) { hoodS(s * 1.20, z, p); O.use(M.rubber).at([p.x + s * .006, p.y - .02, z], [0, 0, s * .05], g => { g.rbox(s * .008, 0, 0, .018, .12, .042, .006); g.use(X.bright).rbox(s * .010, .066, 0, .026, .024, .050, .005); g.rbox(s * .010, -.072, 0, .026, .024, .050, .005); }); }
  }
  // rib along the crown, cowl seal and scuttle louvres in front of the screen
  O.use(X.bright); { const pts = []; for (let i = 0; i <= 10; i++) { const z = HZ0 + .03 + (HZ1 - HZ0 - .06) * i / 10; hoodS(0, z, p); pts.push([0, p.y + .002, z]); } O.tube(pts, .010, { seg: 6, f: 0 }); }
  O.use(M.rubber); { const pts = []; for (let i = -10; i <= 10; i++) { hoodS(i / 10 * (HU - .02), HZ1 + .010, p); pts.push([p.x * .985, p.y - .008, p.z]); } O.tube(pts, .016, { seg: 6, f: 0 }); }
  O.use(M.blackPoly); for (const s of [-1, 1]) { O.at([s * .44, 1.170, -1.531], [.10, 0, 0], g => g.prism([[-.24, -.024], [.24, -.024], [.24, .024], [-.24, .024]], .012, { r: .003, c: .012 })); }
}
function grille(O, lo) {
  const z = x => -3.262 + .115 * (x / .6) ** 2, S = (off = 0) => (x, y, o) => o.set(x, y, z(x) + .045 * smooth(.3, 1.12, y) + off), Y1 = 1.075, out = [[-.44, .10], [.44, .10], [.560, .235], [.560, .885], [.505, 1.015], [.405, Y1], [-.405, Y1], [-.505, 1.015], [-.560, .885], [-.560, .235]], inn = inset(out, .062);
  O.use(X.bright).panel(out.map(p => [...p, { c: .035 }]), S(), { hint: [0, 0, -1], r: .018, d: .092, c: .035, tol: .003, maxLen: .3, holes: [inn.map(p => [...p, { c: .03, r: .010, d: .070 }])] });
  // vertical blades, V-shaped in plan, tied by two bars; charge cooler core behind
  const n = lo ? 9 : 15, w = .94; for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * w, k = Math.max(0, Math.abs(x) - .38) / .125, y0 = .175 + .13 * k, y1 = Y1 - .075 - .175 * k * .95, z0 = z(x); O.use(X.brushed).hexa([[x - .004, y0, z0 + .012], [x + .004, y0, z0 + .012], [x - .004, y1, z0 + .050], [x + .004, y1, z0 + .050], [x - .013, y0, z0 + .085], [x + .013, y0, z0 + .085], [x - .013, y1, z0 + .110], [x + .013, y1, z0 + .110]], .002); }
  O.use(M.blackSteel); for (const y of [.40, .72]) O.tube(Array.from({ length: 7 }, (_, i) => { const x = (i / 6 - .5) * 1.0; return [x, y, z(x) + .075 + .045 * smooth(.3, 1.12, y)]; }), .009, { seg: 6, f: 0 });
  O.use(M.voidBlack); flat(O, [[-.54, .12, -3.03], [.54, .12, -3.03], [.42, 1.02, -3.03], [-.42, 1.02, -3.03]], [0, .6, -2]); O.use(M.alloyDark); if (!lo) for (let i = 0; i < 18; i++) O.rbox(0, .16 + i * .050, -3.045, 1.02, .006, .02, 0);
  // plain hexagon badge: a wheel with six dots
  O.at([0, .985, -3.232], [0, Math.PI, 0], g => { g.use(M.blackSteel).lathe([[.052, 0], [.050, .008], [0, .009]], 6, { axis: 'z', crease: 20, wear: 1 }); g.use(X.orange); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .52; g.at([Math.cos(a) * .028, Math.sin(a) * .028, .009], null, q => q.lathe([[.0075, 0], [0, .002]], 8, { axis: 'z' })); } });
}

// ===================================================================================================== front wings, lamp pods, air cleaners
export const FLAPS = [[-1.515, .02, .44, 0], [3.40, .50, .74, 0]];
function wings(P, O, L, W, sym, lo) {
  const prof = [[-.30, -.010], [.300, -.010], [.312, -.074], [.318, -.080], [.326, -.074], [.326, -.012], [.318, .004], [.300, .012], [-.30, .012]], path = [[.92, .12, -3.105], [.92, .46, -3.085], [.92, .625, -2.90], [.92, .660, -2.30], [.92, .610, -1.78], [.92, .36, -1.545], [.92, .03, -1.490]];
  sym(s => {
    P.use(M.paint); rail(P, prof, path, [1, 0, 0], { f: .16, wear: .8 }); O.use(X.bright).tube(path.map(([x, y, z]) => [1.241, y + .010, z]), .0085, { seg: 6, f: .16 });
    O.use(M.blackSteel); O.bar([.62, .60, -2.62], [.43, .02, -2.72], .045, .035, .003); O.bar([.62, .59, -1.92], [.43, .02, -1.84], .045, .035, .003); O.bar([.66, .30, -1.54], [.43, .0, -1.58], .040, .030, .003);
    // lamp pod: twin stacked projectors in a bright capsule, light-pipe outline
    const cy = .42, cz = -3.235, cap = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]];
    O.use(X.bright).at([.985, cy, cz], [0, Math.PI, 0], g => { g.prism(cap(.135, .215).map(p => [...p, { c: .125 }]), .150, { r: .014, c: .125, step: .06, holes: [cap(.112, .192).map(p => [...p, { c: .104, r: .005, d: .060 }])], back: false }); g.use(M.blackPoly).at([0, 0, -.055], null, q => q.prism(cap(.114, .194).map(p => [...p, { c: .104 }]), .002, { r: 0, c: .104, back: false })); });
    O.use(M.blackSteel).bar([.93, .30, -3.09], [.70, .10, -3.02], .05, .05, .004);
    for (const y of [cy + .090, cy - .090]) { O.at([.985, y, cz + .050], [0, Math.PI, 0], g => { g.use(M.chrome).lathe([[.086, .036], [.078, .012], [.052, .002]], lo ? 12 : 26, { axis: 'z' }); g.use(M.blackPoly).lathe([[.058, .010], [.056, .026], [.047, .026], [.046, .004]], lo ? 12 : 26, { axis: 'z', crease: 40 }); }); L.at([.985, y, cz + .026], [-Math.PI / 2, 0, 0], g => g.use(LH).lathe([[.047, 0], [.040, .014], [.024, .024], [0, .028]], lo ? 12 : 26, { crease: 80 })); }
    { const pts = [], n = lo ? 6 : 12; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; pts.push([.985 + .100 * Math.cos(a), cy + .090 + .090 * Math.sin(a), cz + .014]); } for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; pts.push([.985 + .100 * Math.cos(a), cy - .090 + .090 * Math.sin(a), cz + .014]); } L.use(M.lampDRL).tube(pts, .0050, { seg: 5, f: 0, closed: true }); }
    W.use(X.lens).at([.985, cy, cz + .006], [0, Math.PI, 0], g => g.prism(cap(.112, .192).map(p => [...p, { c: .104 }]), .002, { r: .001, c: .104, back: false }));
    O.use(M.blackPoly).at([1.10, .700, -2.72], [0, 0, 0], g => g.rbox(0, 0, 0, .062, .050, .125, .014)); L.use(M.lampIndF).at([1.10, .704, -2.735], null, g => g.rbox(0, 0, 0, .068, .036, .112, .014)); // turn lamp on the wing
    // canister air cleaner standing on the wing, elbow into the cowl
    O.at([.955, 0, -1.725], null, g => { const n = lo ? 14 : 30; g.use(X.bright).lathe([[0, .660], [.100, .662], [.118, .690], [.120, .700], [.120, 1.080], [.116, 1.095], [.080, 1.145], [.064, 1.165]], n, { crease: 32, wear: .4 }); g.use(M.blackSteel); ring(g, .76, .1235, .014, n); ring(g, 1.02, .1235, .014, n); if (!lo) { g.use(M.voidBlack); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; g.at([.1203 * Math.cos(a), .885, .1203 * Math.sin(a)], [0, -a, 0], q => q.rbox(0, 0, 0, .002, .130, .017, 0)); } } g.use(X.bright).lathe([[.064, 1.150], [.064, 1.36], [.070, 1.365], [.070, 1.385]], lo ? 10 : 20, { crease: 40 }); g.use(M.blackPoly).lathe([[.070, 1.380], [.120, 1.392], [.128, 1.405], [.126, 1.440], [.080, 1.475], [0, 1.485]], lo ? 12 : 26, { crease: 40, wear: 1 }); });
    O.use(M.hose).tube([[.955, .93, -1.70], [.90, .95, -1.62], [.80, .98, -1.60], [.70, .98, -1.60]], .052, { seg: lo ? 8 : 14, f: .08 });
  });
  let k = 0; for (const [zc, y, h, f] of FLAPS) for (const s of [-1, 1]) { O.use(M.blackSteel).rbox(s * .99, y + .014, zc, .46, .030, .016, .003); if (zc > 0) O.bar([s * .99, y + .02, zc], [s * .99, .62, zc - .02], .04, .02, .002, [0, 0, 1]); O.rigid(BONE.FLAP0 + k++, () => { O.use(M.rubber).panel([[s * .99 - .225, y], [s * .99 + .225, y], [s * .99 + .215, y - h], [s * .99 - .215, y - h]], (x, yy, o) => o.set(x, yy, zc + .012 + .08 * (y - yy) ** 2), { hint: [0, 0, 1], r: .003, d: .010, c: .02, back: true, maxLen: .16 }); if (zc > 0) O.use(X.bright).rbox(s * .99, y - h + .10, zc + .068, .34, .10, .004, .001); }); }
}

// =============================================================================================================== bumper, winch, belly plate
function bumper(P, O, L, W, sym, lo) {
  const zF = -3.50, y0 = -.155, y1 = .125, H = (x, y, z) => [x, y, z], I = [0, 0, -3.3];
  const a0 = H(.82, y0, zF), a1 = H(.82, y1, zF), c0 = H(1.20, y0 + .06, -3.27), c1 = H(1.20, y1, -3.27), d0 = H(1.20, y0 + .06, -3.13), d1 = H(1.20, y1, -3.13), T1 = H(.80, y1 + .035, -3.45), T2 = H(1.165, y1 + .035, -3.255), T3 = H(1.165, y1 + .035, -3.13), B1 = H(.80, y0 - .05, -3.40), u0 = H(.80, y0 - .05, -3.13);
  const half = [{ p: [a0, a1, c1, c0] }, { p: [c0, c1, d1, d0] }, { p: [a1, c1, T2, T1] }, { p: [c1, d1, T3, T2] }, { p: [a0, c0, B1] }, { p: [c0, d0, u0, B1] }], slot = [[-.24, -.045], [.24, -.045], [.24, .045], [-.24, .045]].map(([x, y]) => [x, y + .035, zF, { c: .03, r: .008, d: .05 }]);
  shell([...half, ...half.map(mir), { p: [a0, a1, mx(a1), mx(a0)], h: [slot] }, { p: [a1, T1, mx(T1), mx(a1)] }, { p: [T1, T2, T3, mx(T3), mx(T2), mx(T1)] }, { p: [a0, B1, mx(B1), mx(a0)] }, { p: [B1, u0, mx(u0), mx(B1)] }], { g: O, m: X.brushed, inside: I, b: .012, d: .014 });
  O.use(X.chequer).rbox(0, y1 + .040, -3.31, 1.50, .008, .24, .002); if (!lo) for (let i = 0; i < 15; i++) O.rbox(-.70 + i * .10, y1 + .046, -3.31, .010, .006, .20, .001);
  // winch behind the slot: drum, fairlead rollers, hook on the lip
  O.use(M.voidBlack); flat(O, [[-.26, -.03, -3.42], [.26, -.03, -3.42], [.26, .10, -3.42], [-.26, .10, -3.42]], [0, .03, -3]); O.use(M.rope).at([0, .035, -3.455], null, g => g.lathe([[.030, -.20], [.034, 0], [.030, .20]], 14, { axis: 'x' }));
  O.use(X.galv); for (const y of [.004, .072]) O.at([0, y, zF - .012], null, g => g.cyl(.015, .38, 12, { axis: 'x', wear: 1 })); for (const s of [-1, 1]) O.at([s * .175, .038, zF - .030], null, g => g.cyl(.013, .085, 12)); O.use(M.blackSteel); for (const s of [-1, 1]) O.rbox(s * .215, .038, zF - .012, .014, .115, .05, .003);
  O.rigid(BONE.HOOK, () => { O.use(M.rope).tube([[.15, .038, zF + .03], [.15, .034, zF - .035], [.155, .012, zF - .062]], .008, { seg: 6, f: .02 }); hook(O, [.155, -.024, zF - .066], [0, 0, .2], 1.3); });
  sym(s => { // tow pins, forged hooks, fog lamps, lower air dam ends, frame horns
    O.use(M.hook).at([.52, -.02, zF - .008], null, g => { g.hexa([[-.020, -.085, -.030], [.020, -.085, -.030], [-.020, .055, -.032], [.020, .055, -.032], [-.020, -.075, .004], [.020, -.075, .004], [-.020, .055, .004], [.020, .055, .004]], .007); g.tube([[0, -.060, -.012], [0, -.115, -.034], [0, -.115, -.094], [0, -.050, -.110], [0, -.022, -.096]], .019, { seg: 9, f: .04, rad: t => 1.1 - .35 * t }); });
    if (!lo) for (const x of [.40, .64]) for (const y of [-.09, .07]) O.use(M.zinc).bolt([x, y, zF - .001], [0, 0, -1], .010);
    O.at([.735, .0, zF - .004], [0, Math.PI, 0], g => { g.use(M.blackPoly).prism([[-.062, -.062], [.062, -.062], [.062, .062], [-.062, .062]], .012, { r: .003, c: .020 }); g.use(M.chrome).lathe([[.050, .003], [.030, .001], [0, .001]], 16, { axis: 'z' }); }); L.at([.735, .0, zF - .010], [-Math.PI / 2, 0, 0], g => g.use(M.lampFog).lathe([[.047, 0], [.030, .008], [0, .011]], lo ? 10 : 20, { crease: 80 }));
    O.use(M.frame).rbox(.415, -.09, -3.26, .06, .22, .30, .006); O.use(X.chequer).rbox(1.09, y1 + .040, -3.19, .17, .008, .10, .002);
  });
  // belly plate sloping back under the radiator
  O.use(M.skid).hexa([[-.58, -.235, -3.36], [.58, -.235, -3.36], [-.60, -.200, -3.38], [.60, -.200, -3.38], [-.42, -.315, -2.86], [.42, -.315, -2.86], [-.42, -.300, -2.86], [.42, -.300, -2.86]], .003); if (!lo) for (let i = -2; i <= 2; i++) O.use(M.voidBlack).at([i * .17, -.262, -3.14], [Math.PI / 2 - .16, 0, 0], g => g.prism([[-.035, -.10], [.035, -.10], [.035, .10], [-.035, .10]], .002, { r: 0, c: .03, back: true }));
  O.use(X.white).at([-.10, -.100, zF - .004], [0, Math.PI, 0], g => { g.prism([[-.17, -.038], [.17, -.038], [.17, .038], [-.17, .038]], .003, { r: .001, c: .008 }); if (!lo) g.at([0, 0, .001], null, q => letters(q.use(X.black), '66 5248', .046, .007, .001)); });
}

// ============================================================================================================ stacks, side tanks, steps
function stacks(P, O, sym, lo) {
  const n = lo ? 12 : 28;
  sym(s => {
    O.at([.93, 0, .30], null, g => {
      g.use(M.exhaust).lathe([[.052, -.08], [.052, .24], [.098, .30], [.104, .32], [.104, .72], [.098, .74], [.066, .80]], lo ? 10 : 20, { crease: 30, wear: .3 });
      g.use(X.heat).lathe([[.066, .78], [.066, 2.40]], n); // polished pipe
      g.lathe([[.112, .82], [.112, 1.86]], n, { arc: Math.PI * 1.30 }); g.lathe([[.109, 1.86], [.109, .82]], n, { arc: Math.PI * 1.30 }); g.use(X.blued).lathe([[.0665, 1.88], [.0665, 1.98]], n);
      if (!lo) { g.use(M.voidBlack); for (let i = 0; i < 10; i++) for (let j = 0; j < 13; j++) { const a = .22 + i * .40, y = .90 + j * .072 + (i & 1) * .036; g.at([.1124 * Math.cos(a), y, .1124 * Math.sin(a)], [0, -a, 0], q => q.at([0, 0, 0], [0, 0, -Math.PI / 2], w => w.lathe([[.0135, 0], [0, .0002]], 7))); } }
      g.use(X.bright); for (const y of [.86, 1.34, 1.82]) g.lathe([[.112, y - .013], [.1155, y - .011], [.1155, y + .011], [.112, y + .013]], n, { arc: Math.PI * 1.30 });
    });
    O.use(X.heat).tube([[.93, 2.38, .30], [.93, 2.50, .30], [.945, 2.585, .345], [.965, 2.625, .430]], .068, { seg: lo ? 10 : 20, f: .12, bend: 6, caps: false }); O.use(M.voidBlack).tube([[.93, 2.40, .30], [.93, 2.50, .30], [.945, 2.585, .345], [.963, 2.620, .422]], .063, { seg: lo ? 9 : 16, f: .12, bend: 6 }); 
    O.use(M.blackSteel); for (const y of [.98, 1.70]) { O.bar([.93, y, .20], [.86, y, .115], .05, .012, .002); }
    O.use(M.exhaust).tube([[.93, -.06, .30], [.93, -.12, .20], [.74, -.15, .10], [.52, -.13, -.20], [.33, -.02, -1.10]], .050, { seg: lo ? 8 : 14, f: .12 });
  });
  // left: polished fuel tank. right: battery and tool chest. Both carry the boarding steps
  sym(s => {
    const z0 = -1.10, z1 = -.02, zc = (z0 + z1) / 2, L_ = z1 - z0;
    if (s < 0) { O.at([.815, -.045, zc], null, g => { g.use(X.tankAlu).lathe([[0, -L_ / 2 - .035], [.10, -L_ / 2 - .031], [.19, -L_ / 2 - .014], [.232, -L_ / 2], [.240, -L_ / 2 + .015], [.240, L_ / 2 - .015], [.232, L_ / 2], [.19, L_ / 2 + .014], [.10, L_ / 2 + .031], [0, L_ / 2 + .035]], lo ? 16 : 40, { axis: 'z', crease: 28, wear: .5 }); g.use(M.blackSteel); for (const z of [-.36, .36]) { g.lathe([[.2415, z - .026], [.2445, z - .024], [.2445, z + .024], [.2415, z + .026]], lo ? 16 : 36, { axis: 'z' }); } g.use(X.bright).at([.075, .228, .22], [0, 0, -.32], q => q.lathe([[.050, -.01], [.050, .020], [.042, .028], [0, .029]], lo ? 10 : 20, { crease: 30, wear: 1 })); }); }
    else { O.use(X.brushed).rbox(.815, -.050, zc, .46, .46, L_, .020); for (const z of [zc - .265, zc + .265]) O.at([1.047, -.050, z], [0, Math.PI / 2, 0], g => { g.use(X.chequer).prism([[-.235, -.200], [.235, -.200], [.235, .200], [-.235, .200]], .006, { r: .004, c: .018 }); g.use(M.blackSteel).rbox(0, .115, .006, .100, .040, .010, .004); g.use(M.zinc).rbox(0, .115, .013, .060, .014, .006, .002); for (const x of [-.16, .16]) g.at([x, -.202, .004], null, q => q.cyl(.010, .07, 8, { axis: 'x', wear: 1 })); }); }
    O.use(M.frame); for (const z of [zc - .36, zc + .36]) O.hexa([[.43, -.23, z - .03], [.62, -.285, z - .03], [.43, .02, z - .03], [.62, -.24, z - .03], [.43, -.23, z + .03], [.62, -.285, z + .03], [.43, .02, z + .03], [.62, -.24, z + .03]], .004);
    // steps: two treads on hangers, upper one flush with the tank top
    for (const [y, x] of [[.215, 1.02], [-.115, 1.105]]) { O.use(X.chequer).rbox(x, y, -.86, .20, .016, .46, .003); O.rbox(x + .096, y - .014, -.86, .010, .044, .46, .002); if (!lo) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) O.use(M.voidBlack).at([x - .055 + j * .052, y + .0086, -1.05 + i * .048], null, g => g.lathe([[.0125, 0], [0, .0003]], 8)); }
    O.use(M.blackSteel); for (const z of [-1.075, -.645]) { O.bar([1.095, .20, z], [1.185, -.13, z], .012, .045, .003, [0, 0, 1]); O.bar([.96, .215, z], [.96, .345, z], .012, .05, .003, [0, 0, 1]); }
  });
}

// ============================================================================================== equipment rack behind the cab with the sensor mast
function rack(P, O, L, sym, lo) {
  const z = .565, yT = 1.98; O.use(M.blackSteel);
  O.tube([[-1.06, DECK - .06, z], [-1.06, 1.80, z], [-.90, yT, z], [.90, yT, z], [1.06, 1.80, z], [1.06, DECK - .06, z]], .032, { seg: lo ? 8 : 14, f: .08 }); O.tube([[-1.06, 1.30, z], [1.06, 1.30, z]], .022, { seg: 9 }); for (const x of [-.53, 0, .53]) O.tube([[x, DECK, z], [x, yT, z]], .022, { seg: 9 }); sym(() => { O.bar([1.03, 1.72, z], [1.03, DECK, 1.02], .045, .030, .004, [1, 0, 0]); });
  O.use(X.chequer).at([0, DECK, z + .026], null, g => g.prism([[-1.03, .0], [1.03, .0], [1.03, .58], [-1.03, .58]], .006, { r: .002, c: .01, step: .5 })); if (!lo) { O.use(M.blackSteel); for (let i = 0; i < 9; i++) O.rbox(0, 1.36 + i * .070, z, 1.98, .005, .005, 0); for (let i = 0; i < 27; i++) O.rbox(-.975 + i * .075, 1.64, z + .004, .005, .62, .005, 0); }
  O.use(X.orange).at([0, DECK + .30, z + .034], null, g => { for (let i = 0; i < 6; i++) g.rbox(-.90 + i * .36, 0, 0, .10, .12, .003, 0); }); // hazard blocks on the bulkhead
  // stowed chains on the front side
  O.use(M.zinc); for (const x of [-.80, -.66, .66, .80]) O.tube([[x, 1.70, z - .04], [x, 1.62, z - .055], [x, .98, z - .05], [x + .05, .92, z - .05], [x + .05, 1.30, z - .05]], .011, { seg: 6, f: .03 });
  // foil-wrapped electronics box and coolant bottle between cab and rack
  O.use(X.foil).rbox(-.30, .90, .335, .46, .38, .22, .016); O.use(M.blackSteel); for (const x of [-.46, -.14]) O.rbox(x, .90, .335, .022, .392, .232, .002); O.use(M.hose); for (const x of [-.42, -.34, -.26]) O.tube([[x, .72, .30], [x + .02, .52, .24], [x + .10, .20, .20], [-.12, .06, .20]], .010, { seg: 6, f: .08 });
  O.use(X.galv); for (const x of [.10, .36]) O.at([x, .84, .34], null, g => g.lathe([[0, -.22], [.05, -.214], [.094, -.185], [.098, -.17], [.098, .17], [.094, .185], [.05, .214], [0, .22]], lo ? 10 : 22, { crease: 40 })); O.use(M.blackSteel); for (const x of [.10, .36]) for (const y of [.74, .94]) O.at([x, y, .34], null, g => ring(g, 0, .1005, .014, lo ? 10 : 20)); O.rbox(.05, .655, .34, 1.10, .035, .26, .004); O.rbox(.05, .30, .34, .10, .70, .10, .004);
  // sensor mast: ribbed post, pan-tilt head with a stereo pair, spinning ranger dome, small dish
  O.at([.53, yT, z], null, g => { g.use(X.brushed).lathe([[.050, -.02], [.050, .02], [.030, .030], [.030, .36], [.044, .37], [.044, .42], [0, .421]], lo ? 10 : 20, { crease: 30, wear: 1 }); if (!lo) for (let i = 0; i < 5; i++) g.lathe([[.030, .08 + i * .055], [.036, .083 + i * .055], [.036, .090 + i * .055], [.030, .093 + i * .055]], 16);
    g.at([0, .485, -.01], [-.06, 0, 0], h => { h.use(X.sensor).rbox(0, 0, 0, .36, .125, .150, .018); h.use(M.blackSteel).rbox(0, 0, -.077, .330, .098, .010, .008); for (const s of [-1, 1]) h.at([s * .105, 0, -.082], [0, Math.PI, 0], q => { q.use(X.brushed).lathe([[.040, -.004], [.042, .012], [.034, .014], [.032, .004]], lo ? 10 : 22, { axis: 'z', crease: 40 }); q.use(X.lensDark).lathe([[.033, .004], [.018, .010], [0, .012]], lo ? 10 : 20, { axis: 'z' }); }); h.use(X.lensDark).rbox(0, .012, -.083, .050, .030, .004, .002); h.use(X.orange).rbox(0, .0645, .02, .30, .004, .05, .001); }); g.use(M.hose).tube([[.04, .10, .03], [.06, .26, .035], [.05, .42, .05]], .007, { seg: 6, f: .05 }); });
  O.at([-.53, yT, z], null, g => { g.use(M.blackSteel).lathe([[.046, -.02], [.046, .020], [.032, .030], [.032, .10], [.078, .108]], lo ? 10 : 20, { crease: 30 }); g.use(X.sensor).lathe([[.078, .108], [.082, .114], [.082, .134], [.076, .138]], lo ? 10 : 22, { crease: 30 }); g.use(X.lensDark).lathe([[.074, .138], [.074, .188]], lo ? 10 : 22); g.use(X.sensor).lathe([[.080, .186], [.082, .192], [.078, .216], [.050, .230], [0, .234]], lo ? 10 : 22, { crease: 40 }); });
  O.at([0, yT + .02, z + .02], [0, .5, 0], g => { g.use(M.blackSteel).lathe([[.036, -.02], [.036, .02], [.018, .03], [.018, .14], [0, .141]], 12); g.at([0, .22, -.02], [-1.0, 0, 0], h => { h.use(X.sensor).lathe([[0, .0], [.07, .010], [.130, .036], [.172, .074]], lo ? 12 : 28, { axis: 'y', crease: 60 }); h.lathe([[.172, .070], [.130, .030], [.07, .004], [0, -.006]], lo ? 12 : 28, { axis: 'y', crease: 60 }); h.use(M.blackSteel); for (let i = 0; i < 3; i++) { const a = i * 2.094; h.tube([[.150 * Math.cos(a), .058, .150 * Math.sin(a)], [.018 * Math.cos(a), .170, .018 * Math.sin(a)]], .0042, { seg: 5, f: 0 }); } h.at([0, .172, 0], null, q => q.cyl(.022, .040, 12)); }); });
  // beacons on the rack shoulders
  sym(() => { O.use(M.blackSteel).at([.90, yT + .012, z], null, g => g.lathe([[.052, .0], [.052, .028], [.044, .034], [0, .035]], lo ? 10 : 20, { crease: 30, wear: 1 })); L.at([.90, yT + .046, z], null, g => g.use(M.lampInd).lathe([[.046, 0], [.047, .058], [.042, .076], [.028, .086], [0, .090]], lo ? 10 : 20, { crease: 60 })); });
}

// ======================================================================================================================= deck
function deck(P, O, L, sym, lo) {
  const z0 = .50, z1 = 3.44, zc = (z0 + z1) / 2, W2 = 1.13;
  // open truss standing on the frame rails carries the cross-bearers
  sym(() => { O.use(M.frame).rbox(.40, .505, zc, .07, .055, z1 - z0 - .06, .005); O.rbox(.40, .030, zc, .075, .045, z1 - z0 - .06, .005); const P_ = [.56, 1.06, 1.56, 2.24, 2.76, 3.36]; P_.forEach((z, i) => { O.rbox(.40, .27, z, .055, .46, .055, .004); if (i === 2 || i > 4) return; const a = P_[i + 1], up = i % 2; O.bar([.40, up ? .06 : .48, z + .03], [.40, up ? .48 : .06, a - .03], .040, .030, .003); for (const [q, y] of [[z, .05], [a, .48]]) O.rbox(.4005, y, q, .010, .13, .16, .002); }); });
  O.use(M.frame); for (let i = 0; i < 6; i++) O.rbox(0, .565, z0 + .20 + i * .51, i === 0 || i === 5 ? 2.18 : 1.5, .07, .06, .004);
  { const n = 10, w = (2 * W2 - .16) / n; for (let i = 0; i < n; i++) O.use(i % 3 === 1 ? X.plankD : X.plank).rbox(-W2 + .08 + w * (i + .5), DECK - .027, zc, w - .008, .054, z1 - z0 - .06, .004); O.use(X.galv); for (const f of [1, 4, 7]) O.rbox(-W2 + .08 + w * (f + 1), DECK + .001, zc, .034, .006, z1 - z0 - .06, .002); }
  sym(s => {
    // rub rail with stake pockets and a pipe spool rail, painted side skirt broken over the wheels
    P.use(M.paint).at([W2 + .001, DECK - .010, zc], [0, Math.PI / 2, 0], g => { const w = (z1 - z0) / 2; g.prism([[-w, -.070], [w, -.070], [w, .062], [-w, .062]], .080, { r: .010, c: .012, step: .4, back: true }); });
    for (let i = 0; i < 7; i++) { const z = z0 + .18 + i * .43; O.use(M.blackSteel).rbox(W2 + .016, DECK - .012, z, .034, .105, .085, .005); if (!lo) O.use(M.voidBlack).rbox(W2 + .016, DECK + .0412, z, .020, .002, .060, 0); } O.use(X.bright).tube([[W2 + .052, DECK - .012, z0 + .06], [W2 + .052, DECK - .012, z1 - .06]], .011, { seg: 7 }); if (!lo) for (let i = 0; i < 6; i++) O.at([W2 + .036, DECK - .012, z0 + .395 + i * .43], null, g => g.cyl(.013, .035, 9, { axis: 'x' }));
    // short boards along the rear half, load rack posts, tie-downs
    for (let i = 0; i < 3; i++) { const z = z0 + .55 + i * .72; O.use(M.blackSteel).bar([1.08, DECK, z], [1.08, 1.04, z], .040, .040, .004); } O.tube([[1.08, 1.04, z0 + .53], [1.08, 1.04, z0 + 2.01]], .020, { seg: 9 }); O.tube([[1.08, .87, z0 + .55], [1.08, .87, z0 + 1.99]], .013, { seg: 8 });
    if (!lo) for (const z of [.95, 1.62, 2.30, 2.98]) O.use(X.galv).at([.94, DECK + .004, z], null, g => { g.lathe([[.036, -.002], [.036, .003], [.018, .004]], 12); g.tube([[-.022, .002, 0], [-.022, .030, 0], [.022, .030, 0], [.022, .002, 0]], .006, { seg: 6, f: .016 }); });
    // side markers
    for (const z of [z0 + .10, z1 - .12]) L.use(M.lampInd).rbox(W2 + .010, DECK - .012, z, .020, .040, .085, .006);
  });
  // stowage that leaves when a mission load comes aboard: two long chests, tarpaulin roll, pry bars
  O.rigid(BONE.TOOLBOX, () => { for (const s of [-1, 1]) O.at([s * .62, DECK, 1.42], null, g => { g.use(s < 0 ? X.brushed : M.caseGrey).rbox(0, .20, 0, .62, .40, 1.20, .014); g.rbox(0, .412, 0, .65, .034, 1.23, .010); g.use(M.blackSteel); for (const z of [-.36, .36]) { g.rbox(s * .320, .345, z, .016, .10, .07, .004); g.rbox(s * -.320, .345, z, .016, .10, .07, .004); } for (const k of [-1, 1]) g.tube([[-.12, .26, k * .605], [-.10, .24, k * .640], [.10, .24, k * .640], [.12, .26, k * .605]], .010, { seg: 7, f: .02 }); });
    O.use(M.canvas).at([0, DECK + .135, 2.42], null, g => { g.tube([[-.82, 0, 0], [-.78, 0, 0], [.78, 0, 0], [.82, 0, 0]], .135, { seg: lo ? 9 : 20, f: 0, rad: t => t < .01 || t > .99 ? .6 : .95 + .05 * Math.sin(t * 9) }); g.use(M.strap); for (const x of [-.46, .46]) g.at([x, 0, 0], null, q => q.lathe([[.131, -.022], [.134, -.020], [.134, .020], [.131, .022]], 18, { axis: 'x' })); }); O.use(M.jackIron).tube([[-.30, DECK + .02, 2.72], [.70, DECK + .02, 2.76]], .016, { seg: 8 }); });
  // rear beam, lamp boxes, jaw coupling, D-rings
  O.use(M.blackSteel); O.hexa([[-1.10, -.02, 3.34], [1.10, -.02, 3.34], [-1.10, .15, 3.34], [1.10, .15, 3.34], [-1.06, .0, 3.45], [1.06, .0, 3.45], [-1.09, .14, 3.47], [1.09, .14, 3.47]], .010); for (const s of [-1, 1]) O.bar([s * .60, .14, 3.40], [s * .60, .56, 3.36], .06, .05, .004); O.rbox(0, -.09, 3.38, .84, .24, .08, .006);
  O.use(M.cast).at([0, -.06, 3.44], null, g => { g.cyl(.115, .030, 22, { axis: 'z', wear: 1 }); for (const [a, b] of [[.026, .062], [-.062, -.026]]) g.hexa([[-.045, a, 0], [.045, a, 0], [-.040, b, 0], [.040, b, 0], [-.072, a, .16], [.072, a, .16], [-.066, b, .16], [.066, b, .16]], .007); g.use(M.zinc).at([0, .012, .115], null, q => { q.cyl(.021, .18, 12); q.at([0, .10, 0], null, w => w.cyl(.032, .016, 12)); }); }); if (!lo) for (let i = 0; i < 6; i++) O.use(M.zinc).bolt([.085 * Math.cos(i * 1.047), -.06 + .085 * Math.sin(i * 1.047), 3.456], [0, 0, 1], .010);
  sym(s => {
    O.use(M.blackPoly).rbox(1.0, .355, 3.445, .24, .30, .080, .014); O.use(M.blackSteel).bar([1.0, .15, 3.42], [1.0, .24, 3.43], .10, .03, .003); O.use(M.chrome).rbox(1.0, .355, 3.4865, .205, .265, .002, 0);
    const cell = (m, y, h) => L.use(m).at([1.0, y, 3.494], null, g => g.rbox(0, 0, 0, .200, h, .018, .008)); cell(M.lampInd, .455, .055); cell(M.lampTail, .385, .070); cell(M.lampBrake, .312, .062); cell(M.lampRev, .249, .048);
    O.use(M.shackle).at([.50, .06, 3.475], [-.3, 0, 0], g => g.tube([[-.036, .0, 0], [-.043, -.085, 0], [0, -.145, 0], [.043, -.085, 0], [.036, 0, 0]], .013, { seg: 9, f: .04 })); O.use(M.blackSteel).rbox(.50, .065, 3.47, .040, .10, .06, .006);
  });
  P.use(M.paint).at([0, DECK - .010, z1 + .002], null, g => g.prism([[-W2 + .01, -.070], [W2 - .01, -.070], [W2 - .01, .062], [-W2 + .01, .062]], .05, { r: .010, c: .012, step: .5 })); O.use(X.orange); for (let i = 0; i < 8; i++) O.rbox(-.98 + i * .28, DECK - .012, z1 + .0035, .12, .070, .003, 0);
  O.use(X.white).at([-.52, .30, 3.470], null, g => { g.prism([[-.17, -.038], [.17, -.038], [.17, .038], [-.17, .038]], .003, { r: .001, c: .008 }); if (!lo) g.at([0, 0, .001], null, q => letters(q.use(X.black), '66 5248', .046, .007, .001)); }); O.use(M.blackSteel).rbox(-.52, .24, 3.455, .10, .20, .02, .003);
}
