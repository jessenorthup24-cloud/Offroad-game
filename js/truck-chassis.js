// Bulldog running gear: ladder frame, solid axles, coil links, shocks, propshafts, steering, driveline, exhaust.
// Authored in the static rest pose. Parts that stretch between two bones (springs, links, hoses) use Geo.blend: both ends stay exactly
// on their brackets whatever the axle does. HARD holds the hard-points the poser in truck.js needs.
import * as THREE from 'three';
import { v3 } from './truck-geo.js';
import { M, BONE as B } from './truck-parts.js';
import { TRUCK } from './config.js';

const Y = TRUCK.restHubY, ZF = TRUCK.frontZ, ZR = TRUCK.rearZ;
export const KINGPIN = .79;
export const HARD = {
  // shocks: top eye (frame), bottom eye (axle), order FL FR RL RR
  shock: [-1, 1].map(s => ({ top: [s * .470, .235, ZF + .215], bot: [s * .520, Y + .01, ZF + .135] })).concat([-1, 1].map(s => ({ top: [s * .400, .100, ZR + .235], bot: [s * .560, Y - .01, ZR + .135] }))),
  pinF: [.16, Y + .015, ZF + .285], pinR: [0, Y + .015, ZR - .285], tcF: [.16, -.115, .015], tcR: [0, -.105, .435],
  pitman: [-.455, -.085, -1.955], pitArm: [-.455, -.245, -1.90],
};

export function buildChassis(O) {
  const lo = O.detail < .7, sym = fn => O.both(fn);
  frame(O, sym, lo); axles(O, sym, lo); suspension(O, sym, lo); steering(O, sym, lo); driveline(O, sym, lo);
}

