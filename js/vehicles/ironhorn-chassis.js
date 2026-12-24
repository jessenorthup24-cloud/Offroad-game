// Ironhorn running gear: channel frame, portal axles with drop boxes, torque tubes, long coils, transverse links, steering, driveline, tanks.
// Authored at static ride height. Geo.blend stretches springs, tubes and hoses between frame and axle so they never leave their brackets.
import * as THREE from 'three';
import { v3 } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { SPEC } from './ironhorn-spec.js';
import { X } from './ironhorn-body.js';

const Y = SPEC.restHubY, YA = Y + SPEC.tune.portal, ZF = SPEC.frontZ, ZR = SPEC.rearZ, PX = .13;   // hub line, axle line, differential offset (front)
const SX = .55, XB = .655;                                                                       // coil centre, inboard face of the portal boxes
export const KINGPIN = .79;
export const HARD = {
  shock: [-1, 1].map(s => ({ top: [s * .455, .235, ZF + .30], bot: [s * .560, YA - .01, ZF + .155] })).concat([-1, 1].map(s => ({ top: [s * .455, .200, ZR - .30], bot: [s * .560, YA - .01, ZR - .155] }))),
  pinF: [PX, YA, ZF + .30], pinR: [0, YA, ZR - .30], tcF: [PX, -.215, -.605], tcR: [0, -.215, .235],
  pitman: [-.465, -.065, -2.03], pitArm: [-.465, -.265, -1.965],
};

export function buildChassis(O) {
  const lo = O.detail < .7, sym = fn => O.both(fn);
  frame(O, sym, lo); axles(O, sym, lo); suspension(O, sym, lo); steering(O, sym, lo); driveline(O, sym, lo); tanks(O, sym, lo);
}

function frame(O, sym, lo) {
  sym(() => {
    // C-channel rails: web and two flanges, fish-plated over the axles
    O.use(M.frame).rbox(.402, -.080, .03, .010, .160, 4.74, .002); O.rbox(.371, -.005, .03, .070, .010, 4.74, .002); O.rbox(.371, -.155, .03, .070, .010, 4.74, .002);
    for (const z of [ZF, ZR]) O.rbox(.4105, -.080, z, .008, .130, .86, .002);
    if (!lo) { for (let i = 0; i < 15; i++) O.use(M.voidBlack).at([.4075, -.080, -2.15 + i * .31], [0, 0, -Math.PI / 2], g => g.lathe([[.018, 0], [0, .0002]], 10)); for (const z of [ZF, ZR]) for (const d of [-.38, -.25, .25, .38]) for (const y of [-.120, -.040]) O.use(M.zinc).bolt([.4145, y, z + d], [1, 0, 0], .008); }
    // spring towers reaching over the axle, bump stops
    for (const z of [ZF, ZR]) { const t = z < 0 ? .150 : .130; O.use(M.frame); for (const d of [-1, 1]) O.hexa([[.405, -.150, z + d * .130 - .005], [.440, -.150, z + d * .130 - .005], [.405, t + .02, z + d * .095 - .005], [.640, t, z + d * .085 - .005], [.405, -.150, z + d * .130 + .005], [.440, -.150, z + d * .130 + .005], [.405, t + .02, z + d * .095 + .005], [.640, t, z + d * .085 + .005]], .002); O.rbox(.525, t + .008, z, .240, .012, .200, .004); O.at([SX, t - .004, z], null, g => g.lathe([[.034, -.05], [.040, -.012], [.100, -.008], [.100, .004]], 20));
      O.rbox(.43, -.150, z, .070, .030, .110, .004); O.use(M.bush).at([.445, -.165, z], null, g => g.lathe([[0, -.060], [.018, -.056], [.028, -.034], [.022, -.024], [.036, -.004], [.036, .01]], 12)); }
    // shock brackets
    O.use(M.frame); for (const h of [HARD.shock[1], HARD.shock[3]]) { const [x, y, z] = h.top; for (const d of [-.030, .030]) O.hexa([[.405, .0, z - .055], [.413, .0, z - .055], [x + d - .004, y + .03, z - .025], [x + d + .004, y + .03, z - .025], [.405, .0, z + .055], [.413, .0, z + .055], [x + d - .004, y + .03, z + .025], [x + d + .004, y + .03, z + .025]], .001); }
  });
  O.use(M.frame); for (const [z, y, r] of [[-2.20, -.08, .045], [-1.00, -.095, .042], [.72, -.080, .048], [2.05, -.080, .048]]) { O.tube([[-.40, y, z], [.40, y, z]], r, { seg: 12 }); for (const s of [-1, 1]) O.at([s * .395, y, z], null, g => g.cyl(r + .022, .016, 14, { axis: 'x', wear: 1 })); }
  O.rbox(0, -.08, 2.38, .80, .15, .03, .004);
}

