// Rock crawling courses, sculpted: fractured bedrock, pour-over ledges, wedges, leaning slabs, monoliths and boulder chokes in a natural gully.
// The rock is one fine height grid per course (0.3 m), so what you see is what the tyres climb. Sand, snow or gravel (the ordinary terrain) lies between.
// s = metres along the course, v = metres to the right of its centre line. No rendering here.
import { Simplex, mulberry, clamp, lerp, sat, smooth, hash2 } from './noise.js';
export const CELLB = .30;                                                     // bedrock grid
// feat  L ledge {h, skew, ease side}   W wedge {len, h, c, gap}   S leaning slab {len, tilt}   G broken ground {len, a}   C choke of giants {v, r, gap}   M monolith {v, r, h}
// style 0 granite (rounded, blocky)  1 layered sandstone  2 split alpine rock  3 lava blocks
const def = [
  { id:'rookie', name:'Rookie Rocks', biome:0, style:0, diff:1, x:-80, z:160, a:1, len:78, w:4.6, wall:2.2, deep:.8, mins:6, bend:[4,60], seed:11, text:'A dry creek bed of cracked granite. Learn to place each wheel.',
    feat:[['G',8,{len:62,a:.10}],['L',24,{h:.30,skew:.3,ease:1}],['M',38,{v:2.6,r:1.5,h:1.5}],['L',54,{h:.36,skew:-.35,ease:-1}]] },
  { id:'roots', name:'Whaleback Gulch', biome:0, style:0, diff:2, x:-400, z:280, a:9, len:98, w:4.6, wall:3.2, deep:1.4, mins:7, bend:[5,70], seed:23, text:'Humps of old granite and a pair of steps where the creek pours over.',
    feat:[['G',6,{len:86,a:.15}],['L',19,{h:.46,skew:.4,ease:-1}],['C',34,{v:.4,r:2.1,gap:2.7}],['S',46,{len:11,tilt:.30}],['L',65,{h:.55,skew:-.3,ease:1}],['M',78,{v:-1.2,r:1.7,h:1.8}],['L',88,{h:.42,skew:.2,ease:-1}]] },
  { id:'fins', name:'Slickrock Fins', biome:1, style:1, diff:3, x:640, z:-120, a:3, len:106, w:4.8, wall:5, deep:1.6, mins:8, bend:[6,74], seed:37, text:'Layered sandstone: pour-overs, a tight slot and a slab that leans you toward the drop.',
    feat:[['G',6,{len:94,a:.17}],['L',18,{h:.55,skew:.5,ease:1}],['S',27,{len:13,tilt:-.40}],['W',45,{len:9,h:2.6,c:.3,gap:.75}],['L',60,{h:.62,skew:-.5,ease:-1}],['C',73,{v:-.3,r:2.5,gap:2.6}],['L',86,{h:.50,skew:.2,ease:1}],['L',92,{h:.45,skew:.5,ease:-1}]] },
  { id:'reef', name:'Sunken Reef', biome:4, style:1, diff:3, x:500, z:460, a:2, len:106, w:4.8, wall:4, deep:.6, mins:8, bend:[-6,80], seed:41, text:'A sandstone reef breaking out of the dunes. Deep sand pools between the steps.',
    feat:[['G',6,{len:94,a:.19}],['L',17,{h:.55,skew:-.4,ease:-1}],['M',29,{v:.6,r:2.1,h:2.3}],['L',41,{h:.60,skew:.5,ease:1}],['W',51,{len:8,h:2.3,c:-.4,gap:.8}],['S',66,{len:13,tilt:.38}],['L',86,{h:.66,skew:-.2,ease:-1}]] },
  { id:'frost', name:'Frost Couloir', biome:2, style:2, diff:4, x:100, z:-320, a:12, len:110, w:4.6, wall:5.5, deep:2.4, mins:9, bend:[6,82], seed:59, text:'A steep gully choked with split rock and old snow. Lockers in before the first step.',
    feat:[['G',6,{len:98,a:.24}],['L',16,{h:.66,skew:.4,ease:1}],['C',28,{v:.5,r:2.4,gap:2.5}],['L',39,{h:.70,skew:-.6,ease:-1}],['W',50,{len:9,h:2.6,c:0,gap:.65}],['S',65,{len:11,tilt:-.42}],['L',81,{h:.72,skew:.3,ease:1}],['M',91,{v:-.8,r:1.9,h:2.2}],['L',100,{h:.62,skew:-.4,ease:-1}]] },
  { id:'anvil', name:'The Anvil', biome:3, style:3, diff:5, x:-320, z:-380, a:13, len:114, w:4.6, wall:6, deep:2.6, mins:12, bend:[-7,84], seed:71, text:'A collapsed lava tube. Sharp blocks that cut tyres and snap axles. The hardest line on the map.',
    feat:[['G',6,{len:102,a:.29}],['L',15,{h:.76,skew:-.5,ease:-1}],['W',26,{len:10,h:3,c:.3,gap:.6}],['L',42,{h:.82,skew:.5,ease:1}],['C',54,{v:-.4,r:2.7,gap:2.45}],['S',65,{len:12,tilt:.44}],['L',82,{h:.85,skew:-.3,ease:-1}],['M',93,{v:.9,r:2.2,h:2.6}],['L',104,{h:.78,skew:.5,ease:1}]] },
];
// gates [s, v, width, bonus]: on the line found by tools/course_line.mjs
import { GATES } from './course-gates.js';

