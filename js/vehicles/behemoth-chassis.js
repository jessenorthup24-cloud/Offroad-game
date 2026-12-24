// Behemoth running gear: ladder frame, three driven axles, coil-sprung front, rear pair on walking beams, steered first and last axle, driveline.
// Authored at static ride height. Geo.blend stretches springs, rods and hoses between their brackets so nothing ever comes apart.
import * as THREE from 'three';
import { v3 } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { SPEC } from './behemoth-spec.js';
import { X } from './behemoth-body.js';

const Y = SPEC.restHubY, [ZF, Z2, Z3] = SPEC.axleZ, ZB = SPEC.rearZ, PX = .14;      // hub line, axles, bogie centre, front differential offset
const CX = .585, BX = .565, BY = Y + .30;                                              // front coil, walking beam, beam trunnion height
const out_ = (s, L) => s > 0 ? L : L.map(p => [p[0], -p[1]]).reverse();                // turned profile facing outwards on either side
export const KINGPIN = .815;
export const HARD = {
  shock: [-1, 1].map(s => ({ top: [s * .52, .20, ZF + .34], bot: [s * .60, Y + .01, ZF + .19] })).concat([-1, 1].map(s => ({ top: [s * .50, .40, ZB - .36], bot: [s * BX, BY + .03, ZB - .20] }))),
  pinF: [PX, Y + .03, ZF + .36], tcF: [PX, -.27, -.86], tcR: [0, -.27, .30], pinR: [0, Y + .05, Z2 - .36], tcT: [0, Y + .05, Z2 + .35], pinT: [0, Y + .05, Z3 - .36],
  pitman: [-.485, -.08, -2.86], pitArm: [-.485, -.31, -2.80], beam: { x: BX, y: Y },
};

export function buildChassis(O) {
  const lo = O.detail < .7, sym = fn => O.both(fn);
  frame(O, sym, lo); axle(O, ZF, B.AXF, PX, 1, [B.KNL, B.KNR], lo); axle(O, Z2, B.AXR, 0, -1, null, lo); axle(O, Z3, B.AXT, 0, -1, [B.KNL3, B.KNR3], lo);
  front(O, lo); bogie(O, sym, lo); steering(O, lo); driveline(O, sym, lo);
}

function frame(O, sym, lo) {
  sym(() => {
    O.use(M.frame).rbox(.428, -.125, .06, .012, .250, 6.66, .002); O.rbox(.390, -.006, .06, .086, .012, 6.66, .002); O.rbox(.390, -.244, .06, .086, .012, 6.66, .002);
    for (const [z, l] of [[ZF, 1.1], [ZB, 1.7]]) O.rbox(.438, -.125, z, .010, .205, l, .002);
    if (!lo) { for (let i = 0; i < 20; i++) O.use(M.voidBlack).at([.4345, -.125, -3.02 + i * .32], [0, 0, -Math.PI / 2], g => g.lathe([[.020, 0], [0, .0002]], 10)); for (const z of [ZF, ZB]) for (const d of [-.46, -.32, .32, .46]) for (const y of [-.19, -.06]) O.use(M.zinc).bolt([.444, y, z + d], [1, 0, 0], .010); }
  });
  O.use(M.frame); for (const [z, y] of [[-2.88, -.13], [-1.30, -.16], [.62, -.12], [ZB, -.12], [3.10, -.12]]) { O.rbox(0, y, z, .78, .16, .10, .012); for (const s of [-1, 1]) O.rbox(s * .39, y, z, .05, .20, .20, .008); }
}

