// Thunderhead bodywork: one-piece front clip with high blistered wings, slim cab, open bedsides. One chamfered shoulder runs from nose to tail.
// Moulded skins with rolled lips and a dark laminate inside, dzus rows, heat extractors, cowl scoop, light bar, abstract storm-front graphics.
import { v3 } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { buildTyre } from './thunderhead-wheel.js';
import { C, BN, HP, X8, ring, sst, off, bonnetY, faceZ, crownF, wideF, crownR, wideR, wingF, wingR, vF, vR, cab, cabX, screenZ, roofY, CH, CW, BW } from './thunderhead-parts.js';
import { ZF, ZR, Y } from './thunderhead-spec.js';

export const FLAPS = [[0, ZF], [0, ZF], [0, ZR], [0, ZR]];
export const SPARE = { pos: [0, 1.166, 1.845], tilt: [.14, 0, Math.PI / 2] };       // upper wheel of the stack; the lower one is modelled here
// The film lies 3 mm above the paint. While tools/truck_bake_ao.mjs casts its rays the film must not shade the paint under it, so there it keeps its vertices but no faces.
const BAKE = /truck_bake_ao/.test(globalThis.process?.argv?.[1] || '') && globalThis.process.argv[3] === 'bake';
const HF = [.60, .80, 0], UP = [0, 1, 0], SIDE = [1, 0, 0];

export function buildBody(G) {
  const { P, O, L, W } = G, lo = O.detail < .7, all = [P, O, L, W], mir = v3(-1, 1, 1), sym = fn => { fn(1); for (const g of all) g.at([0, 0, 0], null, () => {}); mirror(all, () => fn(-1)); };
  nose(G, sym, lo); wings(G, sym, lo); cabin(G, sym, lo); beds(G, sym, lo); graphics(P, sym, lo); lamps(G, sym, lo); { const d = O.detail; O.detail = lo ? .30 : .74; bumpers(O, sym, lo); tailKit(G, sym, lo); O.detail = d; }
}
import { Matrix4 } from 'three';
function mirror(all, fn) { for (const g of all) g.push(new Matrix4().makeScale(-1, 1, 1)); fn(); for (const g of all) g.pop(); }

// quarter-turn fastener: dished washer and slotted button, axis along n
function dzus(O, p, n, lo) { if (lo) return; const l = Math.hypot(...n), e = n.map(q => q / l); O.at([0, 0, 0], null, () => { O.use(C.raw); const a = v3(0, 1, 0), m = new Matrix4(), q = v3(...e); const X = v3(1, 0, 0); if (Math.abs(q.x) > .9) X.set(0, 0, 1); const Z = v3().crossVectors(X, q).normalize(); X.crossVectors(q, Z); m.makeBasis(X, q, Z).setPosition(...p); O.push(m); O.lathe([[.0135, 0], [.0118, .0022], [0, .0030]], 9, { crease: 60, wear: .5 }); O.pop(); }); }
const onS = (S, u, v, hint, d = .001) => { const p = v3(0, 0, 0), a = v3(0, 0, 0), b = v3(0, 0, 0), h = .004; S(u + h, v, a); S(u - h, v, b); const du = a.clone().sub(b); S(u, v + h, a); S(u, v - h, b); const n = du.cross(a.sub(b)).normalize(); if (n.dot(v3(...hint)) < 0) n.negate(); S(u, v, p); return [[p.x + n.x * d, p.y + n.y * d, p.z + n.z * d], [n.x, n.y, n.z]]; };

