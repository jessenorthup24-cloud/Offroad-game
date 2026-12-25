// Javelina running gear: welded tube frame, double A-arms at all four corners on long coilovers, driven half shafts with bellows, steering post with tie rods,
// V-twin with its belt drive under a ribbed cover, radiator and fan in the nose, one silencer over the rear drive. Rest pose = ride height.
import { ZF, ZR, HT, Y } from './javelina-spec.js';
import { C, K, S, HARD, M, B, v3, THREE, mirror, cable, X8, WHEEL_C, RAKE, onPost, PITD, pit, TIE } from './javelina-parts.js';

const LERP = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export function buildChassis(O) {
  const lo = O.detail < .7;
  const D = O.detail; if (!lo) O.detail = .71; // tubes and castings need fewer facets than the skin
  frame(O, lo); for (let i = 0; i < 4; i++) corner(O, i, lo); steering(O, lo); driveline(O, lo); engine(O, lo); cooling(O, lo); skids(O, lo); O.detail = D; shocks(O, lo); if (!lo) O.detail = .85; exhaust(O, lo); O.detail = D;
}
const T = (O, p, r = .0155, f = .06, m = C.frame, seg = 9) => O.use(m).tube(p, r, { seg, f, bend: 4 });
const weld = (O, p, dir, r) => { if (O.detail < .7) return; const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), v3(...dir).normalize()); O.push(new THREE.Matrix4().compose(v3(...p), q, v3(1, 1, 1))); O.use(C.castDk).tube(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.2832, k = r + (i & 1 ? .0012 : 0); return [k * Math.cos(a), k * Math.sin(a), 0]; }), .0032, { seg: 4, f: 0, closed: true }); O.pop(); };

function frame(O, lo) {
  for (const s of [-1, 1]) mirror(O, s, () => {
    T(O, [[.105, .165, -1.005], [.122, .046, -.860], [.122, .030, -.500], [.150, .030, -.300], [.150, .030, .340], [.122, .030, .500], [.122, .046, .840], [.112, .150, .985]], .0165);   // lower rail
    T(O, [[.105, .180, -1.000], [.142, .195, -.845], [.142, .195, -.480], [.146, .270, -.375]], .0125);                                                                                   // upper arm rail, front
    T(O, [[.146, .310, .372], [.142, .195, .480], [.142, .195, .850], [.112, .165, .985]], .0125);
    T(O, [[.122, .035, -.845], [.150, .280, -.800], [.196, .540, -.690], [.196, .546, -.610], [.158, .440, -.480], [.128, .470, -.300], [.118, .500, .060], [.130, .500, .380], [.190, .546, .590], [.190, .546, .690], [.150, .470, .880], [.112, .165, .985]], .0155, .07); // tower - spine - tower
    T(O, [[.150, .032, -.300], [.130, .465, -.310]], .0145); T(O, [[.150, .032, .335], [.124, .498, .260]], .0145);
    T(O, [[.122, .040, -.500], [.158, .430, -.485]], .0125); T(O, [[.122, .040, .500], [.142, .515, .470]], .0125); T(O, [[.122, .040, .840], [.150, .460, .885]], .0125);
    for (const [p, d, r] of [[[.146, .072, -.301], [0, 1, 0], .0155], [[.146, .072, .332], [0, 1, 0], .0155], [[.127, .070, -.496], [0, 1, 0], .0135], [[.125, .070, .499], [0, 1, 0], .0135], [[.124, .072, -.838], [0, 1, .2], .0165], [[.131, .440, -.308], [0, 1, 0], .0155], [[.126, .470, .264], [0, 1, 0], .0155]]) weld(O, p, d, r);
    // arm pivots: two ears each, with the through bolt
    for (const z0 of [ZF, ZR]) for (const [P, dz, y] of [[S.L0, S.lz, .030], [S.U0, S.uz, .195]]) for (const q of [-1, 1]) for (const e of [-.026, .026]) { const z = z0 + q * dz + e; O.use(C.frame).hexa([[P[0] - .034, P[1] - .020, z - .0025], [P[0] + .010, P[1] - .015, z - .0025], [P[0] - .034, P[1] + .020, z - .0025], [P[0] + .010, P[1] + .015, z - .0025], [P[0] - .034, P[1] - .020, z + .0025], [P[0] + .010, P[1] - .015, z + .0025], [P[0] - .034, P[1] + .020, z + .0025], [P[0] + .010, P[1] + .015, z + .0025]], 0); if (!lo && q * e > 0) O.bolt([P[0], P[1], z + (e > 0 ? .0025 : -.0025)], [0, 0, e], .0062); }
    // shock towers: gusseted ears
    for (const h of [HARD.shock[1], HARD.shock[3]]) { const [x, y, z] = h.top; O.use(C.frame); for (const d of [-.024, .024]) O.hexa(X8(x - .034, x + .014, y - .014, y + .034, z + d - .0025, z + d + .0025), .001); if (!lo) for (const d of [-1, 1]) O.bolt([x, y, z + d * .0265], [0, 0, d], .0065); }
    // foot-well outriggers and nerf bar
    T(O, [[.150, .030, -.215], [.400, .052, -.232], [.520, .072, -.205], [.545, .076, -.150], [.545, .076, .165], [.520, .072, .225], [.400, .052, .255], [.150, .030, .235]], .0135, .05); T(O, [[.150, .032, .020], [.545, .070, .020]], .0125); weld(O, [.531, .069, .020], [1, .1, 0], .0125);
  });
  for (const [z, y, x, r] of [[-1.000, .170, .105, .0145], [-.860, .046, .122, .0135], [-.500, .030, .122, .0135], [.500, .030, .122, .0135], [.840, .046, .122, .0135], [.985, .155, .112, .0135], [-.300, .030, .150, .0135], [.340, .030, .150, .0135]]) T(O, [[-x, y, z], [x, y, z]], r);
  T(O, [[-.196, .546, -.650], [.196, .546, -.650]], .0125); T(O, [[-.190, .546, .640], [.190, .546, .640]], .0125); T(O, [[-.150, .470, .880], [.150, .470, .880]], .0125); T(O, [[-.130, .500, .380], [.130, .500, .380]], .0125);
}

