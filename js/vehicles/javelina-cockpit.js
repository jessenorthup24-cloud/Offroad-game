// Javelina controls: braced handlebar on the steering post, lock-on grips, thumb throttle, brake levers, switch blocks, shell hand guards, dash pod with two dials and a screen.
import { C, K, M, B, v3, THREE, DIAL, RAKE, WHEEL_C, onPost, cable, X8 } from './javelina-parts.js';
import { LEV } from './javelina-chassis.js';
import { dialFace } from './gila-interior.js';

const BAR = [[.418, .8698, -.2306], [.300, .855, -.265], [.105, .800, -.340]], GD = [.12, .015, .035];
export function buildInterior(O, D) {
  const lo = O.detail < .7, D0 = O.detail; if (!lo) O.detail = .82; build(O, D, lo); O.detail = D0;
}
function build(O, D, lo) {
  const gl = Math.hypot(...GD), gd = GD.map(v => v / gl), on = (x, d = 0) => { const t = (x - .300) / .12; return [x, .855 + .015 * t, -.265 + .035 * t + d]; };
  O.rigid(B.WHEEL, () => {
    O.use(C.black).tube([...BAR.map(p => [-p[0], p[1], p[2]]), ...BAR.slice().reverse()], .0118, { seg: 10, f: .05, bend: 5 }); O.tube([[-.190, .824, -.307], [.190, .824, -.307]], .0062, { seg: 8 });
    O.use(C.alu); for (const x of [-.034, .034]) O.at([x, .7925, -.3435], [RAKE, 0, 0], g => { g.rbox(0, -.012, 0, .024, .046, .040, .006); g.rbox(0, .015, 0, .024, .016, .040, .005); if (!lo) for (const z of [-.014, .014]) g.bolt([0, .0225, z], [0, 1, 0], .0042); }); O.at(onPost(.024), [RAKE, 0, 0], g => g.rbox(0, 0, 0, .110, .016, .050, .005));
    O.use(C.poly).at([0, .828, -.310], null, g => g.lathe([[0, -.080], [.018, -.080], [.022, -.074], [.022, .074], [.018, .080], [0, .080]], lo ? 8 : 16, { axis: 'x' }));
    for (const s of [-1, 1]) {
      // grip: ribbed rubber with alloy lock rings
      const at = x => { const p = on(x); return [s * p[0], p[1], p[2]]; }; O.use(C.rubber).tube([at(.292), at(.412)], .0160, { seg: 12 }); if (!lo) for (let k = 0; k < 12; k++) O.tube([at(.300 + k * .0090), at(.3035 + k * .0090)], .0174, { seg: 12, caps: true }); O.use(C.bronze); O.tube([at(.286), at(.293)], .0190, { seg: 14 }); O.tube([at(.411), at(.418)], .0190, { seg: 14 });
      // perch, reservoir and lever
      const lv = s > 0 ? K.levR : K.levL, pv = LEV.right; O.use(C.black).tube([at(.250), at(.274)], .0185, { seg: 12 }); O.hexa(X8(s * .262 - .013, s * .262 + .013, .840, .862, -.322, -.278), .003); O.use(M.zinc).at([s * pv.x, pv.y, pv.z], null, g => g.cyl(.0052, .030, 8));
      if (s > 0) { O.use(C.black).at([.225, .872, -.302], [0, -.42, 0], g => { g.rbox(0, 0, 0, .062, .030, .044, .006); g.use(C.polyLt).rbox(0, .0175, 0, .066, .006, .048, .002); if (!lo) for (const x of [-.022, .022]) g.use(M.zinc).at([x, .021, 0], null, q => q.cyl(.0035, .003, 6)); }); }
      else { O.use(C.black).at([-.238, .842, -.276], [0, .42, 0], g => { g.rbox(0, 0, 0, .040, .046, .050, .008); for (const [y, m] of [[.012, C.red], [-.004, C.polyLt], [-.016, C.light]]) g.use(m).rbox(.004, y, .027, .014, .009, .008, .002); }); }
      O.rigid(lv, () => O.use(C.bare).tube([[s * pv.x, pv.y, pv.z], [s * .286, .857, -.322], [s * .330, .861, -.318], [s * .400, .869, -.300], [s * .412, .871, -.292]], .0058, { seg: 8, f: .02, rad: t => 1.15 - .25 * t + (t > .97 ? .35 : 0) }));
      // hand guard: backbone and a moulded shell in front of the fingers
      O.use(C.alu).tube([at(.416), [s * .446, .872, -.262], [s * .440, .868, -.345], [s * .330, .850, -.390], [s * .200, .826, -.345], [s * .175, .8215, -.311]], .0062, { seg: 8, f: .05 });
    }
    // throttle housing
    O.use(C.black).at([.276, .850, -.268], [0, -.28, 0], g => { g.rbox(0, -.004, -.004, .026, .046, .052, .007); g.use(C.polyLt).rbox(0, .020, -.004, .022, .004, .040, .001); });
  });
  O.rigid(K.thumb, () => { O.use(C.bare).tube([[.272, .834, -.262], [.290, .832, -.236], [.312, .834, -.222]], .0052, { seg: 7, f: .015 }); O.use(C.rubber).at([.315, .836, -.221], [0, -.3, 0], g => g.rbox(0, 0, 0, .034, .017, .009, .003)); });
  // cables and lines: slack loops from the bars down behind the pod
  const loop = (a, b, r, m, k = .5) => O.blend(B.WHEEL, 0, null, r, () => O.use(m).tube([a, [a[0] * .92, a[1] + .025, a[2] - .060], [a[0] * .55, (a[1] + b[1]) / 2 + .055, Math.min(a[2], b[2]) - .040], b], r, { seg: 6, f: .07, bend: 6, w: t => t * t * (3 - 2 * t) }));
  loop([.268, .842, -.300], [.070, .610, -.455], .0036, C.hose); loop([.215, .868, -.325], [.050, .600, -.470], .0034, M.zinc); loop([-.262, .848, -.322], [-.050, .600, -.470], .0036, C.hose); loop([-.236, .826, -.300], [-.075, .605, -.455], .0046, C.hose);
  // dash pod: one moulded housing leaning at the rider, visor over the dials
  O.at([0, .742, -.428], [DIAL.tilt, 0, 0], g => { // local z = towards the rider's eyes, y = up the face
    const out = [[-.108, -.076], [.108, -.076], [.140, -.034], [.140, .044], [.104, .080], [-.104, .080], [-.140, .044], [-.140, -.034]].map(p => [...p, { c: .022, r: .007, d: .062 }]), rim = x => out.map(p => [p[0] * x, p[1] * x, { c: .020, r: .004, d: .010 }]);
    g.use(C.poly).panel(out, (x, y, o) => o.set(x, y, .010), { hint: [0, 0, 1], holes: [rim(.835)], step: .05, maxLen: .1 }); g.use(C.polyLt).panel(rim(.90), (x, y, o) => o.set(x, y, -.002), { hint: [0, 0, 1], step: .3, maxLen: .4, k: 1 });
    g.use(C.poly).hexa([[-.122, .060, .006], [.122, .060, .006], [-.100, .080, .006], [.100, .080, .006], [-.114, .070, .040], [.114, .070, .040], [-.096, .082, .036], [.096, .082, .036]], .004); });
  O.use(C.poly).hexa([[-.090, .640, -.470], [.090, .640, -.470], [-.078, .725, -.462], [.078, .725, -.462], [-.104, .640, -.400], [.104, .640, -.400], [-.090, .700, -.410], [.090, .700, -.410]], .016);
  dialFace(D, DIAL.tilt, DIAL.rpm, 10, 1, .5, 8.6, .0085); dialFace(D, DIAL.tilt, DIAL.spd, 160, 40, 10, 999, .0080);
  for (const [b, c] of [[B.NRPM, DIAL.rpm], [B.NSPD, DIAL.spd]]) O.rigid(b, () => O.at(c, [DIAL.tilt, 0, 0], g => { g.use(M.needle).hexa([[-.0015, -.010, .003], [.0015, -.010, .003], [-.0006, .041, .003], [.0006, .041, .003], [-.0015, -.010, .0042], [.0015, -.010, .0042], [-.0006, .041, .0042], [.0006, .041, .0042]], 0); g.use(C.black).at([0, 0, .004], null, q => q.cyl(.006, .005, 12, { axis: 'z' })); }));
  // 4WD and range switches, ignition key
  if (!lo) O.at([0, .742, -.428], [DIAL.tilt, 0, 0], g => { g.push(new THREE.Matrix4().makeTranslation(0, -.014, -.010)); for (const [x, m] of [[-.030, C.red], [0, C.polyLt], [.030, C.polyLt]]) { g.use(C.black).rbox(x, -.040, .011, .020, .014, .008, .002); g.use(m).rbox(x, -.040, .016, .013, .008, .005, .0015); } g.use(M.zinc).at([0, .050, .010], null, q => { q.cyl(.010, .008, 12, { axis: 'z' }); q.rbox(0, 0, .012, .004, .012, .016, .001); }); g.pop(); });
}
