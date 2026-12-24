// Ironhorn coachwork: folded-plate cab, armoured lamp beam, cab-back equipment and the drop-side flatbed.
// Truck-local metres, forward -Z, right +X, origin at the top of the frame rails midway between the axles (1.05 m above ground).
import * as THREE from 'three';
import { v3, mat } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { hook } from '../truck-body.js';
import { shell, plane, rail, letters, inset } from './ironhorn-kit.js';
import { SPEC } from './ironhorn-spec.js';

export const X = { // materials this truck adds to the shared palette
  plank: mat('#6d5b47', .86, 0, { wear: .3 }), plankD: mat('#5c4c3b', .88, 0, { wear: .3 }), mesh: mat('#232425', .6, .3, { wear: .7, k: 3 }), galv: mat('#7f827f', .52, .85, { wear: .4, k: 3 }), white: mat('#c9c6b8', .6, 0, { wear: .5 }), stencil: mat('#1b1a17', .7, 0, { wear: .2 }), amber: M.lampInd, screenClean: mat('#1c211c', .04, 0, { mud: .10, k: 1 }), screen: mat('#1c211c', .04, 0, { mud: .8, k: 1 }), heat: mat('#8d8a83', .42, .95, { wear: .3 }), tankAlu: mat('#8f908e', .40, .9, { wear: .3 }), silver: mat('#8a8b86', .5, .55, { wear: .8, k: 3 }), lens: mat('#dfe6ea', .05, 0, { k: 0, mud: .30 }), rimSteel: mat('#77787a', .52, .45, { wear: .8, k: 3 }), hub: mat('#5b5a56', .62, .6, { wear: .6, k: 3 }), axle: mat('#4a4a46', .62, .35, { wear: .7, k: 3 }), knobRed: mat('#8a1d14', .45, 0, { wear: .3 }),
};
const LH = mat('#eef2f5', .06, 0, { k: 1, mud: .4 });
const ZF = SPEC.frontZ, ZR = SPEC.rearZ;
// ---- cab master lines ------------------------------------------------------------------------------------------------------
export const BELT = .94, TOP = 1.70, FLOOR = .46;
export const sideX = y => y <= BELT ? 1.02 : 1.02 - .10 * (y - BELT) / (TOP - BELT);                      // cab side: upright below the belt, leaning in above
const D = [-.28, 0, -.325];                                                                                // direction of the canted front corner in plan
const add = (p, k, y = p[1]) => [p[0] + D[0] * k, y, p[2] + D[2] * k];
const b0 = [1.02, BELT, -.52], b1 = [1.02, BELT, -1.66], b2 = add(b1, 1), bR = [.90, BELT, -.38];
const r0 = [.92, TOP, -.52], r1 = [.92, TOP, -1.40], r2 = add(r1, .84), rR = [.81, TOP, -.392];
const t0 = [.79, 1.83, -.57], t1 = [.79, 1.83, -1.34], t2 = add(t1, .672), tR = [.69, 1.83, -.453];
const p1 = [1.02, .47, -1.86], p2 = add(p1, 1.354), s0 = [1.02, .02, -.52], sR = [.90, .02, -.38];
const mx = p => [-p[0], ...p.slice(1)], mir = f => ({ ...f, p: f.p.map(mx), h: f.h && f.h.map(h => h.map(mx)) });
export const SD = L => L.map(p => [sideX(p[1]), p[1], p[0], ...(p[2] ? [p[2]] : [])]);                             // [z,y] on the cab side -> 3D
export const noseZ = y => b2[2] - (BELT - y) * (b2[2] - p2[2]) / (BELT - .47), scrZ = y => b2[2] + (y - BELT) / (TOP - BELT) * (r2[2] - b2[2]);
const ARCH = [[-1.02, .47], [-.80, .26], [-.72, .02]];
// door outline (z,y), front edge parallel to the pillar
const dz = y => y <= BELT ? -1.60 : -1.60 + (y - BELT) * .306, DR = -.645, DT = 1.645;
export const WIN = [[-.735, 1.005], [dz(1.005) + .085, 1.005], [dz(1.56) + .085, 1.56], [-.735, 1.56]], QWIN = [[-1.535, .875], [-1.535, .625], [-1.205, .625], [-1.055, .875]];
export const SCREEN = (() => { const y0 = .995, y1 = 1.632, w = y => b2[0] + (r2[0] - b2[0]) * (y - BELT) / (TOP - BELT) - .040; return [[-w(y0), y0, scrZ(y0)], [w(y0), y0, scrZ(y0)], [w(y1), y1, scrZ(y1)], [-w(y1), y1, scrZ(y1)]]; })();
export const CORNER = (() => { const L = (a, b, f, y) => { const k = (y - BELT) / (TOP - BELT), p = i => a[i] + (b[i] - a[i]) * k, q = i => b2[i] + (r2[i] - b2[i]) * k; return [p(0) + (q(0) - p(0)) * f, y, p(2) + (q(2) - p(2)) * f]; }; return [L(b1, r1, .13, .995), L(b1, r1, .87, .995), L(b1, r1, .86, 1.632), L(b1, r1, .14, 1.632)]; })();
export const RWIN = [[-.60, 1.03], [.60, 1.03], [.56, 1.55], [-.56, 1.55]].map(([x, y]) => [x, y, -.38 - .012 * (y - BELT) / (TOP - BELT)]);

export function flat(g, pts, inside) { const q = plane(pts, inside), id = pts.map(p => g.vert(p[0], p[1], p[2], q.n.x, q.n.y, q.n.z, p[0] + p[2], p[1] + p[2] * .3, 0)); for (let i = 1; i < id.length - 1; i++) g.tri(id[0], id[i], id[i + 1]); return g; }
const both = (gs, fn) => { fn(1); const m = new THREE.Matrix4().makeScale(-1, 1, 1); for (const g of gs) g.push(m); fn(-1); for (const g of gs) g.pop(); };

export function buildBody(G) {
  const { P, O, L, W } = G, lo = O.detail < .7, sym = fn => both([P, O, L, W], fn);
  cab(P, O, L, W, sym, lo); roof(P, O, L, W, sym, lo); nose(P, O, L, W, sym, lo); arches(O, sym, lo); beam(P, O, L, W, sym, lo); pack(P, O, sym, lo); bed(P, O, L, sym, lo);
}