// one corner, authored on the right-hand side about its axle line
function corner(O, i, lo) {
  const e = i >> 1, s = i & 1 ? 1 : -1, z0 = e ? ZR : ZF, { U0, U1, L0, L1, uz, lz, cvI, cvO, tieO } = S, kn = K.kn[i], hs = K.hs[i];
  O.push(new THREE.Matrix4().makeTranslation(0, 0, z0).multiply(new THREE.Matrix4().makeScale(s, 1, 1)));
  const arm = (b, P, Q, dz, r, up) => O.rigid(b, () => {
    const at = (x, z) => { const f = (x - P[0]) / (Q[0] - P[0]); return [x, P[1] + (Q[1] - P[1]) * f, z]; };
    for (const q of [-1, 1]) { O.use(C.arm).tube([at(P[0] + .012, q * dz), at(P[0] + .19, q * dz * (up ? .42 : .44)), at(Q[0] - .012, q * .010)], r, { seg: 9, f: .16, bend: 5 });
      O.use(C.castDk).at([P[0], P[1], q * dz], null, g => { g.lathe([[.0125, -.0215], [.0165, -.0205], [.0165, .0205], [.0125, .0215]], 11, { axis: 'z', wear: .5 }); g.use(M.bush).lathe([[.0055, -.0245], [.0125, -.0245], [.0125, .0245], [.0055, .0245]], 9, { axis: 'z' }); }); if (!lo) O.use(M.zinc).at([P[0] - .002, P[1] + .0165, q * dz], null, g => g.lathe([[.0036, 0], [.0036, .004], [.0022, .005], [.0022, .008], [0, .009]], 6)); }
    const bx = P[0] + (up ? .105 : .11), bz = dz * (up ? .68 : .68); O.use(C.arm).tube([at(bx, -bz), at(bx, bz)], r * .85, { seg: 8 });
    // forged ball-joint socket with its rubber boot
    O.use(C.cast).at([Q[0], Q[1], 0], null, g => { g.lathe([[0, -.017], [.017, -.017], [.0205, -.012], [.0205, .010], [.018, .015], [0, .015]], 12, { crease: 40, wear: 1 }); g.use(C.arm).rbox(-.024, 0, 0, .026, .024, .034, .005); g.use(C.rubber).at([0, up ? -.015 : .015, 0], up ? [Math.PI, 0, 0] : null, q => q.lathe([[.0165, 0], [.018, .003], [.0145, .007], [.009, .014]], 10)); });
    if (up) { const E = e ? S.eyeR : S.eyeF, a = at(E[0], 0); O.use(C.arm).tube([[a[0], a[1], -.034], [a[0], a[1], .034]], .0125, { seg: 9 }); for (const d of [-.022, .022]) O.hexa([[E[0] - .021, a[1] - .004, d - .0025], [E[0] + .021, a[1] - .004, d - .0025], [E[0] - .013, E[1] + .013, d - .0025], [E[0] + .013, E[1] + .013, d - .0025], [E[0] - .021, a[1] - .004, d + .0025], [E[0] + .021, a[1] - .004, d + .0025], [E[0] - .013, E[1] + .013, d + .0025], [E[0] + .013, E[1] + .013, d + .0025]], .001); if (!lo) for (const d of [-1, 1]) O.bolt([E[0], E[1], d * .0245], [0, 0, d], .0062); }
    else { // moulded guard under the lower arm
      const G0 = at(P[0] + .035, 0), G1 = at(Q[0] - .055, 0), h = -.0165; O.use(C.poly).hexa([[G0[0], G0[1] + h - .004, -dz * .86], [G1[0], G1[1] + h - .004, -.034], [G0[0], G0[1] + h, -dz * .86], [G1[0], G1[1] + h, -.034], [G0[0], G0[1] + h - .004, dz * .86], [G1[0], G1[1] + h - .004, .034], [G0[0], G0[1] + h, dz * .86], [G1[0], G1[1] + h, .034]], .0015);
      if (!lo) for (const q of [-1, 1]) { const c = at(P[0] + .10, 0); O.use(C.poly).hexa([[c[0] - .010, c[1] + h, q * bz - .012], [c[0] + .010, c[1] + h, q * bz - .012], [c[0] - .010, c[1] + .015, q * bz - .012], [c[0] + .010, c[1] + .015, q * bz - .012], [c[0] - .010, c[1] + h, q * bz + .012], [c[0] + .010, c[1] + h, q * bz + .012], [c[0] - .010, c[1] + .015, q * bz + .012], [c[0] + .010, c[1] + .015, q * bz + .012]], .002); } }
  });
  arm(K.ua[i], U0, U1, uz, .0112, true); arm(K.la[i], L0, L1, lz, .0130, false);
  // upright: cast spine between the ball joints, bearing barrel, brake caliper; steering arm in front
  O.rigid(kn, () => {
    const x = U1[0]; O.use(C.cast); O.hexa([[x - .017, L1[1] + .026, -.021], [x + .015, L1[1] + .026, -.021], [x - .016, Y, -.040], [x + .018, Y, -.040], [x - .017, L1[1] + .026, .021], [x + .015, L1[1] + .026, .021], [x - .016, Y, .040], [x + .018, Y, .040]], .005); O.hexa([[x - .016, Y, -.040], [x + .018, Y, -.040], [x - .015, U1[1] - .024, -.018], [x + .013, U1[1] - .024, -.018], [x - .016, Y, .040], [x + .018, Y, .040], [x - .015, U1[1] - .024, .018], [x + .013, U1[1] - .024, .018]], .005);
    O.use(M.zinc).at([x, L1[1] + .024, 0], null, g => g.cyl(.0085, .024, 8)); O.at([x, U1[1] - .024, 0], null, g => g.cyl(.0085, .024, 8));
    O.use(C.cast).at([0, Y, 0], null, g => g.lathe([[.030, HT - .070], [.040, HT - .066], [.047, HT - .054], [.047, HT - .012], [.043, HT - .004], [.026, HT - .001]], 20, { axis: 'x', wear: .5 }));
    O.use(C.castDk).at([0, Y, 0], null, g => g.lathe([[.0305, cvO[0] - .044], [.0355, cvO[0] - .040], [.0365, cvO[0] - .012], [.033, cvO[0] + .004], [.024, cvO[0] + .010]], 18, { axis: 'x', wear: .4 }));
    // caliper over the disc (disc plane = HT + 4..10 mm)
    const ca = e ? 2.55 : 2.62, cz = Math.cos(ca) * .115, cy = Math.sin(ca) * .115; O.at([HT + .007, Y + cy, cz], [-(ca - Math.PI / 2) , 0, 0], g => { g.use(C.black).rbox(-.024, 0, 0, .034, .040, .082, .007); g.rbox(.0185, 0, 0, .017, .038, .070, .005); g.rbox(-.002, .020, 0, .062, .013, .050, .004); if (!lo) { for (const q of [-.020, .020]) { g.use(M.zinc).at([-.043, 0, q], null, k => k.cyl(.0125, .007, 10, { axis: 'x' })); } g.use(M.brass).rbox(.004, -.012, 0, .010, .024, .052, .001); } });
    O.use(C.cast).hexa([[x - .014, Y + .012, -.030], [x - .003, Y + .012, -.030], [x - .014, Y + .050, -.030], [x - .003, Y + .050, -.030], [x - .010, Y + cy - .018, cz + .020], [x + .000, Y + cy - .018, cz + .020], [x - .010, Y + cy + .014, cz], [x + .000, Y + cy + .014, cz]], .002);
    if (!e) { O.use(C.cast).hexa([[x - .018, Y - .006, .030], [x + .010, Y - .006, .030], [x - .018, Y + .026, .030], [x + .010, Y + .026, .030], [tieO[0] - .012, tieO[1] - .022, tieO[2] + .010], [tieO[0] + .012, tieO[1] - .022, tieO[2] + .010], [tieO[0] - .012, tieO[1] - .008, tieO[2] + .010], [tieO[0] + .012, tieO[1] - .008, tieO[2] + .010]], .003); O.use(M.zinc).at([tieO[0], tieO[1] - .014, tieO[2]], null, g => g.cyl(.0065, .030, 8)); }
  });
  // inboard cup on the drive, ribbed bellows at both ends, bar between them
  O.use(C.castDk).at([0, cvI[1], 0], null, g => g.lathe([[.022, .070], [.026, .078], [.0345, .084], [.0355, cvI[0] + .022], [.031, cvI[0] + .026]], 18, { axis: 'x', wear: .4 }));
  const cv = (b0, b1, x0, x1, y0, y1, r0, r1) => { const n = lo ? 4 : 9, ax = (x1 - x0), prof = []; for (let k = 0; k <= n; k++) { const t = k / n, r = r0 + (r1 - r0) * t; prof.push([r + (k & 1 ? .0038 : 0), t]); } // bellows lie on the line cup -> shaft
    O.blend(b0, b1, X => Math.min(1, Math.max(0, (Math.abs(X) - x0) / ax)), 0, () => { O.push(new THREE.Matrix4().makeTranslation(x0, y0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(y1 - y0, ax))).multiply(new THREE.Matrix4().makeScale(ax, 1, 1))); O.use(C.rubber).lathe((ax > 0 ? prof : prof), lo ? 10 : 16, { axis: 'x', crease: 75 }); O.pop(); }); };
  const line = x => cvI[1] + (cvO[1] - cvI[1]) * (x - cvI[0]) / (cvO[0] - cvI[0]);
  cv(0, hs, cvI[0] + .020, cvI[0] + .092, cvI[1], line(cvI[0] + .092), .0355, .0150); cv(kn, hs, cvO[0] - .036, cvO[0] - .104, cvO[1], line(cvO[0] - .104), .0360, .0150);
  O.rigid(hs, () => { O.use(C.castDk).tube([[cvI[0] + .02, line(cvI[0] + .02), 0], [cvO[0] - .02, line(cvO[0] - .02), 0]], .0115, { seg: 9 }); O.use(M.zinc); for (const x of [cvI[0] + .094, cvO[0] - .106]) O.at([x, line(x), 0], null, g => g.lathe([[.0155, -.004], [.0172, -.003], [.0172, .003], [.0155, .004]], 12, { axis: 'x' })); });
  O.use(M.zinc).at([0, cvI[1], 0], null, g => g.lathe([[.0360, cvI[0] + .014], [.0374, cvI[0] + .015], [.0374, cvI[0] + .021], [.0360, cvI[0] + .022]], 14, { axis: 'x' }));
  // brake hose: off the frame, loops with the steering, into the caliper
  O.blend(0, kn, null, .0042, () => O.use(C.hose).tube([[.150, .300, -.100], [.262, .285, -.112], [.378, .195, -.092], [.432, .122, -.080], [HT - .046, .098, -.088]], .0042, { seg: 6, f: .06, bend: 5, w: t => t * t * (3 - 2 * t) }));
  if (!lo) O.rigid(K.ua[i], () => O.use(M.zinc).at([.345, .168, -.040], null, g => g.rbox(0, 0, 0, .012, .012, .010, .002)));
  O.pop();
}

