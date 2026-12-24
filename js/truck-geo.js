// Geometry kit for the Bulldog truck: a vertex accumulator plus the handful of "coach-builder" primitives everything is made from.
//   panel()  curved sheet-metal panel cut from a surface S(u,v), with real rolled edges, return lips and holes
//   hexa()   chamfered 8-corner solid (fabricated steel, castings, trim)      rbox() axis-aligned version
//   prism()  flat plate with any outline        tube() bent tube along a path      lathe() turned part      sweep() profile along a path
// Every vertex carries: material (colour/rough/metal), edge-wear, cavity AO, mud exposure and up to two rigid bones, so the
// whole opaque truck, moving parts included, renders in one draw call.
import * as THREE from 'three';

const V3 = THREE.Vector3;
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3();
export const v3 = (x, y, z) => new V3(x, y, z);

// material record. c = sRGB hex, r = roughness, m = metalness, wear = how readily edges chip to bare metal, clear = clearcoat (paint mesh only)
// k = kind: 0 plain, 1 fabric weave, 2 textured polymer, 3 cast metal, 4 rubber
export const mat = (c, r, m = 0, o = {}) => ({ c, r, m, wear: o.wear ?? 0, clear: o.clear ?? 0, k: o.k ?? 0, mud: o.mud ?? 1 });

