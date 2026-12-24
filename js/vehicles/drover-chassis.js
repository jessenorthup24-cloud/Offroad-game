// Drover running gear: narrow ladder frame, solid axles with swivel balls, long soft coils, front radius arms, rear trailing arms with an
// A-frame over the differential. Same bone contract as js/truck-chassis.js: everything is authored at static ride height.
import * as THREE from 'three';
import { v3 } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { SPEC } from './drover-spec.js';

const Y = SPEC.restHubY, ZF = SPEC.frontZ, ZR = SPEC.rearZ, HT = SPEC.track / 2, FX = .36, PXF = .14; // FX = frame rail, PXF = front differential offset (driver sits left, propshafts run right)
export const KINGPIN = .655;
export const HARD = { // shock eyes FL FR RL RR
  shock: [-1, 1].map(s => ({ top: [s * .452, .232, ZF + .175], bot: [s * .478, Y - .035, ZF + .115] })).concat([-1, 1].map(s => ({ top: [s * .432, .205, ZR + .225], bot: [s * .500, Y - .040, ZR + .110] }))),
  pinF: [PXF, Y + .01, ZF + .255], pinR: [0, Y + .01, ZR - .255], tcF: [PXF, -.130, .04], tcR: [0, -.105, .40],
  pitman: [-.395, -.075, -1.800], pitArm: [-.395, -.222, -1.745],
};
export function buildChassis(O) { const lo = O.detail < .7, sym = fn => O.both(fn); frame(O, sym, lo); axles(O, sym, lo); suspension(O, sym, lo); steering(O, sym, lo); driveline(O, sym, lo); }

function frame(O, sym, lo) {
  sym(s => {
    O.use(M.frame); O.rbox(FX, -.066, -1.52, .064, .118, 1.10, .006); O.rbox(FX, -.070, -.02, .068, .134, 1.92, .006); O.hexa([[FX - .032, -.137, .93], [FX + .032, -.137, .93], [FX - .032, -.004, .93], [FX + .032, -.004, .93], [FX - .032, -.075, 1.17], [FX + .032, -.075, 1.17], [FX - .032, .040, 1.17], [FX + .032, .040, 1.17]], .006); O.rbox(FX, -.017, 1.625, .062, .112, .93, .006);
    // front spring turret: welded can on the rail with the shock pin through its top
    O.hexa([[.385, -.03, ZF - .085], [.535, .068, ZF - .070], [.385, .13, ZF - .085], [.535, .112, ZF - .070], [.385, -.03, ZF + .085], [.535, .068, ZF + .070], [.385, .13, ZF + .085], [.535, .112, ZF + .070]], .006);
    O.tube([[.375, -.01, ZF + .27], [.425, .200, ZF + .235], [.445, .245, ZF + .175], [.425, .200, ZF + .105], [.385, .11, ZF + .070]], .016, { seg: 8, f: .05 });
    O.hexa([[.385, -.005, ZR - .085], [.520, .070, ZR - .070], [.385, .125, ZR - .085], [.520, .110, ZR - .070], [.385, -.005, ZR + .085], [.520, .070, ZR + .070], [.385, .125, ZR + .085], [.520, .110, ZR + .070]], .006); O.hexa([[.385, .03, ZR + .165], [.440, .175, ZR + .195], [.385, .10, ZR + .165], [.440, .235, ZR + .195], [.385, .03, ZR + .285], [.440, .175, ZR + .255], [.385, .10, ZR + .285], [.440, .235, ZR + .255]], .004);
    for (const z of [ZF, ZR]) { O.at([.470, .060, z], null, g => g.lathe([[.026, -.03], [.030, -.006], [.078, .0], [.078, .010]], 18)); O.at([.362, -.145, z], null, g => { g.use(M.frame).cyl(.026, .02, 12); g.use(M.bush).lathe([[0, -.060], [.013, -.055], [.020, -.034], [.016, -.026], [.025, -.010], [.025, .004]], 12); }); }
    for (const z of [-.95, -.30, .42, .98, 1.98]) { const y = z > 1.1 ? .055 : -.010; O.use(M.frame).hexa([[.388, y - .070, z - .045], [.660, y - .055, z - .035], [.388, y - .010, z - .045], [.660, y - .030, z - .035], [.388, y - .070, z + .045], [.660, y - .055, z + .035], [.388, y - .010, z + .045], [.660, y - .030, z + .035]], .004); O.use(M.bush).at([.620, y - .012, z], null, g => g.cyl(.028, .036, 12)); }
    O.use(M.frame); for (const [x, y, z] of [[.385, -.175, -.560], [.40, -.165, .560]]) for (const d of [-.034, .034]) O.hexa([[x + d - .004, y - .040, z - .032], [x + d + .004, y - .040, z - .032], [x + d - .004, y + .09, z - .065], [x + d + .004, y + .09, z - .065], [x + d - .004, y - .040, z + .032], [x + d + .004, y - .040, z + .032], [x + d - .004, y + .09, z + .065], [x + d + .004, y + .09, z + .065]], .002);
  });
  O.use(M.frame); for (const [z, y, r] of [[-1.98, -.060, .032], [-.93, -.115, .030], [2.02, -.020, .034]]) O.tube([[-FX, y, z], [FX, y, z]], r, { seg: 10 }); O.rbox(0, .010, .930, .66, .070, .080, .006); O.hexa([[-.34, -.172, -.08], [.34, -.172, -.08], [-.34, -.138, -.11], [.34, -.138, -.11], [-.34, -.172, .50], [.34, -.172, .50], [-.34, -.138, .53], [.34, -.138, .53]], .004);
  // steering guard and tank guard in plain alloy
  O.use(M.skid); O.at([0, -.150, -2.075], [Math.PI / 2 + .16, 0, 0], g => g.prism([[-.36, 0], [.36, 0], [.33, .34], [-.33, .34]], .006, { r: .002, c: .03, step: .5, holes: lo ? [] : [-.18, 0, .18].map(x => [[x - .055, .13], [x + .055, .13], [x + .045, .21], [x - .045, .21]].map(p => [...p, { c: .03, r: .003, d: .006 }])) }));
  O.at([0, -.176, -.06], [Math.PI / 2, 0, 0], g => g.prism([[-.31, 0], [.31, 0], [.31, .54], [-.31, .54]], .006, { r: .002, c: .03, step: .5 }));
}

