// Dustback wheel: two-piece ("split") pressed steel wheel. The halves are clamped by a ring of studs around a dished disc with round hand-holes;
// free-wheeling front hub, eight studs. Modelled at 0.51 x 0.36 m like every tyre and scaled by truck.js.
import { Matrix4 } from 'three';
import { M } from '../truck-parts.js';
import { X } from './dustback-parts.js';
const TAU = Math.PI * 2, rx = a => new Matrix4().makeRotationX(a);

export function wheel(W) {
  const lo = W.detail < .7, sg = lo ? 22 : 32, ax = { axis: 'x' };
  W.use(X.steelRim).lathe([[.224, .132], [.214, .126], [.206, .110], [.200, .070], [.186, .030], [.186, -.05], [.200, -.09], [.206, -.125], [.224, -.134]], sg, { ...ax, crease: 50 });
  W.lathe([[.236, -.140], [.236, -.130], [.226, -.128], [.226, -.02]], lo ? 14 : sg, { ...ax, crease: 40 });
  W.lathe([[.236, .118], [.244, .126], [.247, .136], [.243, .145], [.236, .147], [.224, .143], [.220, .132], [.220, .12]], sg, { ...ax, crease: 38, wear: 1 });     // rolled outer lip
  // dished disc: clamping flange with the stud ring, cone with eight round holes, raised centre
  const ro = .186, rh = .131, rc = .092, nh = 8, xf = .052, xc = .030, hr = .0225;
  W.use(X.rimRing).lathe([[.189, .046], [.189, .058], [.183, .063], [.158, .063], [.153, .058], [.153, .050]], sg, { ...ax, crease: 35, wear: 1 });
  if (!lo) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; W.use(M.zinc).at([.0625, .171 * Math.cos(a), .171 * Math.sin(a)], null, g => g.lathe([[.0095, 0], [.0090, .009], [.0055, .011], [0, .011]], 6, { ...ax, crease: 20, wear: 1 })); }
  W.use(X.steelRim); const face = (r, t) => { const k = Math.max(0, Math.min(1, (r - rc) / (.158 - rc))); return [.066 - .024 * Math.sin(k * Math.PI) + -.008 * k, r * Math.cos(t), r * Math.sin(t)]; };
  if (lo) { W.lathe([[.158, .058], [.125, .040], [rc, .066]], 16, { ...ax, crease: 80 }); W.use(M.voidBlack); for (let i = 0; i < nh; i++) { const a = i / nh * TAU; const p = [0, 1, 2, 3, 4, 5].map(k => { const f = face(rh + hr * Math.cos(k * 1.047), a + hr / rh * Math.sin(k * 1.047)); return W.vert(f[0] + .003, f[1], f[2], 1, 0, 0, 0, 0, 0); }); for (let k = 1; k < 5; k++) W.tri(p[0], p[k], p[k + 1]); } }
  else {
    // one 45-degree sector with its hole, repeated. Panel space: (angle * rh, radius)
    for (let i = 0; i < nh; i++) { W.push(rx(i / nh * TAU)); const h2 = Math.PI / nh * rh, S = (u, v, o) => { const f = face(v, u / rh); return o.set(f[0], f[1], f[2]); };
      W.panel([[-h2, rc], [h2, rc], [h2, .157], [-h2, .157]].map(p => [...p, { c: 0, r: .0001, d: .0002 }]), S, { hint: [1, 0, 0], tol: .0022, step: .036, wear: 0, holes: [Array.from({ length: 12 }, (_, k) => [hr * Math.cos(k / 12 * TAU), rh - .004 + hr * Math.sin(k / 12 * TAU), { c: 0, r: .004, d: .010 }])] }); W.pop(); }
  }
  W.use(X.rimRing).lathe([[.094, .050], [.093, .066], [.088, .070], [0, .070]], lo ? 14 : 28, { ...ax, crease: 30, wear: 1 });
  if (!lo) for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; W.use(M.lug).at([.069, .073 * Math.cos(a), .073 * Math.sin(a)], null, g => g.lathe([[.0120, 0], [.0110, .006], [.0100, .020], [.006, .024], [0, .024]], 6, { ...ax, crease: 20, wear: 1 })); }
  // drive flange and hub nose
  W.use(M.hubcap).lathe([[.056, .068], [.056, .084], [.052, .088], [.043, .089], [.043, .116], [.038, .122], [.026, .124], [.025, .130], [0, .131]], lo ? 12 : 24, { ...ax, crease: 35, wear: 1 }); if (!lo) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; W.use(M.zinc).bolt([.0885, .0490 * Math.cos(a), .0490 * Math.sin(a)], [1, 0, 0], .0042); }
  // ventilated disc rides with the wheel
  W.use(M.disc).lathe([[.060, -.082], [.160, -.082], [.161, -.080], [.161, -.060], [.160, -.058], [.095, -.058]], lo ? 14 : 26, { ...ax, crease: 40 }); W.use(M.cast).lathe([[.095, -.058], [.090, -.054], [.085, -.030], [.03, -.02]], lo ? 10 : 20, ax);
  if (!lo) W.use(M.hose).tube([[.10, .19, 0], [.138, .186, 0]], .0045, { seg: 6 });
}
