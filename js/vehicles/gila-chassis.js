// Gila running gear: kicked-up ladder frame, wide one-ton axles on long links (three-link + track bar in front, triangulated four-link behind),
// tall coilovers at every corner, hydraulic-assist steering, V8 with exposed headers, flat belly. Authored in the static rest pose.
import * as THREE from 'three';
import { v3, mat } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { K } from './kestrel-body.js';
import { C } from './gila-parts.js';
import { ZF, ZR, Y } from './gila-dims.js';

export const KINGPIN = .822;
const OUT = .030; // everything outboard sits 30 mm further out than on the shared axle layout
export const HARD = {
  shock: [-1, 1].map(s => ({ top: [s * .468, .440, ZF + .085], bot: [s * .560, Y + .010, ZF + .100] })).concat([-1, 1].map(s => ({ top: [s * .500, .395, ZR - .060], bot: [s * .585, Y, ZR - .100] }))),
  pinF: [.14, Y + .015, ZF + .265], pinR: [0, Y + .015, ZR - .265], tcF: [.14, -.092, -.170], tcR: [0, -.082, .205],
  pitman: [-.392, -.070, -1.600], pitArm: [-.392, -.205, -1.560],
};
const X8 = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];

export function buildChassis(O) {
  const lo = O.detail < .7, sym = fn => O.both(fn);
  frame(O, sym, lo); axles(O, sym, lo); suspension(O, sym, lo); steering(O); driveline(O, sym, lo);
}

