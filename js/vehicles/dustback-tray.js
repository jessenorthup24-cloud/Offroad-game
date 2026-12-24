// Dustback load bed: alloy drop-side tray on cross-bearers, rope rails, headboard with work lights, gear stowed behind the cab,
// underbody toolboxes, rear guards, rear beam and the sand flag.
import { smooth } from '../noise.js';
import { v3 } from '../truck-geo.js';
import { M, BONE } from '../truck-parts.js';
import { ZR, FLOOR, TRAY as T, X, arch, extrude, strokes } from './dustback-parts.js';

const EX = [1, 0, 0], EY = [0, 1, 0], EZ = [0, 0, 1];
export function tray(P, O, L, W, sym, lo) {
  const zc = (T.z0 + T.z1) / 2, len = T.z1 - T.z0;
  // --- floor: interlocking ribbed planks on tapered cross-bearers and two long runners over the chassis
  O.use(X.floor).rbox(0, FLOOR - .016, zc, 1.80, .026, len, .002); if (!lo) for (let i = 0; i < 17; i++) O.rbox(-.744 + i * .093, FLOOR - .003, zc, .058, .006, len - .02, .002);
  O.use(X.extr); for (let i = 0; i < 6; i++) { const z = T.z0 + .06 + i * (len - .12) / 5; for (const s of [-1, 1]) O.hexa([[s * 0, .172, z - .022], [s * .905, .222, z - .022], [s * 0, FLOOR - .028, z - .022], [s * .905, FLOOR - .028, z - .022], [s * 0, .172, z + .022], [s * .905, .222, z + .022], [s * 0, FLOOR - .028, z + .022], [s * .905, FLOOR - .028, z + .022]], .003); }
  O.use(M.frame); for (const s of [-1, 1]) O.rbox(s * .42, .086, zc, .050, .172, len - .04, .005);
  // --- drop sides: hollow extruded alloy with three proud ribs and a rolled top
  const h = T.top - (FLOOR - .055), prof = [[-.030, 0], [-.004, 0], [0, .004], [0, .050], [-.007, .056], [-.007, .092], [0, .098], [0, .150], [-.007, .156], [-.007, .192], [0, .198], [0, h - .012], [-.006, h], [-.030, h], [-.034, h - .008], [-.034, .008]];
  sym(s => {
    extrude(O.use(X.extr), prof, [T.x, FLOOR - .055, T.z0 + .055], [T.x, FLOOR - .055, T.z1 - .052], EX, EY, { crease: 28 });
    O.use(X.extr); O.rbox(T.x - .022, FLOOR + .045, T.z0 + .024, .046, .54, .046, .005); O.rbox(T.x - .022, FLOOR + .045, T.z1 - .022, .046, .54, .044, .005);                      // corner posts
    extrude(O, [[0, 0], [.028, 0], [.034, .006], [.034, .040], [.028, .046], [0, .046]], [T.x - .040, FLOOR - .106, T.z0], [T.x - .040, FLOOR - .106, T.z1], EX, EY);              // coaming rail
    for (let i = 0; i < 4; i++) { const z = T.z0 + .22 + i * (len - .44) / 3; O.use(M.blackSteel).rbox(T.x + .003, FLOOR - .062, z, .014, .045, .085, .003); O.use(M.zinc).at([T.x + .008, FLOOR - .055, z], null, g => g.cyl(.0085, .100, 8, { axis: 'z', wear: 1 })); }
    for (const z of [T.z0 + .075, T.z1 - .072]) { const d = z < zc ? -1 : 1; O.use(M.zinc).rbox(T.x + .006, .478, z, .012, .055, .034, .003); O.tube([[T.x + .012, .49, z], [T.x + .022, .462, z + d * .008], [T.x + .020, .405, z + d * .012]], .0065, { seg: 6, f: .012 }); O.use(M.blackSteel).rbox(T.x + .003, .478, z + d * .045, .010, .050, .024, .003); } // over-centre latches
    for (let i = 0; i < 7; i++) { const z = T.z0 + .14 + i * (len - .28) / 6; O.use(M.zinc).tube([[T.x - .028, FLOOR - .106, z - .032], [T.x - .024, FLOOR - .132, z - .030], [T.x - .024, FLOOR - .132, z + .030], [T.x - .028, FLOOR - .106, z + .032]], .0045, { seg: 5, f: .012 }); } // rope hooks
    // rope rail: two tubes on posts inside the drop sides. Loads are strapped to the lower one; the upper one carries racks and long goods
    const xr = .800; O.use(X.bar); O.tube([[xr, T.rail, T.z0 + .03], [xr, T.rail, T.z1 - .10], [xr, T.rail - .10, T.z1 - .040], [xr, FLOOR + .02, T.z1 - .040]], .021, { seg: lo ? 7 : 12, f: .06 }); O.tube([[xr, T.tie, T.z0 + .03], [xr, T.tie, T.z1 - .040]], .0125, { seg: 8 });
    for (const z of [T.z0 + .10, T.z0 + .64, T.z0 + 1.16]) { O.tube([[xr, FLOOR, z], [xr, T.rail, z]], .018, { seg: lo ? 6 : 10 }); O.rbox(xr, FLOOR + .006, z, .085, .010, .085, .002); for (const a of [-.03, .03]) O.bolt([xr + a, FLOOR + .010, z + a], [0, 1, 0], .006); }
    // rear lamp cluster in a guarded box under the tray edge
    O.use(X.bar).rbox(.740, .165, 2.622, .300, .096, .070, .005); O.use(M.blackPoly).rbox(.740, .165, 2.656, .280, .078, .012, .004); O.use(M.chrome).rbox(.740, .165, 2.6625, .268, .066, .002, 0);
    for (const [m, x, w] of [[M.lampInd, .840, .066], [M.lampBrake, .760, .086], [M.lampTail, .683, .060], [M.lampRev, .626, .040]]) L.use(m).rbox(x, .165, 2.669, w, .066, .014, .004);
    O.use(X.bar); for (const y of [.108, .222]) O.tube([[.60, y, 2.660], [.60, y, 2.690], [.88, y, 2.690], [.88, y, 2.660]], .0055, { seg: 6, f: .015 });
  });
  // --- tailgate: same extrusion, two hinges, latch handles
  extrude(O.use(X.extr), prof, [-T.x + .050, FLOOR - .055, T.z1 - .004], [T.x - .050, FLOOR - .055, T.z1 - .004], EZ, EY, { crease: 28 }); O.use(X.extr).rbox(0, FLOOR - .083, T.z1 - .020, 2 * T.x - .02, .046, .046, .004);
  for (const x of [-.62, 0, .62]) { O.use(M.blackSteel).rbox(x, FLOOR - .062, T.z1, .085, .045, .014, .003); O.use(M.zinc).at([x, FLOOR - .055, T.z1 + .006], null, g => g.cyl(.0085, .10, 8, { axis: 'x', wear: 1 })); }
  O.use(M.jackRed); for (const s of [-1, 1]) O.rbox(s * .80, .415, T.z1 - .001, .10, .040, .004, .001);   // reflectors
  headboard(O, L, W, lo); behindCab(P, O, lo); under(P, O, L, sym, lo); flag(O, lo);
}

