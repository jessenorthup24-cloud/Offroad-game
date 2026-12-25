// Gila bodywork: flat-sided two-door shell with fenders cut up to the shoulder line, cream spear and hard roof, octagon lamps, scoop, outer cage, stub bumper.
import * as THREE from 'three';
import { smooth } from '../noise.js';
import { v3 } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { hook } from '../truck-body.js';
import { ZF, ZR } from './gila-dims.js';
import { C, letters, oct } from './gila-parts.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// ---- master surfaces ---------------------------------------------------------------------------------------------------------
const TOP = .604, S0 = .438, S1 = .536;                                              // belt height, lower and upper edge of the spear
export function sideX(z, y) { return smin(.800, .800 - .10 * (y - S1), .015) - .034 * smooth(.08, -.10, y) - .030 * smooth(-1.05, -1.75, z) - .014 * smooth(1.2, 1.75, z) - .009 * smooth(.215, .185, y); }
const SIDE = off => { const f = (z, y, o) => o.set(sideX(z, y) + off, y, z); f.cuts = [.180, .190, .200, .210, .220]; return f; }, SIDEc = off => (z, y, o) => o.set(sideX(z, y) + off, y, z);
const CABX = y => .762 - .195 * (y - TOP), CAB = off => (z, y, o) => o.set(CABX(y) + off, y, z);
const faceZ = x => -1.762 + .046 * (x / .77) ** 2;
export const screenZ = (x, y) => -.600 + (y - TOP) * .36 - .020 * (1 - (x / .66) ** 2);
export const hoodY = (x, z) => .614 - .008 * (x / .6) ** 2 - .026 * smooth(-1.50, -1.76, z) + .012 * smooth(.335, .305, Math.abs(x)) * smooth(-1.70, -1.60, z);
const roofY = (x, z) => 1.182 - .016 * (x / .65) ** 2 - .010 * smooth(-.30, -.42, z) + (Math.abs(x) < .56 ? .0055 * (.5 + .5 * Math.cos(x * 38)) ** 3 * smooth(-.34, -.26, z) * smooth(1.40, 1.32, z) : 0);
const tail = 1.742, TZ = (x, y, o) => o.set(x, y, tail + .004 - .012 * (x / .7) ** 2);

export function buildBody(G) {
  const { P, O, L, W } = G, lo = O.detail < .7, all = [P, O, L, W];
  const sym = fn => { fn(1); for (const g of all) g.push(new THREE.Matrix4().makeScale(-1, 1, 1)); fn(-1); for (const g of all) g.pop(); };
  sides(P, O, L, sym, lo); rear(P, O, L, sym, lo); face(P, O, L, sym, lo); bonnet(P, O, sym, lo); screen(P, O, W, sym, lo); hardtop(P, O, sym, lo); flares(O, sym, lo); cage(O, L, sym, lo); bumpers(O, L, sym, lo); kit(O, sym, lo);
}

