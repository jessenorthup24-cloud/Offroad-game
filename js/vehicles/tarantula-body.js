// Tarantula bodywork: a bent-tube space frame painted in the body colour, five flat panels, a bare alloy roof, light pods, whips and a driver.
import { v3 } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { C, R1, R2, sideX } from './tarantula-parts.js';
import { ZF, ZR } from './tarantula-dims.js';
import { winch } from './gila-body.js';
import { HARD } from './tarantula-chassis.js';

export const FLAPS = [[-.02, ZF + .6], [-.02, ZF + .6], [.02, ZR + .6], [.02, ZR + .6]];

export function buildBody(G) {
  const { P, O, L } = G, lo = O.detail < .7, both = (g, fn) => g.both(fn);
  frame(P, both, lo); panels(P, O, both, lo); lamps(O, L, both, lo); kit(P, O, both, lo); driver(P, O, both, lo); O.at([0, .012, .165], null, () => winch(O, lo));
}

function frame(P, both, lo) {
  const T = (p, r = R1, f = .11) => P.tube(p, r, { seg: r > .02 ? 11 : 9, f, bend: 5 }), S = (...p) => T(p, R2, .05); P.use(M.paint);
  both(P, () => {
    T([[.20, .000, -1.560], [.34, -.100, -1.020], [.36, -.115, -.700], [.36, -.115, .720], [.30, -.060, 1.100], [.24, .040, 1.500]]);      // lower rail
    T([[.22, .250, -1.600], [.375, .455, -.780], [.620, .470, -.420], [.640, .440, .440], [.460, .440, .980], [.260, .360, 1.500]], R1, .14);   // bonnet line into belt into tail
    T([[.36, -.115, -.720], [.660, .015, -.500], [.680, .015, .400], [.36, -.115, .660]], R1, .10);                                      // slider
    T([[.400, .462, -.700], [.500, 1.020, -.200], [.510, 1.080, .060], [.510, 1.070, .540], [.370, .700, 1.100], [.262, .372, 1.480]], R1, .20); // screen post, roof, sweeping down to the tail
    S([.400, .455, -.700], [.360, -.110, -.720]); S([.620, .465, -.420], [.655, .020, -.490]); S([.655, .030, -.460], [.638, .435, .400]);
    S([.340, -.095, -1.020], [.232, .270, -1.520]); S([.340, -.095, -1.020], [.375, .450, -.790]); S([.360, -.110, .700], [.460, .435, .980]); S([.460, .435, .980], [.262, .020, 1.400]); S([.505, 1.060, .560], [.460, .445, .980]); S([.300, -.060, 1.100], [.420, .570, 1.230]);
    // shock towers: three-legged, tied into the frame on both sides of the coilover
    for (const [t, a, b, c] of [[HARD.shock[1].top, [.338, -.098, -1.060], [.226, .240, -1.560], [.352, .420, -.920]], [HARD.shock[3].top, [.318, -.085, .960], [.255, .290, 1.480], [.452, .440, 1.000]]]) { const q = [t[0], t[1] + .058, t[2]]; S(a, [t[0] - .052, t[1] - .30, t[2] + (t[2] < 0 ? .13 : -.17)], q); S(b, q); S(c, q); }
    // gussets where three or more tubes meet
    if (!lo) for (const [a, b, c] of [[[.375, .455, -.780], [.400, .462, -.640], [.420, .560, -.610]], [[.505, 1.070, .54], [.505, 1.070, .43], [.520, .985, .525]], [[.500, 1.02, -.200], [.506, 1.062, -.06], [.470, .87, -.335]], [[.640, .44, .440], [.638, .442, .32], [.650, .33, .432]]]) { const A = v3(...a), n = v3(...b).sub(A).cross(v3(...c).sub(A)).normalize(); for (const k of [1, -1]) P.tri(...[a, b, c].map(p => P.vert(p[0] + n.x * .003 * k, p[1] + n.y * .003 * k, p[2] + n.z * .003 * k, n.x * k, n.y * k, n.z * k, p[2], p[1], 0))); }
  });
  T([[-.680, .015, .400], [-.640, .455, .440], [-.510, 1.072, .540], [.510, 1.072, .540], [.640, .455, .440], [.680, .015, .400]], R1, .10);       // main hoop
  T([[-.200, .000, -1.560], [-.222, .250, -1.600], [.222, .250, -1.600], [.200, .000, -1.560]], R1, .05); S([-.200, 0, -1.560], [.200, 0, -1.560]);
  S([-.500, 1.020, -.200], [.500, 1.020, -.200]); S([-.400, .462, -.700], [.400, .462, -.700]); S([-.570, .800, .496], [.570, .800, .496]); S([-.36, -.110, -.700], [.36, -.110, -.700]); S([-.36, -.110, .690], [.36, -.110, .690]);
  S([-.630, .470, .444], [.480, 1.050, .536]); S([.630, .470, .444], [.020, .790, .494]);                                                 // X behind the seats
  S([-.240, .040, 1.500], [.240, .040, 1.500]); S([-.260, .360, 1.500], [.260, .360, 1.500]); S([-.460, .440, .980], [.460, .440, .980]); both(P, () => S([.240, .040, 1.500], [.260, .360, 1.500]));
  for (const h of [HARD.shock[1].top, HARD.shock[3].top]) S([-h[0], h[1] + .058, h[2]], [h[0], h[1] + .058, h[2]]);                           // tower braces
}

