// DEEPRUT terrain runtime: height clipmap windows, deformable soft layer, LOD mesh, sun-shadow bake, sampling API.
//
//   world grid (2 m, terrain-gen.js) ──► evalAt() (terrain-field.js) ──► window 0: 512² @ 0.125 m around the truck  ─┐
//                                                                  └──► window 1: 512² @ 0.5 m                       ├─► GPU textures AND sample()
//   persisted wheel tracks (8 m chunks, sparse) ─────────────────────────────────────────────────────────────────────┘
//
// The near mesh vertices sit exactly on window texels, so what the tyres touch is what is drawn.
import * as THREE from 'three';
import { WORLD, LAYER, SURFACE, QUALITY } from './config.js';
import { sat, smooth, lerp, clamp, Simplex } from './noise.js';
import { generateWorld, N, CELL, HALF, CN, CCELL, CHALF, BN, BCELL } from './terrain-gen.js';
import { createField, noiseTile } from './terrain-field.js';
import { terrainMaterial, patchFragment } from './terrain-shader.js';
import { CpuTerrain, liteMaterial, basicMaterial } from './terrain-lite.js';
import { GroundCache, cachedMaterial } from './terrain-cache.js';
import { createWater } from './terrain-water.js';

const W0 = 512, WM = W0 - 1, NN = N * N;

// ---------------------------------------------------------------- half floats
const fv = new Float32Array(1), iv = new Uint32Array(fv.buffer);
const half = v => { fv[0] = v; const x = iv[0], s = x >>> 16 & 0x8000; let m = x >>> 12 & 0x7ff; const e = x >>> 23 & 0xff; if (e < 103) return s; if (e > 142) return s | 0x7bff; if (e < 113) { m |= 0x800; return s | (m >> 114 - e) + (m >> 113 - e & 1); } return (s | e - 112 << 10 | m >> 1) + (m & 1); };

// ---------------------------------------------------------------- raw GL textures (partial uploads, ImageBitmap arrays) wrapped for three
class GLTex {
  constructor(renderer, o) { this.r = renderer; this.o = o; this.tex = new (o.layers ? THREE.DataArrayTexture : THREE.Texture)(null, o.w, o.h, o.layers || 1); this.tex.version = 0; this.init(); }
  init() { const gl = this.gl = this.r.getContext(), o = this.o, T = this.T = o.layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t = this.t = gl.createTexture(), P = this.r.properties.get(this.tex); P.__webglTexture = t; P.__webglInit = true; P.__version = 0; this.bind();
    const lv = o.mips ? Math.floor(Math.log2(Math.max(o.w, o.h))) + 1 : 1; if (o.layers) gl.texStorage3D(T, lv, gl[o.internal], o.w, o.h, o.layers); else gl.texStorage2D(T, lv, gl[o.internal], o.w, o.h);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, o.nearest ? gl.NEAREST : o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, o.nearest ? gl.NEAREST : gl.LINEAR); const wr = gl[o.wrap || 'CLAMP_TO_EDGE']; gl.texParameteri(T, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(T, gl.TEXTURE_WRAP_T, wr);
    const ex = o.aniso && gl.getExtension('EXT_texture_filter_anisotropic'); if (ex) gl.texParameterf(T, ex.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, gl.getParameter(ex.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); }
  bind() { this.r.state.bindTexture(this.T, this.t); }
  pix(rl = 0, sp = 0, sr = 0) { const gl = this.gl; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, rl); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, sp); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, sr); }
  put(data, x = 0, y = 0, w = this.o.w, h = this.o.h, layer = 0) { const gl = this.gl, o = this.o; this.bind(); const bmp = !ArrayBuffer.isView(data); this.pix(bmp ? 0 : o.w, bmp ? 0 : x, bmp ? 0 : y); if (o.layers) { if (bmp) gl.texSubImage3D(this.T, 0, 0, 0, layer, w, h, 1, gl[o.format], gl[o.type], data); else gl.texSubImage3D(this.T, 0, x, y, layer, w, h, 1, gl[o.format], gl[o.type], data); } else gl.texSubImage2D(this.T, 0, x, y, w, h, gl[o.format], gl[o.type], data); this.pix(); }
  mip() { this.bind(); this.gl.generateMipmap(this.T); }
}

