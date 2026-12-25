// Tarantula rolling stock: 17-inch beadlock with eight milled windows, deep offset and a ring in the car's colour; 43-inch competition tyre with wide voids.
import { Matrix4, MathUtils } from 'three';
import { mat } from '../truck-geo.js';
import { M } from '../truck-parts.js';
import { crawlerTyre } from './gila-wheel.js';
const TAU = Math.PI * 2, face = mat('#1e2022', .40, .6, { wear: .9, k: 3 }), barrel = mat('#8b8c89', .38, .95, { k: 3 }), ring = mat('#b9bab6', .32, .95, { wear: .4, k: 3 });

// long and short shoulder claws alternate; the centre is a staggered pair of hooks, everything stands in deep open voids
export const buildTyre = T => crawlerTyre(T, 15, .0335, (lug, c, j, s, H, i) => {
  const a = i & 1 ? 1 : 0; lug([[.008, -.060, .000, H], [.034, -.052, .014, H], [.058, -.036, .020, H]], c + j, s); lug([[.040, .050, .094, H * .97], [.070, .044, .098, H * .97], [.090, .052, .096, H * .97]], c - j, s);
  lug([[.082, -.052, .008, H], [.118, -.048, .016, H], [.152, -.046, .020, H], [.188, -.043, .018, H * .80], [a ? .262 : .236, -.034, .008, H * .50]], c + j, s); lug([[.108, .046, .100, H], [.142, .048, .104, H], [.172, .050, .102, H * .74], [a ? .206 : .232, .054, .094, H * .44]], c + j, s);
});

export function buildWheel(W) {
  const lo = W.detail < .7, sg = lo ? 32 : 46, ns = 8;
  W.use(barrel).lathe([[.224, .128], [.212, .122], [.205, .105], [.199, .06], [.187, .02], [.187, -.05], [.200, -.09], [.206, -.125], [.224, -.134]], sg, { axis: 'x', crease: 50 }); W.lathe([[.236, -.140], [.236, -.130], [.226, -.128], [.226, -.02]], sg, { axis: 'x', crease: 40 });
  // clamp ring: painted band between two bare lips, 24 screws, eight rock knobs
  W.use(ring).lathe([[.250, .136], [.258, .148], [.256, .158], [.250, .162]], sg, { axis: 'x', crease: 38, wear: 1 }); W.use(M.paint).lathe([[.250, .162], [.226, .1625]], sg, { axis: 'x', crease: 38, wear: 1 }); W.use(ring).lathe([[.226, .1625], [.214, .158], [.209, .13]], sg, { axis: 'x', crease: 38, wear: 1 });
  if (!lo) for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; W.use(M.zinc).bolt([.162, .238 * Math.cos(a), .238 * Math.sin(a)], [1, 0, 0], .0064); }
  // deep-set face
  const fx = r => .030 + .075 * MathUtils.smoothstep(r, .150, .204) + .018 * MathUtils.smoothstep(r, .085, .060), holes = []; for (let i = 0; i < ns; i++) { const a = (i + .5) / ns * TAU, c = Math.cos(a), s = Math.sin(a); holes.push([[.104, -.018], [.160, -.040], [.160, .040], [.104, .018]].map(([r, t]) => [r * c - t * s, r * s + t * c, { c: lo ? .008 : .012, r: .005, d: .024 }])); }
  W.use(face).panel(Array.from({ length: lo ? 28 : 48 }, (_, i, ) => { const n = lo ? 28 : 48, a = i / n * TAU; return [.204 * Math.cos(a), .204 * Math.sin(a), { c: 0, r: .001, d: .002 }]; }), (u, v, o) => o.set(fx(Math.hypot(u, v)), u, v), { hint: [1, 0, 0], holes, tol: .0014, maxLen: .06, step: lo ? 9 : .04, wear: .9 }); W.use(ring).lathe([[.200, .100], [.204, .112], [.209, .124]], sg, { axis: 'x', crease: 30, wear: 1 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; W.use(M.lug).at([.032, .083 * Math.cos(a), .083 * Math.sin(a)], null, g => g.lathe([[.0125, 0], [.0115, .006], [.0105, .024], [.006, .028], [0, .028]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  // full-floating hub standing out through the middle
  W.use(M.castAlu).lathe([[.060, .030], [.060, .092], [.055, .104], [.044, .108]], lo ? 14 : 28, { axis: 'x', crease: 35, wear: 1 }); W.use(M.paint).lathe([[.044, .106], [.043, .113], [.036, .118], [0, .119]], lo ? 14 : 28, { axis: 'x', crease: 35, wear: 1 }); if (!lo) for (let i = 0; i < 8; i++) W.use(M.zinc).bolt([.106, .0505 * Math.cos(i * TAU / 8), .0505 * Math.sin(i * TAU / 8)], [1, 0, 0], .0036);
  W.use(M.disc).lathe([[.060, -.082], [.160, -.082], [.161, -.080], [.161, -.060], [.160, -.058], [.095, -.058]], lo ? 18 : 40, { axis: 'x', crease: 40 }); W.use(M.cast).lathe([[.095, -.058], [.090, -.054], [.085, -.030], [.03, -.02]], 18, { axis: 'x' });
}