const H4 = [0, 0, 0, 0], SURFS = [5, 6, 5, 10], LOOK = [[.92, .90, .86, 0], [.72, .82, .88, 1], [.80, .83, .87, 0], [1.05, 1.0, .97, 2]];
class Course {
  constructor(d) { Object.assign(this, d); const a = d.a * Math.PI / 8; this.dx = Math.cos(a); this.dz = Math.sin(a); this.gates = GATES[d.id] || [[8, 0, 4], [d.len - 4, 0, 4]]; const m = this.at(d.len / 2, 0); this.cx = m.x; this.cz = m.z; this.r = d.len / 2 + 22; this.N = new Simplex(d.seed); this.surf = SURFS[d.style]; this.look = LOOK[d.style]; this.steps = d.feat.filter(f => f[0] === 'L').map(f => [f[1], f[2].h]); this.y0 = 0; this.grade = 0; this.blocks = null; }
  bow(s) { return this.bend[0] * Math.sin(s / this.bend[1] * 6.283); }
  at(s, v = 0) { const o = this.bow(s) + v, d = this.bend[0] / this.bend[1] * 6.283 * Math.cos(s / this.bend[1] * 6.283), n = 1 / Math.hypot(1, d); return { x: this.x + this.dx * s - this.dz * o, z: this.z + this.dz * s + this.dx * o, tx: (this.dx - this.dz * d) * n, tz: (this.dz + this.dx * d) * n }; }
  sv(x, z, o = {}) { const ex = x - this.x, ez = z - this.z; o.s = ex * this.dx + ez * this.dz; o.v = -ex * this.dz + ez * this.dx - this.bow(clamp(o.s, -8, this.len + 8)); return o; }
  line(s) { const G = this.G ??= this.gates.filter(g => !g[3]); if (s <= G[0][0]) return G[0][1]; for (let i = 1; i < G.length; i++) if (s <= G[i][0]) return lerp(G[i - 1][1], G[i][1], smooth(G[i - 1][0], G[i][0], s)); return G.at(-1)[1]; }
  ends(s) { return smooth(-3, 6, s) * smooth(this.len + 3, this.len - 5, s); }
  // half width of the gully floor on each side
  half(s, side) { return this.w * (.86 + .30 * this.N.n(s / 15, side * 7) + .16 * this.N.n(s / 5.5, side * 11 + 3)); }
  floor(s) { let h = this.y0 + this.grade * s; for (const f of this.steps) h += f[1] * .92 * smooth(f[0] - 1.4, f[0] + 1.4, s); return h; }