function frame(O, sym, lo) {
  const rail = [[-1.700, .052, .360], [-1.520, .092, .360], [-.980, .092, .360], [-.740, .004, .372], [.700, .004, .372], [.930, .080, .350], [1.560, .080, .345], [1.765, .040, .345]], h = .108; // z, top, x
  sym(() => {
    O.use(M.frame); for (let i = 0; i < rail.length - 1; i++) { const [z0, t0, x0] = rail[i], [z1, t1, x1] = rail[i + 1], w = .034; O.hexa([[x0 - w, t0 - h, z0], [x0 + w, t0 - h, z0], [x0 - w, t0, z0], [x0 + w, t0, z0], [x1 - w, t1 - h, z1], [x1 + w, t1 - h, z1], [x1 - w, t1, z1], [x1 + w, t1, z1]], .005); }
    // coilover towers: hoop off the rail in front, plate tower behind
    const F = HARD.shock[1].top, R = HARD.shock[3].top; O.use(K.tube).tube([[.375, .06, ZF - .150], [.440, .340, ZF - .040], [F[0], F[1] + .050, F[2]], [.440, .340, ZF + .200], [.375, .06, ZF + .260]], .0195, { seg: 9, f: .08 });
    for (const d of [-.034, .034]) O.use(M.frame).hexa(X8(F[0] + d - .003, F[0] + d + .003, F[1] - .025, F[1] + .055, F[2] - .028, F[2] + .028), .002);
    O.use(M.frame); for (const d of [-.036, .036]) O.hexa([[R[0] + d - .003, R[1] - .030, R[2] - .03], [R[0] + d + .003, R[1] - .030, R[2] - .03], [R[0] + d - .003, R[1] + .040, R[2] - .05], [R[0] + d + .003, R[1] + .040, R[2] - .05], [R[0] + d - .003, R[1] - .030, R[2] + .03], [R[0] + d + .003, R[1] - .030, R[2] + .03], [R[0] + d - .003, R[1] + .040, R[2] + .05], [R[0] + d + .003, R[1] + .040, R[2] + .05]], .002);
    O.tube([[.36, .05, ZR - .24], [.430, .270, ZR - .15], [.465, .405, ZR - .06], [.430, .270, ZR + .07], [.36, .05, ZR + .16]], .018, { seg: 8, f: .08 });
    // bump stops, body mounts
    for (const [z, y] of [[ZF, -.018], [ZR, -.030]]) { O.use(M.frame).at([.372, y - .006, z], null, g => g.cyl(.030, .02, 12)); O.use(M.bush).at([.372, y - .046, z], null, g => g.lathe([[0, -.050], [.014, -.046], [.023, -.020], [.018, -.012], [.028, .004], [.028, .03]], 12)); }
    for (const z of [-.62, -.05, .56, 1.55]) { const y = z > 1 ? .040 : 0; O.use(M.frame).hexa([[.395, y - .070, z - .045], [.560, y - .030, z - .035], [.395, y - .010, z - .045], [.560, y - .010, z - .035], [.395, y - .070, z + .045], [.560, y - .030, z + .035], [.395, y - .010, z + .045], [.560, y - .010, z + .035]], .004); O.use(M.bush).at([.530, y + .004, z], null, g => g.cyl(.028, .030, 12)); }
    // link towers under the belly
    O.use(M.frame); for (const [x, z] of [[.300, -.090], [.325, .165]]) for (const d of [-.036, .036]) O.hexa(X8(x + d - .004, x + d + .004, -.165, -.060, z - .045, z + .045), .002);
  });
  O.use(M.frame); for (const [z, y, r] of [[-1.640, .010, .030], [-.70, -.070, .028], [.60, -.050, .030], [1.70, .010, .030]]) O.tube([[-.35, y, z], [.35, y, z]], r, { seg: 10 }); O.hexa([[-.34, -.140, -.26], [.34, -.140, -.26], [-.34, -.112, -.28], [.34, -.112, -.28], [-.34, -.140, .34], [.34, -.140, .34], [-.34, -.112, .36], [.34, -.112, .36]], .004);
  // full-width belly pan with turned-up ends and drain slots, steering skid
  const slot = (x, y, w = .13, h = .045) => [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]].map(p => [...p, { c: .035, r: .003, d: .006 }]);
  O.use(M.skid).at([0, -.148, -.36], [Math.PI / 2, 0, 0], g => g.prism([[-.35, 0], [.35, 0], [.37, .10], [.37, .72], [.35, .82], [-.35, .82], [-.37, .72], [-.37, .10]], .006, { r: .002, c: .02, step: .5, holes: lo ? [] : [slot(0, .24), slot(0, .40), slot(0, .56)] })); O.hexa([[-.34, -.095, -.475], [.34, -.095, -.475], [-.34, -.089, -.475], [.34, -.089, -.475], [-.35, -.154, -.360], [.35, -.154, -.360], [-.35, -.148, -.360], [.35, -.148, -.360]], 0); O.hexa([[-.35, -.154, .460], [.35, -.154, .460], [-.35, -.148, .460], [.35, -.148, .460], [-.34, -.085, .575], [.34, -.085, .575], [-.34, -.079, .575], [.34, -.079, .575]], 0);
  if (!lo) for (const x of [-.30, .30]) for (const z of [-.30, .05, .40]) O.use(M.zinc).at([x, -.1545, z], [Math.PI, 0, 0], g => g.lathe([[.012, 0], [.011, .003], [0, .004]], 10)); 
  const holes = []; if (!lo) for (let i = 0; i < 4; i++) holes.push(Array.from({ length: 10 }, (_, k) => [-.195 + i * .13 + .024 * Math.cos(k * .628), .12 + .024 * Math.sin(k * .628), { c: 0, r: .003, d: .006 }])); O.use(M.skid).at([0, -.100, -1.665], [Math.PI / 2 - .05, 0, 0], g => g.prism([[-.34, 0], [.34, 0], [.30, .24], [-.30, .24]], .006, { r: .002, c: .02, holes, step: .5 }));
}

