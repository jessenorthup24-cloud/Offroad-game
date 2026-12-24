// Kestrel wheel: 17-inch forged beadlock. Seven split spokes run out to a scalloped clamp ring. Authored at the shared 0.51 x 0.36 m size, axle = X, outer face +X.
import { Matrix4 } from 'three';
import { mat } from '../truck-geo.js';
import { M } from '../truck-parts.js';
const TAU = Math.PI * 2, rotX = a => new Matrix4().makeRotationX(a);
const bronze = mat('#54432c', .42, .75, { wear: .55, k: 3 }), ring = mat('#1f2021', .46, .5, { wear: 1, k: 3 });

export function buildWheel(W) {
  const lo = W.detail < .7, sg = lo ? 32 : 42;
  // barrel: inside, then the outside of the inner flange
  W.use(bronze).lathe([[.224, .128], [.212, .122], [.205, .105], [.199, .06], [.187, .02], [.187, -.05], [.200, -.09], [.206, -.125], [.224, -.134]], sg, { axis: 'x', crease: 50 });
  W.lathe([[.236, -.140], [.236, -.130], [.226, -.128], [.226, -.02]], sg, { axis: 'x', crease: 40 });
  // clamp ring: stepped, with seven raised rock-guard segments between the spokes and 21 bolts
  W.use(ring).lathe([[.250, .136], [.255, .146], [.253, .154], [.247, .159], [.217, .159], [.211, .154], [.209, .13]], sg, { axis: 'x', crease: 38, wear: 1 });
  const ns = 7; for (let i = 0; i < ns; i++) { W.push(rotX((i + .5) / ns * TAU));
    if (!lo) { const p = (r, a, x) => [x, r * Math.cos(a), r * Math.sin(a)], w = .27; for (const [a0, a1] of [[-w, -w / 3], [-w / 3, w / 3], [w / 3, w]]) W.use(ring).hexa([p(.222, a0, .156), p(.222, a0, .1685), p(.247, a0, .156), p(.244, a0, .1685), p(.222, a1, .156), p(.222, a1, .1685), p(.247, a1, .156), p(.244, a1, .1685)], .0022); }
    W.pop(); }
  if (!lo) for (let i = 0; i < 21; i++) { const a = (i + .5) / 21 * TAU, k = ((i + .5) / 3) % 1; W.use(M.zinc).bolt([k > .2 && k < .8 ? .1685 : .159, .233 * Math.cos(a), .233 * Math.sin(a)], [1, 0, 0], .0062); }
  // face: hub pad, seven pairs of blades that open toward the rim, step lip
  W.use(bronze).lathe([[0, .062], [.084, .062], [.092, .056], [.096, .040]], lo ? 14 : 28, { axis: 'x', crease: 30, wear: 1 });
  for (let i = 0; i < ns; i++) { W.push(rotX(i / ns * TAU)); for (const k of lo ? [0] : [-1, 1]) { const w0 = lo ? .024 : .0095, w1 = lo ? .034 : .0100, o0 = k * .0135, o1 = k * .030; // root narrow, tip wide, deep I-section
      W.hexa([[.022, .078, o0 - w0], [.062, .078, o0 - w0 * .75], [.070, .204, o1 - w1], [.118, .206, o1 - w1 * .7], [.022, .078, o0 + w0], [.062, .078, o0 + w0 * .75], [.070, .204, o1 + w1], [.118, .206, o1 + w1 * .7]], .005); }
    if (!lo) W.hexa([[.034, .082, -.008], [.046, .082, -.008], [.086, .170, -.020], [.098, .172, -.020], [.034, .082, .008], [.046, .082, .008], [.086, .170, .020], [.098, .172, .020]], .002); W.pop(); }
  W.lathe([[.198, .060], [.198, .112], [.207, .118]], sg, { axis: 'x', crease: 30, wear: 1 });
  // five studs, drive flange with exposed cap screws
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; W.use(M.lug).at([.062, .064 * Math.cos(a), .064 * Math.sin(a)], null, g => g.lathe([[.0125, 0], [.0115, .006], [.0105, .024], [.006, .028], [0, .028]], 6, { axis: 'x', crease: 20, wear: 1 })); }
  W.use(M.castAlu).lathe([[.046, .060], [.046, .078], [.042, .083], [.030, .083], [.028, .096], [.024, .100], [0, .101]], lo ? 12 : 24, { axis: 'x', crease: 35, wear: 1 });
  // brake disc
  W.use(M.disc).lathe([[.060, -.082], [.160, -.082], [.161, -.080], [.161, -.060], [.160, -.058], [.095, -.058]], lo ? 18 : 40, { axis: 'x', crease: 40 }); W.use(M.cast).lathe([[.095, -.058], [.090, -.054], [.085, -.030], [.03, -.02]], 18, { axis: 'x' });
  if (!lo) W.use(M.hose).tube([[.10, .19, .0], [.135, .185, .0]], .004, { seg: 6 });
}