function frame(O, sym, lo) {
  sym(s => {
    O.use(M.frame);
    O.rbox(.42, -.062, -1.62, .070, .112, 1.10, .006); O.rbox(.42, -.066, -.05, .076, .124, 2.10, .006); O.hexa([[.385, -.128, .98], [.455, -.128, .98], [.385, -.004, .98], [.455, -.004, .98], [.385, -.090, 1.25], [.455, -.090, 1.25], [.385, .012, 1.25], [.455, .012, 1.25]], .006); O.rbox(.42, -.039, 1.72, .070, .102, .96, .006);
    // coil towers + shock hoops, front and rear
    O.hexa([[.400, -.02, ZF - .10], [.600, .085, ZF - .085], [.400, .150, ZF - .10], [.600, .135, ZF - .085], [.400, -.02, ZF + .10], [.600, .085, ZF + .085], [.400, .150, ZF + .10], [.600, .135, ZF + .085]], .006);
    O.tube([[.42, .02, ZF + .34], [.455, .215, ZF + .30], [.475, .275, ZF + .20], [.455, .215, ZF + .10], [.42, .10, ZF + .06]], .020, { seg: 8, f: .06 });
    O.hexa([[.400, -.04, ZR - .10], [.600, .070, ZR - .085], [.400, .115, ZR - .10], [.600, .110, ZR - .085], [.400, -.04, ZR + .10], [.600, .070, ZR + .085], [.400, .115, ZR + .10], [.600, .110, ZR + .085]], .006);
    for (const [z, y] of [[ZF, .085], [ZR, .066]]) O.at([.540, y - .012, z], null, g => g.lathe([[.030, -.03], [.034, -.005], [.082, .0], [.082, .010]], 18));
    // bump stops
    for (const z of [ZF, ZR]) { O.use(M.frame).at([.430, -.125, z], null, g => g.cyl(.030, .02, 12)); O.use(M.bush).at([.430, -.165, z], null, g => g.lathe([[0, -.048], [.014, -.044], [.022, -.020], [.018, -.012], [.028, .004], [.028, .03]], 12)); }
    // body mounts, outriggers
    for (const z of [-1.95, -1.02, -.30, .62, 1.15, 2.05]) { O.use(M.frame).hexa([[.45, -.075, z - .05], [.62, -.04, z - .04], [.45, -.015, z - .05], [.62, -.018, z - .04], [.45, -.075, z + .05], [.62, -.04, z + .04], [.45, -.015, z + .05], [.62, -.018, z + .04]], .004); O.use(M.bush).at([.585, -.002, z], null, g => g.cyl(.032, .034, 12)); }
    // link brackets on the frame
    O.use(M.frame); for (const [x, y, z] of [[.42, -.17, -.62], [.42, -.17, .60]]) for (const d of [-.036, .036]) O.hexa([[x + d - .004, y - .045, z - .035], [x + d + .004, y - .045, z - .035], [x + d - .004, y + .09, z - .07], [x + d + .004, y + .09, z - .07], [x + d - .004, y - .045, z + .035], [x + d + .004, y - .045, z + .035], [x + d - .004, y + .09, z + .07], [x + d + .004, y + .09, z + .07]], .002);
    if (!lo) for (let i = 0; i < 9; i++) for (const z0 of [-1.9]) O.use(M.voidBlack).at([.4565, -.062, z0 + i * .46], [0, 0, -Math.PI / 2], g => g.cyl(.016, .001, 10));
  });
  // cross members
  O.use(M.frame); for (const [z, y, r] of [[-2.02, -.055, .034], [-1.02, -.095, .032], [1.13, -.045, .034], [1.98, -.035, .034]]) O.tube([[-.40, y, z], [.40, y, z]], r, { seg: 10 });
  O.rbox(0, -.045, 2.185, .80, .09, .05, .005); O.hexa([[-.40, -.165, -.10], [.40, -.165, -.10], [-.40, -.128, -.13], [.40, -.128, -.13], [-.40, -.165, .56], [.40, -.165, .56], [-.40, -.128, .59], [.40, -.128, .59]].map(p => p), .004); // gearbox cradle
  // skid plates: radiator/steering plate with drilled holes, transfer-case plate
  O.use(M.skid); const holes = []; if (!lo) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = -.28 + i * .14, y = .11 + j * .15; holes.push(Array.from({ length: 10 }, (_, k) => [x + .026 * Math.cos(k * .628), y + .026 * Math.sin(k * .628), { c: 0, r: .003, d: .006 }])); }
  O.at([0, -.150, -2.14], [Math.PI / 2 + .10, 0, 0], g => g.prism([[-.42, 0], [.42, 0], [.36, .38], [-.36, .38]], .006, { r: .002, c: .02, holes, step: .5 }));
  O.at([0, -.172, -.08], [Math.PI / 2, 0, 0], g => g.prism([[-.36, 0], [.36, 0], [.36, .62], [-.36, .62]], .006, { r: .002, c: .03, step: .5, holes: lo ? [] : [[[-.16, .22], [.16, .22], [.16, .30], [-.16, .30]], [[-.16, .38], [.16, .38], [.16, .46], [-.16, .46]]].map(h => h.map(p => [...p, { c: .035, r: .003, d: .006 }])) }));
}

