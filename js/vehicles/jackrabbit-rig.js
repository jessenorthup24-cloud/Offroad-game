// Jackrabbit moving parts. Bones: WHEEL steering head, bars, upper fork legs / AXT sliders / KNL3 front rim / AXR swing arm / KNR3 rear rim, disc, sprocket /
// AXF linkage rocker / SHR1 pull rod / SHB0 + SHR0 shock body and shaft / DSF DSR top and bottom chain runs / PNF chain round the big sprocket / PNR the same at the gearbox / TCF small sprocket.
import { CR, SR, HUBF, HUBR, RF, RR, PIV, ARM, RKA, RKB, RKC, RODF, SHT, CSP, CSR, RSR, PITCH, CX } from './jackrabbit-parts.js';
const A0 = Math.atan2(HUBR[1] - PIV[0], HUBR[2] - PIV[1]);
// outer tangent of the two sprockets, s = 1 top run, -1 bottom run: [front y,z, rear y,z, tangent angle]
export function tangent(o, hy, hz, s) { const dy = hy - CSP[0], dz = hz - CSP[1], D = Math.hypot(dy, dz), a = Math.atan2(dy, dz), b = Math.asin((RSR - CSR) / D), n = a + s * (Math.PI / 2 + b) - (s > 0 ? 0 : 0), q = Math.sin(n), c = Math.cos(n); o[0] = CSP[0] + CSR * q; o[1] = CSP[1] + CSR * c; o[2] = hy + RSR * q; o[3] = hz + RSR * c; o[4] = n; return o; }
export const REST = { top: tangent([], HUBR[1], HUBR[2], 1), bot: tangent([], HUBR[1], HUBR[2], -1) };
export const swing = dy => Math.asin(Math.max(-1, Math.min(1, (HUBR[1] + dy - PIV[0]) / ARM))) - A0;
export const hubZ = (a, dy) => a ? PIV[1] + ARM * Math.cos(A0 + swing(dy)) - HUBR[2] : dy * SR / CR;
const rAB = Math.hypot(RKB[0] - RKA[0], RKB[1] - RKA[1]), rFB = Math.hypot(RKB[0] - RODF[0], RKB[1] - RODF[1]), side = Math.sign((RKA[1] - RODF[1]) * (RKB[0] - RODF[0]) - (RKA[0] - RODF[0]) * (RKB[1] - RODF[1])), angAB = Math.atan2(RKB[0] - RKA[0], RKB[1] - RKA[1]);
// 2D linkage: swing angle -> o = [A y,z, B y,z, C y,z, rocker angle]
export function linkage(t, o) {
  const c = Math.cos(t), s = Math.sin(t), y = RKA[0] - PIV[0], z = RKA[1] - PIV[1], ay = PIV[0] + y * c + z * s, az = PIV[1] + z * c - y * s, dy = ay - RODF[0], dz = az - RODF[1], D = Math.hypot(dy, dz), x = (rFB * rFB - rAB * rAB + D * D) / (2 * D), h = Math.sqrt(Math.max(0, rFB * rFB - x * x));
  const by = RODF[0] + dy / D * x + side * dz / D * h, bz = RODF[1] + dz / D * x - side * dy / D * h, r = Math.atan2(by - ay, bz - az) - angAB, cr = Math.cos(r), sr = Math.sin(r), qy = RKC[0] - RKA[0], qz = RKC[1] - RKA[1];
  o[0] = ay; o[1] = az; o[2] = by; o[3] = bz; o[4] = ay + qy * cr + qz * sr; o[5] = az + qz * cr - qy * sr; o[6] = r; return o;
}
export function rig({ THREE, B, bone, spec, about, link }) {
  const V = (y, z, x = 0) => new THREE.Vector3(x, y, z), X = new THREE.Vector3(1, 0, 0), q = new THREE.Quaternion(), T = new THREE.Matrix4(), a = V(0, 0), b = V(0, 0), L = [], g = [], TF = spec.tyreR / RF, TR = spec.tyreR / RR;
  const hf = V(HUBF[1], HUBF[2]), hr = V(HUBR[1], HUBR[2]), piv = V(...PIV), rka = V(...RKA), rkb = V(...RKB), rkc = V(...RKC), rodf = V(...RODF), sht = V(...SHT), csp = V(...CSP), RT = { 1: [V(REST.top[0], REST.top[1], CX), V(REST.top[2], REST.top[3], CX)], [-1]: [V(REST.bot[0], REST.bot[1], CX), V(REST.bot[2], REST.bot[3], CX)] };
  // turn about X by `ang` round the rest point P, and carry P to (y,z)
  const roll = (out, P, ang, y, z) => { about(out, P, q.setFromAxisAngle(X, ang)); out.elements[13] += y - P.y; out.elements[14] += z - P.z; return out; }, PER = PITCH * 2;
  return (dt, s, W) => {
    const y0 = spec.restHubY, df = (W[0].hub.y + W[1].hub.y) * .5 - y0, dr = (W[2].hub.y + W[3].hub.y) * .5 - y0, H = bone[B.WHEEL], sF = df / CR;
    T.makeTranslation(0, df, SR * sF); bone[B.AXT].multiplyMatrices(H, T); roll(T, hf, -W[0].spin * TF % 6.283185307, hf.y, hf.z); bone[B.KNL3].multiplyMatrices(bone[B.AXT], T);
    bone[B.NRPM].premultiply(H); bone[B.NSPD].premultiply(H);
    const t = swing(dr), hy = hr.y + dr, hz = hr.z + hubZ(1, dr), ang = W[2].spin * TR; about(bone[B.AXR], piv, q.setFromAxisAngle(X, -t)); roll(bone[B.KNR3], hr, -ang % 6.283185307, hy, hz);
    linkage(t, L); roll(bone[B.AXF], rka, -L[6], L[0], L[1]); a.set(0, L[2], L[3]); link(bone[B.SHR + 1], rodf, rkb, rodf, a); a.set(0, L[4], L[5]); link(bone[B.SHB], sht, rkc, sht, a); link(bone[B.SHR], rkc, sht, a, sht);
    // chain: every piece runs on by up to one pair of links and starts again, so it never ends
    let u = ang * RSR % PER; if (u < 0) u += PER;
    for (let k = 1; k > -2; k -= 2) { tangent(g, hy, hz, k); a.set(CX, g[0], g[1]); b.set(CX, g[2], g[3]); const M = bone[k > 0 ? B.DSF : B.DSR]; link(M, RT[k][1], RT[k][0], b, a); a.sub(b).normalize().multiplyScalar(u * k); M.elements[13] += a.y; M.elements[14] += a.z; if (k > 0) { const d = g[4] - REST.top[4]; roll(bone[B.PNF], hr, -d - u / RSR, hy, hz); roll(bone[B.PNR], csp, -d - u / CSR, csp.y, csp.z); } }
    roll(bone[B.TCF], csp, -(ang * RSR / CSR) % 6.283185307, csp.y, csp.z);
  };
}