// drive axle: tapered tubes, ribbed bowl, planetary hub ends. d = side the pinion leaves on (+1 rearwards, -1 forwards). kn = steering knuckle bones
function axle(O, z, b, px, d, kn, lo) {
  const n = lo ? 14 : 30, yA = Y;
  O.rigid(b, () => {
    O.at([0, yA, z], null, g => {
      g.use(X.axle); for (const [a, e] of [[-.74, px - .16], [.74, px + .16]]) { const s = Math.sign(e - a); g.lathe((q => s > 0 ? q : q.reverse())([[.082, a], [.082, e - s * .16], [.098, e - s * .10], [.150, e + s * .02]]), lo ? 12 : 24, { axis: 'x' }); }
      g.use(X.hub).at([px, 0, 0], [Math.PI / 2 * d, 0, 0], q => { q.lathe([[0, -.198], [.080, -.194], [.145, -.162], [.180, -.112], [.190, -.090], [.212, -.084], [.215, -.060], [.200, -.052], [.202, .0], [.188, .075], [.150, .150], [.112, .220], [.100, .300], [.0, .302]], n, { crease: 38, wear: .5 }); if (!lo) { for (let i = 0; i < 16; i++) { const a = i * .3927; q.use(M.zinc).bolt([.202 * Math.cos(a), -.086, .202 * Math.sin(a)], [0, -1, 0], .009); } q.use(X.hub); for (let i = 0; i < 8; i++) { const a = i * .7854 + .39, c = Math.cos(a), s = Math.sin(a); q.hexa([[.12, .03, -.006], [.208, .0, -.006], [.10, .27, -.005], [.118, .27, -.005], [.12, .03, .006], [.208, .0, .006], [.10, .27, .005], [.118, .27, .005]].map(p => [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]), .002); } } });
      g.use(M.zinc).at([px + .06, -.06, -d * .190], null, q => q.cyl(.019, .020, 6, { axis: 'z' }));
      g.use(X.galv).at([px + .225, .110, d * .05], null, q => q.lathe([[0, -.065], [.031, -.065], [.036, -.056], [.036, .048], [.022, .060], [0, .062]], 14, { axis: 'x' })); g.use(M.hose).tube([[px + .22, .146, d * .05], [px + .18, .190, d * .10], [px, .21, d * .22], [px * .6, .19, d * .38]], .007, { seg: 6, f: .06 });
      g.use(M.brass); for (const s of [-1, 1]) g.tube([[px + s * .16, .150, -.04], [px + s * .34, .098, -.03], [s * .70, .092, -.03]], .0055, { seg: 5, f: .03 });
    });
    for (const s of [-1, 1]) O.at([0, yA, z], null, g => { // brake chambers behind the tube, end flanges
      g.use(M.blackSteel).at([s * .50, .06, -d * .190], [0, 0, 0], q => { q.lathe([[0, -.07], [.045, -.068], [.072, -.050], [.076, -.012], [.084, -.008], [.084, .008], [.076, .012], [.070, .050], [.040, .066], [0, .068]], lo ? 10 : 20, { axis: 'z', crease: 40, wear: 1 }); }); g.use(X.axle).bar([s * .50, .02, -d * .10], [s * .50, .02, -d * .17], .08, .02, .003);
      if (kn) { g.use(X.hub).at([s * .715, 0, 0], null, q => q.lathe(out_(s, [[.082, -.05], [.132, -.018], [.132, .014], [.104, .020], [.098, .070], [0, .072]]), lo ? 12 : 24, { axis: 'x', crease: 35, wear: 1 })); for (const k of [-1, 1]) g.hexa([[s * .70, k * .080, -.065], [s * .745, k * .055, -.065], [s * .775, k * .190, -.046], [s * .845, k * .150, -.046], [s * .70, k * .080, .065], [s * .745, k * .055, .065], [s * .775, k * .190, .046], [s * .845, k * .150, .046]], .010); }
      else { g.use(X.hub).at([s * .74, 0, 0], null, q => q.lathe(out_(s, [[.082, -.10], [.140, -.02], [.140, .02], [.110, .026], [.110, .20], [0, .202]]), lo ? 12 : 24, { axis: 'x', crease: 35, wear: 1 })); caliper(g, s, -d); }
    });
  });
  if (kn) for (const s of [-1, 1]) O.rigid(kn[s < 0 ? 0 : 1], () => O.at([0, yA, z], null, g => { g.push(new THREE.Matrix4().makeScale(s, 1, 1));
    g.use(X.hub).lathe([[0, .800], [.105, .800], [.128, .815], [.128, .850], [.108, .865], [.108, .940], [0, .942]], lo ? 12 : 24, { axis: 'x', crease: 32, wear: 1 }); for (const k of [-1, 1]) { g.at([KINGPIN, k * .168, 0], null, q => q.lathe([[0, -.034], [.052, -.034], [.058, -.026], [.058, .026], [.044, .036], [0, .037]], lo ? 10 : 18, { wear: 1 })); g.hexa([[.79, k * .06, -.055], [.86, k * .06, -.055], [.79, k * .17, -.045], [.85, k * .17, -.045], [.79, k * .06, .055], [.86, k * .06, .055], [.79, k * .17, .045], [.85, k * .17, .045]], .008); }
    g.hexa([[.76, -.150, d * .06], [.84, -.150, d * .06], [.76, -.090, d * .06], [.84, -.090, d * .06], [.690, -.140, d * .330], [.755, -.140, d * .330], [.690, -.098, d * .330], [.755, -.098, d * .330]], .009); caliper(g, 1, -d); g.pop(); }));
  if (kn) for (const s of [-1, 1]) O.blend(b, kn[s < 0 ? 0 : 1], null, 0, () => { const k = lo ? 6 : 10; O.use(M.bush).tube(Array.from({ length: k + 1 }, (_, i) => [s * (.765 + .055 * i / k), yA, z]), .100, { seg: 18, f: 0, caps: false, w: t => t, rad: t => 1 + (Math.round(t * k) % 2 ? .10 : 0) }); });
}
function caliper(g, s, d) { g.use(M.caliper).at([s * .905, .135, d * .215], [d * .52, 0, 0], q => { q.rbox(-s * .032, 0, 0, .060, .180, .090, .012); q.rbox(s * .040, 0, 0, .026, .165, .080, .009); q.rbox(0, .014, d * .046, .100, .110, .024, .007); }); }

