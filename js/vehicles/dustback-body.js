// Dustback bodywork: bonnet, fenders, nose, extended two-door cab, glass and overfenders. The tray, bullbar and kit live in dustback-tray.js.
import { smooth } from '../noise.js';
import { v3 } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { ZF, ZR, SIDE, SIDEc, sideX, HOOD, HOOD_E, hoodY, hoodW, fenderY, screenZ, noseZ, roofY, arch, symAll, flat, X, extrude, SCREEN_K } from './dustback-parts.js';
import { tray } from './dustback-tray.js';
import { bullbar } from './dustback-front.js';

export const WIN_D = [[-.468, .800], [.300, .800], [.300, 1.238], [-.301, 1.238]], WIN_Q = [[.425, .800], [.530, .800], [.578, .875], [.578, 1.238], [.425, 1.238]];
const DOOR = [[-.578, -.045, { c: .05 }], [.362, -.045, { c: .05 }], [.362, 1.284, { c: .05 }], [-.330, 1.284, { c: .045 }], [-.517, .790, { c: .03 }], [-.578, .745, { c: .03 }]];
export const REAR_WIN = [[-.52, .80], [.52, .80], [.49, 1.235], [-.49, 1.235]];
const rnd = (w, c) => w.map(p => [p[0], p[1], { c }]);

// the low tier still needs true edges along the chamfer lines, otherwise big triangles smear the light across them
const crisp = (P, fn) => { const d = P.detail; if (d < .7) P.detail = .7; fn(); P.detail = d; };

export function body(G) {
  const { P, O, L, W } = G, lo = O.detail < .7, sym = symAll([P, O, L, W]), nA = lo ? 14 : 40;

  // ======== front fenders: flank + shoulder chamfer in one pressing, flat top rolled in to the bonnet shut line ========
  sym(() => {
    const A = arch(ZF, .02, -.085, nA).map(p => [p[0], p[1], { c: 0, r: .005, d: .03 }]); A[0][2] = { c: .004, r: .005, d: .03 };
    P.use(M.paint); crisp(P, () => P.panel([[-2.252, .02, { r: .020, d: .05, c: .02 }], [-2.262, fenderY(-2.26) - .004, { r: .018, l: [-.192, .010, 0], c: .03 }], [-1.4, fenderY(-1.4) - .004, { c: 0, r: .018, l: [-.178, .008, 0] }], [-.594, fenderY(-.6) - .004, { r: .005, d: .03, c: .010 }], [-.594, -.085, { r: .004, d: .028, c: .012 }], ...A.reverse()], SIDE(0), { hint: [1, 0, 0], r: .006, d: .03, step: .09, maxLen: lo ? .5 : .34, tol: lo ? .0012 : .0017, k: lo ? 1 : 0 }));
    // inner wheel house
    O.use(M.liner); const S = arch(ZF, .0, -.09, 14, .012); O.grid(lo ? 9 : 18, 1, (u, v, o) => { const f = u * (S.length - 1), i = Math.min(S.length - 2, f | 0), k = f - i, z = S[i][0] + (S[i + 1][0] - S[i][0]) * k, y = S[i][1] + (S[i + 1][1] - S[i][1]) * k; o.set((sideX(z, y) - .014) * (1 - v) + .47 * v, y, z); }, (p, h) => h.set(0, -.3 - p.y, ZF - p.z));
    O.panel(S.map(p => [p[0], Math.max(-.02, p[1]), flat]), (z, y, o) => o.set(.47, y, z), { hint: [1, 0, 0], r: .001, d: .002, wear: 0, maxLen: 2 });
    // amber marker let into the fender corner, tie-down style bonnet latch, splash seal behind the arch
    O.use(M.blackPoly).panel([[-2.236, .405], [-2.180, .405], [-2.180, .530], [-2.236, .530]], SIDE(.004), { r: .004, d: .014, c: .012 });
    L.use(M.lampIndF).panel([[-2.230, .412], [-2.187, .412], [-2.187, .523], [-2.230, .523]], SIDE(.010), { r: .004, d: .010, c: .009 });
    // flank vent: three upright pressed louvres behind the wheel
    for (let i = 0; i < 3; i++) { const z = -.905 + i * .085; O.use(M.voidBlack).panel([[z, .330], [z + .040, .330], [z + .040, .500], [z, .500]], SIDE(.0012), { r: .001, d: .002, c: .014, wear: 0 }); P.use(M.paint).hexa([[sideX(z, .34) - .004, .334, z + .008], [sideX(z, .34) + .016, .336, z + .030], [sideX(z, .49) - .004, .496, z + .008], [sideX(z, .49) + .016, .494, z + .030], [sideX(z, .34) - .004, .334, z + .046], [sideX(z, .34) + .006, .336, z + .046], [sideX(z, .49) - .004, .496, z + .046], [sideX(z, .49) + .006, .494, z + .046]], .004); }
  });

  bonnet(P, O, sym, lo); nose(P, O, L, W, sym, lo); cab(P, O, W, sym, lo); overfenders(O, sym, lo);
  bullbar(O, L, W, sym, lo); tray(P, O, L, W, sym, lo);
}