// portal gear case: two gear circles joined by a cast waist, ribs and a bolted cover. Local x from inboard to outboard
function box(O, x0, x1, lo) {
  const o = [], n = lo ? 6 : 12, ra = .108, rb = .124, H = YA - Y; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; o.push([Math.cos(a) * ra, H + Math.sin(a) * ra]); } o.push([-.098, H * .5]); for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; o.push([Math.cos(a) * rb, Math.sin(a) * rb]); } o.push([.098, H * .5]);
  O.use(X.hub).at([x1, 0, 0], [0, Math.PI / 2, 0], g => g.prism(o.map(p => [...p, { c: 0 }]), x1 - x0, { r: .010, c: 0 }));
  O.at([x0 + .001, 0, 0], [0, -Math.PI / 2, 0], g => { g.prism(o.map(p => [p[0] * 1.10, (p[1] - H / 2) * 1.075 + H / 2, { c: 0 }]), .018, { r: .004, c: 0 }); if (lo) return; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, t = Math.sin(a) > 0 ? H : 0; g.use(M.zinc).bolt([Math.cos(a) * .118, t * .98 + Math.sin(a) * .118 + (t ? .004 : -.012), 0], [0, 0, 1], .0075); } g.use(X.hub); for (const s of [-1, 0, 1]) g.hexa([[s * .055 - .005, -.07, -.004], [s * .055 + .005, -.07, -.004], [s * .055 - .005, H + .05, -.004], [s * .055 + .005, H + .05, -.004], [s * .055 - .004, -.05, .012], [s * .055 + .004, -.05, .012], [s * .055 - .004, H + .03, .012], [s * .055 + .004, H + .03, .012]], .002); });
  O.use(M.zinc).at([(x0 + x1) / 2, -.123, 0], null, g => g.cyl(.013, .016, 6)); O.use(M.brass).at([(x0 + x1) / 2, H + .112, .02], null, g => g.cyl(.007, .022, 8));
  // hub carrier into the wheel
  O.use(X.hub).lathe([[.098, x1 - .004], [.098, x1 + .030], [.078, x1 + .048], [.066, x1 + .110], [0, x1 + .110]], lo ? 12 : 22, { axis: 'x', crease: 30 });
}