function panels(P, O, both, lo) {
  const fast = (list, d = [0, 1, 0]) => { if (!lo) for (const p of list) O.use(M.zinc).at(p, d[1] ? null : [0, 0, -Math.PI / 2 * Math.sign(d[0])], g => g.lathe([[.0085, 0], [.008, .0022], [.004, .0034], [0, .0034]], 10)); };
  // bonnet: one flat sheet with two rows of louvres, cut out round the intake
  const hy = (x, z) => .272 + .183 * (z + 1.555) / .775 + .026 - .10 * x * x, hz = -1.010; const circle = Array.from({ length: lo ? 10 : 20 }, (_, i, ) => { const n = lo ? 10 : 20, a = i / n * 6.2832; return [.186 * Math.cos(a), hz + .186 * Math.sin(a), { c: 0, r: .004, d: .014 }]; });
  P.use(M.paint).panel([[-.205, -1.560], [.205, -1.560], [.352, -.790], [-.352, -.790]].map(p => [...p, { c: .030, r: .005, d: .016 }]), (x, z, o) => o.set(x, hy(x, z), z), { hint: [0, 1, 0], holes: [circle], maxLen: .14, step: .08, tol: .0012, back: true });
  if (!lo) both(O, () => { for (let i = 0; i < 5; i++) { const z = -1.455 + i * .044; O.use(M.voidBlack).hexa([[.055, hy(.1, z) + .001, z], [.130, hy(.1, z) + .001, z], [.055, hy(.1, z) + .0025, z], [.130, hy(.1, z) + .0025, z], [.055, hy(.1, z) + .004, z + .018], [.130, hy(.1, z) + .004, z + .018], [.055, hy(.1, z) + .012, z + .018], [.130, hy(.1, z) + .012, z + .018]], 0); } });
  fast([[-.19, hy(.19, -1.53), -1.53], [.19, hy(.19, -1.53), -1.53], [-.325, hy(.32, -.82), -.82], [.325, hy(.32, -.82), -.82], [-.255, hy(.25, -1.18), -1.18], [.255, hy(.25, -1.18), -1.18]].map(p => [p[0], p[1] + .001, p[2]]));
  // half doors with a big flared lightening hole, tail side panels
  both(P, () => { const Sx = (z, y, o) => o.set(sideX(z, y) + .012, y, z), ring = Array.from({ length: lo ? 10 : 22 }, (_, i, ) => { const n = lo ? 10 : 22, a = i / n * 6.2832; return [.045 + .150 * Math.cos(a), .185 + .075 * Math.sin(a), { c: 0, r: .010, d: .026 }]; });
    P.use(M.paint).panel([[-.430, .045], [.385, .045], [.400, .330], [.250, .395], [-.360, .425]].map(p => [...p, { c: .035, r: .005, d: .014 }]), Sx, { hint: [1, 0, 0], holes: [ring], maxLen: .16, step: .08, tol: .0012, back: true });
    P.panel([[.520, -.035], [1.060, -.020], [1.360, .100], [1.330, .310], [.980, .400], [.560, .400]].map(p => [...p, { c: .030, r: .005, d: .012 }]), (z, y, o) => { const k = Math.min(1, Math.max(0, (z - .52) / .85)), w = .40 + .235 * Math.max(0, Math.min(1, (y + .06) / .5)); o.set(w * (1 - k) + (.262 + .03 * y) * k + .010, y, z); }, { hint: [1, 0, 0], maxLen: .12, step: .08, tol: .0012, back: true }); });
  both(O, () => { fast([[.660, .075, -.39], [.665, .075, .345], [.640, .385, -.33], [.638, .335, .355]].map(p => [sideX(p[2], p[1]) + .0125, p[1], p[2]]), [1, 0, 0]); if (!lo) O.use(C.satin).rim(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.2832; return [.045 + .150 * Math.cos(a), .185 + .075 * Math.sin(a), { c: 0 }]; }), (z, y, o) => o.set(sideX(z, y) + .012, y, z), .0055, { hint: [1, 0, 0], hole: true, seg: 6 }); O.use(C.cloth).grid(6, 3, (u, v, o) => { const z = -.12 + .33 * u, y = .10 + .17 * v; o.set(sideX(z, y) - .012, y, z); }, [1, 0, 0]); });
  // roof: bare alloy with rolled beads
  O.use(C.raw).panel([[-.500, -.235], [.500, -.235], [.520, -.02], [.520, .565], [-.520, .565], [-.520, -.02]].map(p => [...p, { c: .030, r: .006, d: .022 }]), (x, z, o) => { const y = 1.050 + .058 * Math.min(1, (z + .235) / .25) - .010 * Math.max(0, (z - .1) / .45), b = Math.abs(x) < .40 && z > .02 && z < .50 ? .008 * Math.max(0, Math.cos(x * 6.2832 / .20)) ** 6 : 0; o.set(x, y + b, z); }, { hint: [0, 1, 0], maxLen: .055, step: .05, tol: .0012, back: true });
  fast([-.42, -.14, .14, .42].flatMap(x => [[x, 1.0605, -.195], [x, 1.0975, .535]]));
  // scuttle in front of the dash, nose plate with the winch behind it, sheet tail with number roundel
  O.use(C.satin).panel([[-.385, -.785], [.385, -.785], [.600, -.440], [.560, -.405], [-.560, -.405], [-.600, -.440]].map(p => [...p, { c: .02, r: .004, d: .012 }]), (x, z, o) => o.set(x, .478 + .018 * (z + .78), z), { hint: [0, 1, 0], maxLen: .3, step: .2 });
  P.use(M.paint).panel([[-.232, .060], [.232, .060], [.250, .352], [-.250, .352]].map(p => [...p, { c: .025, r: .005, d: .012 }]), (x, y, o) => o.set(x, y, 1.528), { hint: [0, 0, 1], maxLen: .3, step: .2, back: true });
  O.at([0, .205, 1.530], null, g => { g.use(C.flagA).lathe([[.098, 0], [.098, .0012], [0, .0012]], lo ? 18 : 36, { axis: 'z' }); g.use(C.satin); for (const [x, a] of [[-.030, 0], [.030, 0]]) { for (const [px, py, w, h] of [[0, .046, .040, .011], [0, 0, .040, .011], [0, -.046, .040, .011], [x < 0 ? -.017 : .017, .023, .011, .050], [x < 0 ? .017 : -.017, -.023, .011, .050]]) g.rbox(x + px, py, .0016, w, h, .0012, 0); } });
}