function axles(O, sym, lo) {
  const E = .745 + OUT; for (const [z, b, px] of [[ZF, B.AXF, .14], [ZR, B.AXR, 0]]) O.rigid(b, () => {
    const f = z < 0, d = f ? 1 : -1;
    O.use(M.axle); O.at([0, Y, z], null, g => {
      g.lathe([[.041, -E], [.041, px - .18], [.050, px - .165], [.072, px - .115]], 16, { axis: 'x' }); g.lathe([[.072, px + .115], [.050, px + .165], [.041, px + .18], [.041, E]], 16, { axis: 'x' });
      g.use(M.cast).at([px, 0, 0], [Math.PI / 2 * d, 0, 0], q => { q.lathe([[0, -.112], [.050, -.110], [.098, -.094], [.122, -.076], [.133, -.060], [.137, -.045], [.134, -.02], [.126, .02], [.106, .062], [.076, .105], [.058, .140], [.053, .185], [.057, .198], [.057, .216], [.038, .222]], 22, { crease: 42 }); if (!lo) for (let i = 0; i < 10; i++) { const a = i * .6283; q.bolt([.114 * Math.cos(a), -.081, .114 * Math.sin(a)], [Math.cos(a) * .4, -1, Math.sin(a) * .4], .006); } for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4; q.hexa([[.056, .02, -.005], [.112, .02, -.005], [.049, .150, -.003], [.062, .150, -.003], [.056, .02, .005], [.112, .02, .005], [.049, .150, .003], [.062, .150, .003]].map(p => [p[0] * Math.cos(a) - p[2] * Math.sin(a), p[1], p[0] * Math.sin(a) + p[2] * Math.cos(a)]), .002); } });
      // painted diff cover with cross ribs (the shared house colour of the exposed links)
      g.use(C.cream).at([px, 0, -d * .108], null, q => { q.lathe((d > 0 ? [[.040, -.012], [.085, -.006], [.094, .010]] : [[.094, -.010], [.085, .006], [.040, .012]]).map(p => p), 18, { axis: 'z' }); });
      // truss
      g.use(M.axle); const L0 = -.62, L1 = px - .14; g.hexa([[L0, .034, -.016], [L1, .034, -.020], [L0 + .06, .070, -.010], [L1, .108, -.012], [L0, .034, .016], [L1, .034, .020], [L0 + .06, .070, .010], [L1, .108, .012]], .004); g.hexa([[px + .14, .034, -.020], [.62, .034, -.016], [px + .14, .108, -.012], [.56, .070, -.010], [px + .14, .034, .020], [.62, .034, .016], [px + .14, .108, .012], [.56, .070, .010]], .004); g.rbox(px, .134, 0, .24, .010, .055, .003);
      g.use(M.brass).tube([[px - .10, .095, .028], [px - .27, .054, .028], [-.70, .048, .02]], .0035, { seg: 5 }); g.tube([[px + .10, .095, .028], [px + .27, .054, .028], [.70, .048, .02]], .0035, { seg: 5 });
      if (!f) for (const s of [-1, 1]) for (const e of [-.032, .032]) g.hexa(X8(s * .085 + e - .004, s * .085 + e + .004, .10, .185, -.045, .035), .002); // upper link clevises on the housing
    });
    sym(() => {
      const sb = HARD.shock[(f ? 0 : 2) + 1].bot; O.use(M.axle); for (const dx of [-.028, .028]) O.hexa(X8(sb[0] + dx - .004, sb[0] + dx + .004, sb[1] - .045, sb[1] + .028, sb[2] - .024, sb[2] + .026), .002); O.rbox(sb[0], Y - .02, (z + sb[2]) / 2, .066, .036, Math.abs(sb[2] - z), .004);
      const lx = f ? .375 : .430; for (const dx of [-.034, .034]) O.hexa(X8(lx + dx - .004, lx + dx + .004, Y - .088, Y + .02, z - .036, z + .036), .002);
      if (f) { O.use(M.cast).hexa([[.700 + OUT, Y - .055, z - .05], [.745 + OUT, Y - .118, z - .036], [.700 + OUT, Y + .055, z - .05], [.745 + OUT, Y + .118, z - .036], [.700 + OUT, Y - .055, z + .05], [.745 + OUT, Y - .118, z + .036], [.700 + OUT, Y + .055, z + .05], [.745 + OUT, Y + .118, z + .036]], .010); for (const q of [-1, 1]) O.rbox(.772 + OUT, Y + q * .106, z, .075, .028, .062, .010); }
      else { O.use(M.cast).at([.76 + OUT, Y, z], null, g => g.lathe([[.041, -.03], [.072, -.018], [.090, -.010], [.090, .012], [.060, .020], [.058, .080], [0, .085]], 20, { axis: 'x' })); caliper(O, .80 + OUT, Y, z, -1); }
    });
  });
  for (const s of [-1, 1]) O.rigid(s < 0 ? B.KNL : B.KNR, () => { O.push(new THREE.Matrix4().makeScale(s, 1, 1)); const o = OUT; O.use(M.cast);
    O.hexa(X8(.772 + o, .812 + o, Y - .092, Y + .092, ZF - .052, ZF + .052), .015); O.at([.82 + o, Y, ZF], null, g => g.lathe([[.082, -.02], [.088, -.008], [.088, .010], [.058, .018], [.056, .070], [0, .074]], 20, { axis: 'x' })); for (const q of [-1, 1]) O.use(M.zinc).at([KINGPIN, Y + q * .127, ZF], null, g => g.cyl(.021, .02, 10));
    O.use(M.cast).hexa([[.770 + o, Y - .060, ZF - .05], [.800 + o, Y - .060, ZF - .05], [.770 + o, Y - .025, ZF - .05], [.800 + o, Y - .025, ZF - .05], [.690 + o, Y - .055, ZF - .205], [.728 + o, Y - .055, ZF - .205], [.690 + o, Y - .028, ZF - .205], [.728 + o, Y - .028, ZF - .205]], .006);
    if (s > 0) O.hexa([[.770 + o, Y + .060, ZF - .05], [.800 + o, Y + .060, ZF - .05], [.770 + o, Y + .095, ZF - .05], [.800 + o, Y + .095, ZF - .05], [.660 + o, Y + .075, ZF - .195], [.700 + o, Y + .075, ZF - .195], [.660 + o, Y + .100, ZF - .195], [.700 + o, Y + .100, ZF - .195]], .006);
    caliper(O, .80 + o, Y, ZF, 1); O.pop(); });
}
export function caliper(O, x, y, z, d) { O.use(M.caliper).at([x + .012, y + .050, z + d * .136], [-d * .35, 0, 0], g => { g.rbox(-.028, 0, 0, .046, .120, .064, .010); g.rbox(.022, 0, 0, .018, .115, .056, .007); g.rbox(0, .012, d * .030, .066, .072, .018, .006); for (const q of [-.03, .03]) g.use(M.zinc).at([-.052, q, 0], null, k => k.cyl(.017, .008, 12, { axis: 'x' })); }); }

