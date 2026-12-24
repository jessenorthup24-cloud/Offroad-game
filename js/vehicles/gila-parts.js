// Gila palette and lettering.
import { mat } from '../truck-geo.js';
export const C = {
  cream: mat('#cfc6ab', .44, 0, { wear: .8, clear: .8 }), spring: mat('#c9c2aa', .40, .1, { wear: .5 }), link: mat('#2b6f70', .42, .5, { wear: .8, k: 3 }), tube: mat('#17191a', .42, .25, { wear: 1, k: 3 }), filter: mat('#6f2a1c', .85, 0, { k: 1 }),
  liner: mat('#17181a', .86, 0, { k: 2, mud: .8 }), net: mat('#121211', .85, 0, { k: 1, mud: .4 }), hex: mat('#101112', .50, .5, { mud: .5, wear: .3 }), optic: mat('#59626a', .05, 0, { k: 1 }), roofOptic: mat('#6c7478', .06, 0, { k: 5 }), bowl: mat('#1c1e20', .20, .9, { mud: .4 }), amber: mat('#a8510f', .22, 0, { mud: .5 }),
  cable: mat('#85857f', .38, .9), saddle: mat('#6b3f22', .70, 0, { k: 4, mud: .3 }), saddleDk: mat('#3a2415', .75, 0, { k: 4, mud: .3 }), cooler: mat('#b9b6a6', .55, 0, { k: 2, wear: .2 }),
};
const G_ = { G: [[2, 3.4, 1.5, 4, .5, 4, 0, 3.4, 0, .6, .5, 0, 1.5, 0, 2, .6, 2, 1.9, 1.1, 1.9]], I: [[1, 0, 1, 4]], L: [[.1, 4, .1, 0, 1.9, 0]], A: [[0, 0, 1, 4, 2, 0], [.38, 1.35, 1.62, 1.35]] };
// raised letters in local XY, facing +Z
export function letters(g, str, h, w, d, m, gap = 1.5) { g.use(m); const u = h / 4, W = str.length * 2 + (str.length - 1) * gap; let x = -W / 2; for (const c of str) { for (const p of G_[c] || []) for (let i = 0; i < p.length - 2; i += 2) { const x0 = (x + p[i]) * u, y0 = (p[i + 1] - 2) * u, x1 = (x + p[i + 2]) * u, y1 = (p[i + 3] - 2) * u, l = Math.hypot(x1 - x0, y1 - y0), ex = (x1 - x0) / l * w * .5, ey = (y1 - y0) / l * w * .5; g.hexa([[x0 - ex + ey, y0 - ey - ex, 0], [x1 + ex + ey, y1 + ey - ex, 0], [x0 - ex - ey, y0 - ey + ex, 0], [x1 + ex - ey, y1 + ey + ex, 0], [x0 - ex + ey, y0 - ey - ex, d], [x1 + ex + ey, y1 + ey - ex, d], [x0 - ex - ey, y0 - ey + ex, d], [x1 + ex - ey, y1 + ey + ex, d]], 0, { skip: '-z' }); } x += 2 + gap; } }
// eight-sided outline: half size r, corner cut k
export const oct = (r, k = .42, o = {}) => { const c = r * (1 - k); return [[-c, -r], [c, -r], [r, -c], [r, c], [c, r], [-c, r], [-r, c], [-r, -c]].map(p => [...p, { c: 0, ...o }]); };