function axles(O, sym, lo) {
  for (const [z, b, px] of [[ZF, B.AXF, PXF], [ZR, B.AXR, 0]]) O.rigid(b, () => {
    const f = z < 0, d = f ? 1 : -1;
    O.at([0, Y, z], null, g => {
      g.use(M.axle); g.lathe([[.038, -.60], [.038, px - .17], [.048, px - .155], [.068, px - .11]], 16, { axis: 'x' }); g.lathe([[.068, px + .11], [.048, px + .155], [.038, px + .17], [.038, .60]], 16, { axis: 'x' });
      g.use(M.cast).at([px, 0, 0], [Math.PI / 2 * d, 0, 0], q => { q.lathe([[0, -.108], [.040, -.106], [.086, -.092], [.112, -.074], [.124, -.052], [.126, -.030], [.120, .010], [.104, .050], [.074, .095], [.056, .135], [.050, .180], [.054, .192], [.054, .210], [.036, .214]], 22, { crease: 42 }); for (let i = 0; i < 10; i++) { const a = i * .6283; q.bolt([.106 * Math.cos(a), -.078, .106 * Math.sin(a)], [Math.cos(a) * .4, -1, Math.sin(a) * .4], .0055); } });
      g.use(M.skid).at([px, -.012, -d * .100], null, q => q.lathe([[.070, -.010], [.080, -.003], [.080, .003], [.070, .010]], 20, { axis: 'z' }));
      g.use(M.brass).tube([[px - .10, .085, .03], [px - .24, .050, .03], [-.55, .044, .02]], .0032, { seg: 5 }); g.tube([[px + .10, .085, .03], [px + .24, .050, .03], [.55, .044, .02]], .0032, { seg: 5 });
      if (!f) { g.use(M.cast).hexa([[-.040, .085, -.045], [.040, .085, -.045], [-.030, .165, -.030], [.030, .165, -.030], [-.040, .085, .045], [.040, .085, .045], [-.030, .165, .030], [.030, .165, .030]], .006); g.at([0, .185, 0], null, q => { q.use(M.cast).lathe([[0, -.030], [.030, -.026], [.034, -.008], [.028, .012], [.015, .022], [0, .024]], 14); }); } // A-frame ball joint on the diff
    });
    sym(s => {
      O.use(M.axle).at([.470, Y + .052, z], null, g => { g.lathe([[0, -.02], [.044, -.02], [.076, 0], [.080, .010], [.070, .008], [.038, .012], [.034, .040], [0, .045]], 18); g.rbox(0, -.026, 0, .070, .045, .070, .005); });
      const sb = HARD.shock[(f ? 0 : 2) + 1].bot; for (const dx of [-.025, .025]) O.hexa([[sb[0] + dx - .004, sb[1] - .024, sb[2] - .02], [sb[0] + dx + .004, sb[1] - .024, sb[2] - .02], [sb[0] + dx - .004, sb[1] + .040, sb[2] - .06], [sb[0] + dx + .004, sb[1] + .040, sb[2] - .06], [sb[0] + dx - .004, sb[1] - .024, sb[2] + .022], [sb[0] + dx + .004, sb[1] - .024, sb[2] + .022], [sb[0] + dx - .004, sb[1] + .022, sb[2] + .022], [sb[0] + dx + .004, sb[1] + .022, sb[2] + .022]], .002); O.rbox(sb[0], sb[1] + .030, z + .055, .058, .030, .060, .004);
      if (f) for (const dz of [-.085, .085]) for (const dx of [-.034, .034]) O.hexa([[.385 + dx - .004, Y - .045, z + dz - .030], [.385 + dx + .004, Y - .045, z + dz - .030], [.385 + dx - .004, Y + .030, z + dz * .4 - .025], [.385 + dx + .004, Y + .030, z + dz * .4 - .025], [.385 + dx - .004, Y - .045, z + dz + .030], [.385 + dx + .004, Y - .045, z + dz + .030], [.385 + dx - .004, Y + .030, z + dz * .4 + .025], [.385 + dx + .004, Y + .030, z + dz * .4 + .025]], .002);
      else for (const dx of [-.034, .034]) O.hexa([[.42 + dx - .004, Y - .070, z - .045], [.42 + dx + .004, Y - .070, z - .045], [.42 + dx - .004, Y + .02, z - .035], [.42 + dx + .004, Y + .02, z - .035], [.42 + dx - .004, Y - .070, z + .025], [.42 + dx + .004, Y - .070, z + .025], [.42 + dx - .004, Y + .02, z + .035], [.42 + dx + .004, Y + .02, z + .035]], .002);
      if (f) { O.use(M.cast).at([.592, Y, z], null, g => g.lathe([[.038, -.030], [.082, -.018], [.086, -.006], [.086, .006], [.080, .008]], 20, { axis: 'x' })); O.use(M.chrome).at([KINGPIN, Y, z], null, g => { const p = []; for (let i = 0; i <= 9; i++) { const a = -2.35 + i / 9 * 2.0; p.push([.079 * Math.abs(Math.sin(a)) , .079 * Math.cos(a)]); } g.lathe(p.sort((a, b) => a[1] - b[1]), lo ? 14 : 18, { axis: 'x', crease: 80 }); }); }
      else { O.use(M.cast).at([.655, Y, z], null, g => g.lathe([[.038, -.060], [.060, -.048], [.080, -.040], [.080, -.018], [.054, -.010], [.052, .055], [0, .058]], 20, { axis: 'x' })); caliper(O, HT - .068, Y, z, -1); }
    });
  });
  for (const s of [-1, 1]) O.rigid(s < 0 ? B.KNL : B.KNR, () => { O.push(new THREE.Matrix4().makeScale(s, 1, 1)); O.use(M.cast);
    // swivel housing wrapped round the ball, wiper seal ring, top and bottom pins, stub axle
    O.at([KINGPIN, Y, ZF], null, g => { g.lathe([[.084, -.026], [.098, -.022], [.100, -.010], [.098, .020], [.088, .040], [.066, .050], [.050, .054], [.048, .092], [0, .094]], lo ? 16 : 20, { axis: 'x', crease: 40 }); if (!lo) for (let i = 0; i < 10; i++) { const a = i * .628 + .3; g.bolt([-.026, .091 * Math.cos(a), .091 * Math.sin(a)], [-1, 0, 0], .0042); } for (const q of [-1, 1]) { g.use(M.cast).rbox(0, q * .100, 0, .070, .022, .062, .007); g.use(M.zinc); for (const a of [-1, 1]) g.bolt([a * .020, q * .111, a * .016], [0, q, 0], .006); } });
    O.use(M.cast).hexa([[.640, Y - .105, ZF + .02], [.672, Y - .105, ZF + .02], [.640, Y - .070, ZF + .02], [.672, Y - .070, ZF + .02], [.585, Y - .062, ZF + .175], [.620, Y - .062, ZF + .175], [.585, Y - .036, ZF + .175], [.620, Y - .036, ZF + .175]], .005); // track-rod arm behind the axle
    if (s > 0) O.hexa([[.585, Y + .088, ZF - .185], [.622, Y + .088, ZF - .185], [.585, Y + .112, ZF - .185], [.622, Y + .112, ZF - .185], [.640, Y + .070, ZF - .02], [.676, Y + .070, ZF - .02], [.640, Y + .108, ZF - .02], [.676, Y + .108, ZF - .02]], .005); // drag-link arm
    caliper(O, HT - .068, Y, ZF, 1); O.pop(); });
}
function caliper(O, x, y, z, d) { O.use(M.caliper).at([x + .006, y + .032, z + d * .108], [-d * .30, 0, 0], g => { g.rbox(-.024, 0, 0, .040, .092, .056, .009); g.rbox(.022, 0, 0, .016, .088, .046, .007); g.rbox(0, .010, d * .028, .058, .064, .016, .005); for (const q of [-.026, .026]) g.use(M.zinc).at([-.045, q, 0], null, k => k.cyl(.015, .007, 12, { axis: 'x' })); }); }

