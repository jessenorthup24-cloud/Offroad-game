// Jackrabbit power unit: 749 cc water-cooled parallel twin, dry clutch-side cover right, generator left, two headers into one can on the right.
import { v3 } from '../truck-geo.js'; import { M } from '../truck-parts.js';
import { C, beam, skin, screw, bead, button, CSP } from './jackrabbit-parts.js';
const TAU = Math.PI * 2;
// plate or solid cut from a side-view outline [z,y,{c,r}], outer face at x looking to +X (mirror with g.both), th thick
export const plate = (g, pts, x, th, o = {}) => g.at([x, 0, 0], [0, Math.PI / 2, 0], q => q.prism(pts.map(p => [-p[0], p[1], ...(p[2] ? [p[2]] : [])]), th, { ...o, holes: (o.holes || []).map(h => h.map(p => [-p[0], p[1], ...(p[2] ? [p[2]] : [])])) }));
export const circle = (z, y, r, n, o) => Array.from({ length: n }, (_, i) => [z + r * Math.cos(i / n * TAU), y + r * Math.sin(i / n * TAU), { c: 0, ...o }]);
export const LEAN = -.14, CRANK = [.100, -.075];
// crankcase side view, seen from the side: [z,y]
const CASE = [[-.158, .035], [-.166, .110], [-.146, .172], [-.020, .186], [.060, .176], [.128, .146], [.142, .070], [.118, -.018], [.060, -.046], [-.105, -.050], [-.146, -.020]];

