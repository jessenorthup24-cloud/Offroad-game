// Drover bodywork: flat alloy panels, horizontal swages, exposed rivets, tapering glasshouse with a stepped rear roof cap.
// One shape rules the whole car: the rounded trapezoid (wheel arches, every window, the intake, the locker openings).
import * as THREE from 'three';
import { smooth } from '../noise.js';
import { v3, mat } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { SPEC } from './drover-spec.js';

const ZF = SPEC.frontZ, ZR = SPEC.rearZ, flat = { c: 0 };
export const X = { // materials that only this vehicle uses
  paint: mat('#ffffff', .50, 0, { wear: .45, clear: .7, k: 5 }), roof: mat('#b7b19d', .56, 0, { wear: .35, clear: .4 }),
  checker: mat('#85877f', .58, .55, { wear: .25 }), galv: mat('#8b8e8f', .52, .8, { wear: .3, k: 3 }), glass: mat('#1e241e', .05, 0, { mud: .8, k: 1 }),
  caseSand: mat('#8a7c5c', .72, 0, { k: 2, wear: .3 }), canGreen: mat('#454a33', .56, .1, { wear: 1 }), canWater: mat('#8f8a77', .62, 0, { k: 2, wear: .4 }), bagTan: mat('#7d6c4c', .95, 0, { k: 1 }), bagGrey: mat('#4b4d49', .95, 0, { k: 1 }), rope: mat('#a08c62', .92, 0, { k: 1 }), board: mat('#59605a', .78, 0, { k: 2, wear: .3 }),
};

// ---- master surfaces -------------------------------------------------------------------------------------------------------
export function sideX(z, y) { // slab lower body, 12 mm shoulder at the waist, glasshouse leaning in 8 degrees, sill turned under
  const t = smooth(.646, .664, y); return (.835 - .030 * smooth(-.006, -.15, y)) * (1 - t) + (.823 - .145 * (y - .66)) * t - .012 * smooth(-1.6, -2.05, z);
}
const SIDE = off => { const f = (z, y, o) => o.set(sideX(z, y) + off, y, z); f.cuts = [-.006, .640, .649, .657, .667]; return f; };
const SIDEc = off => (z, y, o) => o.set(sideX(z, y) + off, y, z);
export const screenZ = y => -.745 + (y - .62) * .235;
const wingY = z => .592 + .012 * (z + 2.02) / 1.26, hoodY = (x, z) => .600 + .020 * (z + 2.03) / 1.23 , noseZ = (x, y) => -2.038 + .025 * (y - .05);
const roofY = x => 1.232 + .052 * (1 - (x / .74) ** 2), REAR = 2.088;
// wheel-arch opening: rounded trapezoid. foot(y, side) = z of the slanted flank at height y
const AT = .25, foot = (zc, y, s) => zc + s * (.39 + .17 * (AT - y) / .39), ac = { c: .15, r: .006, d: .032 };
const archRear = (zc, y0, y1) => [[foot(zc, y1, 1), y1, { r: .006, d: .032 }], [zc + .39, AT, ac], [zc - .39, AT, ac], [foot(zc, y0, -1), y0, {}]]; // walked rear to front

export const WQ = [[1.020, .715], [1.405, .715], [1.355, 1.115], [1.070, 1.115]], W1 = [[-.605, .715], [.065, .715], [.015, 1.115], [-.500, 1.115]], W2 = [[.195, .715], [.900, .715], [.845, 1.115], [.250, 1.115]], WR = [[-.460, .735], [.460, .735], [.405, 1.105], [-.405, 1.105]], WS = [[-.735, .700], [.735, .700], [.690, 1.150], [-.690, 1.150]];
const LOCK = [[1.468, .698], [1.932, .698], [1.880, 1.125], [1.520, 1.125]], cw = (w, c, o = {}) => w.map(p => [p[0], p[1], { c, ...o }]);
const DOOR1 = [[-.750, -.062, { c: .03 }], [.115, -.062, { c: .03 }], [.115, 1.166, { c: .045 }], [-.562, 1.166, { c: .045 }], [-.690, .655, { c: .02 }], [-.750, .640, { c: .02 }]], DOOR2 = [[.150, -.062, { c: .03 }], [.797, -.062, { c: .07 }], [.945, .238, { c: .07 }], [.945, 1.166, { c: .045 }], [.150, 1.166, { c: .045 }]];

// ---- little helpers -----------------------------------------------------------------------------------------------------------
export function rivet(g, p, n, r = .0058) { if (g.detail < .7) return; const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(...n)); g.push(new THREE.Matrix4().compose(v3(...p), q, v3(1, 1, 1))); const a = [], c = g.vert(0, r * .58, 0, 0, 1, 0, 0, 0, 0); for (let i = 0; i < 6; i++) { const t = i * 1.0472, x = Math.cos(t), z = Math.sin(t); a.push(g.vert(x * r, 0, z * r, x, .55, z, x * r, z * r, 0)); } for (let i = 0; i < 6; i++) g.tri(c, a[i], a[(i + 1) % 6]); g.pop(); } // a six-triangle dome
const along = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
// pressed swage: a shallow stadium standing 8 mm proud of the panel it belongs to
const swage = (g, a0, a1, b, S, hint, h = .042, tol = .004) => g.panel([[a0, b - h / 2], [a1, b - h / 2], [a1, b + h / 2], [a0, b + h / 2]], S, { hint, r: .0078, d: .0095, c: h * .49, step: 9, maxLen: g.detail < .7 ? 3 : .5, tol: g.detail < .7 ? Math.min(.0016, tol * .3) : tol, wear: .55 });
// Vertices of the flat skin that happen to fall under a swage would bake pitch black and smear across the panel: slide them out from below it
const clear = (g, start, z0, z1, ys, h = .024) => { for (let i = start; i < g.count; i++) { const y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2]; if (z < z0 || z > z1 || Math.abs(g.nor[i * 3]) < .97) continue; for (const r of ys) if (Math.abs(y - r) < h) { g.pos[i * 3 + 1] = y < r ? r - h : r + h; break; } } };
export const RIBS = [.020, .110, .200, .290, .380, .470];

export function buildBody(G) {
  const { P, O, L, W } = G, lo = O.detail < .7, all = [P, O, L, W];
  const sym = fn => { fn(1); for (const g of all) g.push(new THREE.Matrix4().makeScale(-1, 1, 1)); fn(-1); for (const g of all) g.pop(); };
  sides(P, O, L, W, sym, lo); nose(P, O, L, W, sym, lo); screen(P, O, W, lo); roofs(P, O, sym, lo); rear(P, O, L, W, sym, lo); bumpers(P, O, L, sym, lo); trim(P, O, sym, lo);
}