// ---- fender, door and quarter: three pressings a side, each with its piece of the cream spear --------------------------------------
function sides(P, O, L, sym, lo) {
  const top = { r: .030, d: .185 }, jam = { r: .007, d: .035 }, arch = { r: .010, d: .045 };
  sym(() => {
    P.use(M.paint).panel([[-.574, -.060, jam], [-.574, TOP, { ...top, c: .012 }], [-1.728, TOP, { r: .010, d: .05, c: .03 }], [-1.728, .335, { ...arch, c: .02 }], [-1.640, .405, { ...arch, c: .05 }], [-.985, .405, { ...arch, c: .10 }], [-.800, .150, { ...arch, c: .10 }], [-.725, -.060, { r: .008, c: .015 }]], SIDE(0), { r: .010, d: .035, step: .12, maxLen: .26 });
    P.panel([[-.562, -.060, { r: .008, d: .03, c: .02 }], [.450, -.060, { ...jam, c: .035 }], [.450, TOP, { r: .016, d: .060, c: .02 }], [-.562, TOP, { ...jam, c: .02 }]], SIDE(0), { r: .007, d: .035, step: .12, maxLen: .26 });
    P.panel([[.462, TOP, jam], [.462, -.060, { r: .008, c: .02 }], [.725, -.060, { ...arch, c: .015 }], [.800, .150, { ...arch, c: .10 }], [.985, .405, { ...arch, c: .10 }], [1.612, .405, { ...arch, c: .05 }], [1.690, .300, { ...arch, c: .05 }], [tail - .004, .290, { r: .018, d: .05, c: .015 }], [tail - .004, TOP, { r: .016, d: .060, c: .02 }]], SIDE(0), { r: .010, d: .035, step: .12, maxLen: .26 });
    // spear: starts behind an amber marker on the nose, kicks up into the roof pillar
    const sp = { r: .003, d: .007, c: .004, maxLen: .3 };
    P.use(C.cream).panel([[-1.600, S0], [-.582, S0], [-.582, S1], [-1.600, S1]], SIDEc(.0045), sp); P.panel([[-.554, S0], [.442, S0], [.442, S1], [-.554, S1]], SIDEc(.0045), sp);
    P.panel([[.470, S0], [1.724, S0], [1.724, .590, { c: .012 }], [1.090, .590, { c: .05 }], [.930, S1, { c: .05 }], [.470, S1]], SIDEc(.0045), sp);
    O.use(M.alu); for (const [y, d] of [[S0 - .0055, 0], [S1 + .0055, 0]]) for (const [a, b] of [[-1.600, -.582], [-.554, .442], [.470, y > .5 ? .925 : 1.724]]) O.panel([[a, y - .003], [b, y - .003], [b, y + .003], [a, y + .003]], SIDEc(.0068), { r: .002, d: .008, c: .001, step: 9, maxLen: lo ? .9 : .4 });
    O.use(M.blackPoly).panel([[-1.708, S0 - .012], [-1.612, S0 - .012], [-1.612, S1 + .012], [-1.708, S1 + .012]], SIDEc(.006), { r: .004, d: .012, c: .030 }); L.use(M.lampIndF).panel([[-1.698, S0 - .002], [-1.622, S0 - .002], [-1.622, S1 + .002], [-1.698, S1 + .002]], SIDEc(.011), { r: .005, d: .008, c: .024 });
    // inner skins, because the windows are open
    const sk = { hint: [-1, 0, 0], r: .002, d: .004, wear: 0, maxLen: .6, tol: .004 }; O.use(C.liner).panel([[-.60, -.02], [.72, -.02], [.80, .15], [.985, .44], [1.72, .44], [1.72, .595], [-.60, .595]], SIDEc(-.062), sk);
    O.use(C.tube).rbox(sideX(-.05, TOP) - .035, TOP + .001, -.056, .050, .008, .98, .003); O.rbox(sideX(1.1, TOP) - .040, TOP + .001, 1.10, .056, .008, 1.24, .003);
    // door furniture: paddle handle in a dish, hinges, lock
    O.at([sideX(.36, .575) + .001, .574, .345], null, g => { g.use(M.voidBlack).rbox(0, 0, 0, .003, .034, .120, .001); g.use(C.tube).rbox(.008, .002, .004, .012, .016, .112, .004); g.rbox(.003, .0, -.056, .012, .036, .014, .003); g.use(M.zinc).at([.004, -.001, .078], null, q => q.cyl(.009, .008, 12, { axis: 'x' })); });
    for (const y of [.020, .330]) O.at([sideX(-.568, y) + .010, y, -.566], null, g => { g.use(C.tube).cyl(.0115, .070, 10, { wear: 1 }); for (const d of [-1, 1]) { g.rbox(-.004, 0, d * .032, .008, .052, .050, .002); g.bolt([.001, .014, d * .040], [1, 0, 0], .0055); g.bolt([.001, -.014, d * .040], [1, 0, 0], .0055); } });
    // rocker guard: bolted alloy plate under the lower crease
    O.use(M.skid).panel([[-.545, -.046], [.435, -.046], [.435, .085], [-.545, .085]], SIDEc(.006), { r: .003, d: .010, c: .014, maxLen: .5 }); if (!lo) for (let i = 0; i < 6; i++) for (const y of [-.030, .070]) O.use(M.zinc).bolt([sideX(-.51 + i * .182, y) + .006, y, -.51 + i * .182], [1, 0, 0], .0052);
    // wheel boxes, arch liners front and rear, open in the middle of the front so the coilover and headers show
    O.use(C.liner).hexa([[.430, .058, .76], [.725, .058, .76], [.430, .430, .90], [.725, .430, .90], [.430, .058, 1.70], [.725, .058, 1.70], [.430, .430, 1.70], [.725, .430, 1.70]], .016);
    O.use(M.liner).rbox(.61, .412, 1.31, .30, .012, .76, .002); O.rbox(.432, .15, 1.24, .010, .50, 1.00, .002); O.hexa([[.42, -.07, .690], [.75, -.07, .690], [.42, .40, .930], [.75, .40, .930], [.42, -.07, .678], [.75, -.07, .678], [.42, .40, .918], [.75, .40, .918]], 0);
    O.rbox(.700, .450, -1.33, .140, .010, .78, .002); for (const [z0, z1] of [[-1.70, -1.42], [-1.02, -.675]]) O.hexa([[.400, .06, z0], [.408, .06, z0], [.60, .450, z0], [.608, .450, z0], [.400, .06, z1], [.408, .06, z1], [.60, .450, z1], [.608, .450, z1]], 0); O.hexa([[.42, -.07, -.690], [.75, -.07, -.690], [.42, .40, -.930], [.75, .40, -.930], [.42, -.07, -.678], [.75, -.07, -.678], [.42, .40, -.918], [.75, .40, -.918]], 0);
    if (!lo) for (const z of [-1.44, -1.24, -1.04]) O.use(M.zinc).bolt([sideX(z, TOP) - .055, TOP + .0005, z], [0, 1, 0], .006);
  });
  // cabin tub, dark structure behind the shut lines, firewall seen through the arch
  O.use(C.liner).rbox(0, .066, 1.13, 1.50, .012, 1.20, .003); for (let i = 0; i < 7; i++) O.rbox(-.33 + i * .11, .074, 1.18, .055, .010, 1.04, .004); O.rbox(0, .062, .548, 1.40, .10, .012, .003);
  O.use(M.jamb); for (const s of [-1, 1]) for (const z of [-.568, .456]) O.rbox(s * .752, .27, z, .060, .62, .030, 0); O.use(M.liner).rbox(0, .26, -.672, 1.36, .64, .014, .003);
}

// ---- tail: short drop gate, stacked octagon lamps --------------------------------------------------------------------------------------
function rear(P, O, L, sym, lo) {
  sym(() => {
    P.use(M.paint).panel([[.505, .130], [.700, .130], [.768, .300, { c: .03 }], [.782, .440], [.774, TOP], [.505, TOP]], TZ, { hint: [0, 0, 1], r: .012, d: .035, c: .020 });
    for (const [y, a, b] of [[.505, M.lampTail, M.lampBrake], [.372, M.lampInd, M.lampRev]]) { O.at([.640, y, tail - .003], null, g => { g.use(C.tube).prism(oct(.062, .42, { r: .004 }), .022, { r: .004, back: false, holes: lo ? [] : [oct(.051, .42, { r: .003, d: .010 })] }); g.use(M.chrome).prism(oct(.050, .42, { r: 0 }), .001, { r: .0005, back: false }); if (!lo) for (const [x, q] of [[.054, 0], [-.054, 0]]) g.use(M.zinc).bolt([x, q, .000], [0, 0, 1], .0036); });
      L.at([.640, y, tail + .003], null, g => { g.use(a).prism(oct(.049, .42), .010, { r: .004, back: false, holes: [oct(.027, .42, { r: .002, d: .004 })] }); g.use(b).prism(oct(.025, .42), .008, { r: .004, back: false }); }); }
  });
  const gate = (x, y, o) => o.set(x, y, tail + .004 - .012 * (x / .7) ** 2 - .010 * smooth(.44, .41, Math.abs(x)) * smooth(.190, .215, y) * smooth(.420, .395, y));
  P.use(M.paint).panel([[-.496, .130], [.496, .130], [.496, TOP], [-.496, TOP]], gate, { hint: [0, 0, 1], r: .010, d: .035, c: .018, maxLen: .2, tol: .001 }); P.use(C.cream).panel([[-.470, S0], [.470, S0], [.470, S1], [-.470, S1]], (x, y, o) => { TZ(x, y, o); o.z += .0045; }, { hint: [0, 0, 1], r: .003, d: .007, c: .006, maxLen: .4 });
  O.at([0, (S0 + S1) / 2, tail + .0105], null, g => letters(g, 'GILA', .052, .0085, .005, M.blackPoly, 2.1));
  O.use(C.liner).rbox(0, .33, tail - .038, 1.44, .53, .012, .003); O.use(M.blackPoly).rbox(0, TOP + .003, tail - .018, 1.02, .010, .050, .003);
  for (const s of [-1, 1]) O.at([s * .400, .122, tail + .012], null, g => { g.use(C.tube).cyl(.011, .10, 8, { axis: 'x' }); g.rbox(0, .026, -.002, .08, .044, .008, .002); }); O.at([0, .400, tail + .002], null, g => { g.use(M.voidBlack).rbox(0, 0, 0, .110, .034, .006, .001); g.use(C.tube).rbox(0, .002, .008, .096, .012, .012, .004); });
  // filler on the left quarter
  O.at([-sideX(.60, .30), .300, .580], [0, 0, Math.PI / 2], g => { g.use(C.tube).lathe([[.058, -.004], [.058, .005], [.052, .009], [.044, .009], [.042, -.004]], 22, { wear: 1 }); g.use(M.alu).lathe([[.041, 0], [.039, .010], [.034, .014], [0, .015]], 18, { wear: .5 }); g.rbox(0, .018, 0, .010, .010, .056, .003); if (!lo) for (let i = 0; i < 6; i++) g.use(M.zinc).bolt([.051 * Math.cos(i * 1.047), .008, .051 * Math.sin(i * 1.047)], [0, 1, 0], .0034); });
}

