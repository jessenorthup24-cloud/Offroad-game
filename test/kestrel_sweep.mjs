// Handling-balance sweep on the Kestrel (dev tool). VEHICLE=kestrel node test/kestrel_sweep.mjs
import { world, run, LAYER, SPEC0 } from '../tools/physics_lib.mjs';
const D = Math.PI / 180, thr = (w, v) => Math.max(0, Math.min(1, (w - v) * .6 + .15));
const beta = s => { const q = s.quat, fx = -2 * (q.x * q.z + q.w * q.y), fz = -(1 - 2 * (q.x ** 2 + q.y ** 2)); return s.speed > 4 ? Math.atan2(fx * s.vel.z - fz * s.vel.x, fx * s.vel.x + fz * s.vel.z) / D : 0; };
const mk = (o, w = {}) => world({ ...w, spec: { ...SPEC0, ...(o.spec || {}), tune: { ...(SPEC0.tune || {}), ...(o.tune || {}) } } });
export function measure(o) {
  const r = {}; for (const s of [60, 90]) { const v = mk(o); v.debug.setVel(0, 0, -s / 3.6); let b = 0; run(v, 9, (t, i) => { i.steer = Math.sin(t * 2.6) > 0 ? 1 : -1; i.throttle = thr(s / 3.6, v.state.speed); }, { onStep: () => b = Math.max(b, Math.abs(beta(v.state))) }); r['slal' + s] = b; }
  { const v = mk(o); v.debug.setVel(0, 0, -85 / 3.6); let b = 0; run(v, 5, (t, i) => { i.steer = t > .5 && t < 2 ? 1 : 0; i.throttle = t < 1 ? .6 : 0; i.brake = t > 1.2 && t < 2 ? .5 : 0; }, { onStep: () => b = Math.max(b, Math.abs(beta(v.state))) }); r.liftoff = b; }
  { const v = mk(o, { layer: LAYER.SANDSTONE }); v.debug.setVel(0, 0, -14); let u = 1; run(v, 6, (t, i) => { i.steer = Math.sin(t * 2.6) > 0 ? 1 : -1; i.throttle = thr(14, v.state.speed); }, { onStep: () => u = Math.min(u, v.state.upright) }); r.rockTilt = Math.acos(u) / D; }
  { const v = mk(o, { layer: LAYER.SANDSTONE }); let lift = 0; run(v, 8, (t, i) => { i.steer = t > 1.5 ? 1 : 0; i.throttle = thr(9, v.state.speed); }, { onStep: t => { if (t > 2 && (v.state.wheels[0].load < 60 || v.state.wheels[2].load < 60)) lift += 1 / 60; } }); r.wheelLift = lift; }
  { let a = 24; for (; a < 50; a++) { const v = mk(o, { f: (x, z) => x * Math.tan(a * D), layer: LAYER.SANDSTONE }); v.reset(0, 0, 0); let u = 1; run(v, 3, {}, { onStep: () => u = Math.min(u, v.state.upright) }); if (u < .4) break; } r.sideMax = a - 1; }
  { const hill = a => { const t = Math.tan(a * D); return (x, z) => { const d = -6 - z, q = 2; return d <= 0 ? 0 : d < q ? t * d * d / (2 * q) : t * (Math.min(d, 60) - q / 2); }; }; let a = 36; for (; a < 54; a++) { const v = mk(o, { f: hill(a), layer: LAYER.SANDSTONE }); v.setRange('low'); v.setLocks(1, 1); v.setTyrePressure(.15); run(v, 30, { throttle: .6 }); if (v.state.pos.z > -40) break; } r.climb = a - 1; }
  { const v = mk(o, { f: (x, z) => z * Math.tan(20 * D), layer: LAYER.GRAVEL }); v.reset(0, -30, 0); v.debug.setVel(0, 11 * Math.sin(-20 * D), -11 * Math.cos(20 * D)); let y = 0; run(v, 4, (t, i) => { i.brake = t > .4 ? .7 : 0; i.steer = t > .4 && t < 1.4 ? .5 : 0; }, { onStep: () => y = Math.max(y, Math.abs(beta(v.state))) }); r.downhill = y; }
  return Object.entries(r).map(([k, x]) => k + ' ' + x.toFixed(1)).join('  ');
}
const V = { base: {}, a: { tune: { latLimit: 10.4 } }, b: { spec: { com: [0, .275, 0] }, tune: { latLimit: 10 } }, c: { spec: { com: [0, .275, 0] }, tune: { latLimit: 10, arbF: 3200, arbR: 9800 } }, d: { spec: { com: [0, .285, -.01] }, tune: { latLimit: 10.4, springBase: .42 } } };
for (const k in V) if (!process.argv[2] || process.argv[2].split(',').includes(k)) console.log(k.padEnd(7), measure(V[k]));