function bonnet(P, O, sym, lo) {
  // clamshell with stepped edges and a full-length power dome; both taper toward the nose. Panel coordinates are (z, x / taper)
  P.use(M.paint); crisp(P, () => P.panel([[-.690, -HOOD_E + .004, { r: .012, d: .028, c: .02 }], [-2.324, -HOOD_E + .004, { r: .022, d: .050, c: .03 }], [-2.324, HOOD_E - .004, { r: .012, d: .028, c: .03 }], [-.690, HOOD_E - .004, { r: .008, d: .025, c: .02 }]], HOOD(0), { hint: [0, 1, 0], step: .10, tol: lo ? .0014 : .0011, maxLen: lo ? .6 : .30, k: lo ? 1 : 0 }));
  // scoop: a wide low mouth folded out of the dome, three vanes, dark throat
  const y = hoodY(0, -1.45), x = .172, z0 = -1.60, z1 = -1.24, h = .046;
  P.panel([[z1, -x - .030], [z0, -x], [z0, x], [z1, x + .030]].map((p, i) => [...p, i === 1 ? { r: .010, d: .030, c: .018 } : { r: .010, d: .012, c: .03 }]), (z, v, o) => { const f = smooth(z1, z0 + .05, z), e = Math.min(1, (x + .03 - Math.abs(v)) / .034); o.set(v, hoodY(v, z) + .002 + h * f * Math.max(0, Math.min(1, e)) ** .6, z); }, { hint: [0, 1, 0], tol: .0014, step: .06 });
  O.use(M.voidBlack).panel([[-x + .012, y + .001], [x - .012, y + .001], [x - .020, y + h - .006], [-x + .020, y + h - .006]].map(p => [...p, flat]), (a, b, o) => o.set(a, b, z0 + .030), { hint: [0, 0, -1], r: .0005, d: .001, wear: 0 });
  O.use(X.grille); for (const a of [-.085, 0, .085]) O.rbox(a, y + .021, z0 + .016, .006, .036, .030, .001); O.rbox(0, y + .003, z0 + .012, x * 2 - .02, .006, .026, .002);
  // cowl with twin intakes, washer jets
  P.use(M.paint).panel([[-.594, -.788, { r: .004, d: .03, c: .01 }], [-.594, .788, { r: .008, d: .03, c: .03 }], [-.678, .788, { r: .005, d: .03, c: .03 }], [-.678, -.788, { r: .008, d: .03, c: .03 }]], (z, v, o) => o.set(v, Math.max(hoodY(v, -.68, 0), fenderY(-.68) - .004), z), { hint: [0, 1, 0], r: .005, step: .05, tol: .0012 });
  for (const s of [-1, 1]) { O.use(M.blackPoly).panel([[-.668, s * .34 - .15], [-.668, s * .34 + .15], [-.622, s * .34 + .15], [-.622, s * .34 - .15]], (z, v, o) => o.set(v, hoodY(v, -.68, 0) + .004, z), { hint: [0, 1, 0], r: .003, d: .008, c: .010 }); if (!lo) for (let i = 0; i < 11; i++) { const a = s * .34 - .125 + i * .025; O.use(M.voidBlack).rbox(a, hoodY(a, -.68, 0) + .0046, -.645, .011, .002, .032, 0); } }
  sym(() => { // rubber over-centre bonnet straps and hinge blocks
    const z = -1.98, k = hoodW(z); O.use(M.blackSteel).rbox(.655 * k, fenderY(z) + .006, z, .050, .008, .060, .002); O.use(M.rubber).bar([.660 * k, fenderY(z) + .012, z], [.590 * k, hoodY(.59, z) + .012, z], .030, .010, .003, [0, 1, 0]); O.use(M.zinc).rbox(.588 * k, hoodY(.588, z) + .008, z, .026, .014, .044, .003);
    O.use(M.blackSteel).rbox(.47, hoodY(.47, -.70, 0) + .006, -.700, .055, .010, .075, .003); O.use(M.zinc).at([.47, hoodY(.47, -.70, 0) + .012, -.684], null, g => g.cyl(.006, .058, 8, { axis: 'x' })); for (const a of [-.016, .016]) O.bolt([.47 + a, hoodY(.47, -.70, 0) + .010, -.722], [0, 1, 0], .0055);
  });
}