// ---- face: two slanted openings either side of a painted snout, octagon lamps, hex mesh, scale badge ------------------------------------
const inX = y => .118 + .62 * (y - .372);                                           // inner edge of each opening: the snout widens upwards
function face(P, O, L, sym, lo) {
  const F = d => (x, y, o) => o.set(x, y, faceZ(x) + d + .05 * (y - .47) ** 2 - .030 * smooth(.30, .02, Math.abs(x))), op = [[inX(.372), .372], [.700, .372], [.700, .568], [inX(.568), .568]], hole = op.map((p, i) => [...p, { c: i === 1 || i === 2 ? .062 : .030, r: .010, d: .075 }]);
  P.use(M.paint).panel([[-.768, .330], [-.16, .330, { c: .05 }], [-.10, .305, { c: .05 }], [.10, .305, { c: .05 }], [.16, .330, { c: .05 }], [.768, .330], [.768, .603, { r: .022 }], [-.768, .603]], F(0), { hint: [0, 0, -1], r: .024, d: .060, c: .040, step: .11, maxLen: .16, tol: .0009, holes: [hole, hole.map(p => [-p[0], p[1], p[2]]).reverse()] });
  sym(() => { O.use(M.voidBlack).grid(5, 1, (u, v, o) => { const x = .08 + .64 * u; o.set(x, .355 + .225 * v, faceZ(x) + .072); }, [0, 0, -1]); O.use(M.liner).grid(5, 1, (u, v, o) => { const x = .72 * u; o.set(x, .345 + .245 * v, faceZ(x) + .086); }, [0, 0, 1]); O.use(M.alu).rim(op.map((p, i) => [...p, { c: i === 1 || i === 2 ? .062 : .030 }]), F(-.001), .0042, { hint: [0, 0, -1], inset: -.006, hole: true, seg: 6 }); });
  // lamps
  sym(() => { const x = .575, y = .470, z = faceZ(x) + .010, yaw = -Math.atan(2 * .046 * x / .77 ** 2);
    O.at([x, y, z], [0, Math.PI + yaw, 0], g => { g.use(M.blackPoly).prism(oct(.0935, .40), .060, { r: .006, back: false, holes: [oct(.079, .40, { r: .004, d: .040 })] }); g.at([0, 0, -.026], null, q => q.use(C.bowl).prism(oct(.080, .40), .002, { r: .001, back: false })); if (!lo) { g.at([0, 0, -.020], null, q => q.use(M.chrome).lathe([[.054, -.004], [.058, .010], [.054, .014], [.049, .010]], 28, { axis: 'z' })); for (const [a, b] of [[.0865, .036], [.0865, -.036], [-.0865, .036], [-.0865, -.036]]) g.use(M.zinc).bolt([a, b, 0], [0, 0, 1], .0030); } });
    L.at([x, y, z], [0, Math.PI + yaw, 0], g => { g.at([0, 0, -.010], null, q => q.use(M.lampDRL).prism(oct(.0775, .40), .008, { r: .003, back: false, holes: [oct(.0655, .40, { r: .002, d: .006 })] })); g.at([0, 0, -.022], null, q => q.use(C.optic).lathe([[.050, 0], [.046, .010], [.036, .018], [.020, .023], [0, .0245]], lo ? 14 : 28, { axis: 'z' })); }); });
  // mesh: real hexagons in high detail, a coarse lattice in low
  const zM = x => faceZ(x) + .022, seg = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w, a = zM(x0), b = zM(x1); O.hexa([[x0 - nx, y0 - ny, a], [x0 + nx, y0 + ny, a], [x1 - nx, y1 - ny, b], [x1 + nx, y1 + ny, b], [x0 - nx, y0 - ny, a + .006], [x0 + nx, y0 + ny, a + .006], [x1 - nx, y1 - ny, b + .006], [x1 + nx, y1 + ny, b + .006]], 0, { skip: '+z' }); };
  sym(() => { O.use(C.hex); if (lo) { for (let i = 0; i < 6; i++) { const x = .185 + i * .055; seg(x, x < .25 ? .378 : .374, x, x < .24 ? .47 : .566, .006); } for (const y of [.420, .520]) seg(inX(y), y, .474, y, .005); } else { const a = .0175, dx = a * 1.5, dy = a * Math.sqrt(3); for (let i = 4; i <= 19; i++) for (let j = 0; j < 7; j++) { const cx = i * dx, cy = .374 + j * dy + (i & 1 ? dy / 2 : 0), p = k => [cx + a * Math.cos(k * Math.PI / 3), cy + a * Math.sin(k * Math.PI / 3)]; for (const k of [0, 1, 2]) { const A = p(k), B = p(k + 1); if (Math.max(A[1], B[1]) > .568 || Math.min(A[1], B[1]) < .371 || Math.max(A[0], B[0]) > .482 || A[0] < inX(A[1]) - .012 || B[0] < inX(B[1]) - .012) continue; seg(...A, ...B, .0025); } } }
    // two short cream bars that run back from the snout toward the lamp
    P.use(C.cream); for (const y of [.436, .504]) P.hexa([[inX(y - .008) - .010, y - .008, faceZ(.15) - .004], [.462, y - .008, faceZ(.46) + .008], [inX(y + .008) - .010, y + .008, faceZ(.15) - .004], [.462, y + .008, faceZ(.46) + .008], [inX(y - .008) - .010, y - .008, faceZ(.15) + .018], [.462, y - .008, faceZ(.46) + .028], [inX(y + .008) - .010, y + .008, faceZ(.15) + .018], [.462, y + .008, faceZ(.46) + .028]], .003); });
  // badge: octagon with four scales
  const q = v3(0, 0, 0); F(0)(0, .468, q); O.at([0, .468, q.z - .006], [0, Math.PI, 0], g => { g.use(M.alu).prism(oct(.046, .40), .010, { r: .003, back: false }); g.at([0, 0, .0008], null, k => k.use(C.cream).prism(oct(.040, .40), .002, { r: .001, back: false })); for (const [x, y] of [[0, .017], [-.0165, 0], [.0165, 0], [0, -.017]]) g.at([x, y, .0024], [0, 0, Math.PI / 4], k => k.use(M.blackPoly).rbox(0, 0, 0, .0185, .0185, .003, .001)); });
}