// ======================================================================================================================= cab
function cab(P, O, L, W, sym, lo) {
  const g = .005, soft = L_ => L_.map(p => [...p, { c: .045, r: .007, d: .026 }]), pr = M.paint;
  // body side: a frame around the door aperture, below and above the belt
  const low = SD([[-.52, BELT], [DR + g, BELT], [DR + g, .115], [-.795, .115], [-.862, .318], [-1.066, .525], [-1.60 - g, .525], [-1.60 - g, BELT]]).concat([b1, p1], SD([...ARCH, [-.52, .02]]));
  const up = [b0, r0, r1, b1, ...SD([[-1.60 - g, BELT], [dz(DT + g) - g, DT + g], [DR + g, DT + g], [DR + g, BELT]])];
  const cornerIn = CORNER.map(p => [...p, { c: .05, r: .008, d: .026 }]);
  const half = [{ p: low }, { p: up }, { p: [b1, r1, r2, b2], h: [cornerIn] }, { p: [b1, b2, p2, p1] }, { p: [r0, r1, t1, t0], m: M.roof }, { p: [r1, r2, t2, t1], m: M.roof }, { p: [r0, rR, tR, t0], m: M.roof }, { p: [b0, bR, rR, r0] }, { p: [b0, bR, sR, s0] }];
  shell([...half, ...half.map(mir), { p: [b2, r2, mx(r2), mx(b2)], h: [SCREEN.map(p => [...p, { c: .06, r: .008, d: .026 }])] },
    { p: [b2, mx(b2), mx(p2), p2], h: SLOTS.map(s => s.map(p => [...p, { c: .026, r: .007, d: .03 }])) },
    { p: [r2, mx(r2), mx(t2), t2], m: M.roof }, { p: [t0, t1, t2, mx(t2), mx(t1), mx(t0), mx(tR), tR], m: M.roof }, { p: [rR, mx(rR), mx(tR), tR], m: M.roof }, { p: [bR, rR, mx(rR), mx(bR)], h: [RWIN.map(p => [...p, { c: .05, r: .008, d: .026 }])] }, { p: [bR, mx(bR), mx(sR), sR] }], { g: P, m: pr, b: .014 });

  // dark structure behind the shut lines
  sym(() => { O.use(M.jamb); for (const [q, h] of [[[[-.54, .04], [-.72, .04], [-.80, .28], [-1.02, .48], [-1.84, .48], [-1.65, BELT + .002], [-.54, BELT + .002]], QWIN], [[[-.54, BELT], [-1.65, BELT], [-1.41, TOP - .01], [-.54, TOP - .01]], WIN]]) { const pl = plane(SD(q)); O.panel(pl.uv(SD(q)).map(p => [...p, { c: 0 }]), pl.S(-.030), { hint: pl.hint, r: .001, d: .002, wear: 0, maxLen: 9, step: 9, holes: [pl.uv(SD(h)).map(p => [...p, { c: .04 }])] }); } });

  sym(side => {
    // door: one leaf folded at the belt
    const d1 = SD([[DR, BELT], [DR, .120], [-.800, .120], [-.868, .323], [-1.070, .530], [-1.60, .530], [-1.60, BELT]]), d2 = SD([[DR, BELT], [-1.60, BELT], [dz(DT), DT], [DR, DT]]);
    shell([{ p: d1, h: [SD(QWIN.map(p => [...p, { c: .05, r: .007, d: .026 }]))] }, { p: d2, h: [SD(soft(WIN))] }], { g: P, m: pr, b: .012, r: .006, d: .03 });
    // bolted window frames, seals and glass
    for (const [w, k] of [[WIN, .048], [QWIN, .040]]) { const S3 = SD(w), pl = plane(S3), q = pl.uv(S3).map(p => [p[0], p[1]]), big = inset(q, -k);
      W.use(M.glass).panel(q.map(p => [...p, { c: .05 }]), pl.S(-.014), { hint: pl.hint, r: .001, d: .002, wear: 0, maxLen: .5 });
      O.use(M.blackSteel).panel(big.map(p => [...p, { c: .075 }]), pl.S(.008), { hint: pl.hint, r: .004, d: .009, wear: .6, maxLen: 9, step: 9, k: 1, holes: [inset(q, .002).map(p => [p[0], p[1], { c: .048, r: .003, d: .016 }])] });
      O.use(M.rubber).rim(q.map(p => [...p, { c: .05 }]), pl.S(-.004), .0075, { hint: pl.hint, inset: .007, depth: .002, hole: true, seg: 5 });
      if (!lo) { const c = inset(q, -k * .52); c.forEach((a, i) => { const e = c[(i + 1) % c.length], n = Math.max(2, Math.round(Math.hypot(e[0] - a[0], e[1] - a[1]) / .15)); for (let j = 0; j < n; j++) { const t = (j + .5) / n, p = pl.S(.008)(a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t, v3()); O.use(M.zinc).at(p.toArray(), null, h => h.push(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), pl.n))).lathe([[.0078, 0], [.007, .003], [.003, .0045], [0, .0046]], 7, { crease: 80 }).pop()); } }); } }
    // corner pane
    { const pl = plane(CORNER), q = pl.uv(CORNER); W.use(M.glass).panel(q.map(p => [...p, { c: .045 }]), pl.S(-.014), { hint: pl.hint, r: .001, d: .002, wear: 0, maxLen: .5 }); O.use(M.rubber).rim(q.map(p => [...p, { c: .05 }]), pl.S(-.002), .010, { hint: pl.hint, inset: .006, depth: .002, hole: true, seg: 6 }); }
    // lift-up handle in a pressed pan, lock, hinges, grab rails
    O.use(M.blackSteel).at([1.0215, .800, -.775], [0, Math.PI / 2, 0], h => { h.prism([[-.085, -.045], [.085, -.045], [.085, .045], [-.085, .045]], .004, { r: .002, c: .016 }); h.use(M.voidBlack).at([0, -.008, .0012], null, q => q.prism([[-.066, -.024], [.066, -.024], [.066, .020], [-.066, .020]], .001, { r: 0, c: .010, wear: 0 })); h.use(M.blackSteel).tube([[-.060, .020, .006], [-.060, -.004, .024], [.060, -.004, .024], [.060, .020, .006]], .0085, { seg: 8, f: .016, wear: 1 }); h.use(M.zinc).at([.062, -.034, .003], null, q => q.cyl(.007, .006, 10, { axis: 'z' })); });
    for (const y of [.60, .905, 1.40]) { const x = sideX(y), z = dz(y); O.use(M.blackSteel).at([x + .010, y, z - .002], [0, 0, y > BELT ? .13 : 0], h => { h.cyl(.012, .11, 10, { wear: 1 }); if (y < BELT) { h.rbox(-.002, 0, .052, .009, .075, .085, .003); for (const s of [-.022, .022]) h.bolt([.003, s, .065], [1, 0, 0], .007); } h.rbox(-.004, 0, -.022, .009, .075, .036, .003); }); }
    O.use(M.blackSteel).tube([[1.012, .30, -.575], [1.062, .34, -.575], [1.062, .86, -.575], [1.012, .90, -.575]], .0135, { seg: 8, f: .03 });
    { const a = y => { const k = (y - BELT) / (TOP - BELT); return [b1[0] + (r1[0] - b1[0]) * k + .006, y, b1[2] + (r1[2] - b1[2]) * k - .004]; }, q = a(1.03), e = a(1.52); O.tube([q, [q[0] + .045, q[1] + .04, q[2] - .022], [e[0] + .045, e[1] - .04, e[2] - .022], e], .0125, { seg: 8, f: .03 }); }
    // rain gutter above the door
    P.use(pr); rail(P, [[-.002, -.012], [.020, -.012], [.024, -.006], [.024, .010], [.019, .010], [.019, -.004], [-.002, -.004]], [[sideX(1.672), 1.672, -1.395], [sideX(1.672), 1.672, -.53]], [1, 0, 0], { wear: .8 });
    // service truck mirrors: main and wide-angle heads on one loop
    O.use(M.blackSteel).tube([[1.016, 1.00, -1.655], [1.20, 1.02, -1.80], [1.265, 1.06, -1.83], [1.265, 1.56, -1.80], [1.18, 1.62, -1.70], [.945, 1.62, -1.455]], .0125, { seg: 8, f: .05 });
    O.at([1.285, 1.375, -1.80], [0, -.10, 0], h => { h.use(M.blackPoly).panel([[-.105, -.185], [.105, -.185], [.105, .185], [-.105, .185]], (x, y, o) => o.set(x, y, -.040 + 1.2 * x * x + .35 * y * y), { hint: [0, 0, -1], r: .020, d: .052, c: .035, maxLen: .2 }); h.prism([[-.104, -.184], [.104, -.184], [.104, .184], [-.104, .184]], .004, { r: .002, c: .035 }); h.at([0, 0, .005], null, q => q.use(M.mirror).prism([[-.092, -.170], [.092, -.170], [.092, .170], [-.092, .170]], .004, { r: .001, c: .028 })); });
    O.at([1.285, 1.075, -1.812], [.10, -.10, 0], h => { h.use(M.blackPoly).rbox(0, 0, -.018, .20, .165, .045, .014); h.at([0, 0, .0065], null, q => q.use(M.mirror).prism([[-.088, -.070], [.088, -.070], [.088, .070], [-.088, .070]], .003, { r: .001, c: .02 })); });
    // sill box, two-tread boarding steps
    O.use(M.liner); flat(O, [[1.01, .022, -.52], [1.01, .022, -.72], [.60, .022, -.72], [.60, .022, -.40]], [.8, 1, -.6]); flat(O, [[.60, .02, -.38], [.60, .02, -.74], [.60, .47, -1.02], [.60, .47, -.38]], [.9, .2, -.6]);
    O.use(M.blackSteel); for (const [y, x, w] of [[-.10, .955, .24], [-.42, .965, .22]]) { O.rbox(x, y, -.555, w, .012, .28, .003); O.rbox(x + w / 2 - .004, y + .012, -.555, .008, .036, .28, .002); for (const z of [-.690, -.420]) O.rbox(x, y + .012, z, w, .036, .008, .002); if (!lo) for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) O.use(M.voidBlack).at([x - w / 2 + .035 + i * .05, y + .0068, -.665 + j * .037], null, q => q.lathe([[.0125, 0], [0, .0003]], 8)); O.use(M.blackSteel); }
    for (const z of [-.680, -.430]) { O.bar([1.045, .03, z], [1.060, -.43, z], .012, .045, .003, [0, 0, 1]); O.bar([.60, -.03, z], [.85, -.095, z], .035, .035, .003); O.bar([.86, .02, z], [.862, -.43, z], .010, .035, .003, [0, 0, 1]); }
  });
  // windscreen: outer glass is one grid; the wiped sectors use a glass that collects little mud
  { const S3 = SCREEN, pl = plane(S3), nx = lo ? 20 : 44, ny = lo ? 10 : 22, id = [], cl = (x, y) => WIPE.some(([px, py]) => { const r = Math.hypot(x - px, (y - py) * 1.084), a = Math.atan2(y - py, x - px); return r > .10 && r < .585 && a > .03 && a < 1.83; });
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const y = S3[0][1] + (S3[2][1] - S3[0][1]) * j / ny, w = S3[1][0] + (S3[2][0] - S3[1][0]) * j / ny, x = -w + 2 * w * i / nx; W.use(cl(x, y) ? X.screenClean : X.screen); const p = pl.at([x, y, scrZ(y)], -.014); id.push(W.vert(p.x, p.y, p.z, pl.n.x, pl.n.y, pl.n.z, x, y, 0)); } for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j; W.quad(id[a], id[a + ny + 1], id[a + ny + 2], id[a + 1]); }
    O.use(M.rubber).rim(pl.uv(S3).map(p => [...p, { c: .06 }]), pl.S(-.002), .011, { hint: pl.hint, inset: .006, depth: .002, hole: true, seg: 6 });
    const R3 = plane(RWIN); W.use(M.glass).panel(R3.uv(RWIN).map(p => [...p, { c: .05 }]), R3.S(-.012), { hint: R3.hint, r: .001, d: .002, maxLen: .6 }); O.use(M.rubber).rim(R3.uv(RWIN).map(p => [...p, { c: .05 }]), R3.S(-.002), .009, { hint: R3.hint, inset: .006, hole: true }); O.use(M.blackSteel); if (!lo) for (let i = 0; i < 5; i++) O.tube([[-.56, 1.11 + i * .09, -.350], [.56, 1.11 + i * .09, -.350]], .006, { seg: 6 }); for (const s of [-1, 1]) O.bar([s * .55, 1.05, -.352], [s * .55, 1.53, -.356], .03, .008, .002, [0, 0, 1]); }
  // floor pan, wheel housings, tunnel
  O.use(M.liner); flat(O, [[-1.01, .468, -1.02], [1.01, .468, -1.02], [1.01, .468, -1.86], [.64, .468, -2.29], [-.64, .468, -2.29], [-1.01, .468, -1.86]], [0, 1, -1.5]); flat(O, [[-.60, .44, -1.02], [.60, .44, -1.02], [.60, .44, -.40], [-.60, .44, -.40]], [0, 1, -.8]);
  sym(() => { flat(O, [[1.012, .468, -1.02], [.60, .468, -1.02], [.60, .258, -.80], [1.012, .258, -.80]], [.8, .8, -.5]); flat(O, [[1.012, .258, -.80], [.60, .258, -.80], [.60, .022, -.72], [1.012, .022, -.72]], [.8, .4, -.3]); });
  O.use(M.blackSteel); for (const z of [-1.90, -.62]) O.rbox(0, .41, z, 1.18, .07, .06, .005); for (const s of [-1, 1]) for (const [z, y0] of [[-1.98, .0], [-.46, .0]]) { O.use(M.frame).hexa([[s * .35, y0, z - .05], [s * .41, y0, z - .05], [s * .44, .38, z - .04], [s * .52, .38, z - .04], [s * .35, y0, z + .05], [s * .41, y0, z + .05], [s * .44, .38, z + .04], [s * .52, .38, z + .04]], .006); O.use(M.bush).at([s * .48, .395, z], null, q => q.cyl(.042, .036, 14)); }
}
export const WIPE = [[-.585, .955], [.055, .955]];