const coil = (O, b0, b1, x, z, y0, y1, r, wr, T, s, lo) => O.blend(b0, b1, null, wr, () => { const n = lo ? 44 : 104, p = [], tw = []; for (let i = 0; i <= n; i++) { const t = i / n, a = t * T * Math.PI * 2 * s, h = t < .1 ? t * .35 : t > .9 ? .965 + (t - .9) * .35 : .035 + (t - .1) / .8 * .93; p.push(v3(x + r * Math.cos(a), y0 + (y1 - y0) * h, z + r * Math.sin(a))); tw.push(1 - h); } O.use(M.spring).tube(p, wr, { seg: lo ? 4 : 8, f: 0, w: u => { const q = Math.min(n, Math.max(0, u * n)), k = Math.floor(q); return tw[k] + (tw[Math.min(n, k + 1)] - tw[k]) * (q - k); } }); });
const rod = (O, b0, b1, a, e, r, m = M.link) => { const P = v3(...a), Q = v3(...e); O.blend(b0, b1, null, r, () => O.use(m).tube([0, .03, .35, .65, .97, 1].map(t => P.clone().lerp(Q, t)), r, { seg: 12, f: 0, w: t => t })); };
const eye = (O, b, p, r, ax = 'x') => O.rigid(b, () => O.at(p, null, g => { g.use(M.cast).cyl(r + .018, .066, 14, { axis: ax, wear: 1 }); g.use(M.bush).cyl(r + .007, .076, 10, { axis: ax }); g.use(M.zinc).cyl(.014, .120, 8, { axis: ax }); }));
const damper = (O, i, lo) => { const h = HARD.shock[i], T = v3(...h.top), E = v3(...h.bot), len = T.distanceTo(E), q = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), E.clone().sub(T).normalize()), n = lo ? 10 : 22;
  O.rigid(B.SHB + i, () => { O.push(new THREE.Matrix4().compose(T, q, v3(1, 1, 1))); O.use(M.zinc).cyl(.030, .046, 12, { axis: 'x' }); O.use(X.orange).lathe([[.020, -.026], [.050, -.036], [.053, -.046], [.053, -len * .60], [.049, -len * .61]].reverse(), n, { crease: 40, wear: .4 }); O.pop(); });
  O.rigid(B.SHR + i, () => { O.push(new THREE.Matrix4().compose(E, q, v3(1, 1, 1))); O.use(M.zinc).cyl(.030, .046, 12, { axis: 'x' }); O.use(M.shockRes).lathe([[.018, .022], [.038, .030], [.043, .040], [.043, len * .30], [.034, len * .32], [.024, len * .33]], n, { crease: 40, wear: .4 }); O.use(M.shockRod).lathe([[.022, len * .30], [.022, len * .60], [0, len * .60]], n); O.pop(); }); };

