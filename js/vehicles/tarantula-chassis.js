// Tarantula running gear: one-ton axles spread a metre each side on double-triangulated links, coilovers standing clear of the frame,
// a hydraulic ram on each axle (it steers at both ends), alloy V8, flat belly. Authored in the static rest pose.
import * as THREE from 'three';
import { v3 } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { C } from './tarantula-parts.js';
import { ZF, ZR, Y } from './tarantula-dims.js';
import { coilovers, linkBar, tieRod, shafts, caliper, v8, gearbox } from './gila-chassis.js';

const OUT = .150; export const KINGPIN = .792 + OUT;
export const HARD = {
  shock: [-1, 1].map(s => ({ top: [s * .470, .600, ZF + .105], bot: [s * .640, Y + .020, ZF + .115] })).concat([-1, 1].map(s => ({ top: [s * .480, .600, ZR - .125], bot: [s * .640, Y + .020, ZR - .135] }))),
  pinF: [.14, Y + .015, ZF + .265], pinR: [0, Y + .015, ZR - .265], tcF: [.14, -.062, .010], tcR: [0, -.052, .385],
  pitman: [0, .05, -1.2], pitArm: [0, 0, -1.2],
};
const X8 = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];

export function buildChassis(O) {
  const lo = O.detail < .7, sym = fn => O.both(fn);
  belly(O, sym, lo); for (const e of [0, 1]) axle(O, e, lo); suspension(O, sym, lo); driveline(O, sym, lo);
}

function belly(O, sym, lo) {
  const slot = y => [[-.10, y - .022], [.10, y - .022], [.10, y + .022], [-.10, y + .022]].map(p => [...p, { c: .020, r: .003, d: .006 }]);
  O.use(M.skid).at([0, -.146, -.62], [Math.PI / 2, 0, 0], g => g.prism([[-.335, 0], [.335, 0], [.350, .08], [.350, 1.12], [.335, 1.20], [-.335, 1.20], [-.350, 1.12], [-.350, .08]], .007, { r: .002, c: .02, step: .5, holes: lo ? [] : [slot(.20), slot(.42), slot(.80), slot(1.00)] }));
  for (const [z0, z1, y1] of [[-.62, -.80, -.070], [.58, .76, -.070]]) O.hexa([[-.335, -.150, Math.min(z0, z1)], [.335, -.150, Math.min(z0, z1)], [-.335, -.143, Math.min(z0, z1)], [.335, -.143, Math.min(z0, z1)], [-.335, -.150, Math.max(z0, z1)], [.335, -.150, Math.max(z0, z1)], [-.335, -.143, Math.max(z0, z1)], [.335, -.143, Math.max(z0, z1)]].map(p => p[2] === z1 ? [p[0] * .96, p[1] + .078, p[2]] : p), 0);
  if (!lo) sym(() => { for (const z of [-.50, -.15, .20, .50]) O.use(M.zinc).at([.31, -.1535, z], [Math.PI, 0, 0], g => g.lathe([[.012, 0], [.011, .003], [0, .004]], 10)); });
  sym(() => { // shock tower clevises, limit straps, bump stops, link mounts
    for (const h of [HARD.shock[1], HARD.shock[3]]) { const [x, y, z] = h.top; O.use(C.rawDk); for (const d of [-.034, .034]) O.hexa(X8(x + d - .003, x + d + .003, y - .026, y + .066, z - .030, z + .030), .002); }
    for (const [z, d] of [[ZF, 1], [ZR, -1]]) { O.use(C.satin).at([.392, .060, z + d * .150], null, g => g.cyl(.030, .19, 12)); O.use(M.shockRod).at([.392, -.052, z + d * .150], null, g => g.cyl(.013, .05, 10)); O.use(M.bush).at([.392, -.084, z + d * .150], null, g => g.cyl(.026, .020, 12)); O.use(C.satin).bar([.330, .02, z + d * .30], [.392, .10, z + d * .15], .05, .012, .002); O.tube([[.392, .145, z + d * .150], [.402, .200, z + d * .165], [.418, .290, z + d * .225]], .015, { seg: 8, f: .04 }); }
    O.use(M.frame); for (const [x, y, z] of [[.340, -.128, -.300], [.350, -.128, .300], [.335, -.030, -.640], [.330, -.020, .500]]) for (const d of [-.036, .036]) O.hexa(X8(x + d - .004, x + d + .004, y - .030, y + .055, z - .045, z + .045), .002);
  });
}

