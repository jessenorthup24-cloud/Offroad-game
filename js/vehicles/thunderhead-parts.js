// Thunderhead palette, bone map, hard points of the suspension, and the master surfaces of the shell.
import { mat, v3 } from '../truck-geo.js';
import { BONE as B } from '../truck-parts.js';
import { ZF, ZR, HT, Y } from './thunderhead-spec.js';

export const C = {
  // P mesh (clear-coated) colours that stay when the paint changes
  dark: mat('#17191c', .40, 0, { wear: .7, clear: 1 }), slate: mat('#56636d', .40, .1, { wear: .7, clear: 1 }), pale: mat('#a9adad', .40, .1, { wear: .7, clear: 1 }),
  // structure
  tube: mat('#2b2d2f', .44, .25, { wear: .9, k: 3 }), tubeIn: mat('#2b2d2f', .44, .25, { wear: .5, k: 3, mud: .25 }), arm: mat('#8d8f8d', .40, .75, { wear: .6, k: 3 }), armDk: mat('#4b4d4d', .48, .7, { wear: .7, k: 3 }), raw: mat('#a6a7a3', .40, .95, { wear: .3, k: 3, mud: .8 }), rawDk: mat('#5d5f5d', .46, .9, { wear: .5, k: 3 }),
  carbon: mat('#131415', .32, .1, { k: 2, wear: .2, mud: .5 }), satin: mat('#151617', .50, .2, { wear: .8, k: 3 }), glassIn: mat('#1b1c1d', .85, 0, { k: 2, mud: .9 }), floor: mat('#868783', .50, .9, { wear: .5, k: 3, mud: .6 }),
  // hydraulics
  body: mat('#c0c1be', .24, .95, { mud: .9 }), can: mat('#2f3338', .34, .8, { wear: .3 }), clamp: mat('#1a1b1c', .40, .7, { wear: .6 }), fitA: mat('#1f4f86', .30, .9), fitB: mat('#8f2219', .32, .8), braid: mat('#8b8c88', .55, .8, { k: 3 }),
  strap: mat('#a3601a', .86, 0, { k: 1 }), belt: mat('#1f4f86', .82, 0, { k: 1, mud: .15 }), pad: mat('#1b1b1c', .92, 0, { k: 1, mud: .15 }), suede: mat('#232222', .96, 0, { k: 1, mud: .1 }), foam: mat('#24262a', .90, 0, { k: 4, mud: .2 }),
  fin: mat('#3a3b3a', .62, .7, { mud: .8 }), bottle: mat('#8f1d14', .34, .1, { wear: .4 }), cell: mat('#1f2021', .62, 0, { k: 2, wear: .2 }), header: mat('#8a7762', .42, .9, { k: 3 }), heat: mat('#b7b3a4', .60, .5, { k: 1 }),
  optic: mat('#6a747b', .05, 0, { k: 1 }), roofOptic: mat('#78838a', .06, 0, { k: 5 }), amber: mat('#b4560d', .10, 0, { k: 4 }), mesh: mat('#0d0e0e', .55, .5, { mud: .6 }),
};

// free bones of a rear-drive truck with a split front axle (see LEISURE.md): every arm, damper and lever has its own
export const BN = {
  LA: [B.AXF, B.AXT], UA: [B.KNL3, B.KNR3], KN: [B.KNL, B.KNR], TA: [B.BML, B.BMR],
  CB: [B.SHB, B.SHB + 1, B.SHB + 2, B.SHB + 3], CR: [B.SHR, B.SHR + 1, B.SHR + 2, B.SHR + 3], BP: [B.DST, B.PNT, B.TCT, B.DSF],
  RACK: B.PIT, ARF: [B.PNF, B.TCF], ARR: [B.FLAP0 + 2, B.FLAP0 + 3], FAN: [B.FLAP0, B.FLAP0 + 1],
};