function suspension(O, sym, lo) {
  // coilovers: smooth body and remote can on the frame bone, rod and lower perch on the axle bone, one spring stretched between the two
  coilovers(O, HARD, lo);
  // links with rebuildable joints
  const link = (b, a, e, r) => linkBar(O, b, a, e, r);
  for (const s of [-1, 1]) { link(B.AXF, [s * .300, -.140, -.090], [s * .375, Y - .052, ZF + .01], .0245); link(B.AXR, [s * .325, -.140, .165], [s * .430, Y - .052, ZR - .01], .0255); link(B.AXR, [s * .310, -.030, .330], [s * .085, Y + .152, ZR - .005], .019); }
  link(B.AXF, [-.255, -.050, -.330], [-.185, Y + .120, ZF + .01], .019);                                        // single upper link, driver's side
  O.use(M.frame).hexa(X8(-.290, -.220, -.090, -.010, -.370, -.290), .004); O.rigid(B.AXF, () => O.use(M.axle).hexa(X8(-.222, -.148, Y + .03, Y + .145, ZF - .02, ZF + .02), .004));
  link(B.AXF, [-.345, -.120, ZF - .115], [.430, Y + .060, ZF - .090], .0175);                                    // track bar
  O.use(M.frame).hexa(X8(-.380, -.312, -.155, .010, ZF - .150, ZF - .080), .004); O.rigid(B.AXF, () => { O.use(M.axle).hexa(X8(.395, .462, Y - .01, Y + .09, ZF - .120, ZF - .035), .004); });
  // anti-roll bars with quick-disconnect drop links, brake hoses
  for (const [z, b, dz, y, dy] of [[ZF, B.AXF, -.290, -.020, 0], [ZR, B.AXR, .300, -.030, 0]]) { O.use(K.alloy).tube([[-.43, y, z + dz * .35], [-.43, y, z + dz * .92], [-.36, y, z + dz], [.36, y, z + dz], [.43, y, z + dz * .92], [.43, y, z + dz * .35]], .0125, { seg: 8, f: .04 }); O.use(M.bush); for (const s of [-1, 1]) O.at([s * .33, y, z + dz], null, g => g.cyl(.024, .036, 10, { axis: 'x' }));
    for (const s of [-1, 1]) { O.blend(0, b, null, .0075, () => O.use(M.zinc).tube([[s * .450, y, z + dz * .37], [s * .490, Y + .030, z + dz * .28]], .0075, { seg: 6, w: t => t })); O.use(M.cast).at([s * .447, y, z + dz * .37], null, g => g.cyl(.016, .030, 10, { axis: 'x' })); O.rigid(b, () => O.use(M.cast).at([s * .490, Y + .030, z + dz * .28], null, g => { g.cyl(.016, .030, 10, { axis: 'x' }); })); O.blend(0, b, null, .0062, () => O.use(M.hose).tube([[s * .400, .03, z - .16], [s * .455, -.05, z - .20], [s * .570, -.21, z - .17], [s * .680, Y + .03, z - .06]], .0062, { seg: 6, f: .12, w: t => t * t * (3 - 2 * t) })); } }
}