function axles(O, sym, lo) {
  for (const [z, b, px] of [[ZF, B.AXF, .16], [ZR, B.AXR, 0]]) O.rigid(b, () => {
    const f = z < 0, d = f ? 1 : -1; // d: direction the pinion points
    O.use(M.axle); // tubes, stepped into the centre casting, weld beads
    O.at([0, Y, z], null, g => {
      g.lathe([[.043, -.745], [.043, px - .19], [.052, px - .175], [.075, px - .12]], 16, { axis: 'x' }); g.lathe([[.075, px + .12], [.052, px + .175], [.043, px + .19], [.043, .745]], 16, { axis: 'x' });
      // banjo housing
      g.use(M.cast).at([px, 0, 0], [Math.PI / 2 * d, 0, 0], q => { q.lathe([[.0, -.118], [.055, -.114], [.105, -.092], [.128, -.075], [.138, -.060], [.143, -.045], [.140, -.02], [.132, .02], [.112, .065], [.080, .110], [.062, .150], [.056, .200], [.060, .215], [.060, .235], [.040, .240]].map(p => [p[0], p[1]]), 22, { crease: 42 }); });
      g.use(M.cast).at([px, 0, 0], [Math.PI / 2 * d, 0, 0], q => { for (let i = 0; i < 10; i++) { const a = i * .6283; q.bolt([.120 * Math.cos(a), -.080, .120 * Math.sin(a)], [Math.cos(a) * .4, -1, Math.sin(a) * .4], .0065); } for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4; q.hexa([[.060, .02, -.005], [.118, .02, -.005], [.052, .16, -.003], [.066, .16, -.003], [.060, .02, .005], [.118, .02, .005], [.052, .16, .003], [.066, .16, .003]].map(p => [p[0] * Math.cos(a) - p[2] * Math.sin(a), p[1], p[0] * Math.sin(a) + p[2] * Math.cos(a)]), .002); } });
      g.use(M.skid).at([px, -.008, -d * .105], null, q => q.lathe([[.085, -.012], [.095, -.004], [.095, .004], [.085, .012]].map(p => p), 20, { axis: 'z' })); // diff guard ring
      // truss over the tube
      g.use(M.axle); const L0 = -.60, L1 = px - .15; g.hexa([[L0, .036, -.018], [L1, .036, -.022], [L0 + .06, .078, -.012], [L1, .118, -.014], [L0, .036, .018], [L1, .036, .022], [L0 + .06, .078, .012], [L1, .118, .014]], .004); g.hexa([[px + .15, .036, -.022], [.60, .036, -.018], [px + .15, .118, -.014], [.54, .078, -.012], [px + .15, .036, .022], [.60, .036, .018], [px + .15, .118, .014], [.54, .078, .012]], .004); g.rbox(px, .142, 0, .26, .012, .06, .003);
      g.use(M.brass).tube([[px - .11, .10, .03], [px - .3, .056, .03], [-.68, .05, .02]], .0035, { seg: 5 }); g.tube([[px + .11, .10, .03], [px + .3, .056, .03], [.68, .05, .02]], .0035, { seg: 5 });
    });
    O.push(new THREE.Matrix4().makeTranslation(0, 0, 0)); sym(s => {
      O.use(M.axle); O.at([.540, Y + .060, z], null, g => { g.lathe([[.0, -.02], [.048, -.02], [.084, 0], [.088, .010], [.078, .008], [.040, .012], [.036, .045], [0, .05]], 18); g.rbox(0, -.03, 0, .075, .05, .075, .005); });
      // shock tab, link brackets
      const sb = HARD.shock[(f ? 0 : 2) + 1].bot; for (const dx of [-.026, .026]) O.hexa([[sb[0] + dx - .004, sb[1] - .028, sb[2] - .02], [sb[0] + dx + .004, sb[1] - .028, sb[2] - .02], [sb[0] + dx - .004, sb[1] + .03, sb[2] - .02], [sb[0] + dx + .004, sb[1] + .03, sb[2] - .02], [sb[0] + dx - .004, sb[1] - .028, sb[2] + .025], [sb[0] + dx + .004, sb[1] - .028, sb[2] + .025], [sb[0] + dx - .004, sb[1] + .025, sb[2] + .025], [sb[0] + dx + .004, sb[1] + .025, sb[2] + .025]].map(p => p), .002); O.rbox(sb[0], Y, z + .07, .062, .045, .09, .004);
      for (const dx of [-.034, .034]) O.hexa([[.44 + dx - .004, Y - .085, z + d * .015 - .03], [.44 + dx + .004, Y - .085, z + d * .015 - .03], [.44 + dx - .004, Y + .02, z - .04], [.44 + dx + .004, Y + .02, z - .04], [.44 + dx - .004, Y - .085, z + d * .015 + .03], [.44 + dx + .004, Y - .085, z + d * .015 + .03], [.44 + dx - .004, Y + .02, z + .04], [.44 + dx + .004, Y + .02, z + .04]], .002);
      if (f) { // forged C at the end of the front axle, kingpin caps
        O.use(M.cast).hexa([[.70, Y - .055, z - .05], [.745, Y - .125, z - .038], [.70, Y + .055, z - .05], [.745, Y + .125, z - .038], [.70, Y - .055, z + .05], [.745, Y - .125, z + .038], [.70, Y + .055, z + .05], [.745, Y + .125, z + .038]], .010); for (const q of [-1, 1]) O.rbox(.772, Y + q * .112, z, .075, .030, .066, .010);
      } else { O.use(M.cast).at([.76, Y, z], null, g => g.lathe([[.043, -.03], [.075, -.018], [.095, -.010], [.095, .012], [.062, .020], [.060, .080], [.0, .085]], 20, { axis: 'x' })); caliper(O, .80, Y, z, -1); }
    }); O.pop();
  });
  // front knuckles: spindle, upright, steering arm, caliper
  for (const s of [-1, 1]) O.rigid(s < 0 ? B.KNL : B.KNR, () => { O.push(new THREE.Matrix4().makeScale(s, 1, 1)); O.use(M.cast);
    O.hexa([[.772, Y - .098, ZF - .055], [.812, Y - .098, ZF - .055], [.772, Y + .098, ZF - .055], [.812, Y + .098, ZF - .055], [.772, Y - .098, ZF + .055], [.812, Y - .098, ZF + .055], [.772, Y + .098, ZF + .055], [.812, Y + .098, ZF + .055]], .016);
    O.at([.82, Y, ZF], null, g => g.lathe([[.085, -.02], [.092, -.008], [.092, .010], [.060, .018], [.058, .070], [0, .074]], 20, { axis: 'x' })); for (const q of [-1, 1]) O.use(M.zinc).at([KINGPIN, Y + q * .135, ZF], null, g => g.cyl(.022, .02, 10));
    O.use(M.cast).hexa([[.770, Y - .060, ZF - .05], [.800, Y - .060, ZF - .05], [.770, Y - .025, ZF - .05], [.800, Y - .025, ZF - .05], [.690, Y - .055, ZF - .215], [.728, Y - .055, ZF - .215], [.690, Y - .028, ZF - .215], [.728, Y - .028, ZF - .215]], .006);
    if (s > 0) O.hexa([[.770, Y + .060, ZF - .05], [.800, Y + .060, ZF - .05], [.770, Y + .095, ZF - .05], [.800, Y + .095, ZF - .05], [.660, Y + .075, ZF - .20], [.700, Y + .075, ZF - .20], [.660, Y + .100, ZF - .20], [.700, Y + .100, ZF - .20]], .006);
    caliper(O, .80, Y, ZF, 1); O.pop(); });
}
function caliper(O, x, y, z, d) { O.use(M.caliper).at([x + .012, y + .055, z + d * .150], [-d * .35, 0, 0], g => { g.rbox(-.028, 0, 0, .046, .125, .068, .010); g.rbox(.026, 0, 0, .020, .120, .060, .008); g.rbox(0, .012, d * .032, .07, .075, .018, .006); for (const q of [-.03, .03]) g.use(M.zinc).at([-.052, q, 0], null, k => k.cyl(.018, .008, 12, { axis: 'x' })); }); }