export class Geo {
  constructor(detail = 1) {
    this.detail = detail;                       // 1 = high, ~.4 = low
    this.pos = []; this.nor = []; this.uv = []; this.mi = []; this.bone = []; this.ex = []; this.idx = [];
    this.mats = []; this.cur = null; this.curI = 0;
    this.stack = [new THREE.Matrix4()]; this.M = this.stack[0]; this.NM = new THREE.Matrix3(); this._nm();
    this.marks = []; this.b0 = 0; this.b1 = 0; this.wfn = null; this.wire = 0; this.wearNow = 0; this.uvs = 1;
  }
  get count() { return this.pos.length / 3; }
  get tris() { return this.idx.length / 3; }
  // --- state -------------------------------------------------------------------------------------------------------------
  use(m) { let i = this.mats.indexOf(m); if (i < 0) { i = this.mats.length; this.mats.push(m); } this.curI = i; this.cur = m; return this; }
  _nm() { this.NM.getNormalMatrix(this.M); }
  push(m) { this.stack.push(this.M.clone().multiply(m)); this.M = this.stack[this.stack.length - 1]; this._nm(); return this; }
  pop() { this.stack.pop(); this.M = this.stack[this.stack.length - 1]; this._nm(); return this; }
  // run fn inside a local frame: position, euler XYZ rotation, scale
  at(p, r, fn, s) {
    const m = new THREE.Matrix4().compose(v3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), s ? v3(...s) : v3(1, 1, 1));
    this.push(m); fn(this); this.pop(); return this;
  }
  // build fn on the right side (+X) and mirror it to the left. fn(side) gets +1 / -1
  both(fn) { fn(1); this.push(new THREE.Matrix4().makeScale(-1, 1, 1)); fn(-1); this.pop(); return this; }
  rigid(b, fn) { const o = [this.b0, this.b1, this.wfn, this.wire]; this.b0 = this.b1 = b; this.wfn = null; this.wire = 0; fn(this); [this.b0, this.b1, this.wfn, this.wire] = o; return this; }
  // stretch between two bones; w(x,y,z in truck space)->0..1 selects b1. wire = tube radius kept constant by the shader (metres)
  blend(b0, b1, w, wire, fn) { const o = [this.b0, this.b1, this.wfn, this.wire]; this.b0 = b0; this.b1 = b1; this.wfn = w; this.wire = wire; fn(this); [this.b0, this.b1, this.wfn, this.wire] = o; return this; }
  // --- raw ---------------------------------------------------------------------------------------------------------------
  vert(x, y, z, nx, ny, nz, u, v, wear = this.wearNow, w = -1) {
    _a.set(x, y, z).applyMatrix4(this.M); _b.set(nx, ny, nz).applyMatrix3(this.NM).normalize();
    const i = this.pos.length / 3;
    this.pos.push(_a.x, _a.y, _a.z); this.nor.push(_b.x, _b.y, _b.z); this.uv.push(u * this.uvs, v * this.uvs); this.mi.push(this.curI);
    if (w < 0) w = this.wfn ? this.wfn(_a.x, _a.y, _a.z) : 0;
    this.bone.push(this.b0, this.b1, w); this.ex.push(wear, this.wire);
    return i;
  }
  // winding is chosen from the vertex normals, so mirrored and flipped builds just work
  tri(a, b, c) {
    if (a === b || b === c || a === c) return;
    const p = this.pos, n = this.nor, A = a * 3, B = b * 3, C = c * 3;
    const ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * gx + gy * gy + gz * gz < 1e-16) return;
    const s = gx * (n[A] + n[B] + n[C]) + gy * (n[A + 1] + n[B + 1] + n[C + 1]) + gz * (n[A + 2] + n[B + 2] + n[C + 2]);
    if (s >= 0) this.idx.push(a, b, c); else this.idx.push(a, c, b);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  // --- panel -------------------------------------------------------------------------------------------------------------
  // outline / holes: arrays of [u, v, {c: corner radius, r: edge roll radius, d: lip depth}] ; r,d apply to the edge that leaves the point.
  // S(u,v,out) maps panel coordinates (metres) onto the surface; hint = approximate outward direction. back: also close the inside at depth
  panel(outline, S, { holes = [], hint = [1, 0, 0], r = .008, d = .02, c = .02, tol = .0012, maxLen = .35, step = .09, k = 0, back = false, wear = 1, uvo = [0, 0] } = {}) {
    this.marks.push(this.count); const det = this.detail, lo = det < .7; tol /= det * det; step /= det;
    const H = v3(...hint), h = .0015;
    const P = (u, v, o) => S(u, v, o);
    const N = (u, v, o) => { P(u + h, v, _c); P(u - h, v, _d); _c.sub(_d); P(u, v + h, _d); P(u, v - h, _e); _d.sub(_e); o.crossVectors(_c, _d).normalize(); if (o.dot(H) < 0) o.negate(); return o; };
    const rings = [this._round(outline, { r, d, c }, step, lo, false, S.cuts), ...holes.map(q => this._round(q, { r, d, c }, step, lo, true, S.cuts))];
    // boundary vertices of the flat face = outline inset by the roll radius
    const contour = [], vid = [], uvp = []; const locked = new Set(), n = v3(), t = v3(), p = v3();
    const addFace = (u, v, w) => { P(u, v, p); N(u, v, n); const i = this.vert(p.x, p.y, p.z, n.x, n.y, n.z, u + uvo[0], v + uvo[1], w); vid.push(i); uvp.push(u, v); return vid.length - 1; };
    for (const R of rings) {
      const base = vid.length, m = R.length; R.base = base;
      for (const q of R) addFace(q.u - q.nu * q.r, q.v - q.nv * q.r, 0);
      for (let i = 0; i < m; i++) { const a = base + i, b = base + (i + 1) % m; locked.add(a < b ? a * 1e6 + b : b * 1e6 + a); }
      contour.push(R.map((q, i) => new THREE.Vector2(uvp[(base + i) * 2], uvp[(base + i) * 2 + 1])));
    }
    let tris = THREE.ShapeUtils.triangulateShape(contour[0], contour.slice(1));
    // slice along feature lines v = const of the surface (swage, belt) so creases shade cleanly; vertices closer than eps count as on the line
    for (const cv of S.cuts && !lo ? S.cuts : []) {
      const eps = .0065, side = i => { const d = uvp[i * 2 + 1] - cv; return Math.abs(d) < eps ? 0 : Math.sign(d); }, mid = new Map(), out = [];
      const cut = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; if (mid.has(key)) return mid.get(key); if (locked.has(key)) return -1; const f = (cv - uvp[a * 2 + 1]) / (uvp[b * 2 + 1] - uvp[a * 2 + 1]), i = addFace(uvp[a * 2] + (uvp[b * 2] - uvp[a * 2]) * f, cv, 0); mid.set(key, i); return i; };
      for (const T of tris) {
        const s = T.map(side); let k = 0, x = -1; while (k < 3) { const a = T[k], b = T[(k + 1) % 3], c2 = T[(k + 2) % 3], sa = s[k], sb = s[(k + 1) % 3], sc = s[(k + 2) % 3]; if (sa * sb < 0 && sa * sc <= 0 && (sc === 0 || sb === sc)) { // a alone on its side
          const p1 = cut(a, b); if (p1 < 0) break; if (sc === 0) out.push([a, p1, c2], [p1, b, c2]); else { const p2 = cut(a, c2); if (p2 < 0) { out.push([a, p1, c2], [p1, b, c2]); } else out.push([a, p1, p2], [p1, b, p2], [b, c2, p2]); } x = 1; break; } k++; }
        if (x < 0) out.push(T);
      } tris = out;
    }
    // Lawson edge flips: turn ear-clipped slivers into well-shaped (Delaunay) triangles so vertex AO and normals interpolate cleanly.
    // Edges lying on feature lines are kept.
    const onLine = (a, b) => S.cuts && S.cuts.some(c => Math.abs(uvp[a * 2 + 1] - c) < .0066 && Math.abs(uvp[b * 2 + 1] - c) < .0066);
    const flip = () => {
      const E = new Map(), K = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a, put = (t, i) => { for (let k = 0; k < 3; k++) { const key = K(t[k], t[(k + 1) % 3]), e = E.get(key); if (e) e.push(i); else E.set(key, [i]); } }, del = (t, i) => { for (let k = 0; k < 3; k++) { const e = E.get(K(t[k], t[(k + 1) % 3])); e.splice(e.indexOf(i), 1); } }, X = i => uvp[i * 2], Y = i => uvp[i * 2 + 1], cr = (a, b, c) => (X(b) - X(a)) * (Y(c) - Y(a)) - (Y(b) - Y(a)) * (X(c) - X(a)), ang = (a, b, c) => { const ux = X(a) - X(c), uy = Y(a) - Y(c), vx = X(b) - X(c), vy = Y(b) - Y(c); return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)); };
      tris.forEach(put); const st = [...E.keys()]; let guard = st.length * 12;
      while (st.length && guard-- > 0) {
        const key = st.pop(), e = E.get(key); if (!e || e.length !== 2 || locked.has(key)) continue; const a = Math.floor(key / 1e6), b = key % 1e6; if (onLine(a, b)) continue; const [i, j] = e, ti = tris[i], tj = tris[j], c = ti.find(v => v !== a && v !== b), d = tj.find(v => v !== a && v !== b);
        if (ang(a, b, c) + ang(a, b, d) <= Math.PI + 1e-6) continue; const s1 = cr(c, d, a), s2 = cr(c, d, b); if (s1 * s2 >= 0 || Math.min(Math.abs(s1), Math.abs(s2)) < 1e-9) continue; if (E.get(K(c, d))?.length) continue;
        del(ti, i); del(tj, j); tris[i] = [c, d, a]; tris[j] = [c, d, b]; put(tris[i], i); put(tris[j], j); st.push(K(a, c), K(c, b), K(b, d), K(d, a));
      }
    }; if (!lo) flip();
    // refine interior edges until they follow the curved surface (conforming: decision is per edge)
    const m0 = v3(), pa = v3(), pb = v3();
    for (let pass = 0; pass < 8; pass++) {
      const mid = new Map(); let any = false;
      const test = (a, b) => {
        const key = a < b ? a * 1e6 + b : b * 1e6 + a; if (mid.has(key)) return mid.get(key); let res = -1;
        if (!locked.has(key)) {
          const ua = uvp[a * 2], va = uvp[a * 2 + 1], ub = uvp[b * 2], vb = uvp[b * 2 + 1]; P(ua, va, pa); P(ub, vb, pb); let dev = 0; const L = pa.distanceTo(pb);
          if (L > .03) for (const s of [.5, .25, .75]) { P(ua + (ub - ua) * s, va + (vb - va) * s, m0); dev = Math.max(dev, m0.distanceTo(_c.copy(pa).lerp(pb, s))); }
          if (dev > tol || L > maxLen / Math.min(1, det + .2)) { res = addFace((ua + ub) / 2, (va + vb) / 2, 0); any = true; }
        }
        mid.set(key, res); return res;
      };
      const out = [];
      for (const [a, b, c2] of tris) {
        const ab = test(a, b), bc = test(b, c2), ca = test(c2, a), s = (ab >= 0) + (bc >= 0) + (ca >= 0);
        if (s === 0) out.push([a, b, c2]);
        else if (s === 3) out.push([a, ab, ca], [ab, b, bc], [ca, bc, c2], [ab, bc, ca]);
        else { // rotate so that the first split edge is a-b
          let A = a, B = b, C = c2, x = ab, y = bc, z = ca; while (x < 0 || (s === 2 && z >= 0)) { [A, B, C] = [B, C, A];[x, y, z] = [y, z, x]; }
          if (s === 1) out.push([A, x, C], [x, B, C]); else out.push([x, B, y], [A, x, y], [A, y, C]);
        }
      }
      tris = out; if (!any) break; if (!lo) flip();
    }
    for (const [a, b, c2] of tris) this.tri(vid[a], vid[b], vid[c2]);
    // rolled edge + return lip
    const K = k || (lo ? 1 : r > .02 ? 4 : 2);
    for (const R of rings) {
      const m = R.length, rows = [[]]; for (let i = 0; i < m; i++) rows[0].push(vid[R.base + i]);
      for (let j = 1; j <= K + 1; j++) {
        const row = [];
        for (let i = 0; i <= m; i++) {
          const q = R[i % m], th = Math.min(j, K) / K * Math.PI / 2, lip = j > K, e = lip ? 0 : q.r * (1 - Math.sin(th)), dep = lip ? Math.max(q.d, q.r + .001) : q.r * (1 - Math.cos(th));
          const u = q.u - q.nu * e, v = q.v - q.nv * e, ui = q.u - q.nu * q.r, vi = q.v - q.nv * q.r;
          N(ui, vi, n); P(ui + q.nu * .003, vi + q.nv * .003, _c); P(ui, vi, _d); t.copy(_c).sub(_d).normalize(); P(u, v, p);
          if (lip && q.lw > 0) { P(q.u, q.v, _c); _c.addScaledVector(n, -q.r); _c.x += q.l[0]; _c.y += q.l[1]; _c.z += q.l[2]; _d.copy(_c); p.addScaledVector(n, -dep); p.lerp(_d, q.lw); P(q.u, q.v, _e); _e.addScaledVector(n, -q.r); _e.subVectors(p, _e).normalize(); t.addScaledVector(_e, -t.dot(_e)).normalize(); } else p.addScaledVector(n, -dep);
          const cs = Math.cos(th), sn = Math.sin(th);
          row.push(this.vert(p.x, p.y, p.z, n.x * cs + t.x * sn, n.y * cs + t.y * sn, n.z * cs + t.z * sn, q.u + q.nu * dep + uvo[0], q.v + q.nv * dep + uvo[1], lip ? 0 : wear * Math.sin(th * 1.25)));
        }
        rows.push(row);
      }
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < m; i++) { const A = rows[j], B = rows[j + 1], i1 = A.length === m ? (i + 1) % m : i + 1; this.quad(A[i], A[i1], B[i + 1], B[i]); }
    }
    this.marks.push(this.count);
    if (back) { // simple closed back face at the lip depth
      const o = [], cc = rings.map(R => R.map(q => { N(q.u, q.v, n); P(q.u, q.v, p); p.addScaledVector(n, -Math.max(q.d, q.r)); o.push(this.vert(p.x, p.y, p.z, -n.x, -n.y, -n.z, q.u, q.v, 0)); return new THREE.Vector2(q.u, q.v); }));
      for (const [a, b, c2] of THREE.ShapeUtils.triangulateShape(cc[0], cc.slice(1))) this.tri(o[a], o[b], o[c2]);
    }
    return this;
  }
  // round corners of a polygon, sample long edges, compute outward normals + per-vertex roll/lip
  _round(pts, def, step, lo, hole, cuts = null) {
    const n = pts.length, out = []; let area = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = (area > 0 ? 1 : -1) * (hole ? -1 : 1);          // outward normal of edge (dx,dy) = sgn*(dy,-dx)
    const O = pts.map(p => ({ ...def, ...(p[2] || {}) })), LV = (a, b, f) => ({ l: b.l && f > .5 || !a.l ? b.l : a.l, lw: (a.l ? 1 - f : 0) + (b.l ? f : 0) });
    const seg = [];
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); seg.push({ dx: dx / L, dy: dy / L, L, nu: sgn * dy / L, nv: -sgn * dx / L }); }
    const crn = pts.map((p, i) => {
      const s0 = seg[(i + n - 1) % n], s1 = seg[i], cr = s0.dx * s1.dy - s0.dy * s1.dx, dt = s0.dx * s1.dx + s0.dy * s1.dy, ang = Math.atan2(cr, dt), o0 = O[(i + n - 1) % n], o1 = O[i];
      if (Math.abs(ang) < .02) return { t: 0, ang };
      const convex = (cr * sgn > 0) ; let c = p[2]?.c ?? def.c; if (c === 0) return { t: 0, ang, sharp: true }; if (convex) c = Math.max(c, Math.max(o0.r, o1.r) * 1.04);
      let t = c * Math.tan(Math.abs(ang) / 2); const lim = .48 * Math.min(s0.L, s1.L); if (t > lim) { c *= lim / t; t = lim; } return { t, c, ang };
    });
    for (let i = 0; i < n; i++) {
      const p = pts[i], s0 = seg[(i + n - 1) % n], s1 = seg[i], cu = crn[i], o0 = O[(i + n - 1) % n], o1 = O[i];
      if (!cu.t) { let nu = s0.nu + s1.nu, nv = s0.nv + s1.nv; const l = 1 / Math.hypot(nu, nv); nu *= l; nv *= l; const ms = 1 / Math.max(.5, nu * s1.nu + nv * s1.nv); out.push({ u: p[0], v: p[1], nu: nu * ms, nv: nv * ms, r: (o0.r + o1.r) / 2, d: (o0.d + o1.d) / 2, ...LV(o0, o1, .5) }); }
      else {
        const q = Math.max(1, Math.ceil(Math.abs(cu.ang) / (lo ? .8 : cu.c > .03 ? .26 : .5))), x0 = p[0] - s0.dx * cu.t, y0 = p[1] - s0.dy * cu.t, side = Math.sign(cu.ang), cx = x0 - s0.dy * side * cu.c, cy = y0 + s0.dx * side * cu.c;
        for (let j = 0; j <= q; j++) { const a = cu.ang * j / q, ca = Math.cos(a), sa = Math.sin(a), rx = x0 - cx, ry = y0 - cy, nx = s0.nu * ca - s0.nv * sa, ny = s0.nu * sa + s0.nv * ca, f = j / q; out.push({ u: cx + rx * ca - ry * sa, v: cy + rx * sa + ry * ca, nu: nx, nv: ny, r: o0.r + (o1.r - o0.r) * f, d: o0.d + (o1.d - o0.d) * f, ...LV(o0, o1, f) }); }
      }
      const nx = pts[(i + 1) % n], c1 = crn[(i + 1) % n], len = s1.L - cu.t - c1.t, k = Math.floor(len / step);
      let fs = []; for (let j = 1; j <= k; j++) fs.push(cu.t + len * j / (k + 1));
      if (cuts && !lo && Math.abs(s1.dy) > .5) { const cf = cuts.map(v => (v - p[1]) / s1.dy).filter(f => f > cu.t + .004 && f < cu.t + len - .004); fs = fs.filter(f => !cf.some(g => Math.abs(f - g) < .02)).concat(cf).sort((a, b) => a - b); }
      for (const f of fs) { out.push({ u: p[0] + s1.dx * f, v: p[1] + s1.dy * f, nu: s1.nu, nv: s1.nv, r: o1.r, d: o1.d, ...LV(o1, o1, 1) }); }
    }
    return out.filter((q, i) => { const b = out[(i + 1) % out.length]; return Math.hypot(q.u - b.u, q.v - b.v) > 1e-5; });
  }
  // tube following an outline on the surface: rubber seals, piping. inset>0 moves inside the outline, depth>0 below the surface
  rim(outline, S, rad, { inset = 0, depth = 0, hint = [1, 0, 0], c = .02, seg = 6, hole = false } = {}) {
    const R = this._round(outline, { r: 0, d: 0, c }, .12 / this.detail, this.detail < .7, hole), H = v3(...hint), h = .002, n = v3(), path = [];
    for (const q of R) { const u = q.u - q.nu * inset, v = q.v - q.nv * inset, p = v3(); S(u + h, v, _c); S(u - h, v, _d); _c.sub(_d); S(u, v + h, _d); S(u, v - h, _e); _d.sub(_e); n.crossVectors(_c, _d).normalize(); if (n.dot(H) < 0) n.negate(); S(u, v, p); path.push(p.addScaledVector(n, -depth)); }
    return this.tube(path, rad, { seg, f: 0, closed: true });
  }
  // flat plate: outline in local XY, thickness along -Z, bevelled front edge
  prism(outline, th, { r = .003, c = .004, holes = [], back = true, wear = 1, step = 9 } = {}) { return this.panel(outline, (u, v, o) => o.set(u, v, 0), { holes, hint: [0, 0, 1], r, c, d: th, back, wear, step, maxLen: 9, k: 1 }); }

  // --- chamfered convex hexahedron. c: 8 corners, index bits x=1 y=2 z=4 -------------------------------------------------
  hexa(c, b = .006, { wear = 1, skip = '' } = {}) {
    c = c.map(q => q.isVector3 ? q : v3(...q)); if (this.detail < .7 && c[0].distanceTo(c[7]) < .30) { if (this.cur.c === '#050505') return this; b = 0; } // low tier: no slot shadows, no small chamfers
    const F = [[1, 5, 7, 3], [0, 2, 6, 4], [2, 3, 7, 6], [0, 4, 5, 1], [4, 6, 7, 5], [0, 1, 3, 2]], names = ['+x', '-x', '+y', '-y', '+z', '-z'];
    const cen = c.reduce((s, q) => s.add(q), v3(0, 0, 0)).multiplyScalar(1 / 8), fp = {}, fn = [];
    F.forEach((f, i) => {
      const [p, q, r, s] = f.map(k => c[k]); const n = v3().crossVectors(_c.copy(r).sub(p), _d.copy(s).sub(q)).normalize(); if (n.dot(_c.copy(p).add(r).multiplyScalar(.5).sub(cen)) < 0) n.negate(); fn.push(n);
      const e1 = _c.copy(q).sub(p).normalize().clone(), e2 = v3().crossVectors(n, e1), ids = [], raw = [];
      f.forEach((k, j) => { const P = c[k], A = _d.copy(c[f[(j + 3) % 4]]).sub(P), la = A.length(); A.multiplyScalar(Math.min(b, la * .45) / la); const Bv = _e.copy(c[f[(j + 1) % 4]]).sub(P), lb = Bv.length(); Bv.multiplyScalar(Math.min(b, lb * .45) / lb); const x = v3().copy(P).add(A).add(Bv); raw.push(x); fp[i + '_' + k] = x; });
      if (skip.includes(names[i])) return;
      raw.forEach(x => ids.push(this.vert(x.x, x.y, x.z, n.x, n.y, n.z, _c.copy(x).sub(c[0]).dot(e1), _c.dot(e2), 0))); this.quad(...ids);
    });
    if (b <= 0) return this;
    const V = (i, k) => { const x = fp[i + '_' + k], n = fn[i]; return this.vert(x.x, x.y, x.z, n.x, n.y, n.z, x.x + x.z, x.y, wear); };
    // edges: pairs of faces sharing two corners
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const sh = F[i].filter(k => F[j].includes(k)); if (sh.length !== 2) continue; this.quad(V(i, sh[0]), V(i, sh[1]), V(j, sh[1]), V(j, sh[0])); }
    if (this.detail > .7) for (let k = 0; k < 8; k++) { const fs = [0, 1, 2, 3, 4, 5].filter(i => F[i].includes(k)); this.tri(...fs.map(i => V(i, k))); }
    return this;
  }
  // box by centre + size. taper: [x,z] scale of the top face
  rbox(cx, cy, cz, sx, sy, sz, b = .006, o = {}) {
    const q = [], tx = o.taper ? o.taper[0] : 1, tz = o.taper ? o.taper[1] : 1, sh = o.shear || [0, 0];
    for (let i = 0; i < 8; i++) { const top = i & 2; q.push([cx + (i & 1 ? .5 : -.5) * sx * (top ? tx : 1) + (top ? sh[0] : 0), cy + (top ? .5 : -.5) * sy, cz + (i & 4 ? .5 : -.5) * sz * (top ? tz : 1) + (top ? sh[1] : 0)]); }
    return this.hexa(q, b, o);
  }
  // box between two points (bars, straps, plates): width along `side` dir
  bar(p, q, w, h, b = .003, side = [0, 1, 0]) {
    const P = v3(...p), Q = v3(...q), d = Q.clone().sub(P).normalize(), s = v3(...side); if (Math.abs(s.clone().normalize().dot(d)) > .98) s.set(Math.abs(d.x) > .9 ? 0 : 1, 0, Math.abs(d.x) > .9 ? 1 : 0); const n = v3().crossVectors(d, s).normalize(); s.crossVectors(n, d).normalize(); const c = [];
    for (let i = 0; i < 8; i++) c.push((i & 4 ? Q : P).clone().addScaledVector(n, (i & 1 ? .5 : -.5) * w).addScaledVector(s, (i & 2 ? .5 : -.5) * h)); return this.hexa(c, b);
  }

  // --- lathe: profile [[radius, height], ...] about local +Y (or axis) ---------------------------------------------------
  lathe(prof, seg = 16, { crease = 35, axis = 'y', arc = Math.PI * 2, wear = 0, uvR = 0 } = {}) {
    seg = Math.max(this.detail < .7 ? 5 : 6, Math.round(seg * Math.min(1, this.detail + .1))); const run = this._runs(prof, crease, false), cl = arc > 6.28;
    const put = (r, h, a, nr, nh, u, v, w) => { const c = Math.cos(a), s = Math.sin(a); if (axis === 'y') return this.vert(r * c, h, r * s, nr * c, nh, nr * s, u, v, w); if (axis === 'x') return this.vert(h, r * c, r * s, nh, nr * c, nr * s, u, v, w); return this.vert(r * c, r * s, h, nr * c, nr * s, nh, u, v, w); };
    let L = 0;
    for (const R of run) {
      let prev = null; for (const q of R) {
        const row = []; for (let i = 0; i <= seg; i++) { const a = arc * i / seg; row.push(put(q.x, q.y, a, q.nx, q.ny, uvR ? a / 6.2832 * uvR : a * Math.max(q.x, .02), q.s, wear * (q.end ? 1 : 0))); } if (prev) for (let i = 0; i < seg; i++) this.quad(prev[i], prev[i + 1], row[i + 1], row[i]); prev = row;
      }
    }
    return this;
  }
  // split a 2D profile into smooth runs at creases; normal points to the right-hand side (outward for profiles listed bottom->top about an axis)
  _runs(prof, crease, closed) {
    const n = prof.length, seg = [], cc = Math.cos(crease * Math.PI / 180); let s = 0; const S = [0];
    for (let i = 0; i < n - 1; i++) { const dx = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dx, dy) || 1e-9; seg.push([dy / l, -dx / l]); s += l; S.push(s); }
    const runs = [[]]; const add = (i, nx, ny, end) => { const l = Math.hypot(nx, ny) || 1; runs[runs.length - 1].push({ x: prof[i][0], y: prof[i][1], nx: nx / l, ny: ny / l, s: S[i], end }); };
    for (let i = 0; i < n; i++) {
      const a = seg[i - 1], b = seg[i]; if (!a) { add(i, b[0], b[1], 0); continue; } if (!b) { add(i, a[0], a[1], 0); continue; }
      if (a[0] * b[0] + a[1] * b[1] < cc) { add(i, a[0], a[1], 1); runs.push([]); add(i, b[0], b[1], 1); } else add(i, a[0] + b[0], a[1] + b[1], 0);
    }
    return runs;
  }
  cyl(r, h, seg = 14, o = {}) { const b = o.b ?? Math.min(.004, r * .25); return this.lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]], seg, { crease: 50, ...o }); }
  // hex bolt with washer, head along +Y of a frame at p pointing along dir
  bolt(p, dir, s = .009) {
    if (this.detail < .7) return this; const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(...dir).normalize()); this.push(new THREE.Matrix4().compose(v3(...p), q, v3(1, 1, 1)));
    this.lathe([[s * 1.5, 0], [s * 1.5, s * .25], [s, s * .25]], 8, { crease: 30 }); const sv = this.detail; this.detail = 1; this.lathe([[s, s * .2], [s * .97, s * .95], [s * .75, s * 1.1], [0, s * 1.1]], 6, { crease: 20, wear: 1 }); this.detail = sv; this.pop(); return this;
  }

  // --- tube along a polyline with filleted bends --------------------------------------------------------------------------
  // path: [[x,y,z],...]; f = bend radius; prof: optional 2D closed profile [[a,b],...] instead of a circle. w: optional fn(t01)->bone weight; rad: fn(t)->radius scale
  tube(path, r, { seg = 10, f = .05, caps = true, closed = false, prof = null, w = null, rad = null, up = null, bend = 5 } = {}) {
    seg = Math.max(4, Math.round(seg * Math.min(1, this.detail * .7 + .3))); bend = Math.max(1, Math.round(bend * this.detail));
    const P = this.fillet(path.map(p => p.isVector3 ? p.clone() : v3(...p)), f, bend, closed), n = P.length, T = [];
    for (let i = 0; i < n; i++) { const a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]; T.push(b.clone().sub(a).normalize()); if (!(T[i].lengthSq() > .5)) T[i].copy(T[i - 1] || v3(0, 0, 1)); }
    let U = up ? v3(...up) : Math.abs(T[0].y) < .9 ? v3(0, 1, 0) : v3(1, 0, 0); U.addScaledVector(T[0], -U.dot(T[0])).normalize();
    const ring = prof ? prof.length : seg, rows = []; let L = 0; const Ls = [0]; for (let i = 1; i < n; i++) { L += P[i].distanceTo(P[i - 1]); Ls.push(L); }
    const R = i => { const row = [], t = T[i], B = v3().crossVectors(t, U).normalize(), rs = rad ? rad(Ls[i] / L) : 1, wt = w ? w(Ls[i] / L) : -1; U.crossVectors(B, t).normalize(); for (let j = 0; j <= ring; j++) { const a = j / ring * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nx = U.x * c + B.x * s, ny = U.y * c + B.y * s, nz = U.z * c + B.z * s; row.push(this.vert(P[i].x + nx * r * rs, P[i].y + ny * r * rs, P[i].z + nz * r * rs, nx, ny, nz, a * r, Ls[i], undefined, wt)); } return row; };
    const tq = new THREE.Quaternion(); for (let i = 0; i < n; i++) { if (i) U.applyQuaternion(tq.setFromUnitVectors(T[i - 1], T[i])); rows.push(R(i)); } // parallel transport
    if (closed) rows.push(rows[0]);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < ring; j++) this.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
    if (caps && !closed) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const wr = this.wire, wt = w ? w(i ? 1 : 0) : -1; const t = T[i]; const ids = []; this.wire = 0; const U2 = v3(Math.abs(t.y) < .9 ? 0 : 1, Math.abs(t.y) < .9 ? 1 : 0, 0), B = v3().crossVectors(t, U2).normalize(); U2.crossVectors(B, t); for (let j = 0; j < seg; j++) { const a = j / seg * 6.2832, c = Math.cos(a) * r * (rad ? rad(i ? 1 : 0) : 1), q = Math.sin(a) * r * (rad ? rad(i ? 1 : 0) : 1); ids.push(this.vert(P[i].x + U2.x * c + B.x * q, P[i].y + U2.y * c + B.y * q, P[i].z + U2.z * c + B.z * q, t.x * s, t.y * s, t.z * s, c, q, 0, wt)); } for (let j = 1; j < seg - 1; j++) this.tri(ids[0], ids[j], ids[j + 1]); this.wire = wr; }
    return this;
  }
  fillet(P, f, k, closed) {
    const n = P.length; if (n < 3 || !f) return P; const o = [];
    for (let i = 0; i < n; i++) {
      if (!closed && (i === 0 || i === n - 1)) { o.push(P[i]); continue; } const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d0 = a.clone().sub(b), d1 = c.clone().sub(b), l0 = d0.length(), l1 = d1.length(); d0.divideScalar(l0); d1.divideScalar(l1);
      const ang = Math.PI - d0.angleTo(d1); if (ang < .03) { o.push(b); continue; } const t = Math.min(f * Math.tan(ang / 2), l0 * .48, l1 * .48), q = Math.max(1, Math.ceil(k * ang / 1.57)); const s = b.clone().addScaledVector(d0, t), e = b.clone().addScaledVector(d1, t);
      for (let j = 0; j <= q; j++) { const u = j / q; o.push(s.clone().multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(e, u * u)); }
    } return o;
  }
  // --- sweep an open 2D profile along a list of frames {p, x, y} (x,y = profile axes in 3D). Used for flares, seals, gutters --
  sweep(prof, frames, { crease = 40, closed = false, wear = 0, caps = false } = {}) {
    const runs = this._runs(prof, crease, false), n = frames.length; const LL = [0]; for (let i = 1; i < n; i++) LL.push(LL[i - 1] + frames[i].p.distanceTo(frames[i - 1].p));
    for (const R of runs) {
      let prev = null; for (let i = 0; i < n + (closed ? 1 : 0); i++) { const F = frames[i % n], row = R.map(q => this.vert(F.p.x + F.x.x * q.x + F.y.x * q.y, F.p.y + F.x.y * q.x + F.y.y * q.y, F.p.z + F.x.z * q.x + F.y.z * q.y, F.x.x * q.nx + F.y.x * q.ny, F.x.y * q.nx + F.y.y * q.ny, F.x.z * q.nx + F.y.z * q.ny, LL[i % n], q.s, q.end ? wear : 0)); if (prev) for (let j = 0; j < row.length - 1; j++) this.quad(prev[j], prev[j + 1], row[j + 1], row[j]); prev = row; }
    }
    if (caps && !closed) for (const i of [0, n - 1]) { const F = frames[i], t = frames[i ? n - 1 : 1].p.clone().sub(frames[i ? n - 2 : 0].p).normalize().multiplyScalar(i ? 1 : -1), id = prof.map(q => this.vert(F.p.x + F.x.x * q[0] + F.y.x * q[1], F.p.y + F.x.y * q[0] + F.y.y * q[1], F.p.z + F.x.z * q[0] + F.y.z * q[1], t.x, t.y, t.z, q[0], q[1], 0)); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(prof.map(q => new THREE.Vector2(...q)), [])) this.tri(id[a], id[b], id[c]); }
    return this;
  }
  // regular grid of points fn(i/nu, j/nv, out) with smooth normals toward hint
  grid(nu, nv, fn, hint, { two = false } = {}) {
    nu = Math.max(1, Math.round(nu * Math.min(1, this.detail + .15))); nv = Math.max(1, Math.round(nv * Math.min(1, this.detail + .15))); const hf = typeof hint === 'function', H = hf ? v3() : v3(...hint), n = v3(), p = v3(), e = .004;
    for (const s of two ? [1, -1] : [1]) { const id = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; fn(Math.min(1, u + e), v, _c); fn(Math.max(0, u - e), v, _d); _c.sub(_d); fn(u, Math.min(1, v + e), _d); fn(u, Math.max(0, v - e), _e); _d.sub(_e); n.crossVectors(_c, _d).normalize(); fn(u, v, p); if (hf) hint(p, H); if (n.dot(H) < 0) n.negate(); n.multiplyScalar(s); id.push(this.vert(p.x, p.y, p.z, n.x, n.y, n.z, p.x + p.z, p.y + p.z * .3)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; this.quad(id[a], id[a + nv + 1], id[a + nv + 2], id[a + 1]); } } return this;
  }
  // stencil block letters for BULLDOG, standing in local XY, height h, extruded th
  text(str, h, th, gap = .16) {
    const w = .72, G = { B: { o: [[0, 0], [.6, 0], [w, .12], [w, .42], [.64, .5], [w, .58], [w, .88], [.6, 1], [0, 1]], h: [[[.24, .2], [.48, .2], [.48, .4], [.24, .4]], [[.24, .6], [.48, .6], [.48, .8], [.24, .8]]] }, U: { o: [[0, .12], [.12, 0], [.6, 0], [w, .12], [w, 1], [.48, 1], [.48, .2], [.24, .2], [.24, 1], [0, 1]] }, L: { o: [[0, 0], [.64, 0], [.64, .21], [.24, .21], [.24, 1], [0, 1]] }, D: { o: [[0, 0], [.56, 0], [w, .16], [w, .84], [.56, 1], [0, 1]], h: [[[.24, .2], [.48, .2], [.48, .8], [.24, .8]]] }, O: { o: [[0, .14], [.14, 0], [.58, 0], [w, .14], [w, .86], [.58, 1], [.14, 1], [0, .86]], h: [[[.24, .2], [.48, .2], [.48, .8], [.24, .8]]] }, G: { o: [[0, .14], [.14, 0], [.6, 0], [w, .12], [w, .56], [.4, .56], [.4, .37], [.49, .37], [.49, .2], [.24, .2], [.24, .8], [w, .8], [w, .88], [.6, 1], [.14, 1], [0, .86]] } };
    const tot = str.length * w + (str.length - 1) * gap; let x = -tot * h / 2; for (const ch of str) { const g = G[ch], m = q => q.map(p => [x + p[0] * h, p[1] * h - h / 2]); this.prism(m(g.o), th, { holes: (g.h || []).map(m), r: h * .02, c: .0001, back: false }); x += (w + gap) * h; } return this;
  }

  // append another accumulator (same bone space); used to fold several into one shadow caster
  merge(o) { const n = this.count, k = this.mats.length; for (const a of ['pos', 'nor', 'uv', 'bone', 'ex']) for (let i = 0; i < o[a].length; i++) this[a].push(o[a][i]); for (let i = 0; i < o.mi.length; i++) this.mi.push(o.mi[i] + k); for (let i = 0; i < o.idx.length; i++) this.idx.push(o.idx[i] + n); this.mats.push(...o.mats); return this; }
  // --- bake to BufferGeometry ----------------------------------------------------------------------------------------------
  // ao: Uint8Array per vertex or null. exposure(x,y,z,nx,ny,nz)->0..1 mud exposure
  build(ao, exposure) {
    const n = this.count, g = new THREE.BufferGeometry(), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), sur = new Uint8Array(n * 4), bon = new Uint8Array(n * 4), k = new THREE.Color(), M = this.mats.map(m => { k.set(m.c); return [Math.round(k.r ** (1 / 2.2) * 255), Math.round(k.g ** (1 / 2.2) * 255), Math.round(k.b ** (1 / 2.2) * 255), m]; });
    for (let i = 0; i < n; i++) {
      const [r, gg, b, m] = M[this.mi[i]], x = this.pos[i * 3], y = this.pos[i * 3 + 1], z = this.pos[i * 3 + 2], nx = this.nor[i * 3], ny = this.nor[i * 3 + 1], nz = this.nor[i * 3 + 2];
      nor[i * 4] = nx * 127; nor[i * 4 + 1] = ny * 127; nor[i * 4 + 2] = nz * 127; 
      col[i * 4] = r; col[i * 4 + 1] = gg; col[i * 4 + 2] = b; col[i * 4 + 3] = ao ? ao[i] : 255;
      sur[i * 4] = m.r * 255; sur[i * 4 + 1] = (exposure ? exposure(x, y, z, nx, ny, nz) * m.mud : 0) * 255; sur[i * 4 + 2] = this.ex[i * 2] * m.wear * 255; sur[i * 4 + 3] = m.k * 32 + Math.round(m.m * 31);
      bon[i * 4] = this.bone[i * 3]; bon[i * 4 + 1] = this.bone[i * 3 + 1]; bon[i * 4 + 2] = Math.round(this.bone[i * 3 + 2] * 255); bon[i * 4 + 3] = Math.round(this.ex[i * 2 + 1] * 2000);
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('aSur', new THREE.BufferAttribute(sur, 4, true)); g.setAttribute('aBon', new THREE.BufferAttribute(bon, 4, false));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.idx), 1) : new THREE.BufferAttribute(new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); return g;
  }
}
