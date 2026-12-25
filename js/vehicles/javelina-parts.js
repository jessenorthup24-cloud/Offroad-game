// Javelina palette, hard points, bone map and small helpers shared by its files.
import * as THREE from 'three';
import { mat, v3 } from '../truck-geo.js';
import { M, BONE as B } from '../truck-parts.js';
import { ZF, ZR, HT, Y } from './javelina-spec.js';

export const C = {
  frame: mat('#1b1c1e', .44, .25, { wear: .55, k: 3 }), arm: mat('#202226', .42, .3, { wear: .6, k: 3 }), poly: mat('#17181a', .66, 0, { k: 2 }), polyLt: mat('#2b2d30', .62, 0, { k: 2 }), gloss: mat('#0b0c0d', .22, 0, { wear: .3 }),
  alu: mat('#a3a5a4', .40, .95, { k: 3, wear: .3 }), bare: mat('#b9bbba', .28, 1, { wear: .2 }), cast: mat('#6f716f', .58, .85, { k: 3, wear: .2 }), castDk: mat('#36383a', .56, .6, { k: 3, wear: .6 }), black: mat('#121315', .52, .35, { k: 3, wear: .8 }), bronze: mat('#8a6a3a', .38, .85, { k: 3, wear: .3 }),
  spring: mat('#d5d2c6', .36, .1, { wear: .3 }), can: mat('#8d8a84', .38, .95, { k: 3, wear: .2 }), pipe: mat('#6e5a49', .48, .9, { k: 3 }), rubber: mat('#101011', .82, 0, { k: 4 }), hose: mat('#151617', .58, 0, { k: 4 }), vinyl: mat('#1a1b1d', .72, 0, { k: 4, mud: .55 }), grip: mat('#25272a', .92, 0, { k: 1, mud: .6 }), pip: mat('#8c8f8f', .7, 0, { mud: .6 }), grey: mat('#6d7072', .5, .2, { wear: .4 }), light: mat('#c9c8c1', .5, 0, { wear: .3 }), red: mat('#8d2018', .45, .1, { wear: .4 }),
  lens: mat('#4d565d', .05, 0, { k: 1 }), drl: mat('#dfe5ea', .16, 0, { k: 2 }), tail: M.lampTail, brake: M.lampBrake, mesh: mat('#0c0d0e', .6, .4, { mud: 1, k: 3 }),
};

// bones, order FL FR RL RR
export const K = { ua: [B.AXF, B.AXR, B.DST, B.PNT], la: [B.AXT, B.TCT, B.BML, B.BMR], kn: [B.KNL, B.KNR, B.KNL3, B.KNR3], hs: [B.FLAP0, B.FLAP0 + 1, B.FLAP0 + 2, B.FLAP0 + 3], tr: [B.PIT, B.ANT], fan: B.WIPL, thumb: B.TCF, levR: B.TCR, levL: B.PNF, dsF: B.DSF, dsR: B.DSR };

// suspension hard points of the right-hand side at ride height (mirror x for the left). z is relative to the axle line
export const S = {
  U0: [.165, .190], U1: [HT - .028, Y + .086], L0: [.145, .032], L1: [HT - .028, Y - .084], uz: .100, lz: .128,
  eyeF: [.338, .180, 0], topF: [.206, .515, .012], eyeR: [.342, .180, 0], topR: [.212, .520, -.020],
  cvI: [.112, .056], cvO: [HT - .068, Y], tieO: [HT - .070, Y + .012, .108],
};
export const RAKE = .30, WHEEL_C = [0, .780, -.340], WHEEL_TILT = RAKE - Math.PI / 2, onPost = d => [0, WHEEL_C[1] - Math.cos(RAKE) * d, WHEEL_C[2] - Math.sin(RAKE) * d];
export const PITD = .690, pit = onPost(PITD), TIE = [.048, pit[1] - .012, pit[2] + .030];
const SH = (s, e) => { const f = e ? S.eyeR : S.eyeF, t = e ? S.topR : S.topF, z = e ? ZR : ZF; return { top: [s * t[0], t[1], z + t[2]], bot: [s * f[0], f[1], z + f[2]] }; };
export const HARD = { shock: [SH(-1, 0), SH(1, 0), SH(-1, 1), SH(1, 1)], tcF: [0, .058, -.24], pinF: [0, .058, -.57], tcR: [0, .058, .24], pinR: [0, .058, .57], pitman: [0, 0, 0] };
export const DIAL = { rpm: [-.054, .742, -.428], spd: [.054, .742, -.428], tilt: -.92 };

export const mirror = (G, s, fn) => { G.push(new THREE.Matrix4().makeScale(s, 1, 1)); fn(G); G.pop(); };
// smooth curve through [t, a, b, ...] knots: returns f(t, k) for column k
export function spl(Kn) { const n = Kn.length, m = Kn[0].length - 1, T = Array.from({ length: m }, (_, k) => Kn.map((q, i) => { const a = Kn[Math.max(0, i - 1)], b = Kn[Math.min(n - 1, i + 1)]; return (b[k + 1] - a[k + 1]) / (b[0] - a[0]); }));
  return (t, k = 0) => { let i = 0; while (i < n - 2 && t > Kn[i + 1][0]) i++; const a = Kn[i], b = Kn[i + 1], h = b[0] - a[0]; if (t <= Kn[0][0]) return Kn[0][k + 1] + (t - Kn[0][0]) * T[k][0]; if (t >= Kn[n - 1][0]) return Kn[n - 1][k + 1] + (t - Kn[n - 1][0]) * T[k][n - 1]; const u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[k + 1] + (u3 - 2 * u2 + u) * h * T[k][i] + (3 * u2 - 2 * u3) * b[k + 1] + (u3 - u2) * h * T[k][i + 1]; }; }
// smooth |x| ramp: 0 below 0, x above, rounded over w
export const ramp = (t, w = .008) => .5 * (t + Math.sqrt(t * t + w * w));
// path through points, parameter = chord length
export function arcPath(P) { let s = 0; const Kn = P.map((p, i) => { if (i) s += Math.hypot(...p.map((v, k) => v - P[i - 1][k])); return [s, ...p]; }), f = spl(Kn); f.L = s; f.at = Kn.map(q => q[0]); return f; }
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const X8 = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]];
// weld bead ring where tubes meet, hose clamp, cable
export const cable = (O, p, r = .0032, m = C.hose, f = .06) => O.detail < .7 && r < .0036 ? O : O.use(m).tube(p, r, { seg: 5, f, bend: 4 });
export { M, B, v3, THREE };
