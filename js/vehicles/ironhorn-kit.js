// Folded-plate kit for the Ironhorn: everything on this truck is flat sheet bent along straight lines.
//   shell()   a set of planar faces; edges shared by two faces become rounded folds, free edges get a rolled edge and return lip
//   plane()   panel coordinates on one plane (glass, seals, bolted-on frames)      letters()  painted / welded-on stroke lettering
import * as THREE from 'three';
import { v3 } from '../truck-geo.js';

const V = p => v3(p[0], p[1], p[2]), key = p => Math.round(p[0] * 4000) + ',' + Math.round(p[1] * 4000) + ',' + Math.round(p[2] * 4000);
function newell(P) { const n = v3(0, 0, 0); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); } return n.normalize(); }

// Plane through a polygon. out = a point on the inner side (the normal points away from it)
export function plane(pts, inside = [0, .9, -1.1]) {
  const P = pts.map(V), n = newell(P), c = P.reduce((s, q) => s.add(q), v3(0, 0, 0)).multiplyScalar(1 / P.length), flip = n.dot(c.sub(V(inside))) < 0; if (flip) n.negate();
  const o = P[0], u = Math.abs(n.y) > .8 ? v3(1, 0, 0) : v3(0, 1, 0).cross(n).normalize(); u.addScaledVector(n, -u.dot(n)).normalize(); const w = v3().crossVectors(n, u);
  return { n, flip, hint: n.toArray(), S: (off = 0) => (a, b, q) => q.copy(o).addScaledVector(u, a).addScaledVector(w, b).addScaledVector(n, off), uv: L => L.map(p => { const d = V(p).sub(o); return p[3] ? [d.dot(u), d.dot(w), p[3]] : [d.dot(u), d.dot(w)]; }), at: (p, off = 0) => V(p).addScaledVector(n, off) };
}
const inset = (pts, s) => { // move every edge of a convex 2D polygon inwards by s
  const n = pts.length, area = pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * p[1], 0), g = Math.sign(area); return pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; return mitre(a, p, b, s * g, s * g).concat(p.slice(2)); });
};
export { inset };
function mitre(a, p, b, s0, s1) { // point whose distance to line a-p is s0 and to p-b is s1 (positive = left of the travel direction)
  let x0 = p[0] - a[0], y0 = p[1] - a[1], x1 = b[0] - p[0], y1 = b[1] - p[1]; const l0 = Math.hypot(x0, y0), l1 = Math.hypot(x1, y1); x0 /= l0; y0 /= l0; x1 /= l1; y1 /= l1; const nx0 = -y0, ny0 = x0, nx1 = -y1, ny1 = x1, det = nx0 * ny1 - ny0 * nx1;
  if (Math.abs(det) < .02) { const s = (s0 + s1) / 2; return [p[0] + nx0 * s, p[1] + ny0 * s]; } return [p[0] + (s0 * ny1 - s1 * ny0) / det, p[1] + (nx0 * s1 - nx1 * s0) / det];
}

