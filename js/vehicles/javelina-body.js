// Javelina bodywork: a wedge cowl that sits proud between two high clamshell fenders, black flares and foot wells, stepped saddle, tusk-shaped running lights
// either side of the radiator, tube bumper, slim grab rails. Paint = clear-coated plastics with folded edges and open shut lines.
import { ZF, ZR } from './javelina-spec.js';
import { C, M, B as BONE, v3, THREE, spl, arcPath, sm, ramp, X8, cable } from './javelina-parts.js';

// fender arches seen from the side, [z, y], from the outer end down into the foot well
const AF = [[-1.045, .492], [-.940, .532], [-.800, .573], [-.640, .594], [-.500, .568], [-.385, .496], [-.314, .394], [-.277, .285], [-.264, .135]];
const AR = [[1.075, .574], [.970, .586], [.840, .592], [.660, .587], [.500, .562], [.385, .496], [.314, .394], [.277, .285], [.264, .135]];
const pF = arcPath(AF), pR = arcPath(AR), hF = spl(AF.slice(0, 6)), hR = spl(AR.slice(0, 6).reverse());
const XC = [.205, .245, .372], crown = x => .42 * (ramp(x - XC[0], .006) - ramp(x - XC[1], .006)) + .03 * ramp(x - XC[1], .006) - .30 * ramp(x - XC[2], .010); // folded: step up off the cowl, flat deck, outer plane falls away
const Fy = (x, z) => hF(z) + crown(x) , Ry = (x, z) => hR(z) + crown(x);
// cowl and spine
const Nc = spl([[-1.0, .496], [-.93, .536], [-.80, .584], [-.62, .628], [-.48, .668], [-.38, .690]]), cowl = (x, z) => Nc(z) + .011 - .70 * (ramp(Math.abs(x) - .048, .004) - ramp(Math.abs(x) - .063, .004)) - 1.05 * x * x;
const Tc = spl([[-.46, .672], [-.36, .694], [-.24, .690], [-.12, .655], [0, .616]]), Sw = spl([[-.47, .176], [-.30, .176], [-.12, .160], [.08, .148]]), sideX = (z, y) => Sw(z) + .020 * Math.sin(Math.min(1, Math.max(0, (y - .34) / .30)) * Math.PI) - .10 * Math.max(0, y - .60);
const R = (pts, c = .02, o = {}) => pts.map(p => [p[0], p[1], { c, ...(p[2] || {}), ...o }]);

export function buildBody(G) {
  const { P, O, L } = G, lo = O.detail < .7, D = O.detail; if (!lo) O.detail = .82;
  plastics(P, O, lo); wells(O, lo); saddle(O, lo); face(O, L, lo); tail(O, L, P, lo); bars(O, lo); O.detail = D;
}

