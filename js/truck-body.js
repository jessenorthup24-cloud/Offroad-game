// Bulldog bodywork: sheet-metal panels, glass, trim, bumpers, rack and expedition kit.
// Truck-local metres, forward -Z, right +X, origin at the top of the frame rails midway between the axles.
import * as THREE from 'three';
import { smooth, mulberry } from './noise.js';
import { v3 } from './truck-geo.js';
import { M, BONE } from './truck-parts.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// ---- master surfaces -------------------------------------------------------------------------------------------------------
// half-width of the body side at (z,y): barrel-shaped lower body, swage line, tumblehome above the belt, plan taper to the nose
export function sideX(z, y) {
  const lo = .930 - .034 * ((y - .40) / .55) ** 2, up = .908 - .150 * (y - .85);
  let x = smin(lo, up, .035); x += .010 * smooth(.640, .596, y) - .035 * smooth(.02, -.14, y) - .010 * (z / 1.6) ** 2 - .048 * smooth(-.85, -2.3, z);
  return x;
}
const SIDE = off => { const f = (z, y, o) => o.set(sideX(z, y) + off, y, z); f.cuts = [.595, .604, .613, .623, .632, .641, .834, .850, .866]; return f; };
const SIDEc = off => (z, y, o) => o.set(sideX(z, y) + off, y, z); // coarse version for hidden structure
const hoodS = z => Math.max(0, (-.70 - z) / 1.5);
export const fenderY = z => { const s = hoodS(z); return .800 - .026 * s - .034 * s * s; };
const hoodY = (x, z) => { const a = Math.abs(x); return fenderY(z) + .030 - .016 * (x / .62) ** 2 + .020 * smooth(.40, .33, a) * smooth(-2.18, -1.95, z) * smooth(-.72, -.86, z); };
const screenZ = (x, y) => -.628 + (y - .86) * .30 - .040 * (1 - (x / .82) ** 2);
const frontZ = (x, y) => -2.214 + .040 * (x / .8) ** 2 + .035 * (y - .1);
const rearZ = (x, y) => 2.196 - .012 * (x / .8) ** 2;
const roofY = (x, z) => 1.622 - .030 * (x / .78) ** 2 - .012 * ((z - .2) / .6) ** 2;
// squared-off wheel-arch opening, t 0..1 from the front foot, over the top, to the rear foot
const ARCH = { a: .625, b: .64, yc: -.285, n: 2.7 };
function archPt(zc, t, yFoot, grow = 0) {
  const a = ARCH.a + grow, b = ARCH.b + grow, a0 = Math.asin(Math.sign(yFoot - ARCH.yc) * Math.abs((yFoot - ARCH.yc) / b) ** (ARCH.n / 2));
  const th = Math.PI - a0 + (a0 * 2 - Math.PI) * t, c = Math.cos(th), s = Math.sin(th), e = 2 / ARCH.n;
  return [zc + a * Math.sign(c) * Math.abs(c) ** e, ARCH.yc + b * Math.sign(s) * Math.abs(s) ** e];
}
// arch polyline from a foot at height y0 in front of the wheel to a foot at y1 behind it
const arch = (zc, y0, y1, n) => { const o = [[archFoot(zc, y0, -1), y0]]; for (let i = 1; i < n; i++) { const p = archPt(zc, i / n, Math.min(0, y0, y1)); if (p[1] > (i < n / 2 ? y0 : y1) + .012) o.push(p); } o.push([archFoot(zc, y1, 1), y1]); return o; };
const archFoot = (zc, y, s) => zc + s * ARCH.a * (1 - Math.abs((y - ARCH.yc) / ARCH.b) ** ARCH.n) ** (1 / ARCH.n);
const ZF = -1.525, ZR = 1.525;