function front(O, lo) {
  for (const s of [-1, 1]) {
    coil(O, 0, B.AXF, s * CX, ZF, Y + .115, .205, .088, .0165, 6.2, s, lo); damper(O, s < 0 ? 0 : 1, lo);
    // spring tower on the frame, seat on the axle, bump stop
    O.use(M.frame); for (const k of [-1, 1]) O.hexa([[s * .435, -.22, ZF + k * .165 - .006], [s * .470, -.22, ZF + k * .165 - .006], [s * .435, .235, ZF + k * .125 - .006], [s * .69, .215, ZF + k * .115 - .006], [s * .435, -.22, ZF + k * .165 + .006], [s * .470, -.22, ZF + k * .165 + .006], [s * .435, .235, ZF + k * .125 + .006], [s * .69, .215, ZF + k * .115 + .006]], .002); O.rbox(s * .565, .222, ZF, .270, .014, .255, .005); O.at([s * CX, .204, ZF], null, g => g.lathe([[.040, -.06], [.048, -.014], [.116, -.010], [.116, .006]], 20)); O.hexa([[s * .44, .02, ZF + .28], [s * .45, .02, ZF + .28], [s * .485, .24, ZF + .315], [s * .555, .24, ZF + .315], [s * .44, .02, ZF + .40], [s * .45, .02, ZF + .40], [s * .485, .24, ZF + .365], [s * .555, .24, ZF + .365]], .003);
    O.rigid(B.AXF, () => { O.use(X.axle).at([s * CX, Y + .080, ZF], null, g => { g.lathe([[0, -.01], [.070, -.01], [.116, 0], [.122, .016], [.106, .016], [.060, .014], [.052, .06], [0, .066]], lo ? 12 : 24); g.rbox(0, -.045, 0, .12, .08, .14, .010); }); const h = HARD.shock[1].bot; for (const k of [-.034, .034]) O.hexa([[s * h[0] + k - .006, Y - .035, h[2] - .04], [s * h[0] + k + .006, Y - .035, h[2] - .04], [s * h[0] + k - .006, Y + .05, h[2] - .03], [s * h[0] + k + .006, Y + .05, h[2] - .03], [s * h[0] + k - .006, Y - .075, ZF], [s * h[0] + k + .006, Y - .075, ZF], [s * h[0] + k - .006, Y + .06, ZF], [s * h[0] + k + .006, Y + .06, ZF]].map(p => p), .002); });
    O.use(M.bush).at([s * .47, -.255, ZF], null, g => g.lathe([[0, -.07], [.022, -.066], [.034, -.040], [.027, -.028], [.044, -.004], [.044, .01]], 12));
    // leading arms: lower to the frame behind, upper short link
    rod(O, 0, B.AXF, [s * .40, -.31, ZF + 1.22], [s * .47, Y - .06, ZF + .08], .031); eye(O, 0, [s * .40, -.31, ZF + 1.22], .031); eye(O, B.AXF, [s * .47, Y - .06, ZF + .10], .031); O.use(M.frame).rbox(s * .40, -.28, ZF + 1.22, .09, .10, .09, .008);
    rod(O, 0, B.AXF, [s * .40, -.17, ZF + .92], [s * .40, Y + .17, ZF + .05], .024); eye(O, 0, [s * .40, -.17, ZF + .92], .024); O.rigid(B.AXF, () => O.use(X.axle).rbox(s * .40, Y + .12, ZF + .03, .07, .13, .10, .010)); eye(O, B.AXF, [s * .40, Y + .17, ZF + .05], .024);
    const kn = s < 0 ? B.KNL : B.KNR; for (const [o, r] of [[0, .0095], [.035, .007]]) O.blend(0, kn, null, r, () => O.use(M.hose).tube([[s * .44, -.08, ZF - .16 - o], [s * .56, -.06, ZF - .24 - o], [s * .70, -.16, ZF - .22 - o], [s * .82, Y + .20, ZF - .08 - o * .6]], r, { seg: 6, f: .12, w: t => t * t * (3 - 2 * t) }));
  }
  // panhard rod, anti-roll bar
  rod(O, 0, B.AXF, [-.40, -.24, ZF - .27], [.55, Y + .10, ZF - .20], .026); eye(O, 0, [-.40, -.24, ZF - .27], .026, 'z'); eye(O, B.AXF, [.55, Y + .10, ZF - .20], .026, 'z'); O.use(M.frame).rbox(-.41, -.17, ZF - .27, .08, .17, .06, .006); O.rigid(B.AXF, () => O.use(X.axle).hexa([[.50, Y + .03, ZF - .23], [.60, Y + .03, ZF - .23], [.51, Y + .13, ZF - .23], [.59, Y + .13, ZF - .23], [.50, Y + .03, ZF], [.60, Y + .03, ZF], [.51, Y + .07, ZF], [.59, Y + .07, ZF]], .005));
}