  // ---- big angular blocks: a tilted top cut by five or six steep sides. Made once, from the seed
  makeBlocks() { if (this.blocks) return this.blocks; const R = mulberry(this.seed * 977), B = [], c = this; const add = (s, v, r, h, o = {}) => { const n = 5 + (R() * 2 | 0), a0 = R() * 6.283, P = []; for (let i = 0; i < n; i++) { const a = a0 + (i + (R() - .5) * .55) / n * 6.283; P.push(Math.cos(a), Math.sin(a), r * (.78 + .34 * R()) * (o.sq && Math.abs(Math.sin(a)) > .7 ? o.sq : 1), 1.7 + 1.9 * R()); } const t = R() * 6.283, k = (o.tilt ?? .12 + .30 * R()); B.push({ s, v, r: r * 1.25, h, P, tx: Math.cos(t) * k, tv: Math.sin(t) * k, sink: o.sink ?? .15 }); };
    for (const [t, s, f] of this.feat) { if (t === 'M') { add(s, f.v, f.r, f.h, { tilt: .22 }); add(s + f.r * 1.2, f.v + (R() < .5 ? -1 : 1) * f.r * .8, f.r * .5, f.h * .42); add(s - f.r * 1.3, f.v + (R() - .5) * f.r, f.r * .42, f.h * .30); }
      else if (t === 'C') { for (const e of [-1, 1]) { const v = f.v + e * (f.gap / 2 + f.r * .92); add(s + e * 1.1, v, f.r, f.r * (.95 + .3 * R()), { tilt: .28 }); add(s + e * 1.1 + 2.6 * (R() < .5 ? -1 : 1), v + e * .6, f.r * .72, f.r * .7); add(s - e * 1.6, f.v + e * (f.gap / 2 + .75), .8, .55 + .25 * R()); } add(s + .4, f.v + (R() - .5) * .8, .75, .20 + .07 * c.diff, { tilt: .2 }); }
      else if (t === 'W') { for (let i = 0; i < 3; i++) add(s + 1 + i * f.len / 3.2, f.c + (R() - .5) * .7, .55 + .2 * R(), .16 + .05 * c.diff); } }
    // fallen blocks at the foot of the walls, a few of them out in the way
    for (let s = 2; s < this.len + 2; s += 2.6 + 3.4 * R()) { const e = R() < .5 ? -1 : 1, big = R(), r = .7 + 1.7 * big * big + .1 * c.diff; add(s, e * (c.half(s, e) + r * (.15 + .5 * R())), r, r * (.6 + .5 * R())); if (R() < .30 + .06 * c.diff) add(s + 1.5 * R(), (R() * 2 - 1) * c.w * .7, .55 + .5 * R(), .14 + .055 * c.diff + .13 * R()); }
    return this.blocks = B; }