export function buildBody(G) {
  const { P, O, L, W } = G, lo = O.detail < .7, sym = fn => { for (const g of [P, O, L, W]) g.push(new THREE.Matrix4().makeScale(1, 1, 1)); fn(1); for (const g of [P, O, L, W]) { g.pop(); g.push(new THREE.Matrix4().makeScale(-1, 1, 1)); } fn(-1); for (const g of [P, O, L, W]) g.pop(); };
  const nA = lo ? 10 : 26, flat = { c: 0 };
  P.use(M.paint);

  // ======== front fenders: one pressing, side + rolled top + return behind the headlamp ========
  sym(side => {
    P.use(M.paint);
    const A = arch(ZF, .10, -.105, nA).map(p => [p[0], p[1], { c: 0, r: .006, d: .03 }]);
    A[0][2] = { c: .004, r: .006, d: .028 };           // bottom front edge
    P.panel([[-2.165, .10, { r: .022, d: .06, c: .03 }], [-2.205, fenderY(-2.2) - .012, { r: .045, l: [-.215, .002, 0], c: .055 }], [-1.4, fenderY(-1.4), { c: 0, r: .045, l: [-.23, .004, 0] }], [-.628, fenderY(-.63), { r: .005, d: .03, c: .012 }], [-.628, -.105, { r: .004, d: .028, c: .012 }], ...A.reverse()], SIDE(0), { hint: [1, 0, 0], r: .006, d: .03, step: .08, maxLen: .20 });
    // moulded side vent behind the arch
    O.use(M.blackPoly).panel([[-.87, .40], [-.70, .40], [-.70, .56], [-.84, .56]], SIDE(.006), { r: .005, d: .02, c: .018 });
    for (let i = 0; i < 4; i++) O.use(M.voidBlack).panel([[-.835 + i * .008, .425 + i * .031], [-.715, .425 + i * .031], [-.715, .441 + i * .031], [-.831 + i * .008, .441 + i * .031]], SIDE(.0072), { r: .001, d: .002, c: .005, wear: 0 });
    // inner wheel house + splash liner
    O.use(M.liner); const well = (zc, x0, x1, y0, y1) => O.grid(lo ? 10 : 20, 2, (u, v, o) => { const q = u < .04 ? [archFoot(zc, y0, -1), y0] : u > .96 ? [archFoot(zc, y1, 1), y1] : archPt(zc, u, 0, .012); o.set(sideX(q[0], q[1]) - .012 + (x0 - sideX(q[0], q[1])) * v, q[1], q[0]); }, (p, h) => h.set(0, -.3 - p.y, zc - p.z));
    well(ZF, .47, 0, .02, -.12); well(ZR, .50, 0, -.12, .02);
    for (const [zc, xi] of [[ZF, .47], [ZR, .50]]) { const q = []; for (let i = 0; i <= nA; i++) { const a = archPt(zc, i / nA, 0, .02); q.push([a[0], Math.max(-.02, a[1])]); } O.panel(q.map(p => [p[0], p[1], flat]), (z, y, o) => o.set(xi, y, z), { hint: [1, 0, 0], r: .001, d: .002, wear: 0, maxLen: 2 }); }
  });

  // ======== hood with power bulge, cowl ========
  P.panel([[-.628, -.712, { r: .008, d: .025, c: .012 }], [.628, -.712, { r: .012, d: .028, c: .02 }], [.612, -2.19, { r: .040, d: .055, c: .05 }], [-.612, -2.19, { r: .012, d: .028, c: .05 }]], (x, z, o) => o.set(x, hoodY(x, z), z), { hint: [0, 1, 0], step: .07, tol: .0009 });
  P.panel([[-.80, -.622, { r: .004, d: .03, c: .01 }], [.80, -.622, { r: .006, d: .03, c: .01 }], [.80, -.702, { c: .01 }], [-.80, -.702, { c: .01 }]], (x, z, o) => o.set(x, .828 - .03 * (x / .8) ** 2, z), { hint: [0, 1, 0], r: .006 });
  O.use(M.blackPoly); for (const s of [-1, 1]) O.panel([[s * .52 - .11, -.690], [s * .52 + .11, -.690], [s * .52 + .11, -.640], [s * .52 - .11, -.640]], (x, z, o) => o.set(x, .832 - .03 * (x / .8) ** 2, z), { hint: [0, 1, 0], r: .003, d: .01, c: .008 });
  O.use(M.voidBlack); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * .52 - .092 + i * .023; O.rbox(x, .8355 - .03 * (x / .8) ** 2, -.665, .010, .002, .036, 0); }
  // hood vents (louvred inserts either side of the bulge), latches and hinges
  sym(() => {
    O.use(M.blackPoly).panel([[.40, -1.52], [.54, -1.52], [.52, -1.12], [.43, -1.12]], (x, z, o) => o.set(x, hoodY(x, z) + .004, z), { hint: [0, 1, 0], r: .004, d: .012, c: .02 });
    for (let i = 0; i < 6; i++) { const z = -1.47 + i * .062; O.use(M.voidBlack).rbox(.475, hoodY(.475, z) + .0052, z, .072 - i * .002, .002, .018, 0); O.use(M.blackPoly).hexa([[.436, hoodY(.44, z) + .003, z - .022], [.514, hoodY(.51, z) + .003, z - .022], [.436, hoodY(.44, z) + .016, z - .020], [.514, hoodY(.51, z) + .016, z - .020], [.436, hoodY(.44, z) + .003, z - .006], [.514, hoodY(.51, z) + .003, z - .006], [.436, hoodY(.44, z) + .010, z + .002], [.514, hoodY(.51, z) + .010, z + .002]], .002); }
    O.use(M.blackSteel).at([.655, fenderY(-1.9) + .006, -1.86], [0, 0, 0], g => { g.use(M.rubber).rbox(0, .004, 0, .040, .012, .075, .004); g.tube([[-.012, .012, -.03], [-.012, .018, .03]], .005, { seg: 6 }); g.use(M.zinc).rbox(-.03, .012, .036, .03, .008, .022, .002); });
    O.use(M.blackSteel).at([.46, .842, -.708], [.05, 0, 0], g => { g.rbox(0, 0, -.03, .06, .010, .07, .003); g.cyl(.008, .062, 8, { axis: 'x' }); g.bolt([-.015, .005, -.045], [0, 1, 0], .006); g.bolt([.015, .005, -.045], [0, 1, 0], .006); });
    // grab bar on the fender top (tube with feet)
  });

  // ======== nose: painted headlamp surround with real openings, black grille ========
  const NOSE = (x, y, o) => o.set(x, y, frontZ(x, y)), circ = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a), { c: 0, r: .010, d: .05 }]; });
  P.use(M.paint).panel([[-.800, .112], [.800, .112], [.785, .696], [-.785, .696]], NOSE, { hint: [0, 0, -1], r: .012, d: .04, c: .03, holes: [circ(-.66, .5, .112, lo ? 18 : 32), circ(.66, .5, .112, lo ? 18 : 32), [[-.500, .310], [.500, .310], [.515, .648], [-.515, .648]].map(p => [...p, { r: .012, d: .06, c: .045 }]), [[-.40, .150], [.40, .150], [.42, .255], [-.42, .255]].map(p => [...p, { r: .008, d: .04, c: .02 }])] });
  P.panel([[-.835, .62], [.835, .62], [.835, .738], [-.835, .738]], (x, y, o) => o.set(x, y, -2.158 + .02 * (x / .8) ** 2), { hint: [0, 0, -1], r: .012, d: .12, c: .02, wear: .3 }); // slam panel behind the hood lip
  O.use(M.voidBlack).panel([[-.58, .10, flat], [.58, .10, flat], [.58, .70, flat], [-.58, .70, flat]], (x, y, o) => o.set(x, y, -2.095), { hint: [0, 0, -1], r: .001, d: .001, wear: 0 });
  O.use(M.alloyDark); if (!lo) for (let i = 0; i < 34; i++) O.rbox(-.495 + i * .030, .48, -2.10, .003, .34, .006, 0);           // radiator fins
  O.use(M.blackPoly).sweep([[0, .0], [.012, .0], [.018, .008], [.018, .02]], O._round([[-.500, .310], [.500, .310], [.515, .648], [-.515, .648]], { r: 0, d: 0, c: .045 }, .2, lo, true).map(q => ({ p: v3(q.u, q.v, frontZ(q.u, q.v) + .012), x: v3(-q.nu, -q.nv, 0), y: v3(0, 0, 1) })), { closed: true });
  for (let i = 0; i < 6; i++) { const y = .345 + i * .054; if (i === 2 || i === 3) continue; const z = frontZ(0, y); O.hexa([[-.515, y - .010, z + .012], [.515, y - .010, z + .012], [-.515, y + .004, z + .008], [.515, y + .004, z + .008], [-.515, y + .004, z + .058], [.515, y + .004, z + .058], [-.515, y + .016, z + .052], [.515, y + .016, z + .052]], .003); }
  for (const x of [-.34, -.17, 0, .17, .34]) O.rbox(x, .48, frontZ(x, .48) + .045, .010, .33, .03, .002);
  O.rbox(0, .479, frontZ(0, .479) + .022, 1.03, .094, .024, .005);
  O.use(M.alu).at([0, .479, frontZ(0, .479) + .004], [0, Math.PI, 0], g => g.text('BULLDOG', .062, .010, .55));
  O.use(M.blackPoly); for (let i = 0; i < 9; i++) O.rbox(-.36 + i * .09, .20, frontZ(0, .2) + .03, .012, .11, .035, .002);
  sym(s => headlamp(O, L, W, lo));

  // ======== cab side: A-pillar, cant rail, B-pillar and quarter in one C-shaped pressing ========
  const wq = [[.445, .905], [.700, .905], [.700, 1.425], [.445, 1.425]], wd = [[-.488, .905], [.288, .905], [.288, 1.440], [-.338, 1.440]];
  const doorOut = [[-.606, -.055, { c: .05 }], [.352, -.055, { c: .05 }], [.352, 1.492, { c: .055 }], [-.352, 1.492, { c: .05 }], [-.548, .868, { c: .03 }], [-.606, .845, { c: .03 }]];
  sym(side => {
    P.use(M.paint).panel([[.364, -.118], [.784, -.118, { r: .010 }], [.784, 1.536, { r: .024, d: .05, c: .035 }], [-.408, 1.536, { r: .012, d: .035, c: .02 }], [-.636, .800, { r: .005, c: .01 }], [-.600, .858, { c: .02 }], [-.562, .876, { c: .02 }], [-.363, 1.504, { c: .055 }], [.364, 1.504, { c: .055 }]], SIDE(0), { r: .006, d: .032, c: .012, maxLen: .20, holes: [wq.map(p => [...p, { c: .05, r: .008, d: .028 }])] });
    P.panel(doorOut, SIDE(.0005), { r: .006, d: .032, maxLen: .20, holes: [wd.map(p => [...p, { c: .045, r: .008, d: .028 }])] });
    P.panel([[-.622, -.120], [.358, -.120], [.358, -.066], [-.622, -.066]], SIDE(-.004), { r: .006, d: .03, c: .01 });       // sill
    // dark body structure behind the shut lines
    O.use(M.jamb).panel([[-.66, -.115, flat], [.80, -.115, flat], [.80, 1.53, flat], [-.41, 1.53, flat], [-.63, .80, flat]], SIDEc(-.030), { r: .001, d: .002, wear: 0, tol: .008, step: .3, holes: [wq, wd].map(w => w.map(p => [p[0], p[1], { c: .04 }])) });
    // glazing + rubber
    W.use(side > 0 ? M.glass : M.glass); for (const w of [wq, wd]) { W.panel(w.map(p => [...p, { c: .045 }]), SIDE(-.016), { r: .001, d: .002, wear: 0, maxLen: .4 }); O.use(M.rubber).rim(w.map(p => [...p, { c: .045 }]), SIDE(-.004), .0085, { inset: .006, depth: .004, hole: true }); }
    O.rim(doorOut, SIDE(0), .006, { inset: -.006, depth: .022, seg: 5 });
    O.use(M.blackPoly).bar([sideX(-.50, .89) + .001, .889, -.50], [sideX(.29, .89) + .001, .889, .298], .010, .014, .003);  // waist seal
    // door handle: recessed cup + pull
    O.use(M.blackPoly).panel([[.145, .735], [.318, .735], [.318, .800], [.145, .800]], SIDE(.002), { r: .005, d: .012, c: .02 });
    O.use(M.voidBlack).panel([[.165, .745], [.262, .745], [.262, .790], [.165, .790]], SIDE(.0032), { r: .001, d: .002, c: .016, wear: 0 });
    { const x = sideX(.22, .78); O.use(M.blackPoly).tube([[x + .004, .776, .155], [x + .030, .776, .172], [x + .030, .774, .268], [x + .004, .774, .290]], .0095, { seg: 8, f: .018 }); O.use(M.zinc).at([x + .003, .768, .298], [0, 0, -Math.PI / 2], g => g.cyl(.009, .008, 12)); }
    // exposed hinges
    for (const y of [.18, .70]) { const x = sideX(-.615, y); O.use(M.blackSteel).at([x + .012, y, -.617], null, g => { g.cyl(.011, .085, 10, { wear: 1 }); g.rbox(-.004, 0, .042, .010, .060, .075, .003); g.rbox(-.004, 0, -.036, .010, .060, .060, .003); g.bolt([.001, .015, .06], [1, 0, 0], .007); g.bolt([.001, -.015, .06], [1, 0, 0], .007); g.bolt([.001, 0, -.05], [1, 0, 0], .007); }); }
    // black protective mould along the lower door
    O.use(M.blackPoly).panel([[-.600, .055], [.345, .055], [.345, .140], [-.600, .140]], SIDE(.010), { r: .007, d: .016, c: .014 });
    O.panel([[.372, .055], [.80, .055], [.80, .140], [.372, .140]], SIDE(.010), { r: .007, d: .016, c: .014 });
    // rain gutter with a real channel, continuing down the A pillar as a drip edge
    { const fr = [], pts = [[.80, 1.546], [.4, 1.546], [0, 1.546], [-.36, 1.546], [-.402, 1.540], [-.43, 1.50], [-.57, 1.04]]; for (const [z, y] of O.fillet(pts.map(p => v3(0, p[1], p[0])), .04, lo ? 2 : 4, false).map(p => [p.z, p.y])) fr.push({ p: v3(sideX(z, y) - .004, y, z), x: v3(1, 0, 0), y: v3(0, 1, 0) }); for (let i = 0; i < fr.length; i++) { const a = fr[Math.max(0, i - 1)].p, b = fr[Math.min(fr.length - 1, i + 1)].p, t = b.clone().sub(a).normalize(); fr[i].y = v3(0, 0, 0).crossVectors(t, v3(1, 0, 0)).normalize(); } P.use(M.paint).sweep([[-.012, -.004], [.012, -.005], [.017, 0], [.017, .012], [.013, .012], [.012, .003], [-.012, .004]].reverse(), fr, { crease: 60, caps: true, wear: .7 }); }
    // mirror
    O.use(M.blackPoly).tube([[sideX(-.50, .93) - .01, .93, -.485], [1.02, .945, -.52], [1.075, 1.0, -.52]], .011, { seg: 8, f: .04 }); O.tube([[sideX(-.45, 1.17) - .01, 1.16, -.415], [1.03, 1.19, -.50], [1.075, 1.16, -.52]], .009, { seg: 8, f: .03 });
    O.at([1.085, 1.085, -.525], [0, side > 0 ? -.12 : -.12, 0], g => { g.use(M.blackPoly).panel([[-.075, -.13], [.075, -.13], [.080, .13], [-.070, .13]], (x, y, o) => o.set(x, y, -.030 + .5 * x * x + .8 * y * y * .3), { hint: [0, 0, -1], r: .018, d: .050, c: .03 }); g.prism([[-.074, -.129], [.074, -.129], [.079, .129], [-.069, .129]], .004, { r: .002, c: .03 }); g.at([0, 0, .006], null, q => q.use(M.mirror).prism([[-.064, -.118], [.064, -.118], [.069, .118], [-.059, .118]], .005, { r: .001, c: .025 })); });
  });
  // fuel filler (left quarter), expedition snorkel (right A pillar)
  O.at([-sideX(.57, .50), .50, .575], [0, 0, Math.PI / 2], g => { g.use(M.blackPoly).lathe([[.078, -.004], [.078, .006], [.070, .010], [.058, .010], [.055, -.004]], 24, { wear: 1 }); g.use(M.blackPoly).lathe([[.054, .0], [.052, .010], [.046, .014], [0, .015]], 20); g.rbox(0, .018, 0, .014, .012, .076, .004); for (let i = 0; i < 6; i++) g.bolt([.068 * Math.cos(i * 1.047), .009, .068 * Math.sin(i * 1.047)], [0, 1, 0], .0045); });
  snorkel(O);

  // ======== windscreen frame, glass, wipers ========
  const SCR = (x, y, o) => o.set(x, y, screenZ(x, y)), ws = [[-.800, .905], [.800, .905], [.722, 1.482], [-.722, 1.482]];
  P.use(M.paint).panel([[-.885, .835, { d: .03 }], [.885, .835], [.797, 1.548, { r: .030, d: .05 }], [-.797, 1.548]], SCR, { hint: [0, .2, -1], r: .012, d: .03, c: .02, holes: [ws.map(p => [...p, { c: .06, r: .008, d: .024 }])], maxLen: .25 });
  W.use(M.windscreen).panel(ws.map(p => [...p, { c: .055 }]), (x, y, o) => o.set(x, y, screenZ(x, y) + .010), { hint: [0, 0, -1], r: .001, d: .002, maxLen: .3 });
  O.use(M.rubber).rim(ws.map(p => [...p, { c: .055 }]), SCR, .010, { hint: [0, 0, -1], inset: .007, depth: .002, hole: true });
  for (const [b, px] of [[BONE.WIPL, -.50], [BONE.WIPR, .18]]) O.rigid(b, () => { // wipers parked, blade lying toward +X
    const z = y => screenZ(px + .2, y) - .006; O.use(M.blackSteel).at([px, .868, z(.868) - .012], [.29 - Math.PI / 2, 0, 0], g => { g.cyl(.013, .024, 12); }); const p = (x, y, k) => [px + x, .868 + y, screenZ(px + x, .868 + y) - k];
    O.tube([p(0, 0, .020), p(.10, .020, .024), p(.28, .050, .018)], .0052, { seg: 6, f: .03 }); O.bar(p(.05, .048, .012), p(.55, .062, .012), .007, .012, .002); O.use(M.rubber).bar(p(.04, .046, .002), p(.56, .060, .002), .012, .004, 0);
  });

  // ======== roof ========
  P.use(M.roof).panel([[-.782, -.372, { r: .035, d: .05, c: .07 }], [.782, -.372, { r: .040, d: .055, c: .07 }], [.782, .784, { r: .040, d: .055, c: .07 }], [-.782, .784, { r: .040, d: .055, c: .07 }]], (x, z, o) => { const rib = !lo ? .006 * (Math.abs(x) < .62 ? smooth(.028, .016, Math.abs((((x + 5.0) / .155) % 1) - .5) * .155) * smooth(-.27, -.22, z) * smooth(.70, .64, z) : 0) : 0; o.set(x, roofY(x, z) + rib, z); }, { hint: [0, 1, 0], tol: .0016, step: .1 });
  // ======== cab rear wall ========
  const rw = [[-.50, .93], [.50, .93], [.47, 1.38], [-.47, 1.38]];
  P.use(M.paint).panel([[-.862, -.02], [.862, -.02], [.862, .86, { c: 0 }], [.775, 1.545, { r: .03 }], [-.775, 1.545], [-.862, .86, { c: 0 }]], (x, y, o) => o.set(x, y, .790 - .01 * (x / .8) ** 2), { hint: [0, 0, 1], r: .012, d: .03, c: .03, holes: [rw.map(p => [...p, { c: .05, r: .008, d: .024 }])] });
  W.use(M.glass).panel(rw.map(p => [...p, { c: .05 }]), (x, y, o) => o.set(x, y, .776), { hint: [0, 0, 1], r: .001, d: .002, maxLen: .6 }); O.use(M.rubber).rim(rw.map(p => [...p, { c: .05 }]), (x, y, o) => o.set(x, y, .786), .009, { hint: [0, 0, 1], inset: .006, hole: true });

  tray(P, O, L, sym, lo, nA); flares(O, sym, lo); bumpers(O, L, sym, lo); rack(O, L, W, sym, lo); kit(O, sym, lo);
}

