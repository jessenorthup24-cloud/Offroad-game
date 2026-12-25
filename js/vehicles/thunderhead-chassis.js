// Thunderhead running gear: welded tube frame and cage, long boxed A-arms in front, trailing arms with a live axle behind, a coil-over and a separate
// bypass damper at every corner, injected V8 set back behind the front axle. Authored in the static rest pose; thunderhead-rig.js moves it.
import * as THREE from 'three';
import { v3 } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { caliper, gearbox } from './gila-chassis.js';
import { C, BN, HP, X8, ring } from './thunderhead-parts.js';
import { ZF, ZR, HT, Y } from './thunderhead-spec.js';

export const KINGPIN = HT;
export const HARD = {   // the standard rig poses these first; thunderhead-rig.js then puts everything where it belongs
  shock: [-1, 1].map(s => ({ top: [s * HP.coilF.top[0], HP.coilF.top[1], HP.coilF.top[2]], bot: [s * HP.coilF.bot[0], HP.coilF.bot[1], HP.coilF.bot[2]] })).concat([-1, 1].map(s => ({ top: [s * HP.coilR.top[0], HP.coilR.top[1], HP.coilR.top[2]], bot: [s * HP.coilR.bot[0], HP.coilR.bot[1], HP.coilR.bot[2]] }))),
  pinF: [0, Y, ZF + .30], tcF: [0, 0, -.8], pinR: HP.pinR, tcR: HP.tcR, pitman: [0, 0, ZF], pitArm: [0, 0, ZF],
};
const MS = s => new THREE.Matrix4().makeScale(s, 1, 1), each = (O, fn) => { for (let i = 0; i < 2; i++) { O.push(MS(i ? 1 : -1)); fn(i, i ? 1 : -1); O.pop(); } }, mx = (p, s) => [p[0] * s, p[1], p[2]];
export const R1 = .0235, R2 = .0190;

export function buildChassis(O) {
  const lo = O.detail < .7, d0 = O.detail; O.detail = lo ? .27 : .70; frame(O, lo); belly(O, lo); front(O, lo); rear(O, lo); steering(O, lo); driveline(O, lo); O.detail = d0;
}

// ---- space frame ---------------------------------------------------------------------------------------------------------------
function frame(O, lo) {
  const T = (p, r = R1, f = .10) => O.tube(p, r, { seg: r > .02 ? 11 : 9, f, bend: 4 }), S = (...p) => T(p, R2, .05); O.use(C.tube);
  O.both(() => {
    T([[.245, -.085, -2.09], [.250, -.108, -1.86], [.250, -.108, -1.24], [.400, -.104, -.840], [.655, -.098, -.520], [.680, -.095, .400], [.560, -.030, .700], [.390, .120, .960], [.350, .530, 1.250], [.350, .540, 2.020], [.390, .240, 2.330]], .0255, .12);   // main rail: under the cab, over the axle
    T([[.300, .185, -2.120], [.365, .172, -1.90], [.365, .172, -1.24], [.520, .30, -.800], [.800, .420, -.560]], R1, .12);                                                       // upper front rail into the cab post
    S([.245, -.085, -2.09], [.300, .185, -2.120]); S([.250, -.105, -1.30], [.365, .170, -1.24]); S([.250, -.105, -1.80], [.365, .170, -1.90]); S([.250, -.105, -1.575], [.365, .172, -1.90]); S([.250, -.105, -1.575], [.365, .172, -1.27]);
    // front damper tower: two legs from the upper rail, tied back to the cowl
    T([[.365, .172, -1.830], [.470, .690, -1.690], [.478, .708, -1.575], [.470, .690, -1.460], [.365, .172, -1.300]], R1, .05); T([[.478, .708, -1.575], [.560, .800, -.900], [.790, .860, -.560]], R1, .12); S([.478, .706, -1.575], [.300, .190, -2.100]);
    // rear: damper tower and stays down to the tail
    T([[.640, 1.340, .540], [.600, 1.110, .900], [.600, 1.085, 1.120], [.640, .640, 2.070]], R1, .14); T([[.390, .120, .960], [.560, .640, 1.010], [.600, 1.095, 1.010]], R1, .08); S([.350, .530, 1.255], [.598, 1.080, 1.130]); S([.560, .640, 1.010], [.830, .420, .560]); S([.640, .640, 2.070], [.352, .540, 2.010]); S([.390, .120, .960], [.800, .110, .560]);
    S([.640, .640, 2.070], [.390, .245, 2.320]); S([.630, .760, 1.800], [.352, .535, 1.500]);
    // cage seen through the open cab: windscreen post and roof rail, main hoop leg, door bars
    T([[.680, -.090, -.460], [.835, .260, -.545], [.800, .880, -.548], [.688, 1.318, -.228], [.678, 1.332, .10], [.668, 1.335, .535]], R1, .12);
    S([.845, .300, -.545], [.852, .235, .545]); S([.822, .640, -.547], [.825, .610, .550]); S([.845, .300, -.545], [.825, .610, .550]); S([.668, 1.332, .10], [.820, .640, .548]);
    if (!lo) for (const [a, b, c] of [[[.800, .880, -.548], [.822, .660, -.547], [.795, .892, -.660]], [[.668, 1.330, .52], [.672, 1.33, .38], [.702, 1.20, .538]], [[.688, 1.318, -.228], [.683, 1.326, -.10], [.720, 1.19, -.322]], [[.600, 1.088, 1.10], [.603, 1.055, 1.24], [.592, .94, 1.01]]]) gusset(O, a, b, c);
  });
  T([[-.690, -.090, .500], [-.848, .240, .548], [-.805, .880, .552], [-.668, 1.338, .540], [.668, 1.338, .540], [.805, .880, .552], [.848, .240, .548], [.690, -.090, .500]], R1, .12);                       // main hoop
  S([-.686, 1.320, -.226], [.686, 1.320, -.226]); S([-.805, .800, -.548], [.805, .800, -.548]); S([-.830, .640, .550], [.830, .640, .550]); S([-.800, .60, .552], [.660, 1.330, .542]); S([.800, .60, .552], [-.01, .965, .547]); if (!lo) { S([-.40, 1.332, -.10], [.40, 1.336, .530]); S([.40, 1.332, -.10], [.01, 1.334, .208]); }
  S([-.300, .185, -2.120], [.300, .185, -2.120]); S([-.245, -.085, -2.09], [.245, -.085, -2.09]); T([[-.478, .708, -1.575], [.478, .708, -1.575]]); S([-.250, -.108, -1.240], [.250, -.108, -1.240]); S([-.250, -.108, -1.910], [.250, -.108, -1.910]); if (!lo) S([-.680, -.096, -.44], [.680, -.096, -.44]); S([-.680, -.095, .42], [.680, -.095, .42]);
  for (const z of [.905, 1.120]) T([[-.600, 1.100, z], [.600, 1.100, z]], R2); S([-.600, 1.098, .905], [.600, 1.098, 1.120]); S([-.560, .640, 1.010], [.560, .640, 1.010]); if (!lo) S([-.352, .535, 1.36], [.352, .535, 1.36]); S([-.640, .640, 2.070], [.640, .640, 2.070]); S([-.350, .540, 2.00], [.350, .540, 2.00]); if (!lo) S([-.390, .125, .965], [.390, .125, .965]);
}
function gusset(O, a, b, c) { const A = v3(...a), n = v3(...b).sub(A).cross(v3(...c).sub(A)).normalize(); for (const k of [1, -1]) O.tri(...[a, b, c].map(p => O.vert(p[0] + n.x * .003 * k, p[1] + n.y * .003 * k, p[2] + n.z * .003 * k, n.x * k, n.y * k, n.z * k, p[2], p[1], 0))); }

