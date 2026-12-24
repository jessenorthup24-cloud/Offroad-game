// 40-inch mud-terrain tyre + beadlock wheel, built once and instanced 5 times (4 road wheels + spare).
// Local frame: axle = X with the outer face toward +X, tyre centre at the origin. Extra vertex data: aSur.z = lug height (0 groove .. 1 tread top).
import { v3 } from './truck-geo.js';
import { M } from './truck-parts.js';
import { TRUCK } from './config.js';

const R = TRUCK.tyreR, TAU = Math.PI * 2;
// carcass section, x (from centre) -> radius, without lugs
const PROF = [[0, .4905], [.05, .4900], [.10, .4875], [.132, .4830], [.152, .4745], [.166, .4590], [.1745, .4360], [.179, .4080], [.1800, .3780], [.1775, .3480], [.1705, .3180], [.1610, .2920], [.1530, .2720], [.1505, .2560], [.146, .2440], [.132, .2350]];
const AL = [0]; for (let i = 1; i < PROF.length; i++) AL.push(AL[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
// point on the section at arc length v (signed: side), raised by h along the section normal
function sec(v, h, o) { const s = v < 0 ? -1 : 1; v = Math.abs(v); let i = 1; while (i < AL.length - 1 && AL[i] < v) i++; const f = (v - AL[i - 1]) / (AL[i] - AL[i - 1]); const nrm = k => { const a = PROF[Math.max(0, k - 1)], b = PROF[Math.min(PROF.length - 1, k + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; if (k === 0) { nx = 0; nr = 1; } const l = Math.hypot(nx, nr); return [nx / l, nr / l]; }; const A = PROF[i - 1], B = PROF[i], n0 = nrm(i - 1), n1 = nrm(i); let nx = n0[0] + (n1[0] - n0[0]) * f, nr = n0[1] + (n1[1] - n0[1]) * f; const l = Math.hypot(nx, nr); nx /= l; nr /= l; o.x = s * (A[0] + (B[0] - A[0]) * f + nx * h); o.r = A[1] + (B[1] - A[1]) * f + nr * h; o.nx = s * nx; o.nr = nr; return o; }

export function buildTyre(T) {
  const lo = T.detail < .7, S = {}, pitches = 20, N = pitches * (lo ? 2 : 4); T.use(M.rubber);
  // T.wearNow is reused as the lug-height channel (aSur.z)
  const V = (a, v, h, hc, nx, nt, nr, uu, vv) => { sec(v, h, S); const c = Math.cos(a), s = Math.sin(a); return T.vert(S.x, S.r * c, S.r * s, nx, nr * c - nt * s, nr * s + nt * c, uu, vv, hc); };
  // carcass: smooth body carrying the sidewall relief in the normal map (uv.x = angle, uv.y 0..1 from bead to shoulder, +2 marks tread zone)
  const js = lo ? [0, 2, 4, 5, 7, 9, 11, 13, 15] : PROF.map((_, i) => i); for (const side of [-1, 1]) { let prev = null; for (const j of js) { const row = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU; sec(side * AL[j], 0, S); const zone = j < 3 ? 2 : 0, r = PROF[j][1]; row.push(V(a, side * AL[j] || side * 1e-6, 0, j < 5 ? 0 : .12, S.nx, 0, S.nr, -i / N * 3 * side, zone + Math.max(0, Math.min(1, (r - .245) / (.475 - .245))))); } if (prev) for (let i = 0; i < N; i++) T.quad(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row; } }
  // a lug: list of sections [v, a0, a1, h] running across the tread; a in metres of circumference. Drafted walls, chamfered top.
  const lug = (secs, ac, side, e0 = true, e1 = true) => {
    if (lo && secs.length > 2) secs = secs.length > 4 ? [secs[0], secs[2], secs[secs.length - 1]] : [secs[0], secs[secs.length - 1]];
    const rows = secs.map(([v, a0, a1, h], k) => { const f = k === 0 ? 1 : k === secs.length - 1 ? -1 : 0, d = .0035, ch = .0025, vv = side * v, vt = side * (v + f * .003), A = x => (ac + x) / R; sec(vt, h, S); const nx = S.nx, nr = S.nr, u0 = 4 + (k / (secs.length - 1)) * .9;
      const q = [V(A(a0 - d), vv, -.004, 0, 0, -1, .25, u0, 0), V(A(a0), side * (v + f * .001), h - ch, .8, 0, -1, .35, u0, .02), V(A(a0 + ch), vt, h, 1, nx, -.12, nr, u0, .05), V(A(a1 - ch), vt, h, 1, nx, .12, nr, u0, .95), V(A(a1), side * (v + f * .001), h - ch, .8, 0, 1, .35, u0, .98), V(A(a1 + d), vv, -.004, 0, 0, 1, .25, u0, 1)]; return q; });
    for (let k = 0; k < rows.length - 1; k++) for (let i = lo ? 1 : 0; i < 5 - (lo ? 1 : 0); i++) { if (lo && i !== 2) { if (i === 1) T.quad(rows[k][0], rows[k][2], rows[k + 1][2], rows[k + 1][0]); else T.quad(rows[k][3], rows[k][5], rows[k + 1][5], rows[k + 1][3]); } else T.quad(rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i]); }
    for (const [k, f, on] of [[0, -1, e0], [rows.length - 1, 1, e1]]) { if (!on) continue; const [v, a0, a1, h] = secs[k], A = x => (ac + x) / R; sec(side * v, 0, S); const tx = side * f * Math.max(.2, S.nr), tr = -f * Math.abs(S.nx); const n = [tx, 0, tr + .25]; const b0 = V(A(a0 - .003), side * (v + f * .003), -.004, 0, ...n, 5, 0), b1 = V(A(a1 + .003), side * (v + f * .003), -.004, 0, ...n, 5, 1), t1 = V(A(a1 - .001), side * (v - f * .001), h - .002, .8, ...n, 5.1, 1), t0 = V(A(a0 + .001), side * (v - f * .001), h - .002, .8, ...n, 5.1, 0); T.quad(b0, b1, t1, t0); if (!lo) T.quad(t0, t1, rows[k][3], rows[k][2]); }
  };
  const P = TAU * R / pitches, H = .0195;
  for (let i = 0; i < pitches; i++) for (const s of [-1, 1]) {
    const c = i * P + (s > 0 ? P * .5 : 0), j = (i * 7 % 3 - 1) * .0025; // slight pitch jitter, as real tyres have to break up the hum
    // centre blocks: interlocking hooked chevrons
    lug([[.006, -.036, .016, H], [.036, -.026, .030, H], [.046, -.012, .036, H], [.072, .000, .044, H]], c + j, s);
    lug([[.014, .034, .062, H], [.040, .046, .078, H], [.066, .060, .092, H]], c + j, s);
    // shoulder lugs: long scoop wrapping over the shoulder, then a stepped short one
    lug([[.086, -.034, .026, H], [.128, -.026, .030, H], [.156, -.024, .030, H * .95], [.178, -.022, .028, H * .72], [.206, -.016, .022, H * .42]], c + j, s);
    lug([[.092, .050, .096, H], [.130, .056, .100, H], [.154, .058, .098, H * .92], [.176, .062, .094, H * .6]], c + j, s);
    if (lo) continue;
    // side biters
    lug([[.214, -.020, .012, .0075], [.236, -.014, .006, .0070], [.262, -.010, -.002, .0045]], c, s); lug([[.196, .062, .092, .0085], [.226, .066, .086, .0070]], c, s);
    lug([[.050, -.030, -.020, H * .35], [.080, -.018, -.008, H * .35]], c + P * .02, s); // tie bar
  }
}

export function buildWheel(W) { // aSur is standard here (rim uses the common opaque shading)
  const lo = W.detail < .7, sg = lo ? 36 : 48, fr = .222;
  W.use(M.rim); // barrel: outer flange -> drop centre -> inner flange (faces the hub: profile listed so normals point inwards), plus outside
  W.lathe([[.224, .128], [.212, .122], [.204, .105], [.198, .06], [.186, .02], [.186, -.05], [.200, -.09], [.206, -.125], [.224, -.134]], sg, { axis: 'x', crease: 50 }); // inner surface
  W.lathe([[.236, -.140], [.236, -.130], [.226, -.128], [.226, -.02]].map(p => p), sg, { axis: 'x', crease: 40 });
  // beadlock ring with bolts
  W.use(M.beadlock).lathe([[.250, .138], [.254, .146], [.252, .156], [.246, .161], [.216, .161], [.210, .157], [.208, .146], [.208, .13]], sg, { axis: 'x', crease: 38, wear: 1 });
  const nb = lo ? 0 : 24; for (let i = 0; i < nb; i++) { const a = i / nb * TAU; W.use(M.zinc).bolt([.1605, .231 * Math.cos(a), .231 * Math.sin(a)], [1, 0, 0], .0072); }
  // face: dished disc with 8 forged spokes and windows between them
  W.use(M.rim); const ns = 8;
  W.lathe([[.0, .070], [.088, .070], [.094, .066], [.098, .052]], lo ? 16 : 32, { axis: 'x', crease: 30, wear: 1 });
  for (let i = 0; i < ns; i++) { const a = i / ns * TAU; W.push(rotX(a)); for (const k of lo ? [0] : [-1, 1]) { const w0 = lo ? .030 : .013, w1 = lo ? .036 : .015, o0 = k * .015, o1 = k * .030; W.hexa([[.036, .080, o0 - w0], [.068, .080, o0 - w0 * .8], [.060, .206, o1 - w1], [.108, .206, o1 - w1 * .8], [.036, .080, o0 + w0], [.068, .080, o0 + w0 * .8], [.060, .206, o1 + w1], [.108, .206, o1 + w1 * .8]], .006); } W.pop(); }
  W.lathe([[.200, .050], [.200, .108], [.206, .112]], sg, { axis: 'x' }); W.lathe([[.206, .114], [.192, .108], [.192, .060]].map(p => p), sg, { axis: 'x', crease: 30, wear: 1 });
  // hub: lug nuts, locking hub cap
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .26; W.use(M.lug).at([.070, .066 * Math.cos(a), .066 * Math.sin(a)], null, g => g.lathe([[.0125, 0], [.0115, .006], [.0105, .022], [.006, .026], [0, .026]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  W.use(M.hubcap).lathe([[.044, .066], [.044, .086], [.040, .092], [.036, .093], [.035, .110], [.031, .114], [0, .115]], lo ? 12 : 24, { axis: 'x', crease: 35, wear: 1 }); if (!lo) { W.use(M.alu).at([.1155, 0, 0], null, g => { g.rbox(0, 0, 0, .008, .048, .013, .002); g.rbox(0, 0, 0, .006, .013, .048, .002); }); }
  // brake disc (vented, drilled) rides with the wheel
  W.use(M.disc).lathe([[.060, -.082], [.165, -.082], [.166, -.080], [.166, -.060], [.165, -.058], [.095, -.058]], lo ? 18 : 40, { axis: 'x', crease: 40 }); W.use(M.cast).lathe([[.095, -.058], [.090, -.054], [.085, -.030], [.03, -.02]], 20, { axis: 'x' }); if (!lo) for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, r = .115 + (i % 3) * .017; W.use(M.voidBlack).at([-.0818, r * Math.cos(a), r * Math.sin(a)], null, g => g.lathe([[.0042, 0], [0, -.0004]].reverse(), 6, { axis: 'x' })); }
  // valve stem, balance weights
  if (!lo) W.use(M.hose).tube([[.10, .19, .0], [.135, .185, .0]], .004, { seg: 6 });
}
import { Matrix4 } from 'three';
const rotX = a => new Matrix4().makeRotationX(a);