function lamps(O, L, both, lo) {
  const pod = (g, m, w, h) => { g.use(C.satin).rbox(0, 0, -.020, w, h, .052, .009); if (!lo) for (let i = 0; i < 5; i++) g.rbox(-w * .36 + i * w * .18, 0, -.054, .004, h * .86, .020, .001); g.use(M.chrome).rbox(0, 0, .0045, w * .86, h * .80, .003, .001); };
  both(O, () => { for (const [y, z] of [[.205, -1.640], [.118, -1.625]]) O.at([.262, y, z], [0, Math.PI - .10, 0], g => pod(g, 0, .092, .074)); O.use(C.satin).hexa([[.222, .05, -1.590], [.300, .05, -1.590], [.222, .25, -1.606], [.300, .25, -1.606], [.222, .05, -1.584], [.300, .05, -1.584], [.222, .25, -1.600], [.300, .25, -1.600]], .002); });
  both(L, () => { L.at([.262, .205, -1.640], [0, Math.PI - .10, 0], g => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.at([-.020 + i * .040, -.015 + j * .030, .0065], null, q => q.use(C.optic).lathe([[.0170, 0], [.0155, .006], [.009, .010], [0, .011]], lo ? 8 : 16, { axis: 'z' })); }); L.at([.262, .118, -1.625], [0, Math.PI - .10, 0], g => g.at([0, 0, .0065], null, q => q.use(C.yellow).rbox(0, 0, 0, .074, .054, .006, .003)));
    L.at([.262, .163, -1.6325], [0, Math.PI - .10, 0], g => g.use(M.lampIndF).rbox(0, 0, .002, .070, .010, .006, .002));
    L.at([.285, .262, 1.540], null, g => { g.use(M.lampTail).rbox(0, .020, 0, .050, .026, .012, .004); g.use(M.lampBrake).rbox(0, -.012, 0, .050, .026, .012, .004); g.use(M.lampInd).rbox(0, -.044, 0, .050, .022, .012, .004); g.use(M.lampRev).rbox(0, -.074, 0, .050, .022, .012, .004); }); });
  both(O, () => O.use(C.satin).rbox(.285, .234, 1.526, .064, .142, .020, .005));
  // roof bar: four pods slung under the front edge
  for (const x of [-.33, -.11, .11, .33]) { const y = 1.092 - .06 * x * x; O.at([x, y, -.262], [0, Math.PI, 0], g => { pod(g, 0, .150, .062); g.use(C.satin).rbox(0, -.045, -.030, .030, .034, .030, .003); }); L.at([x, y, -.262], [0, Math.PI, 0], g => { for (let i = 0; i < (lo ? 2 : 4); i++) g.at([lo ? -.034 + i * .068 : -.051 + i * .034, 0, .0065], null, q => q.use(C.roofOptic).lathe([[lo ? .024 : .0155, 0], [.013, .006], [0, .010]], lo ? 8 : 14, { axis: 'z' })); }); }
}