// wedge-ended cooling slots, all to the right of centre
const SLOTS = [.785, .690, .595].map((y, i) => { const h = .029, x0 = -.03 + i * .022, x1 = .575 - i * .030; return [[x0, y - h], [x1, y - h], [x1 - .030, y + h], [x0 - .030, y + h]].map(([x, yy]) => [x, yy, noseZ(yy)]); });

// ====================================================================================================================== nose
function nose(P, O, L, W, sym, lo) {
  const pl = plane([b2, mx(b2), mx(p2), p2]), rx = -Math.atan2(p2[2] - b2[2], p2[1] - b2[1]), tilt = Math.atan2(b2[2] - p2[2], BELT - .47); // face leans back by tilt
  const on = (x, y, off, fn) => { const p = pl.at([x, y, noseZ(y)], off); O.at(p.toArray(), [tilt, Math.PI, 0], fn); };  // local +X = truck -X, +Y up the face, +Z outwards
  O.use(M.voidBlack); { const q = [[-.12, .54], [.64, .54], [.62, .85], [-.12, .85]].map(([x, y]) => pl.at([x, y, noseZ(y)], -.055).toArray()); flat(O, q); }
  O.use(M.alloyDark); if (!lo) for (let i = 0; i < 26; i++) on(-.06 + i * .024, .69, -.048, g => g.rbox(0, 0, 0, .003, .30, .006, 0));
  O.use(M.blackSteel); for (const s of SLOTS) { const y = (s[0][1] + s[2][1]) / 2, a = s[0][0] - .02, e = s[1][0] - .012; on((a + e) / 2, y, -.022, g => g.hexa([[-(e - a) / 2, -.004, -.014], [(e - a) / 2, -.004, -.014], [-(e - a) / 2, .004, -.014], [(e - a) / 2, .004, -.014], [-(e - a) / 2, -.018, .014], [(e - a) / 2, -.018, .014], [-(e - a) / 2, -.010, .014], [(e - a) / 2, -.010, .014]], .001)); }
  // raised welt around the slot block and fluids hatch on the plain side
  on(-.355, .640, 0, g => { g.use(M.blackSteel).at([0, 0, .001], null, q => q.prism([[-.205, -.078], [.205, -.078], [.205, .078], [-.205, .078]], .002, { r: .0008, c: .03 })); }); { const p = pl.at([-.355, .640, noseZ(.640)], .007); P.use(M.paint).at(p.toArray(), [tilt, Math.PI, 0], g => g.prism([[-.198, -.071], [.198, -.071], [.198, .071], [-.198, .071]], .007, { r: .004, c: .026 })); }
  on(-.355, .640, .007, g => { g.use(M.blackSteel); for (const s of [-.13, .13]) { g.at([s, -.045, 0], null, q => q.cyl(.014, .010, 12, { axis: 'z', wear: 1 })); g.rbox(s, -.045, .007, .024, .005, .004, .001); } for (const s of [-.12, .12]) g.at([s, .076, .001], null, q => q.cyl(.007, .06, 8, { axis: 'x' })); });
  on(-.355, .800, .002, g => letters(g.use(X.stencil), 'IRONHORN', .046, .0095, .003));
  // tow-clear corner plates with folded clip rail; chin and radiator guard under the nose
  sym(() => { const q = plane([b1, b2, p2, p1]); O.use(M.blackSteel); const c = (f, y) => { const k = (BELT - y) / (BELT - .47), a = i => b1[i] + (p1[i] - b1[i]) * k, e = i => b2[i] + (p2[i] - b2[i]) * k; return q.at([a(0) + (e(0) - a(0)) * f, y, a(2) + (e(2) - a(2)) * f], .003); }; O.tube([c(.16, .62), c(.16, .62).addScaledVector(q.n, .045), c(.80, .62).addScaledVector(q.n, .045), c(.80, .62)], .0115, { seg: 8, f: .025 }); for (const f of [.16, .80]) O.at(c(f, .62).toArray(), null, g => g.push(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), q.n))).lathe([[.026, -.003], [.026, .003], [.022, .005], [0, .005]], 14, { wear: 1 }).pop()); 
    if (!lo) for (const [f, y] of [[.06, .52], [.5, .515], [.94, .52], [.06, .89], [.94, .89]]) O.use(M.zinc).bolt(c(f, y).toArray(), q.n.toArray(), .0065); });
  O.use(M.blackSteel); shell([{ p: [p2, mx(p2), [-.60, .16, -2.20], [.60, .16, -2.20]], h: [[[-.40, .40], [.40, .40], [.38, .24], [-.38, .24]].map(([x, y]) => [x, y, -2.30 + (.47 - y) / .31 * .10, { c: .03, r: .005, d: .02 }])] }], { g: O, m: M.blackSteel, inside: [0, .4, -1.8], r: .008, d: .05 });
  O.use(M.voidBlack); flat(O, [[-.46, .43, -2.245], [.46, .43, -2.245], [.46, .20, -2.18], [-.46, .20, -2.18]], [0, .3, -1.8]); O.use(M.blackSteel); for (let i = 0; i < (lo ? 5 : 11); i++) { const x = lo ? -.30 + i * .15 : -.35 + i * .07; O.bar([x, .235, -2.232], [x, .405, -2.285], .008, .012, 0, [0, 0, 1]); }
  // wipers: pivots just under the glass, parked pointing right, long blades
  const q = plane([b2, r2, mx(r2), mx(b2)]), at = (x, y, off) => q.at([x, y, scrZ(y)], off).toArray();
  for (const [b, [px, py]] of [[BONE.WIPL, WIPE[0]], [BONE.WIPR, WIPE[1]]]) O.rigid(b, () => { O.use(M.blackSteel).at(at(px, py, .012), [-Math.PI / 2 + .39, 0, 0], g => g.cyl(.016, .030, 14, { wear: 1 })); O.tube([at(px, py, .024), at(px + .12, py + .022, .030), at(px + .31, py + .040, .020)], .0062, { seg: 6, f: .03 }); O.bar(at(px + .05, py + .038, .010), at(px + .575, py + .046, .010), .008, .014, .002); O.use(M.rubber).bar(at(px + .045, py + .036, -.002), at(px + .58, py + .044, -.002), .016, .004, 0); });
}