function axle(O, e, lo) {
  const E = .745 + OUT, f = e === 0, z = f ? ZF : ZR, b = f ? B.AXF : B.AXR, px = f ? .14 : 0, d = f ? 1 : -1, KN = f ? [B.KNL, B.KNR] : [B.KNL3, B.KNR3];
  O.rigid(b, () => {
    O.use(M.axle); O.at([0, Y, z], null, g => {
      g.lathe([[.045, -E], [.045, px - .18], [.052, px - .165], [.074, px - .115]], 16, { axis: 'x' }); g.lathe([[.074, px + .115], [.052, px + .165], [.045, px + .18], [.045, E]], 16, { axis: 'x' });
      g.use(M.cast).at([px, 0, 0], [Math.PI / 2 * d, 0, 0], q => { q.lathe([[0, -.112], [.050, -.110], [.098, -.094], [.122, -.076], [.133, -.060], [.137, -.045], [.134, -.02], [.126, .02], [.106, .062], [.076, .105], [.058, .140], [.053, .185], [.057, .198], [.057, .216], [.038, .222]], 22, { crease: 42 }); if (!lo) for (let i = 0; i < 10; i++) { const a = i * .6283; q.bolt([.114 * Math.cos(a), -.081, .114 * Math.sin(a)], [Math.cos(a) * .4, -1, Math.sin(a) * .4], .006); } });
      g.use(C.raw).at([px, 0, -d * .108], null, q => q.lathe(d > 0 ? [[.040, -.012], [.085, -.006], [.094, .010]] : [[.094, -.010], [.085, .006], [.040, .012]], 18, { axis: 'z' }));
      // boxed truss over the tubes with lightening holes, skid under the diff
      g.use(C.rawDk); const L0 = -.76, L1 = px - .13, R0 = px + .13, R1_ = .76; g.hexa([[L0, .036, -.018], [L1, .036, -.022], [L0 + .10, .078, -.012], [L1, .138, -.014], [L0, .036, .018], [L1, .036, .022], [L0 + .10, .078, .012], [L1, .138, .014]], .004); g.hexa([[R0, .036, -.022], [R1_, .036, -.018], [R0, .138, -.014], [R1_ - .10, .078, -.012], [R0, .036, .022], [R1_, .036, .018], [R0, .138, .014], [R1_ - .10, .078, .012]], .004); g.rbox(px, .150, 0, .30, .010, .070, .003);
      if (!lo) for (const [a, c, n] of [[L0 + .22, L1 - .05, 3], [R0 + .05, R1_ - .22, 3]]) for (let i = 0; i < n; i++) { const x = a + (c - a) * i / (n - 1), h = .052 + .030 * (1 - Math.min(1, Math.abs(x - px) / .8)); for (const s of [-1, 1]) g.use(M.voidBlack).at([x, h + .010, s * .0205], s < 0 ? [0, Math.PI, 0] : null, q => q.lathe([[.018, 0], [0, .0002]], 12, { axis: 'z' })); }
      g.use(M.skid).hexa([[px - .10, -.142, -.10], [px + .10, -.142, -.10], [px - .10, -.134, -.10], [px + .10, -.134, -.10], [px - .10, -.142, .10], [px + .10, -.142, .10], [px - .10, -.134, .10], [px + .10, -.134, .10]], .002);
      g.use(M.brass).tube([[px - .10, .160, .028], [px - .27, .120, .030], [-.80, .054, .022]], .0035, { seg: 5 }); g.tube([[px + .10, .160, .028], [px + .27, .110, .030], [.80, .054, .022]], .0035, { seg: 5 });
      // double-ended steering ram on the outside of the axle, guard tube round it
      const zr = -d * .200; g.use(C.raw).at([0, .020, zr], null, q => { q.lathe([[.018, -.235], [.034, -.233], [.034, -.200], [.030, -.196], [.030, .196], [.034, .200], [.034, .233], [.018, .235]], 18, { axis: 'x', crease: 40, wear: .3 }); }); g.use(C.satin); for (const x of [-.215, .215]) g.bar([x, .020, zr], [x, .020, 0], .050, .012, .002); g.use(M.hose).tube([[-.17, .05, zr], [-.16, .11, zr + d * .06], [-.05, .19, 0]], .008, { seg: 6, f: .04 }); g.tube([[.17, .05, zr], [.16, .12, zr + d * .06], [.05, .19, 0]], .008, { seg: 6, f: .04 });
      g.use(C.satin).tube([[-.50, -.010, -d * .035], [-.42, -.034, -d * .245], [.42, -.034, -d * .245], [.50, -.010, -d * .035]], .015, { seg: 8, f: .06 });
    });
    for (const s of [-1, 1]) { O.push(new THREE.Matrix4().makeScale(s, 1, 1)); const sb = HARD.shock[(f ? 0 : 2) + 1].bot, lx = f ? .455 : .485, o = OUT; O.use(C.rawDk); for (const dx of [-.030, .030]) O.hexa(X8(sb[0] + dx - .004, sb[0] + dx + .004, Y - .010, sb[1] + .030, sb[2] - .026, sb[2] + .026), .002); O.rbox(sb[0], Y - .005, (z + sb[2]) / 2, .070, .040, Math.abs(sb[2] - z) + .03, .004);
      for (const dx of [-.036, .036]) O.hexa(X8(lx + dx - .004, lx + dx + .004, Y - .092, Y + .02, z - .038, z + .038), .002);
      O.use(M.cast).hexa([[.700 + o, Y - .058, z - .052], [.745 + o, Y - .122, z - .038], [.700 + o, Y + .058, z - .052], [.745 + o, Y + .122, z - .038], [.700 + o, Y - .058, z + .052], [.745 + o, Y - .122, z + .038], [.700 + o, Y + .058, z + .052], [.745 + o, Y + .122, z + .038]], .010); for (const q of [-1, 1]) O.rbox(.772 + o, Y + q * .108, z, .075, .030, .064, .010); O.pop(); }
    for (const [x, dy] of f ? [[.215, .130], [-.215, .130]] : [[.110, .160], [-.110, .160]]) { O.use(C.rawDk); for (const dx of [-.032, .032]) O.hexa(X8(x + dx - .004, x + dx + .004, Y + .05, Y + dy + .030, z - .034, z + .034), .002); }
  });
  for (const s of [-1, 1]) O.rigid(KN[s < 0 ? 0 : 1], () => { O.push(new THREE.Matrix4().makeScale(s, 1, 1)); const o = OUT; O.use(M.cast);
    O.hexa(X8(.772 + o, .812 + o, Y - .094, Y + .094, z - .054, z + .054), .015); O.at([.82 + o, Y, z], null, g => g.lathe([[.082, -.02], [.088, -.008], [.088, .010], [.058, .018], [.056, .070], [0, .074]], 20, { axis: 'x' })); for (const q of [-1, 1]) O.use(M.zinc).at([KINGPIN, Y + q * .130, z], null, g => g.cyl(.021, .02, 10));
    const a = -d; O.use(M.cast).hexa([[.770 + o, Y + .004, z + a * .05], [.806 + o, Y + .004, z + a * .05], [.770 + o, Y + .040, z + a * .05], [.806 + o, Y + .040, z + a * .05], [.690 + o, Y + .006, z + a * .218], [.732 + o, Y + .006, z + a * .218], [.690 + o, Y + .034, z + a * .218], [.732 + o, Y + .034, z + a * .218]], .006); caliper(O, .80 + o, Y, z, d); O.pop(); });
  tieRod(O, KN[0], KN[1], [-(.712 + OUT), Y + .020, z - d * .200], [.712 + OUT, Y + .020, z - d * .200], .0155);
}