function axles(O, sym, lo) {
  for (const [z, b, px] of [[ZF, B.AXF, PX], [ZR, B.AXR, 0]]) O.rigid(b, () => {
    const f = z < 0, d = f ? 1 : -1; // d: side the torque tube leaves on
    O.at([0, YA, z], null, g => {
      g.use(X.axle); for (const [a, e] of [[-.625, px - .17], [.625, px + .17]]) { const s = Math.sign(e - a); g.lathe((q => s > 0 ? q : q.reverse())([[.062, a], [.062, e - s * .10], [.074, e - s * .07], [.104, e + s * .02]]), lo ? 12 : 20, { axis: 'x' }); }
      // two-piece differential casting with ribs; deep cover away from the tube
      g.use(X.hub).at([px, 0, 0], [Math.PI / 2 * d, 0, 0], q => { q.lathe([[0, -.158], [.060, -.154], [.112, -.128], [.140, -.090], [.150, -.075], [.168, -.070], [.170, -.050], [.158, -.044], [.160, .0], [.150, .055], [.124, .115], [.098, .165], [.088, .230], [.106, .240], [.106, .262], [.060, .266]], lo ? 14 : 28, { crease: 38, wear: .5 }); if (!lo) { for (let i = 0; i < 14; i++) { const a = i * .4488; q.use(M.zinc).bolt([.159 * Math.cos(a), -.072, .159 * Math.sin(a)], [0, -1, 0], .0075); } q.use(X.hub); for (let i = 0; i < 8; i++) { const a = i * .7854 + .39, c = Math.cos(a), s = Math.sin(a); q.hexa([[.09, .02, -.005], [.166, .0, -.005], [.085, .20, -.004], [.100, .20, -.004], [.09, .02, .005], [.166, .0, .005], [.085, .20, .004], [.100, .20, .004]].map(p => [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]), .002); } } });
      g.use(M.zinc).at([px + .04, -.05, -d * .150], null, q => q.cyl(.016, .018, 6, { axis: 'z' }));
      // locker actuator and its air line
      g.use(X.galv).at([px + .17, .085, d * .045], null, q => q.lathe([[0, -.055], [.026, -.055], [.030, -.048], [.030, .040], [.018, .050], [0, .052]], 14, { axis: 'x' })); g.use(M.hose).tube([[px + .17, .115, d * .045], [px + .15, .150, d * .08], [px, .165, d * .20], [px, .125, d * .30]], .006, { seg: 6, f: .05 });
      g.use(M.brass).tube([[px + .10, .125, -.03], [px + .28, .075, -.02], [.58, .070, -.02]], .0045, { seg: 5, f: .03 }); g.tube([[px - .10, .125, -.03], [px - .28, .075, -.02], [-.58, .070, -.02]], .0045, { seg: 5, f: .03 });
    });
    sym(() => {
      // spring seat, shock lug
      O.use(X.axle).at([SX, YA + .058, z], null, g => { g.lathe([[0, -.01], [.060, -.01], [.100, 0], [.104, .012], [.092, .012], [.050, .010], [.044, .05], [0, .055]], lo ? 12 : 22); g.rbox(0, -.035, 0, .10, .06, .115, .008); });
      const h = HARD.shock[f ? 1 : 3].bot; for (const k of [-.030, .030]) O.hexa([[h[0] + k - .005, h[1] - .032, h[2] - .028], [h[0] + k + .005, h[1] - .032, h[2] - .028], [h[0] + k - .005, h[1] + .030, h[2] - .028], [h[0] + k + .005, h[1] + .030, h[2] - .028], [h[0] + k - .005, YA - .05, z + d * .03], [h[0] + k + .005, YA - .05, z + d * .03], [h[0] + k - .005, YA + .04, z + d * .03], [h[0] + k + .005, YA + .04, z + d * .03]], .002);
      if (f) { // swivel yoke with kingpin eyes above and below, constant-velocity housing between
        O.use(X.hub); O.at([.585, YA, z], null, g => g.lathe([[.062, -.03], [.104, -.012], [.104, .016], [.082, .020], [.078, .060], [.0, .062]], lo ? 12 : 22, { axis: 'x', crease: 35, wear: 1 }));
        for (const q of [-1, 1]) O.hexa([[.585, YA + q * .062, z - .048], [.62, YA + q * .040, z - .048], [.660, YA + q * .150, z - .036], [.660, YA + q * .118, z - .036], [.585, YA + q * .062, z + .048], [.62, YA + q * .040, z + .048], [.660, YA + q * .150, z + .036], [.660, YA + q * .118, z + .036]], .008);
      } else { O.at([0, Y, z], null, g => { box(g, XB, .735, lo); }); O.use(X.hub).at([.60, YA, z], null, g => g.lathe([[.062, -.05], [.112, -.012], [.112, .012], [.084, .016], [.084, .060]], lo ? 12 : 22, { axis: 'x', crease: 35, wear: 1 })); caliper(O, z, 1); }
    });
  });
  // steered portal boxes with their arms; a gaiter closes the joint
  for (const s of [-1, 1]) { const kn = s < 0 ? B.KNL : B.KNR; O.rigid(kn, () => { O.push(new THREE.Matrix4().makeScale(s, 1, 1)); O.at([0, Y, ZF], null, g => box(g, XB, .735, lo)); O.use(X.hub);
    for (const q of [-1, 1]) O.at([.700, YA + q * .125, ZF], null, g => g.lathe([[0, -.022], [.036, -.022], [.040, -.016], [.040, .016], [.030, .024], [0, .025]], 14, { wear: 1 }));
    O.hexa([[.665, YA - .100, ZF - .07], [.715, YA - .100, ZF - .07], [.665, YA - .055, ZF - .07], [.715, YA - .055, ZF - .07], [.605, YA - .095, ZF - .275], [.655, YA - .095, ZF - .275], [.605, YA - .062, ZF - .275], [.655, YA - .062, ZF - .275]], .007);
    if (s > 0) O.hexa([[.665, YA + .050, ZF - .06], [.715, YA + .050, ZF - .06], [.665, YA + .100, ZF - .06], [.715, YA + .100, ZF - .06], [.590, YA + .060, ZF - .265], [.640, YA + .060, ZF - .265], [.590, YA + .092, ZF - .265], [.640, YA + .092, ZF - .265]], .007);
    caliper(O, ZF, -1); O.pop(); });
    O.blend(B.AXF, kn, null, 0, () => { const pr = []; const n = lo ? 6 : 10; O.use(M.bush).tube(Array.from({ length: n + 1 }, (_, i) => [s * (.600 + .062 * i / n), YA, ZF]), .088, { seg: 16, f: 0, caps: false, w: t => t, rad: t => 1.0 + (Math.round(t * n) % 2 ? .10 : 0) }); }); }
}
function caliper(O, z, d) { O.use(M.caliper).at([.835, Y + .095, z + d * .185], [d * .45, 0, 0], g => { g.rbox(-.030, 0, 0, .050, .140, .070, .010); g.rbox(.030, 0, 0, .022, .130, .064, .008); g.rbox(0, .010, d * .036, .080, .085, .020, .006); }); }