// ---- nose: full-width hooded recess, one low rectangular lamp each side, thick dark crossbar with two slots between them --------------
function nose(P, O, L, W, sym, lo) {
  const N = off => (x, y, o) => o.set(x, y, noseZ(x, y) + off), R = (x0, x1, y0, y1, o) => [[x0, y0, o], [x1, y0, o], [x1, y1, o], [x0, y1, o]];
  P.use(M.paint).panel([[-.812, .02, { r: .016, c: .03 }], [.812, .02, { r: .016, c: .03 }], [.800, .640], [-.800, .640]], N(0), { hint: [0, 0, -1], r: .014, d: .05, c: .02, maxLen: .30, holes: [
    [[-.755, .372], [-.720, .338], [.720, .338], [.755, .372], [.755, .612], [-.755, .612]].map(p => [...p, { r: .012, d: .105, c: .018 }]), R(-.40, .40, .100, .150, { r: .008, d: .04, c: .02 }), R(-.40, .40, .195, .245, { r: .008, d: .04, c: .02 })] });
  // brow: the bonnet landing carried forward over the whole recess
  P.panel([[-.802, .598, { r: .010 }], [.802, .598, { r: .014, d: .10 }], [.786, .664, { r: .020, d: .12 }], [-.786, .664, { r: .014, d: .10 }]], (x, y, o) => o.set(x, y, -2.352 + .060 * (x / .8) ** 2 + .35 * (y - .60)), { hint: [0, 0, -1], r: .012, d: .10, c: .022, maxLen: .25 });
  O.use(M.voidBlack).panel(R(-.79, .79, .05, .63, flat), N(.115), { hint: [0, 0, -1], r: .001, d: .001, wear: 0 });
  if (!lo) { O.use(M.alloyDark); for (let i = 0; i < 18; i++) O.rbox(-.3315 + i * .039, .47, -2.198, .003, .19, .006, 0); }
  // crossbar
  const zb = -2.292; O.use(X.grille).panel(R(-.372, .372, .366, .588, { r: .014, d: .055, c: .016 }), (x, y, o) => o.set(x, y, zb + .02 * (x / .4) ** 2 - .012 * (1 - Math.min(1, Math.abs(y - .477) / .02))), { hint: [0, 0, -1], r: .012, d: .05, maxLen: .4, holes: [R(-.318, .318, .398, .447, { r: .010, d: .05, c: .012 }), R(-.318, .318, .507, .556, { r: .010, d: .05, c: .012 })] });
  for (const x of [-.159, 0, .159]) for (const y of [.4225, .5315]) O.rbox(x, y, zb + .036, .012, .050, .030, .002);
  O.use(X.extr).rbox(0, .477, zb - .015, .200, .015, .006, .002);
  for (const x of [-.350, .350]) for (const y of [.385, .569]) O.bolt([x, y, zb + .016], [0, 0, -1], .0058);
  sym(() => { // lamp: bezel, stepped reflector with two square bowls, day-running bar along the lower edge, flat glass
    const x0 = .392, x1 = .742, y0 = .392, y1 = .562, zc = -2.264, S = off => (x, y, o) => o.set(x, y, zc + off + .055 * (x / .8) ** 2 - .008);
    O.use(M.blackPoly).panel(R(x0 - .012, x1 + .012, y0 - .018, y1 + .018, { r: .006, d: .05, c: .02 }), S(0), { hint: [0, 0, -1], maxLen: .4, holes: [R(x0 + .010, x1 - .010, y0 + .010, y1 - .008, { r: .006, d: .03, c: .014 })] });
    O.use(M.chrome).panel(R(x0, x1, y0 + .030, y1, flat), (x, y, o) => { const c = x < .567 ? .487 : .647, u = (x - c) / .080, v = (y - .488) / .066, q = Math.min(1, Math.max(Math.abs(u), Math.abs(v)) ** 2.4); S(.052 - .034 * q)(x, y, o); }, { hint: [0, 0, -1], r: .001, d: .002, wear: 0, tol: .008, step: .08 });
    for (const c of [.487, .647]) { O.use(M.blackPoly).at([c, .488, zc + .055 * (c / .8) ** 2 + .020], [-Math.PI / 2, 0, 0], g => g.lathe([[.041, -.014], [.041, .008], [.037, .013], [.030, .008], [.029, -.006]], lo ? 10 : 18, { crease: 40 })); L.use(M.lampHead).at([c, .488, zc + .055 * (c / .8) ** 2 + .020], [-Math.PI / 2, 0, 0], g => g.lathe([[.030, .000], [.024, .008], [.012, .013], [0, .0145]], lo ? 10 : 18, { crease: 80 })); }
    L.use(M.lampDRL).panel(R(x0 + .016, x1 - .016, y0 + .013, y0 + .025, { r: .002, d: .006, c: .004 }), S(.010), { hint: [0, 0, -1], maxLen: .5 });
    W.use(M.lensClear).panel(R(x0 + .008, x1 - .008, y0 + .008, y1 - .006, { r: .004, d: .008, c: .015 }), S(-.002), { hint: [0, 0, -1], maxLen: .5 });
  });
}