// ====================================================================================================================== roof
function roof(P, O, L, W, sym, lo) {
  const y = 1.83;
  // pressed stiffeners and a round-cornered hatch
  P.use(M.roof); for (const x of [-.60, .60]) P.at([x, y - .002, -.96], [-Math.PI / 2, 0, 0], g => g.prism([[-.045, -.36], [.045, -.36], [.045, .36], [-.045, .36]], .012, { r: .010, c: .04, back: false }), [1, 1, 1]);
  O.use(M.rubber).at([0, y + .006, -.90], [-Math.PI / 2, 0, 0], g => g.prism([[-.36, -.30], [.36, -.30], [.36, .30], [-.36, .30]], .014, { r: .005, c: .10, back: false })); P.use(M.roof).at([0, y + .034, -.90], [-Math.PI / 2, 0, 0], g => g.prism([[-.35, -.29], [.35, -.29], [.35, .29], [-.35, .29]], .032, { r: .012, c: .10, back: false, step: .3 }));
  O.use(M.blackSteel); for (const s of [-1, 1]) { O.at([s * .20, y + .034, -.585], null, g => { g.cyl(.013, .10, 10, { axis: 'x', wear: 1 }); g.rbox(0, .004, -.035, .07, .008, .07, .002); }); } O.tube([[-.07, y + .034, -1.13], [-.07, y + .066, -1.13], [.07, y + .066, -1.13], [.07, y + .034, -1.13]], .008, { seg: 7, f: .02 });
  // sun peak across the windscreen, folded from one sheet, with lamp bar on top
  const V = (x, a, b) => [x, a, b]; O.use(M.blackSteel); const e0 = add(r1, .80, 1.715), z0 = e0[2] - .008;
  O.hexa([V(-.64, 1.668, z0 - .165), V(.64, 1.668, z0 - .165), V(-.64, 1.676, z0 - .165), V(.64, 1.676, z0 - .165), V(-.70, 1.730, z0 + .012), V(.70, 1.730, z0 + .012), V(-.70, 1.740, z0 + .012), V(.70, 1.740, z0 + .012)], .002); O.hexa([V(-.64, 1.640, z0 - .168), V(.64, 1.640, z0 - .168), V(-.64, 1.676, z0 - .168), V(.64, 1.676, z0 - .168), V(-.64, 1.640, z0 - .160), V(.64, 1.640, z0 - .160), V(-.64, 1.676, z0 - .160), V(.64, 1.676, z0 - .160)], .002); for (const s of [-1, 1]) O.hexa([V(s * .640, 1.640, z0 - .168), V(s * .650, 1.640, z0 - .166), V(s * .640, 1.676, z0 - .168), V(s * .650, 1.676, z0 - .166), V(s * .700, 1.700, z0 + .012), V(s * .710, 1.700, z0 + .012), V(s * .700, 1.740, z0 + .012), V(s * .710, 1.740, z0 + .012)], .002);
  O.tube([[-.62, y - .01, -1.44], [-.62, y + .030, -1.455], [.62, y + .030, -1.455], [.62, y - .01, -1.44]], .016, { seg: 9, f: .03 });
  for (const [x] of SPEC.roofLights) { O.at([x, y + .100, -1.455], null, g => { g.use(M.blackSteel).lathe([[0, .058], [.036, .056], [.060, .034], [.070, .004], [.074, -.002], [.074, -.014], [.066, -.016]], lo ? 12 : 22, { axis: 'z', crease: 30, wear: 1 }); g.use(M.chrome).lathe([[.066, -.012], [.050, .010], [.020, .026], [0, .028]], lo ? 10 : 18, { axis: 'z' }); g.use(M.blackSteel); g.rbox(0, -.076, .010, .030, .020, .030, .003); for (const s of [-1, 1]) { g.bar([s * .078, .0, .012], [s * .078, -.050, .012], .006, .022, .001, [0, 0, 1]); g.bar([s * .078, -.050, .012], [0, -.068, .012], .006, .022, .001, [0, 0, 1]); } if (!lo) for (const a of [-.024, .024]) g.rbox(0, a, -.0175, .132, .004, .003, 0); }); L.at([x, y + .100, -1.467], [-Math.PI / 2, 0, 0], g => g.use(M.lampRoof).lathe([[.064, .000], [.050, .007], [.026, .011], [0, .012]], lo ? 12 : 22, { crease: 80 })); }
  // amber beacons on stalks at the back corners, whip aerial, air horns
  sym(s => { O.use(M.blackSteel).at([.62, y, -.52], null, g => { g.lathe([[.060, -.02], [.060, .006], [.052, .012], [.030, .014], [.026, .050], [.058, .054], [.062, .060], [.062, .072], [0, .073]], lo ? 12 : 20, { crease: 30, wear: 1 }); }); L.at([.62, y + .073, -.52], null, g => g.use(M.lampInd).lathe([[.055, 0], [.056, .070], [.050, .090], [.034, .102], [0, .106]], lo ? 12 : 20, { crease: 60 })); O.use(M.blackSteel).at([.62, y + .073, -.52], null, g => { for (let i = 0; i < 3; i++) { const a = i * 2.094; g.tube([[.062 * Math.cos(a), 0, .062 * Math.sin(a)], [.062 * Math.cos(a), .092, .062 * Math.sin(a)], [0, .118, 0]], .0035, { seg: 5, f: .03 }); } }); });
  for (const [x, l] of [[-.34, .40], [-.26, .32]]) O.at([x, y + .045, -.60 + (.40 - l)], null, g => { g.use(X.silver).lathe([[0, .012], [.024, .012], [.028, .004], [.026, -.010], [.012, -.030], [.011, -l + .10], [.020, -l + .04], [.036, -l + .01], [.042, -l]], lo ? 9 : 16, { axis: 'z', crease: 40, wear: 1 }); g.use(M.voidBlack).lathe([[.040, -l + .006], [0, -l + .05]], 12, { axis: 'z' }); g.use(M.blackSteel).rbox(0, -.026, -.12, .03, .034, .03, .003); });
  const A = [.40, y + .0, -.46]; O.use(M.blackSteel).at(A, null, g => g.lathe([[.026, -.03], [.026, .006], [.014, .014], [.011, .05], [0, .052]], 12)); O.blend(0, BONE.ANT, (x, yy) => Math.max(0, (yy - A[1] - .05) / 1.1) ** 1.8, 0, () => { const n = lo ? 6 : 12; O.use(M.blackPoly).tube(Array.from({ length: n + 1 }, (_, i) => [A[0], A[1] + .05 + 1.1 * i / n, A[2] + .03 * (i / n) ** 2]), .0034, { seg: 5, f: 0, rad: t => 1.2 - .6 * t }); });
}