function sides(P, O, L, W, sym, lo) {
  const S = SIDE(0), R8 = SIDEc(.0078), H = [1, 0, 0], riv = (z, y) => rivet(P, [sideX(z, y) - .0005, y, z], H);
  sym(side => {
    P.use(X.paint);
    // front wing
    let n0 = P.count;
    P.panel([[-2.022, .060, { r: .012, d: .05, c: .02 }], [-2.022, .592, { r: .020, l: [-.232, .002, 0], c: .03 }], [-.757, .604, { r: .004, d: .03, c: .008 }], [-.757, -.140, { r: .005, d: .03, c: .01 }], ...archRear(ZF, .060, -.140)], S, { hint: H, r: .006, d: .03, c: .01, step: .12, maxLen: 3 });
    clear(P, n0, -1.975, -.785, RIBS.slice(4)); swage(P, -1.955, -.800, .380, R8, H); swage(P, -1.955, -.800, .470, R8, H);
    for (const z of along(-1.985, -.79, .085)) riv(z, .555); for (const y of along(.12, .50, .075)) riv(-1.997, y); for (const y of along(-.09, .52, .075)) riv(-.777, y);
    // body frame: cant rail, A and B posts, D-post and rear quarter in one pressing, with quarter light and jerry-can locker
    n0 = P.count; P.panel([[2.067, .002, { r: .014, d: .05, c: .02 }], [2.067, 1.196, { r: .012, d: .035, c: .03 }], [-.606, 1.196, { r: .005, c: .01 }], [-.730, .662, { c: .006 }], [-.699, .662, { c: .006 }], [-.569, 1.173, { c: .045 }], [.122, 1.173, { c: .04 }], [.122, -.066, { c: .002 }], [.143, -.066, { c: .002 }], [.143, 1.173, { c: .04 }], [.952, 1.173, { c: .045 }], [.952, .237, { c: .07 }], [.803, -.066, { c: .01 }], [foot(ZR, -.066, -1), -.066, { r: .006, d: .032, c: .008 }], [ZR - .39, AT, ac], [ZR + .39, AT, ac], [foot(ZR, .002, 1), .002, { c: .01 }]], S, { hint: H, r: .005, d: .030, c: .012, step: .12, maxLen: 3, holes: [cw(WQ, .075, { r: .007, d: .026 }), cw(LOCK, .070, { r: .010, d: .175 })] });
    clear(P, n0, .985, 2.03, RIBS.slice(4)); clear(P, n0, .110, .150, [.565, .065], .045);
    P.panel([[-.757, -.140], [.829, -.140], [.859, -.074], [-.757, -.074]], SIDE(-.002), { hint: H, r: .005, d: .03, c: .008, step: .3 }); // sill
    swage(P, 1.000, 2.025, .380, R8, H); swage(P, 1.000, 2.025, .470, R8, H);
    for (const y of along(.05, 1.15, .075)) riv(2.044, y); for (const z of along(.985, 1.96, .085)) riv(z, .555); for (const z of along(-.54, 1.98, .085)) riv(z, 1.184);
    for (const y of along(.74, 1.09, .07)) { riv(1.435, y); } for (const z of along(1.52, 1.87, .07)) { riv(z, .676); riv(z, 1.146); }
    // doors
    n0 = P.count; P.panel(DOOR1, SIDE(.0008), { hint: H, r: .006, d: .032, step: .14, maxLen: 3, holes: [cw(W1, .075, { r: .008, d: .026 })] });
    clear(P, n0, -.715, .085, RIBS); clear(P, n0, -.735, .118, [.567], .048); n0 = P.count; P.panel(DOOR2, SIDE(.0008), { hint: H, r: .006, d: .032, step: .14, maxLen: 3, holes: [cw(W2, .075, { r: .008, d: .026 })] });
    clear(P, n0, .148, .950, [.567], .048); clear(P, n0, .180, .770, RIBS); clear(P, n0, .770, .905, RIBS.slice(3));
    for (const y of RIBS) { swage(P, -.700, .070, y, R8, H); const end = y < .238 ? .797 + .148 * (y + .062) / .30 : .945; swage(P, .195, end - .055, y, R8, H); }
    for (const y of along(-.03, .60, .09)) { riv(-.731, y); riv(.094, y); riv(.171, y); } for (const z of along(-.66, .05, .09)) riv(z, -.040); for (const z of along(.22, .76, .09)) riv(z, -.040);
    // dark structure behind the shut lines
    O.use(M.jamb).panel([[-.745, -.10, flat], [.80, -.10, flat], [.985, .24, flat], [.985, 1.18, flat], [-.60, 1.18, flat], [-.715, .66, flat], [-.745, .60, flat]], SIDEc(-.033), { hint: H, r: .001, d: .002, wear: 0, tol: .01, step: .5, holes: [cw(W1, .07), cw(W2, .07)] });
    // sliding glass: two overlapping panes in a felt channel with an alloy meeting rail
    W.use(X.glass); O.use(M.rubber);
    for (const w of [W1, W2, WQ]) {
      const mb = (w[0][0] + w[1][0]) / 2 + (w === W1 ? .05 : 0), mt = (w[3][0] + w[2][0]) / 2 + (w === W1 ? .05 : 0), two = w !== WQ;
      if (two) { W.panel([[...w[0], { c: .07 }], [mb + .018, .715, flat], [mt + .018, 1.115, flat], [...w[3], { c: .07 }]], SIDEc(-.013), { hint: H, r: .001, d: .002, wear: 0, maxLen: .6 }); W.panel([[mb - .018, .715, flat], [...w[1], { c: .07 }], [...w[2], { c: .07 }], [mt - .018, 1.115, flat]], SIDEc(-.021), { hint: H, r: .001, d: .002, wear: 0, maxLen: .6 }); O.use(M.alloyDark).bar([sideX(0, .72) - .012, .718, mb + .014], [sideX(0, 1.11) - .012, 1.112, mt + .014], .009, .016, .002, [0, 0, 1]); O.use(M.blackPoly).rbox(sideX(0, .86) - .008, .86, mb + .040, .010, .045, .018, .003); O.use(M.rubber); }
      else W.panel(cw(w, .07), SIDEc(-.014), { hint: H, r: .001, d: .002, wear: 0, maxLen: .6 });
      O.rim(cw(w, .075), S, .0085, { inset: .005, depth: .003, hole: true });
    }
    O.rim(DOOR1, S, .006, { inset: -.004, depth: .022, seg: 5 }); O.rim(DOOR2, S, .006, { inset: -.004, depth: .022, seg: 5 });
    // jerry-can locker back wall + can behind a webbing strap
    P.use(X.paint).panel(LOCK.map(p => [p[0], p[1], flat]), (z, y, o) => o.set(sideX(z, y) - .178, y, z), { hint: H, r: .001, d: .002, wear: 0, step: 1, maxLen: 1 });
    jerry(O, side > 0 ? X.canGreen : X.canWater, sideX(1.7, .9) - .084, .708, 1.695, lo); O.use(M.strap).tube([[.665, .925, 1.492], [sideX(1.7, .92) - .008, .925, 1.535], [sideX(1.7, .92) - .008, .925, 1.855], [.665, .925, 1.900]], .010, { seg: 4, f: .02 }); O.use(M.zinc).rbox(sideX(1.7, .92) - .002, .925, 1.62, .010, .034, .050, .003);
    // waist seal, gutter with drip edge down the A post
    O.use(M.blackPoly); for (const w of [W1, W2]) O.bar([sideX(0, .69) + .001, .692, w[0][0] - .02], [sideX(0, .69) + .001, .692, w[1][0] + .02], .009, .013, .003);
    { const pts = [[2.03, 1.207], [.9, 1.207], [-.585, 1.207], [-.618, 1.19], [-.700, .84]], fr = O.fillet(pts.map(p => v3(sideX(p[0], p[1]) - .003, p[1], p[0])), .04, lo ? 2 : 4, false).map(p => ({ p, x: v3(1, 0, 0), y: v3(0, 1, 0) })); fr.forEach((f, i) => { const t = fr[Math.min(fr.length - 1, i + 1)].p.clone().sub(fr[Math.max(0, i - 1)].p).normalize(); f.y.crossVectors(t, v3(1, 0, 0)).normalize(); if (f.y.y < 0) f.y.negate(); }); P.use(X.paint).sweep([[-.012, .004], [.012, .003], [.013, .012], [.017, .012], [.017, 0], [.012, -.005], [-.012, -.004]], fr, { crease: 60, caps: true, wear: .5 }); }
    // lift-paddle handles above the top swage, external hinges with their own forged tie shape
    for (const z of [.005, .835]) { O.use(M.blackPoly).panel([[z - .075, .535], [z + .075, .535], [z + .075, .598], [z - .075, .598]], SIDEc(.003), { hint: H, r: .004, d: .010, c: .012 }); O.use(M.voidBlack).panel([[z - .062, .545], [z + .062, .545], [z + .062, .575], [z - .062, .575]], SIDEc(.0042), { hint: H, r: .001, d: .002, c: .006, wear: 0 }); O.use(M.zinc).hexa([[.836, .570, z - .060], [.850, .566, z - .060], [.836, .592, z - .060], [.846, .592, z - .060], [.836, .570, z + .060], [.850, .566, z + .060], [.836, .592, z + .060], [.846, .592, z + .060]], .003); }
    for (const [z, ys] of [[-.753, [.022, .545]], [.133, [.065, .565]]]) for (const y of ys) { O.use(M.blackSteel).at([sideX(z, y) + .010, y, z], null, g => { g.cyl(.0105, .070, 10, { wear: 1 }); g.hexa([[-.009, -.026, .004], [.001, -.026, .004], [-.009, .026, .004], [.001, .026, .004], [-.009, -.012, .078], [-.001, -.012, .078], [-.009, .012, .078], [-.001, .012, .078]], .002); g.rbox(-.004, 0, -.018, .009, .050, .030, .002); g.bolt([.001, 0, .056], H, .006); g.bolt([.001, .012, .026], H, .006); g.bolt([.001, -.012, .026], H, .006); }); }
    // wheel arches: flat rubber-edged spats that cover the tyre, bolted on
    for (const [zc, y0, y1] of [[ZF, .060, -.135], [ZR, -.075, .010]]) {
      const pts = [[foot(zc, y0, -1), y0], [zc - .39, AT], [zc + .39, AT], [foot(zc, y1, 1), y1]], pa = O.fillet(pts.map(p => v3(0, p[1], p[0])), .15, lo ? 3 : 9, false), full = []; pa.forEach((p, i) => { if (i) { const a = pa[i - 1], n = lo ? 1 : Math.ceil(a.distanceTo(p) / .16); for (let k = 1; k < n; k++) full.push(a.clone().lerp(p, k / n)); } full.push(p); });
      const F = full.map((p, i) => { const t = full[Math.min(full.length - 1, i + 1)].clone().sub(full[Math.max(0, i - 1)]).normalize(); return { p: v3(sideX(p.z, p.y), p.y, p.z), x: v3(1, 0, 0), y: v3(0, t.z, -t.y) }; });
      O.use(M.flare).sweep([[-.010, -.008], [.052, -.020], [.060, -.014], [.062, .000], [.056, .012], [.016, .030], [.010, .036], [.009, .066], [-.004, .070]], F, { crease: 42, caps: true, wear: .5 });
      if (!lo) for (let i = 1; i < F.length - 1; i += 2) { const f = F[i], p = f.p.clone().addScaledVector(f.x, .009).addScaledVector(f.y, .053); rivet(O.use(M.zinc), p.toArray(), H, .0075); }
      // wheel house: splash liner following the arch, inner wall
      const xi = .400; O.use(M.liner).grid(lo ? 10 : 20, 2, (u, v, o) => { const q = u * (pa.length - 1), i = Math.min(pa.length - 2, Math.floor(q)), p = pa[i], b = pa[i + 1], f = q - i, y = p.y + (b.y - p.y) * f + .006, z = p.z + (b.z - p.z) * f, x = sideX(z, y) - .012; o.set(x + (xi - x) * v, y, z); }, (p, h) => h.set(0, -.36 - p.y, zc - p.z));
      O.panel([...pa.map(p => [p.z, Math.max(-.02, p.y) + .008, flat])], (z, y, o) => o.set(xi, y, z), { hint: H, r: .001, d: .002, wear: 0, maxLen: 2 });
    }
    // sun-bleached cast plate with the works number where the wing meets the door (no lettering)
    O.use(M.alu).panel([[-.905, .520], [-.815, .520], [-.815, .560], [-.905, .560]].map(p => [p[0], p[1] - 0]), SIDEc(.003), { hint: H, r: .002, d: .004, c: .006 });
  });
}