// ---- bonnet: one flat panel, rear-facing scoop, louvres, pins, limb-riser eyes --------------------------------------------------------------
function bonnet(P, O, sym, lo) {
  const n = lo ? 4 : 8, front = []; for (let i = 0; i <= n; i++) { const x = .604 - 1.208 * i / n; front.push([x, faceZ(x) + .006, i === n ? { r: .010, d: .028, c: .03 } : { r: .016, d: .03, c: i === 0 ? .03 : 0 }]); }
  P.use(M.paint).panel([[-.612, -.660, { r: .008, d: .03, c: .014 }], [.612, -.660, { r: .010, d: .028, c: .014 }], ...front], (x, z, o) => o.set(x, hoodY(x, z), z), { hint: [0, 1, 0], step: .08, tol: .0009, maxLen: .28 });
  P.panel([[-.690, -.574, { r: .005, d: .03, c: .012 }], [.690, -.574, { r: .005, d: .03, c: .012 }], [.690, -.650], [-.690, -.650]], (x, z, o) => o.set(x, .612 - .010 * (x / .6) ** 2, z), { hint: [0, 1, 0], r: .006, d: .03, c: .012 }); O.use(M.voidBlack); for (let i = 0; i < 13; i++) if (Math.abs(i - 6) > 2) O.rbox(-.42 + i * .07, .6135 - .010 * ((-.42 + i * .07) / .6) ** 2, -.606, .046, .002, .026, 0);
  // scoop: grows out of the bonnet and breathes from the base of the windscreen
  const y0 = z => hoodY(0, z) - .004; P.hexa([[-.215, y0(-1.52), -1.52], [.215, y0(-1.52), -1.52], [-.200, y0(-1.52) + .010, -1.50], [.200, y0(-1.52) + .010, -1.50], [-.250, y0(-.80), -.790], [.250, y0(-.80), -.790], [-.232, y0(-.80) + .092, -.815], [.232, y0(-.80) + .092, -.815]], .013); O.use(M.voidBlack).hexa([[-.222, y0(-.80) + .010, -.800], [.222, y0(-.80) + .010, -.800], [-.208, y0(-.80) + .076, -.816], [.208, y0(-.80) + .076, -.816], [-.222, y0(-.80) + .010, -.7885], [.222, y0(-.80) + .010, -.7885], [-.208, y0(-.80) + .076, -.8075], [.208, y0(-.80) + .076, -.8075]], 0);
  O.use(C.tube); for (let i = 0; i < 7; i++) { const x = -.18 + i * .06; O.bar([x, y0(-.8) + .008, -.786], [x * .95, y0(-.8) + .078, -.805], .006, .004, .001); }
  sym(() => {
    for (let i = 0; i < 7; i++) { const z = -1.405 + i * .072, x0 = .370, x1 = .520; O.use(M.voidBlack).hexa([[x0, hoodY(x0, z) - .001, z + .020], [x1, hoodY(x1, z) - .001, z + .020], [x0, hoodY(x0, z) + .010, z + .018], [x1, hoodY(x1, z) + .010, z + .018], [x0, hoodY(x0, z) - .001, z + .0235], [x1, hoodY(x1, z) - .001, z + .0235], [x0, hoodY(x0, z) + .009, z + .0205], [x1, hoodY(x1, z) + .009, z + .0205]], 0); P.use(M.paint).hexa([[x0 - .008, hoodY(x0, z) - .003, z - .028], [x1 + .008, hoodY(x1, z) - .003, z - .028], [x0 - .002, hoodY(x0, z) + .002, z - .022], [x1 + .002, hoodY(x1, z) + .002, z - .022], [x0 - .008, hoodY(x0, z) - .003, z + .021], [x1 + .008, hoodY(x1, z) - .003, z + .021], [x0, hoodY(x0, z) + .013, z + .021], [x1, hoodY(x1, z) + .013, z + .021]], .003); }
    for (const [x, z] of [[.545, -1.660], [.560, -.735]]) O.at([x, hoodY(x, z), z], null, g => { g.use(M.alu).lathe([[.026, 0], [.026, .003], [.022, .005], [.010, .005], [.009, .003]], 18, { wear: .5 }); g.use(M.zinc).lathe([[.007, 0], [.007, .022], [.004, .025], [0, .025]], 10); g.tube([[.020, .014, .004], [-.022, .014, -.004]], .0016, { seg: 4 }); });
    O.use(C.tube).at([.440, .612, -.655], null, g => { g.rbox(0, .003, -.030, .05, .007, .055, .002); g.cyl(.007, .052, 8, { axis: 'x' }); });
    // limb riser: cable from the fender tip to the cage
    const A = [.700, .612, -1.665], B = [.700, 1.190, -.452]; O.use(C.tube).at(A, null, g => { g.rbox(0, .002, 0, .034, .008, .060, .002); g.tube([[0, .004, .016], [0, .034, .010], [0, .034, -.010], [0, .004, -.016]], .0050, { seg: 7, f: .012 }); }); O.use(C.cable).tube([[A[0], A[1] + .032, A[2]], [.700, .885, -1.075], B], .0032, { seg: 5, f: 0 }); for (const t of [.06, .94]) { const p = k => A[k] + (k === 1 ? .032 : 0) + (B[k] - A[k] - (k === 1 ? .032 : 0)) * t, q = k => A[k] + (k === 1 ? .032 : 0) + (B[k] - A[k] - (k === 1 ? .032 : 0)) * (t < .5 ? t + .035 : t - .035); O.use(M.zinc).tube([[p(0), p(1), p(2)], [q(0), q(1), q(2)]], .0066, { seg: 6 }); }
  });
}