function headboard(O, L, W, lo) {
  const z = .975, seg = lo ? 7 : 12; O.use(X.bar);
  O.tube([[-.860, FLOOR - .03, z], [-.860, .98, z], [-.735, 1.560, z], [.735, 1.560, z], [.860, .98, z], [.860, FLOOR - .03, z]], .0245, { seg, f: .09 });
  O.tube([[-.845, 1.055, z], [.845, 1.055, z]], .017, { seg: 8 }); O.tube([[-.768, 1.405, z], [.768, 1.405, z]], .017, { seg: 8 });
  for (const x of [-.24, .24]) O.tube([[x, .80, z], [x, 1.56, z]], .017, { seg: 8 });
  // sheet-metal lower half with three pressed swages, wire guard above
  O.use(X.extr).panel([[-.838, FLOOR], [.838, FLOOR], [.838, .812], [-.838, .812]], (x, y, o) => { let k = 0; for (const c of [.42, .55, .68]) k += smooth(.034, .020, Math.abs(y - c)) * smooth(.78, .74, Math.abs(x)); o.set(x, y, z + .016 + .011 * k); }, { hint: [0, 0, 1], r: .003, d: .006, c: .006, back: true, step: .4, maxLen: .9, tol: .004 });
  if (lo) for (const c of [.42, .55, .68]) O.rbox(0, c, z + .018, 1.52, .046, .018, 0);
  O.use(X.bar).rbox(0, .818, z + .012, 1.69, .030, .030, .004);
  O.use(M.blackSteel); const nv = lo ? 0 : 9; for (let i = 0; i < nv; i++) for (const s of [-1, 1]) O.tube([[s * (.30 + i * .06), .83, z], [s * (.30 + i * .06), Math.min(1.405, 1.405 - Math.max(0, .30 + i * .06 - .755) * 4.6), z]], .0032, { seg: 4 }); for (const y of lo ? [] : [.92, .985, 1.125, 1.195, 1.265, 1.335]) for (const s of [-1, 1]) O.tube([[s * .24, y, z], [s * (.852 - Math.max(0, y - .98) * .215), y, z]], .0032, { seg: 4 });
  // braces down to the tray
  O.use(X.bar); for (const s of [-1, 1]) { O.tube([[s * .800, 1.26, z], [s * .812, .985, z + .16], [s * .800, .790, z + .36]], .017, { seg: 8, f: .12 }); }
  // four work lights hung under the top tube, looking out over the roof
  for (const px of [-.60, -.36, .36, .60]) {
    O.at([px, 1.482, .925], null, g => { g.use(M.blackPoly).rbox(0, 0, .004, .158, .086, .042, .009); for (let i = 0; i < 5; i++) g.rbox(0, -.030 + i * .015, .036, .134, .006, .026, .001); g.use(M.blackSteel).rbox(-.084, .020, .008, .006, .070, .03, .001); g.rbox(.084, .020, .008, .006, .070, .03, .001); g.rbox(0, .054, .014, .174, .006, .034, .001); g.use(M.chrome).rbox(0, 0, -.0175, .138, .066, .002, 0); });
    L.at([px, 1.482, .925], [-Math.PI / 2, 0, 0], g => { for (const i of [-1.5, -.5, .5, 1.5]) for (const j of [-.5, .5]) g.at([i * .033, .0185, j * .031], null, q => q.use(M.lampRoof).lathe([[.0140, 0], [.011, .004], [0, .006]], lo ? 5 : 10, { crease: 80 })); });
    W.use(M.lensClear).rbox(px, 1.482, .9005, .140, .068, .003, .001);
  }
  // two long-handled shovels clamped to the outer posts, blades up, on the load side
  for (const s of [-1, 1]) { const x = s * .655; O.use(M.wood).tube([[x, FLOOR + .03, z + .050], [x, 1.02, z + .045]], .0155, { seg: 8 }); O.use(M.toolSteel).tube([[x, .93, z + .046], [x, 1.08, z + .044]], .019, { seg: 8, rad: t => 1 - .25 * t }); O.at([x, 1.06, z + .044], null, g => g.panel(s < 0 ? [[-.080, 0], [.080, 0], [.082, .17], [.055, .235], [0, .275], [-.055, .235], [-.082, .17]] : [[-.095, 0], [.095, 0], [.105, .235], [-.105, .235]], (a, b, o) => o.set(a, b, .016 - 2.4 * a * a - .25 * b * b), { hint: [0, 0, 1], r: .001, d: .003, c: .018, back: true, maxLen: .12 })); O.use(M.rubber); for (const y of [.48, .86]) { O.rbox(x, y, z + .036, .052, .026, .038, .005); O.use(M.zinc).rbox(x, y, z + .064, .040, .018, .010, .003); O.use(M.rubber); } }
}