function suspension(O, sym, lo) {
  // long progressive coils
  for (const [z, ax, yt] of [[ZF, B.AXF, .142], [ZR, B.AXR, .122]]) for (const s of [-1, 1]) O.blend(0, ax, null, .0122, () => {
    O.use(M.spring); const y0 = YA + .080, n = lo ? 48 : 112, p = [], tw = [], T = 7.2; for (let i = 0; i <= n; i++) { const t = i / n, a = t * T * Math.PI * 2 * s, e = Math.min(1, Math.min(t, 1 - t) * T / .8), h = t < .1 ? t * .35 : t > .9 ? .965 + (t - .9) * .35 : .035 + (t - .1) / .8 * .93, r = .062 + .014 * e; p.push(v3(s * SX + r * Math.cos(a), y0 + (yt - y0) * h, z + r * Math.sin(a))); tw.push(1 - h); }
    O.tube(p, .0122, { seg: lo ? 4 : 8, f: 0, w: u => { const q = Math.min(n, Math.max(0, u * n)), k = Math.floor(q); return tw[k] + (tw[Math.min(n, k + 1)] - tw[k]) * (q - k); } });
  });
  // telescopic dampers, big-bore, with rubber dust sleeves
  HARD.shock.forEach((h, i) => {
    const T = v3(...h.top), E = v3(...h.bot), len = T.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), E.clone().sub(T).normalize());
    O.rigid(B.SHB + i, () => { O.push(new THREE.Matrix4().compose(T, q, v3(1, 1, 1))); O.use(M.zinc).cyl(.026, .040, 12, { axis: 'x' }); O.use(M.bush).cyl(.016, .056, 8, { axis: 'x' }); O.use(M.blackSteel).lathe([[.018, -.022], [.046, -.032], [.048, -.040], [.048, -len * .62], [.045, -len * .625]].reverse(), lo ? 10 : 20, { crease: 40, wear: .4 }); O.pop(); });
    O.rigid(B.SHR + i, () => { O.push(new THREE.Matrix4().compose(E, q, v3(1, 1, 1))); O.use(M.zinc).cyl(.026, .040, 12, { axis: 'x' }); O.use(M.bush).cyl(.016, .056, 8, { axis: 'x' }); O.use(M.shockRes).lathe([[.016, .020], [.034, .026], [.039, .036], [.039, len * .58], [.030, len * .60], [.0, len * .60]], lo ? 10 : 20, { crease: 40, wear: .4 }); O.pop(); });
  });
  const eye = (b, p, r, ax = 'x') => O.rigid(b, () => O.at([p.x, p.y, p.z], null, g => { g.use(M.cast).cyl(r + .016, .060, 14, { axis: ax, wear: 1 }); g.use(M.bush).cyl(r + .006, .070, 10, { axis: ax }); g.use(M.zinc).cyl(.012, .110, 8, { axis: ax }); }));
  const link = (b0, b1, a, e, r, w0 = 0, w1 = 1) => { const P = v3(...a), Q = v3(...e); O.blend(b0, b1, null, r, () => O.use(M.link).tube([0, .03, .35, .65, .97, 1].map(t => P.clone().lerp(Q, t)), r, { seg: 10, f: 0, w: t => w0 + (w1 - w0) * t })); };
  for (const [z, ax, tc, pin, d, px] of [[ZF, B.AXF, HARD.tcF, HARD.pinF, 1, PX], [ZR, B.AXR, HARD.tcR, HARD.pinR, -1, 0]]) {
    // torque tube: ball joint under the gearbox, flanged to the differential, braced to the axle ends
    const A = v3(...tc), E = v3(px, YA, z + d * .262), n = 8, S = n + 1, seg = lo ? 12 : 22; O.blend(0, ax, null, 0, () => { O.use(X.axle).tube(Array.from({ length: S }, (_, i) => A.clone().lerp(E, i / n)), .068, { seg, f: 0, w: t => t, caps: false, rad: t => t > .97 ? 1.28 : t < .02 ? .8 : 1 }); });
    O.at(A.toArray(), null, g => { g.use(M.cast).lathe((q => d > 0 ? q.map(p => [p[0], -p[1]]).reverse() : q)([[.085, -.085], [.118, -.060], [.128, -.035], [.128, -.015], [.112, .0], [.104, .030], [.080, .052]]), lo ? 14 : 26, { axis: 'z', crease: 40, wear: .5 }); if (!lo) for (let i = 0; i < 8; i++) g.use(M.zinc).bolt([.116 * Math.cos(i * .785), .116 * Math.sin(i * .785), d * -.036 * -1 * -1], [0, 0, -d], .0075); });
    O.rigid(ax, () => { if (!lo) for (let i = 0; i < 8; i++) { const a = i * .785 + .39; O.use(M.zinc).bolt([px + .095 * Math.cos(a), YA + .095 * Math.sin(a), z + d * .262], [0, 0, d], .008); } });
    for (const s of [-1, 1]) { const at = .62, p = E.clone().lerp(A, at); link(ax, 0, [s * .56, YA + .01, z + d * .075], [p.x + s * .055, p.y, p.z], .021, 0, at); eye(ax, v3(s * .56, YA + .01, z + d * .075), .021); }
    // transverse link
    const y1 = -.150; link(0, ax, [-.385 * d, y1, z - d * .215], [.50 * d, YA + .075, z - d * .150], .0225); eye(0, v3(-.385 * d, y1, z - d * .215), .0225, 'z'); eye(ax, v3(.50 * d, YA + .075, z - d * .150), .0225, 'z'); O.use(M.frame).rbox(-.392 * d, -.100, z - d * .215, .075, .13, .05, .006); O.rigid(ax, () => O.use(X.axle).hexa([[.46 * d, YA + .02, z - d * .15 - .03], [.54 * d, YA + .02, z - d * .15 - .03], [.47 * d, YA + .095, z - d * .15 - .03], [.53 * d, YA + .095, z - d * .15 - .03], [.46 * d, YA + .02, z], [.54 * d, YA + .02, z], [.47 * d, YA + .055, z], [.53 * d, YA + .055, z]], .004));
    // anti-roll bar, drop links, brake and tyre-inflation hoses
    const zb = z + d * .42; O.use(M.link).tube([[-.475, -.185, zb - d * .22], [-.475, -.175, zb - d * .02], [-.40, -.175, zb], [.40, -.175, zb], [.475, -.175, zb - d * .02], [.475, -.185, zb - d * .22]], .016, { seg: 8, f: .05 });
    for (const s of [-1, 1]) { O.use(M.frame).rbox(s * .385, -.170, zb, .05, .04, .05, .004); O.blend(0, ax, null, .009, () => O.use(M.zinc).tube([[s * .475, -.185, zb - d * .22], [s * .49, YA + .045, zb - d * .24]], .009, { seg: 7, w: t => t })); const k = z < 0 ? (s < 0 ? B.KNL : B.KNR) : ax; for (const [o, r] of [[0, .0075], [.03, .006]]) O.blend(0, k, null, r, () => O.use(M.hose).tube([[s * .405, -.06, z - d * (.13 + o)], [s * .50, -.05, z - d * (.19 + o)], [s * .60, -.14, z - d * (.17 + o)], [s * .665, YA + .10, z - d * (.045 + o * .6)]], r, { seg: 6, f: .10, w: t => t * t * (3 - 2 * t) })); }
  }
}

