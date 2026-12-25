// Thunderhead rolling stock: 17-inch forged beadlock with ten split spokes, and a 40-inch desert racing tyre: tight interlocked blocks, shallow voids, thick shoulders.
import { Matrix4, MathUtils } from 'three';
import { mat } from '../truck-geo.js';
import { M } from '../truck-parts.js';
import { crawlerTyre } from './gila-wheel.js';
const TAU = Math.PI * 2, face = mat('#a7a8a5', .30, .95, { wear: .3, mud: .9 }), barrel = mat('#6f7071', .42, .9, { k: 3 }), ring = mat('#1b1d1f', .42, .5, { wear: 1, k: 3 }), pocket = mat('#26282a', .50, .6, { k: 3 });

export const buildTyre = T => crawlerTyre(T, T.detail < .7 ? 16 : 18, .0165, (lug, c, j, s, H, i) => {
  const a = i & 1;
  lug([[.005, -.080, .022, H], [.050, -.056, .040, H]], c + j, s);                                                            // centre rib, broken into arrowheads
  lug([[.058, -.050, .052, H], [.100, -.036, .066, H]], c - j, s);                                                            // middle block
  lug([[.108, -.074, .000, H], [.150, -.068, .006, H * .97], [.184, -.064, .002, H * .72], [a ? .228 : .206, -.054, -.006, H * .45]], c + j, s);   // shoulder pair, long and short
  lug([[.108, .016, .086, H], [.152, .020, .090, H * .96], [a ? .186 : .214, .028, .080, H * .52]], c + j, s);
});

export function buildWheel(W) {
  const lo = W.detail < .7, sg = lo ? 22 : 36, ns = 10;
  W.use(barrel).lathe([[.224, .128], [.212, .122], [.205, .105], [.199, .06], [.187, .02], [.187, -.05], [.200, -.09], [.206, -.125], [.224, -.134]], sg, { axis: 'x', crease: 50 }); W.lathe([[.236, -.140], [.236, -.130], [.226, -.128], [.226, -.02]], sg, { axis: 'x', crease: 40 });
  // clamp ring: machined band, stepped lip, 30 cap screws
  W.use(ring).lathe([[.252, .134], [.259, .146], [.257, .157], [.250, .1615], [.218, .1615], [.211, .156], [.208, .13]], sg, { axis: 'x', crease: 38, wear: 1 }); if (!lo) { W.use(face).lathe([[.2275, .1622], [.2225, .1622]], sg, { axis: 'x' }); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; W.use(M.zinc).at([.1615, .239 * Math.cos(a), .239 * Math.sin(a)], null, g => g.lathe([[.0062, 0], [.0058, .0055], [0, .006]], 6, { axis: 'x', crease: 30 })); } }
  // face: concave, windows between ten blades, each blade split by a slim pocket
  const fx = r => .040 + .066 * MathUtils.smoothstep(r, .105, .203) + .022 * MathUtils.smoothstep(r, .092, .066), holes = []; for (let i = 0; i < ns; i++) { const a = (i + .5) / ns * TAU, c = Math.cos(a), s = Math.sin(a); holes.push([[.098, -.007], [.186, -.036], [.193, 0], [.186, .036], [.098, .007]].map(([r, t], k) => [r * c - t * s, r * s + t * c, { c: k === 2 || lo ? 0 : .009, r: .004, d: .028 }])); }
  W.use(face).panel(Array.from({ length: lo ? 22 : 38 }, (_, i) => { const n = lo ? 22 : 38, a = i / n * TAU; return [.204 * Math.cos(a), .204 * Math.sin(a), { c: 0, r: .001, d: .002 }]; }), (u, v, o) => o.set(fx(Math.hypot(u, v)), u, v), { hint: [1, 0, 0], holes, tol: lo ? .004 : .0018, maxLen: lo ? .2 : .10, step: lo ? 9 : .07, wear: .8 }); W.lathe([[.200, .100], [.204, .113], [.209, .124]], sg, { axis: 'x', crease: 30, wear: 1 });
  if (!lo) for (let i = 0; i < ns; i++) { const a = i / ns * TAU; W.push(new Matrix4().makeRotationX(a)); W.use(pocket).hexa([[fx(.105) + .0004, .105, -.0022], [fx(.105) + .0012, .105, -.0022], [fx(.180) + .0004, .180, -.0050], [fx(.180) + .0012, .180, -.0050], [fx(.105) + .0004, .105, .0022], [fx(.105) + .0012, .105, .0022], [fx(.180) + .0004, .180, .0050], [fx(.180) + .0012, .180, .0050]], 0); W.pop(); }
  // six-lug centre, splined drive hub
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .2; W.use(M.lug).at([.056, .076 * Math.cos(a), .076 * Math.sin(a)], null, g => g.lathe([[.0135, 0], [.0125, .006], [.0112, .026], [.006, .030], [0, .030]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  W.use(M.castAlu).lathe([[.055, .050], [.055, .100], [.050, .110], [.040, .113]], lo ? 14 : 28, { axis: 'x', crease: 35, wear: 1 }); W.use(ring).lathe([[.040, .111], [.038, .122], [.030, .126], [0, .127]], lo ? 12 : 24, { axis: 'x', crease: 35, wear: 1 }); if (!lo) for (let i = 0; i < 6; i++) W.use(M.zinc).bolt([.111, .0465 * Math.cos(i * TAU / 6), .0465 * Math.sin(i * TAU / 6)], [1, 0, 0], .0036);
  W.use(M.disc).lathe([[.060, -.082], [.166, -.082], [.167, -.080], [.167, -.060], [.166, -.058], [.098, -.058]], lo ? 16 : 32, { axis: 'x', crease: 40 }); if (!lo) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = .116 + (i % 3) * .017; W.use(M.voidBlack).at([-.0823, r * Math.cos(a), r * Math.sin(a)], null, g => g.lathe([[0, -.0004], [.0042, 0]], 6, { axis: 'x' })); } W.use(M.cast).lathe([[.098, -.058], [.090, -.054], [.085, -.030], [.03, -.02]], 18, { axis: 'x' });
  if (!lo) W.use(M.hose).tube([[.108, .190, .02], [.136, .186, .02]], .004, { seg: 6 });
}
