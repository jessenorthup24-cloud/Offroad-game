// Jackrabbit: hard points every file is built around, palette, and three small modelling helpers (boxed beam, skin with thickness, coil).
import * as THREE from 'three';
import { mat, v3 } from '../truck-geo.js';
import { ZF, ZR, Y } from './jackrabbit-spec.js';

// ---- steering head: axis through H0 along DA, 27 degrees of rake; F(d,x,f) = point d up the axis, x to the side, f forward of it
export const RAKE = 27 * Math.PI / 180, CR = Math.cos(RAKE), SR = Math.sin(RAKE), H0 = [0, .62, -.392], HEAD_TILT = RAKE - Math.PI / 2;
export const F = (d, x = 0, f = 0) => [x, H0[1] + CR * d + SR * f, H0[2] + SR * d - CR * f];
export const RF = .350, RR = .335, WF = .090, WR = .132;                          // drawn tyre sizes: 90/90-21 and 130/80-18
export const HUBF = [0, Y - (.345 - RF), ZF], HUBR = [0, Y - (.345 - RR), ZR];     // drawn hubs at ride height
{ /* axle in head coordinates */ } const ay = HUBF[1] - H0[1], az = HUBF[2] - H0[2];
export const AXD = ay * CR + az * SR, AXO = ay * SR - az * CR, LEG = .100, LOFF = .030;   // axle along / ahead of the steering axis, half leg spacing, legs ahead of the axis
// ---- rear end (y,z): swing-arm pivot, rocker on the arm, rod from the frame, shock eyes
export const PIV = [.085, .165], RKA = [.008, .296], RKB = [-.040, .319], RKC = [-.002, .216], RODF = [-.025, .136], SHT = [.470, .155];
export const ARM = Math.hypot(HUBR[2] - PIV[1], HUBR[1] - PIV[0]);
export const CSP = [.093, .092], CSR = .0382, RSR = .1188, CX = -.089, PITCH = .015875;   // counter-shaft sprocket (y,z), sprocket radii, chain line
export const GRIP = [.335, .893, -.232], BARDIR = [1, -.07, .20], PEG = [.215, .062, .105];

export const C = {
  alloy: mat('#969897', .40, .95, { wear: .2 }), alloyLt: mat('#b2b3b0', .34, .95, { wear: .2 }), billet: mat('#2a2b2d', .38, .55, { wear: .7 }), engine: mat('#55565a', .56, .7, { wear: .5, k: 3 }), cover: mat('#2b2a29', .50, .55, { wear: .8, k: 3 }), barrel: mat('#6e6f70', .62, .8, { k: 3 }), headCov: mat('#1f2021', .48, .3, { wear: .8, k: 3 }),
  black: mat('#141516', .50, 0, { wear: .15, k: 2 }), bone: mat('#cfccc0', .44, 0, { wear: .5, k: 2 }), dark: mat('#1f2123', .56, 0, { wear: .3, k: 2 }), rib: mat('#0c0c0d', .72, 0, { k: 4 }),
  cover1: mat('#191a1c', .86, 0, { k: 4 }), seam: mat('#2c2e31', .92, 0, { k: 1 }), foam: mat('#0d0d0e', .95, 0, { k: 1 }),
  steel: mat('#6d6b66', .42, .95, { k: 3 }), pipe: mat('#8d7f70', .34, .95, { k: 3 }), pipeHot: mat('#6a5464', .32, .95, { k: 3 }), can: mat('#9a948b', .30, .97, { wear: .2 }), carbon: mat('#0f1011', .30, .1, { k: 2, wear: .2 }),
  chain: mat('#54524c', .40, .92, { wear: .3 }), roller: mat('#8f6c34', .42, .9), sprk: mat('#a7a9a8', .36, .95, { wear: .5 }), disc: mat('#8f8f8c', .28, 1), caliper: mat('#2b2c2e', .46, .55, { wear: .7, k: 3 }), pad: mat('#a88b48', .5, .8),
  fork: mat('#9a7a3c', .30, .82, { wear: .25 }), slide: mat('#d2d4d5', .06, 1, { mud: .5 }), lug: mat('#77787a', .52, .9, { k: 3, wear: .3 }), rim: mat('#1b1c1e', .36, .55, { wear: .9 }), spoke: mat('#c4c6c7', .24, 1), nip: mat('#a8391f', .42, .1), nipple: mat('#8b8c8c', .35, .95), hub: mat('#3a3b3d', .42, .8, { wear: .4, k: 3 }),
  spring: mat('#e2dccb', .40, .1, { wear: .5 }), hose: mat('#101011', .62, 0, { k: 4 }), braid: mat('#8f9294', .36, .9), cable: mat('#161617', .48, 0), rad: mat('#26282a', .60, .5, { k: 3 }), fin: mat('#0a0a0b', .8, .2), grip: mat('#17181a', .84, 0, { k: 4 }), lens: mat('#b9c6cd', .05, 0, { k: 1 }), hole: mat('#050505', .95, 0, { mud: .4 }),
  sticker: mat('#d8d4c6', .30, 0, { k: 2, wear: .4 }), gold: mat('#b08d3e', .34, .9, { wear: .3 }), lcd: mat('#c3d0d4', .4, 0, { k: 2, mud: 0 }), lcdRed: mat('#b03316', .4, 0, { k: 2, mud: 0 }), zinc: mat('#9c9d99', .40, 1, { wear: .2 }),
};