  // height of solid rock at (s, v)
  rock(s, v) { const c = this, N = c.N, st = c.style, dif = c.diff, side = v < 0 ? -1 : 1; let ws = s + 1.2 * N.n(s / 7, v / 6) + .35 * N.n(s / 2.3 + 9, v / 2.3), wv = v + 1.1 * N.n(s / 8 + 30, v / 7) + .3 * N.n(s / 2.1, v / 2.1 + 17);
    let y = c.y0 + c.grade * s, amp = .06, tilt = 0, calm = 1;
    for (const [t, s0, f] of c.feat) {
      if (t === 'L') { const u = ws - s0 - f.skew * v - .55 * N.n(v / 2.6, s0), hh = f.h * (1 + .28 * N.n(v / 4.5 + 8, s0)), easy = smooth(-.6, 1.5, v * f.ease + .7 * N.n(s / 3, s0)), wd = .10 + hh * .26, a = clamp(u / wd, 0, 1), b = clamp((u + 1.9 + .5 * N.n(v / 1.7, s0 + 5)) / (wd * .8), 0, 1); y += lerp(hh * a, hh * (.52 * b + .48 * a), easy); }                                  // pour-over: one tall face, or two half steps on the easier side
      else if (t === 'G') amp = Math.max(amp, f.a * smooth(s0 - 2, s0 + 3, s) * smooth(s0 + f.len + 2, s0 + f.len - 3, s));
      else if (t === 'S') { const k = smooth(s0 - 2, s0 + 1.6, ws) * smooth(s0 + f.len + 2, s0 + f.len - 1.6, ws); tilt += f.tilt * k; calm *= 1 - .72 * k; }
      else if (t === 'W') { const k = smooth(s0 - .6, s0 + 1.1, ws) * smooth(s0 + f.len + .6, s0 + f.len - 1.1, ws); if (k > 0) { const off = f.c + .35 * N.n(s / 3.1, s0), q = Math.abs(v - off) - f.gap / 2, top = f.h * (.72 + .45 * N.n(s / 3.4 + (v > off ? 20 : 50), s0)); y += k * clamp(q * (1.05 + .25 * N.n(s / 1.9, v > off ? 3 : 60)), 0, Math.max(.7, top)); calm *= 1 - .4 * k; } } }
    y += tilt * clamp(v, -5, 5);
    // joints: the bed is split into blocks that have shifted and tipped, with cracks between them
    const size = st === 1 ? 2.7 : st === 3 ? 1.9 : 2.3, gx = ws / size, gz = wv / (size * (st === 1 ? 1.35 : 1)), ix = Math.floor(gx), iz = Math.floor(gz); let d1 = 9, d2 = 9, p1 = 0, p2 = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const i = ix + a, j = iz + b, h1 = hash2(i, j, c.seed), h2 = hash2(i, j, c.seed + 1), ex = gx - i - .14 - .72 * h1, ez = gz - j - .14 - .72 * h2, d = Math.max(Math.abs(ex * .92 + ez * .39), Math.abs(ez * .92 - ex * .39)) * .7 + Math.hypot(ex, ez) * .3; if (d < d2) { const h3 = hash2(i, j, c.seed + 2), h4 = hash2(i, j, c.seed + 3), h5 = hash2(i, j, c.seed + 4), k = amp * calm, pl = (h3 * h3 * 1.9 - .62) * 2 * k + (ex * (h4 - .5) + ez * (h5 - .5)) * size * (.10 + 1.3 * k); if (d < d1) { d2 = d1; p2 = p1; d1 = d; p1 = pl; } else { d2 = d; p2 = pl; } } }
    const e = (d2 - d1) * size, m = sat(e / .34); y += lerp((p1 + p2) / 2, p1, m) - (.05 + .30 * amp) * (1 - sat(e / .26)) * (.4 + .6 * calm);
    y += (st === 3 ? .10 : .045) * N.n(s / .95, v / .95) * (1 + 2 * amp) + .10 * N.n(s / 3.3 + 70, v / 3.3);
    // walls: benches of rock on both sides, broken by gaps
    const t = Math.abs(v) - c.half(s, side) + .5 * N.n(s / 1.8 + side * 13, v / 1.8); if (t > 0) { const cap = c.wall * sat(.30 + .62 * N.n(s / 12 + side * 31, side * 5) + .30 * N.n(s / 4.2, side * 9)) * smooth(-4, 6, s) * smooth(c.len + 4, c.len - 6, s); let w = t * (st === 0 ? 1.0 : 1.5); if (st === 0) w = cap * (1 - Math.exp(-w * 1.25 / Math.max(.4, cap))); else { const b = (st === 1 ? .95 : 1.25) * (1 + .25 * N.n(s / 9, side * 3)), q = w / b + .35 * N.n(s / 5, v / 5), i = Math.floor(q), f = q - i; w = Math.min(cap, (i + smooth(0, st === 1 ? .30 : .42, f)) * b - .12); } y += Math.max(0, w) - Math.max(0, t - 3.4) * (.55 + .25 * N.n(s / 6, side)); }
    // how far the rock stands out of the sediment
    y += -.16 + .26 * N.n(s / 6.5 + 200, v / 5) * (1 - .5 * sat(dif / 6)) + .05 * dif - (1 - c.ends(s)) * 1.6;
    for (const b of c.makeBlocks()) { const ds = s - b.s, dv = v - b.v; if (ds * ds + dv * dv > b.r * b.r * 1.7) continue; let h = b.h + b.tx * ds + b.tv * dv + .05 * N.n(s / .8, v / .8); for (let i = 0; i < b.P.length; i += 4) { const q = (b.P[i + 2] - ds * b.P[i] - dv * b.P[i + 1]) * b.P[i + 3]; if (q < h) h = q; } if (h > 0) { h += c.floor(b.s) + c.grade * ds * .5 - b.sink; if (h > y) y = h; } }
    return y; }
}
export const COURSES = def.map(d => new Course(d));
export const course = id => COURSES.find(c => c.id === id);
// metres to the edge of the nearest course, negative inside. m = only of interest below this
const _p = {}; export function courseDist(x, z, m = 1e9) { for (const c of COURSES) { if (Math.hypot(x - c.cx, z - c.cz) - c.r >= m) continue; const p = c.sv(x, z, _p), d = Math.max(Math.abs(p.v) - c.w - 3.2 - 1.5 * c.N.n(p.s / 11, p.v < 0 ? 4 : 9), -p.s - 8, p.s - c.len - 7); if (d < m) m = d; } return m; }