function shocks(O, lo) {
  HARD.shock.forEach((h, i) => {
    const Tp = v3(...h.top), E = v3(...h.bot), L = Tp.distanceTo(E), s = i & 1 ? 1 : -1, e = i >> 1, mt = p => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), E.clone().sub(Tp).normalize()), v3(1, 1, 1)), bl = L * .56, rl = L * .72;
    const eye = () => { O.use(C.alu).cyl(.0145, .028, 12, { axis: 'z' }); O.use(M.bush).cyl(.0095, .040, 8, { axis: 'z' }); };
    O.rigid(B.SHB + i, () => { O.push(mt(Tp)); eye();
      O.use(M.shockBody).lathe([[0, -bl], [.016, -bl], [.0255, -bl + .007], [.0255, -bl + .020], [.0230, -bl + .023], [.0230, -.048], [.0258, -.042], [.0258, -.022], [.013, -.012]], 13, { crease: 40, wear: .3 });
      O.use(C.black).lathe([[.0232, -.080], [.0440, -.078], [.0455, -.074], [.0455, -.068], [.036, -.062], [.0232, -.060]], 14, { crease: 30, wear: 1 }); if (!lo) for (let k = 0; k < 6; k++) O.use(M.shockBody).lathe([[.0232, -.090 - k * .006], [.0248, -.0885 - k * .006], [.0232, -.087 - k * .006]], 12);
      // piggyback reservoir behind the body, two adjuster knobs
      const rz = e ? -.062 : .062; O.at([-s * .006, -.112, rz], null, g => { g.use(C.black).lathe([[0, -.078], [.016, -.078], [.0205, -.072], [.0205, .060], [.017, .068], [0, .068]], 11); g.use(C.bare).lathe([[.0209, -.040], [.0215, -.038], [.0215, .012], [.0209, .014]], 11); if (!lo) { g.use(M.zinc).at([0, -.080, 0], null, q => q.cyl(.005, .006, 8)); g.use(C.bronze).at([0, .070, 0], null, q => q.cyl(.010, .010, 10)); } }); O.use(C.alu).hexa(X8(-.013, .013, -.046, -.024, Math.min(0, rz), Math.max(0, rz)), .003); O.pop(); });
    O.rigid(B.SHR + i, () => { O.push(mt(E)); eye(); O.use(C.black).lathe([[.009, .010], [.020, .015], [.039, .026], [.042, .031], [.042, .037], [.030, .041], [0, .042]], 14, { crease: 30, wear: 1 }); O.use(M.shockRod).lathe([[.0072, .02], [.0072, rl]], 10); O.use(M.bush).lathe([[.0072, .040], [.0165, .042], [.0175, .056], [.012, .066], [.0072, .068]], 12); O.pop(); });
    O.blend(B.SHB + i, B.SHR + i, null, .0052, () => { O.push(mt(Tp)); O.use(C.spring); const n = lo ? 30 : 72, turns = 9.5, y0 = -.0825, y1 = -(L - .0415), p = [], tw = []; for (let k = 0; k <= n; k++) { const t = k / n, a = t * turns * Math.PI * 2 * s, q = Math.min(t, 1 - t) * turns, hh = q < .8 ? (t < .5 ? q * .010 : 1 - q * .010) : .008 + (t - .8 / turns) / (1 - 1.6 / turns) * .984, r = .0355 + .0018 * Math.min(1, q); p.push(v3(r * Math.cos(a), y0 + (y1 - y0) * hh, r * Math.sin(a))); tw.push(hh); }
      O.tube(p, .0052, { seg: lo ? 3 : 5, f: 0, w: u => { const q = Math.min(n, Math.max(0, u * n)), k = Math.floor(q); return tw[k] + (tw[Math.min(n, k + 1)] - tw[k]) * (q - k); } }); O.pop(); });
  });
}

