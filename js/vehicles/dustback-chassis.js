// Dustback running gear: long ladder frame, solid front axle on coils with leading radius arms, solid rear axle on multi-leaf packs with swinging shackles, V8 driveline, long-range tanks.
// Authored in the static rest pose. Parts that stretch between two bones use Geo.blend; HARD holds the hard-points the poser in truck.js needs.
import * as THREE from 'three';
import { v3 } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { ZF, ZR, HUB as Y, FLOOR, X } from './dustback-parts.js';

export const KINGPIN = .732;
export const HARD = {
  shock: [-1, 1].map(s => ({ top: [s * .455, .225, ZF + .205], bot: [s * .505, Y + .005, ZF + .125] })).concat([[-1, -1], [1, 1]].map(([s, q]) => ({ top: [s * .335, .045, ZR + q * .260], bot: [s * .440, Y - .035, ZR + q * .085] }))), // rear pair staggered fore and aft of the axle
  pinF: [.15, Y + .015, ZF + .270], pinR: [0, Y + .030, ZR - .300], tcF: [.15, -.120, .150], tcR: [0, -.100, .560],
  pitman: [-.430, -.080, -2.010], pitArm: [-.430, -.235, -1.955],
};
const RAIL = [[-2.30, -.055, .100], [-1.05, -.055, .108], [-.86, -.070, .140], [1.02, -.070, .140], [1.22, -.048, .096], [2.60, -.048, .096]]; // chassis rail: z, centre y, depth

export function chassis(O) { const lo = O.detail < .7; frame(O, lo); axles(O, lo); springs(O, lo); steering(O); driveline(O, lo); }

const eye = (O, b, p, r, w, ax = 'x') => O.rigid(b, () => O.at(p, null, g => { g.use(M.cast).cyl(r + .010, w, 12, { axis: ax, wear: 1 }); g.use(M.bush).cyl(r + .003, w + .007, 8, { axis: ax, b: 0 }); g.use(M.zinc).cyl(.010, w + .042, 6, { axis: ax }); }));
const plate = (O, x, t, pts) => { for (const d of Array.isArray(x) ? x : [x]) O.hexa([[d - t, ...pts[0]], [d + t, ...pts[0]], [d - t, ...pts[1]], [d + t, ...pts[1]], [d - t, ...pts[2]], [d + t, ...pts[2]], [d - t, ...pts[3]], [d + t, ...pts[3]]], .003); }; // side plate from 4 (y,z): low front, high front, low rear, high rear