// ---- upright windscreen, chopped 60 mm, body-colour frame, wipers -----------------------------------------------------------------------------
export const WIPE = { axis: [0, -.3387, .9409], L: [-.42, .640, screenZ(-.42, .640) - .012], R: [.05, .640, screenZ(.05, .640) - .012], sweep: 1.85, radius: .40 };
function screen(P, O, W, sym, lo) {
  const SCR = d => (x, y, o) => o.set(x, y, screenZ(x, y) + d), ws = [[-.676, .655], [.676, .655], [.616, 1.105], [-.616, 1.105]];
  P.use(M.paint).panel([[-.728, .606], [.728, .606], [.662, 1.160], [-.662, 1.160]], SCR(0), { hint: [0, .4, -1], r: .010, d: .045, c: .030, maxLen: .3, holes: [ws.map(p => [...p, { r: .006, d: .024, c: .040 }])] });
  O.use(M.blackPoly).panel([[-.724, .608], [.724, .608], [.658, 1.158], [-.658, 1.158]], SCR(.044), { hint: [0, -.4, 1], r: .004, d: .008, c: .030, wear: 0, maxLen: .5, tol: .004, holes: [ws.map(p => [...p, { r: .003, d: .006, c: .040 }])] });
  W.use(M.windscreen).panel(ws.map(p => [...p, { c: .038 }]), SCR(.012), { hint: [0, 0, -1], r: .001, d: .002, maxLen: .3 }); O.use(M.rubber).rim(ws.map(p => [...p, { c: .038 }]), SCR(0), .008, { hint: [0, .4, -1], inset: .005, depth: .003, hole: true }); O.rim(ws.map(p => [...p, { c: .038 }]), SCR(.044), .007, { hint: [0, -.4, 1], inset: .004, depth: 0, hole: true, seg: 5 });
  sym(() => { O.use(C.tube).tube([[.770, .700, -.545], [.880, .745, -.560], [.925, .800, -.555]], .0085, { seg: 7, f: .05 }); O.at([.930, .870, -.560], [0, -.10, 0], g => { g.use(M.blackPoly).panel(oct(.082, .38, { c: .008 }), (x, y, o) => o.set(x * .92, y * 1.1, -.026 + 1.6 * x * x + 1.2 * y * y), { hint: [0, 0, -1], r: .014, d: .040, c: .01 }); g.use(M.blackPoly).prism(oct(.081, .38).map(p => [p[0] * .92, p[1] * 1.1, { c: 0 }]), .004, { r: .002 }); g.at([0, 0, .005], null, q => q.use(M.mirror).prism(oct(.071, .38).map(p => [p[0] * .92, p[1] * 1.1, { c: 0 }]), .005, { r: .001 })); }); O.use(C.tube).rbox(.768, .680, -.548, .014, .060, .040, .003); });
  for (const [b, p0] of [[BONE.WIPL, WIPE.L], [BONE.WIPR, WIPE.R]]) O.rigid(b, () => { const p = (x, y, k) => [p0[0] + x, p0[1] + y, screenZ(p0[0] + x, p0[1] + y) - k]; O.use(C.tube).at(p0, [-Math.PI / 2 + .346, 0, 0], g => g.cyl(.011, .022, 12)); O.tube([p(0, 0, .016), p(.08, .018, .020), p(.20, .042, .014)], .0045, { seg: 6, f: .03 }); O.bar(p(.01, .036, .010), p(.38, .050, .010), .006, .010, .0015); O.use(M.rubber).bar(p(0, .034, .002), p(.39, .048, .002), .010, .003, 0); });
}

// ---- hard roof on forward-leaning rear pillars, window nets -------------------------------------------------------------------------------------
function hardtop(P, O, sym, lo) {
  P.use(C.cream).panel([[-.660, -.418, { r: .020, d: .040, c: .05 }], [.660, -.418, { r: .024, d: .055, c: .05 }], [.660, 1.490, { r: .016, d: .045, c: .07 }], [-.660, 1.490, { r: .024, d: .055, c: .07 }]], (x, z, o) => o.set(x, roofY(x, z), z), { hint: [0, 1, 0], step: .10, maxLen: .30, tol: .0012 });
  O.use(M.headliner).grid(lo ? 3 : 6, lo ? 3 : 8, (u, v, o) => { const x = -.640 + 1.28 * u, z = -.395 + 1.86 * v; o.set(x, 1.182 - .016 * (x / .65) ** 2 - .034, z); }, [0, -1, 0]);
  const win = [[.592, .668], [1.590, .668], [1.420, 1.076], [.508, 1.076]].map(p => [...p, { c: .065, r: .008, d: .030 }]), out = [[.460, .608, { c: .012 }], [1.726, .608, { c: .012, r: .014 }], [1.488, 1.168, { c: .03 }], [.345, 1.168, { c: .02 }]];
  sym(() => {
    P.use(C.cream).panel(out, CAB(0), { r: .010, d: .030, c: .02, maxLen: .3, step: .12, holes: [win] }); O.use(C.liner).panel(out.map(p => [p[0], p[1], { c: .02 }]), CAB(-.031), { hint: [-1, 0, 0], r: .002, d: .004, wear: 0, maxLen: .6, tol: .004, holes: [win.map(p => [p[0], p[1], { c: .065, r: .001, d: .001 }])] }); O.use(M.rubber).rim(win.map(p => [p[0], p[1], { c: .065 }]), CAB(0), .0085, { inset: .001, depth: .004, hole: true, seg: lo ? 5 : 8 });
    if (!lo) for (const [z, y] of [[.50, .640], [.74, .640], [1.0, .640], [1.26, .640], [1.52, .640], [1.655, .690], [1.565, .90], [1.475, 1.11], [.408, 1.10], [.452, .85]]) O.use(M.zinc).bolt([CABX(y), y, z], [1, .2, 0], .0055);
    // webbing nets: rear quarter window and door opening
    const net = (z0, z1, y0, y1, s0, s1, nz, ny) => { O.use(C.net); const Z = (u, y) => z0 + (z1 - z0) * u + (y - y0) * (s0 + (s1 - s0) * u), w = lo ? .010 : .0085; for (let i = 0; i <= nz; i++) { const u = i / nz; O.bar([CABX(y0) - .022, y0, Z(u, y0)], [CABX(y1) - .022, y1, Z(u, y1)], .002, w * 2, 0, [0, 0, 1]); } for (let j = 0; j <= ny; j++) { const y = y0 + (y1 - y0) * j / ny; O.bar([CABX(y) - .0245, y, Z(0, y)], [CABX(y) - .0245, y, Z(1, y)], .002, w * 2, 0, [0, 1, 0]); } };
    net(.600, 1.580, .672, 1.070, -.20, -.42, lo ? 6 : 10, lo ? 3 : 5);
    // rain channel over the door, front quarter post tube
    O.use(M.blackPoly).tube([[.668, 1.146, -.395], [.672, 1.146, .345]], .009, { seg: 6 }); O.use(C.tube).tube([[.738, .612, -.522], [.655, 1.140, -.362]], .013, { seg: 8 });
  });
  // rear header and hinge blocks of the removed hatch
  O.use(C.tube).tube([[-.630, 1.140, 1.475], [.630, 1.140, 1.475]], .014, { seg: 8 }); for (const s of [-1, 1]) O.use(C.tube).rbox(s * .40, 1.168, 1.484, .07, .03, .026, .004);
}