function steering(O, lo) {
  // the post turns with the bars; its lower plate pushes the two tie rods
  O.rigid(B.WHEEL, () => { O.use(C.alu).tube([onPost(.030), onPost(.300)], .0125, { seg: 10 }); O.use(C.frame).tube([onPost(.29), onPost(PITD + .02)], .0135, { seg: 10 }); O.use(M.zinc).tube([onPost(PITD + .016), onPost(PITD + .034)], .011, { seg: 6 });
    O.at(pit, [RAKE, 0, 0], g => g.use(C.cast).hexa([[-.062, -.007, .006], [.062, -.007, .006], [-.062, .005, .006], [.062, .005, .006], [-.030, -.007, -.020], [.030, -.007, -.020], [-.030, .005, -.020], [.030, .005, -.020]].map(p => [p[0], p[1], p[2] + (Math.abs(p[0]) > .05 ? .030 : 0)]), .003)); for (const s of [-1, 1]) O.use(M.zinc).at([s * TIE[0], TIE[1] + .010, TIE[2]], null, g => g.cyl(.006, .034, 8)); });
  O.use(C.castDk).at(onPost(.36), [RAKE, 0, 0], g => { g.rbox(0, 0, 0, .046, .034, .046, .006); g.rbox(0, 0, .034, .090, .020, .030, .004); }); O.at(onPost(PITD - .035), [RAKE, 0, 0], g => { g.rbox(0, 0, 0, .044, .026, .044, .005); }); T(O, [[-.146, .270, -.375], [-.04, .205, -.468], [.04, .205, -.468], [.146, .270, -.375]], .0115, .05); T(O, [[-.140, .455, -.40], [0, .444, -.402], [.140, .455, -.40]], .0115, .05); O.use(C.frame).hexa(X8(-.020, .020, .190, .225, -.510, -.455), .003);
  for (const i of [0, 1]) { const s = i ? 1 : -1, A = [s * TIE[0], TIE[1], TIE[2]], E = [s * S.tieO[0], S.tieO[1], ZF + S.tieO[2]], P = t => LERP(A, E, t);
    O.rigid(K.tr[i], () => { O.use(C.bare).tube([P(.10), P(.90)], .0080, { seg: 9 }); O.use(C.castDk); for (const [a, b] of [[.0, .13], [.87, 1]]) O.tube([P(a + (a ? 0 : .03)), P(b - (a ? .03 : 0))], .0062, { seg: 8 }); O.use(M.zinc); for (const t of [.115, .885]) O.tube([P(t - .012), P(t + .012)], .0105, { seg: 6 });
      for (const p of [A, E]) O.use(C.castDk).at(p, null, g => { g.lathe([[0, -.012], [.0115, -.011], [.0145, -.003], [.0125, .008], [0, .010]], 12); g.use(C.rubber).lathe([[.0115, -.010], [.0125, -.013], [.0075, -.019]], 10); }); }); }
}