// ============================================================================================================== wheel-arch lips, flaps
function arches(O, sym, lo) {
  const prof = [[-.02, -.010], [.112, -.010], [.114, -.052], [.120, -.056], [.126, -.052], [.126, -.006], [.118, .003], [-.02, .003]];
  sym(() => { O.use(M.flare); rail(O, prof, [[1.012, .28, -2.085], [1.012, .44, -1.985], [1.012, .500, -1.86], [1.012, .500, -1.005], [1.012, .275, -.775], [1.012, .02, -.690]], [1, 0, 0], { f: .05, wear: .5 }); flat(O, [[1.012, .49, -1.86], [1.012, .43, -1.985], [1.012, .27, -2.085], [.70, .27, -2.085], [.70, .43, -1.985], [.70, .49, -1.86]].slice(0, 2).concat([[.70, .43, -1.985], [.70, .49, -1.86]]), [.8, .9, -2.3]); flat(O, [[1.012, .43, -1.985], [1.012, .27, -2.085], [.70, .27, -2.085], [.70, .43, -1.985]], [.8, .9, -2.3]); O.use(M.blackSteel).bar([.72, .30, -2.06], [.60, .22, -2.16], .04, .03, .003); if (!lo) for (const [y, z] of [[.500, -1.75], [.500, -1.45], [.500, -1.15]]) O.use(M.zinc).at([1.05, y + .004, z], null, g => g.lathe([[.010, 0], [.009, .003], [0, .005]], 8)); });
  let k = 0; for (const [zc, y, h, f] of FLAPS) for (const s of [-1, 1]) { O.use(M.blackSteel).rbox(s * .93, y + .014, zc, .40, .030, .014, .003); if (f) O.bar([s * .72, y + .014, zc], [s * .42, .0, zc - .05], .03, .03, .003); O.rigid(BONE.FLAP0 + k++, () => { O.use(M.rubber).panel([[s * .93 - .19, y], [s * .93 + .19, y], [s * .93 + .18, y - h], [s * .93 - .18, y - h]], (x, yy, o) => o.set(x, yy, zc + .012 + .10 * (y - yy) ** 2), { hint: [0, 0, 1], r: .003, d: .010, c: .02, back: true, maxLen: .14 }); }); }
}
export const FLAPS = [[-.700, .0, .34, 1], [2.235, .30, .46, 0]];