function suspension(O, sym, lo) {
  // tall soft coils, 8 turns of thin wire
  for (const [z, ax, yt] of [[ZF, B.AXF, .055], [ZR, B.AXR, .055]]) for (const s of [-1, 1]) O.blend(0, ax, null, .0078, () => {
    O.use(M.spring); const y0 = Y + .068, n = lo ? 40 : 80, p = [], tw = [], T = 7.4; for (let i = 0; i <= n; i++) { const t = i / n, a = t * T * Math.PI * 2 * s, e = Math.min(1, Math.min(t, 1 - t) * T / .8), h = t < .1 ? t * .35 : t > .9 ? .965 + (t - .9) * .35 : .035 + (t - .1) / .8 * .93, r = .051 + .010 * e; p.push(v3(s * .470 + r * Math.cos(a), y0 + (yt - y0) * h, z + r * Math.sin(a))); tw.push(1 - h); }
    O.tube(p, .0078, { seg: lo ? 4 : 6, f: 0, w: u => { const q = Math.min(n, Math.max(0, u * n)), k = Math.floor(q); return tw[k] + ((tw[Math.min(n, k + 1)] - tw[k]) * (q - k)); } });
  });
  HARD.shock.forEach((h, i) => {
    const T = v3(...h.top), E = v3(...h.bot), q = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), E.clone().sub(T).normalize()); const eye = () => { O.use(M.zinc).cyl(.018, .032, 12, { axis: 'x' }); O.use(M.bush).cyl(.012, .042, 8, { axis: 'x' }); };
    O.rigid(B.SHB + i, () => { O.push(new THREE.Matrix4().compose(T, q, v3(1, 1, 1))); eye(); O.use(M.shockRes).lathe([[.0262, -.408], [.0285, -.404], [.0285, -.060], [.024, -.045], [.012, -.020], [.010, -.010]], 16, { crease: 40, wear: .3 }); O.use(M.voidBlack).lathe([[.0262, -.408], [0, -.407]], 12, { crease: 80 }); O.pop(); });
    O.rigid(B.SHR + i, () => { O.push(new THREE.Matrix4().compose(E, q, v3(1, 1, 1))); eye(); O.use(M.shockBody).lathe([[.010, .012], [.022, .022], [.0245, .032], [.0245, .235], [.020, .242], [.0095, .244]], 16, { crease: 40 }); O.use(M.shockRod).lathe([[.0095, .24], [.0095, .405]], 10); O.pop(); });
  });
  const eyes = (bn, p, r, l = .056) => O.rigid(bn, () => O.at([p.x, p.y, p.z], null, g => { g.use(M.cast).cyl(r + .012, l, 12, { axis: 'x', wear: 1 }); if (lo) return; g.use(M.bush).cyl(r + .004, l + .010, 10, { axis: 'x' }); g.use(M.zinc).cyl(.009, l + .042, 8, { axis: 'x' }); }));
  const link = (b, a, e, r, mid) => { const P = v3(...a), Q = v3(...e); O.blend(0, b, null, r, () => O.use(M.link).tube(mid ? [P, v3(...mid), Q] : [0, .02, .25, .5, .75, .98, 1].map(t => P.clone().lerp(Q, t)), r, { seg: 10, f: mid ? .2 : 0, bend: 6, w: t => t })); eyes(0, P, r); eyes(b, Q, r); };
  for (const s of [-1, 1]) {
    // front radius arm: a forged beam clamped to the axle by two bushes, one ball of rubber at the frame. The beam is rigid with the axle end
    const A = v3(s * .385, -.180, -.560), E1 = v3(s * .385, Y - .030, ZF + .085), E0 = v3(s * .385, Y - .030, ZF - .085); O.blend(0, B.AXF, null, .020, () => { O.use(M.link).tube([0, .02, .2, .4, .6, .8, 1].map(t => A.clone().lerp(E1, t)), .021, { seg: 10, f: 0, w: t => t }); }); O.rigid(B.AXF, () => { O.use(M.link).bar(E1.toArray(), E0.toArray(), .034, .046, .006); }); eyes(0, A, .022); eyes(B.AXF, E1, .016); eyes(B.AXF, E0, .016);
    link(B.AXR, [s * .40, -.170, .560], [s * .42, Y - .045, ZR - .010], .024);
    // A-frame: from the cross member to the ball joint over the rear differential
    const Q = v3(s * .012, Y + .185, ZR), P = v3(s * .285, -.020, .955); O.blend(0, B.AXR, null, .016, () => O.use(M.link).tube([0, .02, .3, .6, .98, 1].map(t => P.clone().lerp(Q, t)), .016, { seg: 9, f: 0, w: t => t })); eyes(0, P, .016, .050);
  }
  link(B.AXF, [-.365, -.165, ZF - .150], [.435, Y + .050, ZF - .110], .016); O.use(M.frame).hexa([[-.395, -.195, ZF - .185], [-.335, -.195, ZF - .185], [-.395, -.09, ZF - .21], [-.330, -.09, ZF - .21], [-.395, -.195, ZF - .115], [-.335, -.195, ZF - .115], [-.395, -.09, ZF - .09], [-.330, -.09, ZF - .09]], .004);
  // slim rear anti-roll bar, brake hoses
  O.use(M.link).tube([[-.43, -.10, ZR + .10], [-.43, -.075, ZR + .31], [-.36, -.075, ZR + .33], [.36, -.075, ZR + .33], [.43, -.075, ZR + .31], [.43, -.10, ZR + .10]], .010, { seg: 8, f: .05 });
  for (const s of [-1, 1]) { O.blend(0, B.AXR, null, .006, () => O.use(M.zinc).tube([[s * .435, -.10, ZR + .10], [s * .545, Y + .02, ZR + .05]], .006, { seg: 6, w: t => t })); for (const [z, b, dz] of [[ZF, B.AXF, .20], [ZR, B.AXR, -.16]]) O.blend(0, b, null, .0055, () => O.use(M.hose).tube([[s * .395, -.02, z + dz], [s * .45, -.12, z + dz * 1.2], [s * .52, -.26, z + dz], [s * .57, Y + .03, z + dz * .35]], .0055, { seg: 6, f: .12, w: t => t * t * (3 - 2 * t) })); }
}