// the rover part: each side's two wheels hang on one long beam that pivots on a sprung trunnion between them
function bogie(O, sym, lo) {
  const n = lo ? 12 : 26;
  for (const s of [-1, 1]) {
    const bm = s < 0 ? B.BML : B.BMR, i = s < 0 ? 2 : 3;
    O.rigid(bm, () => O.at([s * BX, 0, 0], null, g => {
      // arched box beam cut from thick plate, lightening holes, cast eyes
      const L = Z3 - Z2, hl = L / 2, out = [[-hl - .02, Y - .072], [-hl + .30, Y - .060], [-.22, BY - .145], [.22, BY - .145], [hl - .30, Y - .060], [hl + .02, Y - .072], [hl + .085, Y], [hl + .02, Y + .078], [hl - .26, Y + .115], [.26, BY + .092], [-.26, BY + .092], [-hl + .26, Y + .115], [-hl - .02, Y + .078], [-hl - .085, Y]], holes = [-.545, -.36, .36, .545].map(z => { const k = 1 - (Math.abs(z) - .3) / .5, yc = Y + .028 + k * .055, r = .034 + .016 * k; return Array.from({ length: lo ? 6 : 12 }, (_, j) => { const a = j / (lo ? 6 : 12) * 6.2832; return [z + r * Math.cos(a), yc + r * Math.sin(a), { c: 0, r: .004, d: .05 }]; }); });
      g.use(X.beam); for (const k of [-1, 1]) g.at([k * .036, 0, ZB], [0, k * Math.PI / 2, 0], q => q.prism(out.map(p => [-k * p[0], p[1], { c: .03 }]), .014, { r: .004, c: .03, holes: holes.map(h => h.map(p => [-k * p[0], p[1], { c: 0, r: .003, d: .013 }])), step: .2 }));
      g.use(X.beam); const top = out.slice(7, 13), bot = out.slice(0, 6); for (const e of [top, bot]) for (let j = 0; j < e.length - 1; j++) g.bar([0, e[j][1], ZB + e[j][0]], [0, e[j + 1][1], ZB + e[j + 1][0]], .012, .060, 0, [1, 0, 0]);
      for (const z of [Z2, Z3]) { g.use(M.cast).at([0, Y, z], null, q => q.lathe([[.0, -.062], [.060, -.062], [.108, -.054], [.112, -.046], [.112, .046], [.108, .054], [.060, .062], [0, .062]], n, { axis: 'x', crease: 35, wear: 1 })); if (!lo) for (let j = 0; j < 6; j++) g.use(M.zinc).bolt([s * .056, Y + .085 * Math.cos(j * 1.047), z + .085 * Math.sin(j * 1.047)], [s, 0, 0], .010); }
      // trunnion bearing, spring seat
      g.use(M.cast).at([0, BY - .02, ZB], null, q => q.lathe(out_(s, [[0, -.075], [.075, -.075], [.105, -.060], [.108, .060], [.080, .074], [.050, .080], [0, .082]]), n, { axis: 'x', crease: 35, wear: 1 })); g.use(X.orange).at([s * .084, BY - .02, ZB], null, q => q.lathe(out_(s, [[.034, -.002], [.030, .006], [0, .007]]), 6, { axis: 'x' }));
      g.use(X.axle).at([0, BY + .100, ZB], null, q => q.lathe([[0, -.01], [.080, -.01], [.122, 0], [.128, .016], [.110, .016], [.060, .014], [.050, .060], [0, .066]], n));
      for (const k of [-.030, .030]) g.hexa([[k - .006, BY - .01, ZB - .24], [k + .006, BY - .01, ZB - .24], [k - .006, BY + .075, ZB - .24], [k + .006, BY + .075, ZB - .24], [k - .006, BY + .02, ZB - .14], [k + .006, BY + .02, ZB - .14], [k - .006, BY + .09, ZB - .14], [k + .006, BY + .09, ZB - .14]], .002);
    }));
    coil(O, 0, bm, s * BX, ZB, BY + .125, .395, .092, .0185, 6.6, s, lo); damper(O, i, lo);
    // sprung tower on the frame, guide plates that keep the beam upright
    O.use(M.frame); for (const k of [-1, 1]) O.hexa([[s * .437, -.20, ZB + k * .20 - .007], [s * .470, -.20, ZB + k * .20 - .007], [s * .437, .43, ZB + k * .135 - .007], [s * .68, .41, ZB + k * .125 - .007], [s * .437, -.20, ZB + k * .20 + .007], [s * .470, -.20, ZB + k * .20 + .007], [s * .437, .43, ZB + k * .135 + .007], [s * .68, .41, ZB + k * .125 + .007]], .002); O.rbox(s * .560, .418, ZB, .260, .014, .28, .005); O.at([s * BX, .396, ZB], null, g => g.lathe([[.044, -.07], [.052, -.014], [.122, -.010], [.122, .006]], 20)); O.hexa([[s * .436, .10, ZB - .42], [s * .446, .10, ZB - .42], [s * .47, .44, ZB - .39], [s * .54, .44, ZB - .39], [s * .436, .10, ZB - .28], [s * .446, .10, ZB - .28], [s * .47, .44, ZB - .33], [s * .54, .44, ZB - .33]], .003);
    // torque rods: both axles are held fore and aft from the cross-tube in the middle
    for (const [z, ax, k] of [[Z2, B.AXR, 1], [Z3, B.AXT, -1]]) { const a = [s * .33, -.33, z + k * .62], e = [s * .36, Y - .085, z + k * .07]; rod(O, 0, ax, a, e, .027); eye(O, 0, a, .027); eye(O, ax, e, .027); O.use(M.frame).hexa([[s * .28, -.37, a[2] - .04], [s * .38, -.37, a[2] - .04], [s * .34, -.24, a[2] - .06], [s * .43, -.24, a[2] - .06], [s * .28, -.37, a[2] + .04], [s * .38, -.37, a[2] + .04], [s * .34, -.24, a[2] + .06], [s * .43, -.24, a[2] + .06]], .005);
      const u = [s * .37, -.06, z + k * .52], w = [s * .16, Y + .235, z + k * .02]; rod(O, 0, ax, u, w, .022); eye(O, 0, u, .022); eye(O, ax, w, .022); O.rigid(ax, () => O.use(X.axle).rbox(s * .16, Y + .17, z + k * .02, .07, .12, .09, .010));
      const hk = ax === B.AXT ? (s < 0 ? B.KNL3 : B.KNR3) : ax; O.blend(0, hk, null, .0095, () => O.use(M.hose).tube([[s * .44, -.06, z - .20], [s * .56, .02, z - .26], [s * .70, -.10, z - .24], [s * .82, Y + .20, z - .10]], .0095, { seg: 6, f: .12, w: t => t * t * (3 - 2 * t) })); }
  }
  O.use(M.frame).tube([[-.42, -.33, ZB], [.42, -.33, ZB]], .045, { seg: 14 });
}