function frame(O, lo) {
  O.both(s => {
    O.use(M.frame); for (let i = 0; i < RAIL.length - 1; i++) { const [z0, y0, h0] = RAIL[i], [z1, y1, h1] = RAIL[i + 1], x0 = .366, x1 = .436; O.hexa([[x0, y0 - h0 / 2, z0], [x1, y0 - h0 / 2, z0], [x0, y0 + h0 / 2, z0], [x1, y0 + h0 / 2, z0], [x0, y1 - h1 / 2, z1], [x1, y1 - h1 / 2, z1], [x0, y1 + h1 / 2, z1], [x1, y1 + h1 / 2, z1]], .005); }
    // coil towers with shock hoops
    O.hexa([[.400, -.02, ZF - .095], [.575, .070, ZF - .08], [.400, .140, ZF - .095], [.575, .120, ZF - .08], [.400, -.02, ZF + .095], [.575, .070, ZF + .08], [.400, .140, ZF + .095], [.575, .120, ZF + .08]], .006); O.at([.512, .058, ZF], null, g => g.lathe([[.030, -.03], [.034, -.005], [.080, 0], [.080, .010]], 18));
    O.tube([[.41, .0, ZF + .33], [.445, .205, ZF + .295], [.460, .265, ZF + .19], [.445, .205, ZF + .09], [.41, .08, ZF + .05]], .019, { seg: 8, f: .06 });
    // bump stops
    O.use(M.frame).at([.415, -.125, ZF], null, g => g.cyl(.028, .03, 12)); O.use(M.bush).at([.415, -.165, ZF], null, g => g.lathe([[0, -.044], [.014, -.040], [.021, -.018], [.017, -.010], [.027, .004], [.027, .03]], 12));
    O.use(M.frame).rbox(.500, -.075, ZR, .13, .040, .11, .005); O.use(M.bush).hexa([[.480, -.140, ZR - .035], [.560, -.140, ZR - .035], [.468, -.095, ZR - .050], [.565, -.095, ZR - .050], [.480, -.140, ZR + .035], [.560, -.140, ZR + .035], [.468, -.095, ZR + .050], [.565, -.095, ZR + .050]], .010);
    // cab mounts and outriggers
    for (const z of [-2.05, -1.02, -.52, .16, .60]) { O.use(M.frame).hexa([[.43, -.075, z - .05], [.62, -.050, z - .04], [.43, -.02, z - .05], [.62, -.026, z - .04], [.43, -.075, z + .05], [.62, -.050, z + .04], [.43, -.02, z + .05], [.62, -.026, z + .04]], .004); O.use(M.bush).at([.585, -.010, z], null, g => g.cyl(.030, .032, 12)); }
    O.use(M.frame); plate(O, [.382, .458], .005, [[-.215, -.80], [-.10, -.86], [-.215, -.72], [-.10, -.66]]);                                                        // radius-arm brackets
    plate(O, [.468, .572], .005, [[-.185, ZR - .635], [-.02, ZR - .72], [-.185, ZR - .56], [-.02, ZR - .50]]); O.rbox(.500, -.030, ZR - .61, .16, .022, .22, .004);     // spring hanger, fixed end
    plate(O, [.468, .572], .005, [[-.085, ZR + .690], [-.01, ZR + .67], [-.085, ZR + .775], [-.01, ZR + .80]]); O.rbox(.500, -.018, ZR + .735, .16, .022, .16, .004);  // shackle hanger
    if (!lo) for (let i = 0; i < 9; i++) O.use(M.voidBlack).at([.4365, -.065, -.75 + i * .21], [0, 0, -Math.PI / 2], g => g.cyl(.015, .001, 10));
    // shock mounts on the rear cross tube
    O.use(M.frame).rbox(.335, .045, ZR + s * 0 + .255, .050, .055, .02, .003); O.rbox(.335, .045, ZR - .255, .050, .055, .02, .003);
  });
  O.use(M.frame); for (const [z, y, r] of [[-2.12, -.055, .036], [-1.05, -.110, .032], [1.02, -.060, .036], [ZR + .26, -.010, .030], [ZR - .26, -.010, .030], [2.30, -.045, .034]]) O.tube([[-.38, y, z], [.38, y, z]], r, { seg: 10 }); O.rbox(0, -.045, 2.565, .82, .10, .05, .005);
  // gearbox cradle and transfer-case skid: the belly that finds the crest first
  O.hexa([[-.38, -.170, .02], [.38, -.170, .02], [-.38, -.125, -.02], [.38, -.125, -.02], [-.38, -.170, .16], [.38, -.170, .16], [-.38, -.125, .20], [.38, -.125, .20]], .004);
  O.use(X.skidIron).hexa([[-.33, -.268, -.36], [.33, -.268, -.36], [-.33, -.262, -.36], [.33, -.262, -.36], [-.33, -.306, .10], [.33, -.306, .10], [-.33, -.300, .10], [.33, -.300, .10]], .002); O.hexa([[-.33, -.306, .10], [.33, -.306, .10], [-.33, -.300, .10], [.33, -.300, .10], [-.33, -.306, .56], [.33, -.306, .56], [-.33, -.300, .56], [.33, -.300, .56]], .002); O.hexa([[-.33, -.306, .56], [.33, -.306, .56], [-.33, -.300, .56], [.33, -.300, .56], [-.33, -.175, .80], [.33, -.175, .80], [-.33, -.169, .80], [.33, -.169, .80]], .002); O.hexa([[-.33, -.175, -.62], [.33, -.175, -.62], [-.33, -.169, -.62], [.33, -.169, -.62], [-.33, -.268, -.36], [.33, -.268, -.36], [-.33, -.262, -.36], [.33, -.262, -.36]], .002);
  for (const s of [-1, 1]) for (const z of [-.58, .10, .76]) { O.use(M.frame).bar([s * .31, z === .10 ? -.300 : -.175, z], [s * .37, -.125, z], .06, .008, .002, [0, 0, 1]); O.bolt([s * .28, z === .10 ? -.306 : z > 0 ? -.160 : -.190, z], [0, -1, 0], .008); }
  if (!lo) for (let i = 0; i < 4; i++) O.use(M.voidBlack).rbox(0, -.3065, .16 + i * .095, .34, .001, .034, 0);
  // folded bash plate under the nose with pressed ribs
  O.use(M.skid).at([0, -.156, -2.40], [Math.PI / 2 - .12, 0, 0], g => { g.prism([[-.42, 0], [.42, 0], [.35, .55], [-.35, .55]], .006, { r: .002, c: .02, step: .5 }); for (const x of [-.22, 0, .22]) g.rbox(x, .27, .005, .030, .42, .010, .004); });
}