function steering(O, sym, lo) {
  O.use(M.cast).rbox(-.395, -.030, -1.800, .085, .115, .135, .018); O.at([-.395, .045, -1.800], null, g => g.cyl(.038, .045, 14)); O.use(M.link).tube([[-.395, .06, -1.800], [-.385, .15, -1.55], [-.365, .43, -.72]], .010, { seg: 6, f: .05 });
  O.rigid(B.PIT, () => O.use(M.cast).hexa([[-.413, -.110, -1.818], [-.377, -.110, -1.818], [-.421, -.066, -1.826], [-.369, -.066, -1.826], [-.409, -.232, -1.760], [-.381, -.232, -1.760], [-.417, -.205, -1.728], [-.373, -.205, -1.728]], .005));
  const joint = (b, p) => O.rigid(b, () => O.at(p, null, g => g.use(M.cast).lathe([[0, -.020], [.018, -.018], [.021, -.005], [.018, .009], [.011, .016], [.009, .030], [0, .032]], 12)));
  const rod = (b0, b1, a, e, r) => { O.blend(b0, b1, null, r, () => O.use(M.link).tube([0, .2, .4, .6, .8, 1].map(t => v3(...a).lerp(v3(...e), t)), r, { seg: 10, f: 0, w: t => t })); joint(b0, a); joint(b1, e); O.blend(b0, b1, null, r + .004, () => { const A = v3(...a), E = v3(...e); for (const [p, q] of [[.07, .16], [.84, .93]]) O.use(M.zinc).tube([A.clone().lerp(E, p), A.clone().lerp(E, q)], r + .004, { seg: 10, f: 0, w: t => p + (q - p) * t }); }); };
  rod(B.KNL, B.KNR, [-.602, Y - .074, ZF + .168], [.602, Y - .074, ZF + .168], .0155); // track rod, tucked behind the axle
  rod(B.PIT, B.KNR, HARD.pitArm, [.603, Y + .122, ZF - .178], .0145);                  // drag link ahead of it
  O.blend(0, B.PIT, null, .021, () => O.use(M.shockRes).tube([v3(.30, -.115, -1.735), v3(.02, -.150, -1.735)], .021, { seg: 12, w: () => 0 })); O.blend(0, B.PIT, null, .008, () => O.use(M.shockRod).tube([v3(.02, -.150, -1.735), v3(-.370, -.200, -1.735)], .008, { seg: 8, w: t => t })); // steering damper
}