function plastics(P, O, lo) {
  const opt = { tol: .0014, maxLen: .11, step: .07, back: true }, vent = (x, z) => [[x - .030, z + .052], [x - .012, z - .050], [x + .024, z - .050], [x + .030, z + .052]].map(p => [...p, { c: .012, r: .005, d: .014 }]);
  // cowl
  const half = [[.108, -.992], [.150, -.930], [.181, -.780], [.183, -.600], [.158, -.478], [.112, -.440]], full = [...half, ...half.slice().reverse().map(p => [-p[0], p[1]])];
  const SC = (z, x, o) => o.set(x, cowl(x, z), z), zx = L => L.map(p => [p[1], p[0], p[2]]); SC.cuts = [-.063, -.048, .048, .063]; P.use(M.paint).panel(zx(R(full, .030, { r: .007, d: .018 })), SC, { hint: [0, 1, -.2], holes: lo ? [] : [zx(vent(.112, -.700)), zx(vent(-.112, -.700).reverse())], ...opt });
  O.use(C.mesh).panel(R([[-.150, -.77], [.150, -.77], [.150, -.63], [-.150, -.63]]), (x, z, o) => o.set(x, cowl(x, z) - .016, z), { hint: [0, 1, 0], maxLen: .2, step: .2, k: 1 }); if (!lo) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) O.use(C.poly).rbox(s * .105, cowl(.105, -.735 + k * .022) - .009, -.735 + k * .022, .058, .003, .010, 0);
  // hand guards ride on the bars
  P.rigid(BONE.WHEEL, () => { const top = spl([[.215, .864], [.300, .894], [.400, .900], [.455, .880]]), bot = spl([[.215, .820], [.300, .812], [.400, .824], [.455, .850]]), sz = (x, y) => -.4065 + 2.6 * Math.max(0, x - .345) ** 1.6 + .9 * Math.max(0, .30 - x) ** 1.2 + 2.6 * (y - .860) ** 2 + (y - .862) * -.10;
    P.both(() => { P.use(M.paint).panel([[.225, bot(.225)], [.300, bot(.30)], [.400, bot(.40)], [.446, bot(.446)], [.452, top(.452)], [.400, top(.40)], [.300, top(.30)], [.225, top(.225)]].map(p => [p[0], p[1], { c: .016, r: .005, d: .009 }]), (x, y, o) => o.set(x, y, sz(x, y)), { hint: [0, 0, -1], tol: .0018, maxLen: .06, step: .05, back: true }); }); });
  // dash fairing
  P.use(M.paint).panel(R([[-.112, .010], [.112, .010], [.118, .100], [.098, .172], [-.098, .172], [-.118, .100]], .024, { r: .007, d: .030 }), (x, t, o) => o.set(x, .628 + t * .86 - .9 * x * x, -.566 + t * .40 + 2.2 * x * x + 1.2 * Math.max(0, .06 - t) ** 1.2 * -1), { hint: [0, .4, -1], tol: .0014, maxLen: .08, step: .05, back: true });
  // splash panels that close the slot between cowl and fender
  O.both(() => O.use(M.liner).grid(10, 3, (u, v, o) => { const z = -.935 + .50 * u; o.set(.135 + .085 * v, Fy(.205, z) - .024 - .010 * v, z); }, [0, 1, 0], { two: true }));
  P.both(s => {
    // clamshells: folded pressings, panel runs (z, x) so that the folds are cut cleanly
    const SF = (z, x, o) => o.set(x, Fy(x, z), z), SR = (z, x, o) => o.set(x, Ry(x, z), z); SF.cuts = SR.cuts = XC; const fo = { hint: [0, 1, 0], ...opt }, fp = p => [p[1], p[0], { r: .005, d: .017, ...p[2] }];
    P.use(M.paint).panel([[.188, -.965, { c: .02 }], [.372, -1.012, { c: .03 }], [.520, -.925, { c: .05 }], [.553, -.780, { c: .08 }], [.553, -.470, { c: .05 }], [.530, -.400, { c: .02 }], [.215, -.398, { c: .03 }], [.182, -.470, { c: .03 }]].map(fp), SF, fo);
    P.panel([[.172, .470, { c: .02 }], [.205, .402, { c: .03 }], [.530, .402, { c: .02 }], [.553, .480, { c: .05 }], [.553, .800, { c: .08 }], [.505, .985, { c: .04 }], [.372, 1.052, { c: .03 }], [.176, .995, { c: .02 }]].map(fp), SR, fo);
    // knee shroud with a slanted louvre
    const win = [[-.368, .470], [-.262, .438], [-.232, .492], [-.330, .545]].map(p => [...p, { c: .012, r: .005, d: .014 }]), Sx = (z, y, o) => o.set(sideX(z, y), y, z);
    P.use(M.paint).panel([[-.462, .590, { c: .03 }], [-.320, .652, { c: .05 }], [-.200, .640, { c: .06 }], [-.060, .585, { c: .06 }], [.070, .548, { c: .02 }], [.030, .490, { c: .04 }], [-.110, .425, { c: .06 }], [-.235, .352, { c: .03 }], [-.350, .372, { c: .04 }], [-.432, .490, { c: .06 }]].map(p => [p[0], p[1], { r: .006, d: .016, ...p[2] }]), Sx, { hint: [1, 0, 0], holes: [win], ...opt });
    // graphics: three slashes on the shroud, one on each fender
    if (!lo) { P.use(M.roof); for (const [z, w] of [[-.175, .020], [-.142, .013], [-.117, .008]]) P.panel(R([[z, .480 + (z + .175) * .35], [z + w, .488 + (z + .175) * .35], [z + w - .052, .590 - (z + .175) * .5], [z - .052, .582 - (z + .175) * .5]], .003, { r: .0004, d: .0006 }), (zz, y, o) => { o.set(sideX(zz, y) + .0009, y, zz); }, { hint: [1, 0, 0], maxLen: .05, step: .05, k: 1, wear: 0 });
      P.use(C.gloss); for (const [f, z0, z1] of [[Fy, -.900, -.520], [Ry, .520, .900]]) P.panel(R([[.392, z0], [.424, z0 + .03], [.424, z1 - .06], [.392, z1]], .006, { r: .0004, d: .0006 }), (x, z, o) => o.set(x, f(x, z) + .0010, z), { hint: [0, 1, 0], maxLen: .06, step: .06, k: 1, wear: 0 }); }
  });
  // black infill: louvre blades, seat-side covers, tank spine with cap
  O.both(() => {
    O.use(C.mesh).panel(R([[-.385, .455], [-.250, .425], [-.215, .500], [-.330, .560]]), (z, y, o) => o.set(sideX(z, y) - .018, y, z), { hint: [1, 0, 0], maxLen: .2, step: .2, k: 1 }); if (!lo) for (let k = 0; k < 4; k++) O.use(C.poly).bar([sideX(-.33, .5) - .010, .470 + k * .020, -.352 + k * .008], [sideX(-.25, .5) - .010, .450 + k * .020, -.248 + k * .008], .010, .003, 0);
    O.use(C.poly).panel(R([[.020, .545], [.420, .555], [.405, .470], [.330, .405], [.180, .392], [.060, .440]], .03, { r: .006, d: .014 }), (z, y, o) => o.set(.150 + .030 * sm(.1, .4, z) + .012 * Math.sin((y - .39) / .16 * Math.PI), y, z), { hint: [1, 0, 0], tol: .0016, maxLen: .12, step: .08, back: true });
    if (!lo) for (const [z, y] of [[-.425, .555], [-.255, .390], [.030, .528]]) O.use(M.zinc).at([sideX(z, y) + .0005, y, z], [0, 0, -Math.PI / 2], g => g.lathe([[.0085, 0], [.0078, .0022], [.004, .0032], [0, .0026]], 10)); if (!lo) for (const [x, z, f] of [[.225, -.93, Fy], [.235, -.43, Fy], [.520, -.44, Fy], [.235, .44, Ry], [.520, .44, Ry], [.230, .955, Ry]]) O.use(M.zinc).at([x, f(x, z) + .0002, z], null, g => g.lathe([[.0085, 0], [.0078, .0022], [.004, .0032], [0, .0026]], 10));
  });
  O.use(C.poly).panel(R([[-.112, -.436], [.112, -.436], [.158, -.38], [.150, -.24], [.110, -.11], [-.110, -.11], [-.150, -.24], [-.158, -.38]], .02, { r: .006, d: .020 }), (x, z, o) => o.set(x, Tc(z) - 1.3 * x * x, z), { hint: [0, 1, 0], tol: .0016, maxLen: .1, step: .07 });
  O.at([0, Tc(-.235) - .004, -.235], [.16, 0, 0], g => { g.use(C.black).lathe([[.046, 0], [.046, .007], [.040, .010], [.037, .010]], 24, { wear: .6 }); g.use(C.polyLt).lathe([[.036, .004], [.036, .022], [.032, .027], [0, .028]], lo ? 12 : 24, { crease: 30, wear: .5 }); if (!lo) for (let k = 0; k < 12; k++) g.use(C.polyLt).rbox(.036 * Math.cos(k * .5236), .014, .036 * Math.sin(k * .5236), .006, .015, .006, .0015); });
}