// ---- projector headlamp in a black bezel --------------------------------------------------------------------------------
function headlamp(O, L, W, lo) {
  O.at([.66, .5, -2.196], [-Math.PI / 2, 0, 0], g => { // local +Y points forward
    g.use(M.blackPoly).lathe([[.090, -.012], [.090, .010], [.095, .020], [.104, .021], [.110, .014], [.110, -.02]].reverse(), lo ? 30 : 36);
    g.use(M.chrome).lathe([[.012, -.070], [.040, -.066], [.066, -.048], [.082, -.022], [.090, .006]].reverse(), lo ? 26 : 30, { crease: 60 }); // reflector bowl
    g.use(M.blackPoly).lathe([[.089, -.004], [.060, -.012], [.046, -.02], [.046, .000], [.041, .002]], lo ? 14 : 28);
    g.use(M.blackPoly).rbox(0, -.012, 0, .176, .012, .012, .002);
  });
  L.at([.66, .5, -2.196], [-Math.PI / 2, 0, 0], g => {
    g.use(M.lampHead).lathe([[.042, .000], [.036, .012], [.024, .021], [.010, .025], [0, .0255]], lo ? 14 : 24, { crease: 80 }); // projector lens
    g.use(M.lampDRL).lathe([[.076, .0045], [.080, .0085], [.084, .0085], [.088, .0045]].reverse(), lo ? 30 : 36, { crease: 80 }); // halo light pipe
  });
  W.at([.66, .5, -2.196], [-Math.PI / 2, 0, 0], g => {
    g.use(M.lensClear).lathe([[.092, .012], [.080, .024], [.055, .031], [.028, .034], [0, .035]], lo ? 26 : 30, { crease: 80 });
  });
  // indicator / side light strip under the headlamp
  O.use(M.blackPoly).at([.665, .325, frontZ(.665, .325) - .004], [0, 0, 0], g => g.rbox(0, 0, .010, .190, .062, .030, .008));
  L.use(M.lampIndF).at([.665, .325, frontZ(.665, .325) - .009], [0, 0, 0], g => { g.rbox(0, 0, .006, .164, .038, .012, .005); });
}