function driveline(O, lo) {
  for (const [z0, d] of [[ZF, 1], [ZR, -1]]) O.at([0, .056, z0], null, g => { // d: towards the engine
    g.use(C.cast).lathe([[.028, -.080], [.052, -.076], [.060, -.060], [.074, -.040], [.080, -.016], [.080, .022], [.070, .046], [.054, .062], [.050, .076], [.028, .080]], lo ? 12 : 22, { axis: 'x', crease: 45, wear: .3 });
    if (!lo) { g.use(C.castDk).lathe([[.080, -.004], [.086, -.003], [.086, .005], [.080, .006]], 22, { axis: 'x' }); for (let k = 0; k < 8; k++) { const a = k * .7854 + .2; g.bolt([-.005, .083 * Math.cos(a), .083 * Math.sin(a)], [-1, 0, 0], .0045); } }
    g.use(C.cast).at([0, 0, d * .078], [d * Math.PI / 2, 0, 0], q => q.lathe([[.050, -.022], [.046, .000], [.034, .010], [.032, .024], [.018, .026]], 14)); g.rbox(0, .070, 0, .050, .026, .090, .006); if (!lo) { g.use(M.zinc).at([.030, .066, -d * .03], null, q => q.cyl(.008, .012, 6)); g.use(C.hose).tube([[0, .082, -d * .02], [.02, .13, -d * .03], [.05, .22, -d * .01]], .003, { seg: 5, f: .03 }); } });
  for (const [b, A, E] of [[K.dsF, HARD.tcF, HARD.pinF], [K.dsR, HARD.tcR, HARD.pinR]]) O.rigid(b, () => { const d = Math.sign(E[2] - A[2]); O.use(C.frame).tube([[0, A[1], A[2] + d * .045], [0, E[1], E[2] - d * .045]], .0145, { seg: 10 });
    for (const [z, k] of [[A[2] + d * .022, 1], [E[2] - d * .022, -1]]) O.at([0, A[1], z], null, g => { g.use(C.castDk).rbox(0, 0, 0, .030, .046, .014, .003); g.rbox(0, 0, k * d * .016, .046, .026, .016, .003); g.use(M.zinc).cyl(.006, .052, 6, { axis: 'x' }); g.cyl(.006, .052, 6, { axis: 'y' }); }); });
}

function engine(O, lo) {
  // crankcase halves with a parting flange, ribs, sump
  O.use(C.cast).hexa([[-.105, .045, -.205], [.110, .045, -.205], [-.105, .235, -.175], [.110, .235, -.175], [-.105, .045, .200], [.110, .045, .200], [-.105, .250, .190], [.110, .250, .190]], .022); O.use(C.castDk).rbox(.002, .142, -.003, .010, .216, .412, .004); O.use(C.cast).rbox(0, .042, 0, .160, .030, .300, .010);
  if (!lo) for (let k = 0; k < 5; k++) O.use(C.cast).rbox(0, .035, -.11 + k * .055, .150, .030, .006, .002);
  // two cylinders in a wide vee, each with sleeve fins, cam box and cover screws
  for (const d of [-1, 1]) O.at([.004, .165, -.005], [d * .60, 0, 0], g => {
    g.use(C.castDk).rbox(0, .085, 0, .124, .070, .128, .012); for (let k = 0; k < (lo ? 3 : 7); k++) g.use(C.cast).rbox(0, .056 + k * (lo ? .022 : .0095), 0, .140, .0042, .146, 0);
    g.use(C.castDk).rbox(0, .148, 0, .132, .052, .140, .012); g.use(C.black).rbox(0, .192, 0, .126, .040, .132, .015, { taper: [.88, .80] }); g.use(C.bare).rbox(0, .2125, 0, .060, .003, .090, .001); if (!lo) for (const x of [-.052, .052]) for (const z of [-.050, .050]) g.bolt([x, .211, z], [0, 1, 0], .0052);
    g.use(C.hose).at([0, .222, d * -.012], null, q => { q.cyl(.0095, .030, 8); }); cable(g, [[0, .232, d * -.012], [.02, .262, d * -.030], [.05, .270, d * -.09]], .0042); g.use(C.castDk).at([.072, .150, 0], null, q => q.lathe([[.030, 0], [.030, .008], [.024, .012], [0, .012]], 14, { axis: 'x', wear: .4 })); });
  // throttle bodies in the vee, plenum above
  O.use(C.poly).rbox(0, .442, -.005, .150, .090, .170, .022); O.use(C.alu); for (const z of [-.040, .034]) O.at([0, .372, z], null, g => g.lathe([[.026, -.040], [.030, -.036], [.030, .034], [.034, .038]], 14, { wear: .4 }));
  // left: belt-drive cover, two lobes in one ribbed shell
  const A = [.168, -.082, .098], Bc = [.190, .128, .122], out = []; { const dz = Bc[1] - A[1], dy = Bc[0] - A[0], D = Math.hypot(dz, dy), base = Math.atan2(dy, dz), al = Math.acos((A[2] - Bc[2]) / D), n = lo ? 7 : 13; for (let k = 0; k <= n; k++) { const a = base + al + (2 * Math.PI - 2 * al) * k / n; out.push([A[1] + A[2] * Math.cos(a), A[0] + A[2] * Math.sin(a), { c: 0 }]); } for (let k = 0; k <= n + 2; k++) { const a = base - al + 2 * al * k / (n + 2); out.push([Bc[1] + Bc[2] * Math.cos(a), Bc[0] + Bc[2] * Math.sin(a), { c: 0 }]); } }
  const dome = (z, y) => { const a = Math.hypot(z - A[1], y - A[0]) / A[2], b = Math.hypot(z - Bc[1], y - Bc[0]) / Bc[2]; return -.186 - .022 * (1 - Math.min(1, a) ** 3) - .026 * (1 - Math.min(1, b) ** 3); };
  O.use(C.castDk).panel(out, (z, y, o) => o.set(dome(z, y), y, z), { hint: [-1, 0, 0], r: .014, d: .085, tol: .0022, maxLen: .07, step: .05, wear: .8 });
  O.use(C.cast).panel(out.map(p => { const c = p[0] < .02 ? A : Bc, l = Math.hypot(p[0] - c[1], p[1] - c[0]); return [p[0] + (p[0] - c[1]) / l * .010, p[1] + (p[1] - c[0]) / l * .010, { c: 0 }]; }), (z, y, o) => o.set(-.136, y, z), { hint: [-1, 0, 0], r: .002, d: .030, step: .06, maxLen: 9, k: 1 });
  if (!lo) { for (const [c, r] of [[A, .070], [A, .046], [Bc, .092], [Bc, .064], [Bc, .036]]) O.use(C.castDk).tube(Array.from({ length: 20 }, (_, k) => { const a = k / 20 * 6.2832, z = c[1] + r * Math.cos(a), y = c[0] + r * Math.sin(a); return [dome(z, y) - .0005, y, z]; }), .0032, { seg: 4, f: 0, closed: true }); for (let k = 0; k < 11; k++) { const p = out[Math.round(k / 11 * out.length) % out.length], c = p[0] < .02 ? A : Bc, l = Math.hypot(p[0] - c[1], p[1] - c[0]); O.bolt([-.137, p[1] + (p[1] - c[0]) / l * .005, p[0] + (p[0] - c[1]) / l * .005], [-1, 0, 0], .0048); } O.use(C.bare).rbox(-.2135, .190, .128, .003, .016, .070, .001); }
  // snorkel ducts for the belt: intake off the front lobe, exhaust off the rear one, both climb to the pod
  const duct = (p, r) => { O.use(C.rubber).tube(p, r, { seg: lo ? 7 : 12, f: .07, bend: 5 }); if (!lo) { const q = O.fillet(p.map(a => v3(...a)), .07, 5, false); let s = 0; for (let k = 1; k < q.length; k++) { const a = q[k - 1], b = q[k], l = a.distanceTo(b); while (s < l) { const m = a.clone().lerp(b, s / l), d = b.clone().sub(a).normalize(); O.tube([m.clone().addScaledVector(d, -.0022), m.clone().addScaledVector(d, .0022)], r + .0026, { seg: 11, f: 0, caps: false }); s += .030; } s -= l; } } };
  duct([[-.150, .215, -.140], [-.168, .300, -.215], [-.140, .430, -.340], [-.100, .560, -.420], [-.085, .640, -.450]], .0215); duct([[-.150, .300, .175], [-.158, .380, .130], [-.150, .440, .020], [-.135, .500, -.200], [-.060, .600, -.440]], .0215);
  // right: generator cover, gear housing, foot-brake master and range linkage
  O.use(C.castDk).at([.108, .158, -.078], null, g => { g.lathe([[.100, 0], [.100, .012], [.090, .030], [.086, .046], [.074, .056], [0, .060]], lo ? 14 : 24, { axis: 'x', crease: 32, wear: .7 }); g.use(C.bare).lathe([[.034, .059], [.034, .0625], [0, .063]], 18, { axis: 'x' }); if (!lo) for (let k = 0; k < 8; k++) g.bolt([.012, .094 * Math.cos(k * .785), .094 * Math.sin(k * .785)], [1, 0, 0], .0046); });
  O.use(C.cast).at([.108, .148, .112], null, g => { g.lathe([[.078, 0], [.078, .026], [.066, .044], [0, .048]], lo ? 12 : 20, { axis: 'x', crease: 32, wear: .6 }); if (!lo) for (let k = 0; k < 6; k++) g.bolt([.026, .070 * Math.cos(k * 1.047), .070 * Math.sin(k * 1.047)], [1, 0, 0], .0046); });
  O.use(C.black).at([.128, .068, .060], null, g => { g.cyl(.028, .070, 14, { axis: 'x' }); if (!lo) for (let k = 0; k < 9; k++) { const a = k * .698; g.rbox(.036, .024 * Math.cos(a), .024 * Math.sin(a), .010, .006, .006, .001); } }); // oil filter
  O.use(C.bare).tube([[.166, .230, .120], [.172, .330, .040], [.170, .470, -.120]], .0050, { seg: 6, f: .04 });
  // mounts, starter, wiring loom, oil lines
  O.use(C.frame); for (const s of [-1, 1]) for (const z of [-.225, .225]) O.hexa(X8(s * .125 - .016, s * .125 + .016, .040, .100, z - .014, z + .014), .003); O.use(C.black).at([-.040, .270, -.215], null, g => g.cyl(.030, .100, 12, { axis: 'x' }));
  cable(O, [[.140, .300, .260], [.126, .440, .160], [.112, .470, -.150], [.100, .520, -.360], [.060, .600, -.460]], .0065); cable(O, [[-.128, .320, .300], [-.128, .478, .200], [-.118, .478, -.180], [-.080, .560, -.400]], .0055); if (!lo) for (const z of [-.12, .04, .18]) for (const s of [-1, 1]) O.use(C.poly).at([s * .120, .486, z], null, g => g.lathe([[.019, -.003], [.0205, -.002], [.0205, .002], [.019, .003]], 10, { axis: 'z' }));
  // battery and fuse box behind the engine, tank underneath the seat
  O.use(C.poly).rbox(-.018, .150, .390, .150, .130, .130, .008); O.use(C.polyLt).rbox(-.018, .220, .390, .154, .014, .134, .003); O.use(C.poly).rbox(0, .455, .240, .200, .110, .300, .030); O.use(M.strap).rbox(-.018, .185, .390, .158, .088, .018, .002);
}