function kit(P, O, both, lo) {
  // tow eyes front and rear, receiver
  both(O, () => { for (const [z, d] of [[-1.600, -1], [1.520, 1]]) O.at([.155, .000, z], [d * .25, 0, 0], g => { g.use(C.raw).rbox(0, 0, 0, .016, .070, .080, .004); g.use(M.hook).tube([[-.026, 0, d * .024], [-.032, -.046, d * .034], [0, -.092, d * .044], [.032, -.046, d * .034], [.026, 0, d * .024]], .0098, { seg: 9, f: .03 }); g.use(M.zinc).at([0, 0, d * .024], null, q => q.cyl(.010, .076, 10, { axis: 'x' })); }); });
  O.use(C.satin).rbox(0, -.010, 1.565, .076, .076, .150, .005); O.use(M.voidBlack).rbox(0, -.010, 1.6410, .052, .052, .002, 0);
  // rear deck, twin-fan radiator leaning on the tail tubes, fuel cell in its cradle, fire bottle, spare link, ratchet strap
  O.use(C.rawDk).rbox(0, .400, 1.185, .52, .006, .40, .002); if (!lo) for (let i = 0; i < 7; i++) O.use(C.satin).rbox(-.21 + i * .07, .4045, 1.185, .014, .004, .38, .001);
  O.at([0, .640, .690], [-.30, 0, 0], g => { g.use(M.alu).rbox(0, 0, 0, .66, .36, .052, .006); g.use(M.voidBlack).rbox(0, 0, -.027, .58, .31, .002, 0); for (const s of [-1, 1]) { g.use(C.satin).at([s * .155, 0, .045], null, q => q.lathe([[.150, -.022], [.156, -.020], [.156, .022], [.140, .026]], lo ? 14 : 26, { axis: 'z' })); g.use(M.voidBlack).at([s * .155, 0, .030], null, q => q.lathe([[.150, 0], [0, .0005]], 18, { axis: 'z' })); g.at([s * .155, 0, .050], null, q => { q.use(C.satin).cyl(.044, .030, 14, { axis: 'z' }); for (let i = 0; i < (lo ? 5 : 8); i++) q.at([0, 0, 0], [0, 0, i * 6.2832 / (lo ? 5 : 8)], k => k.hexa([[-.012, .04, -.010], [.012, .04, .006], [-.026, .140, -.012], [.026, .140, .006], [-.012, .04, -.007], [.012, .04, .009], [-.026, .140, -.009], [.026, .140, .009]], 0)); }); } g.use(M.zinc).at([-.24, .190, 0], null, q => q.cyl(.026, .022, 14)); });
  O.use(M.hose).tube([[.30, .500, .660], [.34, .30, .62], [.33, .05, .40], [.33, -.03, -.20], [.31, .06, -.62], [.12, .22, -.74]], .017, { seg: 8, f: .10 }); O.tube([[-.30, .780, .720], [-.40, .62, .62], [-.36, .10, .58], [-.33, -.02, .10]], .017, { seg: 8, f: .10 });
  O.use(C.rawDk).rbox(0, .130, .925, .50, .28, .36, .016); O.use(C.satin); for (const x of [-.15, .15]) { O.rbox(x, .130, .925, .030, .290, .370, .003); } O.use(M.alu).at([-.05, .272, .87], null, g => { g.lathe([[.060, 0], [.060, .010], [.046, .012], [.046, .028], [0, .030]], 20); });
  O.at([.31, .120, .300], [0, 0, 0], g => { g.use(M.jackRed).lathe([[0, 0], [.040, .004], [.046, .018], [.046, .270], [.034, .300], [.016, .312], [0, .312]], 16); g.use(C.satin).rbox(0, .325, 0, .050, .034, .026, .005); for (const y of [.07, .21]) g.use(M.zinc).at([0, y, 0], null, q => q.lathe([[.047, -.010], [.0485, -.008], [.0485, .008], [.047, .010]], 16)); });
  O.use(C.link).tube([[-.345, .505, .92], [-.300, .432, 1.40]], .016, { seg: 8 }); for (const p of [[-.345, .505, .92], [-.300, .432, 1.40]]) O.use(M.cast).at(p, null, g => g.cyl(.026, .040, 12, { axis: 'x' }));
  O.at([.165, .455, 1.200], null, g => { g.use(M.canvasDark).tube([[0, 0, -.165], [0, .004, 0], [0, 0, .165]], .050, { seg: 12, f: .1, rad: t => .92 + .08 * Math.sin(t * Math.PI) }); g.use(C.belt); for (const z of [-.08, .08]) g.at([0, .001, z], null, q => q.lathe([[.0505, -.012], [.0535, -.010], [.0535, .010], [.0505, .012]], lo ? 8 : 16, { axis: 'z' })); });
  both(O, () => { O.at([.565, .905, -.300], [0, -.10, 0], g => { g.use(C.satin).rbox(.050, 0, 0, .088, .056, .020, .009); g.use(M.mirror).rbox(.050, 0, .0105, .076, .045, .002, 0); g.use(C.satin).tube([[-.075, -.010, .0], [0, -.004, -.004], [.04, 0, -.006]], .007, { seg: 6, f: .02 }); }); });
  // whips: a pole at each tail corner, both with a pennant
  for (const s of [-1, 1]) { const A = [s * .262, .385, 1.500], H = s < 0 ? 1.80 : 1.58, w = y => Math.min(1.1, Math.max(0, (y - A[1] - .10) / H)) ** 1.8, n = lo ? 6 : 12; O.use(M.zinc).at(A, null, g => g.lathe([[.026, -.02], [.026, .010], [.014, .018], [.010, .10], [0, .102]], 12));
    O.blend(0, BONE.ANT, (x, y) => w(y), 0, () => { O.use(s < 0 ? C.belt : C.flagA).tube(Array.from({ length: n + 1 }, (_, i) => [A[0], A[1] + .10 + H * i / n, A[2] + .04 * (i / n) ** 2]), .0042, { seg: 5, f: 0, rad: t => 1.2 - .5 * t }); const y1 = A[1] + .10 + H - .02, h = .235, len = .40;
      O.use(s < 0 ? C.satin : M.paint).grid(lo ? 5 : 12, lo ? 1 : 3, (u, v, o) => o.set(A[0] + .030 * Math.sin(u * 6.5 + 1) * u, y1 - h * (.5 + (v - .5) * (1 - u)) - .035 * u * u, A[2] + .045 + len * u), [1, 0, 0], { two: true });
      O.use(s < 0 ? M.paint : C.satin).grid(lo ? 3 : 6, 1, (u, v, o) => o.set(A[0] + .030 * Math.sin(u * .45 * 6.5 + 1) * u * .45 + .002 * s, y1 - h * (.5 + (v - .5) * .42 * (1 - u)) - .035 * (u * .45) ** 2, A[2] + .050 + len * .45 * u), [s, 0, 0]); }); }
}