// ---------------------------------------------------------------- a toroidal height window that follows the truck
class Window {
  constructor(renderer, cell, coarse, field, store) {
    this.c = cell; this.inv = 1 / cell; this.coarse = coarse; this.field = field; this.store = store; const n = W0 * W0; this.ix = this.iz = null;
    this.h = new Float32Array(n); this.h0 = new Float32Array(n); this.soft = new Float32Array(n); this.dh = new Float32Array(n); this.rut0 = new Float32Array(n); this.churn = new Float32Array(n); this.half = new Uint16Array(n * 4);
    this.th = new GLTex(renderer, { w: W0, h: W0, internal: 'R32F', format: 'RED', type: 'FLOAT', nearest: true, wrap: 'REPEAT' }); this.ts = new GLTex(renderer, { w: W0, h: W0, internal: 'RGBA16F', format: 'RGBA', type: 'HALF_FLOAT', wrap: 'REPEAT' });
    if (!coarse) { this.trk = new Uint8Array(n * 4); this.tt = new GLTex(renderer, { w: W0, h: W0, internal: 'RGBA8', format: 'RGBA', type: 'UNSIGNED_BYTE', nearest: true, wrap: 'REPEAT' }); }
    this.dirty = [];
  }
  inside(x, z, m = 2) { const u = x * this.inv - this.ix, v = z * this.inv - this.iz; return u >= m && v >= m && u < W0 - 1 - m && v < W0 - 1 - m; }
  // evaluate texels [ix0,ix0+w) x [iz0,iz0+h) (world texel indices) and overlay persisted tracks
  fill(ix0, iz0, w, h) {
    const F = this.field, c = this.c, co = this.coarse; for (let j = iz0; j < iz0 + h; j++) { const row = (j & WM) * W0; for (let i = ix0; i < ix0 + w; i++) { const k = row + (i & WM), o = F.evalAt(i * c, j * c, co); this.h0[k] = this.h[k] = o.h; this.soft[k] = o.soft; this.rut0[k] = o.rut; this.churn[k] = o.churn; this.dh[k] = 0; } }
    this.store.overlay(this, ix0, iz0, w, h);
  }
  // recompute slopes for a region and upload it (splitting at the torus seam)
  flush(ix0, iz0, w, h) {
    const x0 = Math.max(this.ix, ix0 - 1), z0 = Math.max(this.iz, iz0 - 1), x1 = Math.min(this.ix + W0, ix0 + w + 1), z1 = Math.min(this.iz + W0, iz0 + h + 1), q = .5 / this.c, H = this.h, S = this.half;
    for (let j = z0; j < z1; j++) { const r = (j & WM) * W0, u = (Math.max(j - 1, this.iz) & WM) * W0, d = (Math.min(j + 1, this.iz + WM) & WM) * W0; for (let i = x0; i < x1; i++) { const m = i & WM, k = r + m, k4 = k * 4; S[k4] = half((H[r + (Math.min(i + 1, this.ix + WM) & WM)] - H[r + (Math.max(i - 1, this.ix) & WM)]) * q); S[k4 + 1] = half((H[d + m] - H[u + m]) * q); S[k4 + 2] = half(this.dh[k] + this.rut0[k]); S[k4 + 3] = half(this.churn[k]); } }
    for (let z = z0; z < z1;) { const tz = z & WM, hh = Math.min(z1 - z, W0 - tz); for (let x = x0; x < x1;) { const tx = x & WM, ww = Math.min(x1 - x, W0 - tx); this.th.put(H, tx, tz, ww, hh); this.ts.put(S, tx, tz, ww, hh); if (this.tt) this.tt.put(this.trk, tx, tz, ww, hh); x += ww; } z += hh; }
  }
  // slide so that (x,z) is central; only newly exposed strips are evaluated
  follow(x, z, slack = 4) {
    const nx = Math.round(x * this.inv) - W0 / 2, nz = Math.round(z * this.inv) - W0 / 2; if (this.ix === null || Math.abs(nx - this.ix) >= W0 || Math.abs(nz - this.iz) >= W0) { this.ix = nx; this.iz = nz; this.fill(nx, nz, W0, W0); this.flush(nx, nz, W0, W0); this.dirty.length = 0; return; }
    const dx = nx - this.ix, dz = nz - this.iz; if (Math.abs(dx) < slack && Math.abs(dz) < slack) return; this.ix = nx; this.iz = nz;
    if (dx) { const w = Math.abs(dx), x0 = dx > 0 ? nx + W0 - w : nx; this.fill(x0, nz, w, W0); this.dirty.push([x0, nz, w, W0]); } if (dz) { const h = Math.abs(dz), z0 = dz > 0 ? nz + W0 - h : nz; this.fill(nx, z0, W0, h); this.dirty.push([nx, z0, W0, h]); }
  }
  mark(x0, z0, w, h) { for (const d of this.dirty) { const ax = Math.min(d[0], x0), az = Math.min(d[1], z0), bx = Math.max(d[0] + d[2], x0 + w), bz = Math.max(d[1] + d[3], z0 + h); if ((bx - ax) * (bz - az) < 1.6 * (d[2] * d[3] + w * h)) { d[0] = ax; d[1] = az; d[2] = bx - ax; d[3] = bz - az; return; } } this.dirty.push([x0, z0, w, h]); }
  sync() { for (const d of this.dirty) this.flush(d[0], d[1], d[2], d[3]); this.dirty.length = 0; }
  bil(A, x, z) { let u = x * this.inv, v = z * this.inv; const i = Math.floor(u), j = Math.floor(v); u -= i; v -= j; const r0 = (j & WM) * W0, r1 = ((j + 1) & WM) * W0, a = i & WM, b = (i + 1) & WM; return (A[r0 + a] * (1 - u) + A[r0 + b] * u) * (1 - v) + (A[r1 + a] * (1 - u) + A[r1 + b] * u) * v; }
}