function cooling(O, lo) {
  O.at([0, .312, -.872], [-.16, 0, 0], g => { g.use(C.alu); for (const s of [-1, 1]) g.rbox(0, s * .137, 0, .330, .026, .040, .006); g.use(C.castDk).rbox(0, 0, 0, .300, .252, .026, .002); for (const s of [-1, 1]) g.use(C.alu).rbox(s * .153, 0, 0, .014, .262, .034, .003);
    if (!lo) for (let k = 0; k < 15; k++) g.use(C.alu).rbox(0, -.119 + k * .017, 0, .296, .0035, .030, 0); g.use(M.zinc).at([.110, .158, 0], null, q => { q.cyl(.019, .018, 12); q.at([0, .010, 0], null, w => w.rbox(0, 0, 0, .040, .004, .012, .001)); });
    g.use(C.poly).at([0, 0, .045], null, q => q.lathe([[.116, -.024], [.124, -.022], [.124, .016], [.120, .018], [.114, .016]], lo ? 14 : 26, { axis: 'z' })); g.rbox(0, 0, .026, .30, .24, .010, .002); for (let k = 0; k < 3; k++) g.at([0, 0, .064], [0, 0, k * 2.094 + .3], q => q.rbox(0, .070, 0, .010, .110, .005, .001)); g.use(C.black).at([0, 0, .070], null, q => q.cyl(.038, .040, 14, { axis: 'z' })); });
  O.rigid(K.fan, () => O.at(FAN, [-.16, 0, 0], g => { g.use(C.poly).cyl(.030, .022, 12, { axis: 'z' }); const n = lo ? 5 : 7; for (let k = 0; k < n; k++) g.at([0, 0, 0], [0, 0, k * 6.2832 / n], q => q.hexa([[-.012, .026, -.008], [.012, .026, .004], [-.020, .110, -.009], [.022, .108, .005], [-.012, .026, -.005], [.012, .026, .007], [-.020, .110, -.006], [.022, .108, .008]], 0)); }));
  // hoses to the engine, front brake splitter, washer-style overflow bottle
  O.use(C.hose).tube([[.120, .435, -.880], [.150, .420, -.780], [.090, .400, -.560], [.080, .385, -.300], [.060, .370, -.190]], .0145, { seg: 9, f: .07 }); O.tube([[-.120, .190, -.852], [-.080, .150, -.770], [-.085, .130, -.500], [-.078, .120, -.215]], .0145, { seg: 9, f: .07 }); O.use(M.zinc); for (const [p, a] of [[[.128, .431, -.858], 'z'], [[-.082, .130, -.480], 'z']]) O.at(p, null, g => g.lathe([[.0152, -.005], [.0168, -.004], [.0168, .004], [.0152, .005]], 12, { axis: a }));
  O.use(M.brass).rbox(0, .300, -.700, .030, .020, .020, .002); for (const s of [-1, 1]) cable(O, [[s * .012, .300, -.700], [s * .10, .305, -.690], [s * .150, .300, ZF - .100]], .0030, M.zinc, .03); cable(O, [[0, .300, -.690], [.05, .36, -.56], [.112, .470, -.33], [.112, .474, .10], [.12, .48, .42], [.02, .30, .60]], .0030, M.zinc, .05); for (const s of [-1, 1]) cable(O, [[.02, .300, .600], [s * .10, .305, .580], [s * .150, .300, ZR - .100]], .0030, M.zinc, .03);
  O.use(C.light).rbox(-.105, .395, -.720, .060, .100, .060, .012);
}
export const FAN = [0, .3185, -.8235];