// ---- bonnet and fascia ----------------------------------------------------------------------------------------------------------------
const Bn = (x, z, o) => o.set(x, bonnetY(x, z), z), Fc = (x, y, o) => o.set(x, y, faceZ(x, y));
function nose({ P, O, W }, sym, lo) {
  // bonnet with two big extractor openings either side of the raised centre
  const ex = [[.345, -1.690], [.535, -1.660], [.535, -1.165], [.345, -1.120]], front = []; const n = lo ? 4 : 8; for (let i = 0; i <= n; i++) { const x = .580 - 1.16 * i / n; front.push([x, faceZ(x, .56) + .012, { r: .016, d: .03, c: 0 }]); }
  const hole = ex.map(p => [...p, { c: .045, r: .010, d: .030 }]);
  P.use(M.paint).panel([[-.580, -.690, { r: .012, d: .030, c: .01 }], [.580, -.690, { r: .003, d: .02, c: .01 }], ...front.slice(0, -1), [front[n][0], front[n][1], { r: .003, d: .02, c: 0 }]], Bn, { hint: UP, step: .12, tol: .0015, maxLen: .30, holes: [hole, hole.map(p => [-p[0], p[1], p[2]]).reverse()] });
  O.use(C.glassIn).panel([[-.575, -.70], [.575, -.70], [.575, -2.22], [-.575, -2.22]], off(Bn, -.007, UP), { hint: [0, -1, 0], r: .001, d: .002, k: 1, wear: 0, step: .4, maxLen: 1.2, tol: .030, holes: [hole, hole.map(p => [-p[0], p[1], p[2]]).reverse()].map(h => h.map(p => [p[0], p[1], { c: .045, r: .001, d: .002 }])) });
  sym(() => { // extractor blades: five turned-up slats in each opening, frame riveted round it
    const nb = lo ? 4 : 6; for (let i = 0; i < nb; i++) { const z = -1.640 + i * (.50 / nb), y0 = bonnetY(.44, z), z1 = z + .105; P.use(C.dark).hexa([[.350, y0 - .055, z1], [.530, y0 - .058, z1], [.350, y0 - .051, z1], [.530, y0 - .054, z1], [.350, y0 + .010, z], [.530, y0 + .006, z], [.350, y0 + .014, z + .002], [.530, y0 + .010, z + .002]].map((p, k) => p), .0015); }
    for (const [x, z] of [[.565, -2.02], [.565, -1.74], [.565, -1.10], [.565, -.78], [.20, -2.205], [.44, -2.150], [.18, -.725], [.42, -.725]]) dzus(O, ...onS(Bn, x, z, UP), lo);
    O.use(C.raw); if (!lo) for (const [x, z] of [[.325, -1.62], [.325, -1.42], [.325, -1.22], [.555, -1.58], [.555, -1.42], [.555, -1.24]]) { const [p, q] = onS(Bn, x, z, UP, 0); O.bolt(p, q, .0046); }
  });
  // fascia: chin, flanks, a single wide slot and two canted lamp pockets
  const top = [.95, .86, .77, .68, .59, .43, .27, .13, 0].map(v => { const p = frontEdge(v); return [p.x, p.y + .004]; }), F = [[-.500, .170], [.500, .170, { r: .010, d: .05 }], [.690, .235, { r: .014, d: .05 }], [1.022, .385, { r: .012, d: .04 }], ...top.map(p => [...p, { c: 0, r: .004, d: .02 }]), [.30, .557, { c: 0, r: .014, d: .02 }], [0, .556, { c: 0, r: .014, d: .02 }], [-.30, .557, { c: 0, r: .014, d: .02 }], ...top.slice().reverse().map(p => [-p[0], p[1], { c: 0, r: .004, d: .02 }]), [-1.022, .385, { r: .014, d: .05 }], [-.690, .235, { r: .010, d: .05 }]];
  const slot = [[-.330, .300], [.330, .300], [.385, .420], [-.385, .420]].map(p => [...p, { c: .030, r: .014, d: .080 }]), pod = LAMP.map(p => [...p, { c: .028, r: .010, d: .055 }]);
  P.use(M.paint).panel(F.map(p => [p[0], p[1], { c: .03, ...(p[2] || {}) }]), Fc, { hint: [0, 0, -1], r: .012, d: .05, step: .12, tol: .0016, maxLen: .30, holes: [slot, pod, pod.map(p => [-p[0], p[1], p[2]]).reverse()] });
  O.use(C.glassIn).panel([[-.48, .185], [.48, .185], [.98, .405], [.98, .46], [.58, .54], [-.58, .54], [-.98, .46], [-.98, .405]], (x, y, o) => o.set(x, y, faceZ(x, y) + .085), { hint: [0, 0, 1], r: .001, d: .002, k: 1, wear: 0, step: .4, maxLen: 1.2, tol: .025 }); O.use(M.voidBlack).panel([[-.40, .285], [.40, .285], [.44, .435], [-.44, .435]], (x, y, o) => o.set(x, y, faceZ(x, y) + .078), { hint: [0, 0, -1], r: .001, d: .002, k: 1, wear: 0, step: .4, maxLen: 1.2, tol: .025 });
  // woven mesh in the slot, two ducts behind it, tow-hook plate
  O.use(C.mesh); const nx = lo ? 9 : 23; for (let i = 1; i < nx; i++) { const x = -.375 + .75 * i / nx; O.bar([x, .302 + Math.max(0, Math.abs(x) - .325) * 2, faceZ(x, .30) + .024], [x, .418, faceZ(x, .42) + .024], .0040, .0040, 0, [0, 0, 1]); } for (let j = 1; j < (lo ? 3 : 6); j++) { const y = .300 + .12 * j / (lo ? 3 : 6); O.tube([-.36, -.18, 0, .18, .36].map(x => [x, y, faceZ(x, y) + .020]), .0024, { seg: 4, f: 0 }); }
  // cowl scoop: feeds the plenum through the bonnet
  const y0 = z => bonnetY(0, z) - .006; P.use(M.paint).hexa([[-.200, y0(-1.02), -1.030], [.200, y0(-1.02), -1.030], [-.178, y0(-1.02) + .088, -1.005], [.178, y0(-1.02) + .088, -1.005], [-.235, y0(-.72), -.715], [.235, y0(-.72), -.715], [-.200, y0(-.72) + .040, -.715], [.200, y0(-.72) + .040, -.715]], .016); O.use(M.voidBlack).hexa([[-.176, y0(-1.02) + .012, -1.0325], [.176, y0(-1.02) + .012, -1.0325], [-.160, y0(-1.02) + .074, -1.0140], [.160, y0(-1.02) + .074, -1.0140], [-.176, y0(-1.02) + .012, -1.02], [.176, y0(-1.02) + .012, -1.02], [-.160, y0(-1.02) + .074, -1.00], [.160, y0(-1.02) + .074, -1.00]], 0);
  O.use(C.mesh); for (let i = 0; i < (lo ? 5 : 13); i++) { const x = -.160 + .32 * i / (lo ? 4 : 12); O.bar([x, y0(-1.02) + .012, -1.0345], [x * .92, y0(-1.02) + .074, -1.0160], .0035, .0035, 0); } O.bar([-.166, y0(-1.02) + .043, -1.0255], [.166, y0(-1.02) + .043, -1.0255], .0035, .0035, 0);
  // cowl plate up to the dash, low polycarbonate deflector on a riveted strip
  P.use(M.paint).panel([[-.795, -.655], [.795, -.655], [.795, -.560], [-.795, -.560]].map(p => [...p, { r: .006, d: .03, c: .012 }]), (x, z, o) => o.set(x, .902 - .022 * (x / .8) ** 2, z), { hint: UP, step: .3, maxLen: .3 });
  W.use(M.glass).panel([[-.700, .895], [.700, .895], [.560, 1.005], [-.560, 1.005]].map(p => [...p, { c: .05 }]), (x, y, o) => o.set(x, y, -.655 + .055 * (x / .75) ** 2 + .42 * (y - .895)), { hint: [0, .3, -1], r: .001, d: .003, maxLen: .3 }); if (!lo) for (let i = 0; i < 9; i++) { const x = -.64 + i * .16; O.use(M.zinc).bolt([x, .914, -.650 + .055 * (x / .75) ** 2], [0, .3, -1], .0046); }
}
// the wing's front edge lies in the fascia: for a section coordinate v, the point where the two surfaces meet
export function frontEdge(v, gap = 0) { const p = v3(0, 0, 0); let z = -2.2; for (let i = 0; i < 24; i++) { wingF(z, v, p); z += (faceZ(p.x, p.y) + gap - z) * .7; } return wingF(z, v, p); }
const LAMP = [[.505, .320], [.800, .392], [.875, .490], [.515, .468]];