function axles(O, lo) {
  for (const [z, b, px] of [[ZF, B.AXF, .15], [ZR, B.AXR, 0]]) O.rigid(b, () => {
    const f = z < 0, d = f ? 1 : -1, r = f ? .042 : .049, xe = f ? .685 : .700; // d: direction the pinion points. The rear housing is the heavier full-floating type
    O.at([0, Y, z], null, g => {
      g.use(M.axle).lathe([[r, -xe], [r, px - .20], [r + .010, px - .18], [.078, px - .125]], 16, { axis: 'x' }); g.lathe([[.078, px + .125], [r + .010, px + .18], [r, px + .20], [r, xe]], 16, { axis: 'x' });
      const k = f ? .94 : 1.06; g.use(M.cast).at([px, 0, 0], [Math.PI / 2 * d, 0, 0], q => { q.lathe([[0, -.112], [.060, -.108], [.108, -.086], [.128, -.070], [.142, -.058], [.146, -.044], [.142, -.02], [.132, .02], [.110, .070], [.078, .115], [.062, .155], [.056, .205], [.062, .218], [.062, .238], [.040, .243]].map(p => [p[0] * k, p[1] * (f ? .94 : 1.0)]), lo ? 14 : 22, { crease: 42 }); for (let i = 0; i < 8; i++) { const a = i * .7854; q.bolt([.124 * k * Math.cos(a), -.074, .124 * k * Math.sin(a)], [Math.cos(a) * .4, -1, Math.sin(a) * .4], .0065); } if (!lo) for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4; q.hexa([[.060, .02, -.005], [.118, .02, -.005], [.052, .16, -.003], [.066, .16, -.003], [.060, .02, .005], [.118, .02, .005], [.052, .16, .003], [.066, .16, .003]].map(p => [p[0] * Math.cos(a) - p[2] * Math.sin(a), p[1], p[0] * Math.sin(a) + p[2] * Math.cos(a)]), .002); } });
      if (!f) { g.use(M.zinc).at([px + .03, .045, .118], null, q => q.cyl(.012, .012, 6, { axis: 'z' })); g.use(M.axle).rbox(px, .150, 0, .11, .014, .05, .003); }
      g.use(M.brass).tube([[px - .11, .10, .03], [px - .3, .054, .03], [-.63, .050, .02]], .0035, { seg: 5 }); g.tube([[px + .11, .10, .03], [px + .3, .054, .03], [.63, .050, .02]], .0035, { seg: 5 });
    });
    O.both(s => {
      if (f) { // coil seat, radius-arm yokes, shock pin, forged C
        O.use(M.axle).at([.512, Y + .058, z], null, g => { g.lathe([[0, -.02], [.048, -.02], [.082, 0], [.086, .010], [.076, .008], [.040, .012], [.036, .045], [0, .05]], 18); g.rbox(0, -.03, 0, .072, .05, .072, .005); });
        plate(O, [.378, .462], .005, [[Y - .070, z - .115], [Y - .005, z - .115], [Y - .070, z + .115], [Y - .005, z + .115]]); O.rbox(.420, Y, z, .09, .03, .18, .004);
        O.use(M.cast).hexa([[.645, Y - .052, z - .048], [.690, Y - .118, z - .036], [.645, Y + .052, z - .048], [.690, Y + .118, z - .036], [.645, Y - .052, z + .048], [.690, Y - .118, z + .036], [.645, Y + .052, z + .048], [.690, Y + .118, z + .036]], .010); for (const q of [-1, 1]) O.rbox(.715, Y + q * .106, z, .070, .028, .062, .010);
      } else { // leaf perch, brake backing and calliper
        O.use(M.axle).rbox(.520, Y + .040, z, .085, .040, .150, .005); O.use(M.cast).at([.70, Y, z], null, g => g.lathe([[.049, -.05], [.082, -.030], [.092, -.010], [.092, .012], [.064, .020], [.062, .075], [0, .080]], 20, { axis: 'x' })); calliper(O, .738, Y, z, -1);
      }
    });
    HARD.shock.slice(f ? 0 : 2, f ? 2 : 4).forEach(h => { const [x, y, zz] = h.bot, q = Math.sign(zz - z); O.use(M.axle); for (const dx of [-.026, .026]) O.hexa([[x + dx - .004, y - .026, zz - .022], [x + dx + .004, y - .026, zz - .022], [x + dx - .004, y + .026, zz - .022], [x + dx + .004, y + .026, zz - .022], [x + dx - .004, y - .026, zz + .022], [x + dx + .004, y - .026, zz + .022], [x + dx - .004, y + .026, zz + .022], [x + dx + .004, y + .026, zz + .022]], .002); O.rbox(x, (y + Y) / 2, (zz + z) / 2 + q * .012, .062, .045, Math.abs(zz - z) * .75, .004); });
  });
  for (const s of [-1, 1]) O.rigid(s < 0 ? B.KNL : B.KNR, () => { O.push(new THREE.Matrix4().makeScale(s, 1, 1)); O.use(M.cast); // knuckles
    O.hexa([[.716, Y - .092, ZF - .050], [.754, Y - .092, ZF - .050], [.716, Y + .092, ZF - .050], [.754, Y + .092, ZF - .050], [.716, Y - .092, ZF + .050], [.754, Y - .092, ZF + .050], [.716, Y + .092, ZF + .050], [.754, Y + .092, ZF + .050]], .015);
    O.at([.760, Y, ZF], null, g => g.lathe([[.080, -.02], [.086, -.008], [.086, .010], [.058, .018], [.056, .066], [0, .070]], 20, { axis: 'x' })); for (const q of [-1, 1]) O.use(M.zinc).at([KINGPIN, Y + q * .127, ZF], null, g => g.cyl(.021, .02, 10));
    O.use(M.cast).hexa([[.714, Y - .058, ZF - .045], [.744, Y - .058, ZF - .045], [.714, Y - .024, ZF - .045], [.744, Y - .024, ZF - .045], [.640, Y - .054, ZF - .205], [.676, Y - .054, ZF - .205], [.640, Y - .028, ZF - .205], [.676, Y - .028, ZF - .205]], .006);
    if (s > 0) O.hexa([[.714, Y + .056, ZF - .045], [.744, Y + .056, ZF - .045], [.714, Y + .090, ZF - .045], [.744, Y + .090, ZF - .045], [.610, Y + .072, ZF - .190], [.648, Y + .072, ZF - .190], [.610, Y + .096, ZF - .190], [.648, Y + .096, ZF - .190]], .006);
    calliper(O, .740, Y, ZF, 1); O.pop(); });
}
function calliper(O, x, y, z, d) { O.use(M.caliper).at([x + .010, y + .050, z + d * .132], [-d * .35, 0, 0], g => { g.rbox(-.026, 0, 0, .042, .115, .062, .010); g.rbox(.024, 0, 0, .018, .110, .056, .008); g.rbox(0, .010, d * .030, .064, .070, .016, .006); for (const q of [-.028, .028]) g.use(M.zinc).at([-.048, q, 0], null, k => k.cyl(.016, .008, 12, { axis: 'x' })); }); }