function exhaust(O, lo) {
  O.use(C.pipe).tube([[.040, .300, -.225], [.085, .315, -.285], [.158, .318, -.262], [.170, .312, -.170], [.170, .312, .150], [.160, .322, .300], [.100, .362, .440], [.030, .385, .560]], .0205, { seg: lo ? 7 : 12, f: .06, bend: 5 }); O.tube([[.050, .320, .215], [.095, .318, .262], [.150, .322, .300]], .0195, { seg: lo ? 7 : 11, f: .04 });
  O.use(C.can).at([.170, .318, .000], null, g => { g.panel([[-.150, -.030], [.150, -.030], [.150, .034], [-.150, .034]].map(p => [...p, { c: .012 }]), (z, y, o) => o.set(.0285 - y * y * 9, y, z), { hint: [1, 0, 0], r: .002, d: .004, maxLen: .06, step: .06, tol: .001, k: 1, holes: lo ? [] : [-.10, -.05, 0, .05, .10].map(z => [[z - .017, -.007], [z + .017, -.007], [z + .017, .010], [z - .017, .010]].map(p => [...p, { c: .008, r: .001, d: .003 }])) }); if (!lo) for (const z of [-.135, .135]) g.bolt([.0285, 0, z], [1, 0, 0], .0045); });
  O.at([.030, .385, 0], null, g => { g.use(C.can).lathe([[.022, .545], [.040, .560], [.074, .590], [.078, .604], [.078, .930], [.074, .944], [.060, .950]], lo ? 12 : 24, { axis: 'z', crease: 25, wear: .4 }); g.use(C.black).lathe([[.0795, .912], [.0800, .940], [.070, .962], [.044, .972], [0, .973]], lo ? 12 : 24, { axis: 'z', crease: 30, wear: .8 }); for (const z of [.620, .880]) g.use(C.bare).lathe([[.0785, z - .009], [.0805, z - .008], [.0805, z + .008], [.0785, z + .009]], lo ? 12 : 24, { axis: 'z' }); }, [1.32, .86, 1]);
  O.at([.060, .383, .965], null, g => { g.use(C.pipe).lathe([[.0230, -.010], [.0265, 0], [.0265, .062], [.0245, .066], [.0225, .062], [.0225, .010]], lo ? 10 : 20, { axis: 'z', crease: 30, wear: 1 }); g.use(M.voidBlack).lathe([[.0225, .020], [0, .0201]], 14, { axis: 'z' }); if (!lo) { g.use(C.castDk).lathe([[.0225, .030], [.016, .032], [0, .032]], 10, { axis: 'z' }); for (let k = 0; k < 5; k++) g.bolt([-.03 + .050 * Math.cos(k * 1.257 + .5) * 1.3, .050 * Math.sin(k * 1.257 + .5) * .86, .000], [0, 0, 1], .0046); } });
  O.use(C.frame); for (const s of [-1, 1]) O.bar([.030 + s * .085, .440, .880], [s * .140, .468, .880], .024, .004, .001);
}

function skids(O, lo) {
  const slot = (x, y, w = .040, h = .010) => [[x - w, y], [x - w + h, y - h], [x + w - h, y - h], [x + w, y], [x + w - h, y + h], [x - w + h, y + h]].map(p => [...p, { c: 0, r: .0015, d: .004 }]);
  const plate = (y0, z0, y1, z1, w0, w1, holes) => { const L = Math.hypot(y1 - y0, z1 - z0), a = Math.atan2(y1 - y0, z1 - z0); O.use(M.skid).at([0, y0, z0], [Math.PI / 2 - a, 0, 0], g => g.prism([[-w0, 0], [w0, 0], [w1, L], [-w1, L]], .0045, { r: .0015, c: .016, step: .5, holes: lo ? [] : holes })); if (!lo) for (const s of [-1, 1]) for (const t of [.10, .90]) O.use(M.zinc).at([s * (w0 + (w1 - w0) * t - .016), y0 + (y1 - y0) * t - .0004, z0 + (z1 - z0) * t], [Math.PI - a, 0, 0], g => g.lathe([[.0085, 0], [.0075, .0026], [0, .003]], 8)); };
  plate(.004, -.500, .004, .500, .150, .150, [.14, .30, .50, .70, .86].flatMap(y => [slot(-.07, y), slot(.07, y)])); plate(.022, -.860, .004, -.505, .112, .148, [slot(0, .11), slot(0, .20)]); plate(.170, -1.040, .024, -.864, .125, .112, [slot(0, .06), slot(0, .12)]); plate(.004, .505, .022, .860, .148, .112, [slot(0, .11), slot(0, .20)]); plate(.024, .864, .145, .990, .112, .105, []);
}