// ---- front wings: high blisters, open wheel arches ---------------------------------------------------------------------------------------------
function wings({ P, O }, sym, lo) {
  const V = (z, y, o) => [z, vF(z, y), o], j = { r: .003, d: .02, c: 0 }, a = { r: .013, d: .045 };
  const F = [[-.644, 0, j], [-.644, .27, j], [-.644, .59, j], V(-.644, .775, j), V(-.644, .06, { r: .010, d: .04 }), V(-.905, .035, { ...a, c: .06 }), V(-1.000, .33, { ...a, c: .22 }), V(-1.105, .625, { ...a, c: .16 }), V(-1.340, .690, { ...a, c: .30 }), V(-1.790, .672, { ...a, c: .25 }), V(-2.020, .585, { ...a, c: .14 }), V(-2.100, .360, { r: .010, d: .04, c: .03 }), ...[.95, .86, .77, .68, .59, .43, .27, .13, 0].map((v, i) => [frontEdge(v, .006).z, i ? v : vF(frontEdge(v, .006).z, .385), j])];
  sym(() => { P.use(M.paint).panel(F, wingF, { hint: HF, step: .12, tol: .0021, maxLen: .32 });
    const inn = off(wingF, -.007, HF); O.use(C.glassIn).panel(F.map(([z, v]) => [Math.min(-.665, Math.max(-2.12, z)), v < .1 ? .02 : v > .85 ? v - .012 : v, { c: .05 }]), inn, { hint: HF.map(q => -q), r: .001, d: .002, k: 1, wear: 0, step: .4, maxLen: 1.2, tol: .030 });
    for (const [z, v] of [[-2.02, .11], [-1.72, .11], [-1.42, .11], [-1.12, .11], [-.82, .11], [-.700, .42], [-1.90, .43], [-.705, .95], [-.705, 1.22]]) dzus(O, ...onS(wingF, z, v, HF), lo);
    // louvres in the crown behind the wheel, stiffening flange inside the arch, stone shield
    for (let i = 0; i < (lo ? 3 : 5); i++) { const z = -1.030 + i * (lo ? .11 : .060), [p, n] = onS(wingF, z, .43, HF, 0), y = p[1]; O.use(M.voidBlack).hexa([[.845, y + .0005, z + .026], [1.02 + .05 * 0, y + .0005, z + .026], [.845, y + .013, z + .024], [1.02, y + .013, z + .024], [.845, y + .0005, z + .030], [1.02, y + .0005, z + .030], [.845, y + .012, z + .027], [1.02, y + .012, z + .027]], 0); P.use(M.paint).hexa([[.836, y - .002, z - .014], [1.029, y - .002, z - .014], [.843, y + .002, z - .009], [1.022, y + .002, z - .009], [.836, y - .002, z + .027], [1.029, y - .002, z + .027], [.845, y + .016, z + .027], [1.02, y + .016, z + .027]], .003); }
    O.use(C.tube).tube([[.470, .690, -1.69], [.80, .850, -1.70], [.95, .900, -1.70], [1.10, .915, -1.70]], .013, { seg: 7, f: .06 }); O.tube([[.560, .800, -.90], [.82, .880, -.98], [1.08, .928, -1.10]], .013, { seg: 7, f: .06 });
    O.use(C.glassIn).hexa([[.700, .02, -.860], [.895, .02, -.880], [.700, .78, -.740], [1.02, .78, -.900], [.700, .02, -.854], [.895, .02, -.874], [.700, .78, -.734], [1.02, .78, -.894]], 0);
  });
}

// ---- cab: sill and door skin, window opening, rear corner, screen surround, roof ---------------------------------------------------------------------
function cabin({ P, O }, sym, lo) {
  const S = cab(0), jam = { r: .007, d: .035 }, top = { r: .012, d: .045 };
  sym(() => {
    // door: moulded skin with the window cut out of it, leaning front edge
    P.use(M.paint).panel([[-.630, .085, { ...jam, c: .03 }], [.440, .085, { ...jam, c: .05 }], [.440, 1.318, { ...top, c: .03 }], [-.275, 1.318, { ...jam, c: .03 }], [-.585, .930, { ...jam, c: .03 }], [-.630, .800, { ...jam, c: .02 }]], S, { hint: SIDE, r: .008, d: .035, step: .13, tol: .0015, maxLen: .32, holes: [[[-.485, .962], [.385, .962], [.385, 1.262], [-.235, 1.262]].map(p => [...p, { c: .045, r: .012, d: .040 }])] });
    P.panel([[.452, .085, { ...jam, c: .05 }], [.606, .085, { r: .003, d: .02 }], [.606, 1.318, top], [.452, 1.318, { ...jam, c: .02 }]], S, { hint: SIDE, r: .008, d: .035, step: .13, tol: .0015, maxLen: .32 });
    P.panel([[-.640, -.070], [.606, -.070, { r: .003, d: .02 }], [.606, .072], [-.640, .072]].map(p => [p[0], p[1], { c: .015, ...(p[2] || {}) }]), S, { hint: SIDE, r: .010, d: .060, step: .11, tol: .0012, maxLen: .3 });      // sill
    const inn = off(S, -.008, SIDE); O.use(C.glassIn).panel([[-.62, -.06], [.60, -.06], [.60, 1.30], [-.265, 1.30], [-.575, .925], [-.62, .79]], inn, { hint: [-1, 0, 0], r: .001, d: .002, k: 1, wear: 0, step: .4, maxLen: 1.2, tol: .025, holes: [[[-.485, .962], [.385, .962], [.385, 1.262], [-.235, 1.262]].map(p => [...p, { c: .045, r: .001, d: .002 }])] }); O.use(M.jamb).rbox(cabX(.5) - .030, .55, .446, .030, .95, .030, 0);
    O.use(M.rubber).rim([[-.485, .962], [.385, .962], [.385, 1.262], [-.235, 1.262]].map(p => [...p, { c: .045 }]), S, .0065, { hint: SIDE, inset: -.004, hole: true });
    // recessed latch, hinges, pull strap, fasteners, tie-down for the shell
    O.at([cabX(.700) + .0005, .700, .345], null, g => { g.use(M.voidBlack).rbox(0, 0, 0, .003, .046, .100, .001); g.use(C.raw).rbox(.007, .004, -.004, .012, .018, .074, .004); g.at([.004, .004, .034], null, q => q.cyl(.010, .012, 12, { axis: 'x' })); }); for (const y of [.230, .660]) O.at([cabX(y) + .008, y, -.637], null, g => { g.use(C.satin).cyl(.0105, .075, 10, { wear: 1 }); g.rbox(-.004, 0, .034, .007, .055, .052, .002); if (!lo) for (const q of [-.016, .016]) g.use(M.zinc).bolt([.000, q, .040], [1, 0, 0], .0048); });
    for (const [z, y] of [[.530, .20], [.530, .50], [.530, .74], [.530, 1.02], [.530, 1.26], [-.50, .0], [-.10, .0], [.30, .0]]) dzus(O, ...onS(S, z, y, SIDE), lo);
    if (!lo) { O.use(C.strap).tube([[cabX(.93) - .055, .905, -.10], [cabX(.8) - .070, .84, .0], [cabX(.93) - .055, .905, .10]], .008, { seg: 5, f: .05 }); }
    // radiator scoop: a dark laminate duct that stands off the rear corner of the cab, mouth to the wind, closing down to the core
    const q = (z, x0, x1, y0, y1, k) => [[x0, y0, z], [x1, y0, z], [x0 - k, y1, z], [x1 - k, y1, z]]; P.use(C.dark).hexa([...q(.480, .795, .930, .975, 1.205, .055), ...q(.860, .700, .775, .960, 1.110, .040)], .020, { skip: '-z' }); O.use(M.voidBlack).hexa([...q(.497, .800, .925, .982, 1.196, .052), ...q(.505, .800, .925, .982, 1.196, .052)], 0); O.use(C.mesh); for (let i = 1; i < (lo ? 3 : 7); i++) { const t = i / (lo ? 3 : 7); O.bar([.798 + .130 * t, .982, .490], [.746 + .130 * t, 1.196, .490], .0035, .0035, 0); } P.use(M.paint).rim([[.786, .972], [.938, .972], [.884, 1.208], [.732, 1.208]].map(p => [...p, { c: .018 }]), (x, y, o) => o.set(x, y, .481), .0070, { hint: [0, 0, -1], seg: 6 });
    O.use(C.glassIn).panel([[-.76, .08], [-.560, .08], [-.560, .905], [-.76, .905]], off(S, -.030, SIDE), { hint: [-1, 0, 0], r: .001, d: .002, wear: 0, step: .4, maxLen: .6, tol: .015 });
    // dark returns behind the two big shut lines
    for (const [z0, z1] of [[-.700, -.585], [.565, .670]]) O.use(M.jamb).panel([[z0, -.05], [z1, -.05], [z1, .915], [z0, .915]], off(S, -.014, SIDE), { hint: SIDE, r: .001, d: .002, wear: 0, step: .4, maxLen: .5, tol: .012 });
  });
  // screen surround: leaning posts and header in one moulding
  const SC = d => (x, y, o) => o.set(x, y, screenZ(x, y) + d), w = y => cabX(y) - .012, hole = [[-(w(.95) - .050), .950], [w(.95) - .050, .950], [w(1.29) - .062, 1.285], [-(w(1.29) - .062), 1.285]].map(p => [...p, { c: .05, r: .008, d: .030 }]);
  P.use(M.paint).panel([[-w(.918), .918], [w(.918), .918], [w(1.345), 1.345], [-w(1.345), 1.345]].map(p => [...p, { c: .02 }]), SC(0), { hint: [0, .6, -1], r: .010, d: .040, step: .11, maxLen: .24, holes: [hole] }); O.use(C.glassIn).panel([[-w(.918) + .01, .925], [w(.918) - .01, .925], [w(1.345) - .01, 1.335], [-w(1.345) + .01, 1.335]], SC(.041), { hint: [0, -.6, 1], r: .001, d: .002, wear: 0, maxLen: .5, holes: [hole.map(p => [p[0], p[1], { c: .05, r: .001, d: .002 }])] });
  // roof: shallow ribs, fresh-air slot, front peak shading the driver
  const R = (x, z, o) => { return o.set(x, roofY(x, z) - .30 * Math.max(0, Math.abs(x) - .655) ** 1.5, z); };
  P.panel([[-.705, -.372], [.705, -.372], [.718, .650], [-.718, .650]].map((p, i) => [...p, { c: .045, r: .018, d: i === 0 ? .020 : .055 }]), R, { hint: UP, step: .12, tol: .0016, maxLen: .30 }); O.use(C.glassIn).panel([[-.69, -.36], [.69, -.36], [.70, .64], [-.70, .64]], (x, z, o) => o.set(x, roofY(x, z) - .012, z), { hint: [0, -1, 0], r: .001, d: .002, k: 1, wear: 0, step: .4, maxLen: 1.2, tol: .025 });
  const ry = z => roofY(0, z); P.use(C.dark).hexa([[-.170, ry(.10) - .012, .060], [.170, ry(.10) - .012, .060], [-.150, ry(.10) + .062, .095], [.150, ry(.10) + .062, .095], [-.200, ry(.48) - .020, .540], [.200, ry(.48) - .020, .540], [-.150, ry(.48) + .030, .500], [.150, ry(.48) + .030, .500]], .014); P.use(M.paint); O.use(M.voidBlack).hexa([[-.148, ry(.10) + .014, .064], [.148, ry(.10) + .014, .064], [-.134, ry(.10) + .052, .0855], [.134, ry(.10) + .052, .0855], [-.148, ry(.10) + .014, .08], [.148, ry(.10) + .014, .08], [-.134, ry(.10) + .052, .10], [.134, ry(.10) + .052, .10]], 0); if (!lo) for (let i = 0; i < 9; i++) O.use(C.mesh).bar([-.132 + i * .033, ry(.10) + .014, .062], [-.120 + i * .030, ry(.10) + .053, .083], .003, .003, 0);
  sym(() => { for (const [x, z] of [[.670, -.30], [.670, .0], [.670, .30], [.670, .60], [.24, .61], [.24, -.335]]) dzus(O, ...onS(R, x, z, UP), lo); });
}