// ---- nose: flat body-colour face, stacked upright lamps at the outer edges, wide low intake ------------------------------------------
function nose(P, O, L, W, sym, lo) {
  const N = off => (x, y, o) => o.set(x, y, noseZ(x, y) - off), H = [0, 0, -1], lamp = [[.622, .222], [.772, .222], [.772, .532], [.622, .532]], inl = [[-.530, .085], [.530, .085], [.495, .258], [-.495, .258]], hatch = [[-.190, .318], [.190, .318], [.168, .536], [-.168, .536]];
  P.use(X.paint).panel([[-.806, .050], [.806, .050], [.800, .588], [-.800, .588]], N(0), { hint: H, r: .014, d: .045, c: .035, step: .15, maxLen: 3, holes: [cw(lamp, .025, { r: .007, d: .05 }), cw(lamp.map(p => [-p[0], p[1]]), .025, { r: .007, d: .05 }), cw(inl, .045, { r: .010, d: .05 }), cw(hatch, .035, { r: .005, d: .03 })] });
  for (const y of [.380, .470]) for (const q of [-1, 1]) swage(P, q < 0 ? -.575 : .222, q < 0 ? -.222 : .575, y, N(.0078), H, .042, .001);
  // service hatch: winch isolator, jump-start socket and coolant filler live behind it. Bottom-hinged, two butterfly quarter-turns, four pressed slots
  O.use(M.jamb).panel([[-.20, .31, flat], [.20, .31, flat], [.20, .545, flat], [-.20, .545, flat]], N(-.028), { hint: H, r: .001, d: .002, wear: 0 });
  P.panel([[-.184, .324], [.184, .324], [.1628, .530], [-.1628, .530]], N(.0010), { hint: H, r: .006, d: .026, c: .030, step: .2, maxLen: .4, tol: .001 }); P.panel([[-.150, .392], [.150, .392], [.143, .452], [-.143, .452]], N(.0060), { hint: H, r: .006, d: .008, c: .018, step: 9, tol: .001, wear: .5 });
  O.use(M.voidBlack); for (let i = 0; i < 4; i++) O.rbox(-.108 + i * .072, .352, noseZ(.06, .352) - .0014, .048, .008, .002, 0); P.use(X.paint); if (!lo) for (let i = 0; i < 4; i++) P.hexa([0, 1, 2, 3, 4, 5, 6, 7].map(k => { const x = -.108 + i * .072 + (k & 1 ? .026 : -.026), up = k & 2, z = noseZ(x, .356); return [x, up ? .367 : .3565, z - (k & 4 ? 0 : up ? .002 : .0105)]; }), .0015);
  for (const x of [-.118, .118]) O.at([x, .492, noseZ(x, .492) - .001], [-Math.PI / 2, 0, 0], g => { g.use(M.zinc).lathe([[.0185, 0], [.0185, .003], [.016, .0045], [0, .0045]], lo ? 8 : 16, { crease: 40 }); g.at([0, .010, 0], [0, x > 0 ? .5 : -.35, 0], q => q.rbox(0, 0, 0, .030, .012, .0045, .0015)); });
  for (const x of [-.110, .110]) { O.use(M.blackSteel).at([x, .320, noseZ(x, .32) - .006], null, g => { g.cyl(.0055, .052, 8, { axis: 'x', wear: 1 }); g.rbox(0, .014, .002, .046, .022, .004, .001); g.rbox(0, -.013, .002, .046, .020, .004, .001); for (const q of [-.013, .013]) rivet(g.use(M.zinc), [q, .016, 0], H, .004); }); }
  O.use(M.alu).rbox(0, .492, noseZ(0, .492) - .002, .110, .026, .003, .001); // blank data plate
  for (const x of along(-.76, .76, .095)) { rivet(P, [x, .560, noseZ(x, .56) + .0005], H); if (Math.abs(x) > .22 && Math.abs(x) < .5) rivet(P, [x, .305, noseZ(x, .305) + .0005], H); } for (const s of [-1, 1]) for (const y of along(.09, .52, .086)) { rivet(P, [s * .788, y, noseZ(.788, y) + .0005], H); }
  // intake: woven wire in a dark throat, two stiffeners
  O.use(M.voidBlack).panel([[-.60, .05, flat], [.60, .05, flat], [.60, .55, flat], [-.60, .55, flat]], (x, y, o) => o.set(x, y, -1.965), { hint: H, r: .001, d: .001, wear: 0 });
  O.use(M.alloyDark); if (!lo) for (let i = 0; i < 40; i++) O.rbox(-.507 + i * .026, .17, -1.972, .003, .19, .006, 0);
  O.use(X.galv); const nv = lo ? 18 : 44, nh = lo ? 3 : 7; for (let i = 0; i <= nv; i++) { const x = -.515 + 1.03 * i / nv, y1 = Math.abs(x) > .50 ? .235 : .262; O.bar([x, .082, noseZ(x, .08) + .022 + (i % 2) * .002], [x, y1, noseZ(x, .25) + .022 + (i % 2) * .002], .0034, .0034, 0); } for (let i = 1; i < nh; i++) { const y = .085 + .173 * i / nh; O.bar([-.52, y, noseZ(.3, y) + .023], [.52, y, noseZ(.3, y) + .023], .0034, .0034, 0); }
  O.use(M.blackPoly).rim(cw(inl, .045), N(0), .009, { hint: H, inset: .004, depth: .004, hole: true }); for (const x of [-.175, .175]) O.rbox(x, .171, noseZ(x, .17) + .024, .014, .180, .020, .003);
  sym(side => {
    // lamp pod: one dark recess with two sealed rectangular units
    O.use(M.blackPoly).panel([[.615, .215, flat], [.780, .215, flat], [.780, .540, flat], [.615, .540, flat]], N(-.040), { hint: H, r: .001, d: .002, wear: 0 });
    for (const [k, y] of [[0, .4515], [1, .3025]]) O.at([.697, y, noseZ(.697, y) + .006], null, g => { // face looks along -Z
      const w = .064, h = .066; g.use(M.zinc).panel([[-w - .006, -h - .004], [w + .006, -h - .004], [w + .006, h + .004], [-w - .006, h + .004]], (x, q, o) => o.set(x, q, 0), { hint: H, r: .004, d: .032, c: .016, holes: [[[-w + .004, -h + .006], [w - .004, -h + .006], [w - .004, h - .006], [-w + .004, h - .006]].map(p => [...p, { c: .012, r: .002, d: .006 }])] });
      g.use(M.chrome).grid(lo ? 6 : 12, lo ? 6 : 12, (u, v, o) => { const a = u * 2 - 1, b = v * 2 - 1; o.set(a * w * .97, b * h * .95, .004 + .042 * (1 - Math.min(1, (a * a + b * b) * .62))); }, H);
      g.use(M.blackPoly).at([0, 0, .020], [-Math.PI / 2, 0, 0], q => q.lathe([[.031, -.012], [.032, .008], [.029, .010]], lo ? 10 : 18));
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) if (!lo) g.use(M.zinc).at([sx * (w - .001), sy * (h - .001), -.001], [-Math.PI / 2, 0, 0], q => q.lathe([[.0045, 0], [.004, .002], [0, .0025]], 6, { crease: 80 }));
      L.push(new THREE.Matrix4().makeTranslation(.697, y, noseZ(.697, y) + .006)); L.use(k ? M.lampFog : M.lampHead).at([0, 0, .018], [-Math.PI / 2, 0, 0], q => q.lathe([[.0300, .002], [.022, .011], [.010, .016], [0, .0165]], lo ? 10 : 18, { crease: 80 })); if (!k) for (const yy of [-h + .010, h - .010]) L.use(M.lampDRL).rbox(0, yy, .002, .100, .006, .004, .001); L.pop();
      W.push(new THREE.Matrix4().makeTranslation(.697, y, noseZ(.697, y) + .006)); W.use(M.lensClear).grid(lo ? 1 : 26, 1, (u, v, o) => o.set((u * 2 - 1) * (w - .003), (v * 2 - 1) * (h - .005), -.0005 + (lo ? 0 : .0012 * Math.sin(u * 26 * Math.PI))), H); W.pop();
    });
    O.use(X.galv); for (const y of [.262, .345, .409, .492]) O.tube([[.628, y, noseZ(.63, y) + .004], [.636, y, noseZ(.63, y) - .024], [.758, y, noseZ(.76, y) - .024], [.766, y, noseZ(.76, y) + .004]], .0030, { seg: 5, f: .008, bend: 2 }); for (const x of [.640, .754]) O.tube([[x, .240, noseZ(x, .24) - .024], [x, .514, noseZ(x, .51) - .024]], .0030, { seg: 5 });
    // amber marker under the lamps, side repeater on the wing
    O.use(M.blackPoly).rbox(.697, .137, noseZ(.697, .137) - .002, .130, .060, .024, .006); L.use(M.lampIndF).rbox(.697, .137, noseZ(.697, .137) - .013, .110, .042, .014, .005); O.use(M.blackPoly).rbox(sideX(-1.9, .53) + .002, .5225, -1.905, .010, .034, .070, .003); L.use(M.lampIndF).rbox(sideX(-1.9, .53) + .007, .5225, -1.905, .010, .022, .056, .003);
  });
  // bonnet: one flat alloy lid, four pressed stiffeners, edge rivets; scuttle with a slotted intake
  P.use(X.paint).panel([[-.612, -.803, { r: .006, d: .025, c: .012 }], [.612, -.803, { r: .010, d: .026, c: .018 }], [.612, -2.030, { r: .026, d: .045, c: .04 }], [-.612, -2.030, { r: .010, d: .026, c: .04 }]], (x, z, o) => o.set(x, hoodY(x, z), z), { hint: [0, 1, 0], step: .15, tol: .0014, maxLen: 3 });
  for (const x of [-.345, -.115, .115, .345]) P.panel([[x - .040, -1.93], [x + .040, -1.93], [x + .040, -.90], [x - .040, -.90]], (u, z, o) => o.set(u, hoodY(u, z) + .0095, z), { hint: [0, 1, 0], r: .009, d: .012, c: .038, step: 9, maxLen: .6, tol: .004, wear: .5 });
  for (const s of [-1, 1]) for (const z of along(-1.98, -.84, .095)) rivet(P, [s * .588, hoodY(.588, z) - .0005, z], [0, 1, 0]);
  P.panel([[-.800, -.730, { r: .004, d: .03, c: .01 }], [.800, -.730, { c: .01 }], [.800, -.796, { c: .01 }], [-.800, -.796, { c: .01 }]], (x, z, o) => o.set(x, .616 - .008 * (x / .8) ** 2, z), { hint: [0, 1, 0], r: .005, d: .03 }); O.use(M.voidBlack); for (let i = 0; i < 22; i++) { const x = -.525 + i * .05; O.rbox(x, .6165 - .008 * (x / .8) ** 2, -.765, .034, .002, .010, 0); }
  sym(s => {
    // chequer-plate wing tops
    const S = (x, z, o) => o.set(x, wingY(z) + .0045, z); O.use(X.checker).panel([[.626, -1.985], [.812, -1.985], [.812, -.795], [.626, -.795]], S, { hint: [0, 1, 0], r: .002, d: .008, c: .012, step: 1, maxLen: 2 }); treads(O, .640, .800, -1.968, -.812, (x, z) => [x, wingY(z) + .0045, z], .040); for (const z of along(-1.96, -.82, .19)) for (const x of [.636, .802]) rivet(O.use(M.zinc), [x, wingY(z) + .0045, z], [0, 1, 0], .007);
    // bonnet hold-downs, hinges
    O.use(M.rubber).at([.560, hoodY(.56, -2.0) + .004, -2.028], null, g => { g.tube([[0, .006, .060], [0, .012, .010], [0, -.012, -.022], [0, -.080, -.026]], .009, { seg: 6, f: .02 }); g.use(M.zinc).rbox(0, .006, .062, .040, .010, .022, .002); g.rbox(0, -.088, -.018, .036, .020, .014, .002); });
    O.use(M.blackSteel).at([.44, .624, -.800], null, g => { g.rbox(0, .001, -.028, .055, .007, .060, .002); g.cyl(.007, .058, 8, { axis: 'x' }); g.bolt([-.014, .004, -.044], [0, 1, 0], .005); g.bolt([.014, .004, -.044], [0, 1, 0], .005); });
  });
}
// five-bar style raised treads: small lozenges, alternating direction
export function treads(O, x0, x1, z0, z1, f, p = .036) {
  if (O.detail < .7) return; O.use(X.checker); let r = 0; for (let z = z0; z <= z1; z += p * .72, r++) for (let i = 0, x = x0 + (r & 1) * p * .5; x <= x1; x += p, i++) { const a = r & 1 ? .8 : -.8, c = Math.cos(a), s = Math.sin(a), L = .0135, w = .0042, h = .0022, [X_, Y, Z] = f(x, z), n = (u, v, q, nx, nz) => O.vert(X_ + u * c - v * s, Y + q, Z + u * s + v * c, nx * c - nz * s, .75, nx * s + nz * c, X_ + u, Z + v, 0), a1 = n(-L, 0, 0, -.5, 0), a2 = n(L, 0, 0, .5, 0), b1 = n(0, -w, 0, 0, -.8), b2 = n(0, w, 0, 0, .8), t1 = n(-L * .45, 0, h, -.2, 0), t2 = n(L * .45, 0, h, .2, 0); O.quad(a1, b1, t2, t1); O.tri(b1, a2, t2); O.quad(a1, b2, t2, t1); O.tri(b2, a2, t2); }
}

