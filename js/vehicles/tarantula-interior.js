// Tarantula cockpit: bare floor, one slim alloy dash with two dials and a tablet, two suspension seats, levers in the middle.
import { mat } from '../truck-geo.js';
import { M } from '../truck-parts.js';
import { C } from './tarantula-parts.js';
import { BONE as B } from '../truck-parts.js';
import { dialFace, steeringWheel, seats } from './gila-interior.js';

export const WHEEL_C = [-.31, .520, -.160], WHEEL_TILT = -.44, DIAL = { rpm: [-.374, .602, -.392], spd: [-.246, .602, -.392], tilt: -.50 };
const floor = mat('#8d8e8a', .50, .9, { wear: .5, k: 3, mud: .8 });

export function buildInterior(O, D) {
  const lo = O.detail < .7;
  O.use(floor).rbox(0, -.092, -.02, 1.02, .006, 1.20, .002); O.hexa([[-.36, -.09, -.640], [.36, -.09, -.640], [-.36, .20, -.720], [.36, .20, -.720], [-.36, -.09, -.634], [.36, -.09, -.634], [-.36, .20, -.714], [.36, .20, -.714]], 0); O.use(C.satin).rbox(0, .010, -.05, .150, .20, .94, .030); O.rbox(0, .330, -.725, .70, .26, .008, .002);
  if (!lo) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) O.use(C.rawDk).rbox(s * .31 - .12 + i * .06, -.087, -.25, .016, .005, .38, .001);
  // dash
  O.use(C.carbon).panel([[-.585, .440], [.585, .440], [.585, .515], [-.585, .515]].map(p => [...p, { c: .02, r: .008, d: .020 }]), (x, y, o) => o.set(x, y, -.418 - .10 * (y - .44)), { hint: [0, 0, 1], step: .3, maxLen: .4 }); O.use(C.satin).rbox(0, .518, -.470, 1.10, .010, .110, .003);
  O.at([-.31, .602, -.396], [DIAL.tilt, 0, 0], g => { g.use(C.satin).rbox(0, .002, -.045, .275, .140, .080, .022); for (const x of [-.064, .064]) g.at([x, 0, 0], null, q => q.use(C.raw).lathe([[.0575, -.004], [.0575, .008], [.054, .011], [.050, .003]], 28, { axis: 'z', wear: 1 })); });
  dialFace(D, DIAL.tilt, DIAL.rpm, 8, 1, .5, 6.4, .0095); dialFace(D, DIAL.tilt, DIAL.spd, 160, 40, 10, 999, .0080);
  for (const [b, c] of [[B.NRPM, DIAL.rpm], [B.NSPD, DIAL.spd]]) O.rigid(b, () => O.at(c, [DIAL.tilt, 0, 0], g => { g.use(M.needle).hexa([[-.0015, -.010, .003], [.0015, -.010, .003], [-.0006, .041, .003], [.0006, .041, .003], [-.0015, -.010, .0042], [.0015, -.010, .0042], [-.0006, .041, .0042], [.0006, .041, .0042]], 0); g.use(C.satin).at([0, 0, .004], null, q => q.cyl(.006, .005, 12, { axis: 'z' })); }));
  const quad = (p, r, x0, y0, x1, y1, z, u0, v0, u1, v1) => D.at(p, r, g => g.quad(g.vert(x0, y0, z, 0, 0, 1, u0, v0), g.vert(x1, y0, z, 0, 0, 1, u1, v0), g.vert(x1, y1, z, 0, 0, 1, u1, v1), g.vert(x0, y1, z, 0, 0, 1, u0, v1)));
  const TP = [.070, .618, -.430], TR = [-.22, -.18, 0]; O.at(TP, TR, g => { g.use(C.satin).rbox(0, 0, 0, .226, .130, .018, .008); }); quad(TP, TR, -.102, -.052, .102, .052, .0095, .5, .02, 1, .52); O.use(C.satin).tube([[.070, .510, -.470], [.070, .600, -.440]], .012, { seg: 8 });
  // row of covered toggles, passenger grab handle
  if (!lo) for (let i = 0; i < 6; i++) O.at([.225 + i * .055, .478, -.421], null, g => { g.use(M.zinc).lathe([[.009, 0], [.009, .004], [.006, .005]], 8, { axis: 'z' }); g.tube([[0, 0, .003], [0, .006, .020]], .0028, { seg: 6 }); g.use(i & 1 ? C.belt : C.satin).rbox(0, .016, .008, .018, .010, .016, .002); });
  O.use(C.satin).tube([[-.31, .400, -.560], [-.31, .500, -.205]], .024, { seg: 12 }); steeringWheel(O, lo, WHEEL_C, WHEEL_TILT);
  O.at([0, -.090, 0], null, () => seats(O, lo, C.cloth, .31));
  // shifter gate and twin transfer levers, rear-steer lever, cutting brakes
  O.at([0, .110, -.14], null, g => { g.use(C.rawDk).rbox(0, 0, 0, .120, .008, .260, .002); g.use(C.raw).tube([[.020, .0, .02], [.018, .170, .035], [.008, .270, .060]], .0085, { seg: 8, f: .05 }); g.use(C.belt).at([.008, .285, .064], null, q => q.lathe([[.010, -.020], [.021, -.008], [.0245, .006], [.018, .021], [0, .026]], 14)); for (const x of [-.036, -.012]) { g.use(C.raw).tube([[x, 0, -.06], [x * 1.1, .150, -.075]], .006, { seg: 7 }); g.use(C.satin).at([x * 1.1, .160, -.076], null, q => q.cyl(.0125, .034, 10)); } for (const x of [-.030, .030]) { g.use(C.raw).tube([[x, .0, .110], [x, .135, .050]], .007, { seg: 7 }); g.use(M.rubber).tube([[x, .100, .066], [x, .150, .043]], .011, { seg: 8 }); } });
  for (const [x, w, y] of [[-.395, .070, .070], [-.225, .046, .055]]) { O.use(C.raw).at([x, y, -.580], [-.55, 0, 0], g => g.rbox(0, 0, 0, w, .080, .006, .002)); O.tube([[x, y, -.586], [x, y + .10, -.640], [x, y + .20, -.690]], .006, { seg: 6, f: .05 }); }
}