function belly(O, lo) {
  const slot = (x, y, w = .09, h = .020) => [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]].map(p => [...p, { c: h * .95, r: .003, d: .006 }]);
  O.use(M.skid).at([0, -.134, -.86], [Math.PI / 2, 0, 0], g => g.prism([[-.40, 0], [.40, 0], [.640, .34], [.660, 1.24], [.56, 1.34], [-.56, 1.34], [-.660, 1.24], [-.640, .34]], .006, { r: .002, c: .02, step: .5, holes: lo ? [] : [slot(0, .30), slot(0, .52), slot(0, .92), slot(0, 1.12), slot(-.44, .62, .05), slot(.44, .62, .05)] }));
  const W0 = .235; O.hexa([[-W0, .055, -2.395], [W0, .055, -2.395], [-W0, .061, -2.395], [W0, .061, -2.395], [-W0, -.132, -2.060], [W0, -.132, -2.060], [-W0, -.126, -2.060], [W0, -.126, -2.060]], .002); O.hexa([[-W0, -.136, -2.062], [W0, -.136, -2.062], [-W0, -.130, -2.062], [W0, -.130, -2.062], [-W0, -.142, -.850], [W0, -.142, -.850], [-W0, -.136, -.850], [W0, -.136, -.850]], .002);
  if (!lo) O.both(() => { for (const [x, z, y] of [[.20, -1.95, -.1375], [.20, -1.45, -.140], [.20, -1.0, -.1425], [.60, -.40, -.1405], [.62, .05, -.1405], [.60, .33, -.1405]]) O.use(M.zinc).at([x, y, z], [Math.PI, 0, 0], g => g.lathe([[.012, 0], [.011, .003], [0, .004]], 10)); for (let i = 0; i < 5; i++) { const t = .12 + i * .19; O.use(C.rawDk).bar([.05, .058 - .188 * t - .001, -2.395 + .333 * t - .003], [.19, .058 - .188 * t - .001, -2.395 + .333 * t - .003], .012, .004, .001); } });
}