// ---- bedsides: from the cab corner over the rear wheel to the tail, open in the middle ------------------------------------------------------------------
function beds({ P, O }, sym, lo) {
  const V = (z, y, o) => [z, vR(z, y), o], j = { r: .003, d: .02, c: 0 }, a = { r: .013, d: .045 };
  const F = [[.618, 0, { r: .012, d: .05, c: .02 }], [2.448, 0, { r: .012, d: .03, c: .05 }], [2.448, .36, j], [2.448, .54, j], V(2.448, .440, { ...a, c: .04 }), V(2.255, .405, { ...a, c: .05 }), V(2.120, .560, { ...a, c: .14 }), V(1.905, .668, { ...a, c: .26 }), V(1.340, .672, { ...a, c: .28 }), V(1.085, .570, { ...a, c: .20 }), V(.980, .28, { ...a, c: .20 }), V(.905, -.030, { ...a, c: .05 }), V(.618, -.070, j)];
  sym(() => { P.use(M.paint).panel(F, wingR, { hint: HF, step: .12, tol: .0021, maxLen: .34 });
    O.use(C.glassIn).panel(F.map(([z, v]) => [Math.min(2.436, Math.max(.63, z)), v < .1 ? .012 : v > .62 ? v - .012 : v, { c: .05 }]), off(wingR, -.007, HF), { hint: HF.map(q => -q), r: .001, d: .002, k: 1, wear: 0, step: .4, maxLen: 1.2, tol: .030 });
    for (const [z, v] of [[.68, .10], [1.00, .085], [1.35, .085], [1.70, .085], [2.05, .085], [2.38, .085], [2.40, .44], [.66, .80], [.66, 1.10], [.66, 1.40], [2.39, .72]]) dzus(O, ...onS(wingR, z, v, HF), lo);
    // inner bed wall is open tube; two outriggers and a splash plate carry the skin
    O.use(C.tube).tube([[.600, 1.085, 1.12], [.76, .920, 1.12], [1.06, .930, 1.14]], .013, { seg: 7, f: .05 }); O.tube([[.640, .640, 2.070], [.80, .885, 2.10], [1.05, .916, 2.12]], .013, { seg: 7, f: .05 }); O.tube([[.640, .640, 2.070], [.96, .52, 2.34]], .013, { seg: 7 });
    O.use(C.glassIn).hexa([[.720, -.05, .900], [.935, -.05, .900], [.740, .80, .990], [1.08, .80, 1.020], [.720, -.05, .906], [.935, -.05, .906], [.740, .80, .996], [1.08, .80, 1.026]], 0);
    // tail cap with its lamp recess
    const T = (x, y, o) => o.set(x, y, 2.452 - .030 * ((x - .75) / .4) ** 2), X = wideR(2.45); P.use(M.paint).panel([[.742, .600, { c: .04 }], [.900, .440, { c: .05 }], [X - tk(.44, X), .440, j], [X, crownR(2.45) - CH, j], [X - CW, crownR(2.45), j], [.742, crownR(2.45) - .006, { r: .010, d: .03 }]], T, { hint: [0, 0, 1], r: .012, d: .035, c: .01, step: .11, maxLen: .25, holes: [TAILP.map(p => [...p, { c: .020, r: .007, d: .030 }])] }); O.use(M.voidBlack).panel(TAILP, (x, y, o) => o.set(x, y, 2.428), { hint: [0, 0, 1], r: .001, d: .002, wear: 0 });
  });
}
const tk = (y, X) => (X - .905) * .62 * sst(.60, .02, y) + .035 * sst(.30, -.10, y), TAILP = [[.830, .635], [1.040, .620], [1.055, .765], [.830, .765]];

