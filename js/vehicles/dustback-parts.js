// Dustback: dimensions, master surfaces, materials and small helpers shared by its builders.
// Truck-local metres, forward -Z, right +X, origin at the top of the frame rails midway between the axles.
import * as THREE from 'three';
import { smooth } from '../noise.js';
import { mat, v3 } from '../truck-geo.js';

export const ZF = -1.59, ZR = 1.59, HUB = -.40;      // axles and static hub height
export const FLOOR = .285;                           // top of the tray floor
export const TRAY = { x: .925, z0: .985, z1: 2.66, top: .555, rail: .784, tie: .667 }; // drop-side outer face, ends, side height, rope rail / tie rail heights
export const SCREEN_K = .38;                         // windscreen rake (dz per dy)

// materials that the shared palette does not have
export const X = {
  extr: mat('#a3a5a3', .44, .92, { wear: .35 }), floor: mat('#7f817e', .56, .9, { wear: .5, k: 3 }), bar: mat('#1b1c1d', .40, .25, { wear: 1, k: 3 }),
  grille: mat('#232527', .58, .1, { wear: .4, k: 2 }), steelRim: mat('#a09c90', .50, .35, { wear: .9, k: 3 }), rimRing: mat('#8a867b', .46, .55, { wear: 1, k: 3 }),
  drum: mat('#c4621f', .52, 0, { wear: .3, k: 2 }), drumLid: mat('#d9d6cb', .5, 0, { wear: .2, k: 2 }), skidIron: mat('#4a4844', .62, .7, { wear: .9, k: 3 }), arch: mat('#1f2021', .70, 0, { wear: .05, k: 2 }), flag: mat('#c23f12', .85, 0, { k: 1, mud: .3 }), psp: mat('#77756b', .55, .85, { wear: .8, k: 3 }),
  vinyl: mat('#8b8069', .62, 0, { mud: 0, k: 2 }), vinylDk: mat('#5a5244', .66, 0, { mud: 0, k: 2 }), dashTop: mat('#2e2d2a', .82, 0, { mud: 0, k: 2 }), dashMid: mat('#8a8371', .78, 0, { mud: 0, k: 2 }), metalIn: mat('#9a9484', .5, 0, { mud: 0 }), radio: mat('#121314', .42, 0, { mud: 0 }), print: mat('#e2dcc6', .6, 0, { mud: 0, k: 6 }), printRed: mat('#d0431c', .6, 0, { mud: 0, k: 6 }), amber: mat('#e08a22', .5, 0, { mud: 0, k: 6 }), glassLo: mat('#0d1512', .15, 0, { mud: 0 }), rubberMat: mat('#1b1a18', .9, 0, { mud: .5, k: 4 }), bowl: mat('#3a332a', .12, 0, { mud: .5 }), plateInk: mat('#1d1f22', .6, .1),
};