// ---- dampers ---------------------------------------------------------------------------------------------------------------------
const frameOf = (p, T, E) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), E.clone().sub(T).normalize()), v3(1, 1, 1));
const eye = (O, r = .020, w = .034) => { O.use(M.zinc).cyl(r, w, 12, { axis: 'x' }); if (O.detail > .5) O.use(M.bush).cyl(r * .62, w + .014, 8, { axis: 'x' }); };
function coilover(O, h, s, cb, cr, lo, { b, rl, rad, coil, wire, n0, n1 }) {
  const T = v3(...mx(h.top, s)), E = v3(...mx(h.bot, s)), L = T.distanceTo(E);
  O.rigid(cb, () => { O.push(frameOf(T, T, E)); eye(O); O.use(C.body).lathe([[0, -b], [.016, -b], [rad * .80, -b + .004], [rad + .003, -b + .014], [rad + .003, -b + .038], [rad, -b + .042], [rad, -.060], [rad + .003, -.054], [rad + .003, -.030], [.018, -.016], [.012, -.010]], 18, { crease: 38, wear: .3 });
    O.use(C.clamp).lathe([[rad, -.112], [coil + .006, -.110], [coil + .009, -.104], [coil + .009, -.094], [coil - .010, -.088], [rad + .010, -.072], [rad, -.070]], 20, { crease: 30, wear: 1 }); if (!lo) for (let k = 0; k < 6; k++) O.use(C.raw).lathe([[rad, -.126 - k * .009], [rad + .002, -.1235 - k * .009], [rad, -.121 - k * .009]], 14); O.use(C.fitA).at([0, -.040, -rad], [Math.PI / 2, 0, 0], g => g.cyl(.009, .022, 8)); O.pop(); });
  O.rigid(cr, () => { O.push(frameOf(E, T, E)); eye(O); O.use(C.clamp).lathe([[.012, .014], [.030, .022], [coil, .042], [coil + .008, .050], [coil + .008, .060], [coil - .014, .064], [0, .066]], 20, { crease: 30, wear: 1 }); O.use(M.shockRod).lathe([[.0125, .03], [.0125, rl]], 12); O.pop(); });
  // two springs in series with a slider between them, both stretched from body to rod
  const y0 = -.112, y1 = -(L - .064), ym = y0 + (y1 - y0) * n0 / (n0 + n1); O.push(frameOf(T, T, E)); const w = y => (y0 - y) / (y0 - y1);
  for (const [a, e, turns, m] of [[y0, ym + .010, n0, C.rawDk], [ym - .010, y1, n1, M.spring]]) O.blend(cb, cr, null, wire, () => { O.use(m); const N = Math.round(turns * (lo ? 3 : 9)), p = [], tw = []; for (let k = 0; k <= N; k++) { const t = k / N, u = Math.min(t, 1 - t) * turns, g = u < .8 ? (t < .5 ? u * .012 : 1 - u * .012) : .0096 + (t - .8 / turns) / (1 - 1.6 / turns) * .9808, q = t * turns * 6.2832 * s, y = a + (e - a) * g, r = coil - .003 + .003 * Math.min(1, u); p.push(v3(r * Math.cos(q), y, r * Math.sin(q))); tw.push(w(y)); } O.tube(p, wire, { seg: lo ? 3 : 5, f: 0, w: u => { const q = Math.min(N, Math.max(0, u * N)), k = Math.floor(q); return tw[k] + (tw[Math.min(N, k + 1)] - tw[k]) * (q - k); } }); });
  const wm = w(ym); O.blend(cb, cr, () => wm, 0, () => O.use(C.fitA).lathe([[rad + .003, ym - .014], [rad + .006, ym - .012], [coil + .008, ym - .005], [coil + .008, ym + .005], [rad + .006, ym + .012], [rad + .003, ym + .014], [rad + .003, ym - .014]], 18, { crease: 30, wear: .5 })); O.pop();
}
// bypass damper: a fat body carrying outside oil tubes with adjusters, big rod below
function bypass(O, h, s, cb, arm, lo, { b, rl, rad, tubes }) {
  const T = v3(...mx(h.top, s)), E = v3(...mx(h.bot, s)), L = T.distanceTo(E);
  O.rigid(cb, () => { O.push(frameOf(T, T, E)); eye(O, .022, .036); O.use(C.body).lathe([[0, -b], [.018, -b], [rad * .72, -b + .003], [rad + .003, -b + .014], [rad + .003, -b + .046], [rad, -b + .050], [rad, -.074], [rad + .003, -.068], [rad + .003, -.036], [.020, -.018], [.012, -.010]], 20, { crease: 38, wear: .3 });
    for (const [a, y0, y1, up] of lo ? tubes.slice(0, 2) : tubes) { const c = Math.cos(a) * s, q = Math.sin(a), R = rad + .0125, p = (r, y) => [c * r, -y, q * r]; O.use(C.body).tube([p(rad - .004, y0), p(R, y0), p(R, y1), p(rad - .004, y1)], .0092, { seg: lo ? 6 : 8, f: .012, bend: 2 }); const y = up ? y0 : y1; O.use(up ? C.fitA : C.fitB).at(p(R, y), [0, Math.atan2(-q, c), 0], g => { g.at([.010, 0, 0], null, k => k.cyl(.0125, .026, 8, { axis: 'x' })); if (!lo) g.use(M.zinc).at([.028, 0, 0], null, k => k.cyl(.006, .014, 6, { axis: 'x' })); }); }
    if (!lo) for (const y of [.12, b - .10]) O.use(C.clamp).at([0, -y, 0], null, g => g.lathe([[rad, -.007], [rad + .003, -.006], [rad + .003, .006], [rad, .007]], 20)); O.use(C.fitA).at([-s * .02, -.050, -rad], [Math.PI / 2, 0, 0], g => g.cyl(.009, .024, 8)); O.pop(); });
  O.rigid(arm, () => { O.push(frameOf(E, T, E)); eye(O, .022, .036); O.use(C.clamp).lathe([[.014, .014], [.024, .024], [.026, .036], [.018, .048], [0, .050]], 12, { wear: 1 }); O.pop(); });
  const D = v3(0, -1, 0), a = v3(...E.toArray()), dir = E.clone().sub(T).normalize(), top = E.clone().addScaledVector(dir, -rl); O.blend(cb, arm, null, .0140, () => O.use(M.shockRod).tube([top, a.clone().addScaledVector(dir, -rl * .5), a.clone().addScaledVector(dir, -.030)], .0140, { seg: 12, f: 0, caps: false, w: t => t }));
}
// remote reservoir clamped to a tube, braided line to its damper
function can(O, p, d, len, hose, r = .031) { const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(...d).normalize()); O.push(new THREE.Matrix4().compose(v3(...p), q, v3(1, 1, 1))); O.use(C.can).lathe([[0, -len / 2], [r * .8, -len / 2], [r, -len / 2 + .008], [r, len / 2 - .010], [r * .8, len / 2], [0, len / 2]], 16, { crease: 35, wear: .4 }); O.use(C.clamp); for (const y of [-len * .25, len * .25]) O.at([0, y, 0], null, g => { g.lathe([[r, -.010], [r + .004, -.009], [r + .004, .009], [r, .010]], 14); }); O.use(C.fitA).at([0, len / 2 + .010, 0], null, g => g.cyl(.009, .022, 8)); O.pop(); if (hose && O.detail > .5) O.use(C.braid).tube(hose, .0058, { seg: 6, f: .05, bend: 3 }); }

const clevis = (O, x, y, z, h = .050, w = .0245, d = .024, up = 1) => { for (const k of [-w, w]) O.hexa([[x + k - .004, y - up * h, z - d * 1.5], [x + k + .004, y - up * h, z - d * 1.5], [x + k - .004, y + up * .026, z - d], [x + k + .004, y + up * .026, z - d], [x + k - .004, y - up * h, z + d * 1.5], [x + k + .004, y - up * h, z + d * 1.5], [x + k - .004, y + up * .026, z + d], [x + k + .004, y + up * .026, z + d]], .002); };
export const FD = { coil: { b: .470, rl: .497, rad: .0300, coil: .0540, wire: .0068, n0: 4, n1: 7 }, byp: { b: .470, rl: .455, rad: .0420, tubes: [[.3, .10, .36, 1], [1.5, .13, .30, 0], [2.6, .10, .25, 1]] } };
export const RD = { coil: { b: .640, rl: .640, rad: .0330, coil: .0600, wire: .0080, n0: 5, n1: 9 }, byp: { b: .640, rl: .625, rad: .0490, tubes: [[.2, .11, .52, 1], [1.15, .16, .42, 0], [2.1, .11, .34, 1], [3.05, .20, .47, 0]] } };