// ============================================================================================================== front lamp beam and winch
function beam(P, O, L, W, sym, lo) {
  const zF = -2.50, y0 = .015, y1 = .255, yb = -.045, S = (cx, cy, w, h, c, z = zF) => [[cx - w, cy - h, z], [cx + w, cy - h, z], [cx + w, cy + h, z], [cx - w, cy + h, z]].map(p => [...p, { c, r: .009, d: .055 }]);
  const H = (x, y, z) => [x, y, z], a0 = H(.965, y0, zF), a1 = H(.965, y1, zF), c0 = H(1.085, y0 + .03, -2.36), c1 = H(1.085, y1, -2.36), d0 = H(1.085, y0 + .03, -2.27), d1 = H(1.085, y1, -2.27), T1 = H(.965, y1 + .03, -2.455), T2 = H(1.055, y1 + .03, -2.35), T3 = H(1.055, y1 + .03, -2.27), B1 = H(.93, yb, -2.40), u0 = H(.93, yb, -2.27);
  const half = [{ p: [a0, a1, c1, c0] }, { p: [c0, c1, d1, d0] }, { p: [a1, c1, T2] }, { p: [a1, T1, T2] }, { p: [c1, d1, T3, T2] }, { p: [a0, c0, B1] }, { p: [c0, d0, u0, B1] }];
  shell([...half, ...half.map(mir), { p: [a0, a1, mx(a1), mx(a0)], h: [S(-.80, .135, .108, .088, .036), S(.80, .135, .108, .088, .036), S(0, .175, .205, .034, .030)] }, { p: [a1, T1, mx(T1), mx(a1)] }, { p: [T1, T2, T3, mx(T3), mx(T2), mx(T1)] }, { p: [a0, B1, mx(B1), mx(a0)] }, { p: [B1, u0, mx(u0), mx(B1)] }], { g: O, m: M.blackSteel, inside: [0, .13, -2.3], b: .009, d: .012 });
  O.use(M.voidBlack); flat(O, [[-.93, -.03, -2.31], [.93, -.03, -2.31], [1.05, .25, -2.31], [-1.05, .25, -2.31]], [0, .1, -2.5]);
  sym(s => { // lamp: square reflector pan, round projector, light-pipe frame, flat glass
    O.at([.80, .135, zF + .012], [0, Math.PI, 0], g => { g.use(M.blackPoly).prism([[-.107, -.087], [.107, -.087], [.107, .087], [-.107, .087]], .012, { r: .003, c: .034, holes: [[[-.082, -.064], [.082, -.064], [.082, .064], [-.082, .064]].map(p => [...p, { c: .026, r: .006, d: .05 }])], back: false }); g.use(M.chrome).at([0, 0, -.045], null, q => { q.prism([[-.092, -.074], [.092, -.074], [.092, .074], [-.092, .074]], .002, { r: 0, c: .02 }); q.lathe([[.064, .034], [.058, .012], [.040, .004]], lo ? 12 : 26, { axis: 'z' }); }); g.use(M.blackPoly).at([0, 0, -.030], null, q => q.lathe([[.052, .014], [.050, .020], [.043, .020], [.042, .004]], lo ? 12 : 26, { axis: 'z', crease: 40 })); if (!lo) for (const [x, y] of [[-.094, -.074], [.094, -.074], [-.094, .074], [.094, .074]]) g.use(M.zinc).at([x, y, .001], null, q => q.cyl(.005, .004, 8, { axis: 'z' })); });
    L.at([.80, .135, zF + .034], [-Math.PI / 2, 0, 0], g => g.use(LH).lathe([[.043, 0], [.036, .013], [.022, .022], [0, .026]], lo ? 12 : 26, { crease: 80 })); L.use(M.lampDRL).tube(Array.from({ length: lo ? 16 : 32 }, (_, i, n = lo ? 16 : 32) => { const a = i / n * 6.2832, c = Math.cos(a), q = Math.sin(a), e = .36; return [.80 + .073 * Math.sign(c) * Math.abs(c) ** e, .135 + .055 * Math.sign(q) * Math.abs(q) ** e, zF + .026]; }), .0045, { seg: 5, f: 0, closed: true });
    W.use(X.lens).at([.80, .135, zF + .008], [0, Math.PI, 0], g => g.prism([[-.080, -.062], [.080, -.062], [.080, .062], [-.080, .062]], .002, { r: .001, c: .025, back: false }));
    if (!lo) { O.use(M.blackSteel); for (const y of [-.030, .030]) O.tube([[.702, .135 + y, zF - .002], [.715, .135 + y, zF - .022], [.885, .135 + y, zF - .022], [.898, .135 + y, zF - .002]], .0042, { seg: 6, f: .012 }); }
    // indicator on the canted end, tow-eye bolted plates, recovery hook hanging from the frame
    const q = plane([a0, a1, c1, c0], [0, .13, -2.3]), m = q.at([1.028, .150, -2.4265], .002), ry = Math.atan2(q.n.x, q.n.z); O.use(M.blackPoly).at(m.toArray(), [0, ry, 0], g => g.rbox(0, 0, .004, .096, .078, .020, .006)); L.use(M.lampIndF).at(q.at([1.028, .150, -2.4265], .014).toArray(), [0, ry, 0], g => g.rbox(0, 0, .002, .078, .060, .012, .006));
    O.use(M.blackSteel).at([.40, .110, zF - .001], [0, Math.PI, 0], g => { g.prism([[-.075, -.092], [.075, -.092], [.075, .092], [-.075, .092]], .014, { r: .004, c: .018 }); for (const x of [-.052, .052]) for (const y of [-.068, .068]) g.use(M.zinc).bolt([x, y, 0], [0, 0, 1], .0095); });
    O.use(M.hook).at([.40, .085, zF - .012], null, g => { g.hexa([[-.016, -.105, -.028], [.016, -.105, -.028], [-.016, .035, -.030], [.016, .035, -.030], [-.016, -.090, .004], [.016, -.090, .004], [-.016, .035, .004], [.016, .035, .004]], .006); g.tube([[0, -.080, -.012], [0, -.125, -.030], [0, -.125, -.080], [0, -.070, -.092], [0, -.045, -.080]], .0155, { seg: 9, f: .035, rad: t => 1.1 - .35 * t }); g.use(M.zinc).bar([0, .030, -.034], [0, -.052, -.090], .010, .016, .002, [1, 0, 0]); });
    O.use(M.frame).hexa([[.345, -.150, -2.37], [.415, -.150, -2.37], [.345, .010, -2.42], [.415, .010, -2.42], [.345, -.160, -2.20], [.415, -.160, -2.20], [.345, .0, -2.20], [.415, .0, -2.20]], .006); O.rbox(.40, .10, -2.33, .12, .20, .10, .006);
    // folding tread and grab post at the beam ends
    O.use(M.blackSteel).rbox(.62, y1 + .038, -2.375, .22, .008, .10, .002); if (!lo) for (let i = 0; i < 5; i++) O.rbox(.54 + i * .04, y1 + .044, -2.375, .008, .005, .085, .001);
  });
  // implement winch on the deck of the beam: drum, planetary end, hydraulic motor, roller fairlead
  O.at([0, .392, -2.395], null, g => { g.use(M.blackSteel); for (const s of [-1, 1]) { g.rbox(s * .215, -.030, 0, .016, .165, .150, .005); g.at([s * .150, 0, 0], null, q => q.lathe([[.0, -.006], [.086, -.006], [.088, -.002], [.088, .002], [.086, .006], [0, .006]], lo ? 14 : 26, { axis: 'x', wear: 1 })); }
    g.rbox(0, -.108, 0, .50, .012, .155, .003); g.use(M.rope); if (lo) g.lathe([[.066, -.146], [.066, .146]], 14, { axis: 'x' }); else { const pr = []; for (let i = 0; i <= 64; i++) pr.push([.064 + .005 * Math.abs(Math.sin(i / 64 * Math.PI * 16)), -.146 + .292 * i / 64]); g.lathe(pr, 20, { axis: 'x', crease: 60 }); }
    g.use(M.cast).lathe([[0, .222], [.074, .222], [.078, .230], [.078, .285], [.066, .300], [.040, .304], [0, .304]], 18, { axis: 'x', crease: 35, wear: 1 }); g.lathe([[0, -.310], [.042, -.310], [.046, -.302], [.046, -.244], [.060, -.238], [.060, -.222], [0, -.222]], 16, { axis: 'x', crease: 35, wear: 1 }); g.use(M.hose); for (const z of [-.02, .02]) g.tube([[-.285, .040, z], [-.30, .085, z + .03], [-.31, .02, .13], [-.33, -.14, .17]], .010, { seg: 7, f: .04 });
    g.use(M.zinc).tube([[-.20, .050, .062], [.20, .050, .062]], .009, { seg: 8 }); g.tube([[.236, .09, .0], [.30, .115, .0]], .006, { seg: 6 }); g.use(X.knobRed).at([.305, .118, 0], null, q => q.lathe([[0, -.014], [.012, -.008], [.014, .004], [0, .014]], 10)); });
  O.use(X.galv); for (const y of [.300, .352]) O.at([0, y, -2.512], null, g => g.cyl(.017, .30, 14, { axis: 'x', wear: 1 })); for (const s of [-1, 1]) O.at([s * .125, .326, -2.535], null, g => g.cyl(.015, .075, 12)); O.use(M.blackSteel); for (const s of [-1, 1]) O.rbox(s * .160, .326, -2.505, .012, .100, .075, .003); O.rbox(0, .279, -2.49, .33, .010, .07, .002);
  O.rigid(BONE.HOOK, () => { O.use(M.rope).tube([[.02, .326, -2.42], [.02, .322, -2.53], [.03, .30, -2.565]], .0065, { seg: 6, f: .02 }); hook(O, [.03, .262, -2.572], [0, 0, .2], 1.15); });
  // number plate
  O.use(X.white).at([-.34 + .34, .070, zF - .003], [0, Math.PI, 0], g => { g.prism([[-.17, -.038], [.17, -.038], [.17, .038], [-.17, .038]], .003, { r: .001, c: .008 }); if (!lo) g.at([0, 0, .001], null, q => letters(q.use(X.stencil), 'IH 48-06', .046, .007, .001)); });
}