function cab(P, O, W, sym, lo) {
  sym(side => {
    // A pillar foot, cant rail, B pillar and rear quarter: one C-shaped pressing. Door. Sill.
    P.use(M.paint); crisp(P, () => P.panel([[.374, -.085], [.648, -.085, { r: .012 }], [.648, 1.340, { r: .022, d: .05, c: .035 }], [-.380, 1.340, { r: .012, d: .035, c: .02 }], [-.604, .690, { r: .005, c: .01 }], [-.572, .757, { c: .02 }], [-.531, .800, { c: .02 }], [-.342, 1.296, { c: .05 }], [.374, 1.296, { c: .05 }]], SIDE(0), { r: .006, d: .032, c: .012, maxLen: lo ? .5 : .34, tol: lo ? .0012 : .0017, k: lo ? 1 : 0, holes: [rnd(WIN_Q, .035).map(p => [p[0], p[1], { ...p[2], r: .008, d: .028 }])] }));
    crisp(P, () => P.panel(DOOR, SIDE(.0005), { r: .006, d: .032, maxLen: lo ? .5 : .34, tol: lo ? .0012 : .0017, k: lo ? 1 : 0, holes: [rnd(WIN_D, .040).map(p => [p[0], p[1], { ...p[2], r: .008, d: .028 }])] }));
    P.panel([[-.590, -.100], [.368, -.100], [.368, -.056], [-.590, -.056]], SIDE(-.004), { r: .006, d: .03, c: .01 });
    O.use(M.jamb).panel([[-.62, -.08, flat], [.64, -.08, flat], [.64, 1.33, flat], [-.385, 1.33, flat], [-.60, .72, flat]], SIDEc(-.030), { r: .001, d: .002, wear: 0, tol: .010, step: .3, holes: [rnd(WIN_Q, .03), rnd(WIN_D, .04)] });
    for (const [w, c] of [[WIN_Q, .032], [WIN_D, .038]]) { W.use(M.glass).panel(rnd(w, c), SIDE(-.016), { r: .001, d: .002, wear: 0, maxLen: .5 }); O.use(M.rubber).rim(rnd(w, c), SIDE(-.004), .0085, { inset: .006, depth: .004, hole: true }); }
    O.use(M.rubber).rim(DOOR, SIDE(0), .006, { inset: -.006, depth: .022, seg: 4 });
    O.use(M.blackPoly).bar([sideX(-.48, .785) + .001, .786, -.476], [sideX(.30, .785) + .001, .786, .310], .010, .013, .003); // waist seal
    // handle: pull-out paddle in a dished cup, lock barrel
    O.use(M.blackPoly).panel([[.140, .440], [.312, .440], [.312, .520], [.140, .520]], SIDE(.002), { r: .005, d: .012, c: .014 });
    O.use(M.voidBlack).panel([[.152, .450], [.250, .450], [.250, .505], [.152, .505]], SIDE(.0032), { r: .001, d: .002, c: .010, wear: 0 });
    { const x = sideX(.22, .48); O.use(M.blackPoly).hexa([[x + .008, .486, .148], [x + .024, .486, .150], [x + .008, .512, .148], [x + .026, .510, .150], [x + .008, .486, .300], [x + .018, .486, .298], [x + .008, .512, .300], [x + .018, .510, .298]], .004); O.use(M.zinc).at([x + .004, .462, .285], [0, 0, -Math.PI / 2], g => g.cyl(.009, .008, 12)); }
    // forged external hinges on the lower flank
    for (const y of [.100, .430]) { const x = sideX(-.59, y); O.use(M.blackSteel).at([x + .011, y, -.588], null, g => { g.cyl(.011, .080, 10, { wear: 1 }); g.rbox(-.004, 0, .045, .010, .050, .080, .003); g.rbox(-.004, 0, -.036, .010, .050, .055, .003); g.bolt([.001, .012, .068], [1, 0, 0], .006); g.bolt([.001, -.012, .068], [1, 0, 0], .006); g.bolt([.001, 0, -.050], [1, 0, 0], .006); }); }
    // hard-wearing rubber sill guard with a pressed step edge
    O.use(M.blackPoly).panel([[-.566, .010], [.352, .010], [.352, .105], [-.566, .105]], SIDE(.010), { r: .007, d: .016, c: .012 }); O.panel([[.384, .010], [.640, .010], [.640, .105], [.384, .105]], SIDE(.010), { r: .007, d: .016, c: .012 });
    for (let i = 0; i < (lo ? 0 : 7); i++) O.use(M.zinc).at([sideX(0, .06) + .010, .0575, -.53 + i * .14], [0, 0, -Math.PI / 2], g => g.lathe([[.008, 0], [.007, .003], [0, .0045]], 8, { crease: 80 }));
    // gutter over the doors, running down the screen pillar
    { const fr = [], pts = [[.655, 1.348], [.3, 1.348], [-.1, 1.348], [-.345, 1.348], [-.385, 1.330], [-.520, .925]]; for (const p of O.fillet(pts.map(q => v3(0, q[1], q[0])), .04, lo ? 2 : 4, false)) fr.push({ p: v3(sideX(p.z, p.y) - .004, p.y, p.z), x: v3(1, 0, 0), y: v3(0, 1, 0) }); for (let i = 0; i < fr.length; i++) { const a = fr[Math.max(0, i - 1)].p, b = fr[Math.min(fr.length - 1, i + 1)].p; fr[i].y = v3(0, 0, 0).crossVectors(b.clone().sub(a).normalize(), v3(1, 0, 0)).normalize(); } P.use(M.paint).sweep([[-.012, -.004], [.012, -.005], [.017, 0], [.017, .012], [.013, .012], [.012, .003], [-.012, .004]].reverse(), fr, { crease: 60, caps: true, wear: .7 }); }
    // tall towing mirror on a braced frame
    O.use(M.blackSteel).tube([[sideX(-.47, .86) - .01, .86, -.455], [1.005, .870, -.500], [1.040, .905, -.505], [1.040, 1.185, -.505], [1.005, 1.215, -.495], [sideX(-.37, 1.17) - .01, 1.215, -.345]], .0095, { seg: 7, f: .035 });
    O.at([1.075, 1.045, -.512], [0, -.14, 0], g => { g.use(M.blackPoly).panel([[-.080, -.155], [.072, -.155], [.072, .155], [-.080, .155]], (x, y, o) => o.set(x, y, -.034 + 1.2 * x * x + .25 * y * y), { hint: [0, 0, -1], r: .014, d: .050, c: .022 }); g.prism([[-.078, -.153], [.070, -.153], [.070, .153], [-.078, .153]], .004, { r: .002, c: .022 }); g.at([0, 0, .006], null, q => { q.use(M.mirror).prism([[-.068, -.052], [.060, -.052], [.060, .142], [-.068, .142]], .005, { r: .001, c: .016 }); q.prism([[-.068, -.142], [.060, -.142], [.060, -.066], [-.068, -.066]], .005, { r: .001, c: .016 }); }); });
    // two fillers, one per tank
    O.at([sideX(.515, .30), .300, .510], [0, 0, -Math.PI / 2], g => { g.use(X.bar).lathe([[.062, -.004], [.062, .005], [.056, .008], [.048, .008], [.046, -.003]], 22, { wear: 1 }); g.use(M.blackPoly).lathe([[.045, 0], [.044, .012], [.038, .017], [0, .018]], 18); g.rbox(0, .020, 0, .070, .012, .013, .003); });
  });
  snorkel(O, lo);

  // ======== upright windscreen, external steel sun visor, wipers ========
  const SCR = (x, y, o) => o.set(x, y, screenZ(x, y)), ws = [[-.728, .802], [.728, .802], [.660, 1.272], [-.660, 1.272]];
  P.use(M.paint).panel([[-.782, .690, { d: .03 }], [.782, .690], [.704, 1.346, { r: .026, d: .05 }], [-.704, 1.346]], SCR, { hint: [0, .2, -1], r: .012, d: .03, c: .02, holes: [ws.map(p => [...p, { c: .045, r: .008, d: .024 }])], maxLen: .28 });
  W.use(M.windscreen).panel(rnd(ws, .042), (x, y, o) => o.set(x, y, screenZ(x, y) + .010), { hint: [0, 0, -1], r: .001, d: .002, maxLen: .35 });
  O.use(M.rubber).rim(rnd(ws, .042), SCR, .010, { hint: [0, 0, -1], inset: .007, depth: .002, hole: true });
  O.use(X.bar).grid(lo ? 6 : 16, 3, (u, v, o) => { const x = -.688 + 1.376 * u; o.set(x, 1.372 - .020 * (x / .74) ** 2 - .034 * v - .030 * v * v, -.375 - .185 * v + .030 * (x / .7) ** 2 * v); }, [0, 1, -.2], { two: true });
  O.tube(Array.from({ length: 9 }, (_, i) => { const x = -.688 + 1.376 * i / 8; return [x, 1.308 - .020 * (x / .74) ** 2, -.560 + .030 * (x / .7) ** 2]; }), .0055, { seg: 6, f: 0 });
  for (const x of [-.62, -.21, .21, .62]) { O.bar([x, 1.366, -.385], [x, 1.312, -.545], .014, .010, .002, [0, 1, 0]); O.bolt([x, 1.372 - .02 * (x / .74) ** 2, -.372], [0, 1, 0], .006); }
  for (const [b, px] of [[BONE.WIPL, -.50], [BONE.WIPR, .18]]) O.rigid(b, () => {
    const by = .775; O.use(M.blackSteel).at([px, by, screenZ(px, by) - .014], [Math.atan(SCREEN_K) - Math.PI / 2, 0, 0], g => g.cyl(.013, .024, 12)); const p = (x, y, k) => [px + x, by + y, screenZ(px + x, by + y) - k];
    O.tube([p(0, 0, .022), p(.09, .022, .026), p(.24, .046, .020)], .0052, { seg: 6, f: .03 }); O.bar(p(.03, .046, .013), p(.46, .056, .013), .007, .012, .002); O.use(M.rubber).bar(p(.02, .044, .003), p(.47, .054, .003), .012, .004, 0);
  });

  // ======== roof with two broad pressed channels, rear wall ========
  P.use(M.paint).panel([[-.378, -.700, { r: .030, d: .05, c: .06 }], [-.378, .700, { r: .034, d: .055, c: .06 }], [.650, .700, { r: .034, d: .055, c: .06 }], [.650, -.700, { r: .034, d: .055, c: .06 }]], Object.assign((z, x, o) => { const a = Math.abs(x), k = smooth(.17, .20, a) * smooth(.47, .44, a) * smooth(-.34, -.16, z) * smooth(.62, .44, z); o.set(x, roofY(x, z) - .010 * k, z); }, { cuts: [-.47, -.44, -.20, -.17, .17, .20, .44, .47] }), { hint: [0, 1, 0], tol: .0016, step: .12 });
  P.panel([[-.838, -.06], [.838, -.06], [.838, .565, { c: 0 }], [.778, .655, { c: 0 }], [.700, 1.340, { r: .028 }], [-.700, 1.340], [-.778, .655, { c: 0 }], [-.838, .565, { c: 0 }]], (x, y, o) => o.set(x, y, .655 - .008 * (x / .8) ** 2), { hint: [0, 0, 1], r: .012, d: .03, c: .03, maxLen: .4, holes: [REAR_WIN.map(p => [...p, { c: .04, r: .008, d: .024 }])] });
  W.use(M.glass).panel(rnd(REAR_WIN, .04), (x, y, o) => o.set(x, y, .641), { hint: [0, 0, 1], r: .001, d: .002, maxLen: .6 }); O.use(M.rubber).rim(rnd(REAR_WIN, .04), (x, y, o) => o.set(x, y, .651), .009, { hint: [0, 0, 1], inset: .006, hole: true });
}