// ---- bolt-on steel lips round the raised arches ----------------------------------------------------------------------------------------------------
export const FLAPS = [[.090, -.700], [.090, -.700], [.270, 1.735], [.270, 1.735]];
function flares(O, sym, lo) {
  const lip = (pts, w) => { const Pp = O.fillet(pts.map(p => v3(0, p[1], p[0])), .10, lo ? 2 : 6, false); O.use(C.tube); for (let i = 0; i < Pp.length - 1; i++) { const a = Pp[i], b = Pp[i + 1], n = v3(0, -(b.z - a.z), b.y - a.y).normalize().multiplyScalar(.005), xa = sideX(a.z, a.y) - .006, xb = sideX(b.z, b.y) - .006; if (n.y < 0) n.negate(); O.hexa([[xa, a.y, a.z], [xa + w, a.y - .010, a.z], [xa, a.y + n.y, a.z + n.z], [xa + w, a.y - .010 + n.y, a.z + n.z], [xb, b.y, b.z], [xb + w, b.y - .010, b.z], [xb, b.y + n.y, b.z + n.z], [xb + w, b.y - .010 + n.y, b.z + n.z]], 0); }
    O.tube(Pp.map(p => [sideX(p.z, p.y) - .006 + w, p.y - .008, p.z]), .0105, { seg: 8, f: 0 });
    if (!lo) for (let i = 1; i < 9; i++) { let d = 0, L = 0; for (let k = 1; k < Pp.length; k++) L += Pp[k].distanceTo(Pp[k - 1]); let t = L * i / 9, k = 1; while (k < Pp.length - 1 && d + Pp[k].distanceTo(Pp[k - 1]) < t) { d += Pp[k].distanceTo(Pp[k - 1]); k++; } const q = Pp[k - 1].clone().lerp(Pp[k], (t - d) / Pp[k].distanceTo(Pp[k - 1])), e = Pp[k].clone().sub(Pp[k - 1]).normalize(), n = v3(0, e.z, -e.y); if (n.y < 0) n.negate(); O.use(M.zinc).bolt([sideX(q.z, q.y) + .001, q.y + n.y * .022, q.z + n.z * .022], [1, 0, 0], .0050); O.use(C.tube); } };
  sym(() => { lip([[-1.728, .337], [-1.640, .407], [-.985, .407], [-.800, .152], [-.735, -.030]], .070); lip([[.735, -.030], [.800, .152], [.985, .407], [1.612, .407], [1.690, .302], [1.738, .292]], .070); });
  let k = 0; for (const p of [FLAPS[0], FLAPS[2]]) for (const s of [-1, 1]) O.rigid(BONE.FLAP0 + k++, () => { const [y, z] = p, h = .17; O.use(M.rubber).panel([[s * .79 - .075, y], [s * .79 + .075, y], [s * .79 + .068, y - h], [s * .79 - .068, y - h]], (x, yy, o) => o.set(x, yy, z + .12 * (y - yy) ** 2), { hint: [0, 0, 1], r: .003, d: .008, c: .022, back: true, maxLen: .12 }); O.use(M.zinc).rbox(s * .79, y - .010, z + .006, .14, .018, .004, .001); });
}

// ---- outer cage, inner hoop, four octagon roof lamps -------------------------------------------------------------------------------------------------
function cage(O, L, sym, lo) {
  const R = .0215;
  sym(() => {
    O.use(C.tube).tube([[.735, .600, -.705], [.728, .660, -.672], [.700, 1.190, -.452], [.694, 1.228, -.372], [.690, 1.228, 1.370], [.702, 1.196, 1.478], [.795, .640, 1.706], [.802, .560, 1.722], [.770, .110, 1.770], [.560, .020, 1.775]], R, { seg: 10, f: .08, bend: 5 });
    O.tube([[.693, 1.222, .420], [.660, 1.135, .428], [.665, .60, .505], [.690, .03, .515]], .0195, { seg: 9, f: .06 });      // main hoop leg inside the shell
    O.tube([[.640, 1.120, .440], [.560, .62, 1.02], [.540, .455, 1.30]], .0175, { seg: 8, f: .3 });                       // back stay to the wheel box
    O.rbox(.735, .611, -.705, .085, .008, .085, .002); for (const a of [-.030, .030]) for (const b of [-.030, .030]) O.use(M.zinc).bolt([.735 + a, .615, -.705 + b], [0, 1, 0], .0055);
    for (const [y, z, x] of [[.63, 1.712, .795]]) O.use(C.tube).hexa([[x - .06, y - .03, z - .03], [x, y - .03, z - .03], [x - .06, y + .03, z - .045], [x, y + .03, z - .045], [x - .06, y - .03, z + .004], [x, y - .03, z + .004], [x - .06, y + .03, z - .012], [x, y + .03, z - .012]], .002);
    for (const z of [-.20, 1.20]) O.use(C.tube).bar([.690, 1.222, z], [.640, 1.168, z], .036, .014, .002);
  });
  O.use(C.tube); for (const z of [-.405, .420, 1.360]) O.tube([[-.690, 1.228, z], [.690, 1.228, z]], R * .92, { seg: 10 }); O.tube([[-.690, 1.226, -.36], [0, 1.226, .385]], .0155, { seg: 8 }); O.tube([[.690, 1.226, -.36], [0, 1.226, .385]], .0155, { seg: 8 }); O.tube([[-.655, 1.130, .430], [.655, 1.130, .430]], .0195, { seg: 9 }); O.tube([[-.668, .765, .482], [.668, .765, .482]], .0175, { seg: 9 }); O.tube([[-.640, 1.115, .432], [.660, .640, .498]], .0165, { seg: 8 });
  // roof lamps
  for (const x of [-.39, -.13, .13, .39]) { const p = [x, 1.300, -.430]; O.at(p, [0, Math.PI, 0], g => { g.use(M.blackPoly).rbox(0, 0, -.040, .112, .112, .044, .020); g.rbox(0, 0, -.070, .060, .060, .020, .008); g.prism(oct(.060, .40), .020, { r: .005, back: false, holes: [oct(.050, .40, { r: .003, d: .018 })] }); g.at([0, 0, -.016], null, q => q.use(C.bowl).prism(oct(.051, .40), .002, { r: .001, back: false })); g.use(C.tube).tube([[-.064, 0, -.024], [-.064, -.060, -.024], [.064, -.060, -.024], [.064, 0, -.024]], .0055, { seg: 6, f: .012 }); }); L.at(p, [0, Math.PI, 0], g => g.at([0, 0, -.012], null, q => q.use(C.roofOptic).lathe([[.044, 0], [.038, .006], [.020, .010], [0, .011]], lo ? 10 : 20, { axis: 'z' }))); }
}