function steering(O) {
  O.use(M.cast).rbox(-.405, -.035, -1.600, .095, .120, .14, .018); O.at([-.392, .040, -1.600], null, g => g.cyl(.042, .05, 14)); O.use(M.link).tube([[-.392, .055, -1.600], [-.385, .14, -1.30], [-.36, .42, -.66]], .010, { seg: 6, f: .05 });
  O.rigid(B.PIT, () => O.use(M.cast).hexa([[-.410, -.105, -1.620], [-.374, -.105, -1.620], [-.420, -.066, -1.630], [-.364, -.066, -1.630], [-.406, -.215, -1.574], [-.378, -.215, -1.574], [-.414, -.186, -1.542], [-.370, -.186, -1.542]], .006));
  const rod = (...a) => tieRod(O, ...a);
  rod(B.KNL, B.KNR, [-.738, Y - .066, ZF - .196], [.738, Y - .066, ZF - .196], .0205); rod(B.PIT, B.KNR, HARD.pitArm, [.712, Y + .100, ZF - .186], .0185);
  O.blend(B.KNL, B.KNR, null, .023, () => O.use(M.shockRes).tube([v3(-.14, Y - .066, ZF - .250), v3(.18, Y - .066, ZF - .250)], .023, { seg: 12, w: () => .5 })); O.blend(B.KNL, B.KNR, null, .009, () => O.use(M.shockRod).tube([v3(.18, Y - .066, ZF - .250), v3(.42, Y - .066, ZF - .250)], .009, { seg: 8, w: () => .5 }));
}

function driveline(O, sym, lo) {
  v8(O, lo);
  // radiator, shroud and fan behind the open nose
  O.use(M.alu).rbox(0, .235, -1.645, .74, .36, .050, .004); O.use(M.voidBlack).rbox(0, .235, -1.671, .68, .30, .002, 0); O.use(M.blackPoly).at([0, .24, -1.590], null, g => g.lathe([[.19, -.03], [.21, -.03], [.21, .03], [.19, .03]], 22, { axis: 'z' })); O.at([0, .24, -1.560], null, g => { g.use(M.blackPoly).cyl(.05, .04, 14, { axis: 'z' }); for (let i = 0; i < 6; i++) g.at([0, 0, 0], [0, 0, i * 1.047], q => q.hexa([[-.03, .05, -.012], [.03, .05, .008], [-.035, .18, -.016], [.035, .18, .010], [-.03, .05, -.008], [.03, .05, .012], [-.035, .18, -.012], [.035, .18, .014]], 0)); }); O.use(M.tank).rbox(-.30, .44, -.80, .20, .17, .16, .012);
  gearbox(O, lo);
  // propshafts
  shafts(O, HARD);
  // exhaust: Y-pipe, oval silencer tucked beside the rail, high exit ahead of the rear wheel
  O.use(M.exhaust).tube([[-.270, -.01, -.93], [-.10, -.045, -.78], [.20, -.055, -.74], [.275, -.050, -.66]], .024, { seg: 8, f: .08 }); O.tube([[.270, -.01, -.93], [.280, -.050, -.70], [.40, -.060, -.52], [.560, -.055, -.36]], .027, { seg: 10, f: .08 }); O.at([.565, -.060, .06], null, g => g.lathe([[.028, -.36], [.078, -.33], [.085, -.31], [.085, .27], [.078, .29], [.028, .32]], 20, { axis: 'z', crease: 25, wear: .3 }), [1.12, .60, 1]); O.tube([[.565, -.060, .37], [.565, -.070, .50], [.650, -.085, .565], [.710, -.100, .575]], .026, { seg: 10, f: .06, caps: false }); O.at([.700, -.098, .575], [0, 1.45, 0], g => { g.lathe([[.026, -.01], [.030, 0], [.030, .045], [.027, .046], [.026, 0]], 14, { axis: 'z' }); g.use(M.voidBlack).lathe([[.026, .01], [0, .0101]], 12, { axis: 'z' }); });
  // fuel cell on the left with its skid, air compressor and receiver
  O.use(M.tank).rbox(-.565, -.045, .08, .28, .125, .78, .025); O.use(M.skid).at([-.565, -.112, -.30], [Math.PI / 2, 0, 0], g => g.prism([[-.13, 0], [.13, 0], [.13, .76], [-.13, .76]], .005, { r: .002, c: .02 })); for (const z of [-.18, .34]) O.use(M.strap).rbox(-.565, -.045, z, .286, .131, .028, .003);
  // floor from below, toe board, lines
  O.use(M.liner).rbox(0, .004, -.05, 1.44, .014, 1.20, .003); O.rbox(0, .06, -.14, .32, .13, 1.0, .03); O.rbox(0, .050, 1.12, 1.44, .012, 1.05, .002); for (let i = 0; i < 4; i++) O.rbox(.0, .040, .70 + i * .26, 1.20, .014, .05, .003);
  O.use(M.brass).tube([[-.332, .03, -1.55], [-.332, .03, -1.0], [-.340, -.06, -.70], [-.340, -.06, .68], [-.320, .02, .95], [-.320, .02, 1.40]], .004, { seg: 5, f: .04 });
}