// ---- master surfaces -------------------------------------------------------------------------------------------------------
const soft = t => { const k = .10; const a = Math.max(0, t + k), lo = t < k ? (t > -k ? a * a / (4 * k) : 0) : t; return lo; }; // rounded max(0,t)
export const ramp = (a, b, v) => { const t = (v - a) / (b - a); return soft(t) - soft(t - 1); };                            // linear ramp with eased ends: folded-metal crease
export const CH = [.565, .655];                                                                                             // the shoulder chamfer
// half-width of the body side: upright flank, one hard chamfer, then a narrower shoulder and glasshouse
export function sideX(z, y) {
  const q = Math.min(.35, y - .30); return .872 - .028 * (q / .4) ** 2 * (q < 0 ? 1 : .3) - .066 * ramp(CH[0], CH[1], y) - .030 * smooth(.04, -.10, y) - .135 * Math.max(0, y - .74) - .006 * (z / 1.6) ** 2 - .034 * smooth(-1.1, -2.36, z);
}
export const SIDE = off => { const f = (z, y, o) => o.set(sideX(z, y) + off, y, z); f.cuts = [.555, .565, .575, .645, .655, .665]; return f; };
export const SIDEc = off => (z, y, o) => o.set(sideX(z, y) + off, y, z);
const hs = z => Math.min(1.05, Math.max(0, (-.68 - z) / 1.62));
export const hoodW = z => 1 - .055 * hs(z);                       // everything on the bonnet tapers toward the nose together
export const HOOD_E = .642;                                       // bonnet shut line at the cowl
export const fenderY = z => .676 - .016 * hs(z) - .006 * hs(z) ** 2;
export function hoodY(v, z, dome = 1) {                           // v = x / hoodW(z)
  const a = Math.abs(v), s = hs(z), y = .754 - .024 * s - .018 * s * s - .010 * (v / .6) ** 2 - .062 * ramp(.565, .636, a) + dome * .050 * (1 - ramp(.232, .300, a)) * ramp(-2.23, -2.05, z) * (1 - ramp(-.86, -.74, z));
  return y - ramp(-2.215, -2.315, z) * Math.max(0, y - .662);   // the leading edge is folded down to the brow like the sides
}
export const HOOD = off => { const f = (z, v, o) => { const x = v * hoodW(z), q = Math.max(0, (-1.5 - z) / .82); return o.set(x, hoodY(v, z) + off, z + .060 * (x / .8) ** 2 * q * q); }; f.cuts = [-.642, -.636, -.565, -.558, -.308, -.300, -.232, -.224, .224, .232, .300, .308, .558, .565, .636, .642]; return f; };
export const screenZ = (x, y) => -.600 + (y - .76) * SCREEN_K - .018 * (1 - (x / .8) ** 2);
export const noseZ = (x, y) => -2.300 + .055 * (x / .8) ** 2 + .030 * (y - .1);
export const roofY = (x, z) => 1.362 - .022 * (x / .74) ** 2 - .010 * ((z - .14) / .5) ** 2;

// square wheel-arch opening with cut corners, sampled from the front foot to the rear foot
export const ARCH = { a: .585, top: .256 };
export function arch(zc, y0, y1, n, grow = 0) {
  const a = ARCH.a + grow, t = ARCH.top + grow, c = .15, p = [[-a, y0], [-a, .055], [-a + c, t], [a - c, t], [a, .055], [a, y1]].map(q => v3(q[0] + zc, q[1], 0));
  const f = fillet(p, .085, n > 14 ? 5 : 2), o = f.map(q => [q.x, q.y]); if (n <= 14) return o;
  const r = []; for (let i = 0; i < o.length - 1; i++) { const A = o[i], B = o[i + 1], k = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / .085)); for (let j = 0; j < k; j++) r.push([A[0] + (B[0] - A[0]) * j / k, A[1] + (B[1] - A[1]) * j / k]); } r.push(o[o.length - 1]); return r;
}
export function fillet(P, f, k) { const o = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1].clone().sub(P[i]), b = P[i + 1].clone().sub(P[i]), la = a.length(), lb = b.length(); a.divideScalar(la); b.divideScalar(lb); const ang = Math.PI - a.angleTo(b), t = Math.min(f * Math.tan(ang / 2), la * .45, lb * .45), s = P[i].clone().addScaledVector(a, t), e = P[i].clone().addScaledVector(b, t); for (let j = 0; j <= k; j++) { const u = j / k; o.push(s.clone().multiplyScalar((1 - u) ** 2).addScaledVector(P[i], 2 * u * (1 - u)).addScaledVector(e, u * u)); } } o.push(P[P.length - 1]); return o; }