function screen(P, O, W, lo) {
  const S = off => (x, y, o) => o.set(x, y, screenZ(y) + off), H = [0, .2, -1];
  P.use(X.paint).panel([[-.818, .612, { d: .03 }], [.818, .612], [.744, 1.214, { r: .02, d: .04 }], [-.744, 1.214]], S(0), { hint: H, r: .010, d: .03, c: .02, step: .2, maxLen: .5, holes: [cw(WS, .06, { r: .008, d: .024 })] });
  for (const s of [-1, 1]) { for (const y of along(.72, 1.13, .082)) { const x = .788 - .123 * (y - .66); rivet(P, [s * x, y, screenZ(y) + .0005], [0, .22, -.975]); } } for (const x of along(-.66, .66, .11)) rivet(P, [x, 1.186, screenZ(1.186) + .0005], [0, .22, -.975]);
  const pv = [[-.52, .672], [.13, .672]]; W.use(M.windscreen).panel(cw(WS, .055), S(.010), { hint: H, r: .0005, d: .001, maxLen: .5 });
  O.use(M.rubber).rim(cw(WS, .055), S(0), .0095, { hint: H, inset: .006, depth: .002, hole: true });
  pv.forEach(([px, py], i) => O.rigid(i ? BONE.WIPR : BONE.WIPL, () => { const q = (x, y, k) => [px + x, py + y, screenZ(py + y) - k]; O.use(M.blackSteel).at([px, py, screenZ(py) - .010], [.235 - Math.PI / 2, 0, 0], g => g.cyl(.012, .026, 12)); O.tube([q(0, 0, .018), q(.10, .020, .022), q(.27, .046, .016)], .0048, { seg: 6, f: .03 }); O.bar(q(.075, .044, .011), q(.475, .058, .011), .006, .011, .002); O.use(M.rubber).bar(q(.07, .042, .002), q(.478, .056, .002), .011, .004, 0); }));
}
export const WIPERS = { axis: [0, -.229, .973], L: [-.52, .672, screenZ(.672) - .010], R: [.13, .672, screenZ(.672) - .010], sweep: 1.72, radius: .475 };