function snorkel(O) {
  O.use(M.blackPoly); const oval = r => r; // fender plate, riser hugging the A pillar, ram head
  O.panel([[-1.20, .625], [-.76, .625], [-.76, .735], [-1.17, .735]], SIDE(.018), { r: .012, d: .024, c: .03 });
  O.tube([[.905, .69, -1.12], [.955, .70, -1.02], [.965, .74, -.82], [.962, .86, -.71], [.925, 1.20, -.595], [.895, 1.50, -.500], [.893, 1.66, -.470]], .036, { seg: 14, f: .10, bend: 6 });
  O.at([.893, 1.70, -.478], [.10, 0, 0], g => { g.panel([[-.062, -.055], [.062, -.055], [.070, .062], [-.070, .062]], (x, y, o) => o.set(x, y, -.072 - .010 * (1 - (x / .07) ** 2)), { hint: [0, 0, -1], r: .012, d: .13, c: .03, holes: [[[-.05, -.040], [.05, -.040], [.056, .046], [-.056, .046]].map(p => [...p, { r: .005, d: .02, c: .02 }])] }); g.use(M.voidBlack).prism([[.056, -.045], [-.056, -.045], [-.06, .05], [.06, .05]], .002, { r: .0005, c: .02 }); g.use(M.blackPoly); for (let i = 0; i < 5; i++) g.rbox(0, -.026 + i * .018, -.064, .108, .004, .012, .001); g.lathe([[.036, -.09], [.040, -.085], [.040, -.06], [.034, -.055]], 14); g.rbox(0, .003, .03, .132, .115, .055, .02); });
  O.use(M.zinc); for (const [x, y, z] of [[.940, .95, -.672], [.905, 1.36, -.535]]) O.at([x, y, z], [.27, 0, 0], g => g.lathe([[.038, -.008], [.0395, -.007], [.0395, .007], [.038, .008]], 14));
  for (const z of [-1.16, -1.0, -.86]) O.bolt([sideX(z, .645) + .018, .645, z], [1, 0, 0], .006);
}