function steering(O, sym, lo) {
  // hydraulic steering box on the left rail, column to the cab
  O.use(M.cast).rbox(-.462, -.030, -2.030, .100, .170, .170, .020); O.at([-.462, .070, -2.03], null, g => g.lathe([[.060, -.03], [.060, .02], [.045, .035], [.024, .040], [.024, .07]], 16, { crease: 35 })); O.use(M.link).tube([[-.462, .12, -2.03], [-.465, .40, -1.94], [-.47, .60, -1.76]], .014, { seg: 7, f: .05 }); O.use(M.hose); for (const x of [-.44, -.48]) O.tube([[x, .05, -1.95], [x + .02, .03, -1.80], [-.34, .06, -1.62], [-.26, .16, -1.58]], .010, { seg: 6, f: .08 });
  const [px, py, pz] = HARD.pitArm; O.rigid(B.PIT, () => O.use(M.cast).hexa([[px - .024, py - .012, pz - .020], [px + .024, py - .012, pz - .020], [px - .034, -.045, -2.065], [px + .034, -.045, -2.065], [px - .024, py - .008, pz + .024], [px + .024, py - .008, pz + .024], [px - .034, -.045, -1.995], [px + .034, -.045, -1.995]], .007));
  const joint = (b, p) => O.rigid(b, () => O.at(p, null, g => { g.use(M.cast).lathe([[0, -.030], [.026, -.027], [.031, -.008], [.026, .012], [.015, .022], [.012, .040], [0, .042]], 12); }));
  const rod = (n0, n1, a, e, r) => { O.blend(n0, n1, null, r, () => O.use(M.link).tube([0, .25, .5, .75, 1].map(t => v3(...a).lerp(v3(...e), t)), r, { seg: 12, f: 0, w: t => t })); joint(n0, a); joint(n1, e); for (const [u, v] of [[.07, .15], [.85, .93]]) O.blend(n0, n1, null, r + .006, () => O.use(M.zinc).tube([v3(...a).lerp(v3(...e), u), v3(...a).lerp(v3(...e), v)], r + .006, { seg: 10, f: 0, w: t => u + (v - u) * t })); };
  rod(B.KNL, B.KNR, [-.630, YA - .110, ZF - .262], [.630, YA - .110, ZF - .262], .0225);
  rod(B.PIT, B.KNR, HARD.pitArm, [.615, YA + .108, ZF - .252], .0205);
  O.blend(B.KNL, B.KNR, null, .028, () => O.use(M.blackSteel).tube([v3(-.10, YA - .110, ZF - .322), v3(.24, YA - .110, ZF - .322)], .028, { seg: 12, w: () => .5 })); O.blend(B.KNL, B.KNR, null, .011, () => O.use(M.shockRod).tube([v3(.24, YA - .110, ZF - .322), v3(.50, YA - .110, ZF - .322)], .011, { seg: 8, w: () => .5 }));
}