function roofs(P, O, sym, lo) {
  const R = (x, z, o) => o.set(x, roofY(x), z), U = [0, 1, 0]; P.use(X.roof);
  P.panel([[-.742, -.622, { r: .030, d: .045, c: .06 }], [.742, -.622, { r: .020, d: .035, c: .06 }], [.742, 2.078, { r: .025, d: .04, c: .05 }], [-.742, 2.078, { r: .020, d: .035, c: .05 }]], R, { hint: U, tol: .0025, step: .2, maxLen: .5 });
  for (const x of [-.42, -.14, .14, .42]) P.panel([[x - .035, -.52], [x + .035, -.52], [x + .035, .10], [x - .035, .10]], (u, z, o) => o.set(u, roofY(u) + .0085, z), { hint: U, r: .008, d: .012, c: .033, step: 9, maxLen: .8, tol: .004 });
  for (const s of [-1, 1]) for (const z of along(-.54, 2.0, .11)) rivet(P, [s * .712, roofY(.712) - .0005, z], [s * .14, .99, 0]);
  for (const [z, h] of [[-.6165, -1], [2.0745, 1]]) P.panel([[-.732, 1.196, flat], [.732, 1.196, flat], ...[.70, .5, .25, 0, -.25, -.5, -.70].map(x => [x, roofY(x) - .006, flat])], (x, y, o) => o.set(x, y, z), { hint: [0, 0, h], r: .001, d: .002, wear: 0, step: 9, maxLen: 3 }); // header under the crown
  // raised rear cap: sloped leading edge with a shuttered roof vent
  P.hexa([[-.690, 1.235, .150], [.690, 1.235, .150], [-.630, 1.410, .330], [.630, 1.410, .330], [-.690, 1.235, 2.066], [.690, 1.235, 2.066], [-.630, 1.410, 1.990], [.630, 1.410, 1.990]], .032, { skip: '-y', wear: .4 });
  for (const x of [-.36, 0, .36]) P.panel([[x - .05, .47], [x + .05, .47], [x + .05, 1.90], [x - .05, 1.90]], (u, z, o) => o.set(u, 1.4185, z), { hint: U, r: .008, d: .012, c: .048, step: 9, maxLen: 1.6, tol: .004 });
  sym(() => { for (const z of along(.30, 1.96, .11)) { const y = 1.300; rivet(P.use(X.roof), [.6685, y, z], [.946, .325, 0]); } P.use(X.roof).hexa([[.665, 1.330, .60], [.676, 1.327, .60], [.654, 1.362, .60], [.665, 1.359, .60], [.665, 1.330, 1.86], [.676, 1.327, 1.86], [.654, 1.362, 1.86], [.665, 1.359, 1.86]], .006); });
  O.at([0, 1.3235, .2350], [-.7994 + Math.PI, 0, 0], g => { g.at([0, 0, -.001], [0, Math.PI, 0], q => { }); });
  const sl = (x, t, k) => [x, 1.235 + .175 * t + .0 + k * .717, .150 + .180 * t - k * .697]; // point on the slope, k = height above it
  for (const cx of [-.30, .30]) { O.use(M.blackPoly).hexa([sl(cx - .19, .20, 0), sl(cx + .19, .20, 0), sl(cx - .19, .80, 0), sl(cx + .19, .80, 0), sl(cx - .19, .20, .010), sl(cx + .19, .20, .010), sl(cx - .19, .80, .010), sl(cx + .19, .80, .010)], .003); for (let i = 0; i < 5; i++) { const t = .27 + i * .108; O.use(M.voidBlack).hexa([sl(cx - .17, t, .0102), sl(cx + .17, t, .0102), sl(cx - .17, t + .045, .0102), sl(cx + .17, t + .045, .0102), sl(cx - .17, t, .0108), sl(cx + .17, t, .0108), sl(cx - .17, t + .045, .0108), sl(cx + .17, t + .045, .0108)], 0); O.use(M.blackPoly).hexa([sl(cx - .17, t + .045, .009), sl(cx + .17, t + .045, .009), sl(cx - .17, t + .080, .009), sl(cx + .17, t + .080, .009), sl(cx - .17, t + .030, .020), sl(cx + .17, t + .030, .020), sl(cx - .17, t + .050, .021), sl(cx + .17, t + .050, .021)], .001); } }
}