// ============================================================================================================== equipment behind the cab
function pack(P, O, sym, lo) {
  // carrier frame: two uprights and a shelf on the chassis
  O.use(M.blackSteel); for (const x of [-.90, .10, .98]) { O.bar([x, .02, .19], [x, 1.36, .19], .045, .045, .004); } O.bar([-.92, 1.36, .19], [1.0, 1.36, .19], .045, .045, .004); O.bar([-.92, .06, .19], [1.0, .06, .19], .05, .06, .004); O.bar([-.92, .06, -.26], [1.0, .06, -.26], .05, .06, .004); for (const x of [-.90, .10, .98]) O.bar([x, .06, -.28], [x, .06, .20], .05, .06, .004); O.bar([-.90, .74, .19], [.10, .74, .19], .05, .04, .004);
  O.at([-.40, .74, .13], null, g => { g.use(M.cast).cyl(.12, .03, 18, { axis: 'z', wear: 1 }); g.at([0, 0, -.12], null, q => q.cyl(.045, .24, 14, { axis: 'z' })); g.use(M.zinc).at([0, 0, -.235], null, q => { q.cyl(.034, .03, 6, { axis: 'z' }); q.use(M.blackSteel).tube([[-.13, 0, -.012], [.13, 0, -.012]], .011, { seg: 7 }); }); });
  O.use(M.strap); for (const s of [-1, 1]) O.bar([-.40 + s * .22, .085, -.31], [-.40 + s * .22, .085, .16], .05, .006, .001);
  // spare hoist: small davit with chain fall
  O.use(X.galv).tube([[.02, 1.36, .19], [.02, 1.52, .17], [-.12, 1.60, .08], [-.40, 1.60, -.06]], .022, { seg: 10, f: .08 }); O.use(M.zinc).tube([[-.40, 1.59, -.06], [-.40, 1.39, -.06]], .006, { seg: 5 }); O.use(M.cast).at([-.40, 1.545, -.06], null, g => g.rbox(0, 0, 0, .05, .07, .06, .01));
  // air cleaner: ribbed canister, clamp bands, riser and centrifugal pre-cleaner above the roof
  O.at([.42, 0, -.06], null, g => { const n = lo ? 14 : 30, pr = [[0, .30], [.13, .30], [.155, .32], [.160, .335]]; if (!lo) for (let i = 0; i < 9; i++) { const y = .40 + i * .062; pr.push([.160, y - .014], [.166, y - .007], [.166, y + .007], [.160, y + .014]); } pr.push([.160, .985], [.150, 1.03], [.105, 1.065], [.090, 1.075]); g.use(M.blackPoly).lathe(pr, n, { crease: 40 }); g.use(X.galv); for (const y of [.37, .93]) g.lathe([[.168, y - .016], [.171, y - .014], [.171, y + .014], [.168, y + .016]], n); for (const y of [.37, .93]) g.rbox(0, y, -.174, .05, .03, .014, .003);
    g.use(M.blackPoly).lathe([[.088, 1.05], [.088, 1.90], [.094, 1.905], [.094, 1.935], [.080, 1.95]], lo ? 12 : 24, { crease: 40 }); g.use(M.zinc); for (const y of [1.10, 1.86]) g.lathe([[.089, y - .010], [.0915, y - .009], [.0915, y + .009], [.089, y + .010]], lo ? 12 : 24);
    const k = 1.945; g.use(M.blackPoly).lathe([[.080, k], [.150, k + .010], [.168, k + .030], [.168, k + .050]], lo ? 14 : 28, { crease: 30, wear: 1 }); if (!lo) for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832; g.at([.158 * Math.cos(a), k + .078, .158 * Math.sin(a)], [0, -a + .5, 0], q => q.rbox(0, 0, 0, .030, .058, .004, 0)); } g.use(M.voidBlack).lathe([[.138, k + .05], [.138, k + .108]], lo ? 12 : 20); g.use(M.blackPoly).lathe([[.170, k + .104], [.178, k + .110], [.174, k + .126], [.120, k + .165], [.050, k + .180], [0, k + .182]], lo ? 14 : 28, { crease: 40, wear: 1 }); g.use(M.zinc).at([0, k + .184, 0], null, q => q.cyl(.014, .014, 6)); });
  O.use(M.hose).tube([[.42, .40, -.20], [.40, .38, -.29], [.30, .33, -.40], [.22, .28, -.62]], .055, { seg: lo ? 8 : 16, f: .10, bend: 6 }); O.use(M.blackSteel).bar([.42, 1.36, .18], [.42, 1.36, .02], .03, .02, .002); O.at([.42, 1.36, -.06], null, g => g.lathe([[.090, -.018], [.094, -.016], [.094, .016], [.090, .018]], lo ? 12 : 22)); for (const y of [.50, .84]) O.bar([.42, y, .18], [.42, y, .09], .06, .02, .002);
  // exhaust: silencer standing on the frame, perforated heat shield, curved tip
  O.use(M.exhaust).tube([[.36, -.02, -.95], [.46, -.05, -.72], [.50, -.05, -.34], [.66, .00, -.05], [.78, .10, .04], [.78, .36, .04]], .042, { seg: lo ? 8 : 14, f: .12, bend: 6 }); O.at([.78, 0, .04], null, g => { g.lathe([[.042, .30], [.082, .34], [.088, .36], [.088, 1.12], [.082, 1.14], [.044, 1.19]], lo ? 12 : 24, { crease: 25, wear: .3 }); g.lathe([[.044, 1.18], [.044, 1.82]], lo ? 10 : 18);
    g.use(X.heat).lathe([[.106, .40], [.106, 1.10]], lo ? 10 : 22, { arc: Math.PI * 1.25 }); g.lathe([[.104, 1.10], [.104, .40]], lo ? 10 : 22, { arc: Math.PI * 1.25 }); if (!lo) { g.use(M.voidBlack); for (let i = 0; i < 11; i++) for (let j = 0; j < 9; j++) { const a = .24 + i * .345, y = .46 + j * .072; g.at([.1064 * Math.cos(a), y, .1064 * Math.sin(a)], [0, -a, 0], q => q.at([0, 0, 0], [0, 0, -Math.PI / 2], w => w.lathe([[.0125, 0], [0, .0002]], 7))); } } g.use(X.galv); for (const y of [.43, 1.07]) g.lathe([[.107, y - .011], [.1095, y - .010], [.1095, y + .010], [.107, y + .011]], lo ? 10 : 22, { arc: Math.PI * 1.25 }); });
  O.use(M.exhaust).tube([[.78, 1.80, .04], [.78, 1.93, .04], [.78, 2.00, .085], [.78, 2.045, .19]], .045, { seg: lo ? 9 : 16, f: .10, bend: 6, caps: false }); O.at([.78, 2.042, .183], [-.40, 0, 0], g => { g.use(M.exhaust).lathe([[.045, -.004], [.048, 0], [.048, .008], [.041, .008], [.040, -.03]], lo ? 9 : 16, { axis: 'z' }); g.use(M.voidBlack).lathe([[.042, -.02], [0, -.0199]], 12, { axis: 'z' }); }); O.use(M.blackSteel).bar([.78, 1.34, .18], [.78, 1.34, .08], .05, .012, .002); O.at([.78, 1.34, .04], null, g => g.lathe([[.045, -.02], [.049, -.018], [.049, .018], [.045, .02]], 14));
}