// ---- leaf packs ----------------------------------------------------------------------------------------------------------------------
// Each leaf is a clamped beam: at a distance s (0 at the axle, 1 at the eye) it has moved by 1 - (3s^2 - s^3)/2 of the axle's travel, so the pack
// flattens under load, arches at full droop and twists with the axle. The same function gives the static camber.
const LF = -.62, LR = .70, EF = -.150, ER = -.158, XS = .520, bend = s => { s = Math.min(1, Math.max(0, s)); return (3 * s * s - s * s * s) / 2; }, sOf = z => (z - ZR) / (z < ZR ? LF : LR);
const PERCH = Y + .062, STACK = [[.92, .010], [.78, .010], [.60, .010], [.42, .010]], OVER = [.62, .016];                                                                    // helper leaves (length share, thickness) under the main leaf, then the thick overload leaf
const MAIN = PERCH + OVER[1] + .004 + STACK.reduce((a, q) => a + q[1] + .0012, 0) + .005, mainY = z => MAIN + ((z < ZR ? EF : ER) - MAIN) * bend(sOf(z));

function springs(O, lo) {
  // --- front coils: tapered ends, 6.5 turns, the wire stays round while the helix is stretched
  for (const s of [-1, 1]) O.blend(0, B.AXF, null, .0100, () => {
    O.use(M.spring); const y0 = Y + .076, yt = .055, n = lo ? 40 : 78, T = 6.4, p = [], tw = []; for (let i = 0; i <= n; i++) { const t = i / n, a = t * T * Math.PI * 2 * s, e = Math.min(1, Math.min(t, 1 - t) * T / .8), h = t < .1 ? t * .35 : t > .9 ? .965 + (t - .9) * .35 : .035 + (t - .1) / .8 * .93, r = .053 + .010 * e; p.push(v3(s * .512 + r * Math.cos(a), y0 + (yt - y0) * h, ZF + r * Math.sin(a))); tw.push(1 - h); }
    O.tube(p, .0100, { seg: lo ? 4 : 7, f: 0, w: u => { const q = Math.min(n, Math.max(0, u * n)), k = Math.floor(q); return tw[k] + ((tw[Math.min(n, k + 1)] - tw[k]) * (q - k)); } });
  });
  // --- rear leaves
  const w = (x, y, z) => 1 - bend(sOf(z)), prof = t => [[-.035, -t / 2], [.035, -t / 2], [.035, t / 2], [-.035, t / 2], [-.035, -t / 2]];
  for (const sx of [-1, 1]) {
    const leaf = (za, zb, t, off, n) => { const fr = []; for (let i = 0; i <= n; i++) { const z = za + (zb - za) * i / n, e = .01, k = (mainY(z + e) - mainY(z - e)) / (2 * e), l = Math.hypot(1, k); fr.push({ p: v3(sx * XS, mainY(z) - off, z), x: v3(1, 0, 0), y: v3(0, 1 / l, -k / l) }); } O.sweep(prof(t), fr, { crease: 20, caps: true, wear: .8 }); };
    O.blend(0, B.AXR, w, 0, () => {
      O.use(M.link); const N = lo ? 10 : 26; leaf(ZR + LF, ZR + LR, .010, 0, N); let off = .0112; O.use(M.frame); for (const [k, t] of STACK) { leaf(ZR + LF * k, ZR + LR * k, t, off, Math.max(4, Math.round(N * k))); off += t + .0012; } O.use(M.link);
      { const [k, t] = OVER, za = ZR + LF * k, zb = ZR + LR * k, n = lo ? 6 : 14, fr = []; for (let i = 0; i <= n; i++) { const z = za + (zb - za) * i / n; fr.push({ p: v3(sx * XS, PERCH + t / 2 + (mainY(z) - MAIN) * .45, z), x: v3(1, 0, 0), y: v3(0, 1, 0) }); } O.sweep(prof(t), fr, { crease: 20, caps: true, wear: .8 }); }   // overload leaf: flatter, it only works when the tray is loaded
      O.use(M.zinc); for (const k of [-.58, .56]) { const z = ZR + (k < 0 ? -LF : LR) * k, y = mainY(z); for (const d of [-1, 1]) O.rbox(sx * XS + d * .0385, y - .020, z, .004, .066, .030, .001); O.rbox(sx * XS, y + .012, z, .081, .004, .030, .001); O.rbox(sx * XS, y - .052, z, .081, .004, .030, .001); }   // rebound clips
    });
    // eyes, shackle plates; the shackle's lower end dips a little as the leaf lengthens
    eye(O, 0, [sx * XS, EF + .012, ZR + LF - .010], .017, .072); O.blend(0, B.AXR, (x, y, z) => .055 * Math.min(1, Math.max(0, (-.045 - y) / .10)), 0, () => {
      O.at([sx * XS, ER + .012, ZR + LR + .008], null, g => { g.use(M.cast).cyl(.027, .072, 14, { axis: 'x', wear: 1 }); g.use(M.bush).cyl(.020, .080, 10, { axis: 'x' }); g.use(M.zinc).cyl(.010, .118, 8, { axis: 'x' }); });
      O.use(X.bar); for (const d of [-.046, .046]) O.hexa([[sx * XS + d - .0045, ER - .012, ZR + LR - .016], [sx * XS + d + .0045, ER - .012, ZR + LR - .016], [sx * XS + d - .0045, -.030, ZR + LR + .012], [sx * XS + d + .0045, -.030, ZR + LR + .012], [sx * XS + d - .0045, ER - .012, ZR + LR + .032], [sx * XS + d + .0045, ER - .012, ZR + LR + .032], [sx * XS + d - .0045, -.030, ZR + LR + .062], [sx * XS + d + .0045, -.030, ZR + LR + .062]], .003);
    }); eye(O, 0, [sx * XS, -.048, ZR + LR + .036], .015, .072);
    // U-bolts over a top plate, spring plate below the tube, nuts
    O.rigid(B.AXR, () => { const x = sx * XS, yt = MAIN + .006; O.use(M.cast).rbox(x, yt + .008, ZR, .088, .016, .140, .004); O.use(M.axle).rbox(x, Y - .060, ZR, .108, .014, .135, .004); O.use(M.zinc); for (const dz of [-.050, .050]) { O.tube([[x - .043, Y - .092, ZR + dz], [x - .043, yt + .026, ZR + dz], [x + .043, yt + .026, ZR + dz], [x + .043, Y - .092, ZR + dz]], .0075, { seg: 7, f: .018 }); for (const d of [-.043, .043]) O.at([x + d, Y - .073, ZR + dz], null, g => g.cyl(.0135, .012, 6)); } O.at([x, yt + .020, ZR], null, g => g.cyl(.012, .012, 6)); });
  }
  // --- shocks: twin-tube bodies with rubber boots
  HARD.shock.forEach((h, i) => {
    const T = v3(...h.top), E = v3(...h.bot), len = T.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), E.clone().sub(T).normalize()), yellow = X.steelRim, L1 = len * .80;
    O.rigid(B.SHB + i, () => { O.push(new THREE.Matrix4().compose(T, q, v3(1, 1, 1))); O.use(M.zinc).cyl(.020, .034, 12, { axis: 'x' }); O.use(M.bush).cyl(.013, .050, 8, { axis: 'x' }); O.use(yellow).lathe([[0, -L1], [.024, -L1], [.032, -L1 + .010], [.032, -.050], [.028, -.030], [.012, -.014]], lo ? 10 : 18, { crease: 40, wear: .5 }); O.use(M.bush).lathe([[.0325, -L1 + .02], [.0335, -L1 + .025], [.0335, -L1 + .045], [.0325, -L1 + .05]], lo ? 8 : 16); O.pop(); });
    O.rigid(B.SHR + i, () => { O.push(new THREE.Matrix4().compose(E, q, v3(1, 1, 1))); O.use(M.zinc).cyl(.020, .034, 12, { axis: 'x' }); O.use(M.bush).cyl(.013, .050, 8, { axis: 'x' }); O.use(M.shockRes).lathe([[.010, .012], [.020, .020], [.026, .030], [.026, .040], [0, .042]], 12); O.use(M.shockRod).lathe([[.0100, .03], [.0100, len * .9]], 10); O.pop(); });
  });
  // --- front radius arms: forged I-beams carrying the axle on two bushes, one big bush at the chassis; panhard rod
  for (const s of [-1, 1]) { const x = s * .420, P = [x, -.175, -.760], A = z => Y - .040 + (-.175 - (Y - .040)) * Math.max(0, z - (ZF + .16)) / (-.760 - ZF - .16), wz = (a, b, z) => 1 - Math.max(0, Math.min(1, (z - ZF - .12) / (-.760 - ZF - .12)));
    O.blend(0, B.AXF, wz, 0, () => { O.use(M.cast); const zs = [ZF - .115, ZF - .02, ZF + .10, ZF + .20, ZF + .40, ZF + .62, -.775], hh = [.034, .058, .058, .050, .042, .036, .032]; for (let i = 0; i < zs.length - 1; i++) { const c = []; for (const [z, h] of [[zs[i], hh[i]], [zs[i + 1], hh[i + 1]]]) for (const yy of [-1, 1]) for (const xx of [-1, 1]) c.push([x + xx * .016, A(z) + yy * h / 2, z]); O.hexa(c, .005); } });
    eye(O, B.AXF, [x, Y - .040, ZF - .095], .014, .066); eye(O, B.AXF, [x, Y - .040, ZF + .095], .014, .066); eye(O, 0, P, .026, .060); }
  const rod = (b, a, e, r) => { O.blend(0, b, null, r, () => O.use(M.link).tube([0, .25, .5, .75, 1].map(t => v3(...a).lerp(v3(...e), t)), r, { seg: 10, f: 0, w: t => t })); eye(O, 0, a, r - .003, .05, 'z'); eye(O, b, e, r - .003, .05, 'z'); }; rod(B.AXF, [-.395, -.165, ZF - .125], [.430, Y + .062, ZF - .095], .018);
  O.use(M.frame).hexa([[-.425, -.20, ZF - .16], [-.365, -.20, ZF - .16], [-.435, -.10, ZF - .19], [-.367, -.10, ZF - .19], [-.425, -.20, ZF - .09], [-.365, -.20, ZF - .09], [-.435, -.10, ZF - .06], [-.367, -.10, ZF - .06]], .004);
  // --- front anti-roll bar with drop links; brake hoses; load-sensing brake valve rod at the back
  O.use(M.link).tube([[-.485, -.13, ZF + .10], [-.485, -.115, ZF + .29], [-.38, -.128, ZF + .31], [.38, -.128, ZF + .31], [.485, -.115, ZF + .29], [.485, -.13, ZF + .10]], .0135, { seg: 8, f: .05 });
  for (const s of [-1, 1]) { O.blend(0, B.AXF, null, .007, () => O.use(M.zinc).tube([[s * .490, -.13, ZF + .10], [s * .560, Y + .03, ZF + .07]], .007, { seg: 6, w: t => t })); for (const [z, b] of [[ZF, B.AXF], [ZR, B.AXR]]) O.blend(0, b, null, .0065, () => O.use(M.hose).tube([[s * .440, -.03, z - .12], [s * .49, -.11, z - .20], [s * .56, -.25, z - .19], [s * .62, Y + .03, z - .07]], .0065, { seg: 6, f: .12, w: t => t * t * (3 - 2 * t) })); }
  O.blend(0, B.AXR, null, .004, () => O.use(M.zinc).tube([[-.250, -.040, ZR - .20], [-.215, Y + .150, ZR - .02]], .004, { seg: 5, w: t => t })); O.use(M.castAlu).rbox(-.270, -.040, ZR - .215, .06, .05, .05, .005);
}