// belted in, helmet on, both hands on the wheel
function driver(P, O, both, lo) {
  const X = -.31, limb = (g, p, r, m, rad) => g.use(m).tube(p.map(q => [X + q[0], q[1], q[2]]), r, { seg: lo ? 7 : 12, f: .09, bend: 6, rad });
  const spine = [[.180, .110, .140, .100], [.260, .165, .160, .112], [.400, .205, .158, .108], [.540, .235, .176, .116], [.650, .262, .190, .108], [.715, .280, .172, .088], [.755, .288, .100, .070], [.780, .290, .062, .058]]; // y, z, half width, half depth
  O.use(C.suit).grid(lo ? 10 : 22, lo ? 7 : 14, (u, v, o) => { const q = v * (spine.length - 1), i = Math.min(spine.length - 2, Math.floor(q)), f = q - i, s = f * f * (3 - 2 * f), L = k => spine[i][k] + (spine[i + 1][k] - spine[i][k]) * (k > 1 ? s : f), a = u * 6.2832, c = Math.cos(a), n = Math.sin(a); o.set(X + L(2) * Math.sign(c) * Math.abs(c) ** .8, L(0), L(1) + L(3) * Math.sign(n) * Math.abs(n) ** .8); }, (p, n) => n.set(p.x - X, 0, p.z - .21).normalize());
  O.use(C.suitLt).rbox(X, .610, .132, .060, .040, .012, .004);
  for (const s of [-1, 1]) {
    limb(O, [[s * .150, .668, .282], [s * .215, .640, .250], [s * .262, .470, .075], [s * .205, .505, -.055], [s * .163, .545, -.140]], .056, C.suit, t => 1.02 - .42 * t); limb(O, [[s * .232, .560, .165], [s * .258, .490, .092]], .0565, C.suitLt, t => .95 - .12 * t);
    O.at([X + s * .160, .553, -.152], [-.44, 0, s * -.25], g => { g.use(C.glove).rbox(0, 0, .010, .058, .084, .062, .022); for (let i = 0; i < (lo ? 0 : 4); i++) g.rbox(-s * .018, .027 - i * .019, -.022, .058, .017, .036, .008); });
    limb(O, [[s * .080, .235, .130], [s * .105, .285, -.020], [s * .125, .345, -.250], [s * .115, .180, -.420], [s * .105, .030, -.515]], .082, C.suit, t => 1.02 - .42 * t); O.use(C.suitLt).at([X + s * .125, .352, -.262], [-.5, 0, 0], g => g.rbox(0, .018, 0, .104, .070, .100, .030));
    O.at([X + s * .105, .010, -.560], [-.55, 0, 0], g => { g.use(C.glove).rbox(0, .010, -.030, .084, .070, .230, .026); g.use(M.rubber).rbox(0, -.028, -.030, .086, .014, .236, .005); });
    // harness over the chest
    for (const [a, b] of [[[s * .105, .752, .262], [s * .092, .690, .160]], [[s * .092, .690, .160], [s * .078, .560, .117]], [[s * .078, .560, .117], [s * .055, .400, .088]], [[s * .055, .400, .088], [s * .020, .300, .050]]]) O.use(C.belt).bar([X + a[0], a[1], a[2]], [X + b[0], b[1], b[2]], .006, .046, .001, [1, 0, 0]); O.bar([X + s * .172, .240, .130], [X + s * .020, .300, .070], .006, .044, .001, [0, 1, .5]);
  }
  O.use(M.zinc).at([X, .306, .044], [1.2, 0, 0], g => g.cyl(.030, .016, 14)); O.use(C.glove).at([X, .778, .286], null, g => g.lathe([[.115, -.034], [.122, -.010], [.112, .022], [.080, .030]], lo ? 12 : 22));
  // helmet: shell, chin bar, visor, peak and a stripe in the car's colour
  const c = v3(X, .912, .272), sh = (yaw, pit, k = 1, o) => { const cp = Math.cos(pit), jaw = pit < 0 ? 1 - .16 * Math.sin(-pit) ** 2 : 1; return o.set(c.x + .122 * k * cp * Math.sin(yaw) * jaw, c.y + .142 * k * Math.sin(pit), c.z - .148 * k * cp * Math.cos(yaw) * (Math.cos(yaw) > 0 && pit < -.1 ? 1 + .12 * Math.sin(-pit - .1) : 1)); }, out = (p, n) => n.copy(p).sub(c).normalize();
  P.use(C.helmet).grid(lo ? 16 : 34, lo ? 9 : 18, (u, v, o) => sh(u * 6.2832, -1.05 + v * 2.62, 1, o), out); P.use(M.paint).grid(2, lo ? 9 : 18, (u, v, o) => { const a = .55 + v * 2.4, w = (u - .5) * .060; o.set(c.x + w, c.y + .1435 * Math.sin(a), c.z - .1495 * Math.cos(a)); }, out);
  O.use(C.visor).grid(lo ? 8 : 18, lo ? 3 : 6, (u, v, o) => sh((u - .5) * 2.5, -.20 + v * .60, 1.022, o), out); O.use(C.satin).grid(lo ? 8 : 18, 1, (u, v, o) => { sh((u - .5) * 1.7, .44, 1.02, o); o.z -= v * .050 * Math.cos((u - .5) * 1.7); o.y += v * .008; }, [0, 1, 0], { two: true });
  if (!lo) for (let i = 0; i < 5; i++) O.use(M.voidBlack).at([c.x - .030 + i * .015, c.y - .088, c.z - .1455], [.35, 0, 0], g => g.rbox(0, 0, 0, .006, .022, .004, .001));
}
