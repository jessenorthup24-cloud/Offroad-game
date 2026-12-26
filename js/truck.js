// "Bulldog" expedition 4x4: assembly, posing from physics state, weathering, lights, upgrades, cargo. Contract: DESIGN.md / truck.js.
// The whole opaque truck is one mesh with rigid bones, plus clearcoat panels, glass, lamps, printed dials, instanced tyres and wheels.
import * as THREE from 'three';
import { TRUCK, SURFACE } from './config.js';
import { createDriver } from './driver.js'; import { createHula, SPOT } from './hula.js'; import { clamp, smooth } from './noise.js';
import { BONE as B, M } from './truck-parts.js';
import { buildAll, buildShadow, exposureFor, wheelExposure, BULLDOG } from './truck-build.js';
import { createTruckMaterials, dashAtlas, beamCookie } from './truck-mat.js';
import { buildCargo } from './truck-cargo.js';
import { AO } from './truck-ao.js';
import { SURF_TINT } from './truck-tint.js';
export { SURF_TINT };

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;

export const b64 = s => { if (!s) return null; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

// The sidecar is in build order. Adaptive panels can differ by a vertex or two between JS engines (last-digit maths), so realign panel by
// panel: identical runs are copied, a differing panel keeps its outline values and gets the panel mean inside.
export function alignAO(a, m0, m1, k) {
  const out = new Uint8Array(m1[m1.length - 1]).fill(200); if (!m0 || m0.length !== m1.length) { console.warn('truck: AO sidecar is stale for', k, '- run tools/truck_bake_ao.mjs'); return out; }
  let p0 = 0, p1 = 0; for (let i = 0; i < m1.length; i++) { const n0 = m0[i] - p0, n1 = m1[i] - p1; if (n0 === n1) out.set(a.subarray(p0, m0[i]), p1); else { let sum = 0; for (let j = p0; j < m0[i]; j++) sum += a[j]; out.fill(sum / Math.max(1, n0), p1, m1[i]); } p0 = m0[i]; p1 = m1[i]; } return out;
}

// Lighter index lists (tools/truck_bake_lod.mjs) reuse the vertices of the full mesh. Indices are moved panel by panel; if a panel came out with
// another vertex count in this JS engine, that panel simply keeps its full detail.
function unpackIdx(s) { const b = b64(s), o = []; let p = 0; for (let i = 0; i < b.length;) { let v = 0, k = 0, c; do { c = b[i++]; v |= (c & 127) << k; k += 7; } while (c & 128); p += v & 1 ? -(v + 1 >> 1) : v >> 1; o.push(p); } return o; }
export function lodIndex(src, str, g) { const I = unpackIdx(str), m0 = src.m, m1 = [...g.marks, g.count]; if (m0.length !== m1.length) return null; if (m0.every((v, i) => v === m1[i])) return I;
  const o = [], pan = new Uint16Array(m0[m0.length - 1]); let p = 0; m0.forEach((e, i) => { pan.fill(i, p, e); p = e; }); const n = i => (m0[i] - (i ? m0[i - 1] : 0)) === (m1[i] - (i ? m1[i - 1] : 0)), at = i => (i ? m1[i - 1] - m0[i - 1] : 0); for (let t = 0; t < I.length; t += 3) if (n(pan[I[t]]) && n(pan[I[t + 1]]) && n(pan[I[t + 2]])) for (let c = 0; c < 3; c++) o.push(I[t + c] + at(pan[I[t + c]]));
  const p1 = new Uint16Array(g.count); p = 0; m1.forEach((e, i) => { p1.fill(i, p, e); p = e; }); for (let t = 0; t < g.idx.length; t += 3) if (!n(p1[g.idx[t]])) o.push(g.idx[t], g.idx[t + 1], g.idx[t + 2]); return o; }

export async function createTruck(ctx, spec = TRUCK, design = BULLDOG, aoData = AO, id = 'bulldog') {
  const { HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL } = design, exposure = exposureFor(spec), SR = spec.tyreR / .51, SX = spec.tyreW / .36, wScale = new THREE.Vector3(SX, SR, SR); // wheels are modelled at 0.51 x 0.36 m and scaled per vehicle
  const { scene, q, assets, uniforms } = ctx, low = q.name === 'low', aniso = Math.min(q.aniso, ctx.renderer.capabilities.getMaxAnisotropy());
  const load = async (n, size) => { const t = new THREE.Texture(await assets.image('truck/' + n, size)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; t.needsUpdate = true; return t; };
  const [grime, mudn, tyre] = await Promise.all([load('grime.webp', low ? 512 : 0), load('mudn.webp', low ? 256 : 0), load('tyre.webp', 0)]);
  const mats = createTruckMaterials({ grime, mudn, tyre }, q, uniforms.uWet), U = mats.U, bone = U.uBone.value;

  // --- geometry ---------------------------------------------------------------------------------------------------------------
  const G = buildAll(low ? .4 : 1, design), ao = aoData[low ? 'low' : 'high'] || {}, aoFor = k => { const a = b64(ao[k]); if (!a) return null; if (a.length === G[k].count) return a; return alignAO(a, ao[k + 'm'], [...G[k].marks, G[k].count], k); };
  const group = new THREE.Group(); group.name = 'truck'; const stats = {}, lodded = []; let farLOD = -1;
  const LODS = q.mobile ? await import(`./vehicles/${id}-lod-${q.name}.js`).then(m => m.LOD, () => null) : null;
  // index buffer = [full | chase | shadow]; which part is drawn is only a draw range
  const addLOD = (m, k) => { const L = LODS?.[k]; if (!L) return m; const a = lodIndex(L, L.a, G[k]), s = L.s ? lodIndex(L, L.s, G[k]) : []; if (!a || !s) { console.warn('truck: detail list is stale for', k); return m; } const g = m.geometry, f = G[k].idx, n = f.length, all = new (g.index.array.constructor)(n + a.length + s.length); all.set(f); all.set(a, n); all.set(s, n + a.length); g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, n);
    const e = { g, full: [0, n], far: [n, a.length], cur: null }; e.cur = e.full; lodded.push(e); if (s.length) { m.onBeforeShadow = () => g.setDrawRange(n + a.length, s.length); m.onAfterShadow = () => g.setDrawRange(e.cur[0], e.cur[1]); } stats[k + '_lod'] = [a.length / 3, s.length / 3]; return m; };
  const setLOD = far => { if (far === farLOD) return; farLOD = far; for (const e of lodded) { e.cur = far ? e.far : e.full; e.g.setDrawRange(e.cur[0], e.cur[1]); } };
  const mesh = (k, material, depth, ex = exposure) => { const m = new THREE.Mesh(G[k].build(aoFor(k), ex), material); m.frustumCulled = false; m.name = 'truck_' + k; m.castShadow = !!depth; m.receiveShadow = true; m.renderOrder = -8; if (depth) m.customDepthMaterial = depth; stats[k] = G[k].tris; group.add(m); return addLOD(m, k); };
  const mPaint = mesh('P', mats.paint, mats.depthBone), mOpaque = mesh('O', mats.opaque, mats.depthBone), mLamp = mesh('L', mats.lamp), mGlass = mesh('W', mats.glass); mGlass.renderOrder = 5;
  const atlas = dashAtlas(), mDash = new THREE.Mesh(G.D.build(null, null), new THREE.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: 0xffffff, emissiveIntensity: .05, roughness: .5 })); mDash.receiveShadow = true; group.add(mDash); stats.D = G.D.tris;

  // instances: every road wheel (FL FR RL RR ..), then the spare
  const AZ = spec.axleZ || [spec.frontZ, spec.rearZ], NA = AZ.length, NW = NA * 2, ONE = !!design.single, NR = ONE ? NA : NW, N = NR + (design.spare ? 1 : 0), axS = AZ.map((_, i) => { const R = design.axleR?.[i] ?? spec.tyreR, Wd = design.axleW?.[i] ?? spec.tyreW; return { k: new THREE.Vector3(Wd / .36, R / .51, R / .51), drop: spec.tyreR - R, turn: spec.tyreR / R }; }), iA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); iA.setUsage(THREE.DynamicDrawUsage); iB.setUsage(THREE.DynamicDrawUsage);
  const inst = (k, mat, depth) => { const g = G[k].build(aoFor(k), k === 'T' ? null : wheelExposure); if (k === 'T') { const s = g.attributes.aSur, src = G.T.ex; for (let i = 0; i < s.count; i++) s.setZ(i, src[i * 2]); } g.setAttribute('iA', iA); g.setAttribute('iB', iB); const m = new THREE.InstancedMesh(g, mat, N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.renderOrder = -8; m.customDepthMaterial = depth; m.name = 'truck_' + k; stats[k] = G[k].tris * N; group.add(m); return addLOD(m, k); };
  const mTyre = inst('T', mats.tyre, mats.depthTyre), mWheel = inst('R', mats.wheel, mats.depthWheel);
  // On the richer tiers the shadow map gets a light stand-in (~1/3 of the triangles, one body draw instead of two). It draws nothing in the
  // main pass: the draw range is opened only by the shadow renderer's hook.
  if (!low) {
    const S = buildShadow(design), nul = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), hook = m => { m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = -10; const g = m.geometry; g.setDrawRange(0, 0); m.onBeforeShadow = () => g.setDrawRange(0, Infinity); m.onAfterShadow = () => g.setDrawRange(0, 0); group.add(m); };
    const strip = g => { g.deleteAttribute('uv'); g.deleteAttribute('aCol'); return g; };
    const b0 = new THREE.Mesh(strip(S.O.build(null, null)), nul); b0.customDepthMaterial = mats.depthBone; b0.name = 'truck_shadow'; hook(b0); mPaint.castShadow = mOpaque.castShadow = false; stats.shadow = S.O.tris + (S.T.tris + S.R.tris) * N;
    for (const [k, d, src] of [['T', mats.depthTyre, mTyre], ['R', mats.depthWheel, mWheel]]) { const g = strip(S[k].build(null, null)); g.setAttribute('iA', iA); g.setAttribute('iB', iB); const m = new THREE.InstancedMesh(g, nul, N); m.instanceMatrix = src.instanceMatrix; m.customDepthMaterial = d; m.name = 'truck_shadow_' + k; hook(m); src.castShadow = false; }
  }
  const paintIdx = matKey => { const id = G.O.mats.indexOf(M[matKey]); return id < 0 ? [] : G.O.mi.reduce((a, m, i) => (m === id && a.push(i), a), []); };
  const recolour = { spring: paintIdx('spring'), rope: paintIdx('rope'), hook: paintIdx('hook') };
  for (const k in G) G[k] = null; // free the build arrays
  scene.add(group);

  // --- lights: one projected headlamp light on all tiers (two on ultra), always in the scene so materials never recompile at dusk
  const mk = () => { const s = new THREE.SpotLight(0xfff1dc, 0, 110, .86, .35, 1.2); s.map = beamCookie(); s.shadow.camera.near = .5; s.castShadow = false; group.add(s, s.target); return s; };
  const beams = ctx.prop ? [] : q.name === 'ultra' ? [mk(), mk()] : [mk()];
  const lampState = { head: false, high: false, roof: false, hazard: false }; let blink = 0;

  // --- scratch objects (no per-frame allocation) ---------------------------------------------------------------------------------
  const a = new V3(), b = new V3(), c = new V3(), x = new V3(), y = new V3(), z = new V3(), dq = new Q(), iq = new Q(), t0 = new M4(), t1 = new M4(), t2 = new M4(), axM = [bone[B.AXF], bone[B.AXR], bone[B.AXT]], axR = [new M4(), new M4(), new M4()], HID = new M4().makeScale(0, 0, 0);
  const about = (out, p, q) => { out.makeRotationFromQuaternion(q); a.copy(p).applyQuaternion(q); return out.setPosition(p.x - a.x, p.y - a.y, p.z - a.z); }; // rotation about a fixed point
  const V = p => new V3(...p), shock = HARD.shock.map(h => { const T = V(h.top), E = V(h.bot); return { T, E, d: E.clone().sub(T).normalize() }; }), KP = AZ.flatMap(zz => [V([-KINGPIN, spec.restHubY, zz]), V([KINGPIN, spec.restHubY, zz])]), beam = NA > 2 && HARD.beam ? [-1, 1].map(s => ({ b: bone[s < 0 ? B.BML : B.BMR], P: V([s * HARD.beam.x, HARD.beam.y, AZ[1]]), Q: V([s * HARD.beam.x, HARD.beam.y, AZ[2]]) })) : [];
  const kn = i => bone[i < 2 ? B.KNL + i : B.KNL3 + (i & 1)], steered = ax => !ax || (ax === NA - 1 && spec.rearSteer);
  const props = [[B.DSF, B.PNF, B.TCF, HARD.tcF, HARD.pinF, 0], [B.DSR, B.PNR, B.TCR, HARD.tcR, HARD.pinR, 1], ...(NA > 2 ? [[B.DST, B.PNT, B.TCT, HARD.tcT, HARD.pinT, 2, 1]] : [])].map(([s, p, t, A, E, ax, from]) => { const A0 = V(A), E0 = V(E), d = E0.clone().sub(A0), L = d.length(); d.divideScalar(L); return { s, p, t, A: A0, E: E0, d, L, ax, from }; }), pA = new V3(); // from: axle that carries the driving flange (undefined = frame)
  const Zp = new V3(0, 0, 1), Xp = new V3(1, 0, 0), Yp = new V3(0, 1, 0), PITM = V(HARD.pitman), SW = V(WHEEL_C), SWa = new V3(0, 0, 1).applyAxisAngle(Xp, WHEEL_TILT), DR = V(DIAL.rpm), DS = V(DIAL.spd), Da = new V3(0, 0, 1).applyAxisAngle(Xp, DIAL.tilt), WD = design.wipers || BULLDOG.wipers, WPa = V(WD.axis), WPL = V(WD.L), WPR = V(WD.R);
  const FL = (design.flaps || BULLDOG.flaps).map(p => new V3(0, p[0], p[1])), flap = FL.map(() => ({ a: 0, v: 0 })), ant = { x: 0, z: 0, vx: 0, vz: 0 }, pv = new V3(), acc = new V3(), lv = new V3(); let wip = 0, wipOn = false, rpmN = 750, spdN = 0, first = true;

  const IND = spec.ind || [], pw = ONE ? [0, 1].map(() => ({ hub: new V3() })) : null, pairOf = (W, i) => { const p = pw[i], A = W[i * 2], C = W[i * 2 + 1], L = A.load >= C.load ? A : C; p.hub.addVectors(A.hub, C.hub).multiplyScalar(.5); p.contact = A.contact || C.contact; p.cx = L.cx; p.cy = L.cy; p.cz = L.cz; p.spin = A.spin; p.squash = Math.max(A.squash, C.squash); p.steer = (A.steer + C.steer) * .5; return p; };
  const hulaAt = new THREE.Vector3(), t = { group, stats, spec, design, uniforms: U, meshes: { mPaint, mOpaque, mTyre, mWheel, mGlass, mLamp, mDash }, beams, cargo: null, cockpit: false };
  // --- weathering state -----------------------------------------------------------------------------------------------------------
  t.dirt = { body: .10, dust: .22, wet: 0, scratch: .25, tyre: Array(NW).fill(.12), tyreWet: Array(NW).fill(0), col: U.uMudCol.value, dustCol: U.uDustCol.value };
  t.wash = amount => { const d = t.dirt; d.body = Math.max(0, d.body - amount); d.dust = Math.max(0, d.dust - amount * 1.4); for (let i = 0; i < NW; i++) d.tyre[i] = Math.max(0, d.tyre[i] - amount); };
  { const w = WPL && (design.wipers || BULLDOG.wipers); U.uWip.value.set(w.L[0], w.R[0], w.L[1], w.radius || .56); U.uWipS.value = w.sweep || 1.92; }
  t.setPaint = hex => { U.uPaint.value.set(hex); };
  t.setLights = o => { Object.assign(lampState, o); }; if (!ctx.prop) ctx.truckLights = lampState; // fx.js draws beam haze from this
  // dents, broken lamps and cracked glass, from the physics' damage state
  let wkSeen = -1, crackAt = null; t.wreck = w => { if (!w || w.ver === wkSeen) return; wkSeen = w.ver; const D = U.uDent.value, n = Math.min(low ? 6 : 8, w.dents.length), L = w.dents.length > n ? [...w.dents].sort((a, b) => b[6] - a[6]) : w.dents; for (let i = 0; i < n; i++) { const q = L[i], h = Math.min(q[6], .07 + .17 * (1 - q[3] * q[3])) * (low ? .72 : 1); D[i * 2].set(q[0], q[1], q[2], .26 + q[6] * 2.1); D[i * 2 + 1].set(q[3] * h, q[4] * h, q[5] * h, i * 1.7); } U.uDentN.value = n; U.uLampOK.value.set(w.lamp[0] ? .02 : 1, w.lamp[1] ? .02 : 1);
    if (w.glass < .02) crackAt = null; else crackAt ??= [(((w.ver * 7919) % 100) / 100 - .5) * spec.body.halfW, spec.body.hood + (spec.body.roof - spec.body.hood) * .55]; if (crackAt) U.uCrack.value.set(crackAt[0], crackAt[1], 0, w.glass); else U.uCrack.value.w = 0; };
  t.damage = level => { t.dirt.scratch = .25 + .75 * clamp(level, 0, 1); };
  t.setCockpit = on => { t.cockpit = on; };
  let tyreW = 1; const recol = (k, hex) => { const at = mOpaque.geometry.attributes.aCol, col = new THREE.Color(hex), v = [col.r, col.g, col.b].map(s => Math.round(s ** (1 / 2.2) * 255) / 255); for (const i of recolour[k]) at.setXYZ(i, v[0], v[1], v[2]); at.needsUpdate = true; };
  t.setUpgrades = (u = {}) => { tyreW = [1, 1.03, 1.06, 1.10][u.tyres | 0]; recol('spring', ['#8d2018', '#b08a1c', '#2c4f78', '#c9c7bd'][u.suspension | 0]); recol('rope', ['#76736a', '#76736a', '#8a5a2a', '#4d5a3a'][u.winch | 0]); recol('hook', ['#7d1d16', '#7d1d16', '#b06a18', '#c9c7bd'][u.winch | 0]); };
  t.setCargo = kind => { if (t.cargo) { group.remove(t.cargo); t.cargo.geometry.dispose(); t.cargo = null; } if (!kind) return; const g = buildCargo(kind, low ? .4 : 1); if (!g) return; const m = new THREE.Mesh(g.build(g.ao ? new Uint8Array(g.ao) : null, exposure), mats.opaque); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = mats.depthBone; m.frustumCulled = false; m.name = 'truck_cargo_' + kind; { const c = { ...(design.cargo || {}), ...(design.cargo?.[kind] || {}) }, k = c.scale || 1; m.geometry.scale(k, k, k); m.geometry.translate(...(c.pos || [0, 0, 0])); } group.add(m); t.cargo = m; stats.cargo = g.tris; };

  function weather(dt, s, ground) {
    const d = t.dirt, rain = uniforms.uWet.value, v = Math.abs(s.speed || 0); let gain = 0, dg = 0, wetIn = 0, k = 0, dk = 0; const cm = c.set(0, 0, 0), dm = b.set(0, 0, 0);
    for (let i = 0; i < NW; i++) {
      const w = s.wheels[i], st = SURF_TINT[w.surf] || SURF_TINT[2], turn = Math.min(1, Math.abs(w.omega) * .05), sl = Math.min(1, Math.abs(w.slip) * .16), wade = s.waterDepth > .15 && w.contact ? 1 : 0;
      if (w.contact) {
        const damp = Math.max(w.wet, rain * .8), stick = st.mud * (.35 + .65 * Math.max(damp, st === SURF_TINT[9] ? .8 : 0)), target = clamp(stick * (1.0 + 2 * w.sink), 0, 1), r = 1 - Math.exp(-dt * (target > d.tyre[i] ? 1.1 : .16) * (.15 + turn)); d.tyre[i] += (target - d.tyre[i]) * r;
        d.tyreWet[i] += (Math.max(damp, wade) - d.tyreWet[i]) * (1 - Math.exp(-dt * (damp > d.tyreWet[i] ? 2 : .10)));
        const fl = stick * (sl * .9 + turn * .22 + w.sink * 1.2) * turn; gain += fl; cm.x += st.c.r * (fl + 1e-4); cm.y += st.c.g * (fl + 1e-4); cm.z += st.c.b * (fl + 1e-4); k += fl + 1e-4;
        const fd = st.dust * (1 - damp) * turn * (.4 + sl); dg += fd; dm.x += st.d.r * (fd + 1e-4); dm.y += st.d.g * (fd + 1e-4); dm.z += st.d.b * (fd + 1e-4); dk += fd + 1e-4; wetIn += fl * damp;
      }
      if (wade) d.tyre[i] *= Math.exp(-dt * .5 * turn);
    }
    if (k > 0) { const f = clamp(gain * dt * .25 / (.05 + d.body), 0, 1); d.col.lerp(tmpC.setRGB(cm.x / k, cm.y / k, cm.z / k), f); }
    if (dk > 0) d.dustCol.lerp(tmpC.setRGB(dm.x / dk, dm.y / dk, dm.z / dk), clamp(dg * dt * .10 / (.1 + d.dust), 0, 1));
    d.body = clamp(d.body + gain * dt * .045 * (1 - d.body), 0, 1); d.dust = clamp(d.dust + dg * dt * .010 * (1 - d.dust), 0, .95);
    d.wet = clamp(d.wet + (wetIn > .02 ? wetIn * dt * .8 : 0) + rain * dt * .15 - dt * .012 * (1 - rain), 0, 1);
    const w = Math.max(0, s.waterDepth - .25); if (w > 0) { const r = dt * .05 * Math.min(1, w * 2) * (1 + v * .2); d.body = Math.max(0, d.body - r); d.dust = Math.max(0, d.dust - r * 2); d.wet = Math.min(1, d.wet + dt); }
    if (rain > .2) { d.body = Math.max(.12 * d.body, d.body - dt * .0035 * rain); d.dust = Math.max(0, d.dust - dt * .02 * rain); }
    U.uMud.value.set(d.body ** .8, d.dust, d.wet, d.scratch + (s.damage || 0) * .5);
  }
  const tmpC = new THREE.Color(), eu = new THREE.Euler();

  t.setDetail = setLOD; const cam = ctx.camera;
  t.update = (dt, s, ground) => {
    if (lodded.length) { const d = cam.position.distanceTo(s.pos); setLOD(d > (farLOD === true ? 4.5 : 4.9)); }
    t.wreck(s.wk); dt = Math.min(dt, .1); group.position.copy(s.pos); group.quaternion.copy(s.quat); iq.copy(s.quat).invert(); weather(dt, s, ground); const W = s.wheels;
    // ---- axles from the two hub centres
    for (let i = 0; i < NA; i++) { const L = W[i * 2].hub, R = W[i * 2 + 1].hub; x.subVectors(R, L).normalize(); z.crossVectors(x, Yp).normalize(); y.crossVectors(z, x); axR[i].makeBasis(x, y, z); a.addVectors(L, R).multiplyScalar(.5); b.set(0, spec.restHubY, AZ[i]).applyMatrix4(axR[i]); axM[i].copy(axR[i]).setPosition(a.x - b.x, a.y - b.y, a.z - b.z); }
    // ---- walking beams: carried by the two axles they join
    for (const h of beam) { a.copy(h.P).applyMatrix4(axM[1]); b.copy(h.Q).applyMatrix4(axM[2]); z.subVectors(b, a).normalize(); x.setFromMatrixColumn(axM[1], 0); y.crossVectors(z, x).normalize(); x.crossVectors(y, z); a.add(b).multiplyScalar(.5); b.copy(h.P).add(h.Q).multiplyScalar(.5); h.b.makeBasis(x, y, z); b.applyMatrix4(h.b); h.b.setPosition(a.x - b.x, a.y - b.y, a.z - b.z); }
    // ---- knuckles, road wheels
    for (let i = 0; i < NR; i++) { // single: one drawn wheel per axle, between the two the physics uses
      const w = ONE ? pairOf(W, i) : W[i], ax = ONE ? i : i >> 1, right = ONE || i & 1, turns = steered(ax), st = turns ? w.steer : 0; dq.setFromAxisAngle(Yp, -st);
      if (turns && !ONE) kn(i).copy(axM[ax]).multiply(about(t0, KP[i], dq));
      t1.makeRotationY(-st + (right ? 0 : Math.PI)); if (ONE && !ax) t0.makeRotationFromQuaternion(dq.setFromAxisAngle(SWa, -st)); else if (IND[ax]) t0.copy(t1); else t0.copy(axR[ax]).multiply(t1); // wheel orientation in the truck frame
      if (w.contact) a.set(w.cx - s.pos.x, w.cy - s.pos.y, w.cz - s.pos.z).applyQuaternion(iq).sub(w.hub); else a.set(0, -1, 0).applyQuaternion(iq);
      b.copy(a).transformDirection(t1.copy(t0).transpose()); let l = Math.hypot(b.y, b.z); if (l < .2 || b.y > .3) { b.set(0, -1, 0); l = 1; }
      iA.setXYZW(i, (right ? -w.spin : w.spin) * axS[ax].turn, w.contact ? Math.min(s.air && s.air[i] < .5 ? .15 : .09, w.squash / SR) : 0, s.air && s.air[i] < .9 ? s.air[i] * .3 : s.airPressure ?? clamp(1 - (w.squash - .03) * 12, 0, 1), t.dirt.tyre[i]); iB.setXYZW(i, b.y / l, b.z / l, t.dirt.tyreWet[i], tyreW);
      { const S = axS[ax]; a.set(w.hub.x, w.hub.y - S.drop, w.hub.z + (design.hubZ ? design.hubZ(ax, w.hub.y - spec.restHubY) : 0)); if (ONE && !ax) a.sub(SW).applyQuaternion(dq).add(SW); t0.scale(S.k).setPosition(a); } mTyre.setMatrixAt(i, t0); mWheel.setMatrixAt(i, t0);
    }
    if (design.spare) { const S = design.spare; if (S.tilt) t0.makeRotationFromEuler(eu.set(S.tilt[0], S.tilt[1], S.tilt[2])); else t0.makeRotationY(S.yaw ?? -Math.PI / 2); t0.scale(wScale).setPosition(...S.pos); mTyre.setMatrixAt(NR, t0); mWheel.setMatrixAt(NR, t0); iA.setXYZW(NR, .4, 0, 1, Math.min(.5, t.dirt.body * .6)); iB.setXYZW(NR, -1, 0, t.dirt.wet * .5, tyreW); }
    iA.needsUpdate = iB.needsUpdate = true; mTyre.instanceMatrix.needsUpdate = mWheel.instanceMatrix.needsUpdate = true;
    // ---- shocks telescope between frame and axle eyes
    for (let i = 0; i < 4; i++) { const h = shock[i]; b.copy(h.E).applyMatrix4(i > 1 && beam.length ? beam[i & 1].b : axM[i >> 1]); c.subVectors(b, h.T).normalize(); dq.setFromUnitVectors(h.d, c); about(bone[B.SHB + i], h.T, dq); t0.makeRotationFromQuaternion(dq); a.copy(h.E).applyQuaternion(dq); bone[B.SHR + i].copy(t0).setPosition(b.x - a.x, b.y - a.y, b.z - a.z); }
    // ---- propshafts: aim, stretch along the slip spline, spin
    for (const p of props) {
      const spin = (W[p.ax * 2].spin + W[p.ax * 2 + 1].spin) * .5 * 3.9; b.copy(p.E).applyMatrix4(axM[p.ax]); pA.copy(p.A); if (p.from !== undefined) pA.applyMatrix4(axM[p.from]); c.subVectors(b, pA); const L = c.length(), k = L / p.L - 1, d = p.d; c.divideScalar(L);
      dq.setFromAxisAngle(d, spin); t0.makeRotationFromQuaternion(dq); t1.set(1 + k * d.x * d.x, k * d.x * d.y, k * d.x * d.z, 0, k * d.y * d.x, 1 + k * d.y * d.y, k * d.y * d.z, 0, k * d.z * d.x, k * d.z * d.y, 1 + k * d.z * d.z, 0, 0, 0, 0, 1); dq.setFromUnitVectors(d, c); t2.makeRotationFromQuaternion(dq).multiply(t1).multiply(t0); a.copy(p.A).applyMatrix4(t2); bone[p.s].copy(t2).setPosition(pA.x - a.x, pA.y - a.y, pA.z - a.z);
      dq.setFromAxisAngle(Zp, spin * Math.sign(d.z)); about(bone[p.t], p.A, dq); if (p.from !== undefined) bone[p.t].premultiply(axM[p.from]); bone[p.p].copy(axM[p.ax]).multiply(about(t0, p.E, dq));
    }
    // ---- steering
    const steer = (W[0].steer + W[1].steer) * .5; about(bone[B.PIT], PITM, dq.setFromAxisAngle(Zp, steer * 1.1)); about(bone[B.WHEEL], SW, dq.setFromAxisAngle(SWa, -steer * (design.steerRatio ?? 8.5)));
    rpmN += (s.rpm - rpmN) * (1 - Math.exp(-dt * 12)); spdN += (Math.abs(s.speed) * 3.6 - spdN) * (1 - Math.exp(-dt * 8)); const dial = f => (135 - 270 * clamp(f, 0, 1)) * Math.PI / 180;
    about(bone[B.NRPM], DR, dq.setFromAxisAngle(Da, dial(rpmN / (spec.gauge?.rpm || 5000)))); about(bone[B.NSPD], DS, dq.setFromAxisAngle(Da, dial(spdN / (spec.gauge?.kmh || 120))));
    // ---- secondary motion: mud flaps, whip aerial (spring-dampers driven by local acceleration)
    lv.copy(s.vel).applyQuaternion(iq); if (first) { pv.copy(lv); first = false; } acc.subVectors(lv, pv).divideScalar(Math.max(dt, .004)).clampLength(0, 30); pv.copy(lv); const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, rough = Math.min(1, Math.abs(s.speed) * .06);
    for (let j = 0; j < n; j++) {
      ant.vx += (-ant.x * 170 - ant.vx * 1.7 - acc.x * .55 - s.ang.z * 7) * h; ant.vz += (-ant.z * 170 - ant.vz * 1.7 - acc.z * .55 + s.ang.x * 7 + Math.min(18, lv.z * lv.z * .03) + (Math.random() - .5) * 60 * rough) * h; ant.x += ant.vx * h; ant.z += ant.vz * h;
      for (let i = 0; i < 4; i++) { const f = flap[i], flow = clamp(-W[i > 1 ? NW - 4 + i : i].omega * -.012 - lv.z * .02, -.5, .5); f.v += (-(f.a - flow) * 95 - f.v * 4 + acc.z * .9 + (Math.random() - .5) * 70 * rough) * h; f.a = clamp(f.a + f.v * h, -.45, .9); }
    }
    bone[B.ANT].makeTranslation(clamp(ant.x, -.45, .45), 0, clamp(ant.z, -.45, .55)); for (let i = 0; i < 4; i++) about(bone[B.FLAP0 + i], FL[i], dq.setFromAxisAngle(Xp, -flap[i].a * .8));
    // ---- wipers run in the rain, park when it stops
    wipOn = uniforms.uWet.value > .18; if (wipOn || wip > .02) { wip += dt * 4.2; if (wip > Math.PI * 2) wip = wipOn ? wip - Math.PI * 2 : 0; } const wa = .5 - .5 * Math.cos(wip); about(bone[B.WIPL], WPL, dq.setFromAxisAngle(WPa, wa * (WD.sweep || 1.92))); about(bone[B.WIPR], WPR, dq);
    if (s.winch.active) bone[B.HOOK].copy(HID); else bone[B.HOOK].identity(); if (t.cargo) bone[B.TOOLBOX].copy(HID); else bone[B.TOOLBOX].identity();
    if (rig) rig(dt, s, W); lamps(dt, s); t.driver?.update(dt, s, t.cockpit);
    if (t.hula) { const m = t.hula.mesh; m.visible = t.cockpit || m.getWorldPosition(hulaAt).distanceTo(ctx.camera.position) < (low ? 4 : 11); if (m.visible) t.hula.update(dt, s, m.rotation.y, t.groove || 0); }
  };
  // a design may pose its own moving parts (forks, swing arm, A-arms, trailing arms ...) on top of the standard ones: design.rig(api) returns update(dt, state, wheels)
  const aimM = new M4(), aimQ = new Q(), ax_ = new V3(), ay_ = new V3(), az_ = new V3(), bx_ = new V3(), by_ = new V3(), bz_ = new V3(), mA_ = new M4(), mB_ = new M4();
  const rig = design.rig?.({ THREE, B, bone, spec, design, AZ, about, axles: axM, drop: AZ.map((_, i) => axS[i].drop),
    // rigid move that carries the rest segment A0->B0 onto A1->B1 (starting at A1); keep = a rest direction that stays as close as possible to itself (default: X)
    link(out, A0, B0, A1, B1, keep) { const k0 = keep || Xp; bx_.subVectors(B0, A0).normalize(); ax_.subVectors(B1, A1).normalize(); bz_.crossVectors(bx_, k0).normalize(); by_.crossVectors(bz_, bx_); az_.crossVectors(ax_, k0).normalize(); ay_.crossVectors(az_, ax_); mA_.makeBasis(ax_, ay_, az_); mB_.makeBasis(bx_, by_, bz_).transpose(); out.multiplyMatrices(mA_, mB_); bx_.copy(A0).applyMatrix4(out); return out.setPosition(A1.x - bx_.x, A1.y - bx_.y, A1.z - bx_.z); } });
  const E = U.uLamp.value; // lamp groups: 2 head 4 DRL 6 indicator 8 fog 9 reverse 10 roof 12 brake 14 tail
  function lamps(dt, s) {
    const L = lampState, on = L.head || L.high; blink = (blink + dt * 1.5) % 1; const turn = L.hazard && blink < .5 ? 1 : 0, brk = s.brake > .04 || s.handbrake ? 1 : 0, kv = s.engineOn ? 1 : .55;
    E[2].setRGB(1, .97, .9).multiplyScalar(on ? 14 * kv : .02); E[4].setRGB(1, .96, .88).multiplyScalar((on ? 2.2 : .35) * kv); E[6].setRGB(1, .52, .10).multiplyScalar(turn * 5); E[8].setRGB(1, .82, .52).multiplyScalar(on ? 5 * kv : 0); E[9].setRGB(1, .97, .92).multiplyScalar(s.gear < 0 ? 5 : 0); E[10].setRGB(.95, .98, 1).multiplyScalar(L.roof ? 16 * kv : 0); E[12].setRGB(1, .035, .012).multiplyScalar(brk ? 7 : on ? .5 : 0); E[14].setRGB(1, .03, .01).multiplyScalar(on ? 1.6 : 0);
    const I = ((L.high ? 80 : 0) + (L.head ? 210 : 0) + (L.roof ? 110 : 0)) * kv * (.12 + .44 * U.uLampOK.value.x + .44 * U.uLampOK.value.y); for (let i = 0; i < beams.length; i++) { const m = beams[i]; m.intensity = I / beams.length; // the emitter sits ~1 m above the lamps: a single unshadowed light at true lamp height grazes the ground so flatly that only tree trunks read
      const bz = spec.headlights[0][2] - .16, by = spec.ride ? spec.headlights[0][1] + .55 : 1.55; m.position.set(beams.length > 1 ? (i ? .66 : -.66) : 0, by, bz); m.target.position.set(m.position.x * .9, by - (L.high ? .62 : L.roof && !on ? .8 : 1.05), bz - 10); }
    mDash.material.emissiveIntensity = on ? .55 : .05;
  }
  if (design.driver) try { t.driver = await createDriver(design, q, ctx.prop); group.add(t.driver.mesh); stats.driver = t.driver.mesh.geometry.index.count / 3; } catch (e) { console.warn('driver', e); }
  if (SPOT[id] && !ctx.prop) try { t.hula = await createHula(q, ctx.prop); const p = SPOT[id], m = t.hula.mesh; m.position.set(p[0], p[1], p[2]); m.rotation.y = -p[3]; m.scale.setScalar(p[4]); group.add(m); } catch (e) { console.warn('hula', e); }
  const rest = (await import('./mock.js')).mockVehicleState; t.setUpgrades({}); { const m = rest(spec); m.wheels.forEach((w, i) => w.hub.set((i & 1 ? .5 : -.5) * spec.track, spec.restHubY, AZ[i >> 1])); t.update(0, m, null); }
  // frees the geometry and textures of a vehicle that is being swapped out. Materials go last so the replacement can reuse their compiled programs.
  t.dispose = () => { scene.remove(group); const M_ = new Set(); group.traverse(o => { o.geometry?.dispose(); if (o.material) M_.add(o.material); if (o.customDepthMaterial) M_.add(o.customDepthMaterial); if (o.isInstancedMesh) o.dispose(); }); for (const m of M_) m.dispose(); for (const x of [grime, mudn, tyre, atlas, beams[0]?.map]) x?.dispose(); };
  return t;
}