function steering(O, lo) {
  O.use(M.cast).rbox(-.485, -.045, -2.86, .115, .20, .20, .022); O.at([-.485, .070, -2.86], null, g => g.lathe([[.070, -.03], [.070, .02], [.052, .036], [.026, .042], [.026, .08]], 16, { crease: 35 })); O.use(M.link).tube([[-.485, .13, -2.86], [-.50, .36, -2.50], [-.52, .62, -1.62]], .015, { seg: 7, f: .08 }); O.use(M.hose); for (const x of [-.46, -.51]) O.tube([[x, .05, -2.76], [x + .02, .10, -2.60], [-.40, .16, -2.40], [-.28, .20, -2.30]], .011, { seg: 6, f: .08 });
  const [px, py, pz] = HARD.pitArm; O.rigid(B.PIT, () => O.use(M.cast).hexa([[px - .028, py - .014, pz - .024], [px + .028, py - .014, pz - .024], [px - .040, -.055, -2.900], [px + .040, -.055, -2.900], [px - .028, py - .010, pz + .028], [px + .028, py - .010, pz + .028], [px - .040, -.055, -2.82], [px + .040, -.055, -2.82]], .008));
  const joint = (b, p) => O.rigid(b, () => O.at(p, null, g => { g.use(M.cast).lathe([[0, -.036], [.031, -.032], [.037, -.010], [.031, .014], [.018, .026], [.014, .048], [0, .050]], 12); }));
  const tie = (n0, n1, a, e, r) => { rod(O, n0, n1, a, e, r); joint(n0, a); joint(n1, e); };
  tie(B.KNL, B.KNR, [-.722, Y - .118, ZF + .318], [.722, Y - .118, ZF + .318], .026);                      // track rod behind the front axle
  O.rigid(B.KNL, () => O.use(X.hub).hexa([[-.84, Y + .06, ZF - .06], [-.76, Y + .06, ZF - .06], [-.84, Y + .115, ZF - .06], [-.76, Y + .115, ZF - .06], [-.755, Y + .07, ZF - .30], [-.690, Y + .07, ZF - .30], [-.755, Y + .108, ZF - .30], [-.690, Y + .108, ZF - .30]], .008));
  tie(B.PIT, B.KNL, HARD.pitArm, [-.722, Y + .130, ZF - .285], .024);
  tie(B.KNL3, B.KNR3, [-.722, Y - .118, Z3 - .318], [.722, Y - .118, Z3 - .318], .026);                   // third axle: its own rod and a hydraulic ram
  O.blend(B.AXT, B.KNR3, null, .036, () => O.use(M.blackSteel).tube([v3(-.30, Y - .02, Z3 - .315), v3(.16, Y - .06, Z3 - .315)], .036, { seg: 14, w: () => 0 })); O.blend(B.AXT, B.KNR3, null, .015, () => O.use(M.shockRod).tube([v3(.14, Y - .058, Z3 - .315), v3(.66, Y - .100, Z3 - .315)], .015, { seg: 9, f: 0, w: t => t })); O.rigid(B.AXT, () => O.use(X.axle).rbox(-.30, Y - .02, Z3 - .22, .07, .07, .22, .008));
}