// ---- cargo tray ---------------------------------------------------------------------------------------------------------
function tray(P, O, L, sym, lo, nA) {
  sym(side => {
    const A = arch(ZR, -.105, .02, nA).map(p => [p[0], p[1], { c: 0, r: .006, d: .03 }]); A[A.length - 1][2] = { c: .004, r: .005, d: .03 };
    P.use(M.paint).panel([[2.186, .02, { r: .016, d: .05, c: .02 }], [2.186, .640, { r: .018, l: [-.075, .001, 0], c: .03 }], [.806, .640, { r: .006, d: .03, c: .014 }], [.806, -.105, { r: .005, c: .012 }], ...A], SIDE(0), { r: .006, d: .03, step: .08, maxLen: .20 });
    P.panel([[.700, .045], [.905, .045], [.905, .615], [.700, .615]], (x, y, o) => o.set(x, y, rearZ(x, y) - .002), { hint: [0, 0, 1], r: .012, d: .03, c: .02, holes: [[[.772, .330], [.872, .330], [.872, .605], [.772, .605]].map(p => [...p, { r: .005, d: .03, c: .012 }])] });
    // bed walls, rub rails, tie-down rail
    O.use(M.bed); O.rbox(.845, .38, 1.495, .030, .50, 1.37, .004); O.use(M.blackPoly).rbox(.862, .648, 1.495, .080, .014, 1.37, .005);
    O.use(M.alu).rbox(.822, .52, 1.495, .022, .034, 1.22, .003); O.use(M.voidBlack).rbox(.8105, .52, 1.495, .002, .012, 1.20, 0);
    O.use(M.bed).hexa([[.60, .13, .99], [.84, .13, .99], [.60, .36, 1.08], [.84, .36, 1.08], [.60, .13, 2.06], [.84, .13, 2.06], [.60, .36, 1.97], [.84, .36, 1.97]], .02);
    for (const z of [.90, 2.10]) O.use(M.zinc).at([.812, .22, z], [0, 0, Math.PI / 2], g => { g.lathe([[.020, 0], [.022, .004], [.016, .008]], 12); g.tube([[-.018, .008, 0], [-.018, .034, 0], [.018, .034, 0], [.018, .008, 0]], .004, { seg: 6, f: .014 }); });
    // tail lamp unit: housing, red/amber/clear cells with internal reflectors
    O.use(M.blackPoly).at([.822, .467, 2.180], [0, 0, 0], g => g.rbox(0, 0, 0, .098, .272, .040, .008));
    O.use(M.chrome).rbox(.822, .467, 2.2005, .080, .252, .002, 0);
    const cell = (m, y, h) => L.use(m).at([.822, y, 2.208], null, g => g.rbox(0, 0, 0, .080, h, .018, .006));
    cell(M.lampBrake, .540, .094); cell(M.lampTail, .468, .046); cell(M.lampInd, .413, .056); cell(M.lampRev, .361, .044);
  });
  // floor with ribs, headboard, tailgate
  O.use(M.bed); O.grid(1, 1, (u, v, o) => o.set(-.86 + 1.72 * u, .125, .82 + 1.36 * v), [0, 1, 0], { two: true }); for (let i = 0; i < 12; i++) O.rbox(-.55 + i * .1, .130, 1.49, .052, .012, 1.34, .004);
  O.rbox(0, .38, .822, 1.72, .52, .022, .004);
  P.use(M.paint).panel([[-.690, .050], [.690, .050], [.690, .640], [-.690, .640, {}]].map((p, i) => [...p, i === 2 ? { r: .015, l: [0, .001, -.045], c: .03 } : { r: .012, d: .035, c: .022 }]), (x, y, o) => o.set(x, y, rearZ(x, y) - .010 * smooth(.62, .57, Math.abs(x)) * smooth(.105, .15, y) * smooth(.585, .54, y)), { hint: [0, 0, 1], maxLen: .2, tol: .0011 });
  O.use(M.bed).rbox(0, .36, 2.148, 1.38, .54, .012, .003);
  O.use(M.blackPoly).rbox(0, .646, 2.166, 1.36, .012, .052, .004);
  O.at([-.30, .535, rearZ(.3, .5) - .010], null, g => { g.use(M.blackPoly).panel([[-.095, -.032], [.095, -.032], [.095, .032], [-.095, .032]], (x, y, o) => o.set(x, y, .003), { hint: [0, 0, 1], r: .004, d: .01, c: .015 }); g.rbox(0, .004, .010, .15, .026, .012, .004); });
  // headache rack: hoop behind the cab, braces to the bed rails, mesh guard
  O.use(M.blackSteel); const hz = .888;
  O.tube([[-.80, .655, hz], [-.80, 1.10, hz], [-.715, 1.600, hz], [.715, 1.600, hz], [.80, 1.10, hz], [.80, .655, hz]], .024, { seg: 12, f: .09 });
  O.tube([[-.785, 1.20, hz], [.785, 1.20, hz]], .016, { seg: 8 }); O.tube([[-.80, .80, hz], [.80, .80, hz]], .016, { seg: 8 });
  for (const s of [-1, 1]) { O.tube([[s * .765, 1.32, hz], [s * .805, .98, 1.18], [s * .81, .668, 1.62]], .018, { seg: 8, f: .10 }); O.rbox(s * .81, .662, hz, .085, .012, .10, .003); O.rbox(s * .81, .662, 1.63, .080, .012, .09, .003); for (const z of [hz - .034, hz + .034]) O.bolt([s * .835, .668, z], [0, 1, 0], .008); O.tube([[s * .26, .80, hz], [s * .26, 1.20, hz]], .010, { seg: 6 }); }
}

// ---- bolt-on wheel-arch flares --------------------------------------------------------------------------------------------
function flares(O, sym, lo) {
  const prof = [[-.012, -.010], [.030, -.018], [.092, -.024], [.103, -.018], [.107, -.004], [.104, .012], [.086, .032], [.030, .058], [.014, .066], [.009, .090], [-.004, .094]];
  sym(() => {
    for (const [zc, y0, y1] of [[ZF, .115, -.095], [ZR, -.095, .035]]) {
      const fr = arch(zc, y0, y1, lo ? 12 : 36);
      const F = fr.map(([z, y], i) => { const a = fr[Math.max(0, i - 1)], b = fr[Math.min(fr.length - 1, i + 1)]; let ty = b[1] - a[1], tz = b[0] - a[0]; const l = Math.hypot(ty, tz); ty /= l; tz /= l; return { p: v3(sideX(z, y), y, z), x: v3(1, 0, 0), y: v3(0, tz, -ty) }; });
      O.use(M.flare).sweep(prof, F, { crease: 50, caps: true, wear: .5 });
      if (!lo) for (let i = 1; i < F.length - 1; i += 3) { const f = F[i], p = f.p.clone().addScaledVector(f.x, .011).addScaledVector(f.y, .079); O.use(M.zinc).at([p.x, p.y, p.z], [0, 0, -Math.PI / 2], g => g.lathe([[.0085, 0], [.0080, .003], [.004, .0048], [0, .005]], 8, { crease: 80 })); }
    }
  });
  // mud flaps on hinged brackets behind each wheel
  let k = 0; for (const [zc, y] of [[ZF, -.02], [ZR, .03]]) for (const s of [-1, 1]) { const z = zc + (zc < 0 ? .625 : .635); O.use(M.blackSteel).rbox(s * .82, y + .012, z, .34, .028, .012, .003); O.rigid(BONE.FLAP0 + k++, () => { O.use(M.rubber); const h = zc < 0 ? .27 : .32; O.panel([[s * .82 - .165, y], [s * .82 + .165, y], [s * .82 + .150, y - h], [s * .82 - .150, y - h]], (x, yy, o) => o.set(x, yy, z + .012 + .12 * (y - yy) ** 2), { hint: [0, 0, 1], r: .003, d: .009, c: .025, back: true, maxLen: .12 }); }); }
}