function sweepFlare(O, path, v0, v1, rear, lo) { // moulded lip outside the painted fender; follows the arch right down to the foot well
  const n = lo ? 9 : 24, fr = [], prof = [[-.030, -.008], [.026, -.009], [.046, -.022], [.050, -.042], [.057, -.042], [.058, -.018], [.044, .000], [.024, .005], [-.030, .003]], dip = crown(.545);
  for (let k = 0; k <= n; k++) { const v = v0 + (v1 - v0) * k / n, e = .004, z = path(v, 0), y = path(v, 1); let tz = path(v + e, 0) - path(v - e, 0), ty = path(v + e, 1) - path(v - e, 1); const l = Math.hypot(tz, ty); tz /= l; ty /= l; const f = sm(0, .16, v - v0), g = sm(path.L * .55, path.L, v), w = .62 + .38 * f;
    fr.push({ p: v3(.482 + .062 * f - .040 * g, y + dip * (1 - sm(path.L * .42, path.L * .62, v)) + .004, z), x: v3(w, 0, 0), y: v3(0, Math.abs(tz) * (.5 + .5 * f), -ty * Math.sign(tz) * (.5 + .5 * f)) }); }
  O.use(C.poly).sweep(prof, fr, { crease: 30, caps: true });
}
function wells(O, lo) {
  O.both(() => {
    sweepFlare(O, pF, pF.at[1] - .010, pF.L - .02, 0, lo); sweepFlare(O, pR, pR.at[1] + .010, pR.L - .02, 1, lo);
    // mud guards between fender and floor
    for (const [p, d] of [[pF, 1], [pR, -1]]) O.use(C.poly).panel(R([[.205, p.at[5] - .030], [.535, p.at[5] - .035], [.512, p.L - .01], [.228, p.L - .01], [.212, p.at[6] + .02]], .02, { r: .005, d: .010 }), (x, v, o) => { o.set(x, p(v, 1) - .003 + (Math.floor((x - .24) / .062) & 1 ? .0 : .0035) * sm(p.at[5] + .03, p.at[6], v), p(v, 0) + d * .002); }, { hint: [0, .4, d], tol: .002, maxLen: .08, step: .06, back: true });
    // floor with drains and grip ribs, rubber-edged; raised cleated peg
    const slot = (x, z) => [[x - .046, z], [x - .034, z - .014], [x + .034, z - .014], [x + .046, z], [x + .034, z + .014], [x - .034, z + .014]].map(q => [...q, { c: 0, r: .0025, d: .010 }]);
    O.use(C.poly).panel(R([[.225, -.262], [.545, -.262], [.552, 0], [.545, .262], [.225, .262]], .012, { r: .005, d: .014 }), (x, z, o) => o.set(x, .094 + .012 * sm(.50, .55, x) + .010 * sm(.18, .26, Math.abs(z)), z), { hint: [0, 1, 0], holes: lo ? [] : [-.180, -.120, .110, .180].flatMap(z => [slot(.310, z), slot(.445, z)]), tol: .004, maxLen: .2, step: .2, k: 1, back: true });
    O.use(C.alu).rbox(.332, .112, .020, .210, .020, .058, .004); const nx = lo ? 4 : 9; for (let i = 0; i < nx; i++) for (const z of [-.004, .044]) O.use(C.bare).rbox(.242 + i * .18 / (nx - 1), .124, z, .009, .009, .006, 0, { taper: [.5, .6] }); O.use(C.rubber).rbox(.332, .1215, .020, .190, .006, .030, .002);
    if (!lo) for (const z of [-.225, .235]) for (const x of [.27, .50]) O.use(M.zinc).at([x, .1055, z], null, g => g.lathe([[.009, 0], [.008, .0024], [0, .003]], 10));
    // foot brake on the right only comes later; heel shield in front of the hot parts
    O.use(C.poly).panel(R([[-.12, .110], [.215, .110], [.215, .205], [.110, .262], [-.06, .262], [-.12, .22]], .02, { r: .004, d: .006 }), (z, y, o) => o.set(.2215, y, z), { hint: [1, 0, 0], maxLen: .3, step: .2, back: true, k: 1, holes: lo ? [] : [-.06, 0, .06, .12].map(z => [[z - .010, .138], [z + .010, .138], [z + .026, .226], [z + .006, .226]].map(q => [...q, { c: 0, r: .002, d: .005 }])) });
  });
  // rear brake pedal, right foot
  O.use(C.castDk).tube([[.236, .150, -.060], [.250, .172, -.110], [.268, .178, -.150]], .0075, { seg: 7, f: .02 }); O.use(C.bare).at([.276, .182, -.158], [-.35, 0, 0], g => { g.rbox(0, 0, 0, .052, .010, .030, .003); if (!lo) for (let k = 0; k < 4; k++) g.rbox(-.018 + k * .012, .0065, 0, .004, .004, .026, .001); }); O.use(C.castDk).at([.232, .148, -.058], null, g => g.cyl(.015, .022, 12, { axis: 'x' }));
}