// faces: { p: [[x,y,z], ...], h: [hole polygons on the same plane, points may carry {c,r,d}], g: Geo, m: material, r, d }
export function shell(faces, { g, m, b = .012, r = .006, d = .028, inside = [0, .9, -1.1], maxLen = .34, step = .16 } = {}) {
  const E = new Map(), C = new Map(), F = faces.map(f => { const q = plane(f.p, inside); let p = f.p; if (newell(p.map(V)).dot(q.n) < 0) p = p.slice().reverse(); return { ...f, p, q }; });
  F.forEach((f, i) => f.p.forEach((a, k) => { const c = f.p[(k + 1) % f.p.length], ka = key(a), kc = key(c), e = ka < kc ? ka + '|' + kc : kc + '|' + ka; if (!E.has(e)) E.set(e, []); E.get(e).push([i, k]); }));
  for (const f of F) {
    const uv = f.q.uv(f.p), n = uv.length, sh = f.p.map((a, k) => { const c = f.p[(k + 1) % n], ka = key(a), kc = key(c); return E.get(ka < kc ? ka + '|' + kc : kc + '|' + ka).length > 1; });
    f.in = uv.map((p, k) => mitre(uv[(k + n - 1) % n], p, uv[(k + 1) % n], sh[(k + n - 1) % n] ? b : 0, sh[k] ? b : 0)); const S = f.q.S(0), G = f.g || g;
    G.use(f.m || m).panel(f.in.map((p, k) => [p[0], p[1], sh[k] ? { c: 0, r: 0, d: .003 } : { c: 0, r: f.r ?? r, d: f.d ?? d }]), S, { holes: (f.h || []).map(h => f.q.uv(h).map(p => [p[0], p[1], { c: .035, r: .006, d: .024, ...(p[2] || {}) }])), hint: f.q.hint, step, maxLen, tol: .01, c: 0 });
    f.w = f.in.map(p => S(p[0], p[1], v3())); f.p.forEach((a, k) => { const kk = key(a); if (!C.has(kk)) C.set(kk, []); C.get(kk).push([f, k]); });
  }
  const vert = (G, p, n, w) => G.vert(p.x, p.y, p.z, n.x, n.y, n.z, p.x + p.z, p.y + p.z * .3, w);
  for (const e of E.values()) { if (e.length < 2) continue; const [[i, k], [j, l]] = e, A = F[i], B = F[j], G = A.g || g, a0 = A.w[k], a1 = A.w[(k + 1) % A.w.length]; let b0 = B.w[l], b1 = B.w[(l + 1) % B.w.length]; if (key(B.p[l]) !== key(A.p[k])) [b0, b1] = [b1, b0]; G.use(A.m || m); G.quad(vert(G, a0, A.q.n, 1), vert(G, a1, A.q.n, 1), vert(G, b1, B.q.n, 1), vert(G, b0, B.q.n, 1)); }
  for (const c of C.values()) { if (c.length < 3) continue; const G = c[0][0].g || g, n = c.reduce((s, [f]) => s.add(f.q.n), v3(0, 0, 0)).normalize(), P = c.map(([f, k]) => ({ p: f.w[k], n: f.q.n })), o = P.reduce((s, q) => s.add(q.p), v3(0, 0, 0)).multiplyScalar(1 / P.length), x = P[0].p.clone().sub(o).normalize(), y = v3().crossVectors(n, x); P.forEach(q => { const t = q.p.clone().sub(o); q.a = Math.atan2(t.dot(y), t.dot(x)); }); P.sort((s, t) => s.a - t.a); G.use(c[0][0].m || m); const id = P.map(q => vert(G, q.p, q.n, 1)); for (let i = 1; i < id.length - 1; i++) G.tri(id[0], id[i], id[i + 1]); }
  return F;
}

// open polyline swept with a mitred profile: gutters, arch lips, folded rails. x axis = side vector, y = up from the path
export function rail(g, prof, path, side, { crease = 30, wear = .8, caps = true, f = 0 } = {}) {
  const P = f ? g.fillet(path.map(V), f, 3, false) : path.map(V), s = V(side).normalize(), fr = P.map((p, i) => { const t0 = p.clone().sub(P[Math.max(0, i - 1)]).normalize(), t1 = P[Math.min(P.length - 1, i + 1)].clone().sub(p).normalize(); if (!i) t0.copy(t1); if (i === P.length - 1) t1.copy(t0); const t = t0.clone().add(t1).normalize(), k = 1 / Math.max(.4, t.dot(t1)); return { p, x: s.clone(), y: v3().crossVectors(t, s).normalize().multiplyScalar(k) }; });
  return g.sweep(prof, fr, { crease, caps, wear });
}

// stroke lettering: polylines on a 4 x 6 grid, standing in local XY, centred
const GL = { I: [[2, 0, 2, 6]], R: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0, 3], [2, 3, 4, 0]], O: [[1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0]], N: [[0, 0, 0, 6, 4, 0, 4, 6]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], 4: [[3, 0, 3, 6, 0, 2, 4, 2]], 8: [[1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5, 0, 4, 1, 3], [3, 3, 4, 2, 4, 1, 3, 0, 1, 0]], 6: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2, 3, 3, 0, 3]], 0: [[1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0]], 1: [[1, 5, 2, 6, 2, 0]], 2: [[0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 0, 0, 4, 0]], 5: [[4, 6, 0, 6, 0, 3, 3, 3, 4, 2, 4, 1, 3, 0, 0, 0]], 3: [[0, 6, 4, 6, 2, 3, 4, 2, 4, 1, 3, 0, 0, 0]], '-': [[1, 3, 3, 3]] };
export function strokes(str, h, gap = 1.6) { const k = h / 6, W = str.length * 4 + (str.length - 1) * gap, o = []; [...str].forEach((ch, i) => { for (const L of GL[ch] || []) for (let j = 0; j < L.length - 2; j += 2) o.push([(L[j] + i * (4 + gap) - W / 2) * k, (L[j + 1] - 3) * k, (L[j + 2] + i * (4 + gap) - W / 2) * k, (L[j + 3] - 3) * k]); }); return o; }
export function letters(g, str, h, w, th = .002, gap) { for (const [a, b, c, d] of strokes(str, h, gap)) { const L = Math.hypot(c - a, d - b), x = (c - a) / L * w * .42, y = (d - b) / L * w * .42; g.bar([a - x, b - y, 0], [c + x, d + y, 0], w, th, 0, [0, 0, 1]); } return g; }