// spare upright in a cradle, insulated water drum, jerry can and the exhaust-side bottle, in the gap between cab and headboard
function behindCab(P, O, lo) {
  O.use(X.bar); O.rbox(.33, .135, .815, .50, .020, .28, .004); for (const x of [.10, .56]) O.hexa([[x - .06, .125, .70], [x + .06, .125, .70], [x - .06, .22, .70], [x + .06, .22, .70], [x - .06, .125, .93], [x + .06, .125, .93], [x - .06, .22, .93], [x + .06, .22, .93]].map(p => [p[0] + (p[1] > .2 ? Math.sign(x - .33) * .035 : 0), p[1], p[2]]), .004); O.rbox(.33, .60, .930, .16, .16, .012, .004); O.use(M.zinc).at([.33, .60, .915], null, g => g.cyl(.022, .05, 6, { axis: 'z', wear: 1 }));
  O.use(X.bar).rbox(-.520, .245, .812, .62, .016, .27, .003); for (const x of [-.80, -.24]) O.rbox(x, .16, .812, .030, .17, .24, .003); for (const z of [.685, .938]) O.tube([[-.825, .30, z], [-.215, .30, z]], .007, { seg: 6 });
  O.at([-.660, .253, .812], null, g => { // water drum: rotomoulded barrel with ribs, screw lid, tap
    g.use(X.drum).lathe([[0, 0], [.118, 0], [.128, .012], [.134, .10], [.128, .108], [.128, .124], [.135, .132], [.137, .262], [.131, .270], [.131, .286], [.137, .294], [.134, .388], [.124, .402], [.120, .404]], lo ? 14 : 30, { crease: 38, wear: .6 });
    g.use(X.drumLid).lathe([[.127, .400], [.130, .406], [.130, .438], [.122, .450], [.040, .456], [0, .457]], lo ? 14 : 30, { crease: 38 }); g.use(X.drum).tube([[-.05, .452, 0], [-.05, .488, 0], [.05, .488, 0], [.05, .452, 0]], .008, { seg: 6, f: .018 });
    g.use(M.strap); for (const y of [.116, .278]) g.lathe([[.1375, y - .012], [.1395, y - .011], [.1395, y + .011], [.1375, y + .012]], lo ? 14 : 30); g.use(M.zinc).tube([[-.128, .046, 0], [-.160, .046, 0], [-.166, .030, 0]], .009, { seg: 7, f: .012 }); g.use(M.blackPoly).rbox(-.156, .064, 0, .012, .026, .036, .003);
  });
  jerry(O, -.360, .253, .812, lo);
  O.use(M.strap).rbox(-.360, .50, .812, .176, .028, .162, .002);
  // hi-lift jack along the front of the headboard, above the drum
  O.at([.02, 1.000, .915], [0, Math.PI / 2, 0], g => { g.use(M.jackRed); g.rbox(0, 0, 0, .012, .040, 1.18, .002); for (const y of [-.020, .020]) g.rbox(0, y, 0, .034, .008, 1.18, .002); g.use(M.jackIron).rbox(0, .008, -.34, .060, .090, .13, .010); g.rbox(0, .002, -.18, .050, .065, .055, .008); g.use(M.jackRed).rbox(0, 0, .600, .055, .140, .018, .004); g.use(M.zinc).tube([[0, .058, -.36], [0, .052, .36]], .0120, { seg: 7 }); g.use(M.blackSteel); for (const z of [-.05, .44]) g.rbox(.022, 0, z, .040, .055, .045, .003); });
}