// ---- stub bumper with stinger, winch, sliders, tucked tail --------------------------------------------------------------------------------------------
function bumpers(O, L, sym, lo) {
  const T = C.tube; O.use(T);
  O.hexa([[-.40, -.050, -1.900], [.40, -.050, -1.900], [-.40, .080, -1.880], [.40, .080, -1.880], [-.40, -.050, -1.68], [.40, -.050, -1.68], [-.40, .080, -1.68], [.40, .080, -1.68]], .009); O.hexa([[-.30, -.135, -1.780], [.30, -.135, -1.780], [-.38, -.052, -1.898], [.38, -.052, -1.898], [-.30, -.135, -1.66], [.30, -.135, -1.66], [-.38, -.052, -1.66], [.38, -.052, -1.66]], .007);
  O.tube([[-.330, .070, -1.800], [-.250, .285, -1.905], [.250, .285, -1.905], [.330, .070, -1.800]], .0205, { seg: 11, f: .09, bend: 6 }); O.tube([[-.292, .175, -1.850], [.292, .175, -1.850]], .0145, { seg: 8 });
  sym(() => {
    O.use(T).hexa([[.402, -.040, -1.896], [.500, -.010, -1.810], [.402, .080, -1.878], [.505, .080, -1.795], [.402, -.040, -1.68], [.500, -.010, -1.68], [.402, .080, -1.68], [.505, .080, -1.68]], .007); O.tube([[.250, .285, -1.905], [.320, .300, -1.78], [.360, .325, -1.70]], .0155, { seg: 8, f: .05 });
    O.hexa([[.268, -.050, -1.968], [.294, -.050, -1.968], [.268, .030, -1.958], [.294, .030, -1.958], [.268, -.075, -1.85], [.294, -.075, -1.85], [.268, .060, -1.85], [.294, .060, -1.85]], .005);
    O.use(M.hook).at([.281, -.010, -1.946], [.30, 0, 0], g => { g.tube([[-.026, 0, 0], [-.030, -.044, 0], [-.033, -.086, 0], [0, -.112, 0], [.033, -.086, 0], [.030, -.044, 0], [.026, 0, 0]], .0098, { seg: 9, f: .03 }); g.use(M.zinc).cyl(.010, .080, 10, { axis: 'x', wear: 1 }); });
    if (!lo) for (const [x, y] of [[.365, .055], [.365, -.025], [.175, .055]]) O.use(M.zinc).bolt([x, y, -1.881 - (.080 - y) * .154], [0, .15, -1], .008);
    // amber octagon fog lamps in the bumper wings
    O.at([.449, .025, -1.850], [0, Math.PI - .72, 0], g => g.use(M.blackPoly).prism(oct(.040, .40), .020, { r: .004, back: false, holes: [oct(.033, .40, { r: .002, d: .008 })] })); L.at([.449, .025, -1.850], [0, Math.PI - .72, 0], g => g.at([0, 0, -.004], null, q => q.use(M.lampFog).prism(oct(.032, .40), .004, { r: .002, back: false })));
    // sliders: box beam with a kick-out tube
    O.use(T).hexa([[.735, -.125, -.655], [.800, -.125, -.655], [.735, -.065, -.655], [.800, -.065, -.655], [.735, -.125, .640], [.800, -.125, .640], [.735, -.065, .640], [.800, -.065, .640]], .006); O.tube([[.770, -.095, -.640], [.888, -.080, -.545], [.892, -.080, .530], [.770, -.095, .625]], .0235, { seg: 11, f: .07 }); for (const z of [-.42, -.02, .38]) { O.bar([.36, -.070, z], [.74, -.095, z], .050, .045, .004); O.rbox(.845, -.086, z, .09, .014, .05, .002); }
    if (!lo) for (let i = 0; i < 9; i++) O.use(M.voidBlack).at([.8003, -.095, -.52 + i * .125], [0, 0, -Math.PI / 2], g => g.lathe([[.014, 0], [0, .0003]], 12));
    // tail: corner of the tube bumper, shackle
    O.use(T).hexa([[.330, -.035, 1.80], [.354, -.035, 1.80], [.330, .045, 1.80], [.354, .045, 1.80], [.330, -.018, 1.880], [.354, -.018, 1.880], [.330, .032, 1.880], [.354, .032, 1.880]], .004); O.use(M.hook).at([.342, .006, 1.858], [-.3, 0, 0], g => { g.tube([[-.026, 0, 0], [-.032, -.058, 0], [0, -.102, 0], [.032, -.058, 0], [.026, 0, 0]], .0092, { seg: 9, f: .03 }); g.use(M.zinc).cyl(.009, .074, 8, { axis: 'x' }); });
  });
  O.use(T).hexa([[-.52, -.050, 1.760], [.52, -.050, 1.760], [-.52, .060, 1.760], [.52, .060, 1.760], [-.50, -.040, 1.830], [.50, -.040, 1.830], [-.50, .055, 1.835], [.50, .055, 1.835]], .008); O.use(M.frame).rbox(0, -.030, 1.82, .074, .070, .06, .004); O.use(M.voidBlack).rbox(0, -.030, 1.8505, .052, .052, .002, 0);
  winch(O, lo);
}