// ---------------------------------------------------------------- persisted wheel tracks: sparse 8 m chunks of 64² texels
class TrackStore {
  constructor(max) { this.m = new Map(); this.max = max; }
  key(cx, cz) { return (cx + 512) * 1024 + cz + 512; }
  get(cx, cz, make) { const k = this.key(cx, cz); let c = this.m.get(k); if (!c && make) { if (this.m.size >= this.max) this.m.delete(this.m.keys().next().value); this.m.set(k, c = { dh: new Int16Array(4096), ch: new Uint8Array(4096), tr: new Uint8Array(16384) }); } return c; }
  overlay(win, ix0, iz0, w, h) { if (win.trk) for (let j = iz0; j < iz0 + h; j++) { const r = (j & WM) * W0; for (let i = ix0; i < ix0 + w; i++) win.trk[(r + (i & WM)) * 4 + 3] = 0; } if (!this.m.size) return; const st = win.coarse ? 4 : 1, x1 = (ix0 + w - 1) * st, z1 = (iz0 + h - 1) * st;
    for (let cz = iz0 * st >> 6; cz <= z1 >> 6; cz++) for (let cx = ix0 * st >> 6; cx <= x1 >> 6; cx++) { const c = this.get(cx, cz); if (!c) continue; const i0 = Math.max(ix0, cx * 64 / st), i1 = Math.min(ix0 + w, (cx + 1) * 64 / st), j0 = Math.max(iz0, cz * 64 / st), j1 = Math.min(iz0 + h, (cz + 1) * 64 / st); for (let j = j0; j < j1; j++)for (let i = i0; i < i1; i++) { const q = ((j * st) & 63) * 64 + ((i * st) & 63); if (!c.dh[q] && !c.ch[q]) continue; const k = (j & WM) * W0 + (i & WM), d = c.dh[q] / 1000; win.dh[k] = d; win.h[k] = win.h0[k] + d; win.churn[k] = Math.max(win.churn[k], c.ch[q] / 255); if (win.trk) for (let a = 0; a < 4; a++) win.trk[k * 4 + a] = c.tr[q * 4 + a]; } } }
}

// ---------------------------------------------------------------- heightfield sun shadow (soft, long-range), rebaked a few rows per frame
class SunShadow {
  constructor(renderer, H) { this.H = H; this.S = new Float32Array(NN); this.D = new Float32Array(NN); this.out = new Uint8Array(NN).fill(255); this.last = new THREE.Vector3(9, 9, 9); this.tol = .99999; this.dir = new THREE.Vector3(); this.row = N; this.t = new GLTex(renderer, { w: N, h: N, internal: 'R8', format: 'RED', type: 'UNSIGNED_BYTE' }); }
  start(d) { this.dir.copy(d); this.last.copy(d); this.row = 0; const hl = Math.max(1e-4, Math.hypot(d.x, d.z)); this.zMajor = Math.abs(d.z) >= Math.abs(d.x); const maj = this.zMajor ? d.z : d.x, min = this.zMajor ? d.x : d.z; this.sgn = maj >= 0 ? 1 : -1; this.sh = min / Math.max(1e-4, Math.abs(maj)); this.st = CELL * Math.hypot(1, this.sh); this.drop = this.st * Math.max(.012, d.y) / hl; }
  // rows are swept away from the sun; each cell inherits the shadow plane of its up-sun neighbour, lowered by the sun's slope
  step(rows) { const { H, S, D, out, zMajor, sgn, sh, st, drop } = this, e = Math.min(N, this.row + rows), si = zMajor ? 1 : N, sj = zMajor ? N : 1;
    for (; this.row < e; this.row++) { const j = sgn > 0 ? N - 1 - this.row : this.row, pj = j + sgn, edge = pj < 0 || pj >= N; for (let i = 0; i < N; i++) { const k = j * sj + i * si; let s = -1e4, dd = 0; if (!edge) { const q = clamp(i + sh, 0, N - 1.001), a = q | 0, t = q - a, ka = pj * sj + a * si, kb = ka + si, ha = Math.max(H[ka], S[ka]), hb = Math.max(H[kb], S[kb]); s = ha * (1 - t) + hb * t - drop; dd = (H[ka] >= S[ka] ? 0 : D[ka]) + st; } S[k] = s; D[k] = dd; const pen = .35 + dd * .014, v = (s - H[k] + pen * .4) / pen; out[k] = v <= 0 ? 255 : v >= 1 ? 0 : 255 * (1 - v * v * (3 - 2 * v)); } }
    if (this.row >= N) { this.t.put(out); return true; } return false; }
  update(d, rows) { if (this.row < N) this.step(rows); else if (d.x * this.last.x + d.y * this.last.y + d.z * this.last.z < this.tol) this.start(d); }
  at(x, z) { const i = clamp(Math.round((x + HALF) / CELL), 0, N - 1), j = clamp(Math.round((z + HALF) / CELL), 0, N - 1); return this.out[j * N + i] / 255; }
}

