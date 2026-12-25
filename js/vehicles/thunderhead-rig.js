// Poses the Thunderhead's suspension from the hub positions: A-arms, knuckles, rack, trailing arms, live axle, dampers, anti-roll bars, propshaft, fans.
import { BN, HP, hubZ } from './thunderhead-parts.js';
import { ZF, ZR, HT, Y } from './thunderhead-spec.js';

export function rig({ THREE, B, bone, about, link }) {
  const V = THREE.Vector3, M4 = THREE.Matrix4, v = (p, s = 1) => new V(p[0] * s, p[1], p[2]), a = new V(), b = new V(), c = new V(), d = new V(), x = new V(), y = new V(), z = new V(), q = new THREE.Quaternion(), t0 = new M4(), t1 = new M4(), t2 = new M4(), UP = new V(0, 1, 0), XX = new V(1, 0, 0), ZZ = new V(0, 0, 1);
  // stretchy aim: carries the rest segment P0-A0 onto P1-A1. The bar turns rigidly; only its length gives by the few millimetres the drawn hubs ask for
  const aim = (out, P0, A0, P1, A1) => { link(out, P0, A0, P1, A1); x.subVectors(A0, P0); const L0 = x.length(), k = a.subVectors(A1, P1).length() / L0 - 1; x.divideScalar(L0); t2.set(1 + k * x.x * x.x, k * x.x * x.y, k * x.x * x.z, 0, k * x.y * x.x, 1 + k * x.y * x.y, k * x.y * x.z, 0, k * x.z * x.x, k * x.z * x.y, 1 + k * x.z * x.z, 0, 0, 0, 0, 1); out.multiply(t2); b.copy(P0).applyMatrix4(out); out.elements[12] += P1.x - b.x; out.elements[13] += P1.y - b.y; out.elements[14] += P1.z - b.z; return out; };
  // wishbone hinged on an axis along z through (px, py): apex A0 -> A1
  const wish = (out, px, py, A0, A1) => { const ex = A0.x - px, ey = A0.y - py, L = Math.hypot(ex, ey), fx = A1.x - px, fy = A1.y - py, L1 = Math.hypot(fx, fy), k = L1 / L, h = (A1.z - A0.z) / L, a0 = ex / L, a1 = ey / L, c0 = fx / L1, c1 = fy / L1;
    const m00 = c0 * k * a0 + c1 * a1, m01 = c0 * k * a1 - c1 * a0, m10 = c1 * k * a0 - c0 * a1, m11 = c1 * k * a1 + c0 * a0; return out.set(m00, m01, 0, px - m00 * px - m01 * py, m10, m11, 0, py - m10 * px - m11 * py, h * a0, h * a1, 1, -h * (a0 * px + a1 * py), 0, 0, 0, 1); };
  const damper = (h, arm, body, rod) => { b.copy(h.E).applyMatrix4(arm); c.subVectors(b, h.T).normalize(); q.setFromUnitVectors(h.d, c); about(body, h.T, q); if (rod) { t0.makeRotationFromQuaternion(q); a.copy(h.E).applyQuaternion(q); rod.copy(t0).setPosition(b.x - a.x, b.y - a.y, b.z - a.z); } };
  const D = (p, s) => { const T = v(p.top, s), E = v(p.bot, s); return { T, E, d: E.clone().sub(T).normalize() }; };
  const S = [-1, 1].map((s, i) => ({ s, H: new V(s * HT, Y, ZF), lo: v(HP.loBall, s), up: v(HP.upBall, s), tie: v(HP.tieK, s), LA: bone[BN.LA[i]], UA: bone[BN.UA[i]], KN: bone[BN.KN[i]], TA: bone[BN.TA[i]], coilF: D(HP.coilF, s), bypF: D(HP.bypF, s), coilR: D(HP.coilR, s), bypR: D(HP.bypR, s), P: v(HP.armP, s), A: v(HP.armA, s), qF: v(HP.arbF.q, s), qR: v(HP.arbR.q, s) }));
  // anti-roll lever: r long, hinged at (y, z); its tip hangs on a drop link of fixed length that ends on the arm
  const lever = (g, dir) => { const Q = new V(...g.q), l = Math.hypot(Q.y - g.y, Q.z - (g.z + dir * g.r)), P = new V(0, g.y, g.z), ang = (qy, qz) => { const uy = qy - g.y, uz = (qz - g.z) * dir, e = Math.hypot(uy, uz), k = Math.min(1, Math.max(-1, (g.r * g.r + e * e - l * l) / (2 * g.r * e))); return Math.atan2(uy, uz) + Math.acos(k); }, a0 = ang(Q.y, Q.z); return (out, p) => about(out, P, q.setFromAxisAngle(XX, -dir * (ang(p.y, p.z) - a0))); };
  const levF = lever(HP.arbF, 1), levR = lever(HP.arbR, 1), axR = bone[B.AXR], HL = new V(), HR = new V(), T = new V(...HP.tcR), E = new V(...HP.pinR), dS = E.clone().sub(T), LS = dS.length(); dS.divideScalar(LS); const fan = HP.fan.map(p => new V(...p)), fanA = new V(0, 0, 1).applyAxisAngle(XX, HP.fanTilt); let fa = 0;
  return (dt, s, W) => {
    let rack = 0;
    for (let i = 0; i < 2; i++) { const k = S[i], w = W[i];
      k.KN.makeRotationFromQuaternion(q.setFromAxisAngle(UP, -w.steer)); a.copy(k.H).applyMatrix4(k.KN); k.KN.setPosition(w.hub.x - a.x, w.hub.y - a.y, w.hub.z - a.z);
      d.copy(k.lo).applyMatrix4(k.KN); wish(k.LA, k.s * HP.loIn[0], HP.loIn[1], k.lo, d); d.copy(k.up).applyMatrix4(k.KN); wish(k.UA, k.s * HP.upIn[0], HP.upIn[1], k.up, d);
      d.copy(k.tie).applyMatrix4(k.KN); rack += (d.x - k.tie.x - (w.hub.x - k.H.x)) * .5;
      damper(k.coilF, k.LA, bone[BN.CB[i]], bone[BN.CR[i]]); damper(k.bypF, k.LA, bone[BN.BP[i]], null); d.copy(k.qF).applyMatrix4(k.LA); levF(bone[BN.ARF[i]], d); }
    bone[BN.RACK].makeTranslation(rack, 0, 0);
    HL.copy(W[2].hub); HR.copy(W[3].hub); HL.z += hubZ(1, HL.y - Y); HR.z += hubZ(1, HR.y - Y); x.subVectors(HR, HL).normalize(); z.crossVectors(x, UP).normalize(); y.crossVectors(z, x); axR.makeBasis(x, y, z); a.addVectors(HL, HR).multiplyScalar(.5); b.set(0, Y, ZR).applyMatrix4(axR); axR.setPosition(a.x - b.x, a.y - b.y, a.z - b.z);
    for (let i = 0; i < 2; i++) { const k = S[i], j = i + 2; d.copy(k.A).applyMatrix4(axR); aim(k.TA, k.P, k.A, k.P, d); damper(k.coilR, k.TA, bone[BN.CB[j]], bone[BN.CR[j]]); damper(k.bypR, k.TA, bone[BN.BP[j]], null); d.copy(k.qR).applyMatrix4(k.TA); levR(bone[BN.ARR[i]], d); }
    // propshaft: aim at the pinion, stretch along the slip spline, spin
    const sp = (W[2].spin + W[3].spin) * .5 * 3.9; b.copy(E).applyMatrix4(axR); c.subVectors(b, T); const L = c.length(), k = L / LS - 1; c.divideScalar(L); q.setFromAxisAngle(dS, sp); t0.makeRotationFromQuaternion(q); t1.set(1 + k * dS.x * dS.x, k * dS.x * dS.y, k * dS.x * dS.z, 0, k * dS.y * dS.x, 1 + k * dS.y * dS.y, k * dS.y * dS.z, 0, k * dS.z * dS.x, k * dS.z * dS.y, 1 + k * dS.z * dS.z, 0, 0, 0, 0, 1); q.setFromUnitVectors(dS, c); t2.makeRotationFromQuaternion(q).multiply(t1).multiply(t0); a.copy(T).applyMatrix4(t2); bone[B.DSR].copy(t2).setPosition(T.x - a.x, T.y - a.y, T.z - a.z);
    q.setFromAxisAngle(ZZ, sp); about(bone[B.TCR], T, q); about(t0, E, q); bone[B.PNR].copy(axR).multiply(t0);
    fa = (fa + dt * (s.engineOn ? 34 : 0)) % 6.283185; for (let i = 0; i < 2; i++) about(bone[BN.FAN[i]], fan[i], q.setFromAxisAngle(fanA, i ? -fa : fa));
  };
}