// hard points, right-hand side (mirror x for the left)
export const HP = {
  loIn: [.250, -.108], loHalf: .285, loBall: [HT - .125, Y - .092, ZF], upIn: [.365, .135], upHalf: .305, upBall: [HT - .125, Y + .142, ZF],
  tieK: [HT - .165, Y + .010, ZF - .168], tieR: [.315, .010, ZF - .192],
  coilF: { top: [.488, .655, ZF + .080], bot: [.665, -.098, ZF + .080] }, bypF: { top: [.488, .655, ZF - .080], bot: [.665, -.098, ZF - .080] },
  armP: [.700, -.045, .420], armA: [.700, Y - .012, ZR - .118],
  coilR: { top: [.600, 1.030, .925], bot: [.690, .012, 1.105] }, bypR: { top: [.600, 1.030, 1.095], bot: [.690, .012, 1.285] },
  upLinkF: [.400, .175, .560], upLinkA: [.115, Y + .175, ZR - .02],
  arbF: { y: .225, z: ZF - .430, r: .29, x: .500, q: [.500, -.102, ZF - .140] }, arbR: { y: .290, z: .665, r: .26, x: .622, q: [.622, -.040, .925] },
  tcR: [0, .012, .300], pinR: [0, Y + .012, ZR - .305], fan: [[-.262, .985, .872], [.262, .985, .872]], fanTilt: -.32,
};
// the trailing arms swing the axle on an arc: how far the hub moves along z when it has risen dy
const rz = HP.armA[2] - HP.armP[2], ry = HP.armA[1] - HP.armP[1], RL = Math.hypot(rz, ry);
export const hubZ = (axle, dy) => axle ? Math.sqrt(Math.max(.2, RL * RL - (ry + dy) ** 2)) - rz : 0;