// ---- helpers ---------------------------------------------------------------------------------------------------------------
export const symAll = gs => fn => { fn(1); for (const g of gs) g.push(new THREE.Matrix4().makeScale(-1, 1, 1)); fn(-1); for (const g of gs) g.pop(); };
export const flat = { c: 0 };
export const along = (pts, x, y) => pts.map(p => ({ p: v3(...p), x: v3(...x), y: v3(...y) }));      // frames for a straight extrusion
// extrude a closed 2D profile between two points; axes x and y span the profile plane
export function extrude(g, prof, a, b, x, y, o = {}) { const q = [...prof, prof[0]]; let A = 0; for (let i = 0; i < prof.length; i++) A += q[i][0] * q[i + 1][1] - q[i + 1][0] * q[i][1]; g.sweep(A > 0 ? q : q.reverse(), along([a, b], x, y), { crease: 25, wear: 1, ...o, caps: false }); if (o.caps !== false) cap(g, prof, a, b, x, y); }
function cap(g, prof, a, b, x, y) { const X_ = v3(...x), Y_ = v3(...y), A = v3(...a), B = v3(...b), n = B.clone().sub(A).normalize(); for (const [P, s] of [[A, -1], [B, 1]]) { const id = prof.map(q => g.vert(P.x + X_.x * q[0] + Y_.x * q[1], P.y + X_.y * q[0] + Y_.y * q[1], P.z + X_.z * q[0] + Y_.z * q[1], n.x * s, n.y * s, n.z * s, q[0], q[1], 0)); for (const t of THREE.ShapeUtils.triangulateShape(prof.map(q => new THREE.Vector2(...q)), [])) g.tri(id[t[0]], id[t[1]], id[t[2]]); } }
// stroke lettering for dials and plates: flat strips in the local XY plane, facing +Z
const SEG = { a: [0, 1, 1, 1], b: [1, 1, 1, .5], c: [1, .5, 1, 0], d: [0, 0, 1, 0], e: [0, 0, 0, .5], f: [0, .5, 0, 1], g: [0, .5, 1, .5], v: [.5, 1, .5, 0], k: [0, 1, .5, .5], m: [.5, .5, 1, 1], q: [0, .5, 1, 1], r: [0, .5, 1, 0] }, GL = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', D: 'abcdef', U: 'fbcde', S: 'afgcd', T: 'av', A: 'fabcge', C: 'afed', K: 'feqr', R: 'fabger', M: 'febckm', H: 'fbgce', E: 'afged', L: 'fed', P: 'fabge', '-': 'g', ' ': '' };
export function strokes(g, str, cx, cy, h, w = .5, t = .13, gap = .3) { str = String(str); const W = h * w, T = h * t, st = W + h * gap, x0 = cx - (st * (str.length - 1) + W) / 2; [...str].forEach((ch, i) => { for (const k of GL[ch] || '') { const [a, b, c, d] = SEG[k], X0 = x0 + i * st + a * W, Y0 = cy - h / 2 + b * h, X1 = x0 + i * st + c * W, Y1 = cy - h / 2 + d * h, dx = X1 - X0, dy = Y1 - Y0, L = Math.hypot(dx, dy), ux = dx / L * T / 2, uy = dy / L * T / 2; g.quad(g.vert(X0 - ux - uy, Y0 - uy + ux, 0, 0, 0, 1, 0, 0, 0), g.vert(X0 - ux + uy, Y0 - uy - ux, 0, 0, 0, 1, 0, 0, 0), g.vert(X1 + ux + uy, Y1 + uy - ux, 0, 0, 0, 1, 0, 0, 0), g.vert(X1 + ux - uy, Y1 + uy + ux, 0, 0, 0, 1, 0, 0, 0)); } }); }
export const disc = (g, r, n = 24, ri = 0) => { const a = []; for (let i = 0; i <= n; i++) { const t = i / n * 6.28319, c = Math.cos(t), s = Math.sin(t); a.push([g.vert(r * c, r * s, 0, 0, 0, 1, c, s, 0), g.vert(ri * c, ri * s, 0, 0, 0, 1, 0, 0, 0)]); } for (let i = 0; i < n; i++) g.quad(a[i][0], a[i + 1][0], a[i + 1][1], a[i][1]); };