// ---- what a crawler carries: cooler, tool roll and rope in the back, recovery boards on the cage, whip aerial with a flag ---------------------------------
function kit(O, sym, lo) {
  O.rigid(BONE.TOOLBOX, () => {
    O.at([-.13, .080, 1.36], [0, .06, 0], g => { g.use(C.cooler).rbox(0, .150, 0, .52, .27, .34, .026); g.rbox(0, .308, 0, .535, .050, .355, .018); g.use(M.rubber); for (const x of [-.16, .16]) { g.rbox(x, .270, .176, .045, .080, .014, .005); g.rbox(x, .012, 0, .05, .024, .30, .004); } g.use(M.strap); for (const x of [-.09, .09]) { g.rbox(x, .335, 0, .035, .004, .365, .001); for (const s of [-1, 1]) g.rbox(x, .165, s * .1755, .035, .34, .004, .001); } });
    O.use(M.strap).tube([[-.02, .100, .74], [.16, .104, .72], [.24, .100, .86], [.10, .112, .92], [-.10, .104, .86], [.02, .118, .78], [.18, .112, .84]], .014, { seg: 7, f: .07 });
    O.at([.27, .150, 1.36], [0, 0, 0], g => { g.use(M.canvasDark).tube([[0, 0, -.24], [0, .004, 0], [0, 0, .24]], .070, { seg: 14, f: .1, rad: t => .93 + .07 * Math.sin(t * Math.PI) }); g.use(M.strap); for (const z of [-.12, .12]) g.at([0, .002, z], null, q => q.lathe([[.0705, -.014], [.0735, -.012], [.0735, .012], [.0705, .014]], lo ? 10 : 18, { axis: 'z' })); });
  });
  // two traction boards, dimpled, clamped to the rear half of the roof cage
  for (let j = 0; j < 2; j++) O.at([.34, 1.262 + j * .024, .885], null, g => { g.use(M.board).rbox(0, 0, 0, .300, .014, .960, .006); for (const x of [-.135, .135]) g.rbox(x, .008, 0, .022, .014, .950, .004); if (!lo && j) for (let a = 0; a < 11; a++) for (let b = 0; b < 4; b++) g.rbox(-.078 + b * .052, .010, -.41 + a * .082, .026, .012, .030, .004); g.use(M.voidBlack); for (const z of [-.44, .44]) g.rbox(0, .0085, z, .100, .002, .026, 0); });
  O.use(M.zinc); for (const z of [.56, 1.21]) { O.at([.34, 1.300, z], null, g => { g.cyl(.006, .05, 8); g.at([0, .020, 0], null, q => q.use(C.tube).cyl(.022, .012, 10)); g.use(M.zinc); }); O.use(C.tube).tube([[.12, 1.235, z], [.56, 1.235, z]], .010, { seg: 6 }); O.use(M.zinc); }
  const A = [-.748, .610, 1.560], H = 1.36, n = lo ? 7 : 14; O.use(C.tube).at(A, null, g => g.lathe([[.022, -.004], [.022, .006], [.013, .012], [.011, .030], [0, .032]], 12)); O.use(M.zinc).at([A[0], A[1] + .03, A[2]], null, g => { const p = [], m = lo ? 20 : 48; for (let i = 0; i <= m; i++) { const t = i / m; p.push([.008 * Math.cos(t * 40), t * .06, .008 * Math.sin(t * 40)]); } g.tube(p, .0022, { seg: 4, f: 0 }); });
  const at = i => [A[0], A[1] + .09 + H * i, A[2] + .05 * i * i]; O.blend(0, BONE.ANT, (x, y) => Math.max(0, Math.min(1, (y - A[1] - .09) / H)) ** 1.8, 0, () => { O.use(M.blackPoly).tube(Array.from({ length: n }, (_, i) => at(i / (n - 1))), .0032, { seg: 5, f: 0, rad: t => 1.2 - .6 * t }); O.use(C.amber).grid(lo ? 3 : 7, lo ? 2 : 3, (u, v, o) => { const p = at(.97 - .10 * v * (1 - u) - .05 * u); o.set(p[0] + .010 * Math.sin(u * 7 + v), p[1] - .02 * u, p[2] + .165 * u); }, [1, 0, 0], { two: true }); });
}
export function winch(O, lo) {
  // winch: compact drum, cream synthetic line
  O.at([0, .148, -1.768], null, g => {
    for (const s of [-1, 1]) { g.use(M.blackPoly).lathe((q => s > 0 ? q : q.reverse())([[0, s * .100], [.056, s * .100], [.060, s * .104], [.060, s * .132], [.050, s * .140], [.050, s * .215], [.044, s * .224], [0, s * .224]]), 20, { axis: 'x', wear: .5 }); g.rbox(s * .118, -.032, 0, .030, .066, .112, .004); g.use(M.zinc); if (!lo) for (let i = 0; i < 6; i++) g.bolt([s * .222, .034 * Math.cos(i * 1.047), .034 * Math.sin(i * 1.047)], [s, 0, 0], .0042); }
    g.use(M.strap); if (lo) g.lathe([[.043, -.098], [.043, .098]], 14, { axis: 'x' }); else { const pr = []; for (let i = 0; i <= 42; i++) pr.push([.041 + .0055 * Math.abs(Math.sin(i / 42 * Math.PI * 14)), -.098 + .196 * i / 42]); g.lathe(pr, 18, { axis: 'x', crease: 60 }); } g.use(M.zinc); for (const z of [-.050, .050]) g.at([0, -.050, z], null, q => q.cyl(.008, .22, 8, { axis: 'x' }));
  });
  O.at([0, .020, -1.897], [-.154, Math.PI, 0], g => { g.use(M.alu).prism([[-.135, -.033], [.135, -.033], [.135, .033], [-.135, .033]], .018, { r: .005, c: .012, holes: [[[-.086, -.014], [.086, -.014], [.086, .014], [-.086, .014]].map(p => [...p, { r: .009, d: .018, c: .0135 }])] }); g.at([0, 0, -.017], null, q => q.use(M.voidBlack).prism([[-.090, -.016], [.090, -.016], [.090, .016], [-.090, .016]], .001, { r: 0, c: .001 })); for (const x of [-.112, .112]) g.use(M.zinc).bolt([x, 0, 0], [0, 0, 1], .008); });
  O.rigid(BONE.HOOK, () => { hook(O, [.022, .004, -1.934], [0, 0, .25], .9); O.use(M.strap).tube([[.022, .028, -1.920], [.022, .014, -1.930]], .011, { seg: 6 }); });
}