// lower the ordinary ground into a gully that follows the ledges. Returns the share of each cell that is course bed
export function carveCourses(H, hAt, N, CELL, HALF, noise) { const bed = new Float32Array(H.length), id = new Uint8Array(H.length); let q = 0;
  for (const c of COURSES) { q++; const mean = s => { let m = 0; for (const v of [-4, 0, 4]) { const p = c.at(s, v); m += hAt(p.x, p.z) / 3; } return m; }, y0 = mean(-4), y1 = mean(c.len + 4), st = c.steps.reduce((a, b) => a + b[1] * .92, 0), g = clamp((y1 - y0 - st) / c.len, -.02, .16); c.y0 = y0 - c.deep * .5; c.grade = g; const todo = [], o = {};
    const i0 = Math.floor((c.cx - c.r - 12 + HALF) / CELL), i1 = Math.ceil((c.cx + c.r + 12 + HALF) / CELL), j0 = Math.floor((c.cz - c.r - 12 + HALF) / CELL), j1 = Math.ceil((c.cz + c.r + 12 + HALF) / CELL); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, k = j * N + i; c.sv(x, z, o); const s = o.s, v = o.v, W = c.half(s, v < 0 ? -1 : 1), out = Math.max(Math.abs(v) - W - .4, -s - 6, s - c.len - 5), reach = 9 + 3 * noise(x / 17, z / 17); if (out > reach) continue;
      const e = clamp(s, -6, c.len + 5), t = c.floor(e) - c.deep * .5 * c.ends(s) + .14 * noise(x / 4, z / 4) + .22 * noise(x / 11, z / 11) + .06 * v * noise(s / 13, 5); todo.push(k, lerp(H[k], t, smooth(reach, 0, out))); const b = smooth(3.4, -.6, out + noise(x / 6, z / 6)); if (b > bed[k]) { bed[k] = b; id[k] = q; } }
    for (let a = 0; a < todo.length; a += 2) H[todo[a]] = todo[a + 1]; }
  return { bed, id }; }

// ---- the rock grid: bed.h[j*nx+i] over a rectangle aligned with the course. build() is a generator so that it can be spread over frames
export class Bed { constructor(c) { this.c = c; this.s0 = -9; this.v0 = -19; this.nx = Math.ceil((c.len + 18) / CELLB) + 1; this.nz = Math.ceil(38 / CELLB) + 1; this.h = new Float32Array(this.nx * this.nz).fill(-1e3); this.ready = false; }
  *build(ground) { const c = this.c, { nx, nz, h } = this; for (let i = 0; i < nx; i++) { const s = this.s0 + i * CELLB; for (let j = 0; j < nz; j++) { const lv = this.v0 + j * CELLB, v = lv - c.bow(clamp(s, -8, c.len + 8)), a = Math.abs(v); if (a > c.w + 9.5) continue; h[j * nx + i] = c.rock(s, v); } if (!(i & 3)) yield i / nx; } this.ready = true; }
  world(i, j) { const s = this.s0 + i * CELLB, v = this.v0 + j * CELLB, c = this.c; return [c.x + c.dx * s - c.dz * v, c.z + c.dz * s + c.dx * v]; }
  at(x, z) { const c = this.c, ex = x - c.x, ez = z - c.z, u = (ex * c.dx + ez * c.dz - this.s0) / CELLB, w = (-ex * c.dz + ez * c.dx - this.v0) / CELLB; if (u < 0 || w < 0 || u >= this.nx - 1 || w >= this.nz - 1) return -1e3; const i = u | 0, j = w | 0, a = u - i, b = w - j, k = j * this.nx + i, h = this.h; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + this.nx] * (1 - a) + h[k + this.nx + 1] * a) * b; } }
