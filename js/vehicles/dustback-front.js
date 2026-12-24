// Dustback front end: channel-steel winch beam, heavy tubular bullbar, driving-light pair, whip aerials, rock sliders.
import { v3 } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { hook } from '../truck-body.js';
import { X, strokes } from './dustback-parts.js';

export function bullbar(O, L, W, sym, lo) {
  // --- beam: folded channel, straight across the winch, swept back at the ends
  O.use(X.bar); const zf = -2.555;
  O.hexa([[-.44, -.075, zf + .025], [.44, -.075, zf + .025], [-.44, .110, zf], [.44, .110, zf], [-.44, -.075, zf + .050], [.44, -.075, zf + .050], [-.44, .110, zf + .030], [.44, .110, zf + .030]], .005);
  O.hexa([[-.44, .098, zf + .004], [.44, .098, zf + .004], [-.44, .110, zf + .004], [.44, .110, zf + .004], [-.44, .098, -2.27], [.44, .098, -2.27], [-.44, .110, -2.27], [.44, .110, -2.27]], .003);
  O.hexa([[-.44, -.150, -2.42], [.44, -.150, -2.42], [-.44, -.075, zf + .025], [.44, -.075, zf + .025], [-.44, -.150, -2.40], [.44, -.150, -2.40], [-.44, -.075, zf + .05], [.44, -.075, zf + .05]], .004);
  sym(() => {
    O.use(X.bar).hexa([[.442, -.075, zf + .025], [.835, -.020, -2.335], [.442, .110, zf], [.845, .110, -2.320], [.442, -.075, -2.30], [.835, -.020, -2.235], [.442, .110, -2.30], [.845, .110, -2.225]], .006);
    O.hexa([[.442, -.150, -2.42], [.790, -.075, -2.310], [.442, -.075, zf + .025], [.835, -.020, -2.335], [.442, -.150, -2.30], [.790, -.075, -2.24], [.442, -.075, -2.30], [.835, -.020, -2.24]], .005);
    // chassis horn, bolted flange
    O.use(M.frame).rbox(.40, -.045, -2.33, .062, .11, .18, .004); O.use(X.bar).rbox(.40, .005, -2.262, .14, .20, .012, .003); for (const a of [-.05, .05]) for (const b of [-.06, .07]) O.bolt([.40 + a, .005 + b, -2.268], [0, 0, -1], .007);
    // recovery eye cut from plate with a bow shackle
    O.use(X.bar).hexa([[.352, -.085, -2.64], [.380, -.085, -2.64], [.352, -.005, -2.635], [.380, -.005, -2.635], [.352, -.11, -2.50], [.380, -.11, -2.50], [.352, .045, -2.52], [.380, .045, -2.52]], .007);
    O.use(M.shackle).at([.366, -.050, -2.615], [.30, 0, 0], g => { g.tube([[-.026, .0, 0], [-.030, -.045, 0], [-.034, -.090, 0], [0, -.118, 0], [.034, -.090, 0], [.030, -.045, 0], [.026, 0, 0]], .0095, { seg: 8, f: .03 }); g.use(M.zinc).cyl(.010, .084, 10, { axis: 'x', wear: 1 }); g.at([.042, 0, 0], null, q => q.cyl(.016, .008, 12, { axis: 'x' })); });
    // --- tubular bar: outer loop passing under the lamps, centre upright, brace to the chassis
    O.use(X.bar).tube([[.800, .105, -2.325], [.800, .275, -2.345], [.735, .322, -2.400], [.335, .322, -2.505]], .0285, { seg: lo ? 8 : 14, f: .075 });
    O.at([.800, .113, -2.325], null, g => g.cyl(.046, .012, 14, { wear: 1 })); O.at([.335, .118, -2.505], null, g => g.cyl(.046, .012, 14, { wear: 1 }));
    O.tube([[.335, .52, -2.495], [.350, .36, -2.32], [.365, .12, -2.27]], .018, { seg: 8, f: .08 });
    for (const [x, z] of [[.335, -2.505], [.800, -2.325]]) for (const a of [-.032, .032]) O.bolt([x + a, .119, z + .01], [0, 1, 0], .006);
    // driving lights: pressed steel shells with a rolled rim, guarded low in the centre
    O.at([.158, .216, -2.515], [-Math.PI / 2, 0, 0], g => { g.use(M.blackPoly).lathe([[0, -.075], [.040, -.070], [.074, -.040], [.090, .0], [.094, .010], [.094, .020], [.088, .024], [.085, .018]], lo ? 16 : 30, { crease: 40, wear: .5 }); g.use(M.chrome).lathe([[.085, .014], [.070, -.010], [.040, -.030], [.0, -.036]], lo ? 14 : 26, { crease: 60 }); g.use(M.blackPoly).lathe([[.026, .012], [.020, .018], [0, .020]], 12); g.rbox(0, .014, 0, .168, .004, .006, .001); });
    L.at([.158, .216, -2.515], [-Math.PI / 2, 0, 0], g => g.use(M.lampFog).lathe([[.054, -.016], [.040, -.012], [.026, -.010]], lo ? 12 : 20, { crease: 80 }));
    W.at([.158, .216, -2.515], [-Math.PI / 2, 0, 0], g => g.use(M.lensClear).lathe([[.086, .017], [.060, .026], [.030, .030], [0, .031]], lo ? 14 : 24, { crease: 80 }));
    O.use(M.blackSteel).rbox(.158, .116, -2.49, .06, .014, .05, .003); O.use(M.hose).tube([[.158, .19, -2.44], [.20, .15, -2.40], [.24, .11, -2.36]], .005, { seg: 5, f: .03 });
    // rock slider: square tube with a kicked-out step
    O.use(X.bar).tube([[.60, -.135, -.93], [.845, -.115, -.86], [.845, -.115, .50], [.60, -.135, .60]], .024, { seg: 10, f: .06 }); for (const z of [-.70, -.05, .42]) O.bar([.45, -.075, z], [.835, -.112, z], .036, .036, .004); O.use(X.floor).rbox(.845, -.0885, -.20, .042, .006, 1.05, .002);
  });
  O.use(X.bar).tube([[-.335, .11, -2.505], [-.335, .655, -2.488], [-.270, .712, -2.478], [.270, .712, -2.478], [.335, .655, -2.488], [.335, .11, -2.505]], .0285, { seg: lo ? 8 : 14, f: .085 }); O.tube([[-.335, .322, -2.503], [.335, .322, -2.503]], .0235, { seg: 10 });
  // --- winch in the channel: drum with laid rope, motor, gearbox; hawse plate and stowed hook in front
  O.at([0, .020, -2.415], null, g => {
    g.use(M.rope).lathe(Array.from({ length: lo ? 9 : 29 }, (_, i) => { const t = i / (lo ? 8 : 28); return [.046 + (lo ? 0 : .0035 * Math.abs(Math.sin(t * Math.PI * 14))), -.105 + .21 * t]; }), lo ? 8 : 16, { axis: 'x', crease: 80 });
    g.use(M.blackPoly); g.at([-.165, 0, 0], null, q => q.cyl(.058, .11, 16, { axis: 'x' })); g.at([.175, 0, 0], null, q => q.cyl(.062, .13, 16, { axis: 'x' })); g.use(M.zinc); for (const y of [-.052, .052]) g.tube([[-.22, y, .045], [.24, y, .045]], .007, { seg: 6 });
  });
  O.use(X.extr).at([0, .018, zf - .006], null, g => g.at([0, 0, 0], [0, Math.PI, 0], q => q.prism([[-.135, -.036], [.135, -.036], [.135, .036], [-.135, .036]], .016, { r: .006, c: .014, holes: [[[-.085, -.012], [.085, -.012], [.085, .012], [-.085, .012]].map(p => [...p, { r: .006, d: .016, c: .011 }])] }))); O.use(M.voidBlack).rbox(0, .018, zf + .018, .17, .024, .004, 0);
  O.rigid(BONE.HOOK, () => { O.use(M.rope).tube([[0, .018, zf], [0, .017, zf - .035], [.03, .004, zf - .044], [.16, -.018, zf - .034], [.300, -.030, zf - .050]], .0052, { seg: 6, f: .03 }); hook(O, [.345, -.036, zf - .058], [0, 0, Math.PI / 2], .85); });
  // number plate on the beam
  O.at([-.640, .040, -2.447], [0, .531, 0], g => { g.use(M.plate).rbox(0, 0, 0, .27, .064, .004, .001); g.at([0, 0, -.0026], [0, Math.PI, 0], q => strokes(q.use(X.plateInk), 'HT 402', 0, 0, .042)); });
  // --- whip aerials on both corners of the hoop; the tips follow BONE.ANT
  for (const s of [-1, 1]) {
    const A = [s * .312, .705, -2.482]; O.use(M.blackSteel).at(A, null, g => g.lathe([[.030, -.026], [.034, -.018], [.034, .012], [.018, .018], [.012, .034], [0, .036]], 12));
    if (!lo) O.use(M.zinc).at([A[0], A[1] + .034, A[2]], null, g => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40; p.push([.0095 * Math.cos(t * 40), t * .07, .0095 * Math.sin(t * 40)]); } g.tube(p, .0024, { seg: 4, f: 0 }); }); else O.use(M.zinc).at([A[0], A[1] + .07, A[2]], null, g => g.cyl(.010, .07, 6));
    const H = s < 0 ? 1.62 : 1.38, n = lo ? 6 : 12; O.blend(0, BONE.ANT, (x, y) => Math.min(1, Math.max(0, (y - A[1] - .10) / H)) ** 1.8 * .75, 0, () => { O.use(M.blackPoly).tube(Array.from({ length: n + 1 }, (_, i) => [A[0], A[1] + .10 + H * i / n, A[2] + .03 * (i / n) ** 2]), .0040, { seg: 5, f: 0, rad: t => 1.2 - .6 * t }); });
  }
}