function suspension(O, sym, lo) {
  coilovers(O, HARD, lo, C.spring);
  for (const s of [-1, 1]) {
    linkBar(O, B.AXF, [s * .340, -.128, -.300], [s * .455, Y - .054, ZF + .01], .0290, C.link); linkBar(O, B.AXR, [s * .350, -.128, .300], [s * .485, Y - .054, ZR - .01], .0290, C.link);
    linkBar(O, B.AXF, [s * .335, -.030, -.640], [s * .215, Y + .130, ZF + .01], .0220, C.link); linkBar(O, B.AXR, [s * .330, -.020, .500], [s * .110, Y + .160, ZR - .005], .0220, C.link);
    for (const [z, b, d] of [[ZF, B.AXF, 1], [ZR, B.AXR, -1]]) { const kb = b === B.AXF ? (s < 0 ? B.KNL : B.KNR) : (s < 0 ? B.KNL3 : B.KNR3); O.blend(0, kb, null, .0062, () => O.use(M.hose).tube([[s * .34, .06, z + d * .34], [s * .46, .02, z + d * .36], [s * .66, -.10, z + d * .26], [s * .86, Y + .05, z + d * .12]], .0062, { seg: 6, f: .12, w: t => t * t * (3 - 2 * t) }));
      O.blend(0, b, null, .008, () => O.use(C.belt).tube([[s * .400, .115, z + d * .02], [s * .440, -.03, z - d * .06], [s * .560, Y + .055, z]], .008, { seg: 5, f: .08, w: t => t })); }
  }
  // splined anti-roll bar at the back with long billet arms
  O.use(C.raw).tube([[-.40, .005, ZR - .46], [.40, .005, ZR - .46]], .019, { seg: 10 }); for (const s of [-1, 1]) { O.bar([s * .415, .005, ZR - .47], [s * .430, -.030, ZR - .20], .030, .012, .003); O.blend(0, B.AXR, null, .008, () => O.use(M.zinc).tube([[s * .440, -.030, ZR - .205], [s * .560, Y + .030, ZR - .06]], .008, { seg: 6, w: t => t })); }
}