function saddle(O, lo) {
  const w = spl([[-.185, .050], [-.10, .084], [.04, .122], [.19, .150], [.33, .158], [.46, .150], [.62, .138], [.76, .118], [.815, .085]]), yt = spl([[-.185, .652], [-.10, .640], [.02, .616], [.15, .606], [.29, .616], [.385, .652], [.455, .680], [.60, .682], [.74, .672], [.815, .640]]), yb = spl([[-.185, .612], [0, .552], [.2, .540], [.42, .552], [.62, .582], [.815, .592]]), z0 = -.185, z1 = .815;
  const pt = (z, a, o) => { const e = Math.min(1, Math.max(0, Math.min((z - z0) / .035, (z1 - z) / .045))), k = Math.sqrt(1 - (1 - e) ** 2), c = Math.cos(a), s = Math.sin(a), W = w(z) * (.55 + .45 * k), b = yb(z), h = (yt(z) - b) * (.35 + .65 * k); return o.set(W * Math.sign(c) * Math.abs(c) ** .50, b + h * Math.abs(s) ** .42 - .010 * (Math.abs(c) ** 6) * h / .08 + .004 * Math.cos(c * 1.5) * k, z); };
  const cz = z => v3(0, yb(z) - .02, z), hint = (p, H) => H.copy(p).sub(cz(p.z)), A = .86; // seam angle
  const strip = (m, z0_, z1_, a0, a1, nu, nv) => O.use(m).grid(nu, nv, (u, v, o) => pt(z0_ + (z1_ - z0_) * u, a0 + (a1 - a0) * v, o), hint);
  strip(C.grip, z0, .345, A, Math.PI - A, 16, 8); strip(C.vinyl, .345, z1, A, Math.PI - A, 18, 8); for (const [a0, a1] of [[0, A], [Math.PI - A, Math.PI]]) strip(C.vinyl, z0, z1, a0, a1, 32, 6);
  // piped seams, base pan
  const line = (a, za, zb, n) => Array.from({ length: n + 1 }, (_, k) => { const p = pt(za + (zb - za) * k / n, a, v3(0, 0, 0)); p.addScaledVector(p.clone().sub(cz(p.z)).normalize(), .0006); return p; });
  for (const a of [A, Math.PI - A]) O.use(C.pip).tube(line(a, z0 + .012, z1 - .012, lo ? 12 : 34), .0026, { seg: 5, f: 0 }); O.tube(Array.from({ length: 13 }, (_, k) => { const p = pt(.345, A + (Math.PI - 2 * A) * k / 12, v3(0, 0, 0)); p.y += .0006; return p; }), .0026, { seg: 5, f: 0 });
  if (!lo) for (let k = 0; k < 5; k++) { const z = -.02 + k * .062; O.use(C.vinyl).tube(Array.from({ length: 11 }, (_, i) => { const p = pt(z + .018 * Math.sin(i / 10 * Math.PI), 1.02 + (Math.PI - 2.04) * i / 10, v3(0, 0, 0)); p.y += .0002; return p; }), .0030, { seg: 5, f: 0 }); }
  O.use(C.poly).hexa([[-.09, .530, -.10], [.09, .530, -.10], [-.09, .575, -.10], [.09, .575, -.10], [-.130, .545, .80], [.130, .545, .80], [-.120, .600, .80], [.120, .600, .80]], .008);
}