// ---- winch bumper, rear bumper with swing-out carrier, rock sliders ---------------------------------------------------------
function bumpers(O, L, sym, lo) {
  O.use(M.blackSteel);
  // centre section: folded plate, sloping chin, winch deck
  O.hexa([[-.46, -.01, -2.425], [.46, -.01, -2.425], [-.46, .112, -2.385], [.46, .112, -2.385], [-.46, -.01, -2.18], [.46, -.01, -2.18], [-.46, .112, -2.225], [.46, .112, -2.225]], .007, { skip: '+z' });
  O.hexa([[-.43, -.150, -2.300], [.43, -.150, -2.300], [-.46, -.010, -2.425], [.46, -.010, -2.425], [-.43, -.150, -2.14], [.43, -.150, -2.14], [-.46, -.010, -2.14], [.46, -.010, -2.14]], .007);
  sym(() => {
    O.use(M.blackSteel); // swept wings, high-clearance underside
    O.hexa([[.462, -.010, -2.425], [.860, .020, -2.215], [.462, .112, -2.385], [.870, .118, -2.180], [.462, -.010, -2.18], [.860, .020, -2.080], [.462, .112, -2.18], [.870, .118, -2.080]], .007);
    O.hexa([[.462, -.130, -2.310], [.800, -.050, -2.190], [.462, -.010, -2.425], [.860, .020, -2.215], [.462, -.130, -2.16], [.800, -.050, -2.090], [.462, -.010, -2.16], [.860, .020, -2.085]], .006);
    // fog lamps set into the wings
    O.at([.640, .052, -2.312], [-Math.PI / 2 + .05, 0, 0], g => g.at([0, 0, 0], [0, 0, -.47], q => { q.use(M.blackPoly).lathe([[.050, -.03], [.050, .010], [.046, .014], [.040, .012], [.038, .002]], 22); q.use(M.chrome).lathe([[.038, .003], [.02, -.006], [0, -.008]], 18); }));
    L.at([.640, .052, -2.312], [-Math.PI / 2 + .05, 0, 0], g => g.at([0, 0, 0], [0, 0, -.47], q => q.use(M.lampFog).lathe([[.039, .004], [.030, .010], [0, .013]], 18, { crease: 80 })));
    // recovery points: welded tab + bow shackle
    O.use(M.blackSteel).hexa([[.330, -.055, -2.50], [.356, -.055, -2.50], [.330, .035, -2.48], [.356, .035, -2.48], [.330, -.08, -2.36], [.356, -.08, -2.36], [.330, .06, -2.36], [.356, .06, -2.36]], .006);
    O.use(M.shackle).at([.343, -.012, -2.478], [.35, 0, 0], g => { g.tube([[-.026, .0, 0], [-.030, -.045, 0], [-.034, -.090, 0], [0, -.118, 0], [.034, -.090, 0], [.030, -.045, 0], [.026, 0, 0]], .0095, { seg: 9, f: .03 }); g.use(M.zinc).cyl(.010, .082, 10, { axis: 'x', wear: 1 }); g.at([.040, 0, 0], null, q => q.cyl(.016, .008, 12, { axis: 'x' })); });
    // chassis horns
    O.use(M.frame).rbox(.42, -.05, -2.16, .07, .13, .10, .004);
    O.use(M.blackSteel); for (const [x, z, y] of [[.44, -2.38, .085], [.44, -2.41, .02]]) O.bolt([x - .02, y, z - .012], [0, .3, -1], .009);
  });
  // stinger / grille guard hoop
  O.use(M.blackSteel).tube([[-.455, .10, -2.30], [-.455, .300, -2.345], [-.375, .372, -2.355], [.375, .372, -2.355], [.455, .300, -2.345], [.455, .10, -2.30]], .021, { seg: 12, f: .06 });
  for (const s of [-1, 1]) { O.rbox(s * .455, .117, -2.302, .075, .012, .08, .003); O.tube([[s * .455, .25, -2.335], [s * .50, .20, -2.20], [s * .52, .14, -2.13]], .014, { seg: 8, f: .05 }); }
  // winch: drum with laid wire rope, motor + gearbox, tie bars, control box
  O.at([0, .172, -2.305], null, g => {
    g.use(M.blackPoly); for (const s of [-1, 1]) { g.lathe((q => s > 0 ? q : q.reverse())([[.0, s * .118], [.066, s * .118], [.070, s * .122], [.070, s * .150], [.062, s * .156], [.062, s * .262], [.056, s * .27], [0, s * .27]]), 20, { axis: 'x', wear: .5 }); g.rbox(s * .137, -.035, 0, .034, .075, .13, .004); for (let i = 0; i < 6; i++) g.bolt([s * .150, .058 * Math.cos(i * 1.047), .058 * Math.sin(i * 1.047)].map((q, j) => j ? q : s * .262), [s, 0, 0], .005); }
    g.use(M.rope); if (lo) g.lathe([[.050, -.115], [.050, .115]], 14, { axis: 'x' }); else { const pr = []; for (let i = 0; i <= 60; i++) pr.push([.048 + .0045 * Math.abs(Math.sin(i / 60 * Math.PI * 20)), -.115 + .23 * i / 60]); g.lathe(pr, 18, { axis: 'x', crease: 60 }); }
    g.use(M.zinc); for (const z of [-.055, .055]) g.at([0, -.052, z], null, q => q.cyl(.009, .25, 8, { axis: 'x' }));
    g.use(M.blackPoly).rbox(.0, .082, .035, .19, .055, .085, .010); g.use(M.rubber); for (const x of [-.05, 0, .05]) g.tube([[x, .075, .0], [x + .02, .07, -.07], [x * 1.5 + .16, .03, -.055]], .007, { seg: 6, f: .03 });
  });
  // fairlead (aluminium hawse) and the hook, stowed on the hoop
  O.at([0, .060, -2.412], [-.32, Math.PI, 0], g => { g.use(M.alu).prism([[-.150, -.036], [.150, -.036], [.150, .036], [-.150, .036]], .018, { r: .004, c: .012, holes: [[[-.098, -.016], [.098, -.016], [.098, .016], [-.098, .016]].map(p => [...p, { r: .010, d: .018, c: .0155 }])] }); g.at([0, 0, -.017], null, q => q.use(M.voidBlack).prism([[-.1, -.018], [.1, -.018], [.1, .018], [-.1, .018]], .001, { r: 0, c: .001 })); for (const x of [-.128, .128]) g.use(M.zinc).bolt([x, 0, 0], [0, 0, 1], .010); });
  O.rigid(BONE.HOOK, () => { hook(O, [.03, .045, -2.445], [0, 0, .25]); O.use(M.strap).tube([[.03, .07, -2.43], [.03, .055, -2.44]], .012, { seg: 6 }); });
  // rock sliders
  sym(() => {
    O.use(M.blackSteel).tube([[.86, -.145, -.905], [.975, -.150, -.82], [.985, -.150, .80], [.86, -.145, .895]], .030, { seg: 12, f: .06 }); O.tube([[.90, -.150, -.84], [.90, -.150, .83]], .022, { seg: 8 });
    for (const z of [-.62, -.2, .22, .64]) O.bar([.42, -.095, z], [.965, -.150, z], .05, .04, .004); for (let i = 0; i < 6; i++) O.rbox(.940, -.136, -.60 + i * .24, .085, .006, .16, .002);
  });
  // rear bumper
  O.use(M.blackSteel); O.hexa([[-.60, -.090, 2.215], [.60, -.090, 2.215], [-.60, .040, 2.215], [.60, .040, 2.215], [-.60, -.060, 2.335], [.60, -.060, 2.335], [-.60, .040, 2.345], [.60, .040, 2.345]], .008);
  sym(s => { O.use(M.blackSteel).hexa([[.602, -.040, 2.170], [.885, .000, 2.130], [.602, .040, 2.170], [.900, .040, 2.130], [.602, -.050, 2.335], [.870, .000, 2.250], [.602, .040, 2.345], [.890, .040, 2.262]], .007); O.use(M.frame).rbox(.42, -.06, 2.19, .07, .11, .06, .003); O.use(M.shackle).at([.47, -.05, 2.352], [-.3, 0, 0], g => g.tube([[-.026, .0, 0], [-.032, -.06, 0], [0, -.105, 0], [.032, -.06, 0], [.026, 0, 0]], .0095, { seg: 9, f: .03 })); O.use(M.blackSteel).rbox(.47, -.045, 2.35, .026, .07, .05, .005); });
  O.use(M.frame).rbox(0, -.045, 2.31, .075, .075, .12, .005); O.use(M.voidBlack).rbox(0, -.045, 2.371, .052, .052, .002, 0);          // receiver hitch
  // swing-out carrier: pivot, arm, spare mount (the spare tyre itself is an instance of the road wheels), jerry cans
  O.use(M.blackSteel); O.at([.565, .085, 2.300], null, g => g.cyl(.030, .10, 14, { wear: 1 })); O.bar([.565, .080, 2.30], [-.585, .080, 2.30], .055, .055, .005);
  O.bar([.17, .10, 2.30], [.17, .62, 2.30], .055, .055, .005); O.bar([.17, .30, 2.30], [.46, .09, 2.30], .040, .040, .004); O.bar([.17, .30, 2.30], [-.14, .09, 2.30], .040, .040, .004);
  O.at([.17, .455, 2.325], [Math.PI / 2, 0, 0], g => { g.cyl(.10, .014, 20, { wear: 1 }); g.at([0, .03, 0], null, q => q.cyl(.055, .06, 16)); });
  O.rbox(-.560, .115, 2.300, .05, .035, .085, .004); O.use(M.zinc).tube([[-.585, .135, 2.33], [-.535, .15, 2.335], [-.46, .118, 2.335]], .007, { seg: 6, f: .02 });
  O.use(M.blackSteel).rbox(-.525, .118, 2.385, .39, .012, .175, .003); for (const x of [-.715, -.335]) O.rbox(x, .15, 2.385, .008, .07, .175, .002); O.rbox(-.525, .155, 2.468, .39, .028, .006, .002);
  for (const x of [-.622, -.432]) jerry(O, x, .125, 2.385, lo);
  O.use(M.strap).rbox(-.527, .36, 2.474, .372, .028, .004, .001); O.rbox(-.527, .36, 2.296, .372, .028, .004, .001); for (const x of [-.716, -.338]) O.rbox(x, .36, 2.385, .004, .028, .18, .001); O.use(M.zinc).rbox(-.56, .36, 2.479, .05, .036, .010, .003);
  // number plate + lamp on the bumper
  O.use(M.plate).rbox(-.18, -.018, 2.345, .30, .070, .004, .001);
}