// ---- front end ---------------------------------------------------------------------------------------------------------------------
function front(O, lo) {
  const [px, py] = HP.loIn, bx = HP.loBall[0], by = HP.loBall[1], yl = x => py + (by - py) * (x - px) / (bx - px), [ux, uy] = HP.upIn, vx = HP.upBall[0], vy = HP.upBall[1], yu = x => uy + (vy - uy) * (x - ux) / (vx - ux);
  each(O, (i, s) => {
    // damper top clevises on the tower, bump stop, arm pivots on the rails
    O.use(C.rawDk); for (const z of [HP.coilF.top[2], HP.bypF.top[2]]) clevis(O, HP.coilF.top[0], HP.coilF.top[1], z, .052, .0245, .020, -1);
    O.at([.462, .185, ZF + .168], [0, 0, .10], g => { g.use(C.can).cyl(.025, .15, 14, { wear: .4 }); g.use(M.shockRod).at([0, -.085, 0], null, q => q.cyl(.012, .05, 10)); g.use(M.bush).at([0, -.115, 0], null, q => q.cyl(.024, .018, 12)); }); O.use(C.tube).bar([.365, .172, ZF + .168], [.462, .200, ZF + .168], .012, .06, .002);
    for (const [x, y, h] of [[px, py, HP.loHalf], [ux, uy, HP.upHalf]]) for (const e of [-1, 1]) { O.use(C.rawDk); for (const k of [-.036, .036]) O.hexa(X8(x - .030, x + .026, y - .030, y + .034, ZF + e * h + k - .0035, ZF + e * h + k + .0035), .003); if (!lo) O.use(M.zinc).at([x, y, ZF + e * h], null, g => g.cyl(.0095, .100, 8, { axis: 'z' })); }
    // boxed lower arm: one folded skin with a window, uniball at the tip, damper pockets
    O.rigid(BN.LA[i], () => { const q = [[px + .012, -.320], [.480, -.215], [.790, -.066], [.905, -.046], [.905, .046], [.790, .066], [.480, .215], [px + .012, .320]], S = (x, z, o) => o.set(x, yl(x) + .027 - .010 * Math.max(0, x - .70) / .2, z + ZF); O.use(C.arm).panel(q.map((p, k) => [...p, { c: .02 }]), S, { hint: [0, 1, 0], r: .006, d: .054, back: true, step: .3, maxLen: .5, holes: [[[px + .050, -.222], [px + .050, .222], [.468, .128], [.520, .060], [.520, -.060], [.468, -.128]].map(p => [...p, { c: .025, r: .005, d: .050 }])] });
      for (const e of [-1, 1]) { O.use(C.armDk).at([px, py, ZF + e * HP.loHalf], null, g => g.cyl(.029, .062, 14, { axis: 'z', wear: 1 })); if (!lo) O.use(M.bush).at([px, py, ZF + e * HP.loHalf], null, g => g.cyl(.017, .066, 10, { axis: 'z' })); }
      O.use(C.armDk).at([bx, by, ZF], null, g => { g.lathe([[0, -.027], [.030, -.027], [.034, -.022], [.034, .020], [.028, .026], [.018, .026]], 18, { wear: 1 }); }); O.rbox(bx - .032, by, ZF, .040, .036, .060, .006); O.use(M.zinc).at([bx, by + .026, ZF], null, g => g.lathe([[.017, 0], [.012, .006], [0, .008]], 12));
      O.use(C.arm); for (const z of [HP.coilF.bot[2], HP.bypF.bot[2]]) clevis(O, HP.coilF.bot[0], HP.coilF.bot[1], z, .044); O.use(C.armDk).rbox(HP.arbF.q[0], yl(.5) + .042, HP.arbF.q[2], .012, .050, .036, .003);
      if (!lo) for (const z of [-1, 1]) for (let k = 0; k < 4; k++) { const x = .36 + k * .15, w = .318 - (x - px) * .395; O.use(C.rawDk).at([x, yl(x) + .0275, ZF + z * w], null, g => g.cyl(.006, .003, 6)); } });
    // tubular upper arm, open in the middle for the dampers
    O.rigid(BN.UA[i], () => { O.use(C.arm); for (const e of [-1, 1]) { O.tube([[ux + .015, uy, ZF + e * HP.upHalf], [.480, yu(.48), ZF + e * .262], [vx - .050, vy, ZF + e * .022]], .0175, { seg: 10, f: .10 }); O.use(C.armDk).at([ux, uy, ZF + e * HP.upHalf], null, g => g.cyl(.026, .058, 14, { axis: 'z', wear: 1 })); if (!lo) O.use(M.bush).at([ux, uy, ZF + e * HP.upHalf], null, g => g.cyl(.015, .064, 10, { axis: 'z' })); O.use(C.arm); } O.tube([[.475, yu(.475), ZF - .262], [.475, yu(.475), ZF + .262]], .0125, { seg: 8 });
      O.use(C.armDk).rbox(vx - .046, vy, ZF, .058, .034, .070, .008); O.at([vx, vy, ZF], null, g => g.lathe([[.016, -.024], [.029, -.022], [.030, .018], [.026, .023], [0, .023]], 18, { wear: 1 })); });
    knuckle(O, i, lo);
    // brake line, limit strap
    O.blend(0, BN.KN[i], null, .0060, () => O.use(C.braid).tube([[.375, .185, ZF - .27], [.470, .130, ZF - .30], [.660, .060, ZF - .24], [.860, .005, ZF - .090]], .0060, { seg: 6, f: .10, w: t => t * t * (3 - 2 * t) })); O.blend(0, BN.LA[i], null, .010, () => O.use(C.strap).tube([[.380, .150, ZF + .225], [.455, .02, ZF + .250], [.500, yl(.5) + .03, ZF + .165]], .010, { seg: 5, f: .08, w: t => t }));
    // anti-roll bar lever and drop link
    const g = HP.arbF, tz = g.z + g.r; O.rigid(BN.ARF[i], () => { O.use(C.arm).hexa([[g.x - .009, g.y - .028, g.z - .024], [g.x + .009, g.y - .028, g.z - .024], [g.x - .009, g.y + .028, g.z - .024], [g.x + .009, g.y + .028, g.z - .024], [g.x - .007, g.y - .012, tz + .016], [g.x + .007, g.y - .012, tz + .016], [g.x - .007, g.y + .012, tz + .016], [g.x + .007, g.y + .012, tz + .016]], .004); O.use(M.cast).at([g.x + .014, g.y, tz], null, q => q.cyl(.0135, .020, 10, { axis: 'x' })); });
    O.use(C.rawDk).at([g.x - .085, g.y, g.z], null, q => q.cyl(.030, .045, 14, { axis: 'x' })); O.bar([.300, .185, -2.115], [g.x - .085, g.y - .02, g.z], .012, .045, .002);
    O.blend(BN.ARF[i], BN.LA[i], null, .0085, () => O.use(M.zinc).tube([[g.x + .014, g.y, tz], [g.x + .008, (g.y + g.q[1]) / 2, (tz + g.q[2]) / 2], [g.x, g.q[1] + .012, g.q[2]]], .0085, { seg: 7, f: 0, w: t => t }));
  });
  O.use(C.raw).tube([[-HP.arbF.x, HP.arbF.y, HP.arbF.z], [HP.arbF.x, HP.arbF.y, HP.arbF.z]], .017, { seg: 12 });
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; coilover(O, HP.coilF, s, BN.CB[i], BN.CR[i], lo, FD.coil); bypass(O, HP.bypF, s, BN.BP[i], BN.LA[i], lo, FD.byp); can(O, [s * .408, .47, -1.835], [.18 * s, 1, .22], .21, [[s * .43, .585, -1.80], [s * .45, .63, -1.76], [s * .488, .620, HP.bypF.top[2] - .045]]); can(O, [s * .408, .47, -1.315], [.18 * s, 1, -.22], .21, [[s * .43, .585, -1.35], [s * .45, .63, -1.39], [s * .488, .625, HP.coilF.top[2] + .035]], .026); }
}
function knuckle(O, i, lo) {
  const x0 = HT - .122, b0 = HP.loBall, b1 = HP.upBall; O.rigid(BN.KN[i], () => { O.use(C.arm);
    O.hexa([[x0 + .006, b0[1] - .020, ZF - .040], [x0 + .040, b0[1] - .010, ZF - .034], [x0 + .006, b1[1] + .024, ZF - .038], [x0 + .040, b1[1] + .010, ZF - .030], [x0 + .006, b0[1] - .020, ZF + .040], [x0 + .040, b0[1] - .010, ZF + .034], [x0 + .006, b1[1] + .024, ZF + .038], [x0 + .040, b1[1] + .010, ZF + .030]], .007);   // fabricated upright
    for (const [b, k] of [[b0, 1], [b1, .86]]) for (const e of [-1, 1]) O.hexa([[b[0] - .030 * k, b[1] + e * .036 - .007, ZF - .028 * k], [x0 + .010, b[1] + e * .036 - .007, ZF - .038], [b[0] - .030 * k, b[1] + e * .036 + .007, ZF - .028 * k], [x0 + .010, b[1] + e * .036 + .007, ZF - .038], [b[0] - .030 * k, b[1] + e * .036 - .007, ZF + .028 * k], [x0 + .010, b[1] + e * .036 - .007, ZF + .038], [b[0] - .030 * k, b[1] + e * .036 + .007, ZF + .028 * k], [x0 + .010, b[1] + e * .036 + .007, ZF + .038]], .004);
    O.use(M.zinc); for (const b of [b0, b1]) O.at([b[0], b[1], ZF], null, g => { g.cyl(.010, .100, 8); g.at([0, .048, 0], null, q => q.cyl(.0165, .010, 6)); g.at([0, -.048, 0], null, q => q.cyl(.0165, .010, 6)); });
    O.use(C.armDk).at([x0 + .030, Y, ZF], null, g => g.lathe([[.060, -.030], [.072, -.018], [.072, .014], [.050, .022], [.046, .086], [0, .090]], 20, { axis: 'x', wear: .6 }));
    const t = HP.tieK; O.use(C.arm).hexa([[x0 + .004, Y - .022, ZF - .034], [x0 + .036, Y - .022, ZF - .030], [x0 + .004, Y + .040, ZF - .034], [x0 + .036, Y + .040, ZF - .030], [t[0] - .018, t[1] - .024, t[2] - .012], [t[0] + .018, t[1] - .024, t[2] - .016], [t[0] - .018, t[1] - .008, t[2] - .012], [t[0] + .018, t[1] - .008, t[2] - .016]], .005);
    caliper(O, HT - .062, Y, ZF, 1); if (!lo) for (let k = 0; k < 5; k++) { const a = k * 1.2566; O.use(M.zinc).bolt([x0 + .001, Y + .048 * Math.cos(a), ZF + .048 * Math.sin(a)], [-1, 0, 0], .0055); } });
}