function driveline(O, sym, lo) {
  // straight six: block, head, ribbed cover, sump shaped around the axle, fan drive, turbo on the right, injector lines on the left
  O.use(M.engine).rbox(0, .230, -1.52, .36, .34, 1.02, .018); O.use(X.silver).rbox(0, .435, -1.52, .28, .070, 1.00, .014); O.use(M.cast).hexa([[-.13, -.055, -1.98], [.13, -.055, -1.98], [-.17, .07, -2.02], [.17, .07, -2.02], [-.13, -.055, -1.82], [.13, -.055, -1.82], [-.17, .07, -1.70], [.17, .07, -1.70]], .015); O.hexa([[-.13, .015, -1.74], [.13, .015, -1.74], [-.17, .07, -1.74], [.17, .07, -1.74], [-.13, .015, -1.03], [.13, .015, -1.03], [-.17, .07, -1.03], [.17, .07, -1.03]], .008);
  if (!lo) { for (let i = 0; i < 6; i++) { const z = -1.95 + i * .168; O.use(M.cast).rbox(-.184, .25, z, .012, .26, .04, .004); O.use(M.brass).tube([[-.20, .28, -1.55 + i * .03], [-.225, .38, -1.6 + i * .05], [-.15, .445, z]], .0035, { seg: 5, f: .04 }); O.use(M.cast).tube([[.18, .33, z], [.235, .30, z]], .026, { seg: 9 }); O.use(M.zinc).at([0, .472, z], null, g => g.cyl(.012, .010, 6)); } O.use(M.cast).rbox(-.215, .24, -1.50, .075, .11, .34, .012); }
  O.use(M.cast).tube([[.245, .30, -1.97], [.245, .30, -1.09]], .038, { seg: 10 }); O.at([.285, .16, -1.42], null, g => { g.use(M.cast).lathe([[.0, -.07], [.05, -.07], [.085, -.05], [.090, -.02], [.060, .0], [.055, .03], [.075, .045], [.080, .075], [.045, .095], [0, .095]], lo ? 12 : 22, { axis: 'z', crease: 35 }); g.use(M.exhaust).tube([[.02, -.03, .06], [.06, -.12, .20], [.075, -.18, .47]], .040, { seg: 10, f: .08 }); });
  O.at([0, .225, -2.06], null, g => { g.use(M.cast).lathe([[0, -.02], [.075, -.02], [.080, .01], [.080, .03]], 18, { axis: 'z' }); g.use(M.blackPoly); const n = lo ? 5 : 9; for (let i = 0; i < n; i++) g.at([0, 0, -.05], [0, 0, i / n * 6.2832], q => q.at([0, .15, 0], [0, .5, 0], w => w.rbox(0, 0, 0, .075, .20, .005, 0))); });
  // bell housing, eight-speed box with transfer stage, pto cover, cradle
  O.at([0, .115, -1.03], null, g => g.lathe([[0, 0], [.235, 0], [.245, .02], [.235, .05], [.205, .17], [.185, .20], [.0, .20]], lo ? 14 : 26, { axis: 'z', crease: 40 }));
  O.use(M.castAlu).rbox(0, .060, -.50, .37, .34, .70, .030); O.use(M.cast).rbox(.02, -.180, -.20, .34, .25, .80, .035); if (!lo) for (let i = 0; i < 7; i++) { O.use(M.castAlu).rbox(0, .060, -.80 + i * .10, .385, .325, .012, .003); O.use(M.cast).rbox(.02, -.18, -.55 + i * .115, .355, .235, .012, .003); }
  O.use(M.cast).rbox(-.205, -.02, -.34, .07, .17, .20, .015); if (!lo) for (const z of [-.41, -.27]) for (const y of [-.08, .04]) O.use(M.zinc).bolt([-.24, y, z], [-1, 0, 0], .008);
  O.use(M.frame); O.hexa([[-.36, -.335, -.30], [.36, -.335, -.30], [-.36, -.310, -.32], [.36, -.310, -.32], [-.36, -.335, .10], [.36, -.335, .10], [-.36, -.310, .12], [.36, -.310, .12]], .004); for (const s of [-1, 1]) for (const z of [-.26, .06]) O.bar([s * .36, -.325, z], [s * .385, -.15, z], .05, .012, .002, [0, 0, 1]);
  // parking-brake drums on both outputs: the turning parts of an otherwise enclosed driveline
  for (const [bt, bn, p, d] of [[B.TCF, B.PNF, HARD.tcF, 1], [B.TCR, B.PNR, HARD.tcR, -1]]) { const z = p[2] + d * .135; O.rigid(bt, () => { O.at([p[0], p[1], z], null, g => { g.use(M.disc).lathe([[.055, -.030], [.108, -.030], [.112, -.024], [.112, .024], [.108, .030], [.055, .030]], lo ? 12 : 26, { axis: 'z', crease: 40 }); if (!lo) for (let i = 0; i < 6; i++) g.use(M.zinc).bolt([.075 * Math.cos(i * 1.047), .075 * Math.sin(i * 1.047), -d * .031], [0, 0, -d], .008); }); }); }
  O.use(M.hose).tube([[-.17, .10, -.10], [-.28, .12, .05], [-.33, .05, .30], [-.33, .05, .62]], .013, { seg: 6, f: .08 });
  // radiator package behind the nose, hose
  O.use(M.alloyDark).rbox(0, .28, -2.145, .78, .34, .05, .006); O.use(M.blackPoly); O.rbox(0, .46, -2.145, .80, .05, .07, .010); O.rbox(0, .10, -2.145, .80, .05, .07, .010); O.use(M.hose).tube([[.28, .44, -2.12], [.26, .47, -2.02], [.10, .47, -1.98]], .030, { seg: 9, f: .05 });
}