export function hook(g, p, r, s = 1) { g.use(M.hook).at(p, r, q => { q.tube([[0, .030, 0], [0, .0, 0], [.004, -.020, 0], [.028, -.040, 0], [.030, -.072, 0], [.002, -.092, 0], [-.026, -.076, 0], [-.028, -.056, 0]], .0085 * s, { seg: 8, f: .02, rad: t => 1.15 - .5 * Math.max(0, t - .6) }); q.lathe([[.007, -.010], [.016, -.008], [.016, .008], [.007, .010]], 12, { axis: 'z' }); q.use(M.zinc).tube([[.004, -.018, .004], [-.026, -.058, .004]], .0028, { seg: 5 }); }, [s, s, s]); }

function jerry(O, x, y, z, lo) {
  const w = .165, h = .455, d = .150; O.use(M.jerry); // pressed steel can: two shells with X-ribs, seam, three-bar handle, spout
  for (const s of [-1, 1]) O.panel([[-d / 2, .0], [d / 2, .0], [d / 2, h - .055], [d / 2 - .035, h - .02], [-d / 2, h - .02]].map(p => [...p]), (a, b, o) => { const u = a / d, v = (b - h / 2) / h; const X = Math.min(Math.abs(u * 1.1 - v), Math.abs(u * 1.1 + v)); o.set(x + s * (w / 2 + .006 * smooth(.05, .02, X) * smooth(.46, .38, Math.max(Math.abs(u) * 1.05, Math.abs(v)))), y + b, z + a); }, { hint: [s, 0, 0], r: .022, d: w / 2 - .002, c: .03, tol: .0018, maxLen: lo ? .3 : .09, step: .2 });
  O.rbox(x, y + h / 2 - .01, z, .006, h - .02, d + .010, .002);
  for (const s of [-.032, 0, .032]) O.tube([[x + s, y + h - .024, z - .045], [x + s, y + h + .012, z - .038], [x + s, y + h + .012, z + .020], [x + s, y + h - .024, z + .028]], .006, { seg: 6, f: .018 });
  O.at([x, y + h - .028, z + .056], [.6, 0, 0], g => { g.lathe([[.024, 0], [.024, .022], [.028, .024], [.028, .036], [0, .038]], 12, { wear: 1 }); g.use(M.zinc).rbox(0, .042, 0, .02, .008, .066, .002); });
}