function under(P, O, L, sym, lo) {
  // steel rear guards with the same cut corners as the front arches, and bolted flares out to the tyre
  sym(s => {
    const S = arch(ZR, -.06, -.02, lo ? 14 : 34).map(p => [p[0], Math.min(p[1], .238)]), F = S.map(([z, y], i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)]; let ty = b[1] - a[1], tz = b[0] - a[0]; const l = Math.hypot(ty, tz) || 1; return { p: v3(0, y, z), x: v3(1, 0, 0), y: v3(0, tz / l, -ty / l) }; });
    O.use(X.bar).sweep([[.900, 0], [.620, 0]], F, { wear: .4 }); O.use(M.liner).sweep([[.620, -.006], [.900, -.006]], F); O.use(X.bar).sweep([[.620, 0], [.612, 0], [.612, -.030], [.620, -.030], [.620, -.006]], F, { crease: 30 });
    O.use(X.arch).sweep([[.888, -.012], [.930, -.020], [.968, -.020], [.980, -.014], [.984, -.002], [.984, .006], [.978, .011], [.900, .012], [.888, .008]], F, { crease: 34, caps: true, wear: .5 });
    // toolboxes: powder-coated steel, drop door with a pressed panel, paddle latch, ahead of and behind the wheel
    for (const [z0, z1, y0, y1] of [[.672, .972, -.175, .205], [2.232, 2.585, -.045, .205]]) {
      const zm = (z0 + z1) / 2, L_ = z1 - z0, H = y1 - y0, ym = (y0 + y1) / 2; O.use(X.bar).rbox(.710, ym, zm, .370, H, L_, .008);
      P.use(M.paint).panel([[z0 + .018, y0 + .018], [z1 - .018, y0 + .018], [z1 - .018, y1 - .018], [z0 + .018, y1 - .018]], (z, y, o) => { const m = Math.min(z - z0 - .05, z1 - .05 - z, y - y0 - .05, y1 - .05 - y); o.set(.902 - .006 * smooth(0, .012, m), y, z); }, { hint: [1, 0, 0], r: .005, d: .012, c: .014, maxLen: .2, tol: .0016 });
      O.use(M.blackPoly).rbox(.900, y1 - .060, zm, .014, .040, .085, .006); O.use(M.zinc).rbox(.908, y1 - .062, zm, .006, .020, .052, .003); O.use(M.blackSteel); for (const q of [z0 + .06, z1 - .06]) O.at([.902, y0 + .016, q], null, g => g.cyl(.007, .050, 8, { axis: 'z', wear: 1 })); O.rbox(.60, y1 + .006, zm, .06, .03, L_ * .7, .003);
    }
    O.use(X.bar).rbox(s * 0 + .47, -.060, 2.560, .10, .10, .012, .003);
  });
  let k = 2; for (const s of [-1, 1]) { const y = -.02, z = ZR + .600; O.use(M.blackSteel).rbox(s * .795, y + .012, z, .33, .026, .012, .003); O.rigid(BONE.FLAP0 + k++, () => { O.use(M.rubber).panel([[s * .795 - .160, y], [s * .795 + .160, y], [s * .795 + .150, y - .30], [s * .795 - .150, y - .30]], (x, yy, o) => o.set(x, yy, z + .012 + .12 * (y - yy) ** 2), { hint: [0, 0, 1], r: .003, d: .009, c: .012, back: true, maxLen: .14 }); }); }
  // rear beam with step ends, tow hitch, plate
  O.use(X.bar).rbox(0, -.020, 2.625, 1.16, .110, .075, .006); for (const s of [-1, 1]) { O.hexa([[s * .578, -.075, 2.588], [s * .88, .045, 2.588], [s * .578, .035, 2.588], [s * .88, .112, 2.588], [s * .578, -.075, 2.662], [s * .88, .045, 2.655], [s * .578, .035, 2.662], [s * .88, .112, 2.655]], .005); O.use(X.floor).rbox(s * .40, .038, 2.625, .30, .006, .066, .002); O.use(X.bar); }
  O.use(M.frame).rbox(0, -.050, 2.690, .078, .078, .10, .005); O.use(M.voidBlack).rbox(0, -.050, 2.7405, .052, .052, .002, 0); O.use(M.cast).hexa([[-.055, -.095, 2.735], [.055, -.095, 2.735], [-.055, .0, 2.735], [.055, .0, 2.735], [-.03, -.080, 2.80], [.03, -.080, 2.80], [-.03, -.020, 2.80], [.03, -.020, 2.80]], .006);
  O.use(M.shackle); for (const s of [-1, 1]) O.at([s * .30, -.080, 2.655], [-.25, 0, 0], g => { g.tube([[-.024, 0, 0], [-.030, -.06, 0], [0, -.10, 0], [.030, -.06, 0], [.024, 0, 0]], .0090, { seg: 8, f: .03 }); g.use(M.zinc).cyl(.0095, .078, 8, { axis: 'x' }); g.use(M.shackle); });
  O.use(M.plate).rbox(-.300, -.012, 2.6645, .300, .068, .004, .001); O.at([-.300, -.012, 2.6672], null, g => strokes(g.use(X.plateInk), 'HT 402', 0, 0, .044)); O.use(M.blackPoly).rbox(-.300, .032, 2.672, .06, .014, .022, .003);
}