function suspension(O, sym, lo) {
  // --- coil springs: tapered pig-tail ends, 7.5 turns. Shader keeps the wire round while the helix is stretched between frame and axle
  for (const [z, ax, yt] of [[ZF, B.AXF, .070], [ZR, B.AXR, .050]]) for (const s of [-1, 1]) O.blend(0, ax, null, .0092, () => {
    O.use(M.spring); const y0 = Y + .078, n = lo ? 46 : 108, p = [], tw = []; const T = 7.6; let id = 0; for (let i = 0; i <= n; i++) { const t = i / n, a = t * T * Math.PI * 2 * s, e = Math.min(1, Math.min(t, 1 - t) * T / .8), h = t < .1 ? t * .35 : t > .9 ? .965 + (t - .9) * .35 : .035 + (t - .1) / .8 * .93, r = .054 + .010 * e; p.push(v3(s * .540 + r * Math.cos(a), y0 + (yt - y0) * h, z + r * Math.sin(a))); tw.push(1 - h); }
    O.tube(p, .0092, { seg: lo ? 4 : 7, f: 0, w: u => { const q = Math.min(n, Math.max(0, u * n)), k = Math.floor(q); return tw[k] + ((tw[Math.min(n, k + 1)] - tw[k]) * (q - k)); } });
  });
  // --- shocks: body (top) + chromed rod, remote reservoir clamped alongside
  HARD.shock.forEach((h, i) => {
    const T = v3(...h.top), E = v3(...h.bot), len = T.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), E.clone().sub(T).normalize()), s = i & 1 ? 1 : -1;
    O.rigid(B.SHB + i, () => O.push(new THREE.Matrix4().compose(T, q, v3(1, 1, 1))).both(k => { if (k < 0) return; const eye = g => { g.use(M.zinc).cyl(.020, .034, 12, { axis: 'x' }); g.use(M.bush).cyl(.013, .046, 8, { axis: 'x' }); }; eye(O); O.use(M.shockBody).lathe([[0, -.410], [.022, -.410], [.034, -.400], [.034, -.385], [.031, -.380], [.031, -.060], [.034, -.055], [.034, -.030], [.018, -.018], [.012, -.010]], 18, { crease: 40, wear: .3 }); O.use(M.shockRes).lathe([[.0318, -.33], [.0318, -.14]], 18); O.at([s * .062, -.17, .02], null, g => { g.use(M.shockRes).lathe([[0, -.115], [.020, -.115], [.026, -.108], [.026, .095], [.022, .105], [0, .105]], 14); g.use(M.zinc).lathe([[.027, -.05], [.028, -.048], [.028, -.036], [.027, -.034]], 14); g.lathe([[.027, .04], [.028, .042], [.028, .054], [.027, .056]], 14); }); O.use(M.zinc).rbox(s * .034, -.215, .010, .04, .012, .03, .003); O.rbox(s * .034, -.125, .010, .04, .012, .03, .003); O.use(M.hose).tube([[s * .062, -.065, .02], [s * .055, -.035, .02], [s * .018, -.036, .008]], .006, { seg: 6, f: .02 }); }).pop());
    O.rigid(B.SHR + i, () => O.push(new THREE.Matrix4().compose(E, q, v3(1, 1, 1))).both(k => { if (k < 0) return; O.use(M.zinc).cyl(.020, .034, 12, { axis: 'x' }); O.use(M.bush).cyl(.013, .046, 10, { axis: 'x' }); O.use(M.shockRes).lathe([[.010, .012], [.018, .020], [.024, .030], [.024, .038], [.0, .040]], 12); O.use(M.shockRod).lathe([[.0105, .03], [.0105, .44]], 12); }).pop());
  });
  // --- links. Each: frame point, axle point, radius, with bushed eyes on both ends
  const link = (b, a, e, r, bend) => { const w = t => t, P = v3(...a), Q = v3(...e); O.blend(0, b, null, r, () => { O.use(M.link).tube(bend ? [P, P.clone().lerp(Q, .5).add(v3(...bend)), Q] : [P, P.clone().lerp(Q, .02), P.clone().lerp(Q, .25), P.clone().lerp(Q, .5), P.clone().lerp(Q, .75), P.clone().lerp(Q, .98), Q], r, { seg: 10, f: bend ? .3 : 0, w }); });
    for (const [bn, p] of [[0, P], [b, Q]]) O.rigid(bn, () => O.at([p.x, p.y, p.z], null, g => { g.use(M.cast).cyl(r + .012, .058, 14, { axis: 'x', wear: 1 }); g.use(M.bush).cyl(r + .004, .066, 10, { axis: 'x' }); g.use(M.zinc).cyl(.010, .100, 8, { axis: 'x' }); })); };
  for (const s of [-1, 1]) {
    link(B.AXF, [s * .42, -.175, -.62], [s * .44, Y - .050, ZF + .02], .024); link(B.AXF, [s * .33, -.075, -.80], [s * (s > 0 ? .33 : .22), Y + .125, ZF + .01], .018);
    link(B.AXR, [s * .42, -.175, .60], [s * .44, Y - .050, ZR - .02], .026); link(B.AXR, [s * .34, -.070, .78], [s * .15, Y + .150, ZR - .01], .019);
  }
  link(B.AXF, [-.40, -.165, ZF - .125], [.47, Y + .065, ZF - .095], .018); link(B.AXR, [.40, -.100, ZR + .125], [-.47, Y + .060, ZR + .105], .018); // panhard rods
  O.use(M.frame).hexa([[-.435, -.20, ZF - .16], [-.375, -.20, ZF - .16], [-.455, -.10, ZF - .19], [-.385, -.10, ZF - .19], [-.435, -.20, ZF - .09], [-.375, -.20, ZF - .09], [-.455, -.10, ZF - .06], [-.385, -.10, ZF - .06]], .004); O.hexa([[.375, -.135, ZR + .09], [.435, -.135, ZR + .09], [.385, -.06, ZR + .06], [.455, -.06, ZR + .06], [.375, -.135, ZR + .16], [.435, -.135, ZR + .16], [.385, -.06, ZR + .19], [.455, -.06, ZR + .19]], .004);
  // --- anti-roll bar + drop links, brake hoses, breather
  for (const [z, b, dz] of [[ZF, B.AXF, .30], [ZR, B.AXR, .33]]) { O.use(M.link).tube([[-.50, -.13, z + dz - .22], [-.50, -.115, z + dz - .02], [-.40, -.115, z + dz], [.40, -.115, z + dz], [.50, -.115, z + dz - .02], [.50, -.13, z + dz - .22]], .0125, { seg: 8, f: .05 }); }
  for (const s of [-1, 1]) for (const [z, b, dz] of [[ZF, B.AXF, .08], [ZR, B.AXR, .11]]) { O.blend(0, b, null, .007, () => O.use(M.zinc).tube([[s * .515, -.13, z + dz], [s * .60, Y + .03, z + dz * .7]], .007, { seg: 6, w: t => t })); O.blend(0, b, null, .0065, () => O.use(M.hose).tube([[s * .455, -.02, z - .10], [s * .52, -.10, z - .16], [s * .60, -.26, z - .15], [s * .66, Y + .03, z - .07]], .0065, { seg: 6, f: .12, w: t => t * t * (3 - 2 * t) })); }
}