function steering(O, lo) {
  const [rx, ry, z] = HP.tieR; O.use(C.raw).at([0, ry, z], null, g => { g.lathe([[.020, -.236], [.034, -.232], [.034, -.196], [.029, -.190], [.029, .190], [.034, .196], [.034, .232], [.020, .236]], 18, { axis: 'x', crease: 40, wear: .3 }); }); O.use(C.rawDk); for (const x of [-.215, .215]) O.bar([x, ry, z], [x * 1.15, .15, -1.905], .045, .012, .002);
  O.use(C.can).at([.10, ry + .075, z + .010], [0, 0, 1.2], g => { g.cyl(.030, .085, 14, { wear: .5 }); }); O.use(C.braid).tube([[.12, ry + .10, z], [.16, .16, z + .05], [.10, .22, -1.50], [.12, .24, -1.25]], .0075, { seg: 6, f: .06 }); O.tube([[-.17, ry + .03, z], [-.17, .12, z + .06], [-.02, .19, -1.55], [.08, .22, -1.25]], .0075, { seg: 6, f: .06 });
  O.use(M.link).tube([[-.02, ry + .02, z + .02], [-.20, .20, -1.50], [-.36, .42, -.95], [-.36, .600, -.560]], .0105, { seg: 7, f: .04 }); for (const p of [[-.20, .20, -1.50], [-.36, .42, -.95]]) O.use(M.cast).at(p, null, g => g.cyl(.019, .040, 8, { axis: 'z' }));
  O.rigid(BN.RACK, () => { O.use(M.shockRod).at([0, ry, z], null, g => g.cyl(.0165, rx * 2 - .02, 14, { axis: 'x' })); O.use(M.cast); for (const s of [-1, 1]) O.at([s * rx, ry, z], null, g => { g.cyl(.024, .036, 12, { axis: 'z', wear: 1 }); g.rbox(-s * .020, 0, 0, .030, .034, .030, .005); }); });
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, A = v3(s * rx, ry, z), E = v3(s * HP.tieK[0], HP.tieK[1], HP.tieK[2]), P = t => A.clone().lerp(E, t), bar = (m, a, b, r) => O.blend(BN.RACK, BN.KN[i], null, r, () => O.use(m).tube([P(a), P((a + b) / 2), P(b)], r, { seg: 10, f: 0, w: t => a + (b - a) * t })); bar(C.arm, .07, .93, .0165); bar(M.zinc, .03, .10, .0125); bar(M.zinc, .90, .97, .0125); bar(C.rawDk, .10, .135, .0195); bar(C.rawDk, .865, .90, .0195); O.rigid(BN.KN[i], () => O.at([E.x, E.y, E.z], null, g => { g.use(M.cast).cyl(.021, .026, 12, { wear: 1 }); g.use(M.zinc).cyl(.0085, .066, 8); })); }
}