// square-section raised intake with a cyclone pre-cleaner: the dust bowl fills up out here
function snorkel(O, lo) {
  O.use(M.blackPoly).panel([[-1.10, .520], [-.70, .520], [-.70, .640], [-1.06, .640]], (z, y, o) => o.set(sideX(z, Math.min(y, .56)) + .016, y, z), { r: .010, d: .030, c: .016 });
  const path = [[.862, .580, -.93], [.905, .600, -.86], [.908, .700, -.70], [.900, .800, -.640], [.836, 1.300, -.438], [.832, 1.400, -.420]], w = .034;
  const f = O.fillet(path.map(p => v3(...p)), .09, lo ? 2 : 5, false), prof = [[-w, -w * .8], [-w * .8, -w], [w * .8, -w], [w, -w * .8], [w, w * .8], [w * .8, w], [-w * .8, w], [-w, w * .8]]; prof.push(prof[0]);
  O.sweep(prof, f.map((p, i) => { const t = f[Math.min(f.length - 1, i + 1)].clone().sub(f[Math.max(0, i - 1)]).normalize(), x = v3(0, 0, 1).addScaledVector(t, -t.z); if (x.lengthSq() < .05) x.set(0, 1, 0).addScaledVector(t, -t.y); x.normalize(); return { p, x: v3(0, 0, 0).crossVectors(t, x).normalize(), y: x }; }), { crease: 50, wear: .3, caps: true });
  O.at([.832, 1.40, -.420], null, g => { // collar, clear bowl with settled dust, vaned skirt, domed lid
    g.lathe([[.036, -.03], [.050, -.02], [.050, .005], [.044, .010]], lo ? 10 : 20, { crease: 30 });
    g.use(X.bowl).lathe([[.044, .006], [.078, .012], [.084, .024], [.084, .088], [.080, .092]], lo ? 12 : 26, { crease: 40 }); g.use(X.floor).lathe([[.0845, .024], [.0845, .046]], lo ? 12 : 26);
    g.use(M.blackPoly).lathe([[.088, .090], [.090, .098], [.090, .108], [.074, .112], [.074, .120]], lo ? 12 : 26, { crease: 30 }); if (!lo) for (let i = 0; i < 12; i++) g.at([0, 0, 0], [0, i * .5236, 0], q => q.rbox(.080, .122, 0, .022, .026, .003, 0)); g.lathe([[.0, .120], [.066, .120], [.066, .136], [.094, .134], [.096, .140], [.090, .152], [.060, .164], [0, .168]], lo ? 12 : 26, { crease: 40 }); g.use(M.zinc).lathe([[.014, .166], [.013, .174], [0, .176]], 8);
  });
  O.use(M.zinc); for (const t of [.25, .82]) { const a = v3(...path[3]), b = v3(...path[4]), p = a.lerp(b, t); O.at([p.x - .010, p.y, p.z], [Math.atan2(.202, .50), 0, 0], g => g.rbox(0, 0, 0, .088, .016, .078, .003)); }
  for (const z of [-1.05, -.90, -.74]) O.bolt([sideX(z, .54) + .016, .540, z], [1, 0, 0], .006);
}