export function buildEngine(O) { const lo = O.detail < .7;
  // cases: one block, joint flange on the crank line, ribs, sump with drain plug
  plate(O.use(C.engine), CASE.map(p => [...p, { c: .022 }]), .112, .224, { r: .008, step: .06 });
  O.use(C.engine).rbox(0, .104, -.012, .2300, .010, .318, .003); O.rbox(0, -.052, -.030, .150, .022, .170, .008); if (!lo) { screw(O, [.04, -.064, -.05], [0, -1, 0], .008); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) O.use(C.engine).rbox(s * .1135, .010, -.118 + i * .034, .006, .070, .004, .001); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) screw(O, [s * .1115, .109, -.150 + i * .042], [0, 1, 0], .0042); }
  // barrels, head, cam cover, all leaning forward
  O.at([0, CRANK[0], CRANK[1]], [LEAN, 0, 0], g => {
    g.use(C.barrel).rbox(0, .130, 0, .206, .106, .134, .014); if (!lo) for (let i = 0; i < 5; i++) g.rbox(0, .098 + i * .0165, 0, .216, .0046, .144, .0015);
    g.use(C.alloy).rbox(0, .186, 0, .214, .006, .142, .002); g.use(C.engine).rbox(0, .226, 0, .208, .074, .138, .010); g.use(C.alloy).rbox(0, .2655, 0, .204, .005, .140, .001);
    g.use(C.headCov); beam(g, [[-.102, .293, 0, .132, .050], [-.094, .295, 0, .138, .056], [.094, .295, 0, .138, .056], [.102, .293, 0, .132, .050]], { r: .020, k: 3, bev: 0 });
    if (!lo) { for (const x of [-.052, .052]) { g.use(C.headCov).rbox(x, .325, 0, .050, .010, .092, .004); g.use(C.cover1).at([x, .331, 0], null, q => q.lathe([[.014, 0], [.014, .016], [.010, .020], [0, .020]], 12)); g.use(C.hose).tube([[x, .348, 0], [x, .364, .008], [x * .7, .366, .050], [x * .4, .345, .085]], .0045, { seg: 6, f: .02 }); }
      for (const x of [-.086, 0, .086]) for (const z of [-.060, .060]) screw(g, [x, .319, z], [0, 1, 0], .0052);
      for (const s of [-1, 1]) { g.use(C.engine).at([s * .104, .232, 0], [0, 0, 0], q => q.lathe([[0, 0], [.026, 0], [.026, .004], [.022, .006]].map(([r, h]) => [r, h * s]), 14, { axis: 'x' })); for (const z of [-.052, .052]) screw(g, [s * .104, .245, z], [s, 0, 0], .0056); } }
    g.use(C.engine); for (const x of [-.058, .058]) { g.at([x, .222, -.069], [0, 0, 0], q => q.lathe([[.033, 0], [.033, -.012], [.024, -.014]].reverse(), lo ? 8 : 16, { axis: 'z' })); if (!lo) for (const s of [-1, 1]) screw(g, [x + s * .027, .222 + s * .010, -.082], [0, 0, -1], .0050); }
  });
  // intake: two throttle bodies between head and airbox, linkage, injectors, fuel rail
  for (const x of [-.052, .052]) { O.use(C.hose).tube([[x, .366, -.048], [x, .384, -.026]], .029, { seg: 12 }); O.use(C.engine).tube([[x, .382, -.030], [x, .408, .010]], .0265, { seg: 12 }); O.use(C.hose).tube([[x, .404, .004], [x, .425, .046]], .030, { seg: 12 }); if (!lo) { O.use(C.zinc).at([x, .394, -.010], [.55, 0, 0], g => { g.lathe([[.0295, -.004], [.0295, .004]], 14, { axis: 'z' }); }); O.use(C.billet).rbox(x, .432, -.020, .016, .040, .016, .003); O.use(C.brassy || M.brass).tube([[x, .418, -.028], [x, .440, -.016]], .006, { seg: 7 }); } }
  if (!lo) { O.use(C.zinc).tube([[-.082, .446, -.012], [.082, .446, -.012]], .0065, { seg: 8 }); O.use(C.billet).at([.094, .392, -.010], null, g => g.lathe([[.006, 0], [.022, .001], [.022, .005], [.006, .006]], 14, { axis: 'x' })); }
  // starter motor across the back of the barrels, breather, oil cooler lines
  O.use(C.cover).at([0, .208, .040], null, g => g.lathe([[0, -.088], [.026, -.086], [.030, -.080], [.030, .058], [.022, .064], [.018, .080], [0, .081]], lo ? 10 : 18, { axis: 'x', crease: 32, wear: .4 })); if (!lo) O.use(C.hose).tube([[-.03, .320, -.030], [-.03, .335, .030], [-.02, .36, .068]], .009, { seg: 7, f: .02 });
  right(O, lo); left(O, lo);
}
function boltRing(O, z, y, r, n, x, s, a0 = 0, k = .0044) { if (O.detail < .7) return; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; screw(O, [x, y + r * Math.sin(a), z + r * Math.cos(a)], [s, 0, 0], k); } }
// clutch side: big cover with a separate screwed cap, water pump low in front, oil filter cap, filler
function right(O, lo) { const n = lo ? 14 : 30;
  plate(O.use(C.cover), [[-.128, .052], [-.118, .142], [-.030, .172], [.074, .176], [.128, .120], [.124, .040], [.070, .000], [-.080, -.004]].map(p => [...p, { c: .030 }]), .140, .034, { r: .009, step: .05 });
  O.use(C.cover).at([0, .094, .044], null, g => g.lathe([[.070, .138], [.068, .150], [.060, .156]], n, { axis: 'x', crease: 25, wear: 1 })); O.use(C.billet).at([0, .094, .044], null, g => g.lathe([[.060, .156], [.059, .159], [.030, .161], [.026, .1585], [0, .1585]], n, { axis: 'x', crease: 25, wear: 1 }));
  if (!lo) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .4; O.use(C.cover).at([.1595, .094, .044], [a, 0, 0], g => g.rbox(0, .043, 0, .005, .024, .007, .002)); } boltRing(O, .044, .094, .0635, 6, .157, 1, .3);
  O.use(C.cover).at([0, .118, -.092], null, g => g.lathe([[.034, .138], [.033, .147], [.028, .150], [.010, .151], [.009, .148], [0, .148]], lo ? 10 : 20, { axis: 'x', crease: 30, wear: 1 }));
  O.use(C.engine).at([0, .030, -.098], null, g => g.lathe([[.038, .128], [.037, .152], [.030, .160], [.014, .163], [.012, .178], [0, .178]], lo ? 10 : 20, { axis: 'x', crease: 30, wear: .7 })); boltRing(O, -.098, .030, .033, 4, .1545, 1, .8, .0038);
  boltRing(O, .003, .088, .098, 9, .138, 1, .15, .0040); if (!lo) { O.use(C.gold).at([.140, .160, .098], null, g => g.lathe([[.012, 0], [.012, .006], [.009, .010], [0, .010]], 10, { axis: 'x', wear: 1 })); O.use(C.hose).tube([[.176, .030, -.098], [.190, .034, -.120], [.186, .100, -.196], [.165, .220, -.248], [.150, .338, -.268]], .0115, { seg: 8, f: .04 }); for (const [p, q] of [[[.188, .040, -.130], [.187, .052, -.142]], [[.153, .318, -.263], [.151, .330, -.266]]]) O.use(C.zinc).tube([p, q], .0132, { seg: 10 }); }
}
// generator side: round cover, sprocket case, gear shift shaft, clutch arm with its cable end
function left(O, lo) { const n = lo ? 14 : 30;
  plate(O.use(C.engine), [[-.150, .060], [-.138, .160], [-.010, .172], [.012, .100], [-.020, .020], [-.110, .012]].map(p => [...p, { c: .026 }]).map(p => p), -.108, .026, { r: .001, step: .05 });
  O.use(C.cover).at([0, .098, -.075], null, g => g.lathe([[.071, -.134], [.069, -.143], [.054, -.149], [.050, -.1475], [.020, -.149], [.018, -.146], [0, -.146]].map(p => p).reverse(), n, { axis: 'x', crease: 25, wear: 1 })); boltRing(O, -.075, .098, .0635, 6, -.1455, -1, .2);
  // open plastic guard round the small sprocket
  plate(O.use(C.black), circle(CSP[1], CSP[0], .056, lo ? 10 : 22, {}), -.099, .010, { r: .002, holes: lo ? [] : [0, 1, 2].map(i => { const a = i / 3 * TAU + .5; return circle(CSP[1] + .032 * Math.cos(a), CSP[0] + .032 * Math.sin(a), .0135, 9, {}); }) }); boltRing(O, CSP[1], CSP[0], .050, 3, -.1105, -1, 1.6, .0046);
  O.use(C.zinc).tube([[-.100, .022, .040], [-.140, .022, .040]], .0075, { seg: 8 }); O.use(C.billet).bar([-.124, .188, -.028], [-.150, .182, -.066], .008, .016, .002, [0, 1, 0]); O.use(C.engine).at([-.110, .176, -.028], null, g => g.lathe([[.014, -.02], [.014, .010], [.009, .014], [0, .014]], 10));
  if (!lo) for (const p of [[.150, .05], [.06, .11]]) O.use(C.hose).tube([[-.112, p[0], p[1]], [-.12, p[0] + .05, p[1] + .03], [-.09, p[0] + .16, .10]], .0036, { seg: 5, f: .03 });
}
// exhaust: swept headers past the front of the cases, collector over the clutch cover, mid-pipe, oval can under the side panel
export const CAN = [[.150, .372, .345, .050, .050], [.155, .390, .400, .080, .096], [.163, .428, .540, .088, .110], [.170, .466, .690, .088, .110], [.174, .490, .790, .080, .098], [.176, .498, .822, .062, .072]];
export function buildExhaust(O) { const lo = O.detail < .7, T = (m, p, r, f) => O.use(m).tube(p, r, { seg: 12, f, bend: 6 });
  const pr = [[.058, .310, -.172], [.060, .322, -.236], [.080, .245, -.258], [.118, .205, -.222], [.148, .212, -.120], [.150, .230, -.020], [.150, .240, .030]], pl = [[-.058, .310, -.172], [-.058, .322, -.232], [-.040, .190, -.262], [.050, .140, -.240], [.128, .150, -.190], [.166, .190, -.110], [.162, .214, -.030], [.150, .234, .030]];
  T(C.pipeHot, pr, .0195, .045); T(C.pipeHot, pl, .0195, .055); T(C.pipe, [[.150, .232, .010], [.150, .246, .060]], .030, .02); T(C.pipe, [[.150, .240, .040], [.147, .268, .130], [.141, .312, .235], [.146, .355, .310], [.150, .376, .360]], .0255, .07);
  if (!lo) { for (const x of [-.058, .058]) O.at([x, .312, -.180], null, g => g.use(C.zinc).lathe([[.022, -.012], [.031, -.010], [.031, 0], [.022, .002]], 12, { axis: 'z', crease: 30 })); for (const p of [pr, pl]) for (const i of [2, 3]) O.use(C.pipe).at(p[i], null, () => 0); bead(O, circle(0, 0, .0305, 14).map(([z, y]) => [.150 + z, .237, .018 + y * .9]).concat([[.1805, .237, .018]]), .0026); O.use(C.zinc).at([.1475, .366, .335], [-.38, 0, 0], g => { g.lathe([[.0285, -.012], [.031, -.011], [.031, .011], [.0285, .012]], 14, { axis: 'z' }); g.rbox(.034, 0, 0, .012, .016, .018, .002); }); }
  // can: brushed oval sleeve between two dark end caps, riveted bands, turned-down outlet with a spark screen
  O.use(C.can); beam(O, CAN.slice(1, 5), { r: .042, k: 4, bev: 0, spline: 3, caps: false, wear: 0 }); O.use(C.billet); beam(O, [CAN[0], [CAN[1][0], CAN[1][1], CAN[1][2], .082, .098], [.1562, .3955, .418, .083, .100]], { r: .040, k: 4, bev: 0, wear: .3 }); beam(O, [[.1735, .4865, .776, .083, .101], CAN[4].map((v, i) => i > 2 ? v + .003 : v), CAN[5]], { r: .040, k: 4, bev: 0, wear: .3 });
  O.at([.178, .500, .815], [-.30, .10, 0], g => { g.use(C.steel).lathe([[.021, 0], [.0245, .002], [.0245, .036], [.0225, .037], [.0215, .012]], lo ? 10 : 18, { axis: 'z', crease: 30 }); g.use(C.hole).lathe([[.0215, .012], [0, .0121]].reverse(), 12, { axis: 'z' }); });
  for (const t of [.12, .86]) { const a = CAN[1], b = CAN[4], c = a.map((v, i) => v + (b[i] - v) * t), d = a.map((v, i) => v + (b[i] - v) * (t + .028)); O.use(C.steel); c[3] = d[3] = .0905; c[4] = d[4] = .1125; if (t < .5) { c[3] = d[3] = .086; c[4] = d[4] = .1045; } else { c[3] = d[3] = .0895; c[4] = d[4] = .110; } if (!lo) beam(O, [c, d], { r: .043, k: 4, bev: 0, caps: false, wear: .5 }); }
  O.use(C.black).bar([.128, .520, .640], [.150, .505, .650], .006, .030, .002, [0, 0, 1]); screw(O, [.150, .512, .650], [.6, .8, 0], .006);
  // carbon guards: one over the mid-pipe where the boot rubs, one on the can
  O.use(C.carbon); skin(O, 8, 4, (u, v, o) => { const P = [[.150, .250, .040], [.147, .280, .135], [.141, .318, .235], [.146, .352, .305]], f = u * 3, i = Math.min(2, Math.floor(f)), t = f - i, a = (v - .5) * 2.3 + .25, r = .0325; o.set(P[i][0] + (P[i + 1][0] - P[i][0]) * t + r * Math.cos(a), P[i][1] + (P[i + 1][1] - P[i][1]) * t + r * Math.sin(a) * .92, P[i][2] + (P[i + 1][2] - P[i][2]) * t - r * Math.sin(a) * .36); }, .0016, [1, 0, 0]); button(O, [.182, .282, .110], [1, .2, 0], .006); button(O, [.176, .330, .240], [1, .2, 0], .006);
}
