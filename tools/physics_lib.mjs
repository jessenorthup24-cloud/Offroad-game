// Synthetic terrains for the physics tests. World heights are functions; soft layers may be deformed on a 0.125 m grid.
import { SURFACE, LAYER, TRUCK } from '../js/config.js';
import { Colliders, Ground } from '../js/colliders.js';
import { createVehicle } from '../js/vehicle-physics.js';
import * as THREE from 'three';
const VID = process.env.VEHICLE, SPEC0 = VID ? (await import(`../js/vehicles/${VID}.js`)).SPEC : TRUCK; // VEHICLE=kestrel node tools/physics_test.mjs
export { SPEC0, SURFACE, LAYER, TRUCK, THREE };
const N = 1200, CE = .125;
export function makeTerrain({ f = () => 0, soft = 0, layer = LAYER.DIRT, water = -1e9, wet = 0, deform = true } = {}) {
  const sf = typeof soft === 'function' ? soft : () => soft, lf = typeof layer === 'function' ? layer : () => layer, wf = typeof water === 'function' ? water : () => water;
  const D = new Float32Array(N * N); // displacement of the visible surface
  const disp = (x, z) => { const u = x / CE + N / 2, w = z / CE + N / 2, i = Math.floor(u), j = Math.floor(w); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0; const a = u - i, b = w - j, k = j * N + i; return (D[k] * (1 - a) + D[k + 1] * a) * (1 - b) + (D[k + N] * (1 - a) + D[k + N + 1] * a) * b; };
  const t = { samples: 0, D, heightAt: (x, z) => f(x, z) + disp(x, z),
    sample(x, z, o) { t.samples++; const h0 = f(x, z), s = sf(x, z), e = .15; o.firm = h0 - s; o.h = Math.max(o.firm, h0 + (s ? disp(x, z) : 0)); const gx = t.heightAt(x - e, z) - t.heightAt(x + e, z), gz = t.heightAt(x, z - e) - t.heightAt(x, z + e), l = 1 / Math.hypot(gx, 2 * e, gz); o.nx = gx * l; o.ny = 2 * e * l; o.nz = gz * l; o.surf = lf(x, z); o.mu = SURFACE[o.surf].mu * (1 - .25 * wet); o.wet = wet; o.water = wf(x, z); return o; },
    deform(x, z, hw, target, dx, dz, str, churn) { if (!deform) return; const r = hw + .15, i0 = Math.floor((x - r) / CE + N / 2), i1 = Math.ceil((x + r) / CE + N / 2), j0 = Math.floor((z - r) / CE + N / 2), j1 = Math.ceil((z + r) / CE + N / 2); let vol = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const X = (i - N / 2) * CE, Z = (j - N / 2) * CE, a = X - x, b = Z - z, u = Math.abs(a * -dz + b * dx), w = Math.abs(a * dx + b * dz), k = Math.max(0, 1 - Math.max(0, u - hw * .8) / .1) * Math.max(0, 1 - Math.max(0, w - .14) / .12); if (k <= 0) continue; const h = f(X, Z), s = sf(X, Z), g = Math.max(h - s, target) - h, q = j * N + i; if (D[q] > g) { const d = (D[q] - g) * k * str; D[q] -= d; vol += d; } }
      if (vol > 0) for (const sgn of [-1, 1]) for (let m = -2; m <= 2; m++) { const X = x - dz * sgn * (hw + .16) + dx * m * CE, Z = z + dx * sgn * (hw + .16) + dz * m * CE, i = Math.round(X / CE + N / 2), j = Math.round(Z / CE + N / 2); if (i > 0 && j > 0 && i < N && j < N) D[j * N + i] = Math.min(.18, D[j * N + i] + vol * .06); } },
    biomeWeights(x, z, o) { o.fill(0); o[0] = 1; return o; }, trailAt: () => 0, waterAt: wf, update() {} };
  return t;
}
export function world(opt = {}, build) { const col = new Colliders(); if (build) build(col); const terrain = makeTerrain(opt), ground = new Ground(terrain, col), v = createVehicle(ground, opt.spec || SPEC0); v.terrain = terrain; v.col = col; v.ground = ground; return v; }
export const tilt = v => ({ pitch: Math.asin(-(2 * (v.state.quat.y * v.state.quat.z - v.state.quat.w * v.state.quat.x))) * 57.3, roll: Math.atan2(2 * (v.state.quat.x * v.state.quat.y + v.state.quat.w * v.state.quat.z), 1 - 2 * (v.state.quat.x ** 2 + v.state.quat.z ** 2)) * 57.3 });
// run: seconds, control callback(t, input, v), trace every `every` seconds
export function run(v, T, ctl = {}, { dt = 1 / 60, every = 0, onStep, label = '' } = {}) {
  let next = 0; for (let t = 0; t < T; t += dt) { if (typeof ctl === 'function') ctl(t, v.input, v); else Object.assign(v.input, ctl); v.step(dt); if (onStep) onStep(t, v); if (every && t >= next) { next += every; console.log(label + line(t, v)); } } return v;
}
export function line(t, v) { const s = v.state, a = tilt(v), f = (x, n = 2) => (x < 0 ? '' : ' ') + x.toFixed(n); return `t${f(t, 2)} x${f(s.pos.x)} y${f(s.pos.y)} z${f(s.pos.z)} v${f(s.speedLong)} p${f(a.pitch, 1)} r${f(a.roll, 1)} rpm ${s.rpm | 0} g${s.gear}${s.range[0]} thr${f(s.throttle, 1)} bst${f(s.boost, 1)} N[${s.wheels.map(w => (w.load / 1000).toFixed(1))}] slip[${s.wheels.map(w => w.slip.toFixed(1))}] sink[${s.wheels.map(w => w.sink.toFixed(2))}] susp[${s.wheels.map(w => w.susp.toFixed(2))}] bel ${(s.belly / 1000).toFixed(1)}`; }