// ------------------------------------------------------------------------------------------------ posing
export function rig({ THREE, B, bone, about, drop }) {
  const V = (...a) => new THREE.Vector3(...a), M4 = THREE.Matrix4, Q = THREE.Quaternion, up = V(0, 1, 0), Z = V(0, 0, 1), W_C = V(...WHEEL_C), post = V(0, 0, 1).applyAxisAngle(V(1, 0, 0), RAKE - Math.PI / 2), FANC = V(...FAN), fanAx = V(0, Math.sin(.16), Math.cos(.16));
  const a = V(), b = V(), c = V(), d = V(), n0 = V(), n1 = V(), q = new Q(), t0 = new M4(), hub = V(), piv = V();
  // carry rest segment A0-B0 onto A1-B1: shortest turn plus a small stretch along the bar, so both ends always meet
  const stretch = (out, A0, B0, A1, B1) => { a.subVectors(B0, A0); b.subVectors(B1, A1); const L0 = a.length(), k = b.length() / L0 - 1; a.divideScalar(L0); b.normalize(); q.setFromUnitVectors(a, b); out.set(1 + k * a.x * a.x, k * a.x * a.y, k * a.x * a.z, 0, k * a.y * a.x, 1 + k * a.y * a.y, k * a.y * a.z, 0, k * a.z * a.x, k * a.z * a.y, 1 + k * a.z * a.z, 0, 0, 0, 0, 1); t0.makeRotationFromQuaternion(q); out.premultiply(t0); c.copy(A0).applyMatrix4(out); return out.setPosition(A1.x - c.x, A1.y - c.y, A1.z - c.z); };
  // A-arm: swings about its own pivot axis (along z); the ball end is carried exactly
  const swing = (out, P, E0, E1) => { const x0 = E0.x - P.x, y0 = E0.y - P.y, L = Math.hypot(x0, y0), x1 = E1.x - P.x, y1 = E1.y - P.y, L1 = Math.hypot(x1, y1), k = L1 / L, ux = x0 / L, uy = y0 / L, vx = x1 / L1, vy = y1 / L1, zs = (E1.z - E0.z) / L; // d0=(ux,uy) n0=(-uy,ux) -> d1*k, n1
    const xx = vx * k * ux + vy * uy, xy = vx * k * uy - vy * ux, yx = vy * k * ux - vx * uy, yy = vy * k * uy + vx * ux; out.set(xx, xy, 0, 0, yx, yy, 0, 0, zs * ux, zs * uy, 1, 0, 0, 0, 0, 1); return out.setPosition(P.x - (xx * P.x + xy * P.y), P.y - (yx * P.x + yy * P.y), -(zs * ux * P.x + zs * uy * P.y)); };
  const N = [0, 1, 2, 3].map(i => { const s = i & 1 ? 1 : -1, z = i > 1 ? ZR : ZF, p = (h, dz = 0) => V(s * h[0], h[1], z + dz); return { s, z, H: V(s * HT, Y, z), U0: p(S.U0), U1: p(S.U1), L0: p(S.L0), L1: p(S.L1), cI: p(S.cvI), cO: p(S.cvO), T: V(...HARD.shock[i].top), E: V(...HARD.shock[i].bot), dir: V(...HARD.shock[i].bot).sub(V(...HARD.shock[i].top)).normalize(), tA: V(s * TIE[0], TIE[1], TIE[2]), tB: V(s * S.tieO[0], S.tieO[1], ZF + S.tieO[2]), e: V(), f: V() }; });
  const PF = [V(...HARD.pinF), V(...HARD.pinR)]; let fan = 0, fv = 0, th = 0, br = 0;
  return (dt, st, W) => {
    for (let i = 0; i < 4; i++) { const n = N[i], w = W[i], kn = bone[K.kn[i]], ang = i < 2 ? -w.steer : 0; hub.copy(w.hub); hub.y -= drop[i >> 1];
      q.setFromAxisAngle(up, ang); kn.makeRotationFromQuaternion(q); c.copy(n.H).applyMatrix4(kn); kn.setPosition(hub.x - c.x, hub.y - c.y, hub.z - c.z);
      swing(bone[K.ua[i]], n.U0, n.U1, n.e.copy(n.U1).applyMatrix4(kn)); swing(bone[K.la[i]], n.L0, n.L1, n.e.copy(n.L1).applyMatrix4(kn));
      stretch(bone[K.hs[i]], n.cI, n.cO, n.cI, n.e.copy(n.cO).applyMatrix4(kn));
      // coilover between the tower and the eye on the upper arm
      n.f.copy(n.E).applyMatrix4(bone[K.ua[i]]); d.subVectors(n.f, n.T).normalize(); q.setFromUnitVectors(n.dir, d); about(bone[B.SHB + i], n.T, q); const R = bone[B.SHR + i]; R.makeRotationFromQuaternion(q); c.copy(n.E).applyMatrix4(R); R.setPosition(n.f.x - c.x, n.f.y - c.y, n.f.z - c.z);
      if (i < 2) stretch(bone[K.tr[i]], n.tA, n.tB, n.e.copy(n.tA).applyMatrix4(bone[B.WHEEL]), n.f.copy(n.tB).applyMatrix4(kn)); }
    for (let e = 0; e < 2; e++) { q.setFromAxisAngle(Z, (W[e * 2].spin + W[e * 2 + 1].spin) * 2); about(bone[e ? K.dsR : K.dsF], PF[e], q); }
    const run = st.engineOn && (st.temp ?? .5) > .42 ? 38 : 0; fv += (run - fv) * Math.min(1, dt * .8); fan = (fan + fv * dt) % 6.2832; about(bone[K.fan], FANC, q.setFromAxisAngle(fanAx, fan));
    th += ((st.throttle || 0) - th) * Math.min(1, dt * 12); br += ((st.brake || 0) - br) * Math.min(1, dt * 12); const bars = bone[B.WHEEL];
    about(bone[K.thumb], LEV.thumb, q.setFromAxisAngle(LEV.ax, .42 * th)).premultiply(bars); about(bone[K.levR], LEV.right, q.setFromAxisAngle(LEV.ax, -.16 * br)).premultiply(bars); about(bone[K.levL], LEV.left, q.setFromAxisAngle(LEV.ax, .16 * (st.handbrake ? 1 : 0))).premultiply(bars);
  };
}
export const LEV = { thumb: v3(.272, .846, -.262), right: v3(.262, .858, -.310), left: v3(-.262, .858, -.310), ax: v3(0, Math.cos(RAKE), Math.sin(RAKE)).normalize() };