function driveline(O, sym, lo) {
  O.at([0, -.070, .180], null, () => v8(O, lo)); O.at([0, .030, .180], null, () => gearbox(O, lo));
  O.at([.03, .130, -1.325], null, g => { g.use(M.zinc).lathe([[.078, -.012], [.082, -.010], [.082, .010], [.078, .012]], 18, { axis: 'z' }); g.at([.16, .06, .01], null, q => q.lathe([[.036, -.010], [.040, -.008], [.040, .008], [.036, .010]], 14, { axis: 'z' })); g.use(M.castAlu).at([.16, .06, .08], null, q => q.cyl(.058, .12, 14, { axis: 'z' })); g.use(M.rubber).tube([[.082, 0, 0], [.200, .060, 0], [.160, .102, 0], [-.02, .080, 0], [-.082, 0, 0], [0, -.082, 0]], .0055, { seg: 5, f: .05, closed: true }); });
  shafts(O, HARD);
  // two pipes under the cab, one silencer across the tail, twin outlets
  sym(() => { O.use(M.exhaust).tube([[.272, -.080, -.750], [.292, -.030, -.560], [.292, -.060, -.20], [.292, -.060, .62], [.235, -.010, 1.000], [.200, .000, 1.260], [.150, .060, 1.330]], .0255, { seg: 9, f: .10 }); O.tube([[.120, .100, 1.390], [.120, .110, 1.560], [.150, .118, 1.605]], .024, { seg: 9, f: .05, caps: false }); O.at([.150, .118, 1.605], [0, .9, 0], g => { g.lathe([[.024, -.012], [.029, 0], [.029, .030], [.026, .031], [.024, 0]], 14, { axis: 'z' }); g.use(M.voidBlack).lathe([[.024, .006], [0, .0061]], 12, { axis: 'z' }); }); });
  O.use(M.exhaust).at([0, .090, 1.350], null, g => g.lathe([[.02, -.235], [.066, -.225], [.074, -.205], [.074, .205], [.066, .225], [.02, .235]], 18, { axis: 'x', crease: 25, wear: .3 }));
  // steering pump lines, dry-looking oil cooler beside the engine, battery
  O.use(M.hose).tube([[-.05, .19, -1.300], [-.25, .06, -1.30], [-.16, -.08, ZF + .06]], .009, { seg: 6, f: .08 }); O.use(M.tank).rbox(.225, .020, .420, .16, .16, .20, .010); O.use(C.belt).rbox(.225, .020, .420, .166, .166, .030, .002);
}
