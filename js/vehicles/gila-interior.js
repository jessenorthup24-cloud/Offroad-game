// Gila cabin: painted steel dash with a pad, two big dials, saddle-brown suspension seats, wood-look rim, twin transfer levers.
import { v3, mat } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { K, strokes } from './kestrel-body.js';
import { C } from './gila-parts.js';

export const WHEEL_C = [-.36, .590, -.165], WHEEL_TILT = -.44, DIAL = { rpm: [-.424, .664, -.372], spd: [-.296, .664, -.372], tilt: -.50 };
const I = { dash: mat('#2b6466', .46, 0, { mud: .18, wear: .6 }), dashBlk: mat('#1a1b1b', .70, .1, { mud: .25, k: 2, wear: .6 }), floor: mat('#1c1d1d', .88, 0, { k: 2, mud: .7 }), seat: mat('#1e1c19', .80, 0, { k: 4, mud: .25 }), seatIn: mat('#7a4a29', .66, 0, { k: 4, mud: .25 }), belt: mat('#b8b19a', .82, 0, { k: 1, mud: .15 }), rimIn: mat('#4a2c18', .42, 0, { mud: .1 }), knob: mat('#0f0f10', .34, 0, { mud: .1 }), metal: mat('#9a9b98', .32, 1, { mud: .15 }), pad: mat('#1a1a19', .9, 0, { k: 1, mud: .1 }) };
const CREAM = [.547, .8906], AMBER = [.548, .6445], BLACK = [.02, .96];