function face(O, L, lo) {
  const zf = (x, y) => -1.002 + 1.15 * x * x + .16 * Math.max(0, .47 - y) + .35 * Math.max(0, y - .47), S = (x, y, o) => o.set(x, y, zf(x, y)), g0 = [[-.088, .262], [.088, .262], [.122, .350], [.112, .440], [.086, .468], [-.086, .468], [-.112, .440], [-.122, .350]].map(p => [...p, { c: .018, r: .006, d: .030 }]);
  const lamp = s => [[.158, .432], [.262, .446], [.298, .468], [.280, .497], [.160, .488]].map(p => [s * p[0], p[1], { c: .012, r: .005, d: .040 }]);
  O.use(C.poly).panel(R([[-.108, .505], [.108, .505], [.300, .515], [.338, .478], [.285, .418], [.206, .376], [.196, .318], [.140, .226], [-.140, .226], [-.196, .318], [-.206, .376], [-.285, .418], [-.338, .478], [-.300, .515]], .02, { r: .007, d: .022 }), S, { hint: [0, 0, -1], holes: [g0, lamp(1), lamp(-1).reverse()], tol: .0016, maxLen: .10, step: .06, back: true });
  // expanded-metal guard in front of the radiator
  O.use(C.mesh); const nb = lo ? 5 : 11; for (let k = 0; k < nb; k++) { const x = -.098 + k * .196 / (nb - 1); O.bar([x, .258, zf(x, .26) + .012], [x, .464, zf(x, .46) + .012], .0032, .006, 0); } if (!lo) for (let k = 0; k < 11; k++) { const y = .272 + k * .0185; O.bar([-.108, y, zf(0, y) + .020], [.108, y, zf(0, y) + .020], .006, .0028, 0); }
  for (const s of [-1, 1]) {
    // tusks: tapering light blades that curl up past the grille
    const tk = [[.120, .250], [.150, .285], [.170, .335], [.168, .385], [.144, .428]].map(([x, y]) => v3(s * x, y, zf(x, y) - .0075 - .5 * Math.max(0, .29 - y))); O.use(C.gloss).tube(tk.map(p => p.clone().setZ(p.z + .002)), .0165, { seg: 8, f: .05, rad: t => 1.1 - .75 * t }); L.use(C.drl).tube(tk.map(p => p.clone().setZ(p.z - .0075)), .0122, { seg: 8, f: .05, rad: t => 1.05 - .84 * t });
    // two projectors a side in a gloss-black tub
    O.use(C.gloss).hexa([[s * .150, .425, -.925], [s * .305, .445, -.850], [s * .150, .500, -.925], [s * .305, .505, -.850], [s * .150, .425, -.915], [s * .305, .445, -.840], [s * .150, .500, -.915], [s * .305, .505, -.840]], 0);
    for (const [x, y, r] of [[.194, .4615, .0240], [.250, .4695, .0190]]) { const z = zf(x, y) + .012; O.at([s * x, y, z], [0, Math.PI - s * .28, 0], g => { g.use(M.chrome).lathe([[r * .66, -.012], [r * .80, -.006], [r * 1.0, .002], [r * 1.08, .004]], lo ? 10 : 20, { axis: 'z', wear: 0 }); g.use(C.black).lathe([[r * 1.22, -.040], [r * 1.22, .004], [r * 1.16, .0075], [r * 1.07, .004]], lo ? 8 : 18, { axis: 'z' }); }); L.at([s * x, y, z], [0, Math.PI - s * .28, 0], g => g.use(C.lens).lathe([[r * .70, -.013], [r * .66, -.004], [r * .46, .003], [r * .2, .0062], [0, .0068]], lo ? 8 : 16, { axis: 'z', crease: 60 })); }
    L.use(M.lampIndF).hexa([[.284, .462, -.921], [.322, .472, -.895], [.284, .476, -.923], [.322, .480, -.897], [.284, .462, -.915], [.322, .472, -.889], [.284, .476, -.917], [.322, .480, -.891]].map(p => [s * p[0], p[1], p[2] + zf(.30, .47) + .895]), .001);
  }
}

