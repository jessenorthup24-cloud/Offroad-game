// Kestrel bodywork: visor nose, clamshell bonnet, one-piece tub sides, tube half doors, plate fenders, exo cage, bikini top, bumpers, spare carrier.
import * as THREE from 'three';
import { smooth } from '../noise.js';
import { v3, mat } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { hook } from '../truck-body.js';
import { ZF, ZR, SPEC } from './kestrel-dims.js';

// extra materials in the shared palette's style. Open cabin: cloth and floor get some of the weather too
export const K = {
  plate: mat('#7d7e7b', .50, .85, { wear: .5, k: 3 }), tube: mat('#1a1b1b', .44, .2, { wear: 1, k: 3 }), cloth: mat('#6d5f45', .96, 0, { k: 1, mud: .5 }), clothDk: mat('#2e2c27', .95, 0, { k: 1, mud: .3 }),
  optic: mat('#59626a', .05, 0, { k: 1 }), blade: mat('#aeb4b6', .20, 0, { k: 2 }), roofOptic: mat('#6c7478', .06, 0, { k: 5 }), bowl: mat('#1c1e20', .22, .9, { mud: .4 }),
  mesh: mat('#0c0c0d', .55, .5, { mud: .5 }), bag: mat('#4d5345', .82, 0, { k: 1 }), bagDk: mat('#23241f', .85, 0, { k: 1 }), screen: mat('#1b211d', .04, 0, { mud: .30, k: 1 }), alloy: mat('#a3a49f', .38, 1, { mud: .4, wear: .2 }), liner: mat('#17181a', .86, 0, { k: 2, mud: .8 }),
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// ---- master surfaces ---------------------------------------------------------------------------------------------------------
const CREASE = .33;
export function sideX(z, y) { // half width of the tub: hard shoulder at the crease, leaning in above it, tucked under at the sill
  return smin(.784 - .055 * (CREASE - y), .784 - .22 * (y - CREASE), .022) - .030 * smooth(.03, -.09, y) - .012 * (z / 1.6) ** 2 - .040 * smooth(-.50, -.70, z);
}
const SIDE = off => { const f = (z, y, o) => o.set(sideX(z, y) + off, y, z); f.cuts = [.312, .322, .331, .340, .350]; return f; };
const SIDEc = off => (z, y, o) => o.set(sideX(z, y) + off, y, z);
const hs = z => Math.min(1, Math.max(0, (-.66 - z) / 1.04));
export const hoodW = z => .640 - .080 * hs(z);                                   // half width of the bonnet
export const hoodY = (x, z) => { const s = hs(z), a = Math.abs(x), w = hoodW(z); return .606 - .030 * s - .062 * s ** 3 - .022 * (x / .6) ** 2 - .030 * smooth(w - .13, w, a) + .024 * smooth(.285, .215, a) * smooth(-.70, -.80, z) * smooth(-1.72, -1.40, z); };
export const screenZ = (x, y) => -.600 + (y - .585) * .488 - .022 * (1 - (x / .66) ** 2);
const visZ = (x, y) => -1.748 + .110 * (x / .83) ** 2 + .24 * (y - .33);          // the visor face
const cagePath = s => [[s * .672, .03, -.545], [s * .666, .56, -.530], [s * .600, 1.215, -.215], [s * .578, 1.258, -.13], [s * .565, 1.262, .43], [s * .575, 1.225, .50], [s * .690, .56, .515], [s * .700, .03, .515]];
const tail = 1.664;

export function buildBody(G) {
  const { P, O, L, W } = G, lo = O.detail < .7, all = [P, O, L, W];
  const sym = fn => { fn(1); for (const g of all) g.push(new THREE.Matrix4().makeScale(-1, 1, 1)); fn(-1); for (const g of all) g.pop(); };
  tub(P, O, L, sym, lo); nose(P, O, L, W, sym, lo); fenders(O, sym, lo); screen(P, O, L, W, sym, lo); doors(P, O, sym, lo); cage(O, sym, lo); top(O, sym, lo); bumpers(O, L, sym, lo); carrier(O, lo); kit(O, lo);
}

// ---- tub: each side is a single pressing with the door aperture and the high-cut rear arch ---------------------------------------
function tub(P, O, L, sym, lo) {
  sym(() => {
    P.use(M.paint).panel([[-.690, -.072, { c: .03 }], [.640, -.072, { r: .008, c: .02 }], [.735, .225, { r: .008, c: .06 }], [.830, .318, { r: .008, c: .07 }], [1.545, .318, { r: .008, c: .06 }], [1.612, .135, { r: .008, c: .04 }], [tail, .118, { r: .018, d: .05, c: .015 }], [tail, .505, { r: .016, d: .050, c: .035 }], [.560, .505, { r: .012, d: .050, c: .02 }], [.475, .455, { r: .012, d: .050, c: .05 }], [.325, .128, { r: .012, d: .050, c: .055 }], [-.445, .160, { r: .012, d: .050, c: .05 }], [-.462, .535, { r: .012, d: .05, c: .045 }], [-.690, .560, { r: .008, d: .03, c: .02 }]], SIDE(0), { r: .010, d: .035, step: .12, maxLen: .26 });
    // inner skins (the cabin is open, so every panel has a back)
    O.use(K.liner).panel([[-.690, -.02], [.60, -.02], [.60, .122], [.325, .122], [-.445, .152], [-.690, .152]], SIDEc(-.050), { hint: [-1, 0, 0], r: .002, d: .004, wear: 0, maxLen: .6, tol: .004 });
    O.panel([[-.690, .145], [-.452, .145], [-.468, .55], [-.690, .57]], SIDEc(-.050), { hint: [-1, 0, 0], r: .002, d: .004, c: .03, wear: 0, maxLen: .6, tol: .004 });
    O.panel([[.330, .118], [1.63, .118], [1.63, .498], [.562, .498], [.480, .450]], SIDEc(-.050), { hint: [-1, 0, 0], r: .002, d: .004, c: .05, wear: 0, maxLen: .6, tol: .004 });
    O.use(M.blackPoly).panel([[-.640, -.055], [.622, -.055], [.655, .045], [-.640, .075]], SIDE(.007), { r: .006, d: .014, c: .016 }); if (!lo) for (let i = 0; i < 8; i++) O.use(M.zinc).bolt([sideX(-.60 + i * .172, -.030) + .007, -.030, -.60 + i * .172], [1, 0, 0], .0055);
    const qv = [[.555, .368], [.660, .368], [.705, .465], [.600, .465]]; O.use(M.blackPoly).panel(qv, SIDE(.005), { r: .004, d: .012, c: .014 }); O.use(M.voidBlack); for (let i = 0; i < 4; i++) { const y = .378 + i * .021, z = .570 + i * .0095; O.panel([[z, y], [z + .092, y], [z + .099, y + .012], [z + .007, y + .012]], SIDE(.0062), { r: .001, d: .002, c: .004, wear: 0 }); }
    // tie-down rail along the tub top, bolted
    O.use(M.alu).rbox(.703, .500, 1.10, .034, .010, 1.02, .003); O.use(M.voidBlack).rbox(.703, .5055, 1.10, .011, .001, 1.00, 0); for (let i = 0; i < 5; i++) O.use(M.zinc).bolt([.703, .505, .64 + i * .23], [0, 1, 0], .006);
    // rear corner with the lamp blade
    const RX = (x, y, o) => o.set(x, y, tail + .004 - .010 * (x / .7) ** 2);
    P.use(M.paint).panel([[.515, .118], [.752, .118], [.766, CREASE, { c: .05 }], [.728, .505], [.515, .505]], RX, { hint: [0, 0, 1], r: .012, d: .035, c: .02, holes: [[[.588, .180], [.692, .180], [.690, .465], [.588, .465]].map(p => [...p, { r: .005, d: .03, c: .014 }])] });
    O.use(M.blackPoly).rbox(.640, .3225, tail - .012, .110, .292, .018, .004); O.rbox(.640, .3225, tail + .002, .010, .270, .016, .002); O.rbox(.640, .252, tail + .001, .094, .008, .014, .001);
    for (const [m, x, y, w, h] of [[M.lampTail, .615, .360, .036, .196], [M.lampBrake, .665, .360, .036, .196], [M.lampInd, .615, .2165, .036, .056], [M.lampRev, .665, .2165, .036, .056]]) { O.use(M.chrome).rbox(x, y, tail - .0025, w + .004, h + .004, .002, 0); L.use(m).rbox(x, y, tail + .002, w, h, .010, .004); }
    // fuel filler on the left only is added below; wheel boxes inside the tub
    O.use(K.liner).hexa([[.420, .058, .74], [.725, .058, .74], [.420, .366, .80], [.725, .366, .80], [.420, .058, 1.615], [.725, .058, 1.615], [.420, .366, 1.615], [.725, .366, 1.615]], .016); if (!lo) for (let i = 0; i < 4; i++) O.rbox(.573, .369, .90 + i * .20, .20, .008, .05, .003);
    // arch liner: roof and inner wall, seen from outside with the coilover in front
    O.use(M.liner).rbox(.60, .352, 1.19, .30, .012, .84, .002); O.rbox(.424, .13, 1.18, .010, .46, .92, .002); O.hexa([[.42, -.07, .640], [.74, -.07, .640], [.42, .34, .775], [.74, .34, .775], [.42, -.07, .628], [.74, -.07, .628], [.42, .34, .763], [.74, .34, .763]], 0);
  });
  // tub floor with pressed ribs, tail wall and tailgate
  O.use(K.liner).rbox(0, .066, 1.10, 1.48, .012, 1.10, .003); for (let i = 0; i < 7; i++) O.rbox(-.33 + i * .11, .074, 1.10, .055, .010, 1.02, .004); O.rbox(0, .062, .548, 1.36, .10, .012, .003);
  O.rbox(0, .29, 1.628, 1.42, .43, .012, .003);
  P.use(M.paint).panel([[-.507, .118], [.507, .118], [.507, .505], [-.507, .505]], (x, y, o) => o.set(x, y, tail + .004 - .010 * (x / .7) ** 2 - .009 * smooth(.45, .42, Math.abs(x)) * smooth(.165, .195, y) * smooth(.455, .425, y)), { hint: [0, 0, 1], r: .010, d: .035, c: .018, maxLen: .2, tol: .001 });
  O.use(M.blackPoly).rbox(0, .507, 1.645, 1.00, .010, .044, .003); for (const s of [-1, 1]) O.use(K.tube).at([s * .455, .110, tail + .012], null, g => { g.cyl(.010, .09, 8, { axis: 'x' }); g.rbox(0, .024, -.002, .07, .04, .008, .002); });
  // fuel filler, left quarter: recessed cap behind a hinged guard ring
  O.at([-sideX(.60, .42), .420, .60], [0, 0, Math.PI / 2 - .21], g => { g.use(K.tube).lathe([[.062, -.004], [.062, .005], [.056, .009], [.047, .009], [.045, -.004]], 22, { wear: 1 }); g.use(M.blackPoly).lathe([[.044, 0], [.042, .008], [.036, .012], [0, .013]], 18); g.rbox(0, .015, 0, .012, .010, .060, .003); for (let i = 0; i < 5; i++) g.bolt([.054 * Math.cos(i * 1.2566), .008, .054 * Math.sin(i * 1.2566)], [0, 1, 0], .0036); });
  // dark structure behind shut lines and the firewall as seen through the front arch
  O.use(M.jamb).rbox(0, .31, tail - .030, 1.44, .37, .004, 0); O.use(M.liner).rbox(0, .25, -.672, 1.33, .62, .014, .003);
}

// ---- nose: full-width visor with slim projectors behind a dark mesh, bonnet, side skins ------------------------------------------
function nose(P, O, L, W, sym, lo) {
  const V = d => (x, y, o) => o.set(x, y, visZ(x, y) + d), hole = [[-.806, .347], [.806, .347], [.786, .480], [-.786, .480]];
  P.use(M.paint).panel([[-.838, .322, { d: .10 }], [.838, .322, { d: .10 }], [.812, .504, { d: .06 }], [-.812, .504, { d: .10 }]], V(0), { hint: [0, 0, -1], r: .012, d: .10, c: .040, step: .11, holes: [hole.map(p => [...p, { r: .007, d: .05, c: .026 }])] });
  O.use(M.voidBlack).grid(10, 1, (u, v, o) => { const x = -.83 + 1.66 * u; o.set(x, .33 + .16 * v, visZ(x, .33 + .16 * v) + .056); }, [0, 0, -1]); O.use(M.blackPoly).grid(10, 1, (u, v, o) => { const x = -.822 + 1.644 * u; o.set(x, .332 + .160 * v, visZ(x, .41) + .086); }, [0, 0, 1]);
  sym(() => { const z = (x, y) => visZ(x, y) + .094; P.use(M.paint).hexa([[.555, .334, z(.555, .33)], [.830, .330, z(.830, .33)], [.555, .500, z(.555, .50)], [.808, .498, z(.808, .50)], [.555, .352, -1.360], [.700, .352, -1.440], [.555, .470, -1.360], [.660, .420, -1.440]], .012); });
  // woven wire mesh following the visor curve, left out where the lamp modules sit
  O.use(K.mesh); const inLamp = x => { const a = Math.abs(x); return a > .325 && a < .765; }, bar = (x0, y0, x1, y1, w) => { const a = visZ(x0, y0) + .016, b = visZ(x1, y1) + .016; O.hexa([[x0 - w, y0, a], [x0 + w, y0, a], [x1 - w, y1, b], [x1 + w, y1, b], [x0 - w, y0, a + .003], [x0 + w, y0, a + .003], [x1 - w, y1, b + .003], [x1 + w, y1, b + .003]], 0, { skip: '+z-y+y' }); };
  if (lo) for (let i = 0; i < 26; i++) { const x = -.79 + i * .0632; if (!inLamp(x)) bar(x - .014, .345, x + .014, .482, .005); } else for (let i = -4; i < 74; i++) { const x = -.80 + i * .0225; for (const s of [-1, 1]) { const a = s > 0 ? x : x + .066, b = s > 0 ? x + .066 : x; if (inLamp((a + b) / 2) || Math.max(Math.abs(a), Math.abs(b)) > .80) continue; bar(a, .345, b, .482, .0021); } }
  // lamp modules: three stacked-optic projectors under a light blade, one housing each
  sym(() => {
    for (const x of [.4375, .650]) { const f = .22 * x / .83 ** 2, pose = [[x, .4135, visZ(x, .4135)], [.235, -Math.atan(f), 0]]; const w = .200;
      O.at(...pose, g => { g.use(M.blackPoly).rbox(0, 0, .024, w, .104, .050, .008); g.use(K.bowl).rbox(0, -.009, -.0010, w - .024, .054, .002, 0); if (!lo) for (const dx of [-.0605, 0, .0605]) g.use(M.chrome).tube([[dx - .0225, -.0275, -.004], [dx + .0225, -.0275, -.004], [dx + .0225, .0095, -.004], [dx - .0225, .0095, -.004]], .0022, { seg: 5, f: .010, closed: true }); g.use(M.blackPoly); for (const dx of [-.0905, -.030, .030, .0905]) g.rbox(dx, -.009, -.004, .009, .058, .010, .002); g.rbox(0, .0245, -.004, w - .012, .008, .012, .002); g.rbox(0, -.040, -.004, w - .012, .010, .012, .002); });
      L.at(...pose, g => { for (const dx of [-.0605, 0, .0605]) { g.use(K.optic).grid(lo ? 3 : 8, lo ? 2 : 6, (u, v, o) => { const a = u * 2 - 1, b = v * 2 - 1; o.set(dx + a * .0195, -.009 + b * .0155, -.003 - .013 * (1 - a * a) ** .5 * (1 - b * b) ** .5); }, [0, 0, -1]); } g.use(K.blade).rbox(0, .0360, -.004, w - .024, .0055, .008, .002); }); }
    const x = .7765; O.at([x, .4135, visZ(x, .4135)], [.235, -.24, 0], g => g.use(M.blackPoly).rbox(0, 0, .018, .034, .108, .036, .004)); L.at([x, .4135, visZ(x, .4135)], [.235, -.24, 0], g => g.use(M.lampIndF).rbox(0, 0, -.002, .020, .092, .010, .003));
  });
  O.use(M.alloyDark).rbox(0, .4135, visZ(0, .4135) + .018, .43, .044, .012, .004); O.at([0, .4135, visZ(0, .4135) + .010], [.235, Math.PI, 0], g => letters(g, 'KESTREL', .0255, .0045, .0046, K.alloy));
  // lower valance: tucks back, one broad intake with horizontal blades
  const LV = (x, y, o) => o.set(x, y, visZ(x, .33) + .012 + .42 * (.325 - y)), ih = [[-.36, .185], [.36, .185], [.42, .292], [-.42, .292]];
  P.use(M.paint).panel([[-.47, .148], [.47, .148], [.560, .318], [-.560, .318]], LV, { hint: [0, 0, -1], r: .010, d: .04, c: .03, holes: [ih.map(p => [...p, { r: .008, d: .04, c: .026 }])] });
  O.use(M.voidBlack).rbox(0, .235, -1.600, .96, .17, .006, 0); O.use(M.alloyDark); for (let i = 0; i < (lo ? 0 : 30); i++) O.rbox(-.42 + i * .029, .238, -1.607, .003, .12, .008, 0); O.use(M.blackPoly); for (const y of [.212, .239, .266]) { const p = v3(0, 0, 0); LV(0, y, p); O.rbox(0, y, p.z + .030, .80, .006, .030, .002); }
  // bonnet: central spine, dropped shoulders, front edge follows the visor
  const n = lo ? 4 : 8, front = []; for (let i = 0; i <= n; i++) { const x = .555 - 1.11 * i / n; front.push([x, -1.706 + .110 * (x / .83) ** 2 + .006, { r: .020, d: .035, c: i === 0 || i === n ? .035 : 0 }]); }
  P.use(M.paint).panel([[-.634, -.668, { r: .010, d: .03, c: .014 }], [.634, -.668, { r: .014, d: .03, c: .014 }], ...front.map((p, i) => i === n ? [p[0], p[1], { r: .014, d: .03, c: .035 }] : p)], (x, z, o) => o.set(x, hoodY(x, z), z), { hint: [0, 1, 0], step: .07, tol: .0009 });
  P.panel([[-.682, -.578, { r: .005, d: .03, c: .012 }], [.682, -.578, { r: .005, d: .03, c: .012 }], [.672, -.660], [-.672, -.660]], (x, z, o) => o.set(x, .604 - .024 * (x / .6) ** 2 - .020 * smooth(.56, .68, Math.abs(x)), z), { hint: [0, 1, 0], r: .006, d: .03, c: .012 });
  O.use(M.voidBlack); for (let i = 0; i < 17; i++) { const x = -.32 + i * .04; O.rbox(x, .6055 - .024 * (x / .6) ** 2, -.617, .022, .002, .030, 0); }
  sym(s => {
    // bonnet side skin with a louvred outlet, name plate ahead of it
    const top = z => hoodY(hoodW(z), z) - .016, HS = off => (z, y, o) => o.set(hoodW(z) - .004 + .045 * (.52 - y) + off, y, z);
    const vent = [[-1.055, .392], [-.785, .392], [-.785, .488], [-1.020, .488]];
    P.use(M.paint).panel([[-1.640, .335], [-.672, .335], [-.672, top(-.672)], [-.90, top(-.9), { c: 0 }], [-1.15, top(-1.15), { c: 0 }], [-1.40, top(-1.4), { c: 0 }], [-1.640, top(-1.64)]], HS(0), { hint: [1, 0, 0], r: .006, d: .028, c: .012, holes: [vent.map(p => [...p, { r: .006, d: .022, c: .020 }])] });
    O.use(M.voidBlack).panel(vent.map(p => [...p, { c: .02 }]), HS(-.016), { r: .001, d: .002, wear: 0 }); O.use(M.blackPoly); for (let i = 0; i < 6; i++) { const z = -1.015 + i * .043, q = v3(0, 0, 0); HS(-.004)(z, .44, q); O.hexa([[q.x - .014, .394, z - .014], [q.x + .002, .394, z - .014], [q.x - .018, .487, z - .008], [q.x - .002, .487, z - .008], [q.x - .014, .394, z - .008], [q.x + .006, .394, z + .012], [q.x - .018, .487, z - .002], [q.x + .002, .487, z + .018]], .0015); }
    // bonnet heat extractors either side of the spine: mesh over dark, bolted frames
    const ev = [[.335, -1.29], [.455, -1.29], [.470, -1.02], [.350, -1.02]], HT_ = d => (x, z, o) => o.set(x, hoodY(x, z) + d, z); O.use(K.tube).panel(ev, HT_(.005), { hint: [0, 1, 0], r: .003, d: .008, c: .022, holes: [[[.353, -1.272], [.440, -1.272], [.452, -1.038], [.365, -1.038]].map(p => [...p, { r: .002, d: .004, c: .012 }])] }); O.use(M.voidBlack).panel(ev.map(p => [...p, { c: .02 }]), HT_(.0012), { hint: [0, 1, 0], r: .001, d: .002, wear: 0 }); O.use(M.blackPoly); for (let i = 0; i < 7; i++) { const z = -1.250 + i * .032; O.hexa([[.358, hoodY(.36, z) + .001, z - .004], [.446, hoodY(.446, z) + .001, z - .004], [.358, hoodY(.36, z) + .006, z - .002], [.446, hoodY(.446, z) + .006, z - .002], [.358, hoodY(.36, z) + .001, z + .020], [.446, hoodY(.446, z) + .001, z + .020], [.358, hoodY(.36, z) + .003, z + .020], [.446, hoodY(.446, z) + .003, z + .020]], .001); }
    for (const [x, z] of [[.345, -1.281], [.447, -1.281], [.460, -1.029], [.358, -1.029]]) O.use(M.zinc).bolt([x, hoodY(x, z) + .005, z], [0, 1, 0], .0042);
    // over-centre bonnet clamps, rear hinges
    O.at([.548, top(-1.52) - .002, -1.52], [0, 0, -.25], g => { g.use(M.rubber).rbox(.006, .010, 0, .030, .014, .060, .004); g.use(K.tube).rbox(.022, -.020, 0, .008, .060, .034, .002); g.use(M.zinc).tube([[.014, .018, -.018], [.026, -.014, -.018], [.026, -.014, .018], [.014, .018, .018]], .0032, { seg: 6, f: .008 }); });
    O.at([.44, .601, -.664], [.02, 0, 0], g => { g.use(K.tube).rbox(0, .002, -.035, .05, .008, .055, .002); g.cyl(.007, .052, 8, { axis: 'x' }); g.bolt([-.012, .006, -.045], [0, 1, 0], .005); g.bolt([.012, .006, -.045], [0, 1, 0], .005); });
    // inner fender skirts: open in the middle so the coilover and headers show
    O.use(M.liner); for (const [z0, z1] of [[-1.64, -1.36], [-1.05, -.675]]) O.hexa([[.390, .06, z0], [.398, .06, z0], [hoodW(z0) - .02, .340, z0], [hoodW(z0) - .012, .340, z0], [.390, .06, z1], [.398, .06, z1], [hoodW(z1) - .02, .340, z1], [hoodW(z1) - .012, .340, z1]], 0);
  });
  // cyclone pre-cleaner on the right cowl corner: the air intake
  O.at([.600, .60, -.638], null, g => { g.use(M.blackPoly).lathe([[.040, -.01], [.038, .004], [.028, .010], [.028, .095], [.034, .102], [.052, .118], [.052, .132]], 18, { crease: 30 }); g.use(K.screen).lathe([[.049, .132], [.050, .172]], 18); g.use(M.voidBlack).lathe([[.030, .13], [.030, .172]], 12); g.use(M.blackPoly).lathe([[.053, .172], [.056, .180], [.050, .192], [.012, .199], [0, .200]], 18, { crease: 40 }); g.use(M.zinc).lathe([[.0285, .058], [.030, .060], [.030, .070], [.0285, .072]], 14); });
}

// ---- stroke lettering: bars along a skeleton, reads left to right along local +X --------------------------------------------------
const S_ = { '0': [[0, 0, 2, 0, 2, 4, 0, 4, 0, 0]], '1': [[.6, 3.2, 1.3, 4, 1.3, 0]], '2': [[0, 4, 2, 4, 2, 2, 0, 2, 0, 0, 2, 0]], '3': [[0, 4, 2, 4, 2, 0, 0, 0], [.4, 2, 2, 2]], '4': [[0, 4, 0, 1.7, 2, 1.7], [2, 4, 2, 0]], '5': [[2, 4, 0, 4, 0, 2.1, 2, 2.1, 2, 0, 0, 0]], '6': [[2, 4, 0, 4, 0, 0, 2, 0, 2, 2.1, 0, 2.1]], '7': [[0, 4, 2, 4, .9, 0]], '8': [[0, 0, 2, 0, 2, 4, 0, 4, 0, 0], [0, 2, 2, 2]], '9': [[0, 0, 2, 0, 2, 4, 0, 4, 0, 1.9, 2, 1.9]],
  K: [[0, 0, 0, 4], [2, 4, .1, 1.8], [.8, 2.4, 2.1, 0]], E: [[2, 4, 0, 4, 0, 0, 2, 0], [0, 2.05, 1.7, 2.05]], S: [[2, 4, 0, 4, 0, 2.1, 2, 2.1, 2, 0, 0, 0]], T: [[-.1, 4, 2.1, 4], [1, 4, 1, 0]], R: [[0, 0, 0, 4, 2, 4, 2, 1.9, 0, 1.9], [1, 1.9, 2.1, 0]], L: [[0, 4, 0, 0, 1.9, 0]] };
export const strokes = (str, h, gap = 1.35) => { const o = [], u = h / 4, w = str.length * 2 + (str.length - 1) * gap; let x = -w / 2; for (const c of str) { for (const p of S_[c] || []) for (let i = 0; i < p.length - 2; i += 2) o.push([(x + p[i]) * u, (p[i + 1] - 2) * u, (x + p[i + 2]) * u, (p[i + 3] - 2) * u]); x += 2 + gap; } return o; };
export function letters(g, str, h, w, d, m) { g.use(m); if (g.detail < .7) d *= .8; for (const [x0, y0, x1, y1] of strokes(str, h, 1.8)) { const l = Math.hypot(x1 - x0, y1 - y0), ex = (x1 - x0) / l * w * .5, ey = (y1 - y0) / l * w * .5; g.hexa([[x0 - ex + ey, y0 - ey - ex, 0], [x1 + ex + ey, y1 + ey - ex, 0], [x0 - ex - ey, y0 - ey + ex, 0], [x1 + ex - ey, y1 + ey + ex, 0], [x0 - ex + ey, y0 - ey - ex, d], [x1 + ex + ey, y1 + ey - ex, d], [x0 - ex - ey, y0 - ey + ex, d], [x1 + ex - ey, y1 + ey + ex, d]], 0, { skip: '-z' }); } }

// ---- high-clearance fenders: folded alloy plate edged with tube -------------------------------------------------------------------
function fenders(O, sym, lo) {
  const plate = (pts, xi, xo, holes) => { // pts (z,y); the plate is folded along x-parallel lines
    const C = O.fillet(pts.map(p => v3(0, p[1], p[0])), .07, lo ? 2 : 5, false), A = [0]; for (let i = 1; i < C.length; i++) A.push(A[i - 1] + C[i].distanceTo(C[i - 1])); const LL = A[A.length - 1];
    const at = (u, o) => { let i = 1; while (i < A.length - 1 && A[i] < u) i++; return o.lerpVectors(C[i - 1], C[i], (u - A[i - 1]) / (A[i] - A[i - 1])); }, q = v3(0, 0, 0), S = (u, x, o) => { at(u, q); return o.set(x, q.y, q.z); };
    const inner = [], outer = [], nn = lo ? 6 : 9; for (let i = 0; i <= nn; i++) { const u = LL * i / nn; at(u, q); inner.push([u, xi(q.z), { c: 0 }]); outer.push([LL - u, xo, { c: 0 }]); }
    O.use(K.plate).panel([...inner, ...outer], S, { hint: [0, 1, .0], r: .001, d: .004, wear: .6, tol: .002, back: true, step: 9, holes: lo ? [] : holes.map(([a, b]) => [[a - .045, b - .016], [a + .045, b - .016], [a + .045, b + .016], [a - .045, b + .016]].map(p => [...p, { r: .004, d: .010, c: .0155 }])) }); return { S, LL };
  };
  sym(() => {
    // front
    const xi = z => hoodW(Math.max(z, -1.66)) - .004 + .045 * .175 + .002, f = plate([[-1.625, .346], [-.835, .350], [-.690, .155]], xi, .918, [[.20, .885], [.33, .885], [.46, .885], [.59, .885]].map(p => [p[0], p[1] - .018]));
    O.use(K.tube).tube([[.780, .352, -1.560], [.860, .344, -1.625], [.925, .342, -1.560], [.926, .346, -.835], [.905, .150, -.690], [.735, .120, -.655]], .0155, { seg: 10, f: .055 });
    for (const z of [-1.42, -1.02]) O.tube([[hoodW(z) - .01, .300, z], [.800, .318, z], [.915, .338, z]], .0105, { seg: 7, f: .05 }); if (!lo) for (let i = 0; i < 6; i++) O.use(M.zinc).bolt([xi(-1.5 + i * .13) + .018, .3495, -1.5 + i * .13], [0, 1, 0], .0052);
    // rear
    const xr = z => sideX(z, .345) - .004; plate([[.655, .130], [.790, .350], [1.560, .352], [1.690, .215]], xr, .918, [[.42, .862], [.56, .862], [.70, .862], [.84, .862]]);
    O.use(K.tube).tube([[.735, .115, .640], [.905, .128, .655], [.926, .346, .790], [.926, .348, 1.560], [.905, .212, 1.692], [.735, .200, 1.672]], .0155, { seg: 10, f: .055 });
    if (!lo) for (let i = 0; i < 6; i++) O.use(M.zinc).bolt([sideX(.86 + i * .13, .35) + .018, .3555, .86 + i * .13], [0, 1, 0], .0052);
    // side repeaters set into the front fender edge
    O.use(M.blackPoly).rbox(.800, .364, -1.50, .055, .022, .10, .006);
  });
  // stub flaps hung from the plate ends
  let k = 0; for (const p of FLAPS.slice(0, 1).concat(FLAPS.slice(2, 3))) for (const s of [-1, 1]) O.rigid(BONE.FLAP0 + k++, () => { const [y, z] = p, h = z < 0 ? .20 : .19; O.use(M.rubber).panel([[s * .83 - .080, y], [s * .83 + .080, y], [s * .83 + .072, y - h], [s * .83 - .072, y - h]], (x, yy, o) => o.set(x, yy, z + .12 * (y - yy) ** 2), { hint: [0, 0, 1], r: .003, d: .008, c: .022, back: true, maxLen: .12 }); O.use(M.zinc).rbox(s * .83, y - .010, z + .006, .15, .018, .004, .001); });
}
export const FLAPS = [[.160, -.682], [.160, -.682], [.215, 1.694], [.215, 1.694]];

// ---- raked one-piece windscreen on fold hinges, wipers, header light bar ------------------------------------------------------------
export const WIPE = { axis: [0, -.4386, .8987], L: [-.40, .622, screenZ(-.40, .622) - .012], R: [.06, .622, screenZ(.06, .622) - .012], sweep: 1.85, radius: .40 };
function screen(P, O, L, W, sym, lo) {
  const SCR = d => (x, y, o) => o.set(x, y, screenZ(x, y) + d), ws = [[-.646, .642], [.646, .642], [.592, 1.190], [-.592, 1.190]];
  P.use(M.paint).panel([[-.690, .590], [.690, .590], [.628, 1.216], [-.628, 1.216]], SCR(0), { hint: [0, .4, -1], r: .009, d: .030, c: .035, maxLen: .3, holes: [ws.map(p => [...p, { r: .006, d: .024, c: .045 }])] });
  O.use(M.blackPoly).panel([[-.688, .592], [.688, .592], [.626, 1.214], [-.626, 1.214]], SCR(.030), { hint: [0, -.4, 1], r: .004, d: .008, c: .035, wear: 0, maxLen: .5, tol: .004, holes: [ws.map(p => [...p, { r: .003, d: .006, c: .045 }])] });
  W.use(M.windscreen).panel(ws.map(p => [...p, { c: .042 }]), SCR(.010), { hint: [0, 0, -1], r: .001, d: .002, maxLen: .3 }); O.use(M.rubber).rim(ws.map(p => [...p, { c: .042 }]), SCR(0), .008, { hint: [0, .4, -1], inset: .005, depth: .002, hole: true }); O.rim(ws.map(p => [...p, { c: .042 }]), SCR(.030), .007, { hint: [0, -.4, 1], inset: .004, depth: 0, hole: true, seg: 5 });
  sym(() => { // fold hinge at the foot, thumb clamp at the head
    O.at([.672, .598, screenZ(.67, .598) - .004], [-.45, 0, -.06], g => { g.use(K.tube).rbox(0, .035, -.004, .042, .085, .010, .003); g.cyl(.011, .060, 10, { axis: 'x', wear: 1 }); g.rbox(0, -.016, .012, .042, .012, .05, .003); g.bolt([0, .05, -.009], [0, 0, -1], .006); g.bolt([0, .025, -.009], [0, 0, -1], .006); });
    O.at([.40, 1.216, screenZ(.4, 1.216) + .012], [-.45, 0, 0], g => { g.use(K.tube).rbox(0, .010, .02, .032, .012, .06, .003); g.use(M.blackPoly).at([0, .026, .02], null, q => q.lathe([[.006, -.012], [.016, -.010], [.017, .004], [.010, .010], [0, .011]], 10)); });
    // mirrors on a bent stalk from the hinge
    O.use(K.tube).tube([[.690, .640, -.565], [.800, .690, -.560], [.865, .765, -.555]], .0085, { seg: 7, f: .05 }); O.at([.870, .835, -.560], [0, -.10, 0], g => { g.use(M.blackPoly).panel([[-.060, -.082], [.060, -.082], [.060, .082], [-.060, .082]], (x, y, o) => o.set(x, y, -.030 + 2.0 * x * x + 1.6 * y * y), { hint: [0, 0, -1], r: .014, d: .044, c: .034 }); g.prism([[-.059, -.081], [.059, -.081], [.059, .081], [-.059, .081]], .004, { r: .002, c: .033 }); g.at([0, 0, .005], null, q => q.use(M.mirror).prism([[-.050, -.072], [.050, -.072], [.050, .072], [-.050, .072]], .005, { r: .001, c: .028 })); });
  });
  for (const [b, p0] of [[BONE.WIPL, WIPE.L], [BONE.WIPR, WIPE.R]]) O.rigid(b, () => { const p = (x, y, k) => [p0[0] + x, p0[1] + y, screenZ(p0[0] + x, p0[1] + y) - k]; O.use(K.tube).at(p0, [-Math.PI / 2 + .454, 0, 0], g => g.cyl(.011, .022, 12)); O.tube([p(0, 0, .016), p(.08, .018, .020), p(.20, .042, .014)], .0045, { seg: 6, f: .03 }); O.bar(p(.01, .036, .010), p(.38, .050, .010), .006, .010, .0015); O.use(M.rubber).bar(p(0, .034, .002), p(.39, .048, .002), .010, .003, 0); });
  // slim light bar clamped to the cage header
  const by = 1.262, bz = -.330; O.use(M.blackPoly).rbox(0, by, bz + .012, .92, .050, .044, .008); if (!lo) for (let i = 0; i < 30; i++) O.rbox(-.435 + i * .03, by, bz + .040, .004, .042, .018, .001); O.use(K.tube); for (const s of [-1, 1]) { O.rbox(s * .466, by, bz + .012, .012, .056, .050, .003); O.tube([[s * .43, by - .02, bz + .03], [s * .43, 1.238, -.215]], .009, { seg: 7 }); }
  O.use(K.bowl).rbox(0, by, bz - .0105, .90, .036, .002, 0); O.use(M.blackPoly); for (const x of [-.30, -.15, 0, .15, .30]) O.rbox(x, by, bz - .014, .010, .038, .010, .001); L.use(K.roofOptic); for (let i = 0; i < 6; i++) for (const k of lo ? [0] : [-1, 1]) L.grid(lo ? 2 : 5, lo ? 1 : 3, (u, v, o) => { const a = u * 2 - 1, b = v * 2 - 1, w = lo ? .062 : .030; o.set(-.375 + i * .15 + k * .033 + a * w, by + b * .016, bz - .013 - .008 * Math.sqrt((1 - a * a) * (1 - b * b))); }, [0, 0, -1]);
}

// ---- tube half doors ------------------------------------------------------------------------------------------------------------------
function doors(P, O, sym, lo) {
  sym(() => {
    const p = (z, y, d = .006) => [sideX(z, y) + d, y, z], r = .0145; O.use(K.tube);
    O.tube([p(-.425, .184), p(.303, .154), p(.448, .478, 0), p(.400, .512, 0), p(-.425, .535, 0)], r, { seg: 10, f: .05, closed: true }); O.tube([p(-.425, .345), p(.378, .320)], .011, { seg: 8 }); O.tube([p(-.405, .362), p(-.11, .518)], .010, { seg: 7 }); O.tube([p(.395, .345), p(.16, .512)], .010, { seg: 7 });
    P.use(M.paint).panel([[-.412, .197], [.296, .168], [.360, .311], [-.412, .336]], SIDEc(.004), { r: .004, d: .006, c: .035, back: true, maxLen: .4 });
    if (!lo) for (const [z, y] of [[-.385, .215], [-.02, .200], [.28, .188], [-.385, .318], [-.02, .306], [.325, .295]]) O.use(M.zinc).bolt(p(z, y, .006), [1, 0, 0], .0045);
    O.use(K.clothDk).panel([[-.095, .352], [.120, .344], [.120, .508], [-.095, .514]], SIDEc(.001), { r: .001, d: .003, c: .012, back: true, wear: 0 }); // map pocket
    for (const y of [.235, .490]) O.at([sideX(-.455, y) + .010, y, -.452], null, g => { g.use(K.tube).cyl(.0105, .062, 10, { wear: 1 }); g.rbox(-.004, 0, -.034, .008, .045, .052, .002); g.bolt([.002, 0, -.042], [1, 0, 0], .0055); });
    O.at([sideX(.42, .43) + .010, .430, .425], null, g => { g.use(K.tube).rbox(0, 0, .004, .016, .060, .050, .004); g.use(M.zinc).tube([[.006, .012, -.01], [.026, .006, -.045], [.026, -.010, -.060]], .005, { seg: 6, f: .02 }); });
  });
}

// ---- full cage: the outline of the car ---------------------------------------------------------------------------------------------------
function cage(O, sym, lo) {
  const R = .0205;
  sym(() => {
    O.use(K.tube).tube(cagePath(1), R, { seg: 10, f: .10, bend: 6 });
    O.tube([[.572, 1.215, .505], [.640, .80, 1.06], [.688, .515, 1.480]], R * .92, { seg: 12, f: .5, bend: 5 });      // fast-back stay to the tub corner
    O.tube([[.578, 1.235, .485], [.300, .765, .515]], .016, { seg: 8 });                                             // hoop braces: two open wings
    O.tube([[.655, .665, -.480], [.672, .600, -.30], [.690, .548, -.05]], .014, { seg: 8, f: .1 });                      // dash-to-sill kick
    O.rbox(.688, .510, 1.482, .080, .010, .085, .003); for (const [x, z] of [[.662, 1.455], [.714, 1.455], [.662, 1.510], [.714, 1.510]]) O.use(M.zinc).bolt([x, .514, z], [0, 1, 0], .006); O.use(K.tube);
    for (const [y0, z0, y1, z1] of [[1.235, .40, 1.185, .497]]) O.hexa([[.555, 1.240, .36], [.561, 1.240, .36], [.560, 1.150, .497], [.566, 1.150, .497], [.555, 1.250, .36], [.561, 1.250, .36], [.560, 1.250, .505], [.566, 1.250, .505]], .001); // gusset
    O.at([.700, .040, .515], null, g => { g.rbox(0, -.012, 0, .10, .008, .10, .002); for (const a of [-.035, .035]) for (const b of [-.035, .035]) g.bolt([a, -.008, b], [0, 1, 0], .006); });
    // wrapped grab handle on the A tube
    O.use(M.strap).tube([[.640, .790, -.440], [.600, .815, -.395], [.575, .965, -.325], [.612, 1.035, -.310]], .0125, { seg: 8, f: .04 });
  });
  O.use(K.tube).tube([[-.596, 1.232, -.205], [.596, 1.232, -.205]], R * .92, { seg: 12 }); O.tube([[-.566, 1.250, .478], [.566, 1.250, .478]], R, { seg: 12 }); O.tube([[-.664, .765, .516], [.664, .765, .516]], .0185, { seg: 10 }); // header, hoop top, harness bar
  O.tube([[-.600, .960, .830], [.600, .960, .830]], .016, { seg: 8 });
  // extinguisher on the hoop (right), folded flag aerial base handled in kit()
  O.at([.600, .56, .600], [.10, 0, 0], g => { g.use(M.jackRed).lathe([[0, -.150], [.030, -.150], [.042, -.142], [.044, -.13], [.044, .085], [.036, .112], [.018, .124], [.016, .135]], 18, { crease: 40 }); g.use(M.blackPoly).rbox(0, .148, 0, .022, .030, .05, .004); g.use(M.zinc).lathe([[.045, -.05], [.0465, -.048], [.0465, -.032], [.045, -.03]], 16); g.lathe([[.045, .03], [.0465, .032], [.0465, .048], [.045, .05]], 16); g.use(M.hose).tube([[0, .14, .02], [.02, .11, .045], [.015, .0, .050]], .006, { seg: 6, f: .03 }); });
}

// ---- bikini top: stretched canvas from the header to the hoop ------------------------------------------------------------------------------
function top(O, sym, lo) {
  const z0 = -.232, z1 = .520, Yt = (x, z) => { const u = (z - z0) / (z1 - z0), a = Math.abs(x) / .60; return 1.297 - .010 * Math.abs(u - .5) ** 2 * 4 - .016 * Math.sin(Math.PI * u) * (1 - a ** 2.2) - .012 * a ** 6 + .0035 * Math.sin(z * 17 + x * 3) * smooth(1, .4, a) * Math.sin(Math.PI * u); }, half = z => .592 - .018 * smooth(z0, z1, z);
  O.use(K.cloth).grid(lo ? 10 : 26, lo ? 8 : 20, (u, v, o) => { const z = z0 + (z1 - z0) * v, x = (u * 2 - 1) * half(z); o.set(x, Yt(x, z), z); }, [0, 1, 0], { two: true });
  // rolled hems: skirts down over the side rails, front pocket over the header, rear skirt
  sym(() => O.grid(lo ? 8 : 20, lo ? 2 : 5, (u, v, o) => { const z = z0 + (z1 - z0) * u, w = half(z), a = v * 1.45; o.set(w + .024 * Math.sin(a), Yt(w, z) - .024 * (1 - Math.cos(a)) - .055 * smooth(.35, 1, v) * (1 + .10 * Math.sin(z * 23)), z); }, [1, .3, 0], { two: true }));
  for (const [z, d] of [[z0, -1], [z1, 1]]) O.grid(lo ? 10 : 26, lo ? 2 : 5, (u, v, o) => { const x = (u * 2 - 1) * half(z), a = v * 1.5; o.set(x, Yt(x, z) - .022 * (1 - Math.cos(a)) - .045 * smooth(.35, 1, v), z + d * .022 * Math.sin(a)); }, [0, .3, d], { two: true });
  // stitched binding and tie straps
  O.use(K.clothDk); sym(() => { const e = []; for (let i = 0; i <= (lo ? 6 : 16); i++) { const z = z0 + .02 + (z1 - z0 - .04) * i / (lo ? 6 : 16); e.push([half(z) - .035, Yt(half(z) - .035, z) + .0015, z]); } O.tube(e, .0035, { seg: 4, f: 0 });
    for (const z of [-.02, .26]) { O.use(M.strap).tube([[half(z) + .026, 1.225, z], [.606, 1.205, z], [.575, 1.232, z]], .0055, { seg: 5, f: .02 }); O.use(M.zinc).rbox(half(z) + .027, 1.226, z, .006, .024, .030, .002); O.use(K.clothDk); } });
}

// ---- stub winch bumper, sliders, tucked rear bumper -------------------------------------------------------------------------------------------
function bumpers(O, L, sym, lo) {
  O.use(K.tube);
  O.hexa([[-.40, -.045, -1.900], [.40, -.045, -1.900], [-.40, .085, -1.872], [.40, .085, -1.872], [-.40, -.045, -1.66], [.40, -.045, -1.66], [-.40, .085, -1.66], [.40, .085, -1.66]], .008); O.hexa([[-.33, -.130, -1.760], [.33, -.130, -1.760], [-.40, -.047, -1.900], [.40, -.047, -1.900], [-.33, -.130, -1.64], [.33, -.130, -1.64], [-.40, -.047, -1.64], [.40, -.047, -1.64]], .007);
  sym(() => {
    O.use(K.tube).hexa([[.402, -.035, -1.898], [.555, .000, -1.790], [.402, .085, -1.870], [.560, .085, -1.775], [.402, -.035, -1.66], [.555, .000, -1.66], [.402, .085, -1.66], [.560, .085, -1.66]], .007);
    O.tube([[.50, .080, -1.735], [.500, .150, -1.745], [.42, .262, -1.795], [.0, .262, -1.815]], .0175, { seg: 10, f: .06 });                  // low hoop over the winch (half, mirrored)
    O.hexa([[.268, -.050, -1.965], [.292, -.050, -1.965], [.268, .030, -1.955], [.292, .030, -1.955], [.268, -.075, -1.85], [.292, -.075, -1.85], [.268, .060, -1.85], [.292, .060, -1.85]], .005);
    O.use(M.shackle).at([.280, -.010, -1.945], [.30, 0, 0], g => { g.tube([[-.024, 0, 0], [-.028, -.042, 0], [-.031, -.082, 0], [0, -.106, 0], [.031, -.082, 0], [.028, -.042, 0], [.024, 0, 0]], .0088, { seg: 9, f: .03 }); g.use(M.zinc).cyl(.009, .076, 10, { axis: 'x', wear: 1 }); g.at([.037, 0, 0], null, q => q.cyl(.015, .008, 12, { axis: 'x' })); });
    if (!lo) for (const [x, y] of [[.36, .06], [.36, -.02], [.18, .06]]) O.use(M.zinc).bolt([x, y, -1.872 - (.085 - y) * .215], [0, .2, -1], .008);
    // fog cube in the wing
    O.at([.480, .043, -1.846], [0, -.60, 0], g => { g.use(M.blackPoly).rbox(0, 0, .004, .072, .056, .022, .004); g.use(M.chrome).rbox(0, 0, -.0075, .060, .044, .002, 0); }); L.at([.480, .043, -1.846], [0, -.60, 0], g => g.use(M.lampFog).rbox(0, 0, -.010, .056, .040, .006, .003));
    // rock sliders: twin tube with a dimpled kick plate
    O.use(K.tube).tube([[.700, -.105, -.640], [.838, -.095, -.560], [.842, -.095, .500], [.700, -.105, .580]], .024, { seg: 12, f: .07 }); O.tube([[.735, -.110, -.560], [.735, -.110, .500]], .020, { seg: 8 }); for (const z of [-.42, -.03, .36]) O.bar([.36, -.075, z], [.84, -.098, z], .045, .035, .004); O.use(K.plate).rbox(.789, -.084, -.03, .080, .005, .98, .001); if (!lo) for (let i = 0; i < 8; i++) O.use(M.voidBlack).at([.789, -.0812, -.44 + i * .117], null, g => g.lathe([[.016, 0], [0, .0003]], 12)); 
    // rear bumper ends + shackles
    O.use(K.tube).hexa([[.362, -.045, 1.690], [.500, -.010, 1.690], [.362, .070, 1.690], [.508, .070, 1.690], [.362, -.040, 1.768], [.500, -.005, 1.735], [.362, .070, 1.775], [.508, .070, 1.742]], .006); O.hexa([[.330, -.030, 1.76], [.352, -.030, 1.76], [.330, .045, 1.76], [.352, .045, 1.76], [.330, -.015, 1.835], [.352, -.015, 1.835], [.330, .035, 1.835], [.352, .035, 1.835]], .004); O.use(M.shackle).at([.341, .008, 1.815], [-.3, 0, 0], g => { g.tube([[-.024, 0, 0], [-.030, -.055, 0], [0, -.098, 0], [.030, -.055, 0], [.024, 0, 0]], .0088, { seg: 9, f: .03 }); g.use(M.zinc).cyl(.009, .070, 8, { axis: 'x' }); });
  });
  O.use(K.tube).hexa([[-.36, -.060, 1.690], [.36, -.060, 1.690], [-.36, .070, 1.690], [.36, .070, 1.690], [-.36, -.050, 1.768], [.36, -.050, 1.768], [-.36, .070, 1.775], [.36, .070, 1.775]], .007); O.use(M.frame).rbox(0, -.030, 1.76, .070, .068, .05, .004); O.use(M.voidBlack).rbox(0, -.030, 1.7855, .050, .050, .002, 0);
  // winch: low-profile drum with synthetic rope, motor one side, gearbox the other
  O.at([0, .152, -1.765], null, g => {
    for (const s of [-1, 1]) { g.use(M.blackPoly).lathe((q => s > 0 ? q : q.reverse())([[0, s * .105], [.058, s * .105], [.062, s * .109], [.062, s * .134], [.054, s * .140], [.054, s * .238], [.048, s * .246], [0, s * .246]]), 20, { axis: 'x', wear: .5 }); g.rbox(s * .122, -.032, 0, .030, .068, .115, .004); g.use(M.zinc); for (let i = 0; i < 5; i++) g.bolt([s * .239, .038 * Math.cos(i * 1.2566), .038 * Math.sin(i * 1.2566)], [s, 0, 0], .0045); }
    g.use(M.rope); if (lo) g.lathe([[.044, -.102], [.044, .102]], 14, { axis: 'x' }); else { const pr = []; for (let i = 0; i <= 48; i++) pr.push([.042 + .0045 * Math.abs(Math.sin(i / 48 * Math.PI * 16)), -.102 + .204 * i / 48]); g.lathe(pr, 18, { axis: 'x', crease: 60 }); } g.use(M.zinc); for (const z of [-.050, .050]) g.at([0, -.050, z], null, q => q.cyl(.008, .22, 8, { axis: 'x' }));
  });
  O.at([0, .025, -1.892], [-.215, Math.PI, 0], g => { g.use(K.alloy).prism([[-.132, -.032], [.132, -.032], [.132, .032], [-.132, .032]], .018, { r: .004, c: .012, holes: [[[-.084, -.014], [.084, -.014], [.084, .014], [-.084, .014]].map(p => [...p, { r: .009, d: .018, c: .0135 }])] }); g.at([0, 0, -.017], null, q => q.use(M.voidBlack).prism([[-.088, -.016], [.088, -.016], [.088, .016], [-.088, .016]], .001, { r: 0, c: .001 })); for (const x of [-.110, .110]) g.use(M.zinc).bolt([x, 0, 0], [0, 0, 1], .008); });
  O.rigid(BONE.HOOK, () => { hook(O, [.022, .010, -1.928], [0, 0, .25], .9); O.use(M.strap).tube([[.022, .034, -1.914], [.022, .020, -1.924]], .011, { seg: 6 }); });
}

// ---- swing arm with the offset spare and a slim water can ------------------------------------------------------------------------------------------
export const SPARE = [.17, .425, 1.945];
function carrier(O, lo) {
  const z = 1.735, x = SPARE[0], y = SPARE[1]; O.use(K.tube); O.at([-.455, .110, z], null, g => g.cyl(.026, .085, 14, { wear: 1 }));
  O.tube([[-.455, .112, z], [.300, .112, z], [.430, .150, z]], .0205, { seg: 10, f: .06 }); O.tube([[-.440, .125, z], [-.10, .400, z + .010], [x, y + .070, z + .015]], .0175, { seg: 10, f: .12 }); O.tube([[.330, .118, z], [x + .02, y, z + .015]], .0175, { seg: 8 });
  O.at([x, y, z + .022], [Math.PI / 2, 0, 0], g => { g.cyl(.092, .012, 20, { wear: 1 }); g.at([0, .040, 0], null, q => q.cyl(.048, .075, 14)); if (!lo) for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.use(M.zinc).at([.060 * Math.cos(a), .03, .060 * Math.sin(a)], null, q => q.cyl(.007, .06, 8)); } });
  O.use(M.zinc).tube([[.425, .155, z + .010], [.440, .190, z + .018], [.440, .280, z + .014]], .0065, { seg: 6, f: .02 });
  // flat can strapped inboard of the wheel
  O.at([-.415, .150, z + .070], null, g => { g.use(K.tube).rbox(0, -.012, 0, .175, .008, .10, .002); g.use(M.jerry); for (const s of [-1, 1]) g.panel([[-.080, 0], [.080, 0], [.080, .250], [.045, .285], [-.080, .285]], (a, b, o) => { const e = Math.max(Math.abs(a) / .080, Math.abs(b - .14) / .14); o.set(a, b, s * (.040 - .005 * smooth(.62, .55, e))); }, { hint: [0, 0, s], r: .014, d: .038, c: .022, tol: .0016, maxLen: lo ? .3 : .08, step: .2 }); g.at([.054, .272, 0], [0, 0, -.75], q => { q.lathe([[.020, 0], [.020, .016], [.024, .018], [.024, .032], [0, .034]], 12, { wear: 1 }); }); g.tube([[-.060, .278, 0], [-.060, .305, 0], [.010, .305, 0], [.010, .278, 0]], .007, { seg: 6, f: .014 }); g.use(M.strap); for (const b of [.075, .205]) { for (const s of [-1, 1]) g.rbox(0, b, s * .0415, .170, .022, .003, .0005); for (const s of [-1, 1]) g.rbox(s * .083, b, 0, .003, .022, .085, .0005); } });
}