const _t = v3(), _u = v3(), _s = v3(), _n = v3(), _p = v3();
// Boxed beam with rounded edges along stations [x,y,z,w,h]: w across, h along `up`. spline = in-between stations per span; bev = chamfered ends
export function beam(g, st, { r = .006, k = 2, up = [0, 1, 0], spline = 0, bev = .003, caps = true, wear = .5 } = {}) {
  const lo = g.detail < .7; if (lo) { k = Math.min(k, 1); spline = Math.min(spline, 2); }
  let S = st.map(s => s.slice(0, 5)); if (spline) { const o = [], n = S.length, at = i => S[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n - 1; i++) for (let j = 0; j < spline; j++) { const t = j / spline, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); o.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } o.push(S[n - 1]); S = o; }
  if (bev && !lo && caps) { const e = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), f = Math.min(.4, bev / L); return a.map((v, i) => v + (b[i] - v) * f); }, n = S.length, a = S[0], b = S[n - 1]; const A = e(a, S[1]), B = e(b, S[n - 2]); const inn = s => [s[0], s[1], s[2], s[3] - bev * 1.6, s[4] - bev * 1.6]; S = [inn(a), A, ...S.slice(1, -1), B, inn(b)]; }
  const n = S.length, rows = [], P = S.map(s => v3(s[0], s[1], s[2])), U = v3(...up), frames = [];
  for (let i = 0; i < n; i++) { _t.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); const s = v3().crossVectors(_t, U).normalize(), u = v3().crossVectors(s, _t).normalize(); frames.push([s, u, _t.clone()]); }
  const ring = (w, h) => { const q = Math.min(r, w * .49, h * .49), o = []; for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let j = 0; j <= k; j++) { const a = (a0 + j / k) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); o.push([cx * (w / 2 - q) + q * c, cy * (h / 2 - q) + q * s, c, s]); } return o; };
  const R = S.map(s => ring(s[3], s[4])), m = R[0].length; let L = 0;
  const pos = R.map((q, i) => q.map(([a, b]) => v3().copy(P[i]).addScaledVector(frames[i][0], a).addScaledVector(frames[i][1], b)));
  for (let i = 0; i < n; i++) { if (i) L += P[i].distanceTo(P[i - 1]); const row = []; let c = 0; for (let j = 0; j <= m; j++) { const q = R[i][j % m], [s, u] = frames[i]; _p.copy(pos[i][j % m]); _n.copy(s).multiplyScalar(q[2]).addScaledVector(u, q[3]); _u.subVectors(pos[Math.min(n - 1, i + 1)][j % m], pos[Math.max(0, i - 1)][j % m]); _n.addScaledVector(_u, -_n.dot(_u) / Math.max(1e-9, _u.lengthSq())).normalize(); if (j) c += pos[i][j % m].distanceTo(pos[i][j - 1]); const corner = Math.abs(q[2]) > .05 && Math.abs(q[3]) > .05; row.push(g.vert(_p.x, _p.y, _p.z, _n.x, _n.y, _n.z, c, L, corner || i === 0 || i === n - 1 ? wear : 0)); } rows.push(row); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) g.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  if (caps) for (const [i, d] of [[0, -1], [n - 1, 1]]) { const t = frames[i][2], id = pos[i].map((p, j) => g.vert(p.x, p.y, p.z, t.x * d, t.y * d, t.z * d, R[i][j][0], R[i][j][1], 0)); for (let j = 1; j < m - 1; j++) g.tri(id[0], id[j], id[j + 1]); }
  return g;
}
// Moulded plastic skin: f(u,v,out) is the outer face, th its thickness (inwards, away from `out`), all four edges closed and rounded off by the normals
export function skin(g, nu, nv, f, th, hint, { wear = .8, inner = null } = {}) {
  const d = g.detail; nu = Math.max(2, Math.round(nu * Math.min(1, d + .12))); nv = Math.max(2, Math.round(nv * Math.min(1, d + .12)));
  const H = v3(...hint), P = [], N = [], e = .004, a = v3(), b = v3(), c = v3(), at = (i, j) => i * (nv + 1) + j;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = v3(); f(u, v, p); f(Math.min(1, u + e), v, a); f(Math.max(0, u - e), v, b); a.sub(b); f(u, Math.min(1, v + e), b); f(u, Math.max(0, v - e), c); b.sub(c); P.push(p); N.push(v3().crossVectors(a, b).normalize()); }
  if (N[at(nu >> 1, nv >> 1)].dot(H) < 0) for (const n of N) n.negate();   // one sign for the whole skin: the side walls may well face away from the hint
  const m0 = g.cur; let top = [], bot = [], U = [0]; for (let i = 1; i <= nu; i++) U.push(U[i - 1] + P[at(i, nv >> 1)].distanceTo(P[at(i - 1, nv >> 1)]));
  const W = i => P[at(i, nv)].distanceTo(P[at(i, 0)]);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = P[at(i, j)], n = N[at(i, j)], ed = i === 0 || j === 0 || i === nu || j === nv; top.push(g.vert(p.x, p.y, p.z, n.x, n.y, n.z, U[i], j / nv * W(i), ed ? wear : 0)); }
  if (inner) g.use(inner); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = P[at(i, j)], n = N[at(i, j)]; bot.push(g.vert(p.x - n.x * th, p.y - n.y * th, p.z - n.z * th, -n.x, -n.y, -n.z, U[i], j / nv * W(i), 0)); } g.use(m0);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { g.quad(top[at(i, j)], top[at(i + 1, j)], top[at(i + 1, j + 1)], top[at(i, j + 1)]); g.quad(bot[at(i, j)], bot[at(i + 1, j)], bot[at(i + 1, j + 1)], bot[at(i, j + 1)]); }
  const edge = []; for (let i = 0; i < nu; i++) edge.push([i, 0]); for (let j = 0; j < nv; j++) edge.push([nu, j]); for (let i = nu; i > 0; i--) edge.push([i, nv]); for (let j = nv; j > 0; j--) edge.push([0, j]);
  let q = null, first = null; const M = edge.length; for (let k = 0; k <= M; k++) { const [i, j] = edge[k % M], [i0, j0] = edge[(k + M - 1) % M], [i1, j1] = edge[(k + 1) % M], p = P[at(i, j)], n = N[at(i, j)]; a.subVectors(P[at(i1, j1)], P[at(i0, j0)]); c.crossVectors(a, n).normalize(); b.subVectors(p, P[at(Math.min(nu - 1, Math.max(1, i)), Math.min(nv - 1, Math.max(1, j)))]); if (c.dot(b) < 0) c.negate(); const o = [g.vert(p.x, p.y, p.z, c.x * .8 + n.x * .6, c.y * .8 + n.y * .6, c.z * .8 + n.z * .6, k * .02, 0, wear), g.vert(p.x - n.x * th, p.y - n.y * th, p.z - n.z * th, c.x * .8 - n.x * .6, c.y * .8 - n.y * .6, c.z * .8 - n.z * .6, k * .02, th, wear)]; if (q) g.quad(q[0], q[1], o[1], o[0]); q = o; }
  return g;
}
// coil spring from a to b (points), closed ends
export function coil(g, a, b, R, r, turns, { seg = 6, per = 14 } = {}) {
  const lo = g.detail < .7; per = lo ? 7 : per; const A = v3(...a), B = v3(...b), d = B.clone().sub(A), L = d.length(); d.normalize(); const x = v3(1, 0, 0), y = v3().crossVectors(d, x).normalize(), n = Math.round(turns * per), P = [];
  for (let i = 0; i <= n; i++) { const t = i / n, q = turns * t, e = .75, h = t < e / turns ? .012 * t * turns / e : t > 1 - e / turns ? L - .012 * (1 - t) * turns / e : .012 + (L - .024) * (t - e / turns) / (1 - 2 * e / turns), w = q * Math.PI * 2; P.push(v3().copy(A).addScaledVector(d, h).addScaledVector(x, Math.cos(w) * R).addScaledVector(y, Math.sin(w) * R)); }
  return g.tube(P, r, { seg, f: 0 });
}
export const screw = (g, p, dir, s = .0052) => { if (g.detail > .7) g.use(C.zinc).bolt(p, dir, s); };
// button-head fastener on plastics
export const button = (g, p, dir, r = .0075) => { if (g.detail < .7) return; const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(...dir).normalize()); g.push(new THREE.Matrix4().compose(v3(...p), q, v3(1, 1, 1))); g.use(C.billet).lathe([[r, 0], [r * .9, r * .28], [r * .42, r * .42]], 9, { crease: 30, wear: 1 }); g.use(C.hole).lathe([[r * .42, r * .40], [0, r * .24]], 6); g.pop(); };
// weld bead: a ring of overlapping "coins"
export const bead = (g, pts, r = .0038) => { if (g.detail < .7) return; const P = pts.map(p => v3(...p)), out = []; for (let i = 0; i < P.length - 1; i++) { const n = Math.max(1, Math.round(P[i].distanceTo(P[i + 1]) / .006)); for (let j = 0; j < n; j++) out.push(P[i].clone().lerp(P[i + 1], j / n)); } out.push(P[P.length - 1]); g.use(C.alloyLt).tube(out, r, { seg: 5, f: 0, rad: t => .82 + .30 * Math.abs(Math.sin(t * out.length * 1.6)) }); };