function tail(O, L, P, lo) {
  // tail cap between the fenders, lamp panel, licence-size bracket left bare
  P.use(M.paint).panel(R([[-.158, .842], [.158, .842], [.168, .990], [.130, 1.062], [-.130, 1.062], [-.168, .990]], .03, { r: .007, d: .018 }), (x, z, o) => o.set(x, .616 - .10 * Math.max(0, z - .86) - .55 * x * x, z), { hint: [0, 1, .2], tol: .0014, maxLen: .1, step: .07, back: true });
  const zt = x => 1.048 - .55 * x * x; O.use(C.poly).panel(R([[-.350, .542], [-.150, .552], [.150, .552], [.350, .542], [.372, .505], [.330, .470], [.170, .462], [.110, .440], [-.110, .440], [-.170, .462], [-.330, .470], [-.372, .505]], .018, { r: .006, d: .028 }), (x, y, o) => o.set(x, y, zt(x) - .20 * Math.abs(y - .505)), { hint: [0, 0, 1], tol: .0018, maxLen: .12, step: .08, back: true });
  for (const s of [-1, 1]) { const at = (x, y, d) => [s * x, y, zt(x) + d]; // tapering bars echo the tusks
    for (const [m, x0, x1, y0, y1, h0, h1] of [[M.lampTail, .180, .338, .518, .524, .0085, .0035], [M.lampBrake, .180, .322, .492, .497, .0110, .0050]]) { const q = []; for (let i = 0; i < 8; i++) { const x = i & 1 ? x1 : x0, y = (i & 1 ? y1 : y0) + (i & 2 ? 1 : -1) * (i & 1 ? h1 : h0); q.push(at(x, y, i & 4 ? .006 : -.006)); } L.use(m).hexa(q, .002); } }
  for (const s of [-1, 1]) O.use(C.frame).tube([[s * .112, .160, .985], [s * .122, .300, 1.030], [s * .150, .440, 1.000], [s * .150, .470, .885]], .0125, { seg: 8, f: .06 }); O.tube([[-.118, .290, 1.030], [.118, .290, 1.030]], .0125, { seg: 8 });
  // inner fender liner over the rear drive
  O.use(M.liner).grid(8, 6, (u, v, o) => o.set(-.19 + .38 * v, .500 + .030 * Math.sin(u * Math.PI), .44 + .54 * u), [0, -1, 0], { two: true });
}