export function coilovers(O, HARD, lo, coil = C.spring) {
  HARD.shock.forEach((h, i) => {
    const T = v3(...h.top), E = v3(...h.bot), L = T.distanceTo(E), mt = p => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), E.clone().sub(T).normalize()), v3(1, 1, 1)), s = i & 1 ? 1 : -1, bl = L * .57, rl = L * 1.47 - bl;
    const eye = () => { O.use(M.zinc).cyl(.019, .034, 12, { axis: 'x' }); O.use(M.bush).cyl(.012, .050, 8, { axis: 'x' }); };
    O.rigid(B.SHB + i, () => { O.push(mt(T)); eye(); O.use(M.shockBody).lathe([[0, -bl], [.022, -bl], [.034, -bl + .010], [.034, -bl + .026], [.0305, -bl + .030], [.0305, -.062], [.034, -.055], [.034, -.030], [.018, -.018], [.012, -.010]], 18, { crease: 40, wear: .3 });
      O.use(K.alloy).lathe([[.031, -.098], [.062, -.096], [.064, -.090], [.064, -.082], [.050, -.076], [.044, -.060], [.031, -.058]], 20, { crease: 30, wear: 1 }); if (!lo) for (let k = 0; k < 7; k++) O.use(K.alloy).lathe([[.0305, -.110 - k * .008], [.0325, -.108 - k * .008], [.0305, -.105 - k * .008]], 14); // threaded collar
      const rx = i < 2 ? s * .010 : -s * .020, rz = i < 2 ? .088 : .085; O.at([rx, -.14, rz], null, g => { g.use(M.shockRes).lathe([[0, -.105], [.020, -.105], [.025, -.098], [.025, .085], [.021, .095], [0, .095]], 14); g.use(M.zinc).lathe([[.026, -.05], [.027, -.048], [.027, -.036], [.026, -.034]], 12); }); O.use(M.hose).tube([[rx, -.045, rz], [rx * .6, -.018, rz * .7], [0, -.040, .030]], .0055, { seg: 6, f: .02 }); O.pop(); });
    O.rigid(B.SHR + i, () => { O.push(mt(E)); eye(); O.use(K.alloy).lathe([[.012, .014], [.030, .022], [.056, .040], [.064, .046], [.064, .054], [.040, .058], [0, .060]], 20, { crease: 30, wear: 1 }); O.use(M.shockRod).lathe([[.0105, .03], [.0105, rl]], 12); O.pop(); });
    O.blend(B.SHB + i, B.SHR + i, null, .0075, () => { O.push(mt(T)); O.use(coil); const n = lo ? 54 : 110, turns = 10.5, y0 = -.100, y1 = -(L - .058), p = [], tw = []; for (let k = 0; k <= n; k++) { const t = k / n, a = t * turns * Math.PI * 2 * s, e = Math.min(t, 1 - t) * turns, hh = e < .8 ? (t < .5 ? e * .010 : 1 - e * .010) : .008 + (t - .8 / turns) / (1 - 1.6 / turns) * .984, r = .050 + .004 * Math.min(1, e); p.push(v3(r * Math.cos(a), y0 + (y1 - y0) * hh, r * Math.sin(a))); tw.push(hh); }
      O.tube(p, .0075, { seg: lo ? 4 : 6, f: 0, w: u => { const q = Math.min(n, Math.max(0, u * n)), k = Math.floor(q); return tw[k] + (tw[Math.min(n, k + 1)] - tw[k]) * (q - k); } }); O.pop(); });
  });
}
export function linkBar(O, b, a, e, r, m = C.link) {
 const P = v3(...a), Q = v3(...e); O.blend(0, b, null, r, () => O.use(m).tube([0, .02, .25, .5, .75, .98, 1].map(t => P.clone().lerp(Q, t)), r, { seg: 8, f: 0, w: t => t })); O.blend(0, b, null, r + .004, () => { const c = [.05, .10].map(t => P.clone().lerp(Q, t)), g = [.90, .95].map(t => P.clone().lerp(Q, t)); O.use(M.zinc).tube(c, r + .004, { seg: 6, f: 0, w: t => .05 + .05 * t }); O.tube(g, r + .004, { seg: 6, f: 0, w: t => .90 + .05 * t }); });
    for (const [bn, p] of [[0, P], [b, Q]]) O.rigid(bn, () => O.at([p.x, p.y, p.z], null, g => { g.use(M.cast).cyl(r + .012, .046, 14, { axis: 'x', wear: 1 }); g.use(M.bush).cyl(r + .003, .062, 10, { axis: 'x' }); g.use(M.zinc).cyl(.009, .092, 8, { axis: 'x' }); })); 
}
export function tieRod(O, b0_, b1_, a_, e_, r_) {
  const joint = (b, p) => O.rigid(b, () => O.at(p, null, g => g.use(M.cast).lathe([[0, -.022], [.019, -.020], [.023, -.006], [.019, .010], [.012, .018], [.010, .032], [0, .034]], 12)));
  const rod = (b0, b1, a, e, r) => { const A = v3(...a), E = v3(...e), P = t => A.clone().lerp(E, t); O.blend(b0, b1, null, r, () => O.use(K.alloy).tube([0, .25, .5, .75, 1].map(P), r, { seg: 10, f: 0, w: t => t })); joint(b0, a); joint(b1, e); O.blend(b0, b1, null, r + .005, () => { O.use(M.zinc).tube([P(.08), P(.16)], r + .005, { seg: 8, f: 0, w: t => .08 + .08 * t }); O.tube([P(.84), P(.92)], r + .005, { seg: 8, f: 0, w: t => .84 + .08 * t }); }); };
  rod(b0_, b1_, a_, e_, r_);
}
export function shafts(O, HARD) {
  const yoke = (z, d, turn) => O.at([0, 0, z], [0, 0, turn], g => { g.use(M.cast).lathe([[0, -.012], [.029, -.012], [.029, .012], [0, .012]], 12, { axis: 'z' }); for (const q of [-1, 1]) g.hexa([[q * .032 - .007, -.019, 0], [q * .032 + .007, -.019, 0], [q * .032 - .007, .019, 0], [q * .032 + .007, .019, 0], [q * .032 - .007, -.015, d * .05], [q * .032 + .007, -.015, d * .05], [q * .032 - .007, .015, d * .05], [q * .032 + .007, .015, d * .05]], .004); }), spider = () => O.use(M.zinc).at([0, 0, 0], null, g => { g.cyl(.011, .080, 8, { axis: 'x' }); g.cyl(.011, .080, 8, { axis: 'y' }); });
  for (const [b, bp, bt, a, e] of [[B.DSF, B.PNF, B.TCF, HARD.tcF, HARD.pinF], [B.DSR, B.PNR, B.TCR, HARD.tcR, HARD.pinR]]) {
    const A = v3(...a), E = v3(...e), L = A.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), E.clone().sub(A).normalize()), d = Math.sign(e[2] - a[2]);
    O.rigid(b, () => { O.push(new THREE.Matrix4().compose(A, q, v3(1, 1, 1))); O.use(M.link).lathe([[0, .05], [.025, .05], [.036, .072], [.036, L * .58], [.029, L * .60], [.025, L * .62], [.025, L - .09], [.031, L - .078], [.031, L - .05], [0, L - .05]], 16, { axis: 'z', wear: .4 }); O.use(M.bush).lathe([[.027, L * .62], [.033, L * .627], [.028, L * .640], [.033, L * .652], [.028, L * .664], [.033, L * .676], [.027, L * .69]], 12, { axis: 'z' }); yoke(.052, -1, 0); yoke(L - .052, 1, 0); spider(); O.at([0, 0, L], null, spider); O.use(M.zinc).rbox(.034, 0, L * .3, .012, .03, .04, .002); O.pop(); });
    O.rigid(bp, () => O.at(e, null, () => { yoke(d * .052, -d, Math.PI / 2); O.use(M.cast).cyl(.045, .014, 14, { axis: 'z' }); })); O.rigid(bt, () => O.at(a, null, () => yoke(-d * .052, d, Math.PI / 2)));
  }
}
export function v8(O, lo) {
  // 90-degree pushrod V8: iron block, finned alloy covers, four headers a side through the open arch, big round air cleaner under the scoop
  O.use(M.engine).rbox(0, .15, -1.190, .32, .24, .58, .02); O.hexa([[-.12, .010, -1.50], [.12, .010, -1.50], [-.17, .05, -1.50], [.17, .05, -1.50], [-.12, .010, -.92], [.12, .010, -.92], [-.17, .05, -.92], [.17, .05, -.92]], .010);
  for (const s of [-1, 1]) { O.at([s * .190, .300, -1.190], [0, 0, -s * .785], g => { g.use(M.engine).rbox(0, -.04, 0, .170, .16, .56, .012); g.use(M.castAlu).rbox(0, .058, 0, .150, .060, .56, .016); if (!lo) for (let i = 0; i < 5; i++) g.rbox(-.050 + i * .025, .092, 0, .008, .012, .50, .002); g.use(M.zinc); if (!lo) for (const z of [-.20, .20]) g.at([0, .098, z], null, q => q.cyl(.010, .018, 6)); });
    O.use(M.exhaust); for (let i = 0; i < 4; i++) { const z = -1.400 + i * .140; O.tube([[s * .285, .205, z], [s * .365, .170, z + .02], [s * .350, .04, -1.10 + i * .035], [s * .275, -.01, -.93]], .0205, { seg: lo ? 5 : 8, f: .07 }); } }
  O.use(M.castAlu).rbox(0, .365, -1.19, .20, .070, .44, .02); O.use(M.blackPoly).rbox(0, .425, -1.19, .13, .06, .13, .01); O.at([0, .475, -1.19], null, g => { g.use(M.alu).lathe([[0, -.030], [.165, -.030], [.172, -.022], [.172, -.016]], 26, { wear: .5 }); g.use(C.filter).lathe([[.160, -.018], [.160, .038]], 26); g.use(M.alu).lathe([[.172, .036], [.172, .044], [.160, .052], [.03, .056], [0, .056]], 26, { wear: .5 }); g.use(M.zinc).at([0, .064, 0], null, q => q.cyl(.012, .016, 8)); });
  O.at([.03, .20, -1.505], null, g => { g.use(M.zinc).lathe([[.078, -.012], [.082, -.010], [.082, .010], [.078, .012]], 18, { axis: 'z' }); g.use(M.hose).at([0, .12, 0], null, q => q.cyl(.050, .022, 16, { axis: 'z' })); g.use(M.castAlu).at([.15, .10, .05], null, q => q.cyl(.055, .12, 14, { axis: 'z' })); });
}
export function gearbox(O, lo) {
  O.at([0, .10, -.93], null, g => { g.use(M.castAlu).lathe([[0, 0], [.190, 0], [.198, .02], [.190, .045], [.150, .16], [.125, .20], [.112, .46], [.100, .62], [0, .62]], 20, { axis: 'z', crease: 45 }); if (!lo) for (let i = 0; i < 8; i++) g.at([0, 0, 0], [0, 0, i * .785], q => q.rbox(.142, 0, .24, .045, .007, .34, .002)); });
  O.use(M.cast).rbox(.05, -.045, -.030, .34, .165, .20, .028); O.at([0, -.02, .09], null, g => g.lathe([[0, -.05], [.095, -.05], [.090, .0], [.052, .035], [.046, .062], [0, .066]], 16, { axis: 'z' })); O.at([.14, -.092, -.115], null, g => g.lathe([[.044, -.045], [.050, 0], [.082, .035], [.082, .05]], 14, { axis: 'z' })); if (!lo) for (let i = 0; i < 7; i++) O.bolt([-.09 + i * .045, .022, .072], [0, 0, 1], .0055);
}