// Put the beds into the terrain: everything that asks for the ground gets the rock where it stands higher
export function installBeds(terrain, SURFACE) { const beds = COURSES.map(c => new Bed(c)), hA = terrain.heightAt, sm = terrain.sample; const top = (x, z) => { let m = -1e3; for (const b of beds) { const c = b.c; if (!b.ready || (x - c.cx) ** 2 + (z - c.cz) ** 2 > c.r * c.r) continue; const h = b.at(x, z); if (h > m) { m = h; top.c = c; } } return m; };
  terrain.soilAt = hA; terrain.heightAt = (x, z) => { const a = hA(x, z), b = top(x, z); return b > a ? b : a; };
  terrain.sample = (x, z, o) => { sm(x, z, o); const h = top(x, z); if (h > o.h) { const e = .12, r = (X, Z, d) => { const q = top(X, Z); return q > d ? q : d; }, c = top.c, d = o.h, gx = r(x - e, z, d) - r(x + e, z, d), gz = r(x, z - e, d) - r(x, z + e, d), l = 1 / Math.hypot(gx, 2 * e, gz); o.h = o.firm = h; o.nx = gx * l; o.ny = 2 * e * l; o.nz = gz * l; o.surf = c.surf; o.mu = SURFACE[c.surf].mu * (1 - .25 * o.wet); } return o; };
  const run = b => { const g = b.build(hA); while (!g.next().done); }; let gen = null, cur = null;
  return { beds, get: id => beds.find(b => b.c.id === id), finish(b) { if (!b.ready) { if (cur === b) { gen = null; cur = null; } run(b); } }, // now, all at once
    // a little each frame while the truck is still far off
    step(x, z, ms = 3) { if (!gen) { for (const b of beds) if (!b.ready && Math.hypot(b.c.cx - x, b.c.cz - z) < 420) { cur = b; gen = b.build(hA); break; } if (!gen) return null; } const t = performance.now(); while (performance.now() - t < ms) if (gen.next().done) { const b = cur; gen = cur = null; return b; } return null; } }; }

const KINDS = [[0, 1], [2, 4, 3], [5, 6], [7, 8], [9, 2]];
// loose boulders on top of the bedrock: a few giants, many small ones, gathered below ledges and walls
export function looseRocks(c, thin = 1) { const R = mulberry(c.seed * 31 + 7), out = [], ks = KINDS[c.biome]; const put = (s, v, r) => out.push({ s, v, r, k: ks[R() * ks.length | 0], flat: .62 + .28 * R(), asp: .7 + .5 * R(), yaw: R() * 6.283, sit: .30 + .22 * R(), t1: (R() - .5) * .5, t2: (R() - .5) * .5, q: R() });
  for (let s = 0; s < c.len + 2; s += 3.4) { const e = R() < .5 ? -1 : 1, W = c.half(s, e), d = c.N.n(s / 9 + 400, 3); if (R() < .42 + .3 * d) put(s + 2 * R(), e * (W + .4 + 1.6 * R()), .9 + 1.25 * R() * R() + .1 * c.diff); const n = Math.round((2 + 3 * (d + .6)) * thin); for (let i = 0; i < n; i++) { const m = R(); put(s + 3.4 * R(), (R() < .7 ? e : -e) * (W * (.55 + .6 * R())), .22 + .42 * m * m + .03 * c.diff); } }
  for (const [s, h] of c.steps) for (let i = 0; i < 3 + c.diff * .5; i++) put(s - .9 - 1.6 * R(), (R() * 2 - 1) * c.w * .8, .20 + .22 * R() + h * .15);
  return out; }
// where a loose boulder comes to rest: low enough that its foot touches rock all round. null = it would roll away
export function seatRock(r, top) { const e = Math.max(.3, r.r * .62), a = top(r.s + e, r.v), b = top(r.s - e, r.v), c = top(r.s, r.v + e), d = top(r.s, r.v - e), g = Math.hypot((a - b) / (2 * e), (c - d) / (2 * e)), h0 = top(r.s, r.v), lo = Math.min(a, b, c, d, h0); if (g > .85 || h0 - lo > r.r * .95) return null; const h = lerp(h0, lo, .62), ry = r.r * r.flat; return { y: h + ry * (1 - 2 * r.sit) * .9 - .02, h, ry }; }
export const gateAt = (c, g) => { const l = c.at(g[0], g[1] - g[2] / 2), r = c.at(g[0], g[1] + g[2] / 2), m = c.at(g[0], g[1]); return { l, r, m, tx: m.tx, tz: m.tz, half: g[2] / 2, bonus: !!g[3] }; };