function tanks(O, sym, lo) {
  const strap = (x, y, z, w, h) => { O.use(M.blackSteel).rbox(x, y, z, w + .010, h + .010, .035, .003); };
  // right: 160 l aluminium tank with step. left: two locking tool chests
  O.use(X.tankAlu).rbox(.80, -.060, .42, .50, .38, .70, .045); for (const z of [.20, .64]) strap(.80, -.060, z, .50, .38); O.use(M.blackSteel).at([1.052, .055, .155], [0, 0, -Math.PI / 2], g => g.lathe([[.052, -.01], [.052, .018], [.044, .026], [0, .027]], lo ? 10 : 20, { crease: 30, wear: 1 })); for (const z of [.20, .64]) O.use(M.frame).hexa([[.41, -.15, z - .025], [.56, -.27, z - .025], [.41, .0, z - .025], [.56, -.245, z - .025], [.41, -.15, z + .025], [.56, -.27, z + .025], [.41, .0, z + .025], [.56, -.245, z + .025]], .003);
  O.use(M.blackSteel); for (const z of [.24, .595]) { O.rbox(-.80, -.040, z, .50, .36, .335, .010); O.at([-1.052, -.040, z], [0, -Math.PI / 2, 0], g => { g.prism([[-.150, -.162], [.150, -.162], [.150, .162], [-.150, .162]], .006, { r: .004, c: .014 }); g.use(M.voidBlack).at([0, .098, .0008], null, q => q.prism([[-.045, -.024], [.045, -.024], [.045, .024], [-.045, .024]], .001, { r: 0, c: .008 })); g.use(M.zinc).rbox(0, .100, .006, .066, .012, .010, .003); g.use(M.blackSteel); for (const s of [-.10, .10]) g.at([s, -.164, .004], null, q => q.cyl(.009, .06, 8, { axis: 'x', wear: 1 })); }); }
  // air: three receivers across the frame behind the gearbox, drier, valve block, lines
  for (const [x, y, z] of [[-.19, .055, .42], [.19, .055, .42], [.0, .055, 1.02]]) { O.use(X.galv).at([x, y, z], null, g => g.lathe([[0, -.24], [.05, -.234], [.085, -.205], [.088, -.195], [.088, .195], [.085, .205], [.05, .234], [0, .24]], lo ? 10 : 20, { axis: 'z', crease: 40 })); O.use(M.blackSteel); for (const d of [-.12, .12]) O.at([x, y, z + d], null, g => g.lathe([[.089, -.015], [.0915, -.013], [.0915, .013], [.089, .015]], lo ? 10 : 20, { axis: 'z' })); }
  O.use(M.castAlu).rbox(-.47, -.06, -.24, .10, .14, .12, .012); O.use(M.blackPoly).at([-.47, .055, -.24], null, g => g.lathe([[.045, -.05], [.050, -.04], [.050, .05], [.040, .062], [0, .064]], 16)); O.use(M.brass); for (let i = 0; i < 3; i++) O.tube([[-.47 + i * .02, -.13, -.24], [-.43, -.17 - i * .012, .0], [-.43, -.17 - i * .012, .9], [-.40, -.10 - i * .012, 1.05]], .005, { seg: 5, f: .05 });
  // batteries on the right rail, just behind the cab step
  O.use(M.tank).rbox(.56, .10, -.42, .26, .24, .18, .012);
}