export function buildInterior(O, D) {
  const lo = O.detail < .7;
  // floor tray with raised ribs, tunnel, toe board and firewall
  O.use(I.floor).rbox(0, .016, -.03, 1.42, .012, 1.10, .003); O.rbox(0, .098, -.10, .285, .170, .98, .04); O.hexa([[-.66, .02, -.600], [.66, .02, -.600], [-.66, .30, -.645], [.66, .30, -.645], [-.66, .02, -.440], [.66, .02, -.440], [-.66, .30, -.620], [.66, .30, -.620]], .004); O.rbox(0, .42, -.632, 1.33, .30, .012, .002);
  for (const s of [-1, 1]) { for (let i = 0; i < (lo ? 4 : 8); i++) O.rbox(s * (.205 + i * (lo ? .12 : .056)), .0235, -.20, .022, .006, .42, .002); for (const [x, z] of [[.26, .02], [.62, -.40]]) { O.use(M.rubber).at([s * x, .0225, z], null, g => g.lathe([[.034, 0], [.032, .007], [.020, .009], [.017, .005], [0, .005]], 16)); O.use(I.metal).at([s * x, .027, z], null, g => g.rbox(0, .003, 0, .022, .005, .005, .001)); O.use(I.floor); } }
  // dash: one folded alloy sheet, black shelf behind it, exposed fasteners
  const DZ = y => -.452 + (y - .40) * -.10, face = [[-.640, .425], [.640, .425], [.652, .592], [-.652, .592]];
  O.use(I.dash).panel(face.map((p, i) => [...p, { r: i === 2 ? .016 : .006, d: i === 2 ? .10 : .03, c: .022 }]), (x, y, o) => o.set(x, y, DZ(y)), { hint: [0, 0, 1], step: .3, maxLen: .4 }); O.use(I.dashBlk).rbox(0, .586, -.545, 1.30, .012, .15, .003); O.hexa([[-.60, .40, -.60], [.60, .40, -.60], [-.60, .43, -.60], [.60, .43, -.60], [-.60, .41, -.46], [.60, .41, -.46], [-.62, .43, -.455], [.62, .43, -.455]], .003);
  if (!lo) for (const y of [.445, .575]) for (let i = 0; i < 9; i++) { const x = -.60 + i * .15; O.use(M.zinc).at([x, y, DZ(y)], [Math.PI / 2, 0, 0], g => g.lathe([[.0065, 0], [.006, .0025], [.003, .0035], [0, .0035]], 8, { crease: 60 })); }
  O.use(I.pad).rbox(0, .604, -.505, 1.28, .030, .110, .012);
  // gauge pod: two stamped-ring instruments in a small hooded housing. Faces are printed: ticks and numerals in the lit atlas colours
  O.at([-.36, .664, -.376], [DIAL.tilt, 0, 0], g => { g.use(I.dashBlk).rbox(0, .002, -.045, .275, .140, .085, .022); for (const x of [-.064, .064]) g.at([x, 0, 0], null, q => q.use(I.metal).lathe([[.0575, -.004], [.0575, .008], [.054, .011], [.050, .003]], 32, { axis: 'z', wear: 1 })); g.use(I.dashBlk).hexa([[-.140, .066, -.05], [.140, .066, -.05], [-.128, .076, -.05], [.128, .076, -.05], [-.140, .062, .046], [.140, .062, .046], [-.128, .071, .046], [.128, .071, .046]], .003); });
  O.use(I.dashBlk).tube([[-.36, .58, -.44], [-.36, .64, -.42]], .030, { seg: 10 });
  const face_ = (...a) => dialFace(D, DIAL.tilt, ...a);
  face_(DIAL.rpm, 7, 1, .5, 6.4, .0095); face_(DIAL.spd, 160, 40, 10, 999, .0080);
  for (const [b, c] of [[B.NRPM, DIAL.rpm], [B.NSPD, DIAL.spd]]) O.rigid(b, () => O.at(c, [DIAL.tilt, 0, 0], g => { g.use(M.needle).hexa([[-.0015, -.010, .003], [.0015, -.010, .003], [-.0006, .041, .003], [.0006, .041, .003], [-.0015, -.010, .0042], [.0015, -.010, .0042], [-.0006, .041, .0042], [.0006, .041, .0042]], 0); g.use(I.knob).at([0, 0, .004], null, q => q.cyl(.006, .005, 12, { axis: 'z' })); }));
  // rally tablet on a ball mount, switch panel, toggles, warning lamps
  const quad = (p, r, x0, y0, x1, y1, z, u0, v0, u1, v1) => D.at(p, r, g => g.quad(g.vert(x0, y0, z, 0, 0, 1, u0, v0), g.vert(x1, y0, z, 0, 0, 1, u1, v0), g.vert(x1, y1, z, 0, 0, 1, u1, v1), g.vert(x0, y1, z, 0, 0, 1, u0, v1)));
  const TP = [.045, .688, -.430], TR = [-.22, -.16, 0]; O.at(TP, TR, g => { g.use(I.dashBlk).rbox(0, 0, 0, .232, .134, .018, .008); g.use(M.rubber); for (const x of [-.110, .110]) for (const y of [-.060, .060]) g.rbox(x, y, 0, .022, .022, .024, .005); }); quad(TP, TR, -.102, -.052, .102, .052, .0095, .5, .02, 1, .52); O.use(K.tube).tube([[.045, .590, -.480], [.045, .640, -.470], [.045, .680, -.440]], .010, { seg: 8, f: .02 });
  O.at([.045, .508, DZ(.508)], [-.10, 0, 0], g => g.use(I.dashBlk).rbox(0, 0, .002, .260, .092, .010, .006)); quad([.045, .508, DZ(.508)], [.10, 0, 0], -.118, -.036, .118, .036, .0125, .5, .56, 1, .78);
  for (let i = 0; i < 4; i++) O.at([-.170 + i * -.0001, .470 + i * .030, DZ(.47 + i * .03)], [0, 0, 0], g => { if (lo && i % 2) return; g.use(M.zinc).lathe([[.009, 0], [.009, .004], [.006, .005]], 8, { axis: 'z' }); g.tube([[0, 0, .003], [0, .005, .020]], .0028, { seg: 6 }); });
  // passenger grab bar and dash corner vents replaced by two flexi lamps
  O.use(K.tube).tube([[.285, .480, -.455], [.295, .490, -.385], [.575, .490, -.385], [.585, .480, -.455]], .0135, { seg: 9, f: .035 }); O.use(M.strap).tube([[.360, .490, -.385], [.510, .490, -.385]], .0165, { seg: 9 });
  // column and wheel: three drilled spokes, suede-look rim, quick release
  O.use(I.dashBlk).tube([[-.36, .440, -.500], [-.36, .568, -.205]], .024, { seg: 12 }); O.use(I.knob); for (const s of [-1, 1]) O.tube([[-.36, .550, -.245], [-.36 + s * .115, .568, -.225]], .0055, { seg: 6, rad: t => 1 + .4 * t });
  steeringWheel(O, lo, WHEEL_C, WHEEL_TILT);
  // suspension seats: tube frame outside, laced cloth sling inside, bolsters, integral head pad, four-point harness
  seats(O, lo, I.seatIn);
  // centre: shifter, transfer lever, locker switches, handbrake, cup of nothing
  O.at([0, .186, -.20], null, g => { g.use(I.dash).rbox(0, 0, 0, .170, .006, .270, .002); g.use(M.rubber).at([.012, .003, .015], null, q => q.lathe([[.052, 0], [.050, .012], [.040, .016], [.038, .030], [.028, .034], [.026, .048], [.012, .054]], 16)); g.use(K.tube).tube([[.012, .040, .015], [.010, .170, .005], [.002, .285, .040]], .0075, { seg: 8, f: .05 }); g.use(I.knob).at([.002, .300, .043], null, q => q.lathe([[.009, -.022], [.020, -.010], [.0245, .006], [.018, .021], [0, .026]], 16)); g.use(M.rubber).at([-.045, .003, .060], null, q => q.lathe([[.030, 0], [.026, .018], [.010, .030]], 12)); g.use(K.tube).tube([[-.045, .025, .060], [-.050, .165, .040]], .006, { seg: 7 }); g.use(I.belt).at([-.050, .175, .039], null, q => q.lathe([[.007, -.012], [.0155, -.003], [.0155, .010], [0, .017]], 12)); g.use(M.zinc); for (const z of [-.095, -.070]) { g.at([-.045, .004, z], null, q => { q.lathe([[.0085, 0], [.0085, .004], [.005, .005]], 8); q.tube([[0, .003, 0], [0, .020, .005]], .0028, { seg: 6 }); }); g.use(I.belt).rbox(-.045, .016, z - .010, .018, .020, .003, .001); g.use(M.zinc); } });
  O.use(K.tube).tube([[.058, .190, .16], [.058, .225, .05], [.058, .262, -.09]], .0105, { seg: 8, f: .06 }); O.use(I.knob).tube([[.058, .240, .0], [.058, .264, -.095]], .0145, { seg: 9 });
  // pedals: drilled alloy pads on arms
  for (const [x, w, y] of [[-.475, .050, .150], [-.370, .062, .155], [-.262, .044, .135]]) { O.use(I.metal).at([x, y, -.470], [-.55, 0, 0], g => { g.rbox(0, 0, 0, w, .078, .006, .002); if (!lo) for (const a of [-.022, 0, .022]) for (const b of [-.013, .013]) g.use(M.rubber).at([b, a, .003], null, q => q.cyl(.0045, .004, 8, { axis: 'z' })); }); O.use(K.tube).tube([[x, y, -.476], [x, y + .10, -.560], [x, y + .22, -.600]], .006, { seg: 6, f: .05 }); }
  // map light, small mirror under the header, coiled radio lead to a handset
  O.use(I.knob).at([0, 1.085, -.335], [.10, .20, 0], g => { g.rbox(0, 0, 0, .200, .050, .020, .009); g.use(M.mirror).rbox(0, 0, .0105, .184, .038, .002, 0); }); O.use(K.tube).tube([[0, 1.140, -.360], [0, 1.110, -.340]], .006, { seg: 6 });
  O.at([.215, .545, DZ(.545) + .018], [0, 0, 0], g => { g.use(I.knob).rbox(0, 0, 0, .052, .074, .028, .008); for (let i = 0; i < 4; i++) g.rbox(0, .018 - i * .007, .0145, .030, .0025, .002, 0); }); O.use(M.hose).tube([[.215, .508, -.44], [.205, .400, -.42], [.150, .380, -.44], [.120, .440, -.47]], .004, { seg: 5, f: .04 });
}
export function dialFace(D, tilt_, c_, max_, step_, mid_, red_, h_) {
  const DIAL = { tilt: tilt_ };
  const face_ = (c, max, step, mid, red, h) => D.at(c, [DIAL.tilt, 0, 0], g => { const V = (x, y, z, q) => g.vert(x, y, z, 0, 0, 1, q[0], q[1]), n = 28, ids = []; for (let i = 0; i < n; i++) ids.push(V(.0505 * Math.cos(i / n * 6.2832), .0505 * Math.sin(i / n * 6.2832), 0, BLACK)); for (let i = 1; i < n - 1; i++) g.tri(ids[0], ids[i], ids[i + 1]);
    const seg = (x0, y0, x1, y1, w, q) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, a = -(y1 - y0) / l * w, b = (x1 - x0) / l * w; g.quad(V(x0 - a, y0 - b, .0008, q), V(x1 - a, y1 - b, .0008, q), V(x1 + a, y1 + b, .0008, q), V(x0 + a, y0 + b, .0008, q)); };
    for (let v = 0; v <= max + 1e-6; v += mid) { const a = (225 - 270 * v / max) * Math.PI / 180, big = Math.abs(v / step - Math.round(v / step)) < 1e-6, c = Math.cos(a), s = Math.sin(a), q = v >= red ? AMBER : CREAM; seg(c * (big ? .0395 : .0430), s * (big ? .0395 : .0430), c * .0475, s * .0475, big ? .0010 : .0005, q); if (big) for (const k of strokes(String(v), h, 1.1)) seg(c * .0315 + k[0], s * .0315 + k[1], c * .0315 + k[2], s * .0315 + k[3], .00065, q); } });
  face_(c_, max_, step_, mid_, red_, h_);
}
export function steeringWheel(O, lo, WHEEL_C, WHEEL_TILT) {
  O.rigid(B.WHEEL, () => O.at(WHEEL_C, [WHEEL_TILT, 0, 0], g => { const n = lo ? 20 : 44, R = .166; g.use(I.rimIn).tube(Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, k = 1 - .10 * Math.max(0, -Math.sin(a) - .72) / .28; return [R * Math.cos(a), R * Math.sin(a) * k, 0]; }), .0148, { seg: lo ? 6 : 10, f: 0, closed: true }); g.use(I.belt).at([0, R, 0], null, q => q.rbox(0, 0, 0, .020, .0315, .0315, .012));
    for (const a of [.12, Math.PI - .12, -Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a), p = (r, t, z) => [r * c - t * s, r * s + t * c, z], e = a < -1 ? .146 : .160; g.use(I.metal).hexa([p(.040, -.024, -.030), p(e, -.012, -.004), p(.040, .024, -.030), p(e, .012, -.004), p(.040, -.024, -.025), p(e, -.012, .001), p(.040, .024, -.025), p(e, .012, .001)], .0015); if (!lo) for (const r of [.072, .100, .126]) { const t = (r - .04) / (e - .04), z = -.0222 + .0262 * t; g.use(M.voidBlack).at(p(r, 0, z), [0, 0, 0], q => q.lathe([[.0085 - .002 * t, 0], [0, .0002]], 12, { axis: 'z' })); } }
    g.use(I.knob).lathe([[0, -.060], [.030, -.060], [.034, -.045], [.046, -.036], [.046, -.022], [.036, -.012], [0, -.010]], 20, { axis: 'z' }); g.use(I.metal); for (let i = 0; i < (lo ? 0 : 6); i++) g.bolt([.040 * Math.cos(i * 1.047), .040 * Math.sin(i * 1.047), -.021], [0, 0, 1], .0032); }));
}
export function seats(O, lo, cloth, sx = .36) {
  for (const s of [-1, 1]) O.at([s * sx, .02, .06], null, g => {
    g.use(K.tube); for (const x of [-.215, .215]) { g.tube([[x, .245, -.225], [x, .195, .00], [x, .215, .245], [x * .98, .470, .345], [x * .92, .790, .424], [x * .55, .975, .460], [0, .985, .462]], .0125, { seg: 8, f: .09 }); for (const z of [-.15, .15]) g.tube([[x, .205, z], [x * .95, .015, z * 1.1]], .011, { seg: 7 }); g.rbox(x * .95, .012, 0, .040, .012, .40, .003); } g.tube([[-.215, .245, -.225], [.215, .245, -.225]], .0125, { seg: 8 });
    const pad = (w, h, d, bol, m, rib) => g.use(m).panel([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], (x, y, o) => { const a = Math.abs(x) / (w / 2); o.set(x, y, d + bol * Math.max(0, a - .52) ** 1.4 * 2.9 + rib * Math.abs(Math.sin(y / h * Math.PI * 6)) * (a < .60 ? 1 : 0)); }, { hint: [0, 0, 1], r: .026, d: .080, c: .055, maxLen: lo ? .3 : .13, tol: .0028, back: true });
    g.at([0, .205, .215], [-Math.PI / 2 - .14, 0, 0], () => pad(.445, .440, .050, .048, I.seat, .003)); g.at([0, .230, .262], [.235, Math.PI, 0], () => pad(.435, .560, .015, .060, I.seat, .003));
    g.at([0, .262, .250], [-Math.PI / 2 - .14, 0, 0], q => q.use(cloth).panel([[-.125, .05], [.125, .05], [.125, .40], [-.125, .40]], (x, y, o) => o.set(x, y, .010 + .0035 * Math.abs(Math.sin(y / .44 * Math.PI * 6))), { hint: [0, 0, 1], r: .006, d: .012, c: .03, wear: 0, maxLen: lo ? .3 : .10, tol: .0024 })); g.at([0, .230, .262], [.235, Math.PI, 0], q => q.use(cloth).panel([[-.120, .07], [.120, .07], [.120, .50], [-.120, .50]], (x, y, o) => o.set(x, y, .0215 + .0035 * Math.abs(Math.sin(y / .56 * Math.PI * 6))), { hint: [0, 0, 1], r: .006, d: .012, c: .03, wear: 0, maxLen: lo ? .3 : .10, tol: .0024 }));
    g.at([0, .812, .400], [.16, Math.PI, 0], () => pad(.285, .160, .010, .030, I.seat, 0));
    // harness: shoulder straps over the bar through the seat back, lap belts, cam lock resting on the cushion
    g.use(I.belt); const strap = (pts, w = .046, up = [1, 0, 0]) => { const P = g.fillet(pts.map(p => v3(...p)), .05, lo ? 2 : 4, false); for (let i = 0; i < P.length - 1; i++) g.bar(P[i].toArray(), P[i + 1].toArray(), .0035, w, 0, up); };
    for (const k of [-1, 1]) { strap([[k * .110, .768, .470], [k * .100, .796, .400], [k * .092, .778, .362], [k * .080, .560, .306], [k * .062, .360, .252], [k * .040, .310, .170], [k * .020, .302, .085]]); strap([[k * .215, .225, .175], [k * .165, .310, .130], [k * .035, .298, .060]], .044, [0, .5, 1]); g.use(I.metal).at([k * .083, .620, .320], [.25, Math.PI, 0], q => { q.rbox(0, 0, .004, .058, .030, .006, .002); }); g.use(I.pad).at([k * .090, .722, .346], [.25, Math.PI, 0], q => q.rbox(0, 0, .004, .062, .085, .014, .005)); g.use(I.belt); }
    g.use(I.metal).at([0, .306, .066], [.25, 0, 0], q => { q.cyl(.030, .016, 16, { wear: 1 }); q.rbox(0, .011, .004, .046, .006, .012, .002); });
  });
}