// ---- rear end ---------------------------------------------------------------------------------------------------------------------------
function rear(O, lo) {
  const P = HP.armP, A = HP.armA;
  axle(O, lo);
  each(O, (i, s) => {
    O.use(C.rawDk); for (const z of [HP.coilR.top[2], HP.bypR.top[2]]) clevis(O, HP.coilR.top[0], HP.coilR.top[1], z, .058, .0245, .022, -1); for (const k of [-.056, .056]) O.hexa(X8(P[0] + k - .005, P[0] + k + .005, P[1] - .056, P[1] + .040, P[2] - .055, P[2] + .036), .003); if (!lo) O.use(M.zinc).at(P, null, g => g.cyl(.012, .150, 8, { axis: 'x' })); O.use(C.tube).bar([.690, -.095, .36], [.760, -.095, .36], .05, .014, .002);
    // boxed trailing arm: deep where the dampers push on it, lightening windows, wear plate under the belly of the arm
    O.rigid(BN.TA[i], () => { const w = .043, q = [[P[2] - .026, P[1] - .030], [P[2] + .16, P[1] - .062], [1.02, -.150], [A[2] - .06, -.160], [A[2] + .012, A[1] - .034], [A[2] + .034, A[1] + .004], [A[2] + .010, A[1] + .034], [1.350, -.034], [1.200, -.022], [.900, -.024], [P[2] + .12, P[1] + .030], [P[2] - .020, P[1] + .030]], hole = (z, y, r, e) => ring(lo ? 8 : 14, -z, y, r, e, { r: .004, d: .010 });
      O.at([P[0] + w, 0, 0], [0, Math.PI / 2, 0], g => g.use(C.arm).prism(q.map(p => [-p[0], p[1]]), w * 2, { r: .006, c: .018, step: .3, holes: lo ? [] : [hole(.660, -.062, .055, .018), hole(.850, -.078, .060, .026), hole(1.300, -.092, .044, .026)] }));
      if (!lo) for (const [z, y, r, e] of [[.660, -.062, .055, .018], [.850, -.078, .060, .026], [1.300, -.092, .044, .026]]) O.use(C.rawDk).at([P[0] + w - .009, y, z], [0, Math.PI / 2, 0], g => g.lathe([[1, 0], [0, .0004]], 14, { axis: 'z' }), [r * 1.02, e * 1.02, 1]);
      O.use(C.armDk); O.at(P, null, g => g.cyl(.036, .092, 16, { axis: 'x', wear: 1 })); if (!lo) O.use(M.bush).at(P, null, g => g.cyl(.022, .100, 12, { axis: 'x' })); O.use(C.armDk).at(A, null, g => g.cyl(.036, .092, 16, { axis: 'x', wear: 1 })); if (!lo) O.use(M.bush).at(A, null, g => g.cyl(.022, .100, 12, { axis: 'x' }));
      O.use(C.arm); for (const h of [HP.coilR, HP.bypR]) { const [x, y, z] = h.bot; for (const k of [-.026, .026]) O.hexa(X8(x + k - .004, x + k + .004, -.040, y + .030, z - .034, z + .034), .004); } O.use(M.skid).hexa([[P[0] - .038, -.156, 1.03], [P[0] + .038, -.156, 1.03], [P[0] - .038, -.149, 1.03], [P[0] + .038, -.149, 1.03], [P[0] - .038, -.166, A[2] - .07], [P[0] + .038, -.166, A[2] - .07], [P[0] - .038, -.159, A[2] - .07], [P[0] + .038, -.159, A[2] - .07]], .002);
      O.use(C.armDk).rbox(HP.arbR.q[0] + .014, HP.arbR.q[1] - .010, HP.arbR.q[2], .030, .040, .040, .003); });
    // upper link, limit strap, brake line, bump stop
    const a = HP.upLinkF, e = HP.upLinkA; link(O, s, B.AXR, a, e, .0235, C.arm); O.use(C.rawDk); for (const k of [-.036, .036]) O.hexa(X8(a[0] + k - .004, a[0] + k + .004, a[1] - .034, a[1] + .040, a[2] - .060, a[2] + .032), .003);
    O.blend(0, B.AXR, null, .012, () => O.use(C.strap).tube([[.500, .520, 1.455], [.515, .20, 1.40], [.520, Y + .075, ZR - .01]], .012, { seg: 5, f: .10, w: t => t })); O.blend(0, B.AXR, null, .0062, () => O.use(C.braid).tube([[.360, .515, 1.42], [.30, .36, 1.42], [.26, .10, 1.46], [.300, Y + .075, ZR - .035]], .0062, { seg: 6, f: .10, w: t => t * t * (3 - 2 * t) }));
    O.at([.540, .455, ZR], null, g => { g.use(C.can).cyl(.028, .13, 14, { wear: .4 }); g.use(M.shockRod).at([0, -.078, 0], null, q => q.cyl(.013, .05, 10)); g.use(M.bush).at([0, -.108, 0], null, q => q.cyl(.027, .018, 12)); }); O.use(C.tube).tube([[.352, .535, ZR], [.540, .530, ZR], [.632, .755, 1.800]], R2, { seg: 9, f: .05 });
    const g = HP.arbR, tz = g.z + g.r; O.rigid(BN.ARR[i], () => { O.use(C.arm).hexa([[g.x - .010, g.y - .030, g.z - .026], [g.x + .010, g.y - .030, g.z - .026], [g.x - .010, g.y + .030, g.z - .026], [g.x + .010, g.y + .030, g.z - .026], [g.x - .008, g.y - .013, tz + .018], [g.x + .008, g.y - .013, tz + .018], [g.x - .008, g.y + .013, tz + .018], [g.x + .008, g.y + .013, tz + .018]], .004); O.use(M.cast).at([g.x + .012, g.y, tz], null, q => q.cyl(.0145, .022, 10, { axis: 'x' })); });
    O.use(C.rawDk).at([g.x - .070, g.y, g.z], null, q => q.cyl(.032, .045, 14, { axis: 'x' })); O.use(C.tube).tube([[g.x - .070, g.y - .02, g.z], [.560, -.010, .690]], .015, { seg: 7 }); O.blend(BN.ARR[i], BN.TA[i], null, .0095, () => O.use(M.zinc).tube([[g.x + .012, g.y, tz], [g.x + .008, (g.y + g.q[1]) / 2, (tz + g.q[2]) / 2], [g.x + .002, g.q[1], g.q[2]]], .0095, { seg: 7, f: 0, w: t => t }));
  });
  O.use(C.raw).tube([[-HP.arbR.x, HP.arbR.y, HP.arbR.z], [HP.arbR.x, HP.arbR.y, HP.arbR.z]], .019, { seg: 12 });
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, j = i + 2; coilover(O, HP.coilR, s, BN.CB[j], BN.CR[j], lo, RD.coil); bypass(O, HP.bypR, s, BN.BP[j], BN.TA[i], lo, RD.byp);
    can(O, [s * .655, .985, 1.345], [0, -.42, 1], .27, [[s * .655, 1.045, 1.215], [s * .650, 1.090, 1.17], [s * .620, 1.00, HP.bypR.top[2] - .03]], .034); can(O, [s * .545, 1.020, 1.330], [0, -.42, 1], .23, [[s * .545, 1.070, 1.215], [s * .555, 1.15, 1.10], [s * .575, 1.13, .99], [s * .60, .985, HP.coilR.top[2] + .025]], .028); }
}
function link(O, s, b, a, e, r, m) { const P = v3(...a), Q = v3(...e), at = t => P.clone().lerp(Q, t); O.blend(0, b, null, r, () => O.use(m).tube([.05, .3, .5, .7, .95].map(at), r, { seg: 10, f: 0, w: t => .05 + .9 * t })); O.blend(0, b, null, r * .72, () => { O.use(M.zinc).tube([at(.015), at(.06)], r * .72, { seg: 8, f: 0, w: t => .015 + .045 * t }); O.tube([at(.94), at(.985)], r * .72, { seg: 8, f: 0, w: t => .94 + .045 * t }); }); for (const [bn, p] of [[0, a], [b, e]]) O.rigid(bn, () => O.at(p, null, g => { g.use(M.cast).cyl(r + .011, .044, 14, { axis: 'x', wear: 1 }); if (O.detail < .5) return; g.use(M.bush).cyl(r + .001, .060, 10, { axis: 'x' }); g.use(M.zinc).cyl(.010, .088, 8, { axis: 'x' }); })); }