// tall sand flag on the left rear post: crews see it over the crest before they see the truck
function flag(O, lo) {
  const A = [-.892, .575, T.z1 - .024], H = 2.05, n = lo ? 8 : 16, w = (x, y) => Math.min(1, Math.max(0, (y - A[1] - .1) / H)) ** 1.7;
  O.use(M.zinc).at(A, null, g => { g.cyl(.016, .06, 10); g.at([0, .05, 0], null, q => q.cyl(.0095, .06, 8)); });
  O.blend(0, BONE.ANT, w, 0, () => {
    O.use(X.drumLid).tube(Array.from({ length: n + 1 }, (_, i) => [A[0], A[1] + .04 + H * i / n, A[2] + .05 * (i / n) ** 2]), .0052, { seg: 6, f: 0, rad: t => 1.15 - .45 * t });
    const y1 = A[1] + H + .02, zf = A[2] + .052; O.use(X.flag).grid(lo ? 4 : 10, lo ? 2 : 5, (u, v, o) => o.set(A[0] + .022 * Math.sin(u * 7 + v * 1.6) * u, y1 - .24 * v - .045 * u * u - .015 * Math.sin(u * 5), zf + .36 * u * (1 - .10 * Math.sin(v * 3.1))), [1, 0, 0], { two: true });
  });
}