function steering(O) {
  O.use(M.cast).rbox(-.437, -.040, -2.010, .10, .13, .15, .02); O.at([-.430, .045, -2.010], null, g => g.cyl(.045, .05, 14)); O.use(M.link).tube([[-.430, .065, -2.010], [-.41, .20, -1.60], [-.39, .50, -.68]], .011, { seg: 6, f: .05 });
  O.rigid(B.PIT, () => O.use(M.cast).hexa([[-.450, -.120, -2.030], [-.410, -.120, -2.030], [-.460, -.070, -2.040], [-.400, -.070, -2.040], [-.445, -.245, -1.970], [-.415, -.245, -1.970], [-.455, -.215, -1.935], [-.405, -.215, -1.935]], .006));
  const joint = (b, p) => O.rigid(b, () => O.at(p, null, g => g.use(M.cast).lathe([[0, -.022], [.020, -.020], [.024, -.006], [.020, .010], [.012, .018], [.010, .034], [0, .036]], 12)));
  const rod = (b0, b1, a, e, r) => { O.blend(b0, b1, null, r, () => O.use(M.link).tube([0, .25, .5, .75, 1].map(t => v3(...a).lerp(v3(...e), t)), r, { seg: 10, f: 0, w: t => t })); joint(b0, a); joint(b1, e); O.blend(b0, b1, null, r + .005, () => { const A = v3(...a), E = v3(...e); O.use(M.zinc).tube([A.clone().lerp(E, .08), A.clone().lerp(E, .17)], r + .005, { seg: 10, f: 0, w: t => .08 + .09 * t }); O.tube([A.clone().lerp(E, .83), A.clone().lerp(E, .92)], r + .005, { seg: 10, f: 0, w: t => .83 + .09 * t }); }); };
  rod(B.KNL, B.KNR, [-.657, Y - .066, ZF - .196], [.657, Y - .066, ZF - .196], .0185); rod(B.PIT, B.KNR, HARD.pitArm, [.628, Y + .096, ZF - .182], .0170);
  O.blend(B.KNL, B.KNR, null, .024, () => O.use(M.shockRes).tube([v3(-.20, Y - .066, ZF - .255), v3(.15, Y - .066, ZF - .255)], .024, { seg: 12, w: () => .5 })); O.blend(B.KNL, B.KNR, null, .009, () => O.use(M.shockRod).tube([v3(.15, Y - .066, ZF - .255), v3(.43, Y - .066, ZF - .255)], .009, { seg: 8, w: () => .5 }));
}