function axle(O, lo) {
  const E = HT - .135, A = HP.armA, U = HP.upLinkA; O.rigid(B.AXR, () => {
    O.at([0, Y, ZR], null, g => {
      g.use(C.armDk); for (const s of [-1, 1]) g.at([0, 0, 0], s < 0 ? [0, Math.PI, 0] : null, q => q.lathe([[.150, .02], [.148, .090], [.110, .155], [.068, .205], [.056, .235], [.056, E]], 20, { axis: 'x', crease: 30, wear: .4 }));      // fabricated housing flares into the tubes
      // third member with ribs and pinion snout, inspection cover behind
      g.use(M.cast).at([0, 0, 0], [-Math.PI / 2, 0, 0], q => { q.lathe([[.152, .040], [.156, .060], [.150, .085], [.118, .130], [.082, .165], [.062, .195], [.058, .235], [.064, .245], [.064, .262], [.040, .268]], 22, { crease: 42 }); if (!lo) for (let i = 0; i < 12; i++) { const a = i * .5236; q.bolt([.143 * Math.cos(a), .078, .143 * Math.sin(a)], [Math.cos(a) * .15, 1, Math.sin(a) * .15], .0062); } for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3; q.hexa([[.060, .09, -.005], [.134, .09, -.005], [.054, .215, -.003], [.066, .215, -.003], [.060, .09, .005], [.134, .09, .005], [.054, .215, .003], [.066, .215, .003]].map(p => [p[0] * Math.cos(a) - p[2] * Math.sin(a), p[1], p[0] * Math.sin(a) + p[2] * Math.cos(a)]), .002); } });
      g.use(C.raw).lathe([[.150, .070], [.148, .092], [.120, .104], [.05, .110], [0, .111]], 26, { axis: 'z', crease: 30, wear: .5 }); if (!lo) for (let i = 0; i < 10; i++) { const a = i * .6283 + .3; g.use(M.zinc).bolt([.134 * Math.cos(a), .134 * Math.sin(a), .098], [0, 0, 1], .006); } g.use(C.fitB).at([0, .070, .112], [Math.PI / 2, 0, 0], q => q.cyl(.014, .014, 8));
      g.use(C.armDk); for (const s of [-1, 1]) g.hexa(s > 0 ? [[.10, .05, -.020], [.62, .050, -.016], [.10, .165, -.014], [.54, .078, -.012], [.10, .05, .020], [.62, .050, .016], [.10, .165, .014], [.54, .078, .012]] : [[-.62, .050, -.016], [-.10, .05, -.020], [-.54, .078, -.012], [-.10, .165, -.014], [-.62, .050, .016], [-.10, .05, .020], [-.54, .078, .012], [-.10, .165, .014]], .004);
      g.use(M.skid).hexa([[-.10, -.160, -.13], [.10, -.160, -.13], [-.10, -.153, -.13], [.10, -.153, -.13], [-.10, -.160, .11], [.10, -.160, .11], [-.10, -.153, .11], [.10, -.153, .11]], .002); g.use(C.rawDk); for (const x of [-.09, .09]) g.hexa(X8(x - .005, x + .005, -.156, -.10, -.09, .09), .002);
      g.use(M.brass).tube([[-.28, .068, -.02], [-.60, .062, -.02], [-.84, .058, -.01], [-.90, .03, -.08]], .0038, { seg: 5, f: .04 }); g.tube([[.28, .068, -.02], [.60, .062, -.02], [.84, .058, -.01], [.90, .03, -.08]], .0038, { seg: 5, f: .04 });
    });
    O.both(() => { O.use(C.armDk); for (const k of [-.036, .036]) { O.hexa(X8(U[0] + k - .004, U[0] + k + .004, Y + .10, U[1] + .028, U[2] - .036, U[2] + .036), .003); }
      for (const k of [-.055, .055]) O.hexa([[A[0] + k - .005, A[1] - .040, A[2] - .040], [A[0] + k + .005, A[1] - .040, A[2] - .040], [A[0] + k - .005, A[1] + .040, A[2] - .040], [A[0] + k + .005, A[1] + .040, A[2] - .040], [A[0] + k - .005, Y - .066, ZR + .02], [A[0] + k + .005, Y - .066, ZR + .02], [A[0] + k - .005, Y + .066, ZR + .02], [A[0] + k + .005, Y + .066, ZR + .02]], .003); O.use(M.zinc).at(A, null, g => g.cyl(.012, .146, 8, { axis: 'x' }));
      O.use(C.armDk).rbox(.540, Y + .062, ZR, .080, .012, .080, .003); O.use(M.cast).at([E, Y, ZR], null, g => g.lathe([[.056, -.05], [.078, -.034], [.092, -.024], [.092, .004], [.060, .014], [.056, .080], [0, .086]], 20, { axis: 'x' })); caliper(O, HT - .062, Y, ZR, -1); });
  });
}