// ---- bolted overfenders: flat-faced steel-look pockets with cut corners --------------------------------------------------------
function overfenders(O, sym, lo) {
  const prof = [[-.012, -.010], [.030, -.018], [.086, -.018], [.098, -.012], [.102, .0], [.102, .030], [.098, .040], [.030, .056], [.012, .062], [.008, .070], [.008, .100], [-.004, .102]];
  sym(() => {
    const fr = arch(ZF, .035, -.075, lo ? 14 : 40);
    const F = fr.map(([z, y], i) => { const a = fr[Math.max(0, i - 1)], b = fr[Math.min(fr.length - 1, i + 1)]; let ty = b[1] - a[1], tz = b[0] - a[0]; const l = Math.hypot(ty, tz); ty /= l; tz /= l; return { p: v3(sideX(z, y), y, z), x: v3(1, 0, 0), y: v3(0, tz, -ty) }; });
    O.use(X.arch).sweep(prof, F, { crease: 34, caps: true, wear: 1 });
    if (!lo) for (let i = 2; i < F.length - 1; i += 3) { const f = F[i], p = f.p.clone().addScaledVector(f.x, .008).addScaledVector(f.y, .085); O.use(M.zinc).at([p.x, p.y, p.z], [0, 0, -Math.PI / 2], g => { g.lathe([[.0105, 0], [.0105, .0015], [.007, .002]], 8); g.lathe([[.0072, .001], [.0070, .006], [0, .0065]], 6, { crease: 25, wear: 1 }); }); }
  });
  let k = 0; for (const s of [-1, 1]) { const y = -.09, z = ZF + .600; O.use(M.blackSteel).rbox(s * .80, y + .012, z, .31, .026, .012, .003); O.rigid(BONE.FLAP0 + k++, () => O.use(M.rubber).panel([[s * .80 - .150, y], [s * .80 + .150, y], [s * .80 + .140, y - .25], [s * .80 - .140, y - .25]], (x, yy, o) => o.set(x, yy, z + .012 + .12 * (y - yy) ** 2), { hint: [0, 0, 1], r: .003, d: .009, c: .012, back: true, maxLen: .14 })); }
}