function driveline(O, sym, lo) {
  O.use(M.engine).rbox(0, .16, -1.32, .34, .40, .62, .02); O.hexa([[-.12, -.095, -1.42], [.12, -.095, -1.42], [-.165, -.03, -1.55], [.165, -.03, -1.55], [-.12, -.095, -1.06], [.12, -.095, -1.06], [-.165, -.03, -1.00], [.165, -.03, -1.00]], .015); O.use(M.castAlu).rbox(0, .40, -1.32, .24, .09, .56, .02);
  O.at([0, .055, -.99], null, g => g.lathe([[0, 0], [.200, 0], [.208, .02], [.200, .05], [.165, .17], [.130, .21], [.118, .58], [.105, .74], [0, .74]], 20, { axis: 'z', crease: 45 })); if (!lo) for (let i = 0; i < 8; i++) O.at([0, .055, -.99], [0, 0, i * .785], g => g.rbox(.152, 0, .28, .045, .007, .38, .002)); O.rbox(0, -.075, -.50, .20, .05, .34, .012);
  O.use(M.cast).rbox(.05, -.065, .20, .36, .175, .20, .03); O.at([0, -.02, .31], null, g => g.lathe([[0, -.06], [.10, -.06], [.095, 0], [.055, .04], [.048, .070], [0, .075]], 16, { axis: 'z' })); O.at([PXF, -.130, .105], null, g => g.lathe([[.044, -.050], [.050, 0], [.082, .035], [.082, .055]], 14, { axis: 'z' })); for (let i = 0; i < 7; i++) O.bolt([-.09 + i * .047, .012, .302], [0, 0, 1], .0055);
  const yoke = (z, d, turn) => O.at([0, 0, z], [0, 0, turn], g => { g.use(M.cast); g.lathe([[0, -.011], [.027, -.011], [.027, .011], [0, .011]], 12, { axis: 'z' }); for (const q of [-1, 1]) g.hexa([[q * .031 - .007, -.018, 0], [q * .031 + .007, -.018, 0], [q * .031 - .007, .018, 0], [q * .031 + .007, .018, 0], [q * .031 - .007, -.014, d * .050], [q * .031 + .007, -.014, d * .050], [q * .031 - .007, .014, d * .050], [q * .031 + .007, .014, d * .050]], .004); }), spider = () => { O.use(M.zinc).at([0, 0, 0], null, g => { g.cyl(.011, .078, 8, { axis: 'x' }); g.cyl(.011, .078, 8, { axis: 'y' }); }); };
  for (const [b, bp, bt, a, e] of [[B.DSF, B.PNF, B.TCF, HARD.tcF, HARD.pinF], [B.DSR, B.PNR, B.TCR, HARD.tcR, HARD.pinR]]) {
    const A = v3(...a), E = v3(...e), L = A.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), E.clone().sub(A).normalize()), d = Math.sign(e[2] - a[2]);
    O.rigid(b, () => { O.push(new THREE.Matrix4().compose(A, q, v3(1, 1, 1))); O.use(M.link).lathe([[0, .045], [.023, .045], [.031, .07], [.031, L * .66], [.027, L * .68], [.023, L * .70], [.023, L - .09], [.028, L - .078], [.028, L - .045], [0, L - .045]], 16, { axis: 'z', wear: .4 }); O.use(M.bush).lathe([[.025, L * .70], [.030, L * .705], [.026, L * .715], [.030, L * .725], [.026, L * .735], [.030, L * .745], [.025, L * .75]], 12, { axis: 'z' }); yoke(.050, -1, 0); yoke(L - .050, 1, 0); spider(); O.at([0, 0, L], null, spider); O.pop(); });
    O.rigid(bp, () => O.at(e, null, () => { yoke(d * .050, -d, Math.PI / 2); O.use(M.cast).cyl(.044, .013, 14, { axis: 'z' }); })); O.rigid(bt, () => O.at(a, null, () => yoke(-d * .050, d, Math.PI / 2)));
  }
  // exhaust, left to right rear corner
  O.use(M.exhaust).tube([[.21, .10, -1.18], [.245, -.07, -1.02], [.250, -.115, -.80], [.250, -.120, .42]], .026, { seg: 10, f: .08 }); O.at([.245, -.095, .72], null, g => g.lathe([[.026, -.25], [.062, -.225], [.070, -.21], [.070, .21], [.062, .225], [.026, .25]], 20, { axis: 'z', crease: 25, wear: .3 }), [1.15, .72, 1]); O.tube([[.255, -.095, .95], [.255, .010, 1.12], [.255, .055, 1.45], [.300, .010, 1.80], [.480, -.085, 1.96], [.605, -.105, 2.10]], .024, { seg: 10, f: .10, caps: false }); O.at([.605, -.105, 2.10], [.12, .72, 0], g => { g.use(M.exhaust).lathe([[.026, -.01], [.0285, 0], [.0285, .050], [.025, .051], [.024, 0]], 14, { axis: 'z' }); g.use(M.voidBlack).lathe([[.024, .01], [0, .0101]], 12, { axis: 'z' }); });
  // tank behind the axle, twin batteries / water tank outboard of the rails
  O.use(M.tank).rbox(0, .070, 1.86, .60, .15, .32, .03); O.use(M.skid).at([0, -.012, 1.70], [Math.PI / 2, 0, 0], g => g.prism([[-.32, 0], [.32, 0], [.32, .33], [-.32, .33]], .005, { r: .002, c: .02 })); O.use(M.tank).rbox(-.580, -.075, .02, .32, .13, .68, .03); O.use(M.strap); for (const z of [-.18, .22]) O.rbox(-.580, -.075, z, .325, .135, .028, .004); O.use(M.tank).rbox(.575, -.072, .06, .28, .12, .40, .012);
  // floor, tunnel, bulkhead, rear load floor
  O.use(M.liner).rbox(0, .004, -.06, 1.58, .020, 1.36, .004); O.rbox(0, .06, -.10, .32, .12, 1.25, .03); O.rbox(0, .30, -.700, 1.50, .62, .02, .004); for (let i = 0; i < 6; i++) O.rbox(.60, -.008, -.60 + i * .24, .34, .012, .05, .003); O.use(M.liner).rbox(0, .270, 1.40, .80, .016, 1.33, .003); O.rbox(0, .14, .75, 1.50, .26, .02, .003); for (const s of [-1, 1]) O.rbox(s * .60, .270, 1.40, .42, .016, 1.33, .003); O.rbox(0, .13, 2.045, 1.50, .27, .016, .003);
  O.use(M.brass).tube([[-.322, -.01, -1.8], [-.322, -.01, .9], [-.322, .04, 1.2], [-.322, .04, 1.6]], .004, { seg: 5, f: .04 });
}