function bars(O, lo) {
  const T = (p, r = .0145, f = .06, closed = false) => O.use(C.frame).tube(p, r, { seg: lo ? 7 : 10, f, bend: 5, closed });
  // front loop, lower bash plate, side struts
  T([[.13, .205, -1.082], [.390, .228, -1.066], [.480, .305, -1.036], [.390, .372, -1.058], [.13, .356, -1.092], [-.13, .356, -1.092], [-.390, .372, -1.058], [-.480, .305, -1.036], [-.390, .228, -1.066], [-.13, .205, -1.082]], .0158, .05, true);
  for (const s of [-1, 1]) { T([[s * .105, .165, -1.005], [s * .150, .206, -1.080]], .0135); T([[s * .190, .357, -1.088], [s * .200, .214, -1.079]], .0115); T([[s * .185, .356, -1.086], [s * .150, .300, -.980], [s * .130, .230, -.870]], .0125, .04); T([[s * .385, .372, -1.055], [s * .260, .365, -.900], [s * .165, .330, -.760]], .0115, .05); }
  O.use(M.skid).panel(R([[-.200, .176], [.200, .176], [.300, .232], [.265, .262], [.160, .250], [-.160, .250], [-.265, .262], [-.300, .232]], .014, { r: .002, d: .005 }), (x, y, o) => o.set(x, y, -1.101 + .16 * x * x - .20 * (y - .25)), { hint: [0, 0, -1], holes: lo ? [] : [-.10, 0, .10].map(x => [[x - .034, .203], [x + .034, .203], [x + .034, .222], [x - .034, .222]].map(p => [...p, { c: .009, r: .002, d: .004 }])), tol: .002, maxLen: .14, step: .1, k: 1, back: true });
  if (!lo) for (const x of [-.180, .180]) O.bolt([x, .234, -1.100], [0, 0, -1], .0062);
  // slim rails: a guard over the cowl, grab rail round the back of the saddle
  T([[.160, .585, -.570], [.214, .618, -.630], [.216, .592, -.860], [.150, .562, -.995], [-.150, .562, -.995], [-.216, .592, -.860], [-.214, .618, -.630], [-.160, .585, -.570]], .0088, .05); for (const s of [-1, 1]) T([[s * .215, .594, -.850], [s * .196, .530, -.800]], .0080);
  T([[.180, .550, .490], [.194, .622, .560], [.194, .642, .780], [.140, .652, .965], [-.140, .652, .965], [-.194, .642, .780], [-.194, .622, .560], [-.180, .550, .490]], .0108, .06); for (const s of [-1, 1]) { T([[s * .194, .642, .780], [s * .180, .560, .800]], .0092); T([[s * .110, .652, .965], [s * .118, .560, .930]], .0092); }
}