/** See DESIGN.md. Additional members beyond the contract are listed at the bottom of this function. */
export async function createTerrain(ctx, onProgress = null) {
  const { renderer, scene, q, uniforms: Uc } = ctx, low = q.name === 'low'; const images = loadLayers(ctx);
  const W = await generateWorld({ seed: WORLD.seed, onProgress: p => onProgress?.(p * .7) }), field = createField(W), { H } = W;
  const T = {}; const raw = [];                                                 // GPU-side world maps
  const mk = (o, up) => { const t = new GLTex(renderer, o); up(t); raw.push([t, up]); return t; };
  T.base = mk({ w: N, h: N, internal: 'R32F', format: 'RED', type: 'FLOAT', nearest: true }, t => t.put(H)); T.coarse = mk({ w: CN, h: CN, internal: 'R32F', format: 'RED', type: 'FLOAT', nearest: true }, t => t.put(W.C));
  { const S = new Uint16Array(NN * 4); for (let k = 0; k < NN; k++) { S[k * 4] = half(W.slope[k * 2]); S[k * 4 + 1] = half(W.slope[k * 2 + 1]); S[k * 4 + 2] = half(W.ao[k]); S[k * 4 + 3] = half(W.lat[k]); } T.slope = mk({ w: N, h: N, internal: 'RGBA16F', format: 'RGBA', type: 'HALF_FLOAT', mips: true }, t => { t.put(S); t.mip(); }); T.occlude = items => { // trees, rocks and buildings darken the ground around them. Baked into the hollows map that every ground shader reads already, so it costs nothing per frame
      const O = new Float32Array(NN), blob = (x, z, r, k, hx = 0, hz = 0, c = 1, s = 0) => { const R = Math.hypot(hx, hz) + r * 1.9, i0 = Math.max(0, Math.ceil((x - R + 1024) / 2)), i1 = Math.min(N - 1, Math.floor((x + R + 1024) / 2)), j0 = Math.max(0, Math.ceil((z - R + 1024) / 2)), j1 = Math.min(N - 1, Math.floor((z + R + 1024) / 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i * 2 - 1024 - x, dz = j * 2 - 1024 - z, u = Math.max(0, Math.abs(dx * c + dz * s) - hx), v = Math.max(0, Math.abs(dz * c - dx * s) - hz); O[j * N + i] += k * Math.exp(-(u * u + v * v) / (r * r)); } };
      for (const o of items) { if (o.h > 1.5 && o.r > 0 && o.hx === undefined) blob(o.x, o.z, Math.min(4.6, 1.5 + .17 * o.h), Math.min(.62, .16 + .028 * o.h)); else if (o.rx) { const m = Math.max(o.rx, o.rz); if (m > .55) blob(o.x, o.z, .9 + m * .55, Math.min(.75, .22 + .16 * o.ry), o.rx * .6, o.rz * .6, o.c, o.s); } else if (o.hx && Math.min(o.hx, o.hz) > .35 && o.hy > .3) blob(o.x, o.z, 1.3 + Math.min(1.6, o.hy * .6), Math.min(.95, .30 + .25 * o.hy), o.hx, o.hz, o.c, o.s); }
      for (let k = 0; k < NN; k++) S[k * 4 + 2] = half(W.ao[k] / (1 + O[k])); T.slope.put(S); T.slope.mip(); }; }
  T.maps = mk({ w: N, h: N, layers: 4, internal: 'RGBA8', format: 'RGBA', type: 'UNSIGNED_BYTE', mips: true, wrap: 'MIRRORED_REPEAT' }, t => { for (let i = 0; i < 4; i++) t.put(i < 3 ? W.W[i] : W.AUX, 0, 0, N, N, i); t.mip(); });
  { const nz = noiseTile(); T.noise = mk({ w: 256, h: 256, internal: 'RGBA8', format: 'RGBA', type: 'UNSIGNED_BYTE', mips: true, wrap: 'REPEAT', aniso: 4 }, t => { t.put(nz); t.mip(); }); }
  onProgress?.(.74); const { alb, nrm } = await images; const S = q.texSize; const lay = internal => ({ w: S, h: S, layers: 12, internal, format: 'RGBA', type: 'UNSIGNED_BYTE', mips: true, wrap: 'REPEAT', aniso: q.aniso });
  T.alb = mk(lay('SRGB8_ALPHA8'), t => { alb.forEach((b, i) => t.put(b, 0, 0, S, S, i)); t.mip(); }); onProgress?.(.8); await 0; T.nrm = mk({ ...lay('RGBA8'), layers: nrm.length }, t => { nrm.forEach((b, i) => t.put(b, 0, 0, S, S, i)); t.mip(); }); onProgress?.(.86);
  const store = new TrackStore(low ? 500 : 1000), win0 = new Window(renderer, .125, false, field, store), win1 = new Window(renderer, .5, true, field, store), sun = new SunShadow(renderer, H);
  if (q.mobile) sun.tol = .99997; sun.start(Uc.uSunDir.value); sun.step(N); win0.follow(0, 0); onProgress?.(.93); win1.follow(0, 0); onProgress?.(.97);
  Uc.uTerrainSun = { value: sun.t.tex };                                        // other materials may multiply their sunlight by this (uv = (xz + 1025) / 2048)

  // ---- mesh: CDLOD quadtree of instanced 16x16 patches
  const d0 = low || q.name === 'medium' ? .25 : .125, R = { low: 2.7, medium: 3.2 }[q.name] ?? 3.7, LV = Math.round(Math.log2(8192 / 32 / d0)), U = { uFocus: { value: new THREE.Vector4(0, 0, 0, 1) }, uRange: { value: R } };
  const pg = new THREE.PlaneGeometry(1, 1, 16, 16), geo = new THREE.InstancedBufferGeometry(); { const P = new Float32Array(17 * 17 * 3); for (let j = 0, k = 0; j < 17; j++)for (let i = 0; i < 17; i++) { P[k++] = i; P[k++] = 0; P[k++] = j; } geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); const I = []; for (let j = 0; j < 16; j++)for (let i = 0; i < 16; i++) { const a = j * 17 + i, b = a + 1, c = a + 17, d = c + 1; if (i + j & 1) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); } geo.setIndex(I); } pg.dispose();
  const MAXI = 4096, inst = new Float32Array(MAXI * 3), ia = new THREE.InstancedBufferAttribute(inst, 3); ia.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iPatch', ia); geo.instanceCount = 0; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const tex = { tBase: T.base.tex, tCoarse: T.coarse.tex, tH0: win0.th.tex, tH1: win1.th.tex, tSlope: T.slope.tex, tSun: sun.t.tex, tS0: win0.ts.tex, tS1: win1.ts.tex, tNoise: T.noise.tex, tTrk: win0.tt.tex, tAlb: T.alb.tex, tNrm: T.nrm.tex, tMaps: T.maps.tex };
  const mat = terrainMaterial(ctx, tex, U), mesh = new THREE.Mesh(geo, mat); mesh.name = 'terrain'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false; mesh.matrixAutoUpdate = false; const root = new THREE.Group(); root.name = 'terrain-root'; root.add(mesh); scene.add(root);
  // min/max pyramid over 32 m nodes for frustum culling
  const PY = []; { let n = 256, mn = new Float32Array(n * n), mx = new Float32Array(n * n); for (let j = 0; j < n; j++)for (let i = 0; i < n; i++) { const x = i * 32 - CHALF, z = j * 32 - CHALF; let a = 1e9, b = -1e9; if (x >= -HALF && z >= -HALF && x < HALF && z < HALF) { const gi = (x + HALF) / 2, gj = (z + HALF) / 2; for (let v = gj; v <= Math.min(N - 1, gj + 16); v++)for (let u = gi; u <= Math.min(N - 1, gi + 16); u++) { const h = H[v * N + u]; if (h < a) a = h; if (h > b) b = h; } } for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const h = W.C[Math.min(CN - 1, j + v) * CN + Math.min(CN - 1, i + u)]; if (x < -HALF || z < -HALF || x >= HALF - 32 || z >= HALF - 32) { a = Math.min(a, h); b = Math.max(b, h); } } mn[j * n + i] = a - 1; mx[j * n + i] = b + 1.5; } PY.push([n, mn, mx]); while (n > 1) { const m = n >> 1, a = new Float32Array(m * m), b = new Float32Array(m * m); for (let j = 0; j < m; j++)for (let i = 0; i < m; i++) { const k = j * 2 * n + i * 2; a[j * m + i] = Math.min(mn[k], mn[k + 1], mn[k + n], mn[k + n + 1]); b[j * m + i] = Math.max(mx[k], mx[k + 1], mx[k + n], mx[k + n + 1]); } n = m; mn = a; mx = b; PY.push([n, mn, mx]); } }
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), box = new THREE.Box3(); let cnt = 0, minLv = 0, far2 = 1e9, camX = 0, camZ = 0; const F = U.uFocus.value;
  const vis = (x, z, s) => { const lv = Math.max(0, Math.round(Math.log2(s / 32))), [n, mn, mx] = PY[lv], c = 32 << lv, k = Math.floor((z + CHALF) / c) * n + Math.floor((x + CHALF) / c); box.min.set(x, mn[k], z); box.max.set(x + s, mx[k], z + s); const ex = Math.max(x - camX, 0, camX - x - s), ez = Math.max(z - camZ, 0, camZ - z - s); return ex * ex + ez * ez < far2 && fr.intersectsBox(box); };
  const near = (x, z, s) => { const ex = Math.max(x - F.x, 0, F.x - x - s), ez = Math.max(z - F.y, 0, F.y - z - s); return Math.sqrt(ex * ex + ez * ez + F.z * F.z); };
  const put = (x, z, d) => { if (cnt < MAXI) { inst[cnt * 3] = x; inst[cnt * 3 + 1] = z; inst[cnt * 3 + 2] = d; cnt++; } };
  const select = (l, x, z) => { const d = d0 * 2 ** l, s = 32 * d, hs = s * .5; if (!vis(x, z, s)) return; const rg = l > minLv ? R * hs : -1; const ox = F.x > x + hs ? 1 : 0, oz = F.y > z + hs ? 1 : 0; for (let q = 0; q < 4; q++) { const a = (q & 1) ^ ox, b = (q >> 1) ^ oz, cx = x + a * hs, cz = z + b * hs; if (near(cx, cz, hs) <= rg) select(l - 1, cx, cz); else if (vis(cx, cz, hs)) put(cx, cz, d); } };

  const water = createWater(ctx, W, { tBase: T.base.tex, tH0: win0.th.tex, tH1: win1.th.tex, tSun: sun.t.tex, tNoise: T.noise.tex }, U); root.add(water.group);

  // ---- renderer selection: 'full' (GPU clipmap, high/ultra), 'lite' (CPU rings + simple shader), 'basic' (stock material)
  let mode = 'full', cpu = null, cache = null, sheet = null; const meshH = (x, z) => win0.inside(x, z, 0) ? win0.bil(win0.h, x, z) : win1.inside(x, z, 0) ? win1.bil(win1.h, x, z) : gridH(x, z);
  function setMode(n) { mode = n; mesh.visible = n === 'full'; if (cpu) cpu.group.visible = n !== 'full'; if (n === 'full') return; if (!cpu) root.add((cpu = new CpuTerrain(meshH, (x, z) => W.coarse(x, z), .25)).group); cpu.wantNormals = n === 'basic'; cpu.refresh(); if (n === 'cached') { cache ??= new GroundCache(renderer, tex, U, Math.max(2, Math.min(4, q.aniso * 2))); cache.invalidate(); cpu.material = cachedMaterial(ctx, tex, U, cache); sheet ??= cache.sheet(() => new Promise(r => setTimeout(r, 0))); } else cpu.material = n === 'lite' ? liteMaterial(ctx, tex, U, patchFragment) : basicMaterial(minimap(W, 2048)); }

  // ---- per-frame
  const focus = new THREE.Vector3();
  function update(camera, truckPos, dt = 0) {
    camera.updateMatrixWorld(); const cp = camera.getWorldPosition(focus); camX = cp.x; camZ = cp.z; const camY = cp.y; const tx = truckPos?.x ?? camX, tz = truckPos?.z ?? camZ, dx = camX - tx, dz = camZ - tz, dl = Math.hypot(dx, dz), detached = dl > 45;
    // window 0 stays with the truck (physics); it leans up to 5 m toward a chase camera
    const k = Math.min(.5, 5 / (dl + 1e-3)), wx = tx + (detached ? 0 : dx * k), wz = tz + (detached ? 0 : dz * k); win0.follow(wx, wz); const fx = detached ? camX : wx, fz = detached ? camZ : wz; const rutted = win0.dirty.length > 0, ruts = mode === 'cached' ? win0.dirty.filter(d => d[2] < 60 && d[3] < 60).map(d => d.map(v => v * .125)) : null; const ground = gridH(camX, camZ), alt = Math.max(0, camY - ground - 9); if (alt < 150) win1.follow(fx, fz, 2); win0.sync(); win1.sync();
    F.set(fx, fz, alt, detached ? 0 : 1); minLv = detached ? Math.round(Math.log2(.5 / d0)) : 0; far2 = (camera.far * 1.02) ** 2; fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (mode === 'full') { cnt = 0; select(LV, -CHALF, -CHALF); geo.instanceCount = cnt; ia.clearUpdateRanges(); ia.addUpdateRange(0, cnt * 3); ia.needsUpdate = true; } else { cpu.update(fx, fz, rutted, fr); if (mode === 'cached') { cache.update(fx, fz, ruts, dt); cpu.material.userData.sync(); } }
    sun.update(Uc.uSunDir.value, low ? 32 : 96); water.update(dt);
  }
  renderer.domElement.addEventListener?.('webglcontextrestored', () => setTimeout(() => { for (const [t, up] of raw) { t.init(); up(t); } for (const w of [win0, win1]) { w.th.init(); w.ts.init(); w.tt?.init(); w.flush(w.ix, w.iz, W0, W0); } sun.t.init(); sun.t.put(sun.out); }, 0));

  // ---- sampling
  const gridH = (x, z) => { let u = (x + HALF) / CELL, v = (z + HALF) / CELL; if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) return W.coarse(x, z); const i = u | 0, j = v | 0, k = j * N + i; u -= i; v -= j; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + N] * (1 - u) + H[k + N + 1] * u) * v; };
  const cellOf = (x, z) => clamp(Math.round((z + HALF) / CELL), 0, N - 1) * N + clamp(Math.round((x + HALF) / CELL), 0, N - 1), gbil = (A, x, z) => { let u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001); const i = u | 0, j = v | 0, k = j * N + i; u -= i; v -= j; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + N] * (1 - u) + A[k + N + 1] * u) * v; };
  const persisted = (x, z) => { if (!store.m.size) return 0; const i = Math.round(x * 8), j = Math.round(z * 8), c = store.get(i >> 6, j >> 6); return c ? c.dh[(j & 63) * 64 + (i & 63)] / 1000 : 0; };
  const heightAt = (x, z) => win0.inside(x, z, 0) ? win0.bil(win0.h, x, z) : field.evalAt(x, z).h + persisted(x, z);
  // water surface level here, or -1e9. Levels are stored a little past the shoreline, so compare with the ground.
  function waterLevel(x, z) { const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = u | 0, j = v | 0, k = j * N + i, fu = u - i, fv = v - j, Y = W.waterY; let s = 0, w = 0, y = Y[k], q = (1 - fu) * (1 - fv); if (y > -1e8) { s += y * q; w += q; } y = Y[k + 1]; q = fu * (1 - fv); if (y > -1e8) { s += y * q; w += q; } y = Y[k + N]; q = (1 - fu) * fv; if (y > -1e8) { s += y * q; w += q; } y = Y[k + N + 1]; q = fu * fv; if (y > -1e8) { s += y * q; w += q; } return w > .24 ? s / w : -1e9; }
  function sample(x, z, o) {
    let h, soft, ch = 0; const e = .15; let sx, sz;
    if (win0.inside(x, z)) { const b = win0, h0 = b.h; h = b.bil(h0, x, z); soft = b.bil(b.soft, x, z) + b.bil(b.dh, x, z); ch = b.churn[(Math.round(z * 8) & WM) * W0 + (Math.round(x * 8) & WM)]; sx = b.bil(h0, x + e, z) - b.bil(h0, x - e, z); sz = b.bil(h0, x, z + e) - b.bil(h0, x, z - e); }
    else { const d = persisted(x, z), q = field.evalAt(x, z); h = q.h + d; soft = q.soft + d; ch = q.churn; sx = field.evalAt(x + e, z).h - field.evalAt(x - e, z).h; sz = field.evalAt(x, z + e).h - field.evalAt(x, z - e).h; }
    if (soft < 0) soft = 0; o.h = h; o.firm = h - soft; const ny = 2 * e, l = 1 / Math.sqrt(sx * sx + ny * ny + sz * sz); o.nx = -sx * l; o.ny = ny * l; o.nz = -sz * l;
    const c = cellOf(x, z); let sf = W.surf[c], wet = Math.max(gbil(W.wet, x, z), Uc.uWet.value * .7), mu = gbil(W.mu, x, z); if (ch > .3 && sf < 3) { sf = LAYER.MUD; mu = lerp(mu, SURFACE[3].mu, sat(ch * (.4 + soft * 4)) * .7); } const wl = waterLevel(x, z); o.water = wl > h ? wl : -1e9; if (o.water > h) wet = 1;
    o.surf = sf; o.wet = wet; o.mu = mu * (1 - wet * (sf === LAYER.SNOW ? .05 : sf === LAYER.DUNE ? -.12 : sf === LAYER.MUD ? .12 : .20)); return o;
  }

  // ---- deformation. A tyre footprint presses the soft layer; what it displaces goes into berms and a small bow wave.
  const wheels = Array.from({ length: 8 }, () => ({ x: 1e9, z: 0, odo: 0, t: 0 })); let wt = 0; const bi = new Int32Array(1024), bwt = new Float32Array(1024);
  function deform(x, z, halfWidth, targetY, dirX, dirZ, strength = 1, churn = .5) {
    const b = win0; if (!b.inside(x, z, 12) || strength <= 0) return; let dl = Math.hypot(dirX, dirZ); if (dl < 1e-4) { dirX = 0; dirZ = -1; dl = 1; } dirX /= dl; dirZ /= dl; if (strength > 1) strength = 1;
    // odometer of the nearest known wheel keeps the tread print phase continuous
    let w = wheels[0], wd = 1e9; for (const q of wheels) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < wd) { wd = d; w = q; } } if (wd > .8) { for (const q of wheels) if (q.t < w.t) w = q; w.odo = 0; } else w.odo += (x - w.x) * dirX + (z - w.z) * dirZ; w.x = x; w.z = z; w.t = ++wt;
    const L = .34, side = .30, reach = Math.max(halfWidth + side, L + .2), i0 = Math.floor((x - reach) * 8), i1 = Math.ceil((x + reach) * 8), j0 = Math.floor((z - reach) * 8), j1 = Math.ceil((z + reach) * 8), ang = (Math.atan2(dirZ, dirX) / 6.28319 + 1) % 1 * 256; let vol = 0, nb = 0, sw = 0, hit = false;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = i * .125 - x, dz = j * .125 - z, al = dx * dirX + dz * dirZ, la = -dx * dirZ + dz * dirX, aa = Math.abs(la), ab = Math.abs(al), k = (j & WM) * W0 + (i & WM);
      if (aa < halfWidth + .1 && ab < L) { const s0 = b.soft[k], q = (aa > halfWidth - .05 ? 1 - (aa - halfWidth + .05) / .15 : 1) * strength, tgt = Math.max(targetY + al * al * .98, b.h0[k] - s0), cur = b.h[k]; if (q > 0) { if (tgt < cur - 5e-4) { const d = (cur - tgt) * q; b.dh[k] -= d; b.h[k] = cur - d; vol += d; hit = true; }
          const c = churn * q * Math.min(1, .25 + s0 * 5); if (c > b.churn[k]) { b.churn[k] += (c - b.churn[k]) * .5; hit = true; } if (ab < .16 && b.h[k] < targetY + .07) { const k4 = k * 4; b.trk[k4] = ang; b.trk[k4 + 1] = (((w.odo + al) / .19) % 1 + 1) % 1 * 256; b.trk[k4 + 2] = clamp(la / .2 * .5 + .5, 0, 1) * 255; b.trk[k4 + 3] = Math.max(b.trk[k4 + 3], 255 * Math.min(1, .35 + s0 * 6)); hit = true; } } }
      else if (nb < 1024) { const bw = aa >= halfWidth + .1 && ab < L + .1 ? smooth(halfWidth + side, halfWidth + .12, aa) : al > 0 && aa < halfWidth + .1 ? .5 * smooth(L + .2, L, al) : 0; if (bw > 0) { bi[nb] = k; bwt[nb++] = bw; sw += bw; } } }
    if (vol > 0 && sw > 0) { const per = vol * .62 / sw; for (let n = 0; n < nb; n++) { const k = bi[n], cap = Math.min(.17, b.soft[k] * .42 + .008), d = b.dh[k], up = Math.min(per * bwt[n], Math.max(0, cap * bwt[n] - d)); if (up > 0) { b.dh[k] = d + up; b.h[k] += up; b.churn[k] = Math.max(b.churn[k], churn * .55 * bwt[n] * Math.min(1, b.soft[k] * 5)); } } }
    if (!hit) return;
    // slumping: walls steeper than the material can hold shed into the trough, which also rounds off texel stair-steps
    const sf = W.surf[cellOf(x, z)], mx = (sf === LAYER.DUNE || sf === LAYER.ASH ? .85 : sf === LAYER.SNOW ? 1.7 : 1.35) * .125; for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const k = (j & WM) * W0 + (i & WM); for (let a = 0; a < 2; a++) { const n = a ? ((j + 1) & WM) * W0 + (i & WM) : (j & WM) * W0 + ((i + 1) & WM), d = b.h[k] - b.h[n], e = Math.abs(d) - mx; if (e > 0) { const up = d > 0 ? k : n, dn = d > 0 ? n : k, m = Math.min(e * .3, b.soft[up] + b.dh[up]); if (m > 0) { b.dh[up] -= m; b.h[up] -= m; b.dh[dn] += m * .6; b.h[dn] += m * .6; if (b.churn[up] < churn * .6) b.churn[up] = lerp(b.churn[up], churn * .6, .3); } } } }
    persist(i0, j0, i1, j1); b.mark(i0, j0, i1 - i0 + 1, j1 - j0 + 1);
  }
  function persist(i0, j0, i1, j1) { const b = win0, b1 = win1; for (let cz = j0 >> 6; cz <= j1 >> 6; cz++) for (let cx = i0 >> 6; cx <= i1 >> 6; cx++) { const c = store.get(cx, cz, true); for (let j = Math.max(j0, cz * 64); j <= Math.min(j1, cz * 64 + 63); j++)for (let i = Math.max(i0, cx * 64); i <= Math.min(i1, cx * 64 + 63); i++) { const k = (j & WM) * W0 + (i & WM), q = (j & 63) * 64 + (i & 63); c.dh[q] = Math.round(b.dh[k] * 1000); c.ch[q] = b.churn[k] * 255; const k4 = k * 4, q4 = q * 4; c.tr[q4] = b.trk[k4]; c.tr[q4 + 1] = b.trk[k4 + 1]; c.tr[q4 + 2] = b.trk[k4 + 2]; c.tr[q4 + 3] = b.trk[k4 + 3]; } }
    let any = false; for (let j = Math.ceil(j0 / 4); j <= j1 >> 2; j++)for (let i = Math.ceil(i0 / 4); i <= i1 >> 2; i++) { if (i < b1.ix || j < b1.iz || i >= b1.ix + W0 || j >= b1.iz + W0) continue; const k = (j & WM) * W0 + (i & WM), s = ((j * 4) & WM) * W0 + ((i * 4) & WM); b1.dh[k] = b.dh[s]; b1.h[k] = b1.h0[k] + b.dh[s]; b1.churn[k] = Math.max(b1.churn[k], b.churn[s]); any = true; } if (any) b1.mark(Math.ceil(i0 / 4), Math.ceil(j0 / 4), (i1 >> 2) - Math.ceil(i0 / 4) + 1, (j1 >> 2) - Math.ceil(j0 / 4) + 1); }

  // ---- queries for the other modules
  const b6 = new Float32Array(6); const biomeWeights = (x, z, o) => { W.weights(x, z, b6); o[0] = b6[0] + b6[5]; for (let i = 1; i < 5; i++) o[i] = b6[i]; return o; };
  if (new URLSearchParams(globalThis.location?.search || '').get('terrain')) setMode(new URLSearchParams(location.search).get('terrain')); else if (low || q.name === 'medium') setMode('cached'); if (sheet) await sheet;
  const terrain = { heightAt, sample, deform, update, biomeWeights, occlude: items => T.occlude(items), mesh: root, get surface() { return mode === 'full' ? mesh : cpu.group; }, setMode, get mode() { return mode; }, get cache() { return cache; }, get cpuMesh() { return cpu; },
    trailAt: (x, z) => gbil(W.tMask, x, z) / 255, waterAt: (x, z) => { const w = waterLevel(x, z); return w > heightAt(x, z) ? w : -1e9; }, slopeAt: (x, z) => { const u = gridH(x + 2, z) - gridH(x - 2, z), v = gridH(x, z + 2) - gridH(x, z - 2); return Math.atan(Math.hypot(u, v) / 4); },
    layerWeightsAt: (x, z, o) => { const k = cellOf(x, z) * 4; for (let i = 0; i < 12; i++) o[i] = W.W[i >> 2][k + (i & 3)] / 255; return o; }, minimap: size => minimap(W, size),
    // extras (not in the contract)
    sunAt: (x, z) => sun.at(x, z), iceAt: (x, z) => W.ice[cellOf(x, z)], trailPaths: W.paths, pads: W.pads, lakes: W.lakes, river: W.river, bogs: W.bogs, holes: W.holes, world: W, field, material: mat, waterGroup: water.group, clearTracks() { store.m.clear(); for (const w of [win0, win1]) { const x = (w.ix + 256) * w.c, z = (w.iz + 256) * w.c; w.ix = null; w.follow(x, z); } }, rebakeSun() { sun.start(Uc.uSunDir.value); sun.step(N); }, stats: () => ({ patches: cnt, tris: mode === 'full' ? cnt * 512 : cpu.tris, chunks: store.m.size, waterDraws: water.group.children.length, gen: W.timing }), debug: { win0, win1, U, T, sun } };
  onProgress?.(1); return terrain;
}