function jerry(O, x, y, z, lo) { // pressed can
  const w = .150, h = .440, d = .145; O.use(M.jerry); for (const s of [-1, 1]) O.panel([[-d / 2, 0], [d / 2, 0], [d / 2, h - .055], [d / 2 - .035, h - .02], [-d / 2, h - .02]], (a, b, o) => { const u = a / d, v = (b - h / 2) / h, q = Math.min(Math.abs(u * 1.1 - v), Math.abs(u * 1.1 + v)); o.set(x + s * (w / 2 + .006 * smooth(.05, .02, q) * smooth(.46, .38, Math.max(Math.abs(u) * 1.05, Math.abs(v)))), y + b, z + a); }, { hint: [s, 0, 0], r: .022, d: w / 2 - .002, c: .03, tol: .002, maxLen: lo ? .3 : .11, step: .2 });
  O.rbox(x, y + h / 2 - .01, z, .006, h - .02, d + .010, .002); for (const s of [-.030, 0, .030]) O.tube([[x + s, y + h - .024, z - .045], [x + s, y + h + .012, z - .038], [x + s, y + h + .012, z + .020], [x + s, y + h - .024, z + .028]], .006, { seg: 6, f: .018 });
  O.at([x, y + h - .028, z + .056], [.6, 0, 0], g => { g.lathe([[.024, 0], [.024, .022], [.028, .024], [.028, .036], [0, .038]], 12, { wear: 1 }); g.use(M.zinc).rbox(0, .042, 0, .02, .008, .066, .002); });
}