// ---- roof rack, light bar, expedition load --------------------------------------------------------------------------------
function rack(O, L, W, sym, lo) {
  const y = 1.722, x = .735, z0 = -.47, z1 = .80, st = M.blackSteel; O.use(st);
  O.tube([[-x, y, z0], [x, y, z0], [x, y, z1], [-x, y, z1]], .0165, { seg: 10, f: .08, closed: true }); O.tube([[-x + .015, y - .058, z0 + .015], [x - .015, y - .058, z0 + .015], [x - .015, y - .058, z1 - .015], [-x + .015, y - .058, z1 - .015]], .012, { seg: 8, f: .07, closed: true });
  for (let i = 0; i < 8; i++) O.rbox(0, y - .050, z0 + .10 + i * .155, x * 2 - .02, .018, .050, .003);
  for (const s of [-1, 1]) { for (const z of [-.36, .16, .68]) { const gx = sideX(z, 1.546) + .008; O.hexa([[s * (gx - .012), 1.552, z - .032], [s * (gx + .012), 1.552, z - .032], [s * (x - .012), y - .06, z - .022], [s * (x + .008), y - .06, z - .022], [s * (gx - .012), 1.552, z + .032], [s * (gx + .012), 1.552, z + .032], [s * (x - .012), y - .06, z + .022], [s * (x + .008), y - .06, z + .022]], .003); O.rbox(s * (gx + .010), 1.548, z, .014, .036, .06, .003); O.bolt([s * (gx + .017), 1.548, z], [s, 0, 0], .008); } for (let i = 0; i < 7; i++) O.tube([[s * x, y, z0 + .10 + i * .178], [s * (x - .015), y - .058, z0 + .10 + i * .178]], .007, { seg: 5 }); }
  // light pods: finned alloy body, lens array
  O.use(st).bar([-.62, 1.705, -.525], [.62, 1.705, -.525], .035, .012, .003);
  for (const px of [-.45, -.15, .15, .45]) {
    O.at([px, 1.765, -.545], null, g => { g.use(M.blackPoly).rbox(0, 0, .004, .148, .098, .040, .008); for (let i = 0; i < 6; i++) g.rbox(0, -.038 + i * .015, .034, .128, .006, .026, .001); g.use(M.blackSteel).rbox(-.079, -.022, .008, .006, .066, .03, .001); g.rbox(.079, -.022, .008, .006, .066, .03, .001); g.rbox(0, -.055, .008, .164, .006, .030, .001); g.use(M.chrome).rbox(0, 0, -.0165, .128, .078, .002, 0); });
    L.at([px, 1.765, -.545], [-Math.PI / 2, 0, 0], g => { for (const i of [-1, 0, 1]) for (const j of [-.5, .5]) g.at([i * .040, .0175, j * .036], null, q => q.use(M.lampRoof).lathe([[.0165, 0], [.013, .004], [0, .006]], lo ? 6 : 12, { crease: 80 })); });
    W.use(M.lensClear).rbox(px, 1.765, -.5685, .130, .080, .003, .001);
  }
  // --- load: hard case, rolled canvas awning, duffel, recovery boards, shovel ---
  O.at([-.26, y - .037, .26], null, g => { g.use(M.caseGrey).rbox(0, .095, 0, .56, .185, .40, .022); g.rbox(0, .205, 0, .57, .040, .41, .016); g.use(M.blackPoly); for (const a of [-.17, .17]) { g.rbox(a, .165, -.206, .06, .075, .016, .004); g.rbox(a, .165, .206, .06, .075, .016, .004); } g.tube([[-.07, .12, .205], [-.07, .12, .232], [.07, .12, .232], [.07, .12, .205]], .008, { seg: 6, f: .015 }); g.use(M.caseGrey); for (const a of [-.24, -.08, .08, .24]) g.rbox(a, .095, 0, .03, .18, .414, .006); });
  O.use(M.canvas).at([.30, y + .058, .30], null, g => g.tube([[-.0, 0, -.40], [0, 0, -.36], [0, 0, .36], [0, 0, .40]], .100, { seg: lo ? 10 : 20, f: 0, rad: t => t < .01 || t > .99 ? .55 : .93 + .07 * Math.sin(t * 9) }), [1.2, .85, 1]);
  O.use(M.strap); for (const z of [.08, .52]) O.at([.30, y + .058, z], null, g => g.lathe([[.0985, -.014], [.101, -.013], [.101, .013], [.0985, .014]], 18, { axis: 'z' }), [1.2, .85, 1]);
  O.use(M.strap); for (const z of [.14, .40]) { O.bar([-.56, y - .03, z], [-.555, y + .190, z], .028, .004, .001, [1, 0, 0]); O.bar([-.555, y + .191, z], [.03, y + .191, z], .028, .004, .001, [0, 1, 0]); O.bar([.03, y + .190, z], [.035, y - .03, z], .028, .004, .001, [1, 0, 0]); }
  // side awning in its bag (left)
  O.use(M.canvasDark).tube([[-.815, y + .010, -.40], [-.815, y + .010, -.37], [-.815, y + .010, .82], [-.815, y + .010, .85]], .058, { seg: lo ? 8 : 16, f: 0, rad: t => t < .01 || t > .99 ? .6 : 1 }); O.use(M.strap); for (const z of [-.2, .25, .68]) O.at([-.815, y + .010, z], null, g => g.lathe([[.0585, -.013], [.0605, -.012], [.0605, .012], [.0585, .013]], 14, { axis: 'z' })); O.use(st); for (const z of [-.05, .5]) O.bar([-.74, y - .03, z], [-.80, y - .05, z], .04, .008, .002);
  // recovery boards, on edge on the right rail
  boards(O, .800, y - .020, .17, lo);
  // shovel along the rack
  O.use(M.wood).tube([[.60, y + .026, -.36], [.60, y + .026, .45]], .016, { seg: 8 }); O.use(M.toolSteel).at([.60, y + .024, .44], null, g => g.panel([[-.085, 0], [.085, 0], [.080, .20], [0, .27], [-.080, .20]], (a, b, o) => o.set(a, .012 - 1.6 * a * a, b), { hint: [0, 1, 0], r: .001, d: .003, c: .02, back: true })); O.use(M.blackPoly).tube([[.555, y + .026, -.36], [.645, y + .026, -.36]], .014, { seg: 8 });
}
function boards(O, x, y, z, lo) {
  for (const [k, m] of [[0, M.board], [1, M.board]]) O.use(m).at([x + k * .036, y, z], [0, Math.PI / 2, 0], g => {
    const h = []; if (!lo) for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const u = -.46 + i * .115, v = -.065 + j * .13; h.push([[u - .032, v - .028], [u + .032, v - .028], [u + .032, v + .028], [u - .032, v + .028]].map(p => [...p, { r: .003, d: .018, c: .0001 }])); }
    g.prism([[-.57, -.09], [-.50, -.155], [.50, -.155], [.57, -.09], [.57, .09], [.50, .155], [-.50, .155], [-.57, .09]], .024, { r: .006, c: .04, holes: h, step: .3 }); if (!lo) for (let i = 0; i < 10; i++) g.rbox(-.515 + i * .115, 0, .004, .012, .26, .016, .003);
  });
  O.use(M.zinc); for (const a of [-.32, .32]) O.at([x + .055, y, z + a], [0, 0, -Math.PI / 2], g => { g.cyl(.010, .09, 8); g.use(M.blackPoly).at([0, .03, 0], null, q => q.lathe([[.032, 0], [.034, .006], [.034, .016], [.026, .022], [0, .024]], 10)); });
}

// ---- small kit: hi-lift jack on the bed rail, whip antenna, tool box ------------------------------------------------------
function kit(O, sym, lo) {
  O.at([-.845, .712, 1.52], [0, 0, 0], g => { // hi-lift: perforated I-bar, runner, base plate, handle
    g.use(M.jackRed); g.rbox(0, 0, .02, .012, .040, 1.18, .002); g.rbox(0, .020, .02, .034, .008, 1.18, .002); g.rbox(0, -.020, .02, .034, .008, 1.18, .002); g.use(M.voidBlack); if (!lo) for (let i = 0; i < 22; i++) g.rbox(0, 0, -.52 + i * .050, .0135, .014, .014, 0);
    g.use(M.jackIron).rbox(0, .008, -.36, .070, .095, .13, .010); g.rbox(-.055, .01, -.395, .075, .035, .05, .006); g.rbox(0, .002, -.20, .055, .07, .055, .008); g.use(M.jackRed).rbox(0, 0, .605, .10, .145, .018, .004); g.use(M.zinc).tube([[.0, .062, -.38], [.0, .055, .36]], .0125, { seg: 8 }); g.use(M.blackSteel); for (const z of [-.13, .46]) { g.rbox(0, -.045, z, .06, .035, .045, .003); g.use(M.zinc).tube([[0, -.03, z], [0, .04, z]], .006, { seg: 6 }); g.use(M.blackPoly).at([0, .036, z], null, q => q.cyl(.022, .016, 10)); g.use(M.blackSteel); }
  });
  // spring-base whip antenna on the left cowl; the tip follows BONE.ANT with a quadratic weight
  const A = [-.735, .800, -.86]; O.use(M.blackSteel).at(A, null, g => { g.lathe([[.026, -.006], [.026, .006], [.016, .012], [.012, .030], [0, .032]], 14); }); O.use(M.zinc).at([A[0], A[1] + .03, A[2]], null, g => { const p = []; for (let i = 0; i <= (lo ? 24 : 56); i++) { const t = i / (lo ? 24 : 56); p.push([.009 * Math.cos(t * 44), t * .06, .009 * Math.sin(t * 44)]); } g.tube(p, .0024, { seg: 4, f: 0 }); });
  O.blend(0, BONE.ANT, (x, y) => Math.max(0, (y - A[1] - .09) / 1.25) ** 1.8, 0, () => { O.use(M.blackPoly).tube(Array.from({ length: lo ? 7 : 14 }, (_, i) => [A[0], A[1] + .09 + 1.25 * i / (lo ? 6 : 13), A[2] + .02 * (i / (lo ? 6 : 13)) ** 2]), .0032, { seg: 5, f: 0, rad: t => 1.2 - .6 * t }); });
  // toolbox in the bed (hidden when cargo is loaded)
  O.rigid(BONE.TOOLBOX, () => O.at([0, .136, 1.09], null, g => { g.use(M.alu).rbox(0, .17, 0, 1.12, .34, .36, .010); g.rbox(0, .352, 0, 1.15, .036, .39, .008); g.use(M.blackPoly); for (const x of [-.36, .36]) g.rbox(x, .30, .19, .09, .06, .014, .004); g.use(M.strap).tube([[-.35, .02, .42], [-.10, .03, .36], [.12, .02, .50], [.36, .03, .40], [.40, .02, .58], [.10, .025, .62], [-.25, .02, .55]], .014, { seg: 7, f: .09, closed: true }); }));
}