// ---- tail: flat frame, side-hinged door, stacked lamps, ladder, spare carrier -----------------------------------------------------------
function rear(P, O, L, W, sym, lo) {
  const S = off => (x, y, o) => o.set(x, y, REAR + off), H = [0, 0, 1], dr = [[-.565, .045], [.565, .045], [.545, 1.165], [-.545, 1.165]], inset = (q, d) => q.map(([x, y]) => [x - Math.sign(x) * d, y + (y < .5 ? d : -d)]);
  P.use(X.paint).panel([[-.812, .002], [.812, .002], [.812, .650, { c: 0 }], [.742, 1.205, { r: .02 }], [-.742, 1.205], [-.812, .650, { c: 0 }]], S(0), { hint: H, r: .012, d: .04, c: .025, step: .2, maxLen: 3, holes: [cw(dr, .05, { r: .005, d: .03 })] });
  P.panel(cw(inset(dr, .006), .045), S(.002), { hint: H, r: .006, d: .03, step: .2, maxLen: 3, holes: [cw(WR, .075, { r: .008, d: .026 })] }); O.use(M.jamb).panel([[-.58, .03, flat], [.58, .03, flat], [.56, 1.18, flat], [-.56, 1.18, flat]], S(-.030), { hint: H, r: .001, d: .002, wear: 0, holes: [cw(WR, .07)] });
  W.use(X.glass).panel(cw(WR, .07), S(-.012), { hint: H, r: .001, d: .002, maxLen: .8 }); O.use(M.rubber).rim(cw(WR, .075), S(0), .009, { hint: H, inset: .005, depth: .003, hole: true });
  P.use(X.paint); for (const y of [.110, .200, .290, .380, .470]) swage(P, -.510, .510, y, S(.0098), H);
  for (const s of [-1, 1]) { for (const y of along(.08, .60, .087)) { rivet(P, [s * .541, y, REAR + .002], H); rivet(P, [s * .790, y, REAR], H); rivet(P, [s * .588, y, REAR], H); } } for (const x of along(-.48, .48, .096)) { rivet(P, [x, .625, REAR + .002], H); rivet(P, [x, .073, REAR + .002], H); rivet(P, [x, 1.184, REAR], H); }
  // hinges on the right carry the wheel, paddle handle on the left
  for (const y of [.150, .560, .900]) O.use(M.blackSteel).at([.557 - .012 * (y > .7 ? 1 : 0), y, REAR + .012], null, g => { g.cyl(.013, .085, 10, { wear: 1 }); g.rbox(-.050, 0, .002, .095, .058, .010, .003); g.rbox(.030, 0, -.004, .045, .058, .010, .003); for (const x of [-.080, -.045]) g.bolt([x, 0, .007], H, .007); });
  O.use(M.blackPoly).rbox(-.435, .570, REAR + .006, .145, .060, .014, .005); O.use(M.zinc).rbox(-.435, .578, REAR + .017, .118, .024, .012, .004);
  // spare carrier: pressed top-hat frame through the door skin
  O.use(M.blackSteel); O.bar([.165, .20, REAR + .024], [.165, .69, REAR + .024], .075, .034, .005, [0, 0, 1]); for (const y of [.300, .580]) O.bar([-.09, y, REAR + .018], [.50, y, REAR + .018], .052, .024, .004, [0, 0, 1]); O.at([.165, .44, REAR + .062], null, g => { g.cyl(.085, .045, 20, { axis: 'z', wear: 1 }); g.cyl(.045, .11, 14, { axis: 'z' }); });
  // ladder
  O.use(M.blackSteel); for (const x of [-.535, -.315]) O.tube([[x, .085, REAR + .012], [x, .085, REAR + .075], [x, 1.10, REAR + .075], [x, 1.405, REAR + .010], [x, 1.480, REAR - .090]], .0125, { seg: 8, f: .06 }); for (let i = 0; i < 5; i++) { const y = .235 + i * .215; O.tube([[-.535, y, REAR + .075], [-.315, y, REAR + .075]], .011, { seg: 8 }); if (!lo) for (let k = 0; k < 5; k++) O.use(M.rubber).at([-.485 + k * .030, y, REAR + .075], null, g => g.lathe([[.0118, -.008], [.0135, -.007], [.0135, .007], [.0118, .008]], 8, { axis: 'x' })); O.use(M.blackSteel); }
  for (const x of [-.535, -.315]) for (const y of [.085, .680]) { O.rbox(x, y, REAR + .008, .034, .060, .012, .003); if (y > .5) O.tube([[x, y, REAR + .008], [x, y, REAR + .075]], .009, { seg: 7 }); }
  sym(side => { // four separate square lamps in a riveted column
    O.use(M.blackPoly).panel([[.638, .100], [.745, .100], [.745, .512], [.638, .512]], S(.010), { hint: H, r: .005, d: .016, c: .012 });
    [[M.lampInd, .458], [M.lampBrake, .354], [M.lampTail, .254], [M.lampRev, .154]].forEach(([m, y]) => { O.use(M.chrome).rbox(.6915, y, REAR + .0112, .080, .080, .002, 0); L.use(m).panel([[.6495, y - .041], [.7335, y - .041], [.7335, y + .041], [.6495, y + .041]], (x, q, o) => o.set(x, q, REAR + .026 - .8 * (x - .6915) ** 2 - .8 * (q - y) ** 2), { hint: H, r: .004, d: .014, c: .010, step: .2, maxLen: .3 }); if (!lo) for (const sx of [-1, 1]) rivet(O.use(M.zinc), [.6915 + sx * .046, y + .047, REAR + .010], H, .004); });
  });
}