function driveline(O, lo) {
  race8(O, lo); O.at([0, -.022, .275], null, () => gearbox(O, lo));
  // propshaft
  const yoke = (z, d, turn) => O.at([0, 0, z], [0, 0, turn], g => { g.use(M.cast).lathe([[0, -.013], [.032, -.013], [.032, .013], [0, .013]], 12, { axis: 'z' }); for (const q of [-1, 1]) g.hexa([[q * .036 - .008, -.021, 0], [q * .036 + .008, -.021, 0], [q * .036 - .008, .021, 0], [q * .036 + .008, .021, 0], [q * .036 - .008, -.016, d * .055], [q * .036 + .008, -.016, d * .055], [q * .036 - .008, .016, d * .055], [q * .036 + .008, .016, d * .055]], .004); }), spider = () => O.use(M.zinc).at([0, 0, 0], null, g => { g.cyl(.0125, .088, 8, { axis: 'x' }); g.cyl(.0125, .088, 8, { axis: 'y' }); });
  const A = v3(...HP.tcR), E = v3(...HP.pinR), L = A.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), E.clone().sub(A).normalize());
  O.rigid(B.DSR, () => { O.push(new THREE.Matrix4().compose(A, q, v3(1, 1, 1))); O.use(C.raw).lathe([[0, .055], [.030, .055], [.046, .080], [.046, L * .70], [.034, L * .72], [.030, L * .74], [.030, L - .10], [.036, L - .085], [.036, L - .055], [0, L - .055]], 18, { axis: 'z', wear: .4 }); O.use(M.bush).lathe([[.031, L * .74], [.037, L * .746], [.032, L * .756], [.037, L * .766], [.032, L * .776], [.037, L * .786], [.031, L * .80]], 12, { axis: 'z' }); yoke(.055, -1, 0); yoke(L - .055, 1, 0); spider(); O.at([0, 0, L], null, spider); O.use(M.zinc).rbox(.044, 0, L * .3, .012, .03, .04, .002); O.pop(); });
  O.rigid(B.PNR, () => O.at(HP.pinR, null, () => { yoke(.055, -1, Math.PI / 2); O.use(M.cast).at([0, 0, .070], null, g => g.cyl(.052, .016, 16, { axis: 'z' })); })); O.rigid(B.TCR, () => O.at(HP.tcR, null, () => yoke(-.055, 1, Math.PI / 2)));
  O.use(C.rawDk).tube([[-.10, -.09, .78], [-.10, .24, .80], [.10, .24, .80], [.10, -.09, .78]], .014, { seg: 8, f: .05 });       // safety loop round the shaft
  // two straight-through pipes outside the gearbox, over the axle, out beside the spares
  O.both(() => { O.use(C.header).tube([[.275, -.030, -.660], [.330, -.062, -.500], [.500, -.066, -.300], [.505, -.066, .560], [.500, .020, .800], [.470, .420, 1.060], [.440, .475, 1.300]], .036, { seg: 10, f: .12, bend: 4 }); O.at([.440, .478, 1.560], null, g => { g.use(C.raw).lathe([[.036, -.27], [.056, -.250], [.060, -.235], [.060, .235], [.056, .250], [.036, .27]], 18, { axis: 'z', crease: 28, wear: .4 }); g.use(C.clamp); for (const z of [-.16, .16]) g.at([0, 0, z], null, k => k.lathe([[.060, -.010], [.0635, -.008], [.0635, .008], [.060, .010]], 16, { axis: 'z' })); });
    O.use(C.header).tube([[.440, .478, 1.820], [.440, .490, 1.95], [.485, .580, 2.180], [.492, .628, 2.330]], .036, { seg: 12, f: .10, caps: false }); O.at([.492, .628, 2.330], [-.32, .04, 0], g => { g.lathe([[.036, -.010], [.040, 0], [.040, .022], [.034, .023], [.033, .002]], 16, { axis: 'z' }); g.use(M.voidBlack).lathe([[.034, .004], [0, .0041]], 14, { axis: 'z' }); }); });
}

// All-alloy race V8: billet covers, eight header pipes, front-mounted dry sump and alternator drives, carbon plenum fed by the cowl scoop
function race8(O, lo) {
  const z0 = -.915; O.use(M.engine).rbox(0, .125, z0, .30, .24, .60, .02); O.use(M.castAlu).hexa([[-.13, -.045, z0 - .30], [.13, -.045, z0 - .30], [-.17, .02, z0 - .30], [.17, .02, z0 - .30], [-.13, -.045, z0 + .28], [.13, -.045, z0 + .28], [-.17, .02, z0 + .28], [.17, .02, z0 + .28]], .010);
  for (const s of [-1, 1]) { O.at([s * .182, .275, z0], [0, 0, -s * .785], g => { g.use(M.castAlu).rbox(0, -.035, 0, .165, .16, .58, .010); g.use(C.carbon).rbox(0, .062, 0, .142, .064, .585, .018); g.use(C.raw).rbox(0, .096, 0, .050, .008, .50, .003); if (!lo) for (const z of [-.24, -.08, .08, .24]) for (const x of [-.060, .060]) g.use(M.zinc).bolt([x, .092, z], [0, 1, 0], .0045); });
    O.use(C.header); for (let i = 0; i < 4; i += lo ? 2 : 1) { const z = z0 - .215 + i * .143; O.tube([[s * .272, .185, z], [s * .352, .150, z + .02], [s * .345, .03, z0 + .08 + i * .036], [s * .275, -.030, -.660]], .0225, { seg: lo ? 5 : 8, f: .07, bend: 3 }); } O.at([s * .275, -.030, -.660], [0, -s * .3, 0], g => g.lathe([[.044, -.05], [.046, .0], [.038, .05]], 14, { axis: 'z' })); }
  O.use(C.carbon).hexa([[-.13, .375, z0 - .28], [.13, .375, z0 - .28], [-.17, .52, z0 - .25], [.17, .52, z0 - .25], [-.13, .375, z0 + .22], [.13, .375, z0 + .22], [-.17, .52, z0 + .20], [.17, .52, z0 + .20]], .022); O.use(C.raw); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) O.tube([[s * .15, .43, z0 - .215 + i * .143], [s * .115, .335, z0 - .215 + i * .143]], .028, { seg: 9 }); O.use(C.carbon).hexa([[-.15, .52, z0 - .06], [.15, .52, z0 - .06], [-.18, .80, z0 - .02], [.18, .80, z0 - .02], [-.15, .52, z0 + .16], [.15, .52, z0 + .16], [-.18, .80, z0 + .20], [.18, .80, z0 + .20]], .014);
  if (!lo) O.at([0, .16, z0 - .335], null, g => { g.use(M.zinc).lathe([[.072, -.012], [.078, -.010], [.078, .010], [.072, .012]], 20, { axis: 'z' }); for (const [x, y, r, m] of [[-.17, -.06, .046, C.raw], [.16, .10, .042, C.raw], [-.12, .19, .040, C.can]]) { g.use(m).at([x, y, .055], null, q => q.cyl(r + .010, .11, 14, { axis: 'z' })); g.use(M.zinc).at([x, y, 0], null, q => q.cyl(r, .020, 14, { axis: 'z' })); } g.use(M.rubber).tube([[.078, 0, 0], [.202, .100, 0], [.150, .142, 0], [-.12, .230, 0], [-.162, .19, 0], [-.216, -.06, 0], [-.16, -.106, 0], [0, -.078, 0]], .0060, { seg: 5, f: .04, closed: true }); });
  if (!lo) O.use(M.hose).tube([[-.14, .34, z0 - .33], [-.30, .30, z0 - .20], [-.545, .02, -.62], [-.590, -.050, -.30], [-.590, -.050, .50], [-.52, .30, .72], [-.40, .74, .80]], .020, { seg: 8, f: .12 }); O.tube([[.14, .06, z0 - .33], [.30, .12, z0 - .30], [.560, -.01, -.62], [.595, -.050, -.30], [.595, -.050, .50], [.52, .30, .72], [.40, 1.12, .84]], .020, { seg: 8, f: .12 });
}