// ---- graphics: a slanting storm front of plain shapes laid over the paint -------------------------------------------------------------------------------
function graphics(P, sym, lo) {
  // film laid on the skin: four corners a b c d, meshed just finely enough to follow it
  const film = (S, hint, m, map, nu, nv) => { const F = off(S, lo ? .0070 : .0032, hint), f = (u, t, o) => { const q = map(u, t); return F(q[0], q[1], o); }, a = v3(0, 0, 0), b = v3(0, 0, 0), c = v3(0, 0, 0), tol = lo ? .006 : .0013;
    for (let k = 0; k < 5; k++) { let eu = 0, ev = 0; for (let i = 0; i < nu; i++) for (let j = 0; j <= nv; j += nv) { f(i / nu, j / nv, a); f((i + 1) / nu, j / nv, b); f((i + .5) / nu, j / nv, c); eu = Math.max(eu, a.add(b).multiplyScalar(.5).distanceTo(c)); } if (map.rows) ev = 0; else for (let j = 0; j < nv; j++) for (let i = 0; i <= nu; i += nu) { f(i / nu, j / nv, a); f(i / nu, (j + 1) / nv, b); f(i / nu, (j + .5) / nv, c); ev = Math.max(ev, a.add(b).multiplyScalar(.5).distanceTo(c)); } if (eu < tol && ev < tol) break; if (eu >= tol) nu = Math.min(18, nu + 1 + (nu >> 1)); if (ev >= tol) nv = Math.min(18, nv + 1 + (nv >> 1)); }
    const sv = P.detail, n = P.idx.length; P.detail = 1; P.use(m).grid(nu, nv, f, hint); P.detail = sv; if (BAKE) P.idx.length = n; };
  const D = (S, hint, m, [a, b, c, d]) => film(S, hint, m, (u, t) => { const x0 = a[0] + (b[0] - a[0]) * u, y0 = a[1] + (b[1] - a[1]) * u, x1 = d[0] + (c[0] - d[0]) * u, y1 = d[1] + (c[1] - d[1]) * u; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]; }, 1, 1);
  // stripe over a wing: from z0..z1 at section coordinate v0, leaning back by k metres of z per metre, down to the height y; its rows follow the folds
  const stripe = (S, m, z0, z1, v0, k, y) => { const vb = S === wingF ? vF : vR, cut = S.cuts.filter(c => c > v0 + .02), R0 = [v0, ...cut, 1]; const R = R0.filter((c, i) => !lo || i === 0 || i === R0.length - 1 || Math.abs(c - (S === wingF ? .56 : .51)) < .001 || Math.abs(c - (S === wingF ? .62 : .57)) < .001 || c > .73 && c < .75 || c > .79 && c < .81); const map = (u, t) => { const x = t * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)), z = z0 + (z1 - z0) * u, e = vb(z - k * .6, y), at = n => n === R.length - 1 ? e : Math.min(R[n], e - .004 * (R.length - 1 - n)), w = at(i) + (at(i + 1) - at(i)) * (x - i); return [z - k * (w - v0), w]; }; map.rows = 1; film(S, HF, m, map, 1, R.length - 1); }, v = (z, y) => [z, vF(z, y)], w = (z, y) => [z, vR(z, y)], S = cab(0);
  sym(() => {
    // door: two slanted bars and a stack of steps running up into the bed
    D(S, SIDE, C.dark, [[-.600, .115], [-.170, .115], [.120, .640], [-.310, .640]]); D(S, SIDE, C.slate, [[-.125, .115], [-.020, .115], [.270, .640], [.165, .640]]); D(S, SIDE, C.dark, [[.025, .115], [.120, .115], [.410, .640], [.315, .640]]); D(S, SIDE, C.pale, [[.165, .115], [.195, .115], [.425, .531], [.425, .585]]); D(S, SIDE, C.dark, [[.240, .115], [.425, .115], [.425, .450], [.4249, .449]]);
    D(S, SIDE, C.dark, [[.466, .115], [.594, .115], [.594, .640], [.572, .640]]); D(S, SIDE, C.dark, [[-.625, -.052], [.594, -.052], [.594, .020], [-.625, .020]]);
    // bedside
    D(wingR, HF, C.dark, [w(.632, -.045), w(.878, -.015), w(.952, .28), w(.632, .28)]); D(wingR, HF, C.dark, [w(.632, .28), w(.952, .28), w(1.090, .640), w(.632, .640)]); for (const [m, z0, z1] of [[C.dark, 1.370, 1.530], [C.slate, 1.570, 1.630], [C.dark, 1.670, 2.080], [C.pale, 2.120, 2.150]]) stripe(wingR, m, z0, z1, .24, .13, .735);
    // front wing: the front that leans over the wheel
    for (const [m, z0, z1] of [[C.dark, -1.965, -1.490], [C.slate, -1.450, -1.370], [C.dark, -1.330, -1.230], [C.pale, -1.190, -1.162]]) stripe(wingF, m, z0, z1, .30, .13, .735);
    D(wingF, HF, C.dark, [v(-.888, .09), v(-.670, .09), v(-.670, .34), v(-.968, .34)]); D(wingF, HF, C.dark, [v(-.968, .34), v(-.670, .34), v(-.670, .640), v(-1.062, .640)]);
    // bonnet flank
    D(Bn, UP, C.dark, [[.350, -2.150], [.555, -2.110], [.555, -1.740], [.312, -1.770]]); D(Bn, UP, C.slate, [[.312, -1.055], [.555, -1.095], [.555, -1.030], [.312, -.990]]); D(Bn, UP, C.dark, [[.312, -.955], [.555, -.995], [.555, -.710], [.312, -.710]]);
  });
  D(Bn, UP, C.dark, [[-.235, -2.200], [.235, -2.200], [.150, -1.090], [-.150, -1.090]].map(p => p)); D((x, z, o) => o.set(x, roofY(x, z), z), UP, C.dark, [[-.62, -.352], [.62, -.352], [.40, -.210], [-.40, -.210]]);
}