// ============================================================================================================== drop-side flatbed
export const DECK = .44;
function bed(P, O, L, sym, lo) {
  const z0 = .28, z1 = 2.50, zc = (z0 + z1) / 2, W2 = 1.075, H = .40, yT = DECK + H;
  // sub-frame on spring-loaded mounts, bearers, planked deck
  sym(() => { O.use(M.frame).rbox(.38, .155, zc, .06, .27, z1 - z0 - .08, .006); O.use(M.blackSteel); rail(O, [[-.030, -.075], [.0, -.075], [.0, .035], [-.030, .035]], [[W2, .400, z0], [W2, .400, z1]], [1, 0, 0]); 
    // stake pockets along the rub rail
    for (let i = 0; i < 6; i++) { const z = z0 + .20 + i * .365; O.use(M.blackSteel).rbox(W2 + .012, .372, z, .030, .085, .075, .004); if (!lo) O.use(M.voidBlack).rbox(W2 + .0135, .4155, z, .018, .002, .052, 0); }
  });
  O.use(M.frame); for (let i = 0; i < 6; i++) O.rbox(0, .328, z0 + .16 + i * .385, 2.08, .070, .055, .004); 
  { const n = 11, w = (2 * W2 - .02) / n; for (let i = 0; i < n; i++) O.use(i % 3 === 1 ? X.plankD : X.plank).rbox(-W2 + .01 + w * (i + .5), DECK - .030, zc, w - .008, .060, z1 - z0 - .03, .004); O.use(X.galv); for (const f of [2, 5, 8]) O.rbox(-W2 + .01 + w * (f + 1), DECK + .001, zc, .030, .006, z1 - z0 - .03, .002); }
  // boards: painted folded steel with pressed swages, hinged on the rub rail, over-centre latches
  const board = (len, tf) => { const h = H - .012; for (const g of [P, O]) g.push(tf); const c = len / 2; // local: x along, y up, z outwards
    P.use(M.paint).prism([[-c, .006], [c, .006], [c, h], [-c, h]], .034, { r: .005, c: .008, step: .4, back: true }); for (const y of [.115, .275]) { const q = [[-c + .05, -.036], [c - .05, -.036], [c - .05, .036], [-c + .05, .036]]; P.at([0, y, .014], null, g => g.prism(q, .016, { r: .012, c: .030, back: false, step: .5 })); }
    O.use(M.blackSteel).rbox(0, h + .004, -.017, len - .004, .016, .044, .004); const nh = Math.max(3, Math.round(len / .55)); for (let i = 0; i < nh; i++) { const x = -c + .16 + (len - .32) * i / (nh - 1); O.use(M.blackSteel).rbox(x, .060, .016, .055, .135, .008, .003); O.at([x, -.006, .012], null, g => g.cyl(.012, .085, 9, { axis: 'x', wear: 1 })); if (!lo) for (const y of [.035, .100]) O.bolt([x, y, .020], [0, 0, 1], .0065); }
    for (const s of [-1, 1]) { O.use(X.galv).rbox(s * (c - .035), .235, .020, .038, .105, .012, .004); O.at([s * (c - .035), .275, .030], [0, 0, 0], g => { g.cyl(.009, .050, 8, { axis: 'x' }); g.bar([0, 0, .004], [0, -.105, .016], .020, .009, .002, [1, 0, 0]); }); } for (const g of [P, O]) g.pop(); };
  const T = (x, y, z, ry) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), half = (z1 - z0) / 2 - .06;
  for (const s of [-1, 1]) for (const k of [-1, 1]) board(half - .035, T(s * (W2 + .010), DECK, zc + k * (half / 2 + .022), s * Math.PI / 2));
  board(2 * W2 - .10, T(0, DECK, z1 + .010, 0));
  O.use(M.blackSteel); for (const s of [-1, 1]) for (const z of [z0 + .025, zc, z1 - .025]) { O.rbox(s * (W2 - .010), DECK + H / 2 - .01, z, .055, H + .02, z === zc ? .036 : .050, .005); O.use(X.galv).rbox(s * (W2 - .010), yT + .004, z, .060, .010, .055, .003); O.use(M.blackSteel); }
  // headboard: posts, sheet lower half, bar guard above
  P.use(M.paint).at([0, DECK, z0 + .006], [0, Math.PI, 0], g => g.prism([[-1.02, .0], [1.02, .0], [1.02, .46], [-1.02, .46]], .012, { r: .004, c: .01, step: .5 })); O.use(M.blackSteel); O.tube([[-1.04, DECK, z0 + .02], [-1.04, 1.24, z0 + .02], [-.92, 1.40, z0 + .02], [.92, 1.40, z0 + .02], [1.04, 1.24, z0 + .02], [1.04, DECK, z0 + .02]], .026, { seg: lo ? 7 : 12, f: .06 }); O.tube([[-1.04, .925, z0 + .02], [1.04, .925, z0 + .02]], .018, { seg: 8 }); for (let i = 0; i < 7; i++) { const x = -.84 + i * .28; O.bar([x, .93, z0 + .02], [x, 1.39, z0 + .02], .030, .010, .002, [0, 0, 1]); } O.bar([-1.02, 1.16, z0 + .028], [1.02, 1.16, z0 + .028], .010, .030, .002); 
  // load frames: removable stake rack either side of the centre bay. Mission loads are lashed to it
  for (const s of [-1, 1]) { O.use(M.blackSteel); const x = s * .80; for (const z of [.86, 1.40, 1.96]) { O.bar([x, DECK, z], [x, .95, z], .040, .040, .004); O.rbox(x, DECK + .006, z, .10, .012, .10, .003); if (!lo) for (const k of [-1, 1]) O.bolt([x, DECK + .012, z + k * .036], [0, 1, 0], .007); } O.tube([[x, .945, .84], [x, .945, 1.98]], .020, { seg: 9 }); O.tube([[x, .820, .84], [x, .820, 1.98]], .014, { seg: 8 }); }
  if (!lo) for (const s of [-1, 1]) for (const z of [.52, 1.12, 1.70, 2.28]) O.use(X.galv).at([s * .98, DECK + .004, z], null, g => { g.lathe([[.034, -.002], [.034, .003], [.018, .004]], 12); g.tube([[-.020, .002, 0], [-.020, .026, 0], [.020, .026, 0], [.020, .002, 0]], .005, { seg: 6, f: .016 }); });
  // stowage that leaves when a mission load comes aboard: chest, tarpaulin roll, chain and pry bar
  O.rigid(BONE.TOOLBOX, () => { O.at([-.18, DECK, 1.06], null, g => { g.use(X.galv).rbox(0, .20, 0, 1.02, .40, .46, .012); g.rbox(0, .412, 0, 1.05, .034, .49, .010); g.use(M.blackSteel); for (const x of [-.34, .34]) { g.rbox(x, .345, .238, .07, .10, .016, .004); g.rbox(x, .345, .248, .03, .05, .012, .003); } for (const s of [-1, 1]) g.tube([[s * .515, .26, -.09], [s * .548, .24, -.08], [s * .548, .24, .08], [s * .515, .26, .09]], .009, { seg: 7, f: .02 }); });
    O.use(M.canvas).at([0, DECK + .125, 1.72], null, g => { g.tube([[-.62, 0, 0], [-.58, 0, 0], [.58, 0, 0], [.62, 0, 0]], .125, { seg: lo ? 9 : 20, f: 0, rad: t => t < .01 || t > .99 ? .6 : .95 + .05 * Math.sin(t * 9) }); g.use(M.strap); for (const x of [-.36, .36]) g.at([x, 0, 0], null, q => q.lathe([[.121, -.02], [.124, -.018], [.124, .018], [.121, .02]], 18, { axis: 'x' })); }); O.use(M.jerry); for (const x of [.52, .67]) { O.rbox(x, DECK + .215, 1.06, .135, .43, .33, .030); O.use(M.jerry).tube([[x, DECK + .43, .98], [x, DECK + .465, .99], [x, DECK + .465, 1.09], [x, DECK + .43, 1.10]], .009, { seg: 6, f: .02 }); } });
  // rear beam: lamp boxes, jaw coupling, D-rings
  O.use(M.blackSteel); O.hexa([[-1.00, -.06, 2.40], [1.00, -.06, 2.40], [-1.00, .10, 2.40], [1.00, .10, 2.40], [-.97, -.05, 2.50], [.97, -.05, 2.50], [-1.00, .09, 2.52], [1.00, .09, 2.52]], .009);
  O.use(M.frame).rbox(0, .02, 2.36, .82, .16, .06, .005); O.use(M.cast).at([0, .015, 2.52], null, g => { g.cyl(.095, .024, 20, { axis: 'z', wear: 1 }); g.hexa([[-.035, .022, 0], [.035, .022, 0], [-.030, .052, 0], [.030, .052, 0], [-.060, .030, .13], [.060, .030, .13], [-.055, .052, .13], [.055, .052, .13]], .006); g.hexa([[-.035, -.052, 0], [.035, -.052, 0], [-.030, -.022, 0], [.030, -.022, 0], [-.060, -.052, .13], [.060, -.052, .13], [-.055, -.030, .13], [.055, -.030, .13]], .006); g.use(M.zinc).at([0, .012, .095], null, q => { q.cyl(.017, .15, 12); q.at([0, .085, 0], null, w => w.cyl(.026, .014, 12)); }); }); if (!lo) for (let i = 0; i < 4; i++) O.use(M.zinc).bolt([.068 * Math.cos(i * 1.571 + .785), .015 + .068 * Math.sin(i * 1.571 + .785), 2.532], [0, 0, 1], .009);
  sym(s => { O.use(M.blackPoly).rbox(.83, .255, 2.505, .34, .135, .075, .010); O.use(M.blackSteel).rbox(.83, .335, 2.49, .36, .010, .10, .002); O.bar([.70, .09, 2.46], [.70, .20, 2.47], .04, .03, .003); O.bar([.96, .09, 2.46], [.96, .20, 2.47], .04, .03, .003); O.use(M.chrome).rbox(.83, .255, 2.5435, .310, .100, .002, 0);
    const cell = (m, x, w) => L.use(m).at([x, .255, 2.552], null, g => g.rbox(0, 0, 0, w, .098, .018, .006)); cell(M.lampInd, .950, .070); cell(M.lampTail, .870, .080); cell(M.lampBrake, .785, .080); cell(M.lampRev, .710, .062); if (!lo) { O.use(M.blackSteel); for (const y of [.228, .282]) O.tube([[.660, y, 2.545], [.665, y, 2.575], [.995, y, 2.575], [1.0, y, 2.545]], .0045, { seg: 6, f: .012 }); }
    O.use(M.shackle).at([.42, .01, 2.535], [-.3, 0, 0], g => g.tube([[-.030, .0, 0], [-.036, -.07, 0], [0, -.120, 0], [.036, -.07, 0], [.030, 0, 0]], .011, { seg: 9, f: .035 })); O.use(M.blackSteel).rbox(.42, .015, 2.53, .034, .085, .05, .006);
    O.use(X.white).at([.46, .20, 2.512], null, g => { if (s < 0) return; g.prism([[-.17, -.038], [.17, -.038], [.17, .038], [-.17, .038]], .003, { r: .001, c: .008 }); if (!lo) g.at([0, 0, .001], null, q => letters(q.use(X.stencil), 'IH 48-06', .046, .007, .001)); }); });
  O.use(M.blackSteel).rbox(.46, .16, 2.49, .10, .16, .02, .003);
  O.use(X.stencil).at([0, DECK + .196, z1 + .0120], null, g => letters(g, 'IRONHORN', .066, .013, .002));
}