function steering(O, sym, lo) {
  O.use(M.cast).rbox(-.462, -.045, -1.955, .10, .13, .15, .02); O.at([-.455, .04, -1.955], null, g => g.cyl(.045, .05, 14)); O.use(M.link).tube([[-.455, .06, -1.955], [-.42, .20, -1.60], [-.38, .55, -.70]], .011, { seg: 6, f: .05 });
  O.rigid(B.PIT, () => O.use(M.cast).hexa([[-.475, -.125, -1.975], [-.435, -.125, -1.975], [-.485, -.075, -1.985], [-.425, -.075, -1.985], [-.470, -.255, -1.915], [-.440, -.255, -1.915], [-.480, -.225, -1.880], [-.430, -.225, -1.880]].map(p => p), .006));
  const joint = (b, p) => O.rigid(b, () => O.at(p, null, g => { g.use(M.cast).lathe([[0, -.022], [.020, -.020], [.024, -.006], [.020, .010], [.012, .018], [.010, .034], [0, .036]], 12); }));
  const rod = (b0, b1, a, e, r) => { O.blend(b0, b1, null, r, () => O.use(M.link).tube([0, .2, .4, .6, .8, 1].map(t => v3(...a).lerp(v3(...e), t)), r, { seg: 10, f: 0, w: t => t })); joint(b0, a); joint(b1, e); O.blend(b0, b1, null, r + .005, () => { const A = v3(...a), E = v3(...e); O.use(M.zinc).tube([A.clone().lerp(E, .08), A.clone().lerp(E, .17)], r + .005, { seg: 10, f: 0, w: t => .08 + .09 * t }); O.tube([A.clone().lerp(E, .83), A.clone().lerp(E, .92)], r + .005, { seg: 10, f: 0, w: t => .83 + .09 * t }); }); };
  rod(B.KNL, B.KNR, [-.708, Y - .068, ZF - .205], [.708, Y - .068, ZF - .205], .0175);              // tie rod
  rod(B.PIT, B.KNR, HARD.pitArm, [.680, Y + .100, ZF - .190], .0165);                               // drag link
  O.blend(B.KNL, B.KNR, null, .024, () => O.use(M.jackRed).tube([v3(-.15, Y - .068, ZF - .262), v3(.20, Y - .068, ZF - .262)], .024, { seg: 12, w: () => .5 })); // steering damper
  O.blend(B.KNL, B.KNR, null, .009, () => O.use(M.shockRod).tube([v3(.20, Y - .068, ZF - .262), v3(.48, Y - .068, ZF - .262)], .009, { seg: 8, w: () => .5 }));
}