// ---- lamps ----------------------------------------------------------------------------------------------------------------------------------------------------
function lamps({ O, L }, sym, lo) {
  sym(() => { // nose: canted housing with three hexagonal projectors that step down outwards, slim position strip under them
    const zq = (x, y) => faceZ(x, y) + .046; O.use(C.satin).panel(LAMP.map(p => [...p, { c: .03 }]), (x, y, o) => o.set(x, y, zq(x, y)), { hint: [0, 0, -1], r: .001, d: .002, wear: 0, maxLen: .3 });
    for (const [x, y, r] of [[.572, .404, .050], [.676, .421, .045], [.768, .438, .040]]) { const yaw = Math.PI - .20 * x, p = [x, y, zq(x, y) - .002]; O.at(p, [0, yaw, 0], g => { const hx = k => Array.from({ length: 6 }, (_, i) => [k * Math.cos(i * 1.0472 + .5236), k * Math.sin(i * 1.0472 + .5236), { c: .004 }]); g.use(C.clamp).prism(hx(r), .030, { r: .003, holes: lo ? [] : [hx(r * .84).map(q => [q[0], q[1], { c: .003, r: .002, d: .018 }])], back: false }); g.at([0, 0, -.012], null, q => q.use(M.chrome).lathe([[r * .84, .004], [r * .60, -.010], [.0, -.012]], 6, { axis: 'z', crease: 20 })); });
      L.at(p, [0, yaw, 0], g => { g.at([0, 0, lo ? .004 : -.006], null, q => q.use(C.optic).lathe([[r * .60, 0], [r * .55, .008], [r * .36, .014], [0, .016]], lo ? 10 : 20, { axis: 'z' })); if (!lo) g.at([0, 0, -.008], [0, 0, .5236], q => q.use(M.lampDRL).lathe([[r * .80, 0], [r * .79, .004], [r * .70, .004], [r * .69, 0]], 6, { axis: 'z', crease: 20 })); }); }
    L.use(M.lampIndF).panel([[.548, .335], [.755, .381], [.770, .395], [.548, .349]].map(p => [...p, { c: .004 }]), (x, y, o) => o.set(x, y, zq(x, y) - .007), { hint: [0, 0, -1], r: .002, d: .006, maxLen: .3 });
    // tail: stacked bars in the recess
    const tz = 2.434; O.use(C.satin).rbox(.940, .695, tz - .004, .200, .118, .010, .002); L.use(M.lampTail).rbox(.940, .735, tz + .006, .190, .028, .014, .004); L.use(M.lampBrake).rbox(.940, .700, tz + .006, .190, .028, .014, .004); L.use(M.lampInd).rbox(.980, .664, tz + .006, .110, .026, .014, .004); L.use(M.lampRev).rbox(.880, .664, tz + .006, .070, .026, .014, .004);
    // amber dust lamp on the outer edge of the roof bar
  });
  // roof bar: one long housing on three stalks in front of the peak, twelve cells behind a scratched cover
  const y = 1.446, z = -.372; O.at([0, y, z], [.06, Math.PI, 0], g => { g.use(C.clamp).rbox(0, 0, -.028, 1.130, .074, .060, .010); if (!lo) for (let i = 0; i < 28; i++) g.rbox(-.540 + i * .040, 0, -.066, .0035, .062, .026, .001); g.use(M.chrome).rbox(0, 0, .0040, 1.105, .056, .003, .001); g.use(C.clamp); for (const x of [-.5525, .5525]) g.rbox(x, 0, .006, .012, .074, .020, .003); });
  L.at([0, y, z], [.06, Math.PI, 0], g => { const n = lo ? 6 : 12; for (let i = 0; i < n; i++) g.at([-.5055 + i * 1.011 / (n - 1), 0, .0065], null, q => q.use(C.roofOptic).lathe([[lo ? .030 : .0265, 0], [.022, .007], [0, .0115]], lo ? 7 : 14, { axis: 'z' })); }); for (const x of [-.46, 0, .46]) O.use(C.satin).hexa([[x - .018, 1.360, -.330], [x + .018, 1.360, -.330], [x - .012, y - .030, -.350], [x + .012, y - .030, -.350], [x - .018, 1.360, -.300], [x + .018, 1.360, -.300], [x - .012, y - .024, -.322], [x + .012, y - .024, -.322]], .002);
  // dust light and centre brake light high on the cage: seen through the plume
  O.at([0, 1.262, 1.180], [.16, 0, 0], g => { g.use(C.clamp).rbox(0, 0, -.016, .420, .058, .034, .007); for (const x of [-.17, .17]) g.use(C.satin).bar([x, -.02, -.02], [x, -.160, -.060], .024, .006, .001); }); L.at([0, 1.262, 1.180], [.16, 0, 0], g => { for (const x of [-.140, .140]) g.use(C.amber).rbox(x, 0, .004, .110, .040, .010, .004); g.use(M.lampBrake).rbox(0, 0, .004, .150, .040, .010, .004); });
}

// ---- tube bumpers ---------------------------------------------------------------------------------------------------------------------------------------------------
function bumpers(O, sym, lo) {
  const T = (p, r = .0225, f = .10) => O.tube(p, r, { seg: 11, f, bend: 5 }); O.use(C.tube);
  T([[-.60, .270, -2.180], [-.560, .110, -2.420], [-.30, .080, -2.455], [.30, .080, -2.455], [.560, .110, -2.420], [.60, .270, -2.180]], .0255, .10); T([[-.300, .185, -2.12], [-.290, .225, -2.38], [-.240, .235, -2.425], [.240, .235, -2.425], [.290, .225, -2.38], [.300, .185, -2.12]], .0190, .06);
  sym(() => { T([[.245, -.085, -2.09], [.250, .070, -2.445]], .0225); T([[.245, .082, -2.448], [.230, .235, -2.420]], .0165); T([[.300, .185, -2.12], [.590, .235, -2.250]], .0165);
    O.use(C.rawDk).at([.150, .030, -2.448], [.35, 0, 0], g => { g.rbox(0, 0, 0, .014, .085, .070, .004); g.use(M.hook).tube([[-.024, -.012, -.010], [-.030, -.055, -.016], [0, -.095, -.022], [.030, -.055, -.016], [.024, -.012, -.010]], .0092, { seg: 8, f: .03 }); g.use(M.zinc).at([0, -.012, -.010], null, q => q.cyl(.009, .070, 10, { axis: 'x' })); }); O.use(C.tube); });
  // rear: hoop from the frame legs, strong centre section with a tow eye
  T([[-.390, .240, 2.33], [-.470, .200, 2.500], [-.44, .165, 2.560], [.44, .165, 2.560], [.470, .200, 2.500], [.390, .240, 2.33]], .0255, .07); T([[-.390, .245, 2.32], [-.60, .380, 2.500], [-.56, .425, 2.530], [.56, .425, 2.530], [.60, .380, 2.500], [.390, .245, 2.32]], .0190, .07);
  sym(() => { T([[.300, .165, 2.560], [.300, .425, 2.530]], .0165); T([[.560, .425, 2.530], [.640, .640, 2.070]], .0165); }); O.use(M.skid).hexa([[-.285, .185, 2.560], [.285, .185, 2.560], [-.285, .408, 2.537], [.285, .408, 2.537], [-.285, .185, 2.565], [.285, .185, 2.565], [-.285, .408, 2.542], [.285, .408, 2.542]], .002);
  O.at([0, .130, 2.565], [.1, 0, 0], g => { g.use(C.rawDk).rbox(0, .01, 0, .016, .080, .080, .004); g.use(M.hook).tube([[-.026, 0, .020], [-.032, -.045, .030], [0, -.090, .040], [.032, -.045, .030], [.026, 0, .020]], .0098, { seg: 8, f: .03 }); g.use(M.zinc).at([0, 0, .020], null, q => q.cyl(.0095, .076, 10, { axis: 'x' })); });
}