function driveline(O, sym, lo) {
  // twelve-litre straight six: block, ribbed cover, sump behind the axle, turbo and pipe on the right, filters on the left
  O.use(M.engine).rbox(0, .30, -2.24, .44, .46, 1.32, .022); O.use(X.brushed).rbox(0, .585, -2.24, .34, .11, 1.28, .020); O.use(M.cast).hexa([[-.16, -.10, -1.96], [.16, -.10, -1.96], [-.21, .08, -1.98], [.21, .08, -1.98], [-.16, -.10, -1.60], [.16, -.10, -1.60], [-.21, .08, -1.58], [.21, .08, -1.58]], .016); O.rbox(0, .05, -2.30, .40, .07, 1.20, .012);
  if (!lo) { for (let i = 0; i < 6; i++) { const z = -2.80 + i * .222; O.use(M.cast).rbox(-.224, .32, z, .014, .36, .05, .005); O.tube([[.21, .42, z], [.29, .40, z]], .034, { seg: 9 }); O.use(X.bright).at([0, .642, z], null, g => g.cyl(.016, .012, 6)); O.use(M.brass).tube([[-.24, .30, -2.3 + i * .03], [-.27, .46, -2.35 + i * .06], [-.18, .60, z]], .0045, { seg: 5, f: .04 }); } O.use(X.white); for (const z of [-2.62, -2.44]) O.at([-.29, .12, z], null, g => g.lathe([[0, -.15], [.05, -.148], [.058, -.13], [.058, .11], [.050, .13], [0, .131]], 18, { crease: 40 })); O.use(M.cast).rbox(-.28, .29, -2.53, .12, .06, .34, .012); }
  O.use(M.cast).tube([[.30, .40, -2.82], [.30, .40, -1.66]], .046, { seg: 11 }); O.at([.36, .24, -2.16], null, g => { g.use(M.cast).lathe([[0, -.09], [.06, -.09], [.105, -.065], [.112, -.025], [.074, 0], [.068, .036], [.094, .055], [.100, .092], [.056, .118], [0, .118]], lo ? 12 : 24, { axis: 'z', crease: 35 }); g.use(M.exhaust).tube([[.03, -.04, .08], [.06, -.14, .30], [.0, -.22, .62], [-.03, -.26, 1.04]], .050, { seg: 10, f: .10 }); });
  O.at([0, .34, -2.955], null, g => { g.use(M.cast).lathe([[0, -.02], [.09, -.02], [.096, .012], [.096, .036]], 18, { axis: 'z' }); g.use(M.blackPoly); const n = lo ? 5 : 9; for (let i = 0; i < n; i++) g.at([0, 0, -.04], [0, 0, i / n * 6.2832], q => q.at([0, .20, 0], [0, .5, 0], w => w.rbox(0, 0, 0, .10, .27, .006, 0))); });
  // bell housing, ten-speed box, transfer case, cradle
  O.at([0, .15, -1.57], null, g => g.lathe([[0, 0], [.285, 0], [.297, .025], [.285, .06], [.245, .22], [.22, .25], [0, .25]], lo ? 14 : 28, { axis: 'z', crease: 40 }));
  O.use(M.castAlu).rbox(0, .075, -.98, .42, .36, .72, .034); O.use(M.cast).rbox(.03, -.205, -.28, .40, .30, 1.02, .040); O.use(M.cast).rbox(0, .02, -.44, .34, .26, .36, .03); if (!lo) for (let i = 0; i < 7; i++) { O.use(M.castAlu).rbox(0, .075, -1.28 + i * .10, .434, .345, .013, .004); O.use(M.cast).rbox(.03, -.205, -.70 + i * .14, .415, .285, .014, .004); }
  O.use(M.skid).hexa([[-.38, -.385, -.76], [.38, -.385, -.76], [-.38, -.372, -.76], [.38, -.372, -.76], [-.38, -.385, .16], [.38, -.385, .16], [-.38, -.372, .16], [.38, -.372, .16]], .003); O.use(M.frame); for (const s of [-1, 1]) for (const z of [-.68, .10]) O.bar([s * .37, -.378, z], [s * .41, -.22, z], .06, .012, .002, [0, 0, 1]);
  // shafts: transfer case -> front, -> middle axle, middle axle -> last axle
  const shaft = (A, E, bs, bt, bp, r) => { const a = v3(...A), e = v3(...E), d = e.clone().sub(a).normalize(), z = Math.sign(e.z - a.z), at = t => a.clone().addScaledVector(d, t), L = a.distanceTo(e);
    O.rigid(bs, () => { O.use(X.axle).tube([at(.10), at(.13), at(L - .13), at(L - .10)], r, { seg: lo ? 9 : 18, f: 0, rad: t => t < .001 || t > .999 ? .6 : 1 }); O.use(M.shockRod).tube([at(.13), at(Math.min(.30, L * .4))], r * 1.12, { seg: lo ? 8 : 14, f: 0 }); for (const p of [at(0), at(L)]) O.use(M.cast).at(p.toArray(), null, g => { g.cyl(.024, .150, 10, { axis: 'x' }); g.cyl(.024, .150, 10, { axis: 'y' }); }); for (const [p, k] of [[at(0), 1], [at(L), -1]]) for (const s of [-1, 1]) O.use(M.cast).bar(p.clone().add(v3(s * .066, 0, 0)).toArray(), p.clone().add(v3(s * .036, 0, 0)).addScaledVector(d, k * .115).toArray(), .020, .056, .004); });
    for (const [b, p, k] of [[bt, a, -z], [bp, e, z]]) O.rigid(b, () => { for (const s of [-1, 1]) O.use(M.cast).bar([p.x, p.y + s * .066, p.z], [p.x, p.y + s * .040, p.z + k * .072], .020, .056, .004, [1, 0, 0]); O.use(M.cast).at([p.x, p.y, p.z + k * .075], null, g => g.cyl(.088, .024, lo ? 10 : 20, { axis: 'z', wear: 1 })); if (!lo) for (let i = 0; i < 6; i++) O.use(M.zinc).bolt([p.x + .070 * Math.cos(i * 1.047 + .5), p.y + .070 * Math.sin(i * 1.047 + .5), p.z + k * .062], [0, 0, -k], .008); }); };
  shaft(HARD.tcF, HARD.pinF, B.DSF, B.TCF, B.PNF, .046); shaft(HARD.tcR, HARD.pinR, B.DSR, B.TCR, B.PNR, .050); shaft(HARD.tcT, HARD.pinT, B.DST, B.TCT, B.PNT, .044);
  O.use(M.cast).at([PX, HARD.tcF[1], -.80], null, g => g.lathe([[.070, .06], [.074, .02], [.060, -.004]], 16, { axis: 'z' })); O.use(M.cast).at([0, HARD.tcR[1], .235], null, g => g.lathe([[.060, .0], [.078, -.02], [.078, -.05]], 16, { axis: 'z' }));
  O.rigid(B.AXR, () => O.use(X.hub).at([0, Y + .05, Z2], null, g => g.lathe([[.115, .13], [.092, .20], [.078, .27], [0, .272]].reverse().map(p => [p[0], p[1]]), lo ? 12 : 22, { axis: 'z', crease: 35 }))); // through-drive output
  // radiator tanks, hoses, air receivers along the frame
  O.use(M.blackPoly).rbox(0, .985, -3.06, .90, .07, .10, .012); O.rbox(0, .15, -3.06, 1.02, .07, .10, .012); O.use(M.hose).tube([[.34, .98, -3.01], [.32, .88, -2.92], [.12, .70, -2.86]], .038, { seg: 9, f: .06 }); O.use(X.brushed).tube([[-.42, .90, -3.0], [-.44, .86, -2.86], [-.40, .72, -2.70], [-.28, .60, -2.62]], .044, { seg: lo ? 8 : 14, f: .10 });
  for (const [x, z] of [[-.20, .78], [.20, .78], [0, 3.12]]) { if (z > 3) continue; O.use(X.galv).at([x, .02, z], null, g => g.lathe([[0, -.26], [.05, -.254], [.096, -.222], [.100, -.21], [.100, .21], [.096, .222], [.05, .254], [0, .26]], lo ? 10 : 22, { axis: 'z', crease: 40 })); }
  O.use(M.brass); for (let i = 0; i < 3; i++) O.tube([[.446, -.05 - i * .025, -1.2], [.446, -.05 - i * .025, 1.0], [.446, -.05 - i * .025, 3.0]], .005, { seg: 5, f: 0 });
}