function driveline(O, lo) {
  // V8: crankcase, sump, two canted banks with alloy covers, turbo piping seen through the arches
  O.use(M.engine).rbox(0, .115, -1.42, .36, .26, .70, .02); O.hexa([[-.13, -.050, -1.66], [.13, -.050, -1.66], [-.18, .01, -1.74], [.18, .01, -1.74], [-.13, -.050, -1.16], [.13, -.050, -1.16], [-.18, .01, -1.07], [.18, .01, -1.07]], .015);
  for (const s of [-1, 1]) { O.at([s * .165, .30, -1.42], [0, 0, -s * .72], g => { g.use(M.engine).rbox(0, 0, 0, .20, .20, .66, .012); g.use(M.castAlu).rbox(0, .125, 0, .17, .065, .62, .018); g.use(M.exhaust); for (let i = 0; i < 4; i++) g.tube([[s * .10, .01, -.24 + i * .16], [s * .15, -.03, -.24 + i * .16], [s * .165, -.09, -.20 + i * .13]], .019, { seg: 6, f: .03 }); g.tube([[s * .165, -.10, -.26], [s * .165, -.10, .30]], .028, { seg: 8 }); }); } O.use(M.castAlu).rbox(0, .44, -1.42, .22, .07, .52, .02);
  O.at([0, .10, -1.06], null, g => g.lathe([[0, 0], [.225, 0], [.235, .02], [.225, .05], [.185, .20], [.150, .24], [.145, .66], [.130, .88], [0, .88]], 20, { axis: 'z', crease: 45 })); if (!lo) for (let i = 0; i < 8; i++) O.at([0, .10, -1.06], [0, 0, i * .785], g => g.rbox(.175, 0, .30, .05, .008, .42, .002)); O.rbox(0, -.055, -.44, .24, .05, .52, .012);
  O.use(M.cast).rbox(.055, -.065, .34, .40, .200, .26, .03); O.at([0, -.02, .47], null, g => g.lathe([[0, -.06], [.11, -.06], [.105, 0], [.060, .04], [.052, .075], [0, .08]], 16, { axis: 'z' })); O.at([.15, -.120, .225], null, g => g.lathe([[.048, -.055], [.055, 0], [.09, .04], [.09, .06]], 14, { axis: 'z' })); for (let i = 0; i < 8; i++) O.bolt([-.11 + i * .05, .025, .472], [0, 0, 1], .006);
  const yoke = (z, d, turn) => O.at([0, 0, z], [0, 0, turn], g => { g.use(M.cast).lathe([[0, -.012], [.030, -.012], [.030, .012], [0, .012]], 12, { axis: 'z' }); for (const q of [-1, 1]) g.hexa([[q * .034 - .008, -.020, 0], [q * .034 + .008, -.020, 0], [q * .034 - .008, .020, 0], [q * .034 + .008, .020, 0], [q * .034 - .008, -.016, d * .055], [q * .034 + .008, -.016, d * .055], [q * .034 - .008, .016, d * .055], [q * .034 + .008, .016, d * .055]], .004); }), spider = () => O.use(M.zinc).at([0, 0, 0], null, g => { g.cyl(.012, .086, 8, { axis: 'x' }); g.cyl(.012, .086, 8, { axis: 'y' }); });
  for (const [b, bp, bt, a, e] of [[B.DSF, B.PNF, B.TCF, HARD.tcF, HARD.pinF], [B.DSR, B.PNR, B.TCR, HARD.tcR, HARD.pinR]]) {
    const A = v3(...a), E = v3(...e), Ls = A.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), E.clone().sub(A).normalize()), d = Math.sign(e[2] - a[2]), R = d > 0 ? .044 : .036;
    O.rigid(b, () => { O.push(new THREE.Matrix4().compose(A, q, v3(1, 1, 1))); O.use(M.link).lathe([[0, .05], [.026, .05], [R, .080], [R, Ls * .64], [.030, Ls * .67], [.026, Ls * .70], [.026, Ls - .10], [.032, Ls - .085], [.032, Ls - .05], [0, Ls - .05]], 16, { axis: 'z', wear: .4 }); O.use(M.bush).lathe([[.028, Ls * .70], [.034, Ls * .705], [.029, Ls * .715], [.034, Ls * .725], [.029, Ls * .735], [.034, Ls * .745], [.028, Ls * .75]], 12, { axis: 'z' }); yoke(.055, -1, 0); yoke(Ls - .055, 1, 0); spider(); O.at([0, 0, Ls], null, spider); O.use(M.zinc).rbox(R - .002, 0, Ls * .3, .010, .03, .04, .002); O.pop(); });
    O.rigid(bp, () => O.at(e, null, () => { yoke(d * .055, -d, Math.PI / 2); O.use(M.cast).cyl(.050, .014, 14, { axis: 'z' }); })); O.rigid(bt, () => O.at(a, null, () => yoke(-d * .055, d, Math.PI / 2)));
  }
  // exhaust: large single system down the right side, over the axle, out behind the rear wheel
  O.use(M.exhaust).tube([[.30, .12, -1.10], [.30, -.05, -.98], [.300, -.115, -.70], [.300, -.120, .20]], .034, { seg: 10, f: .08 }); O.at([.285, -.095, .76], null, g => g.lathe([[.034, -.30], [.078, -.27], [.085, -.255], [.085, .255], [.078, .27], [.034, .30]], 20, { axis: 'z', crease: 25, wear: .3 }), [1.12, .74, 1]); O.tube([[.300, -.120, .18], [.295, -.095, .48]], .034, { seg: 10 }); O.tube([[.285, -.095, 1.04], [.285, .025, 1.28], [.285, .045, 1.70], [.33, -.02, 2.02], [.45, -.120, 2.20], [.800, -.130, 2.250]], .032, { seg: 10, f: .10, caps: false });
  O.at([.800, -.130, 2.250], [0, 1.45, 0], g => { g.lathe([[.033, -.01], [.036, 0], [.036, .06], [.032, .061], [.031, 0]], 14, { axis: 'z' }); g.use(M.voidBlack).lathe([[.031, .01], [0, .0101]], 12, { axis: 'z' }); });
  // long-range tank slung between the rails behind the axle, main tank under the cab, air receiver, battery tray
  const st = (x, y, z, sx, sy, sz) => { O.use(M.strap).rbox(x, y, z, sx, sy, sz, .003); }; O.use(X.bar).hexa([[-.35, -.110, 1.93], [.22, -.110, 1.93], [-.35, .060, 1.90], [.22, .060, 1.90], [-.35, -.110, 2.32], [.22, -.110, 2.32], [-.35, .060, 2.47], [.22, .060, 2.47]], .022); for (const x of [-.24, .10]) O.use(M.zinc).hexa([[x - .018, -.114, 1.926], [x + .018, -.114, 1.926], [x - .018, .064, 1.896], [x + .018, .064, 1.896], [x - .018, -.114, 2.324], [x + .018, -.114, 2.324], [x - .018, .064, 2.474], [x + .018, .064, 2.474]], .002);
  O.use(M.tank).hexa([[-.80, -.175, -.44], [-.47, -.175, -.44], [-.82, -.055, -.44], [-.47, -.055, -.44], [-.80, -.175, .40], [-.47, -.175, .40], [-.82, -.055, .40], [-.47, -.055, .40]], .025); for (const z of [-.24, .20]) O.use(M.zinc).rbox(-.640, -.116, z, .345, .126, .028, .004);
  O.use(M.tank).hexa([[.47, -.175, -.10], [.80, -.175, -.10], [.47, -.055, -.10], [.82, -.055, -.10], [.47, -.175, .40], [.80, -.175, .40], [.47, -.055, .40], [.82, -.055, .40]], .025); O.use(M.zinc).rbox(.640, -.116, .15, .345, .126, .028, .004);
  O.use(M.shockRes).at([.63, -.095, -.34], null, g => g.lathe([[0, -.17], [.04, -.165], [.062, -.14], [.062, .14], [.04, .165], [0, .17]], 16, { axis: 'z', crease: 40 }));
  // floor pan, tunnel, firewall, inner fenders seen from below and through the arches
  O.use(M.liner).rbox(0, .008, .03, 1.62, .018, 1.22, .004); O.rbox(0, .075, .0, .36, .13, 1.18, .03); O.rbox(0, .36, -.605, 1.52, .72, .02, .004); if (!lo) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) O.rbox(s * .63, -.006, -.45 + i * .24, .34, .012, .05, .003);
  O.use(M.brass).tube([[-.355, -.01, -2.0], [-.355, -.01, .9], [-.345, .01, 1.3], [-.345, .01, 2.0]], .004, { seg: 5, f: .04 }); O.tube([[-.350, -.022, -1.0], [-.350, -.022, .9], [-.30, .0, 1.9]], .005, { seg: 5, f: .04 });
}