// ---- roll-top bag and strap in the tub, whip aerial ----------------------------------------------------------------------------------------------------------
function kit(O, lo) {
  O.rigid(BONE.TOOLBOX, () => {
    O.at([-.02, .080, 1.18], [0, .10, 0], g => { // roll-top dry bag lying across the tub
      const nu = lo ? 12 : 30, nv = lo ? 8 : 18; g.use(K.bag).grid(nu, nv, (u, v, o) => { const x = (u - .5) * .66, a = v * Math.PI * 2, e = Math.min(1, Math.min(u, 1 - u) * 9), k = .45 + .55 * Math.sqrt(1 - (1 - e) ** 2), w = .012 * Math.sin(u * 22 + v * 9) + .008 * Math.sin(v * 25 + u * 14); o.set(x, .150 + (.140 * k + w) * Math.sin(a) * (Math.sin(a) < 0 ? .98 : 1), (.165 * k + w) * Math.cos(a)); }, (p, h) => h.set(p.x * .4, p.y - .150, p.z));
      g.use(K.bagDk).at([.345, .165, 0], null, q => { q.tube([[.012, 0, -.13], [.012, 0, .13]], .026, { seg: 9 }); q.tube([[-.01, .012, -.12], [.026, .010, .12]], .020, { seg: 8 }); }); g.use(M.strap); for (const x of [-.20, .02, .22]) g.at([x, .150, 0], null, q => q.lathe([[.146, -.013], [.152, -.012], [.152, .012], [.146, .013]], lo ? 12 : 22, { axis: 'x' }), [1, 1.0, 1.17]); g.use(M.blackPoly).rbox(.02, .304, 0, .034, .010, .040, .003); g.use(M.zinc).tube([[-.10, .295, 0], [-.10, .325, 0], [-.02, .325, 0], [-.02, .295, 0]], .006, { seg: 6, f: .012 });
    });
    O.use(M.strap).tube([[-.30, .092, .74], [-.05, .100, .70], [.20, .092, .80], [.28, .098, .72], [.05, .106, .82], [-.22, .100, .80]], .013, { seg: 7, f: .07, closed: true });
    O.at([.29, .080, 1.50], null, g => { g.use(M.caseGrey).rbox(0, .085, 0, .22, .17, .16, .014); g.rbox(0, .178, 0, .226, .024, .166, .008); g.use(M.blackPoly); for (const x of [-.06, .06]) g.rbox(x, .150, -.084, .034, .044, .010, .003); });
  });
  const A = [-.700, .505, 1.555], H = 1.32, n = lo ? 7 : 14; O.use(K.tube).at(A, null, g => g.lathe([[.022, -.004], [.022, .006], [.013, .012], [.011, .030], [0, .032]], 12)); O.use(M.zinc).at([A[0], A[1] + .03, A[2]], null, g => { const p = [], m = lo ? 20 : 48; for (let i = 0; i <= m; i++) { const t = i / m; p.push([.008 * Math.cos(t * 40), t * .06, .008 * Math.sin(t * 40)]); } g.tube(p, .0022, { seg: 4, f: 0 }); });
  O.blend(0, BONE.ANT, (x, y) => Math.max(0, Math.min(1, (y - A[1] - .09) / H)) ** 1.8, 0, () => O.use(M.blackPoly).tube(Array.from({ length: n }, (_, i) => [A[0], A[1] + .09 + H * i / (n - 1), A[2] + .05 * (i / (n - 1)) ** 2]), .0032, { seg: 5, f: 0, rad: t => 1.2 - .6 * t }));
}