// ---- small curve kit ---------------------------------------------------------------------------------------------------------
// smooth curve through [t, value] points (monotone cubic, clamped ends)
export function crv(P) { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return t => { if (t <= P[0][0]) return P[0][1] + m[0] * (t - P[0][0]); if (t >= P[n - 1][0]) return P[n - 1][1] + m[n - 1] * (t - P[n - 1][0]); let i = 0; while (t > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], s = (t - P[i][0]) / h, a = s * s, b = a * s; return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + s) * h * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h * m[i + 1]; }; }
export const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// position along a section polyline: K = distances of the corners, Q = the corners [x, y], w = rounding half widths
function along(v, K, Q, w, o) { let i = 1; while (i < K.length - 1 && v > K[i]) i++; const at = (u, k) => { const a = Q[k - 1], b = Q[k], f = (u - K[k - 1]) / (K[k] - K[k - 1]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  for (let k = 1; k < K.length - 1; k++) if (Math.abs(v - K[k]) < w[k]) { const p = at(K[k] - w[k], k), q = at(K[k] + w[k], k + 1), c = Q[k], t = (v - K[k] + w[k]) / (2 * w[k]), u = 1 - t; o[0] = u * u * p[0] + 2 * u * t * c[0] + t * t * q[0]; o[1] = u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]; return o; }
  const p = at(v, i); o[0] = p[0]; o[1] = p[1]; return o; }

// ---- master surfaces ---------------------------------------------------------------------------------------------------------
// One chamfered shoulder runs the whole length of the truck: wings, doors and bedsides share it.
export const CH = .120, CW = .115, BW = .935;                                  // chamfer height and width, half width of the cab
export const bonnetC = crv([[-2.34, .552], [-2.12, .655], [-1.80, .745], [-1.50, .800], [-1.10, .845], [-.68, .880]]);
export const bonnetY = (x, z) => bonnetC(z) - .020 * (x / .58) ** 2 + .034 * sst(.335, .285, Math.abs(x)) * sst(-2.16, -1.92, z);
export const faceZ = (x, y) => -2.345 + .110 * (x / 1.02) ** 2 + .30 * Math.max(0, y - .36) ** 2 + .34 * Math.max(0, .36 - y) ** 1.5;
export const crownF = crv([[-2.34, .575], [-2.22, .648], [-2.02, .780], [-1.82, .885], [-1.58, .932], [-1.15, .940], [-.85, .930], [-.64, .920]]);
export const wideF = crv([[-2.34, 1.035], [-2.15, 1.110], [-1.92, 1.225], [-1.70, 1.250], [-1.25, 1.250], [-1.02, 1.205], [-.82, 1.050], [-.64, BW]]);
export const crownR = crv([[.62, .920], [.90, .932], [1.25, .945], [1.70, .945], [2.15, .925], [2.45, .895]]);
export const wideR = crv([[.62, BW], [.80, 1.040], [1.02, 1.200], [1.25, 1.250], [1.95, 1.250], [2.25, 1.215], [2.46, 1.150]]);
export const tuck = (y, X) => (X - .905) * .62 * sst(.60, .02, y) + .035 * sst(.30, -.10, y);
const _q = [0, 0], KF = [0, .27, .59, .77, 1.9], WF = [0, .035, .030, .030], KR = [0, .36, .54, 1.7], WR = [0, .030, .030];
// front wing: u = z, v = distance across the section from the bonnet joint (0), over the crown, down the chamfer (.77) and down the side
export const wingF = (z, v, o) => { const c = crownF(z), X = wideF(z), hb = bonnetY(.58, z), cr = Math.max(c, hb + .012); if (v > .80) { const y = cr - CH - (v - .77); return o.set(X - tuck(y, X), y, z); } along(v, KF, [[.58, hb], [.80, cr], [X - CW, cr + .004], [X, cr - CH], [X, cr - CH - 1.13]], WF, _q); if (v > .74) _q[0] -= tuck(_q[1], X) * sst(.74, .80, v); return o.set(_q[0], _q[1], z); };
export const vF = (z, y) => .77 + Math.max(crownF(z), bonnetY(.58, z) + .012) - CH - y;
export const wingR = (z, v, o) => { const c = crownR(z), X = wideR(z); if (v > .57) { const y = c - CH - (v - .54); return o.set(X - tuck(y, X), y, z); } along(v, KR, [[.745, c - .008], [X - CW, c + .004], [X, c - CH], [X, c - CH - 1.16]], WR, _q); if (v > .51) _q[0] -= tuck(_q[1], X) * sst(.51, .57, v); return o.set(_q[0], _q[1], z); };
export const vR = (z, y) => .54 + crownR(z) - CH - y;
wingF.cuts = [.235, .27, .305, .56, .59, .62, .74, .77, .80]; wingR.cuts = [.33, .36, .39, .51, .54, .57];
// cab side: u = z, v = y
export const cabX = y => { const a = BW - tuck(y, BW), top = BW - CW; if (y < .775) return a; if (y < .825) { const t = (y - .775) / .05; return a + (BW - .0245 * CW / CH - a) * t * t * .98; } if (y < .895) return BW - (y - .80) * CW / CH; if (y < .945) { const t = (y - .895) / .05, p = BW - .095 * CW / CH, q = top - .025 * .27, u = 1 - t; return u * u * p + 2 * u * t * top + t * t * q; } return top - (y - .92) * .27; };
export const cab = d => { const f = (z, y, o) => o.set(cabX(y) + d, y, z); f.cuts = [.775, .800, .825, .895, .920, .945]; return f; };
export const screenZ = (x, y) => -.640 + (y - .92) * .80 + .055 * (x / .75) ** 2;
export const roofY = (x, z) => 1.392 - .020 * (x / .72) ** 2 - .014 * sst(-.12, -.34, z) - .010 * sst(.40, .66, z);

// move a surface outwards along its normal (decals, inner skins)
const _a = v3(0, 0, 0), _b = v3(0, 0, 0), _c = v3(0, 0, 0), _d = v3(0, 0, 0);
export function off(S, d, hint) { const H = v3(...hint), h = .002; const f = (u, v, o) => { S(u + h, v, _a); S(u - h, v, _b); _a.sub(_b); S(u, v + h, _c); S(u, v - h, _d); _c.sub(_d); _a.cross(_c).normalize(); if (_a.dot(H) < 0) _a.negate(); const x = _a.x, y = _a.y, z = _a.z; S(u, v, o); return o.set(o.x + x * d, o.y + y * d, o.z + z * d); }; f.cuts = S.cuts; return f; }
export const X8 = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
export const ring = (n, cx, cy, rx, ry, o = {}) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283185; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), { c: 0, ...o }]; });