function loadLayers(ctx) { const S = ctx.q.texSize, id = i => String(i).padStart(2, '0'), g = k => Promise.all(Array.from({ length: 12 }, (_, i) => ctx.assets.image(`ground/${id(i)}_${k}.webp`, S)).concat(k === 'n' && ctx.q.pc > 1 ? [ctx.assets.image('ground/stones.webp', S)] : [])); return Promise.all([g('a'), g('n')]).then(([alb, nrm]) => ({ alb, nrm })); }

// Shaded-relief map, north (-Z) up.
function minimap(W, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x2 = c.getContext('2d'), im = x2.createImageData(size, size), D = im.data, C = [[74, 60, 44], [84, 92, 58], [112, 90, 66], [66, 50, 36], [122, 116, 104], [116, 113, 107], [152, 102, 76], [152, 112, 82], [196, 164, 122], [228, 232, 238], [56, 54, 54], [78, 74, 71]], { H, waterY, ice, tMask, ao } = W;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const gi = clamp(Math.round(i / size * N), 1, N - 2), gj = clamp(Math.round(j / size * N), 1, N - 2), k = gj * N + gi, sx = (H[k + 1] - H[k - 1]) * .25, sz = (H[k + N] - H[k - N]) * .25, l = 1 / Math.hypot(sx, 1, sz), sh = clamp((sx * .55 + .62 + sz * .55) * l, .12, 1.25) * 1.25 * (.45 + .55 * ao[k]); let r = 0, g = 0, b = 0; for (let q = 0; q < 12; q++) { const w = W.W[q >> 2][k * 4 + (q & 3)] / 255; if (w) { r += w * C[q][0]; g += w * C[q][1]; b += w * C[q][2]; } } r *= sh; g *= sh; b *= sh;
    if (ice[k] > .5) { r = 150; g = 176; b = 190; } else if (waterY[k] > H[k]) { const d = sat((waterY[k] - H[k]) * .6); r = lerp(r, 34, .55 + .4 * d); g = lerp(g, 56, .55 + .4 * d); b = lerp(b, 66, .55 + .4 * d); } const t = tMask[k] / 255 * .55; r = lerp(r, 214, t); g = lerp(g, 196, t); b = lerp(b, 160, t); const o = (j * size + i) * 4; D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255; }
  x2.putImageData(im, 0, 0); return c;
}