// ---- everything carried behind the cab -----------------------------------------------------------------------------------------------------------------------------------
function tailKit({ P, O }, sym, lo) {
  // cross member that ties the bedsides together: the tail line
  P.use(M.paint).panel([[-.742, 2.365], [.742, 2.365], [.742, 2.462], [-.742, 2.462]].map((p, i) => [...p, { c: .008, r: i === 2 ? .014 : i === 0 ? .010 : .003, d: i === 2 ? .085 : .02 }]), (x, z, o) => o.set(x, crownR(z) - .004 + .045 * sst(2.36, 2.46, z), z), { hint: UP, step: .12, maxLen: .3, tol: .0015 }); O.use(C.glassIn).rbox(0, .868, 2.415, 1.46, .006, .085, 0); if (!lo) for (let i = 0; i < 7; i++) dzus(O, [-.66 + i * .22, crownR(2.395) + .002, 2.390], [0, 1, -.1], lo);
  // radiator laid back behind the cab, twin fans in a carbon shroud, ducts from the scoops
  const A = HP.fanTilt, at = (y, z) => [0, y, z]; O.at([0, .985, .845], [A, 0, 0], g => { g.use(M.alu).rbox(0, 0, -.045, 1.10, .50, .070, .006); g.use(M.voidBlack).rbox(0, 0, -.0815, .98, .44, .002, 0); if (!lo) for (let i = 0; i < 26; i++) g.use(C.fin).rbox(0, -.205 + i * .0164, -.0835, .98, .0030, .003, 0); for (const s of [-1, 1]) { g.use(M.alu).rbox(s * .555, 0, -.045, .060, .51, .078, .016); }
    const n = lo ? 14 : 28; g.use(C.carbon).panel([[-.52, -.24], [.52, -.24], [.52, .24], [-.52, .24]].map(p => [...p, { c: .03 }]), (x, y, o) => o.set(x, y, .012), { hint: [0, 0, 1], r: .012, d: .030, holes: [ring(n, -.262, 0, .212, .212, { r: .010, d: .040 }), ring(n, .262, 0, .212, .212, { r: .010, d: .040 })], maxLen: .3, step: .3 }); g.use(M.voidBlack).rbox(0, 0, -.006, .98, .44, .003, 0);
    for (const s of [-1, 1]) g.at([s * .262, 0, .022], null, q => { q.use(C.satin); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .5; q.bar([.03 * Math.cos(a), .03 * Math.sin(a), .010], [.214 * Math.cos(a), .214 * Math.sin(a), .004], .012, .008, .001, [0, 0, 1]); } q.at([0, 0, .012], null, k => k.cyl(.048, .030, 16, { axis: 'z' })); if (!lo) for (const r of [.10, .155]) q.use(C.mesh).tube(Array.from({ length: 16 }, (_, i) => [r * Math.cos(i * .3927), r * Math.sin(i * .3927), .016]), .0024, { seg: 4, f: 0, closed: true }); });
    g.use(M.zinc).at([-.50, .268, -.045], null, q => q.cyl(.027, .024, 14)); });
  for (let f = 0; f < 2; f++) O.rigid(BN.FAN[f], () => O.at(HP.fan[f], [A, 0, 0], g => { const nb = lo ? 5 : 9; for (let i = 0; i < nb; i++) { const a = i * 6.2832 / nb, s = f ? -1 : 1; g.at([0, 0, -.010], [0, 0, a], k => k.use(C.satin).hexa([[-.016, .040, -.012 * s], [.016, .040, .010 * s], [-.030, .200, -.010 * s], [.032, .200, .008 * s], [-.016, .040, -.008 * s], [.016, .040, .014 * s], [-.030, .200, -.007 * s], [.032, .200, .011 * s]], 0)); } g.use(C.satin).at([0, 0, -.008], null, q => q.cyl(.044, .026, 14, { axis: 'z' })); }));
  sym(() => O.use(C.carbon).hexa([[.560, .800, .720], [.830, .965, .800], [.560, 1.190, .620], [.790, 1.205, .800], [.560, .800, .900], [.830, .965, .870], [.560, 1.190, .800], [.790, 1.205, .870]], .010));
  // fuel cell in its cradle, dry-break fillers, oil tank, battery, fire bottle
  O.use(C.cell).hexa([[-.40, .380, .670], [.40, .380, .670], [-.42, .700, .650], [.42, .700, .650], [-.40, .380, 1.000], [.40, .380, 1.000], [-.42, .700, .985], [.42, .700, .985]], .024); O.use(C.rawDk); for (const x of [-.24, .24]) { O.rbox(x, .704, .818, .036, .005, .345, .001); O.hexa([[x - .018, .375, 1.0025], [x + .018, .375, 1.0025], [x - .018, .702, .9875], [x + .018, .702, .9875], [x - .018, .375, 1.0065], [x + .018, .375, 1.0065], [x - .018, .702, .9915], [x + .018, .702, .9915]], .001); } O.use(C.tube).tube([[-.42, .375, .66], [.42, .375, .66], [.42, .375, 1.005], [-.42, .375, 1.005]], .013, { seg: 7, f: .03, closed: true });
  O.at([-.06, .706, .800], null, g => { g.use(C.raw).lathe([[.078, 0], [.078, .008], [.060, .010], [.054, .034], [.046, .036]], 22, { crease: 30, wear: .4 }); g.use(C.fitB).lathe([[.046, .030], [.044, .046], [.030, .050], [0, .050]], 16, { crease: 30 }); });
  O.at([-.500, .165, .790], null, g => { g.use(C.raw).lathe([[0, 0], [.060, 0], [.072, .016], [.072, .330], [.050, .372], [.030, .378]], 18, { crease: 30, wear: .3 }); g.use(C.fitA).lathe([[.030, .370], [.030, .392], [.022, .398], [0, .398]], 12, { crease: 30 }); for (const y of [.09, .26]) g.use(C.clamp).at([0, y, 0], null, q => q.lathe([[.0725, -.011], [.0745, -.009], [.0745, .009], [.0725, .011]], 18)); }); O.use(C.braid).tube([[-.500, .20, .86], [-.52, .10, .70], [-.545, -.03, .50]], .011, { seg: 6, f: .06 });
  O.use(M.tank).rbox(.505, .285, .770, .150, .180, .190, .010); O.use(C.strap).rbox(.505, .285, .770, .155, .186, .030, .002); O.at([.520, .640, .755], [0, 0, 0], g => { g.use(C.bottle).at([0, 0, 0], null, q => q.lathe([[0, -.16], [.036, -.158], [.044, -.140], [.044, .110], [.030, .140], [.014, .152], [0, .152]], 16)); g.use(C.clamp); for (const y of [-.09, .06]) g.at([0, y, 0], null, q => q.lathe([[.0445, -.010], [.046, -.008], [.046, .008], [.0445, .010]], 14)); });
  // spare rack: two bars, a clamp post, ratchet straps; the lower wheel of the pair
  O.use(C.tube).tube([[-.618, .690, 1.500], [.618, .690, 1.500]], .019, { seg: 9 }); O.tube([[-.640, .640, 2.07], [-.30, .585, 2.22], [.30, .585, 2.22], [.640, .640, 2.07]], .019, { seg: 9, f: .10 });
  const TL = SPARE.tilt[0], N = [0, Math.cos(TL), Math.sin(TL)], q0 = SPARE.pos, q1 = [0, q0[1] - .352 * N[1], q0[2] - .352 * N[2]]; O.at(q1, SPARE.tilt, g => lowerSpare(g, lo)); O.at(q0, SPARE.tilt, g => { g.use(C.raw).at([.098, 0, 0], null, q => q.cyl(.021, .16, 12, { axis: 'x' })); g.use(C.clamp).at([.152, 0, 0], null, q => { q.lathe([[.085, -.012], [.092, -.006], [.092, .004], [.040, .010], [.036, .026], [0, .028]], 20, { axis: 'x', crease: 30, wear: .5 }); q.rbox(.030, 0, 0, .018, .150, .022, .005); q.rbox(.030, 0, 0, .018, .022, .150, .005); }); });
  O.use(C.strap); for (const s of [-1, 1]) { const p = (x, y, z) => [x, y, z], w = [[s * .30, .640, 1.500], [s * .30, 1.045, 1.362], [s * .30, 1.330, 1.400], [s * .30, 1.402, 1.455], [s * .30, 1.336, 1.955], [s * .30, 1.296, 2.230], [s * .30, 1.215, 2.295], [s * .30, .900, 2.300], [s * .30, .600, 2.210]]; const Pp = O.fillet(w.map(k => v3(...k)), .05, lo ? 1 : 3, false); for (let i = 0; i < Pp.length - 1; i++) O.bar(Pp[i].toArray(), Pp[i + 1].toArray(), .0035, .042, 0, [1, 0, 0]); O.use(C.rawDk).at([s * .30, 1.075, 2.312], [.05, 0, 0], g => { g.rbox(0, 0, .010, .060, .085, .026, .004); g.cyl(.010, .082, 8, { axis: 'x' }); }); O.use(C.strap); }
  // whip aerial with a small pennant, GPS puck, radio aerial on the roof
  const b = [-.560, .660, 2.090], H = 1.95, w = y => Math.min(1.1, Math.max(0, (y - b[1] - .12) / H)) ** 1.8, n = lo ? 6 : 12; O.use(M.zinc).at(b, null, g => g.lathe([[.024, -.02], [.024, .012], [.014, .020], [.010, .12], [0, .122]], 12)); O.blend(0, BONE.ANT, (x, y) => w(y), 0, () => { O.use(C.fitB).tube(Array.from({ length: n + 1 }, (_, i) => [b[0], b[1] + .12 + H * i / n, b[2] + .05 * (i / n) ** 2]), .0045, { seg: 5, f: 0, rad: t => 1.2 - .5 * t }); const y1 = b[1] + .10 + H; O.use(C.strap).grid(lo ? 5 : 12, lo ? 1 : 3, (u, q, o) => o.set(b[0] + .03 * Math.sin(u * 6.5 + 1) * u, y1 - .22 * (.5 + (q - .5) * (1 - u * .15)) - .03 * u * u, b[2] + .055 + .30 * u), [1, 0, 0], { two: true }); });
  O.use(C.satin).at([.30, roofY(.30, .42) - .002, .42], null, g => g.lathe([[.042, 0], [.040, .010], [.026, .020], [0, .022]], 18)); O.at([-.34, roofY(.34, .50), .50], null, g => { g.use(M.zinc).lathe([[.016, 0], [.014, .012], [.006, .018]], 10); g.use(C.satin).tube([[0, .015, 0], [0, .30, .02]], .0030, { seg: 5 }); });
  // side mirrors on stalks from the screen posts
  sym(() => { O.use(C.satin).tube([[.800, .955, -.545], [.93, 1.005, -.600], [.985, 1.02, -.600]], .0085, { seg: 7, f: .04 }); O.at([1.045, 1.030, -.598], [0, -.14, 0], g => { g.use(C.dark === 0 ? C.satin : C.clamp).rbox(0, 0, -.008, .150, .080, .030, .012); g.use(M.mirror).rbox(0, 0, .0085, .134, .066, .002, 0); }); });
}
// only tread edge and rim lip of the lower spare can be seen between the straps
function lowerSpare(g, lo) {
  if (!lo) g.at([0, 0, 0], null, h => { const d = h.detail; h.detail = .5; buildTyre(h); h.detail = d; }, [.33 / .36, .508 / .51, .508 / .51]); else {
  const k = .508 / .51, q = .33 / .36, P = [[.150, .236], [.1735, .322], [.179, .372], [.1765, .427], [.157, .470], [.135, .486], [.05, .4905]].map(([x, r]) => [r * k, x * q]); g.use(M.rubber); g.lathe([...P, ...P.slice().reverse().map(p => [p[0], -p[1]])], lo ? 16 : 32, { axis: 'x', crease: 50 });
  const n = lo ? 13 : 30; for (let i = 0; i < n; i++) for (const s of [-1, 1]) g.at([0, 0, 0], [(i + (s > 0 ? .5 : 0)) / n * 6.2832, 0, 0], h => { const w = lo ? .065 : .034; h.hexa([[s * .058, .484, -w], [s * .134, .478, -w], [s * .058, .5065, -w], [s * .134, .499, -w], [s * .058, .484, w * .5], [s * .134, .478, w * .5], [s * .058, .5065, w * .5], [s * .134, .499, w * .5]], 0); if (!lo) h.hexa([[s * .150, .400, -w * .7], [s * .158, .400, -w * .7], [s * .140, .490, -w], [s * .160, .474, -w], [s * .150, .400, w * .4], [s * .158, .400, w * .4], [s * .140, .490, w * .6], [s * .160, .474, w * .6]], 0); });
  }
  g.use(M.beadlock).lathe([[.250, .124], [.254, .134], [.250, .146], [.214, .147], [.208, .12]], lo ? 20 : 36, { axis: 'x', crease: 38, wear: 1 }); g.use(M.rim).lathe([[.208, .12], [.190, .05], [.10, .03], [0, .03]], 24, { axis: 'x' }); g.lathe([[0, -.02], [.19, -.03], [.225, -.128]], 24, { axis: 'x' });
}