// ---- bumpers, winch, sliders, flaps -----------------------------------------------------------------------------------------------------------
function bumpers(P, O, L, sym, lo) {
  const Z = -2.150; O.use(M.blackSteel); // plain folded channel with cut-back ends; the winch drum sits in a well between the rails
  O.hexa([[-.60, -.115, Z - .055], [.60, -.115, Z - .055], [-.60, .018, Z - .055], [.60, .018, Z - .055], [-.60, -.115, Z + .045], [.60, -.115, Z + .045], [-.60, .018, Z + .045], [.60, .018, Z + .045]], .010);
  sym(s => {
    O.use(M.blackSteel).hexa([[.602, -.115, Z - .055], [.850, -.045, Z + .035], [.602, .018, Z - .055], [.850, .018, Z + .035], [.602, -.115, Z + .045], [.850, -.045, Z + .095], [.602, .018, Z + .045], [.850, .018, Z + .095]], .009);
    treads(O, .33, .60, Z - .040, Z + .035, (x, z) => [x, .018, z], .032); O.use(M.frame).rbox(.36, -.055, -2.055, .064, .120, .120, .004);
    // towing eyes: forged rings through the channel
    O.use(M.shackle).at([.430, -.070, Z - .058], null, g => { g.rbox(0, 0, -.004, .070, .075, .012, .004); g.tube([[-.024, .016, -.004], [-.028, .010, -.045], [0, .004, -.072], [.028, .010, -.045], [.024, .016, -.004]], .0095, { seg: 8, f: .025 }); for (const q of [-1, 1]) g.bolt([q * .025, -.024, -.010], [0, 0, -1], .007); });
    for (const x of [.55, .70]) O.use(M.zinc).bolt([x, -.030, Z - .055 + (x > .6 ? .036 : 0)], [x > .6 ? .34 : 0, 0, -1], .010);
    // sill protection tube
    O.use(M.blackSteel).tube([[.40, -.145, -.700], [.815, -.178, -.640], [.822, -.178, .700], [.40, -.145, .760]], .024, { seg: 10, f: .06 }); for (const z of [-.22, .30]) O.bar([.36, -.105, z], [.810, -.178, z], .042, .034, .004);
  });
  O.at([0, .062, Z + .010], null, g => { // low-line winch
    g.use(M.blackPoly); for (const s of [-1, 1]) { const p = [[0, .115], [.050, .115], [.053, .120], [.053, .145], [.048, .150], [.048, .240], [.043, .248], [0, .248]].map(([r, h]) => [r, h * s]); g.lathe(s > 0 ? p : p.reverse(), 18, { axis: 'x', wear: .5 }); g.rbox(s * .130, -.030, 0, .030, .055, .105, .004); }
    g.use(M.rope); const pr = []; for (let i = 0; i <= (lo ? 4 : 30); i++) pr.push([.040 + (lo ? .002 : .004 * Math.abs(Math.sin(i / 30 * Math.PI * 10))), -.112 + .224 * i / (lo ? 4 : 30)]); g.lathe(pr, 16, { axis: 'x', crease: 60 }); g.use(M.zinc); for (const z of [-.046, .046]) g.at([0, .034, z], null, q => q.cyl(.007, .25, 8, { axis: 'x' }));
  });
  O.at([0, -.045, Z - .058], [0, Math.PI, 0], g => { g.use(M.alu).prism([[-.135, -.034], [.135, -.034], [.135, .034], [-.135, .034]], .016, { r: .004, c: .012, holes: [[[-.088, -.014], [.088, -.014], [.088, .014], [-.088, .014]].map(p => [...p, { r: .009, d: .016, c: .0135 }])] }); g.at([0, 0, -.015], null, q => q.use(M.voidBlack).prism([[-.09, -.016], [.09, -.016], [.09, .016], [-.09, .016]], .001, { r: 0, c: .001 })); for (const x of [-.113, .113]) g.use(M.zinc).bolt([x, 0, 0], [0, 0, 1], .009); });
  O.rigid(BONE.HOOK, () => O.at([.02, -.060, Z - .088], [0, 0, .3], g => { g.use(M.hook).tube([[0, .030, 0], [0, 0, 0], [.004, -.020, 0], [.028, -.040, 0], [.030, -.072, 0], [.002, -.092, 0], [-.026, -.076, 0], [-.028, -.056, 0]], .008, { seg: 8, f: .02, rad: t => 1.15 - .5 * Math.max(0, t - .6) }); g.use(M.strap).tube([[0, .028, 0], [-.004, .020, .028]], .010, { seg: 6 }); }));
  // rear: step bumper with chequer top, receiver, plate
  const B = REAR + .062; O.use(M.blackSteel).hexa([[-.60, -.125, B - .05], [.60, -.125, B - .05], [-.60, -.008, B - .05], [.60, -.008, B - .05], [-.60, -.125, B + .050], [.60, -.125, B + .050], [-.60, -.008, B + .050], [.60, -.008, B + .050]], .009);
  sym(s => { O.use(M.blackSteel).hexa([[.602, -.125, B - .05], [.845, -.040, B - .115], [.602, -.008, B - .05], [.845, -.008, B - .115], [.602, -.125, B + .05], [.845, -.040, B - .020], [.602, -.008, B + .05], [.845, -.008, B - .020]], .009); treads(O, .06, .595, B - .036, B + .036, (x, z) => [x, -.008, z], .034); O.use(M.frame).rbox(.36, -.065, 2.04, .064, .11, .14, .004); O.use(M.shackle).at([.46, -.070, B + .055], null, g => g.tube([[-.026, .014, 0], [-.030, .008, .045], [0, 0, .072], [.030, .008, .045], [.026, .014, 0]], .0095, { seg: 8, f: .025 })); });
  O.use(M.frame).rbox(0, -.075, B + .035, .072, .072, .11, .005); O.use(M.voidBlack).rbox(0, -.075, B + .0905, .050, .050, .002, 0); O.use(M.plate).rbox(-.240, -.062, B + .053, .300, .070, .004, .001);
  let k = 0; for (const f of [0, 1]) for (const s of [-1, 1]) { const [y, z] = FLAPS[f * 2], h = f ? .33 : .25; O.use(M.blackSteel).rbox(s * .735, y + .010, z, .290, .024, .012, .003); O.rigid(BONE.FLAP0 + k++, () => { O.use(M.rubber).panel([[s * .735 - .140, y], [s * .735 + .140, y], [s * .735 + .132, y - h], [s * .735 - .132, y - h]], (x, yy, o) => o.set(x, yy, z + .010 + .12 * (y - yy) ** 2), { hint: [0, 0, 1], r: .003, d: .009, c: .025, back: true, maxLen: .14 }); O.use(M.zinc).rbox(s * .735, y - h + .012, z + .012 + .12 * h * h, .24, .022, .006, .001); }); }
}
export const FLAPS = [[-.145, -.790], [-.145, -.790], [-.010, 1.965], [-.010, 1.965]];