function driveline(O, sym, lo) {
  // engine, sump, bellhousing, gearbox, transfer case
  O.use(M.engine).rbox(0, .20, -1.42, .44, .42, .74, .02); O.hexa([[-.15, -.055, -1.62], [.15, -.055, -1.62], [-.21, .01, -1.72], [.21, .01, -1.72], [-.15, -.055, -1.18], [.15, -.055, -1.18], [-.21, .01, -1.08], [.21, .01, -1.08]], .015); O.use(M.castAlu).rbox(0, .46, -1.42, .34, .10, .70, .02);
  O.at([0, .10, -1.04], null, g => g.lathe([[.0, 0], [.225, 0], [.235, .02], [.225, .05], [.185, .20], [.150, .24], [.140, .60], [.125, .75], [0, .75]], 20, { axis: 'z', crease: 45 })); if (!lo) for (let i = 0; i < 8; i++) O.at([0, .10, -1.04], [0, 0, i * .785], g => g.rbox(.175, 0, .30, .05, .008, .42, .002)); O.rbox(0, -.055, -.50, .24, .05, .42, .012);
  O.use(M.cast).rbox(.06, -.055, .22, .40, .185, .22, .03); O.at([.0, -.02, .34], null, g => g.lathe([[.0, -.06], [.11, -.06], [.105, .0], [.060, .04], [.052, .075], [0, .08]], 16, { axis: 'z' })); O.at([.16, -.115, .09], null, g => g.lathe([[.048, -.055], [.055, 0], [.09, .04], [.09, .06]], 14, { axis: 'z' })); for (let i = 0; i < 8; i++) O.bolt([-.11 + i * .05, .025, .335], [0, 0, 1], .006);
  // propshafts with cross-jointed yokes and a slip spline. Cardan yoke = fork + spider
  const yoke = (z, d, turn) => { O.at([0, 0, z], [0, 0, turn], g => { g.use(M.cast); g.lathe([[.0, -.012], [.030, -.012], [.030, .012], [0, .012]], 12, { axis: 'z' }); for (const q of [-1, 1]) g.hexa([[q * .034 - .008, -.020, 0], [q * .034 + .008, -.020, 0], [q * .034 - .008, .020, 0], [q * .034 + .008, .020, 0], [q * .034 - .008, -.016, d * .055], [q * .034 + .008, -.016, d * .055], [q * .034 - .008, .016, d * .055], [q * .034 + .008, .016, d * .055]], .004); }); };
  const spider = () => { O.use(M.zinc).at([0, 0, 0], null, g => { g.cyl(.012, .086, 8, { axis: 'x' }); g.cyl(.012, .086, 8, { axis: 'y' }); }); };
  for (const [b, bp, bt, a, e] of [[B.DSF, B.PNF, B.TCF, HARD.tcF, HARD.pinF], [B.DSR, B.PNR, B.TCR, HARD.tcR, HARD.pinR]]) {
    const A = v3(...a), E = v3(...e), L = A.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), E.clone().sub(A).normalize()), d = Math.sign(e[2] - a[2]);
    O.rigid(b, () => { O.push(new THREE.Matrix4().compose(A, q, v3(1, 1, 1))); O.use(M.link).lathe([[.0, .05], [.026, .05], [.038, .075], [.038, L * .66], [.030, L * .68], [.026, L * .70], [.026, L - .10], [.032, L - .085], [.032, L - .05], [0, L - .05]], 16, { axis: 'z', wear: .4 }); O.use(M.bush).lathe([[.028, L * .70], [.034, L * .705], [.029, L * .715], [.034, L * .725], [.029, L * .735], [.034, L * .745], [.028, L * .75]], 12, { axis: 'z' }); yoke(.055, -1, 0); yoke(L - .055, 1, 0); spider(); O.at([0, 0, L], null, spider); O.use(M.zinc).rbox(.036, 0, L * .3, .012, .03, .04, .002); O.pop(); });
    O.rigid(bp, () => O.at(e, null, () => { yoke(d * .055, -d, Math.PI / 2); O.use(M.cast).cyl(.048, .014, 14, { axis: 'z' }); })); O.rigid(bt, () => O.at(a, null, () => { yoke(-d * .055, d, Math.PI / 2); }));
  }
  // exhaust: downpipe, silencer, over-axle tail pipe
  O.use(M.exhaust).tube([[.26, .12, -1.25], [.29, -.06, -1.12], [.30, -.10, -.80], [.30, -.105, .45]], .030, { seg: 10, f: .08 }); O.at([.285, -.075, .80], null, g => g.lathe([[.030, -.30], [.075, -.27], [.082, -.255], [.082, .255], [.075, .27], [.030, .30]], 20, { axis: 'z', crease: 25, wear: .3 }), [1.15, .72, 1]); O.tube([[.30, -.075, 1.08], [.30, .015, 1.28], [.30, .035, 1.62], [.34, .00, 1.90], [.60, -.045, 2.03], [.735, -.048, 2.09]], .028, { seg: 10, f: .10, caps: false }); O.at([.735, -.048, 2.09], [0, 1.15, 0], g => { g.use(M.exhaust).lathe([[.030, -.01], [.033, 0], [.033, .055], [.029, .056], [.028, .0]], 14, { axis: 'z' }); g.use(M.voidBlack).lathe([[.028, .01], [0, .0101]], 12, { axis: 'z' }); });
  // main tank between the rails behind the axle, side tank, air receiver, battery box
  O.use(M.tank).rbox(0, .035, 1.93, .66, .15, .34, .03); O.use(M.skid).at([0, -.045, 1.76], [Math.PI / 2, 0, 0], g => g.prism([[-.35, 0], [.35, 0], [.35, .36], [-.35, .36]], .005, { r: .002, c: .02 }));
  O.use(M.tank).rbox(-.67, -.060, -.12, .34, .15, .78, .03); O.use(M.strap).rbox(-.67, -.060, -.32, .345, .155, .03, .004); O.rbox(-.67, -.060, .10, .345, .155, .03, .004);
  O.use(M.shockRes).at([.66, -.050, .12], null, g => g.lathe([[0, -.27], [.04, -.265], [.068, -.235], [.068, .235], [.04, .265], [0, .27]], 16, { axis: 'z', crease: 40 })); O.use(M.zinc); for (const z of [-.05, .29]) O.at([.66, -.05, z], null, g => g.lathe([[.069, -.012], [.070, -.01], [.070, .01], [.069, .012]], 14, { axis: 'z' })); O.use(M.tank).rbox(.67, -.045, -.42, .28, .13, .26, .012);
  // floor pan, tunnel, firewall seen from below / through the arches; engine bay ancillaries
  O.use(M.liner).rbox(0, -.012, .08, 1.74, .020, 1.42, .004); O.rbox(0, .06, .05, .34, .14, 1.35, .03); O.rbox(0, .38, -.652, 1.60, .80, .02, .004); for (let i = 0; i < 6; i++) O.rbox(.65, -.024, -.5 + i * .24, .36, .012, .05, .003); O.use(M.liner).rbox(0, .115, 1.48, 1.68, .016, 1.36, .003);
  O.use(M.brass).tube([[-.375, -.01, -1.9], [-.375, -.01, 1.0], [-.375, .02, 1.3], [-.375, .02, 1.6]], .004, { seg: 5, f: .04 }); O.tube([[-.370, -.022, -1.0], [-.370, -.022, 1.0], [-.30, .01, 1.7]], .005, { seg: 5, f: .04 });
}