export function jerry(O, m, x, y, z, lo) { // pressed can standing with its broad face outward
  const w = .128, d = .318, h = .400; O.use(m); for (const s of [-1, 1]) { O.panel([[-d / 2, 0], [d / 2, 0], [d / 2, h - .06], [d / 2 - .07, h - .015], [-d / 2, h - .015]], (a, b, o) => o.set(x + s * w / 2, y + b, z + a), { hint: [s, 0, 0], r: .022, d: w / 2 - .002, c: .035, step: 1, maxLen: 1 }); // two shells, pressed cross
    for (const q of [-1, 1]) O.hexa([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const e = i & 4 ? 1 : -1, t = i & 2 ? 1 : -1, k = i & 1 ? 1 : 0, L = .118, a = e * L * .72, b = q * e * L; return [x + s * (w / 2 - .004 + k * .010), y + h * .46 + b + t * .72 * (.011 - k * .004), z + a - q * t * (.011 - k * .004)]; }), .003); }
  O.rbox(x, y + h / 2 - .008, z, .006, h - .018, d + .010, .002); for (const s of [-.028, 0, .028]) O.tube([[x + s, y + h - .020, z - .10], [x + s, y + h + .016, z - .09], [x + s, y + h + .016, z + .01], [x + s, y + h - .020, z + .02]], .0055, { seg: 5, f: .018, bend: 2 }); O.at([x, y + h - .030, z + .115], [.7, 0, 0], g => { g.lathe([[.022, 0], [.022, .020], [.026, .022], [.026, .032], [0, .034]], 12, { wear: 1 }); g.use(M.zinc).rbox(0, .037, 0, .018, .007, .056, .002); });
}

// ---- mirrors, snorkel, filler, aerial ---------------------------------------------------------------------------------------------------------------
function trim(P, O, sym, lo) {
  sym(s => {
    O.use(M.blackSteel).tube([[.812, .700, -.690], [.935, .715, -.725], [.985, .760, -.735], [.985, 1.045, -.735], [.930, 1.085, -.705], [.768, 1.085, -.618]], .0085, { seg: 8, f: .04 });
    O.at([1.000, .905, -.728], [0, -.10, 0], g => { g.use(M.blackPoly).panel([[-.078, -.125], [.078, -.125], [.078, .125], [-.078, .125]], (x, y, o) => o.set(x, y, -.026 + .4 * x * x + .15 * y * y), { hint: [0, 0, -1], r: .016, d: .044, c: .022 }); g.prism([[-.077, -.124], [.077, -.124], [.077, .124], [-.077, .124]], .004, { r: .002, c: .022 }); g.at([0, .020, .006], null, q => q.use(M.mirror).prism([[-.067, -.080], [.067, -.080], [.067, .092], [-.067, .092]], .004, { r: .001, c: .014 })); g.at([0, -.092, .006], null, q => q.use(M.mirror).prism([[-.067, -.022], [.067, -.022], [.067, .024], [-.067, .024]], .004, { r: .001, c: .012 })); });
  });
  // snorkel: flat duct off the wing, square-shouldered riser up the A post, centrifugal pre-cleaner bowl on top
  O.use(M.blackPoly).panel([[-1.10, .515], [-.800, .515], [-.800, .585], [-1.10, .585]], SIDEc(.020), { hint: [1, 0, 0], r: .010, d: .024, c: .02 });
  O.tube([[.850, .553, -1.010], [.886, .556, -.940], [.888, .575, -.840], [.880, .660, -.775], [.806, 1.215, -.640], [.806, 1.330, -.625]], .034, { seg: lo ? 10 : 14, f: .07, bend: 6 }); O.at([.806, 1.330, -.625], null, g => { g.use(M.blackPoly).lathe([[.036, -.03], [.040, -.02], [.040, .005], [.070, .018], [.078, .030], [.078, .036]], lo ? 14 : 24, { crease: 40 }); g.use(M.voidBlack).lathe([[.068, .036], [.068, .058]], 18); if (!lo) for (let i = 0; i < 20; i++) g.use(M.blackPoly).at([0, .047, 0], [0, i * .314, 0], q => q.rbox(.070, 0, 0, .018, .022, .003, 0)); g.use(M.blackPoly).lathe([[.080, .058], [.082, .062], [.080, .070], [.066, .078], [0, .082]], lo ? 14 : 24, { crease: 40 }); g.use(M.lensClear.k === 0 ? M.trimIn : M.trimIn).lathe([[.052, .078], [.055, .084], [.054, .118], [.046, .128], [0, .131]], lo ? 12 : 20, { crease: 40 }); g.use(M.zinc).bolt([0, .131, 0], [0, 1, 0], .008); });
  O.use(M.zinc); for (const t of [.18, .72]) O.at([.880 - .074 * t, .660 + .555 * t, -.775 + .135 * t], [.235, 0, .13], g => g.lathe([[.0355, -.009], [.0372, -.008], [.0372, .008], [.0355, .009]], 14)); for (const z of [-1.07, -.94, -.83]) O.bolt([sideX(z, .535) + .020, .530, z], [1, 0, 0], .005);
  // fuel filler on the left quarter
  O.at([-sideX(1.86, .568) - .001, .578, 1.880], [0, 0, Math.PI / 2], g => { g.use(M.blackPoly).lathe([[.056, -.004], [.056, .006], [.050, .010], [.043, .010], [.041, -.004]], 20, { wear: 1 }); g.lathe([[.040, 0], [.038, .012], [.032, .016], [0, .017]], 18); g.rbox(0, .019, 0, .012, .010, .056, .003); });
  // whip aerial on the left rear corner
  const A = [-.800, .930, 2.092]; O.use(M.blackSteel).rbox(-.785, .915, 2.088, .060, .060, .012, .003); O.at(A, null, g => { g.rbox(-.004, -.012, .010, .040, .010, .040, .003); g.lathe([[.020, -.006], [.020, .006], [.013, .012], [.010, .028], [0, .030]], 12); }); if (!lo) O.use(M.zinc).at([A[0], A[1] + .028, A[2]], null, g => { const p = []; for (let i = 0; i <= 48; i++) { const t = i / 48; p.push([.008 * Math.cos(t * 38), t * .055, .008 * Math.sin(t * 38)]); } g.tube(p, .0022, { seg: 4, f: 0 }); });
  O.blend(0, BONE.ANT, (x, y) => Math.max(0, (y - A[1] - .08) / 1.25) ** 1.8, 0, () => O.use(M.blackPoly).tube(Array.from({ length: lo ? 7 : 14 }, (_, i) => [A[0], A[1] + .08 + 1.25 * i / (lo ? 6 : 13), A[2]]), .0030, { seg: 5, f: 0, rad: t => 1.2 - .6 * t }));
}
