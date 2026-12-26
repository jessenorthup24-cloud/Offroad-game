// DEEPRUT vehicle dynamics — purpose-built, DOM-free, allocation-free after construction, no wall-clock use.
//
// Model
//  * Chassis: 6-DOF rigid body. Two solid axles, each with heave + roll relative to the chassis and their own unsprung inertia.
//    The axles are carried rigidly fore/aft and sideways by their links, so the chassis is accelerated by the total mass along
//    its local X/Z and by the sprung mass along local Y (the axles' vertical motion is integrated separately).
//  * Tyre normal force: radial-spring ("enveloping") tyre. The terrain under each tyre is sampled along two parallel lines;
//    each line is a polyline in the wheel plane, and the radial compression is integrated ANALYTICALLY over the arc that every
//    segment covers. Ledges, logs and boulders push back along the true contact direction: no teleporting, no force
//    noise. A stiffer inner ring models the rim bottoming out.
//  * Tyre shear: bristle / relaxation-length model. At standstill the bristles are plain springs (true stiction, no creep);
//    while rolling they turn into slip-ratio and slip-angle stiffness. The combined force is clamped to a load-sensitive
//    friction limit that falls from peak to sliding.
//  * Three axles (spec.axleZ): the rear pair hangs on a walking bogie that shares load side by side, and spec.rearSteer turns the last axle.
//  * Soft ground: per-wheel pressure–sinkage state with wheelspin excavation, rolling-in resistance, rut-wall side force, lug
//    clogging, and grip that recovers when the tyre finds the firm layer.
//  * Driveline: engine inertia, turbo, torque converter with lock-up, gearbox, transfer case, three differentials, brakes. Solved
//    as a small iterated impulse problem, so lockers and brakes are rigid and stable.
//
// Terrain is sampled once per "patch" (60 Hz, more often at speed); the dynamics run at 480 Hz on the cached patch.
//
// Conventions: local forward -Z, right +X, up +Y. Axle roll > 0 raises the right-hand wheel (same sign as Object3D.rotation.z).
import { createWreck } from './damage.js';
import * as THREE from 'three';
import { TRUCK, SURFACE, WORLD } from './config.js';
import { Ground, stoneDist, N as SN } from './colliders.js'; import { HULLS } from './vehicle-hulls.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sat = v => v < 0 ? 0 : v > 1 ? 1 : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const RPM = 9.5493;
const sumOf = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; }, maxOf = a => { let m = -Infinity; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; };

// ------------------------------------------------------------------------------------------------------------------
// Tuning. Every number a designer is likely to touch is here; `v.tune` is a per-vehicle copy that may be edited live
// (call v.applyUpgrades() afterwards for the values marked *).
export const TUNE = {
  hz: 480,                    // physics rate
  // suspension (per spring/damper, i.e. per wheel)
  springK: 31000,             //* N/m near ride height. Lower = floatier, more squat and roll
  springProg: 420000,         //* N/m^3 cubic stiffening
  damperBump: 4000,           //* N·s/m compression
  damperRebound: 6000,        //* N·s/m extension; higher = more planted, too high packs down on whoops
  damperKnee: .9,             // m/s above which the dampers blow off
  springBase: .64,            // m, lateral half-spacing of springs/dampers. Wider = less body roll, less flex
  arbF: 13000, arbR: 8000,    //* N·m/rad anti-roll bars. Higher = flatter cornering, less articulation
  stopK: 2.4e5, stopK2: 6e6,  // bump stop, linear and quadratic part
  suspFriction: 140,          // N, bush/seal friction; kills the last millimetres of sway
  panhard: .10,               // m, roll-centre height above the axle centre
  antiSquat: .16, antiDive: .10,
  // tyres
  comDrop: .20,               // m, centre of mass below spec.com: mud tyres, axles, skids and batteries sit low. Lower = harder to roll
  latGrip: .88,               // sideways share of the friction limit; < 1 lets the truck slide before it trips
  tyreK: 445000,              // N/m per rad of arc at pressure 0.5
  tyreC: 2600,                // N·s/m radial damping
  kLong: 185000, kLat: 125000,// N/m bristle stiffness at static load
  relaxLong: .30, relaxLat: .46, // m
  gripAll: 1.0,               // global tyre grip multiplier (difficulty knob)
  loadSens: .07,
  firmGrip: .74,              // mu when lugs reach the firm layer under mud/snow
  // soft ground
  softGrip: 1.10,             //* lug grip multiplier in mud/snow/sand: the main 'how hard is mud' knob
  sinkRate: 1.5,               // m/s per unit of over-pressure
  dig: .65,                   // excavation: (m of depth per m of slip) = dig / bearing[kPa]
  plough: 9600,               // N, rolling-in resistance scale (force = plough · drag · depth^1.1, levelling off)
  splash: 420,                // N per (m depth · m²/s²), throwing mud/sand/snow aside at speed
  mire: 1500,                 // N per (m depth · m/s), viscous suction of a sunk tyre
  deepSoft: 1.2,              // how much weaker a deep soft layer is than a thin one over firm ground (per m)
  wetSoft: .3,                // share of bearing strength that standing water takes away
  rutWall: .55,               // side support from rut walls
  // driveline
  gears: [4.17, 2.34, 1.52, 1.14, .87, .69], reverse: 3.75, final: 4.56, low: 3.2,
  idle: 750, redline: 3700, engineI: .48, turbineI: .13, wheelI: 13.5,
  torque: 610,                // N·m peak with full boost
  converterK: .0118, converterRatio: 1.95,
  brakeF: 4300, brakeR: 2900, handbrake: 5200, // N·m per wheel
  brakeLSD: 600,              // N·m, brake-based traction aid when a diff is unlocked
  topSpeed: 28.0,             // m/s, governor
  fuelScale: 31.5, tank: 95,     // litres
  // steering
  steerRate: 1.55, steerReturn: 2.5, latLimit: 6.6, // rad/s, rad/s, m/s² that full lock may ask for at speed
  // misc
  aeroCdA: 2.7, winchPull: 55000, winchSpeed: .42, winchK: 1.6e5,
  bellySoft: 220,             // how firmly mud and snow carry the belly (N/m per kPa of bearing, per skid point). Higher = high-centres sooner
  bodyK: 7e5, bodyMu: .48, damageScale: 1,
  canStall: false,
  // ---- per-vehicle character (spec.tune overrides any value in this table)
  springKR: 1, dampR: 1,      //* rear spring / damper rate relative to the front (leaf springs: 1.3-1.8)
  suspFrictionR: 1,           // rear friction relative to the front (leaf packs: 4-8)
  arbLow: 1,                  // anti-roll bars in low range below 30 km/h; 0 = disconnected
  curve: null,                // [[rpm, share of torque], ...] full-load torque curve; null = the default lazy diesel
  na: .62,                    // share of torque available without boost. 1 = naturally aspirated
  spool: [800, 1800], lag: 1, // rpm window in which the turbo wakes, and how fast (higher = quicker)
  friction: [28, .32, .001],  // engine drag N·m = a + b·w + c·w² (w in rad/s)
  holdT: 4000,                // hill-hold torque per wheel, N·m
  overrun: .55,               // exhaust brake on the overrun, N·m per rad/s above idle (petrol ~.09)
  shiftUp: [1600, 3200], shiftDown: [1050, 1500], shiftMax: 3400, // automatic gearbox: rpm at no / full throttle
  lowTop: 4,                  // highest gear the automatic uses in low range
  fullTime: false,            // permanent four-wheel drive: the AWD switch locks the centre differential instead
  centreLSD: 260,             // N·m the open centre differential can still bias
  bogieStiff: .22,            // walking bogie: how much of the spring rate still resists one rear axle rising against the other
  bogieTravel: .12,           // m of extra wheel travel the bogie allows each way
  portal: 0,                  // m the axle housings sit above the hub line (portal gears)
  // ---- things you sit on (spec.bike = two wheels in line, spec.ride = a rider who moves about)
  scrub: 1,                   // share of the sliding damping of a tyre; light wheels need less
  balance: 8, leanMax: .92,   // 1/s stiffness of the rider's balance, rad of lean he will use
  wheelie: .42,               // rad of nose-up over the ground at which he closes the throttle
  stoppie: .24,               // rad of nose-down at which he lets go of the front brake
  steerMin: .035,             // rad of steering always left at speed, on top of latLimit
  slipMax: 0,                 // m/s of wheelspin the rider allows before he rolls the throttle off (0 = never)
  caster: 0, yawHelp: 0,      // share of a slide the front wheel steers into by itself, and 1/s of yaw he holds with his body
  airTrim: 0,                 // 1/s^2, how hard the rider trims the pitch in the air. Throttle lifts the nose, brake drops it
  // motocross handling (0 = off): popV m/s a full preload adds at the lip, float share of gravity missing in the air, cushion m/s of landing speed the springs get to see at most,
  // carve share of g with which a slide is caught, whip rad the tail can be kicked out in the air, level 1/s^2 how firmly the rider keeps the chassis level over bumps, cone extra compression damping in the last half of the stroke
  popV: 0, carve: 0, float: 0, cushion: 0, whip: 0, level: 0, cone: 0, leanRate: 3.6, airReach: .38,
  crashStop: 0,               // m/s lost within a tenth of a second that throws a bike down (0 = off)
  crash: 7.5,                 // m/s into something solid that throws a bike down
  diffR: .175,                // m, radius of the differential housings
  descent: 1.8,               // m/s, low-range hill-descent control with feet off the pedals (0 = off)
};

// Chassis collision spheres [x,y,z,r], derived from spec.body. The last two must stay the belly skids.
export function bodyPoints(B) {
  const w = B.halfW, f = B.front, r = B.rear, b = B.bottom, h = B.hood, t = B.roof, c0 = B.cabFront, c1 = B.cabRear;
  return [
    [-w * .84, b + .12, f + .06, .10], [w * .84, b + .12, f + .06, .10], [0, b + .12, f + .02, .10],   // front bumper
    [-w * .78, h - .12, f + .20, .11], [w * .78, h - .12, f + .20, .11],                               // bonnet
    [-w * .74, t - .10, c0 + .12, .10], [w * .74, t - .10, c0 + .12, .10],                             // roof
    [-w * .74, t - .10, c1 - .06, .10], [w * .74, t - .10, c1 - .06, .10],
    [-w + .09, h * .67, c0, .09], [w - .09, h * .67, c0, .09], [-w + .09, h * .67, c1, .09], [w - .09, h * .67, c1, .09], // flanks
    [-w + .12, b + .06, f * .33, .08], [w - .12, b + .06, f * .33, .08], [-w + .12, b + .06, r * .34, .08], [w - .12, b + .06, r * .34, .08], // sills
    [-w * .84, b + .14, r - .06, .10], [w * .84, b + .14, r - .06, .10],                               // rear bumper
    [-w * .9, h - .08, r - .10, .10], [w * .9, h - .08, r - .10, .10],                                 // tub
    [0, b - .02, -.35, .12], [0, b - .02, .65, .12],                                                   // transfer case / tank skid
  ];
}

const TAU_ = Math.PI * 2;
export function createVehicle(ground, spec = TRUCK) {
  const tune = { ...TUNE, ...(spec.tune || {}) }; if (spec.mass < 1500 && !spec.tune?.bodyK) tune.bodyK *= Math.sqrt(spec.mass / 2200); tune.gears = tune.gears.slice(); const G = WORLD.gravity, DT = 1 / tune.hz;
  const terr = ground.terrain;
  const R0 = spec.tyreR, W = spec.tyreW, HT = spec.track / 2, ZA = spec.axleZ || [spec.frontZ, spec.rearZ], NA = ZA.length, NW = NA * 2, WB = spec.wheelbase, bogie = NA > 2, rearSteer = spec.rearSteer || 0, WBs = rearSteer && NA > 2 ? ZA[1] - ZA[0] : WB, LW = W * .34;
  const bike = !!spec.bike, ind = spec.ind || [], light = spec.mass < 1500, mE = light ? spec.mass / 2200 : 1, kB = light ? Math.sqrt(mE) : 1, mP = light ? (spec.axleMass + 2 * spec.wheelMass) * .6 : 130, K3 = 3e6 * kB, kU = light ? Math.max(.05, Math.min(1, (spec.axleMass + 2 * spec.wheelMass) / 250)) : 1; // ind: axles that are independent, so the wheels keep their camber; light: contact stiffness follows the weight
  const kT = light ? Math.min(1, W * R0 * R0 / .0936) : 1, own = !spec.rwd, spool = bike || spec.spool;

  // ================================================================ state
  // mass properties (cargo changes them)
  let M, ms, Ix, Iy, Iz, cx, cy, cz, cargo = 0; const mA = spec.axleMass + 2 * spec.wheelMass, IA = 2 * spec.wheelMass * HT * HT + spec.axleMass * .24;
  const F0 = new Array(NA).fill(0);                       // spring preload per wheel (front, rear): puts the empty truck at restHubY
  let restY = spec.restHubY, bump = spec.bump, droop = spec.droop, kS, kS3, cB, cR, arbF, arbR, tqMul = 1, gripMul = 1, gripSoft = 1, pullMax, reelV;

  let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0, qw = 1;      // centre of mass, orientation
  let vx = 0, vy = 0, vz = 0, wx = 0, wy = 0, wz = 0;              // world velocities
  const F4 = () => new Float64Array(NW), F2 = () => new Float64Array(NA);          // per wheel, per axle
  const heave = F2(), hv = F2(), phi = F2(), pv = F2();            // axle heave / roll and their rates
  const om = F4(), spin = F4(), sx = F4(), sy = F4();              // wheel speed, angle, longitudinal and lateral bristles
  const zk = F4(), V0 = F4(), clog = F4(), Fz = F4();              // sinkage, undisturbed surface height, lug clogging, load
  const vslip = F4(), vlat = F4(), squash = F4(), ctX = F4(), ctY = F4(), ctZ = F4(), airT = F4(), stopF = F4();
  const wSurf = new Int32Array(NW).fill(2), wWet = F4(), wWater = F4().fill(-1e9), wasIn = new Uint8Array(NW);
  let rs2 = 0, steer = 0, steerV = 0, we = tune.idle / RPM, wd = 0, boost = 0, eload = 0, gear = 1, shiftT = 0, shiftWait = 0, range = 'high', awd = own, lockF = bike, lockR = !!spool, down = 0, downT = 0, lift = 0, cutT = 1, cutB = 1, leanT = 0, gmode = 'auto', pendingRange = null, cLock = !tune.fullTime;
  let fuelOn = 1, towed = false, bog = 0, bogF = 0, peer = null, engineOn = true, crankT = 0, floodT = 0, fuel = 1, damage = 0, temp = .35, pressure = 1, hold = 1, dirT = 0, thr = 0, brk = 0, limited = 0, drvF = 0, accF = 0, vPrev = 0, airborneN = 0, waterDepth = 0, creepOff = true, aid = 0, wePrev = we;
  // rotation matrix (columns = local axes in world): X=(m0,m1,m2) Y=(m3,m4,m5) Z=(m6,m7,m8)
  let m0 = 1, m1 = 0, m2 = 0, m3 = 0, m4 = 1, m5 = 0, m6 = 0, m7 = 0, m8 = 1;
  const winch = { active: false, len: 0, ax: 0, ay: 0, az: 0, T: 0, reel: 0, obj: null };

  // terrain patches: NB base points per line (spacing SP from A0), up to NM with inserted edges; 2 lines per wheel
  const NB = 8, NM = 14, SP = .16, A0 = -.56, FP = () => new Float64Array(NW * 2 * NM);
  const PX = FP(), PZ = FP(), PH = FP(), PF = FP(), PMu = FP(), PS = new Int32Array(NW * 2 * NM), PN = new Int32Array(NW * 2);
  const slope = F4(), Vt = F4(), zEntry = F4(), hC = F4(), hbx = F4(), hbz = F4();
  let patchAge = 1e9, moved = 0, patchCount = 0; const S = Ground.make(), S2 = Ground.make();
  // body contact points: chassis points, then the two diffs, then the hub faces, then both sidewalls of every tyre
  const BP = (spec.bodyPoints || bodyPoints(spec.body)).map(p => p.slice()); BP.splice(-2, 0, ...(HULLS[spec === TRUCK ? 'bulldog' : spec.hull] || []).map(p => p.slice())); /* points that fill in the panels, measured on the mesh; the belly skids stay last */
  const BP0 = BP.map(p => p.slice()), nBody = BP.length, nCap = nBody + NA, nWall = nCap + NW, nPt = nWall + NW * 2, FN = (n = nPt) => new Float64Array(n);
  const cH = FN().fill(-1e9), cF = FN().fill(-1e9), cNx = FN(), cNy = FN().fill(1), cNz = FN(), cX = FN(), cZ = FN(), cHit = FN(), cSurf = new Int32Array(nPt), cSkip = new Int32Array(nPt);
  const bx = FN(nPt * 4), by = FN(nPt * 4), bz = FN(nPt * 4);      // four friction bristles per point: terrain, augment, two stones
  // contact planes against boulders, found once per patch: distance at the point where it was measured, and the normal
  const gD = FN(nPt * 2).fill(1e9), gX = FN(nPt * 2), gY = FN(nPt * 2), gZ = FN(nPt * 2), gP = FN(nPt * 3), wallC = FN(NW * 2), wallS = FN(NW * 2), wallR = R0 - .07, wallE = W * .5 - .06, wBlock = new Uint8Array(NW), stones = [], NWA = 10, WA = Array.from({ length: NWA }, (_, i) => [Math.cos(i * TAU_ / NWA), Math.sin(i * TAU_ / NWA)]);
  const close = [], trees = [], treeImp = new Map(); let bodyWater = -1e9;

  const wk = createWreck(spec, NW, (e, d) => emit(e, d)), stub = F4(), wr = F4(), hp = [0, 0, 0], hd = [0, 0, 0], drv = i => i > 1 || awd; let wkV = 0;
  // force accumulators: world force/torque on the chassis, local force/torque on the chassis, axle heave force and roll torque
  let fx = 0, fy = 0, fz = 0, tx = 0, ty = 0, tz = 0, lfx = 0, lfy = 0, lfz = 0, ltx = 0, lty = 0, ltz = 0; const aF = F2(), aT = F2();
  const addF = (X, Y, Z, rx, ry, rz) => { fx += X; fy += Y; fz += Z; tx += ry * Z - rz * Y; ty += rz * X - rx * Z; tz += rx * Y - ry * X; };

  // published state
  const mkW = i => ({ hub: new THREE.Vector3((i & 1 ? 1 : -1) * HT, restY, ZA[i >> 1]), steer: 0, spin: 0, omega: 0, susp: 0, suspV: 0, stop: 0, contact: false, cx: 0, cy: 0, cz: 0, load: 0, slip: 0, slipLat: 0, sink: 0, surf: 2, squash: 0, wet: 0, inWater: false });
  const state = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), vel: new THREE.Vector3(), ang: new THREE.Vector3(), speed: 0, wheels: Array.from({ length: NW }, (_, i) => mkW(i)), axleRoll: ZA.map(() => 0), steer: 0, throttle: 0, brake: 0, handbrake: false, rpm: tune.idle, load: 0, boost: 0, gear: 1, gearMode: 'auto', range: 'high', awd: true, lockF: false, lockR: false, engineOn: true, fuel: 1, damage: 0, temp: .35, waterDepth: 0,
    winch: { active: false, reeling: 0, tension: 0, anchor: new THREE.Vector3(), length: 0 }, airborne: false, upright: 1, speedLong: 0, pressure: 1, held: false, cargo: 0, belly: 0 };
  let ox = 0, oy = 0, oz = 0, oqx = 0, oqy = 0, oqz = 0, oqw = 1;   // previous substep pose for interpolation
  const input = { throttle: 0, brake: 0, steer: 0, handbrake: false, winchIn: false, winchOut: false };
  const upgrades = { tyres: 0, engine: 0, suspension: 0, winch: 0, lift: 0 };
  const listeners = {}, emit = (e, d) => { const l = listeners[e]; if (l) for (let i = 0; i < l.length; i++) l[i](d); };
  const evImpact = { mag: 0, x: 0, y: 0, z: 0 }; let impactCool = 0, acc = 0, bellyN = 0, restN = 0, logicT = 0;
  const speedLong = () => -(vx * m6 + vy * m7 + vz * m8);

  // ================================================================ mass and upgrades
  function mass() {
    const first = cx === undefined, c = spec.com, m = spec.mass, L = spec.cargoAt || [0, .52, 1.25]; let X, Y, Z; // the origin must stay put when the centre of mass moves
    if (!first) { X = px - (m0 * cx + m3 * cy + m6 * cz); Y = py - (m1 * cx + m4 * cy + m7 * cz); Z = pz - (m2 * cx + m5 * cy + m8 * cz); }
    M = m + cargo; ms = M - NA * mA; cx = (m * c[0] + cargo * L[0]) / M; cy = (m * (c[1] - tune.comDrop) + cargo * L[1]) / M; cz = (m * c[2] + cargo * L[2]) / M;
    const mu = m * cargo / M, dy = L[1] - c[1], dz = L[2] - c[2];
    Ix = spec.inertia[0] * .86 + mu * (dy * dy + dz * dz) + cargo * .25; Iy = spec.inertia[1] + mu * dz * dz + cargo * .4; Iz = spec.inertia[2] + mu * dy * dy + cargo * .3;
    if (!first) { px = X + m0 * cx + m3 * cy + m6 * cz; py = Y + m1 * cx + m4 * cy + m7 * cz; pz = Z + m2 * cx + m5 * cy + m8 * cz; }
  }
  function applyUpgrades() {
    const u = upgrades, s = u.suspension, k = 1 + .07 * s;
    restY = spec.restHubY - .045 * u.lift; bump = spec.bump + .015 * s; droop = spec.droop + .025 * s;
    kS = tune.springK * k; kS3 = tune.springProg; cB = tune.damperBump * (1 + .12 * s); cR = tune.damperRebound * (1 + .12 * s); arbF = tune.arbF * (1 - .1 * s); arbR = tune.arbR * (1 - .1 * s);
    tqMul = [1, 1.14, 1.28, 1.45][u.engine] || 1; gripMul = 1 + .04 * u.tyres; wk.tough = 1 + .10 * s; gripSoft = tune.softGrip * (1 + .06 * u.tyres); pullMax = tune.winchPull * (1 + .25 * u.winch); reelV = tune.winchSpeed * (1 + .2 * u.winch);
    const m = spec.mass - NA * mA, d = spec.com[2]; F0[0] = m * G * (ZA[0] + WB - d) / WB / 2; for (let a = 1; a < NA; a++) F0[a] = m * G * (d - ZA[0]) / WB / 2 / (NA - 1);
  }

  // ================================================================ kinematics
  function rot() {
    const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, a = qw * x2, b = qw * y2, c = qw * z2;
    m0 = 1 - yy - zz; m1 = xy + c; m2 = xz - b; m3 = xy - c; m4 = 1 - xx - zz; m5 = yz + a; m6 = xz + b; m7 = yz - a; m8 = 1 - xx - yy;
  }
  // wheel frames: hub position H, hub velocity HV, spin axis A (right), forward F, up U
  const HX = F4(), HY = F4(), HZ = F4(), HVX = F4(), HVY = F4(), HVZ = F4(), AX = F4(), AY = F4(), AZ = F4(), FX = F4(), FY = F4(), FZ = F4(), UX = F4(), UY = F4(), UZ = F4(), stA = F4();
  function wheelFrames() {
    const t = Math.tan(steer); stA[0] = Math.atan(t / (1 + t * HT / WBs)); stA[1] = Math.atan(t / (1 - t * HT / WBs)); // Ackermann; steer>0 = right turn, right wheel is the inner one
    if (!bike) { stA[0] += wk.toe[0]; stA[1] += wk.toe[1]; }                                                                  // bent steering arms
    if (rearSteer && NA === 2) { const r = -Math.atan(t * rearSteer * rs2); stA[2] = r; stA[3] = r; }                       // crab-free counter steer: only in low range and slow, blended in
    else if (rearSteer) { const k = t / WBs * (ZA[2] - ZA[1]) * rearSteer * (1 - smooth(7, 13, Math.abs(speedLong()))); stA[4] = -Math.atan(k / (1 + t * HT / WBs)); stA[5] = -Math.atan(k / (1 - t * HT / WBs)); } // the last axle follows the same circle; straight at speed
    for (let i = 0; i < NW; i++) {
      const a = i >> 1, s = i & 1 ? HT : -HT, sp = Math.sin(phi[a]), cp = Math.cos(phi[a]), lx = s * cp - cx, ly = restY + heave[a] + s * sp - cy, lz = ZA[a] - cz;
      const rx = m0 * lx + m3 * ly + m6 * lz, ry = m1 * lx + m4 * ly + m7 * lz, rz = m2 * lx + m5 * ly + m8 * lz; HX[i] = px + rx; HY[i] = py + ry; HZ[i] = pz + rz;
      const rvx = -s * sp * pv[a], rvy = hv[a] + s * cp * pv[a];
      HVX[i] = vx + wy * rz - wz * ry + m0 * rvx + m3 * rvy; HVY[i] = vy + wz * rx - wx * rz + m1 * rvx + m4 * rvy; HVZ[i] = vz + wx * ry - wy * rx + m2 * rvx + m5 * rvy;
      const cq = ind[a] ? 1 : cp, sq = ind[a] ? 0 : sp, ex = m0 * cq + m3 * sq, ey = m1 * cq + m4 * sq, ez = m2 * cq + m5 * sq, cs = Math.cos(stA[i]), sn = Math.sin(stA[i]);
      UX[i] = m3 * cq - m0 * sq; UY[i] = m4 * cq - m1 * sq; UZ[i] = m5 * cq - m2 * sq;
      AX[i] = ex * cs + m6 * sn; AY[i] = ey * cs + m7 * sn; AZ[i] = ez * cs + m8 * sn; FX[i] = -m6 * cs + ex * sn; FY[i] = -m7 * cs + ey * sn; FZ[i] = -m8 * cs + ez * sn;
    }
  }

  // ================================================================ terrain sampling
  const put = (k, x, z, h, f, mu, surf) => { PX[k] = x; PZ[k] = z; PH[k] = h; PF[k] = f < h ? f : h; PMu[k] = mu; PS[k] = surf; };
  function samplePatches() {
    patchAge = 0; moved = 0; patchCount++; ground.focus(px, pz, bogie ? 8 : 6);
    close.length = 0; trees.length = 0; stones.length = 0; const near = ground.near;
    for (let i = 0; i < near.length; i++) { const o = near[i], d = Math.hypot(o.x - px, o.z - pz) - o.br; if (d < (bogie ? 5 : 3.4)) (o.t === 4 ? trees : o.t === 5 ? stones : close).push(o); }
    // centre each patch where the wheel will be half-way through the patch's life
    const sp = Math.hypot(vx, vz), lead = sp > .2 ? Math.min(.006, .1 / sp) : 0, dx = vx * lead, dz = vz * lead;
    for (let i = 0; i < NW; i++) {
      const fl = Math.hypot(FX[i], FZ[i]) || 1, ex = FX[i] / fl, ez = FZ[i] / fl, reach = R0 * .9; wBlock[i] = 0; let hf = 0, hr = 0, hc = 0, fc = 0;
      for (let l = 0; l < 2; l++) {
        const w = l ? LW : -LW, b = (i * 2 + l) * NM, qx_ = HX[i] + AX[i] * w - UX[i] * reach + dx, qz_ = HZ[i] + AZ[i] * w - UZ[i] * reach + dz; let n = 0, ph = 0, pf = 0;
        ground.sample(qx_, qz_, S); const blocked = S.obj && S.h > HY[i] - .12; if (blocked) wBlock[i] = 1; const src = blocked ? terr : ground; // a tyre sliding sideways into a tall wall must not see the wall's top as ground
        for (let j = 0; j < NB; j++) {
          const a = A0 + j * SP, x = qx_ + ex * a, z = qz_ + ez * a; src.sample(x, z, S2);
          if (j > 0 && Math.abs(S2.h - ph) > .2 && n < NM - (NB - j) - 2) { // steep step: bisect, so that the edge does not move with the sample grid
            let lo = a - SP, hi = a, lh = ph, hh = S2.h; const mid = (S2.h + ph) / 2, up = S2.h > ph;
            for (let q = 0; q < 4; q++) { const c = (lo + hi) / 2; src.sample(qx_ + ex * c, qz_ + ez * c, S); if ((S.h > mid) === up) { hi = c; hh = S.h; } else { lo = c; lh = S.h; } }
            const softL = ph - pf, softH = S2.h - Math.min(S2.h, S2.firm);
            put(b + n++, qx_ + ex * lo, qz_ + ez * lo, lh, lh - softL, S2.mu, S2.surf); put(b + n++, qx_ + ex * hi, qz_ + ez * hi, hh, hh - softH, S2.mu, S2.surf);
          }
          put(b + n++, x, z, S2.h, S2.firm, S2.mu, S2.surf); ph = S2.h; pf = Math.min(S2.h, S2.firm);
          if (j === 0) hr += ph / 2; if (j === NB - 1) hf += ph / 2; if (j === 3 || j === 4) { hc += ph / 4; fc += pf / 4; }
        }
        PN[i * 2 + l] = n;
      }
      slope[i] = clamp((hf - hr) / (SP * (NB - 1)), -1.2, 1.2); hC[i] = hc; hbx[i] = ex; hbz[i] = ez;
      // undisturbed surface beside the track, slightly ahead: the reference for sinkage (rut berms form behind this point)
      const fwd = HVX[i] * ex + HVZ[i] * ez >= 0 ? 1 : -1, la = fwd * .42, ro = W * .5 + .17; let s = 0, wat = -1e9, wet = 0;
      for (let l = -1; l < 2; l += 2) { terr.sample(HX[i] - UX[i] * reach + AX[i] * ro * l + ex * la, HZ[i] - UZ[i] * reach + AZ[i] * ro * l + ez * la, S); s += Math.min(S.h, S.firm + .9) / 2; if (S.water > wat) wat = S.water; wet += S.wet / 2; }
      Vt[i] = s - slope[i] * la; zEntry[i] = Math.max(0, s - (fwd > 0 ? hf : hr)); wWater[i] = wat; wWet[i] = wet;
      if (hc - fc < .008 && Vt[i] - hc < .03) { V0[i] = hc; zk[i] = 0; } else if (V0[i] < fc - .5 || V0[i] > hc + 1.2) V0[i] = Math.max(Vt[i], hc);
    }
    for (let k = 0; k < nWall; k++) { // body points: only the ones close to the ground are refreshed every patch
      if (cSkip[k] > 0) { cSkip[k]--; continue; }
      pointPos(k); const e = Pr > .2 ? Pr * .8 : 0, X = P0 - cNx[k] * e, Z = P2 - cNz[k] * e; terr.sample(X, Z, S); cX[k] = X; cZ[k] = Z;   /* a big sphere touches where the slope faces it, not straight below */  cH[k] = S.h; cF[k] = Math.min(S.h, S.firm); cNx[k] = S.nx; cNy[k] = Math.max(.15, S.ny); cNz[k] = S.nz; cSurf[k] = S.surf;
      const gap = P1 - S.h; cSkip[k] = gap > 2.2 ? 5 : gap > 1.1 ? 2 : gap > .5 ? 1 : 0; if (k === nBody - 1) bodyWater = S.water;
    }
    boulders();
  }

  // Nearest one or two boulders to every body point, and the deepest spot on each tyre sidewall
  function boulders() {
    const n = stones.length; gD.fill(1e9); if (!n) return;
    for (let k = 0; k < nWall; k++) {
      const q = k * 2; pointPos(k); gP[k * 3] = P0; gP[k * 3 + 1] = P1; gP[k * 3 + 2] = P2;
      for (let j = 0; j < n; j++) { const o = stones[j], dx = P0 - o.x, dz = P2 - o.z, e = o.br + .4; if (dx * dx + dz * dz > e * e) continue; const d = stoneDist(o, P0, P1, P2, .3); if (d > .35) continue; let t = q; if (d < gD[q]) { gD[q + 1] = gD[q]; gX[q + 1] = gX[q]; gY[q + 1] = gY[q]; gZ[q + 1] = gZ[q]; } else if (d < gD[q + 1]) t = q + 1; else continue; gD[t] = d; gX[t] = SN[0]; gY[t] = SN[1]; gZ[t] = SN[2]; }
    }
    for (let i = 0; i < NW; i++) for (let j = 0; j < n; j++) {
      const o = stones[j], ex = HX[i] - o.x, ez = HZ[i] - o.z, e = o.br + R0 + .1; if (ex * ex + ez * ez > e * e || stoneDist(o, HX[i], HY[i], HZ[i], R0 + .15) > 1e8) continue;
      for (let side = 0; side < 2; side++) {
        const w = i * 2 + side, k = nWall + w, q = k * 2, sg = side ? 1 : -1; if (stoneDist(o, HX[i] + AX[i] * sg * wallE, HY[i] + AY[i] * sg * wallE, HZ[i] + AZ[i] * sg * wallE) > wallR + .1) continue;
        for (let m = 0; m < NWA; m++) { const c = WA[m][0] * wallR, u = WA[m][1] * wallR, x = HX[i] + AX[i] * sg * wallE + FX[i] * c + UX[i] * u, y = HY[i] + AY[i] * sg * wallE + FY[i] * c + UY[i] * u, z = HZ[i] + AZ[i] * sg * wallE + FZ[i] * c + UZ[i] * u, d = stoneDist(o, x, y, z, .15); if (d >= gD[q] || d > .15) continue;
          const lat = (SN[0] * AX[i] + SN[1] * AY[i] + SN[2] * AZ[i]) * sg; if (lat > (wBlock[i] ? .2 : -.35)) continue; gD[q] = d; gX[q] = SN[0]; gY[q] = SN[1]; gZ[q] = SN[2]; wallC[w] = c; wallS[w] = u; gP[k * 3] = x; gP[k * 3 + 1] = y; gP[k * 3 + 2] = z; }
      }
    }
  }

  // ================================================================ contact points on body, diffs and hubs
  let P0 = 0, P1 = 0, P2 = 0, Pr = 0, Pa = -1, Plx = 0, Ply = 0, Plz = 0; // scratch: world position, radius, axle index or -1, local offset from the centre of mass
  function pointPos(k) {
    if (k < nBody) { const p = BP[k]; Plx = p[0] - cx; Ply = p[1] - cy; Plz = p[2] - cz; Pr = p[3]; Pa = -1; }
    else if (k < nBody + NA) { Pa = k - nBody; Plx = -cx; Ply = restY + (ind[Pa] || bike ? 0 : heave[Pa]) - .01 + tune.portal - cy; Plz = ZA[Pa] - cz; Pr = tune.diffR; if (ind[Pa] || bike) Pa = -1; }   // differential housings
    else { let i = k - nCap, s = i & 1 ? 1 : -1, e = W * .5 - .12, c = 0, u = 0; Pr = .15; if (k >= nWall) { const w = k - nWall; i = w >> 1; s = w & 1 ? 1 : -1; e = wallE; Pr = .06; c = wallC[w]; u = wallS[w]; } Pa = i >> 1; P0 = HX[i] + AX[i] * s * e + FX[i] * c + UX[i] * u; P1 = HY[i] + AY[i] * s * e + FY[i] * c + UY[i] * u; P2 = HZ[i] + AZ[i] * s * e + FZ[i] * c + UZ[i] * u; const rx = P0 - px, ry = P1 - py, rz = P2 - pz; Plx = m0 * rx + m1 * ry + m2 * rz; Ply = m3 * rx + m4 * ry + m5 * rz; Plz = m6 * rx + m7 * ry + m8 * rz; return; }
    P0 = px + m0 * Plx + m3 * Ply + m6 * Plz; P1 = py + m1 * Plx + m4 * Ply + m7 * Plz; P2 = pz + m2 * Plx + m5 * Ply + m8 * Plz;
  }
  // World force at the current point. Points on an axle push the axle vertically and the chassis horizontally.
  function pointForce(X, Y, Z) {
    if (Pa < 0) { addF(X, Y, Z, P0 - px, P1 - py, P2 - pz); return; }
    const ly = m3 * X + m4 * Y + m5 * Z, lx = m0 * X + m1 * Y + m2 * Z; aF[Pa] += ly; aT[Pa] += (Plx + cx) * ly - (Ply + cy - restY - heave[Pa] - tune.panhard) * lx;
    addF(X - m3 * ly, Y - m4 * ly, Z - m5 * ly, P0 - px, P1 - py, P2 - pz);
  }
  // Penalty contact with bristle friction at the current point. N0 = elastic force, K = its stiffness, slot = bristle index
  function pointContact(k, slot, nx, ny, nz, N0, K, mu) {
    const rx = P0 - px, ry = P1 - py, rz = P2 - pz; let ux = vx + wy * rz - wz * ry, uy = vy + wz * rx - wx * rz, uz = vz + wx * ry - wy * rx;
    if (Pa >= 0) { const r = hv[Pa] + (Plx + cx) * pv[Pa]; ux += m3 * r; uy += m4 * r; uz += m5 * r; }
    const un = ux * nx + uy * ny + uz * nz, meff = Pa < 0 ? 420 * mE : mP, c = .75 * Math.sqrt(K * meff); let N = N0 * (1 - .7 * sat(un * 1.5)) - c * un;                 // crumpled metal does not spring back
    if (-un > 1.1 && cHit[k] <= 0) { impact(-un, P0, P1, P2, Pa < 0 ? 1 : .5); if (wk.mode) struck(k, -un, nx, ny, nz); } cHit[k] = .15;
    if (N <= 0) { bx[slot] = by[slot] = bz[slot] = 0; return 0; } if (N > 4e5) N = 4e5;
    const sX = ux - un * nx, sY = uy - un * ny, sZ = uz - un * nz; let X = bx[slot] + sX * DT, Y = by[slot] + sY * DT, Z = bz[slot] + sZ * DT; const d = X * nx + Y * ny + Z * nz; X -= d * nx; Y -= d * ny; Z -= d * nz;
    const kt = K * .5, ct = .5 * Math.sqrt(kt * meff); let tX = -kt * X - ct * sX, tY = -kt * Y - ct * sY, tZ = -kt * Z - ct * sZ; const t = Math.hypot(tX, tY, tZ), lim = mu * N;
    if (t > lim) { const s = lim / t; tX *= s; tY *= s; tZ *= s; const b = Math.hypot(X, Y, Z) * kt; if (b > lim) { const q = lim / b; X *= q; Y *= q; Z *= q; } }
    if (wk.mode && N > 8000 && Pa < 0 && k < nBody - 2) { toLocal(nx, ny, nz); wk.grind(k, N, Math.hypot(sX, sY, sZ), hp, hd, DT); if (wk.crush) { wk.crush = 0; crumple(k, .008); emit('scrape', { x: P0, y: P1, z: P2, N }); } }
    bx[slot] = X; by[slot] = Y; bz[slot] = Z; pointForce(nx * N + tX, ny * N + tY, nz * N + tZ); return N;
  }
  function impact(mag, x, y, z, w = 1) {
    if (impactCool > 0 && mag < evImpact.mag * 1.3) return; const e = mag * w - 2.2; if (e > 0) damage = Math.min(1, damage + tune.damageScale * .0045 * e * e);
    impactCool = .12; if (bike && mag * w > tune.crash) fall(); evImpact.mag = mag; evImpact.x = x; evImpact.y = y; evImpact.z = z; emit('impact', evImpact);
  }
  // damage: the current contact point and the push on it, in the vehicle frame
  function toLocal(nx, ny, nz) { hd[0] = m0 * nx + m1 * ny + m2 * nz; hd[1] = m3 * nx + m4 * ny + m5 * nz; hd[2] = m6 * nx + m7 * ny + m8 * nz; hp[0] = Plx + cx - hd[0] * Pr; hp[1] = Ply + cy - hd[1] * Pr; hp[2] = Plz + cz - hd[2] * Pr; }
  function crumple(k, d) { const p = BP[k], q = BP0[k]; for (let i = 0; i < 3; i++) p[i] = q[i] + clamp(p[i] + hd[i] * d - q[i], -.13, .13); }    // bent metal stays bent: the contact point moves in with it
  function struck(k, e, nx, ny, nz) {
    toLocal(nx, ny, nz); const B = spec.body; if (k >= nWall) { wk.wheelHit(k - nWall >> 1, e * .5, 1, false); return; } if (k >= nBody + NA) { const i = k - nBody - NA; wk.wheelHit(i, e * (.4 + Math.abs(hd[0])), 5, hd[2] > .5); return; }
    if (k >= nBody) { if (k === nBody) { const i = hd[0] > 0 ? 0 : 1; wk.wheelHit(i, e * .9, 0, true); } return; }
    const skid = k >= nBody - 2; wk.hit(e, hp, hd, skid ? 'skid' : hp[1] > B.roof - .35 ? 'roof' : hp[2] < B.front + .15 && hp[1] < B.bottom + .45 || hp[2] > B.rear - .25 && hp[1] < B.bottom + .5 ? 'bumper' : 'panel'); if (!skid && e > 1.6) crumple(k, .006 * (e - 1.1));
  }
  // 3D sphere vs solid augment: writes the normal and penetration to Q*
  let Qx = 0, Qy = 1, Qz = 0, Qp = 0;
  function sphereVs(o, x, y, z, r) {
    if (o.t === 1) { // ellipsoid
      const dx = x - o.x, dz = z - o.z, a = (dx * o.c - dz * o.s) / o.rx, b = (dx * o.s + dz * o.c) / o.rz, c = (y - o.y) / o.ry, k0 = Math.hypot(a, c, b); if (k0 > 3 || k0 < 1e-4) return false;
      const gx = a / o.rx, gy = c / o.ry, gz = b / o.rz, k1 = Math.hypot(gx, gy, gz), d = k0 * (k0 - 1) / k1; if (d > r) return false; Qp = r - d; Qx = (gx * o.c + gz * o.s) / k1; Qz = (-gx * o.s + gz * o.c) / k1; Qy = gy / k1; return true; }
    if (o.t === 2) { // capsule
      const ex = o.x1 - o.x0, ey = o.y1 - o.y0, ez = o.z1 - o.z0, t = clamp(((x - o.x0) * ex + (y - o.y0) * ey + (z - o.z0) * ez) / (ex * ex + ey * ey + ez * ez), 0, 1), dx = x - o.x0 - ex * t, dy = y - o.y0 - ey * t, dz = z - o.z0 - ez * t, d = Math.hypot(dx, dy, dz) || 1e-6;
      if (d > r + o.r) return false; Qp = r + o.r - d; Qx = dx / d; Qy = dy / d; Qz = dz / d; return true; }
    // box (top sheared by its pitch)
    const dx = x - o.x, dz = z - o.z, a = dx * o.c - dz * o.s, b = dx * o.s + dz * o.c, c = y - o.y + b * o.tp; let ea = a - clamp(a, -o.hx, o.hx), eb = b - clamp(b, -o.hz, o.hz), ec = c - clamp(c, -o.hy, o.hy); const d = Math.hypot(ea, eb, ec); if (d > r) return false;
    if (d > 1e-5) { Qp = r - d; ea /= d; eb /= d; ec /= d; } else { const pa = o.hx - Math.abs(a), pb = o.hz - Math.abs(b), pc = o.hy - c; ea = eb = ec = 0; if (pc <= pa && pc <= pb) { ec = 1; Qp = r + pc; } else if (pa < pb) { ea = a > 0 ? 1 : -1; Qp = r + pa; } else { eb = b > 0 ? 1 : -1; Qp = r + pb; } }
    Qx = ea * o.c + eb * o.s; Qz = -ea * o.s + eb * o.c; Qy = ec; return true;
  }

  // ================================================================ tyre
  // Radial compression integrated over one polyline segment: p = hub distance to the segment's line, t0..t1 = extent along it
  let segN = 0, segT = 0;
  function arc(p, t0, t1, R) {
    segN = segT = 0; if (p >= R) return; const tm = Math.sqrt(R * R - p * p), lo = t0 > -tm ? t0 : -tm, hi = t1 < tm ? t1 : tm; if (lo >= hi) return;
    const h0 = Math.sqrt(lo * lo + p * p), h1 = Math.sqrt(hi * hi + p * p), a = Math.atan2(hi, p) - Math.atan2(lo, p);
    segN = R * (hi / h1 - lo / h0) - p * a; segT = p * Math.log(h1 / h0) - R * (p / h0 - p / h1);
  }
  const plough = z => { z = z / (1 + 1.1 * z); return Math.pow(z, 1.1); }; // grows with depth, then the wall ahead of the tyre fails and it levels off
  const lineF = [0, 0], lineR = [0, 0], ftL = F4(), ReA = F4().fill(R0), rollT = F4();
  function tyre(i, kArc) {
    const a = i >> 1, hx = HX[i], hy = HY[i], hz = HZ[i], ax = AX[i], ay = AY[i], az = AZ[i], fX = FX[i], fY = FY[i], fZ = FZ[i], ux = UX[i], uy = UY[i], uz = UZ[i];
    Fz[i] = 0; squash[i] = 0; ftL[i] = 0; rollT[i] = 0; ReA[i] = R0; if (uy < .3) { sx[i] = sy[i] = 0; return; } // on its side: the hub-face spheres take over
    let Fa = 0, Fb = 0; const top = hy + .35, vS = V0[i] - zk[i], sl = slope[i], ex = hbx[i], ez = hbz[i], Rb = spec.rimR + .07;
    for (let l = 0; l < 2; l++) {
      const w = l ? LW : -LW, qx_ = hx + ax * w, qy_ = hy + ay * w, qz_ = hz + az * w, b = (i * 2 + l) * NM, n = PN[i * 2 + l]; let la = 0, lb = 0, sa = 0, sb = 0, rmin = R0;
      for (let j = 0; j < n; j++) {
        const k = b + j, f = PF[k]; let h = PH[k];
        if (h - f > .004) { const g = vS + sl * ((PX[k] - hx) * ex + (PZ[k] - hz) * ez); if (g < h) h = g; if (h < f) h = f; } // soft layer: the tyre stands on the surface it has pressed down
        if (h > top) h = top; const rx = PX[k] - qx_, ry = h - qy_, rz = PZ[k] - qz_, A = rx * fX + ry * fY + rz * fZ, B = rx * ux + ry * uy + rz * uz;
        if (j > 0) {
          const da = A - la, db = B - lb, len = Math.sqrt(da * da + db * db);
          if (len > 1e-6) {
            const ta = da / len, tb = db / len; let p = la * tb - lb * ta;           // > 0: hub is on the open side of the segment
            if (p < R0 && p > -.25) {
              if (p < .04) p = .04; const t0 = la * ta + lb * tb, t1 = A * ta + B * tb; arc(p, t0, t1, R0);
              if (segN > 0) { let N = segN, T = segT; if (p < Rb) { arc(p, t0, t1, Rb); N += segN * 7; T += segT * 7; } sa += -tb * N + ta * T; sb += ta * N + tb * T; const tc = clamp(0, t0, t1), rc = Math.sqrt(p * p + tc * tc); if (rc < rmin) rmin = rc; }
            }
          }
        }
        la = A; lb = B;
      }
      const m = kArc * .5; Fa += sa * m; Fb += sb * m; lineF[l] = Math.hypot(sa, sb) * m; lineR[l] = rmin;
    }
    let N = Math.hypot(Fa, Fb); if (N < 1) { sx[i] = sy[i] = 0; airT[i] += DT; vslip[i] = om[i] * R0; vlat[i] = 0; return; }
    // contact normal: resultant in the wheel plane, tilted sideways by the height difference of the two lines
    const na = Fa / N, nb = Fb / N, tilt = clamp((lineR[1] - lineR[0]) / (2 * LW), -.6, .6), nl = 1 / Math.sqrt(1 + tilt * tilt);
    const nx = (fX * na + ux * nb + ax * tilt) * nl, ny = (fY * na + uy * nb + ay * tilt) * nl, nz = (fZ * na + uz * nb + az * tilt) * nl, re = Math.min(lineR[0], lineR[1]), lw = LW * .8 * (lineF[1] - lineF[0]) / (lineF[0] + lineF[1]);
    const vX = HVX[i], vY = HVY[i], vZ = HVZ[i], vn = vX * nx + vY * ny + vZ * nz;
    if (airT[i] > .12 && vn < -1.5) impact(-vn * .55, hx, hy - re, hz, .35); airT[i] = 0;
    // rubber hysteresis grows with load, so hard landings do not bounce back
    N -= tune.tyreC * vn * (Math.min(1, N / 2500) + Math.min(N, 4e4) / 16000); if (N < 0) N = 0; if (N > 1.6e5) N = 1.6e5;
    // tangents: l = rolling direction, s = to the right
    let lx = ny * az - nz * ay, ly = nz * ax - nx * az, lz = nx * ay - ny * ax; const li = 1 / Math.hypot(lx, ly, lz); lx *= li; ly *= li; lz *= li; const sX = ly * nz - lz * ny, sY = lz * nx - lx * nz, sZ = lx * ny - ly * nx;
    const defl = R0 - re, Re = R0 - defl * .45, vl = vX * lx + vY * ly + vZ * lz, vs = vX * sX + vY * sY + vZ * sZ, slipV = vl - om[i] * Re;
    squash[i] = defl; Fz[i] = N; vslip[i] = -slipV; vlat[i] = vs;

    // surface under the contact point: nearest sample on the more loaded line
    const line = i * 2 + (lineF[1] > lineF[0] ? 1 : 0), kb = line * NM, ac = -na * R0 * .8; let bd = 9, kn = kb; for (let j = 0, n = PN[line]; j < n; j++) { const d = Math.abs((PX[kb + j] - hx + ux * R0 * .9) * ex + (PZ[kb + j] - hz + uz * R0 * .9) * ez - ac); if (d < bd) { bd = d; kn = kb + j; } }
    if (wk.mode === 1 && defl > R0 - Rb && vn < -1) wk.pinch(i, -vn, defl - (R0 - Rb), PS[kn], PH[kn] - PF[kn] > .05);
    const surf = PS[kn], sd = SURFACE[surf], depth = Math.max(0, V0[i] - PF[kn]), soft = (PH[kn] - PF[kn] > .004 || zk[i] > .004) && depth > .006; wSurf[i] = surf; let mu = PMu[kn] * gripMul * tune.gripAll * wk.mu[i];

    // ---- soft layer: pressure–sinkage, excavation, ploughing ----
    const av = Math.abs(vl), as = Math.abs(slipV); let drag = 0, wall = 0, slide = sd.slide;
    if (soft) {
      const wk = (1 - tune.wetSoft * sat(wWet[i])) / (1 + tune.deepSoft * depth * sat((150 - sd.bearing) / 80)), z = zk[i], L = Math.min(.62, 2 * Math.sqrt(2 * R0 * defl)) + z * .6, rem = Math.max(.001, depth - z), q = N / (W * L) * .001, bear = sd.bearing * wk * (.06 + Math.pow(z / .1, .8)) * (1 + .03 / rem), over = q / bear - 1;
      let dz = over > .04 ? Math.min(.6, tune.sinkRate * over) : 0;
      dz += tune.dig / sd.bearing * Math.min(as, 9) * Math.min(1, N / 5000) * smooth(.15, .9, as) * (.35 + .65 * Math.min(1, rem / .12)); // wheelspin excavates
      dz -= (z - Math.min(z, zEntry[i])) * av / Math.max(.25, L);                                                            // rolling onto fresh ground
      zk[i] = clamp(z + dz * DT, 0, Math.max(0, depth - .001)); V0[i] += sl * (vX * ex + vZ * ez) * DT + (Vt[i] - V0[i]) * Math.min(1, av * DT / .3);
      drag = tune.plough * (1 - tune.wetSoft * sat(wWet[i])) * sd.drag * Math.pow(sd.bearing / 70, .3) * (plough(z) - .8 * plough(Math.min(z, zEntry[i]))) * Math.min(1.5, .3 + .7 * N / 6700) + sd.drag * z * av * (tune.mire + tune.splash * av);
      const target = sd.bearing < 200 ? sat(1 - Math.abs(om[i]) * R0 / 9) : 0; clog[i] += (target - clog[i]) * DT * (target > clog[i] ? .5 : 1.4);  // lugs pack up, wheel speed flings them clean
      mu *= gripSoft * (1 - .16 * clog[i]) * (1 + .16 * (.5 - pressure)); const bite = Math.exp(-rem / .04); mu = lerp(mu, Math.max(mu, tune.firmGrip * gripMul), bite); slide = lerp(slide, .88, bite);   // lugs find the hard bottom
      if (i < 2) mu *= 1 + .16 * Math.min(1, Math.abs(steerV) / .8) * sat(z / .05);                                          // sawing at the wheel lets the side lugs bite
      wall = tune.rutWall * sd.bearing * 1000 * z * L * .5;
    } else { if (av > .3) clog[i] *= 1 - DT * .5; mu *= 1 + .14 * (.5 - pressure); zk[i] = 0; V0[i] = hC[i]; }

    // ---- shear force ----
    const ln = N / 6700, lf = Math.min(1.8, Math.sqrt(ln)); mu *= clamp(1 - tune.loadSens * (ln - 1), .72, 1.06);
    const sv = Math.hypot(slipV, vs), roll = Math.abs(om[i] * Re), kl = tune.kLong * lf * (soft ? .7 : 1), kt = tune.kLat * lf * (soft ? .8 : 1), cd = 5200 * tune.scrub * lf / (1 + 1.4 * roll);
    const lim = mu * (slide + (1 - slide) * Math.exp(-Math.max(0, sv - .12 * roll - .15) / (1 + .1 * roll))) * N + 1e-3;
    let X = (sx[i] + slipV * DT) / (1 + DT * roll / tune.relaxLong), Y = (sy[i] + vs * DT) / (1 + DT * roll / tune.relaxLat), fl = -kl * X - cd * slipV, fs = (-kt * Y - cd * vs) / tune.latGrip;
    const f = Math.hypot(fl, fs); if (f > lim) { fl *= lim / f; fs *= lim / f; } fs *= tune.latGrip; const bf = Math.hypot(kl * X, kt * Y); if (bf > lim) { X *= lim / bf; Y *= lim / bf; } sx[i] = X; sy[i] = Y;
    ftL[i] = fl; ReA[i] = Re; rollT[i] = sd.roll * (1 + av * av * .0012) * (soft ? 1 : lerp(1.6, .85, pressure)) * wk.rr[i] * N * Re;
    if (wall > 0) fs -= clamp(vs * 9000, -wall, wall); if (drag > 0) fl -= drag * clamp(vl / .06, -1, 1);
    let dX = 0, dY = 0, dZ = 0; const wt = clamp((wWater[i] - (hy - R0)) / (2 * R0), 0, 1); if (wt > 0) { const c = (95 * wt * Math.hypot(vX, vY, vZ) + 60 * wt) * kT; dX = -vX * c; dY = -vY * c * 1.5 + 9810 * .045 * wt * kT; dZ = -vZ * c; }
    const Tx = nx * N + lx * fl + sX * fs + dX, Ty = ny * N + ly * fl + sY * fs + dY, Tz = nz * N + lz * fl + sZ * fs + dZ;
    const kx = hx - (fX * na + ux * nb) * re + ax * lw, ky = hy - (fY * na + uy * nb) * re + ay * lw, kz = hz - (fZ * na + uz * nb) * re + az * lw; ctX[i] = kx; ctY[i] = ky; ctZ[i] = kz;
    // Split: the part along chassis-up loads the axle; the rest reaches the chassis through the links (sideways at the roll centre, fore/aft at the hub)
    const Lx = m0 * Tx + m1 * Ty + m2 * Tz, Ly = m3 * Tx + m4 * Ty + m5 * Tz, Lz = m6 * Tx + m7 * Ty + m8 * Tz, r1 = kx - px, r2 = ky - py, r3 = kz - pz, cxl = m0 * r1 + m1 * r2 + m2 * r3 + cx, cyl = m3 * r1 + m4 * r2 + m5 * r3 + cy, czl = m6 * r1 + m7 * r2 + m8 * r3, yA = restY + heave[a];
    aF[a] += Ly; aT[a] += cxl * Ly - (cyl - yA - tune.panhard) * Lx;
    lfx += Lx; lfz += Lz; ltx += (yA - cy) * Lz; lty += czl * Lx - ((i & 1 ? HT : -HT) - cx) * Lz; ltz -= (yA + tune.panhard - cy) * Lx;
    const jack = a ? -Lz * tune.antiSquat : Lz * tune.antiDive; lfy += jack; aF[a] -= jack; ltx -= (ZA[a] - cz) * jack;  // inclined links
  }

  // ================================================================ suspension
  function suspension() {
    const b = tune.springBase, kn = tune.damperKnee, loose = range === 'low' && Math.abs(speedLong()) < 8.3 ? tune.arbLow : 1;
    for (let a = 0; a < NA; a++) { const pair = bogie && a ? 3 - a : -1, ex = pair < 0 ? 0 : tune.bogieTravel, kr = a ? tune.springKR : 1, dr = a ? tune.dampR : 1, fr = tune.suspFriction * (a ? tune.suspFrictionR : 1);
      const sp = Math.sin(phi[a]), cp = Math.cos(phi[a]); let F = 0, T = 0;
      for (let s = -1; s < 2; s += 2) {
        let x = heave[a] + s * b * sp, v = hv[a] + s * b * cp * pv[a]; if (pair >= 0) { const xo = heave[pair] + s * b * Math.sin(phi[pair]), vo = hv[pair] + s * b * pv[pair]; x = (x + xo) / 2 + tune.bogieStiff * (x - xo) / 2; v = (v + vo) / 2 + .35 * (v - vo) / 2; } // the walking beam: one wheel's rise is the other's fall
        const bad = wk.shock[a * 2 + (s > 0 ? 1 : 0)], c = (v > 0 ? cB : cR) * dr * (bad ? .14 : 1), av = Math.abs(v); let f = F0[a] * (bad ? .80 : 1) + kS * kr * x + kS3 * x * x * x * (x > 0 ? 1 : .35); if (f < 0) f = 0; // coil may come loose at full droop
        f += (av < kn ? c * v : Math.sign(v) * c * (kn + (av - kn) * .5)) * (tune.cone && v > 0 ? 1 + tune.cone * smooth(.25, 1, x / bump) : 1) + fr * clamp(v / .02, -1, 1); F += f; T += s * b * f;
        const t = heave[a] + s * HT * sp, tv = hv[a] + s * HT * cp * pv[a], o = t - (bump + ex - .055), u = -t - (droop + ex - .015); let g = 0;
        if (o > 0) { g = tune.stopK * o + tune.stopK2 * o * o + (tv > 0 ? 7000 : 1500) * kU * tv; if (g < 0) g = 0; } else if (u > 0) { g = (-3e5 * u + 2500 * tv) * kU; if (g > 0) g = 0; }
        if (g > 0 && wk.mode === 1) wk.stop(a * 2 + (s > 0 ? 1 : 0), g, DT); stopF[a * 2 + (s > 0 ? 1 : 0)] = g; F += g; T += s * HT * g;
      }
      T += (a ? arbR : arbF) * loose * phi[a]; aF[a] -= F; aT[a] -= T; lfy += F; ltx -= (ZA[a] - cz) * F; ltz += T;
    }
  }

  // ================================================================ driveline
  const curve = (rpm, C) => { if (rpm <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (rpm <= C[i][0]) return lerp(C[i - 1][1], C[i][1], (rpm - C[i - 1][0]) / (C[i][0] - C[i - 1][0])); return C[C.length - 1][1]; };
  const engineTorque = (rpm, b) => tune.torque * tqMul * (tune.curve ? curve(rpm, tune.curve) : rpm < 1000 ? lerp(.72, .86, sat((rpm - 600) / 400)) : rpm < 1500 ? lerp(.86, 1, (rpm - 1000) / 500) : rpm < 2300 ? 1 : lerp(1, .74, sat((rpm - 2300) / 1400))) * (tune.na + (1 - tune.na) * b); // N·m at full pedal
  const gearRatio = g => (g < 0 ? tune.reverse : g === 0 ? 0 : tune.gears[g - 1]) * tune.final * (range === 'low' ? tune.low : 1);   // magnitude
  const iR = F2(), bImp = F4(), bT = F4(), om0 = F4(), abs = F4().fill(1);
  function driveline() {
    const g = gearRatio(gear), dir = gear < 0 ? -1 : 1, rpm = we * RPM, idle = tune.idle / RPM, I = tune.wheelI, Ie = tune.engineI, It = tune.turbineI, v = Math.abs(speedLong()); let t = thr * cutT;
    if (v > tune.topSpeed - 1.2) t *= sat((tune.topSpeed + .4 - v) / 1.6); if (limited > 0) { limited -= DT; t = 0; } else if (rpm > tune.redline) { limited = .05; t = 0; } if (shiftT > 0) { shiftT -= DT; t *= .35; }
    // engine
    const fric = tune.friction[0] + tune.friction[2] * we * we + we * tune.friction[1]; let Te;
    if (engineOn) {
      const full = engineTorque(rpm, boost) * (1 - .45 * smooth(.88, 1, temp)) * (1 - .35 * damage), gov = clamp((idle - we) * 9 + fric, 0, full * .9); // the idle governor doubles as anti-stall
      if (t > 0) { const want = tune.idle + 550 + t * (tune.redline - tune.idle); t = sat(t + .5 * sat(t * 5) * sat((want - rpm) / 900)) * sat(1 - (rpm - want) / 700); } // all-speed governor: the pedal asks for rpm as well as torque, so crawling is easy to meter
      Te = Math.max(gov, t * full); eload += (Te / Math.max(1, full) - eload) * DT * 14; Te -= fric + (thr < .02 && we > idle * 1.12 ? (we - idle) * tune.overrun : 0);                 // exhaust brake on the overrun
      const bt = Math.max(t, .02) * smooth(tune.spool[0], tune.spool[1], rpm); boost += (bt - boost) * DT * tune.lag * (bt > boost ? 1.4 + 2.6 * sat(rpm / 2600) : 5);
      fuel = Math.max(0, fuel - DT * tune.fuelScale / tune.tank * (.0009 + .0125 * eload * rpm / tune.redline) * fuelOn); if (fuel <= 0) stall('fuel'); if (tune.canStall && we < idle * .55) stall('load');
    } else { Te = -fric * 1.5; eload *= .98; boost *= .98; }
    // torque converter. wt = turbine speed in the engine's sense of rotation
    const wt = wd * dir; let Tp = 0, Tt = 0;
    if (g > 0) {
      const sr = we > 5 ? wt / we : 0, cap = sr < 1 ? (sr < 0 ? 1 : 1 - sr * sr * sr * sr) : -Math.min(3, sr * sr - 1) * .7; Tp = tune.converterK * (shiftT > 0 ? .45 : 1) * we * we * cap; Tt = Tp * (sr < .86 && cap > 0 ? tune.converterRatio - (tune.converterRatio - 1) * Math.max(0, sr) / .86 : 1);
      if (creepOff && cap > 0) { const c = .08 + .92 * sat(thr * 6); Tp *= c; Tt *= c; }
    }
    we = Math.max(0, we + (Te - Tp) / Ie * DT); wd += dir * Tt / It * DT;
    // brakes + rolling resistance, as impulse capacity per substep
    for (let i = 0; i < NW; i++) { om0[i] = om[i]; om[i] -= ftL[i] * ReA[i] / I * DT; bImp[i] = 0;
      abs[i] = clamp(abs[i] + (v > 2.5 && Fz[i] > 0 && vslip[i] * (speedLong() > 0 ? -1 : 1) > .22 * v + .3 ? -14 : 5) * DT, .12, 1);                                                  // off-road ABS: allows ~25 % slip, then lets off
      bT[i] = (Math.max(Math.max(brk, aid) * abs[i] * (i < 2 ? tune.brakeF * cutB : tune.brakeR), hold * tune.holdT) + (i > 1 && input.handbrake ? tune.handbrake : 0) + (Fz[i] > 0 ? rollT[i] : 12)) * DT; }
    if (input.handbrake && v < .5) { bT[0] += tune.brakeF * .7 * DT; bT[1] += tune.brakeF * .7 * DT; }                                                                   // parked: driveline brake holds the front too
    for (let a = 0; a < NA; a++) if (!(a ? lockR : lockF) && (a || awd) && thr > .1) { const l = a * 2, d = om[l] - om[l + 1], T = Math.min(tune.brakeLSD, Math.max(0, Math.abs(d) - .8) * 320) * DT; bT[d > 0 ? l : l + 1] += T; } // traction aid
    if (wk.broke) for (let i = 0; i < NW; i++) if (wk.shaft[i]) { const n = clamp(-om[i] * I, -bT[i], bT[i]); wr[i] = om[i] + n / I; bImp[i] = 0; om[i] = stub[i]; bT[i] = 4 * DT; }           // a snapped shaft: the differential turns a loose end, the wheel only rolls and brakes
    // rigid couplings, solved together: lock-up clutch, gear train, centre / front / rear lockers, brakes
    const lock = g > 0 && shiftT <= 0 && engineOn && ((gear > 2 && wt > idle * 1.45 && thr > .02) || (thr < .02 && wt > idle * 1.04)), lockCap = 850 * tqMul * DT, nR = NW - 2, nD = awd ? NW : nR, kDrv = 1 / (1 / It + g * g / (I * nD)), DL = 14000 * DT; let lk = 0, iF = 0, iC = 0, iB = 0; iR.fill(0);
    for (let k = 0; k < 5; k++) {
      if (lock) { const n = clamp(lk + (we - wd * dir) / (1 / Ie + 1 / It), -lockCap, lockCap), l = n - lk; lk = n; we -= l / Ie; wd += dir * l / It; }
      if (g > 0) { let sum = 0; for (let i = awd ? 0 : 2; i < NW; i++) sum += om[i]; const l = (wd - g * sum / nD) * kDrv, d = l * g / nD / I; wd -= l / It; for (let i = awd ? 0 : 2; i < NW; i++) om[i] += d; }
      if (bogie) { const n = clamp(iB + (om[2] + om[3] - om[4] - om[5]) * .25 * I, -DL * .5, DL * .5), l = (n - iB) / I; iB = n; om[2] -= l; om[3] -= l; om[4] += l; om[5] += l; } // through-shaft between the two rear axles
      if (awd) { let rear = 0; for (let i = 2; i < NW; i++) rear += om[i]; const q = 2 / nR, n = clamp(iC + ((om[0] + om[1]) / 2 - rear / nR) / (1 + q) * I, -(tune.fullTime && !cLock ? tune.centreLSD * DT : DL * .5), tune.fullTime && !cLock ? tune.centreLSD * DT : DL * .5), l = (n - iC) / I; iC = n; om[0] -= l; om[1] -= l; for (let i = 2; i < NW; i++) om[i] += l * q; }
      if (lockF) { const n = clamp(iF + (om[0] - om[1]) * .5 * I, -DL, DL), l = (n - iF) / I; iF = n; om[0] -= l; om[1] += l; }
      if (lockR) for (let a = 1; a < NA; a++) { const w = a * 2, n = clamp(iR[a] + (om[w] - om[w + 1]) * .5 * I, -DL, DL), l = (n - iR[a]) / I; iR[a] = n; om[w] -= l; om[w + 1] += l; }
      for (let i = 0; i < NW; i++) { const n = clamp(bImp[i] - om[i] * I, -bT[i], bT[i]); om[i] += (n - bImp[i]) / I; bImp[i] = n; }
    }
    if (g === 0) wd *= 1 - DT * 2;
    if (wk.broke) for (let i = 0; i < NW; i++) if (wk.shaft[i]) { stub[i] = clamp(om[i], -90, 90); om[i] = wr[i]; }
    // the reaction to drive and brake torque goes through the axle housings into the chassis (squat / dive)
    let prop = 0; drvF = 0; for (let i = 0; i < NW; i++) { const T = (om[i] - om0[i]) * I / DT + ftL[i] * ReA[i]; if (wk.mode === 1 && drv(i)) wk.load(i, T - bImp[i] / DT, DT, drv); ltx += T * Math.cos(stA[i]); prop += T; drvF += ftL[i]; spin[i] = (spin[i] + om[i] * DT) % 6.283185307179586; }
    // propshaft torque twists the axles against the frame; the engine rocks the body when it is blipped
    const tw = clamp(prop / tune.final * .22, -1200, 1200); aT[1] += tw * .5; aT[0] -= tw * .25; ltz += clamp((we - wePrev) / DT * Ie * 1.6, -350, 350) - tw * .25; wePrev = we;
  }
  function stall(why) { if (!engineOn) return; engineOn = false; crankT = 0; emit('stall', { reason: why }); }

  // ================================================================ body, trees, water, winch
  function body() {
    bellyN = restN = 0; const side = m4 < .5;
    for (let k = 0; k < nPt; k++) {
      if (k < 4 && bike && tune.popV && down <= 0 && m4 > .5) continue; /* pegs and bar ends clear the ground in a hard lean, he picks his foot up */ if (cHit[k] > 0) cHit[k] -= DT; const wall = k >= nWall, g0 = gD[k * 2], stone = g0 < .35, near = !wall && cSkip[k] === 0, cap = k >= nCap, belly = k >= nBody - 2 && !cap; if (near || stone || close.length && !wall) pointPos(k); else continue;
      if (near && (!cap || side)) {
        const g = -((P0 - cX[k]) * cNx[k] + (P2 - cZ[k]) * cNz[k]) / cNy[k], ps = (cH[k] + g - P1) * cNy[k] + Pr;
        if (ps > 0) {
          const sd = SURFACE[cSurf[k]], hard = Math.max(0, (cF[k] + g - P1) * cNy[k] + Pr), sft = ps - hard, ks = Math.min(3e5, sd.bearing * (sd.bearing < 100 ? tune.bellySoft : 1000)), n = pointContact(k, k * 4, cNx[k], cNy[k], cNz[k], ks * sft + tune.bodyK * hard + K3 * hard * hard, hard > 0 ? tune.bodyK : ks, tune.bodyMu * (hard > 0 ? 1 : sd.bearing < 200 ? .45 : .9));
          restN += n; if (belly) bellyN += n; if (sft > .02 && n > 0) { const c = 2600 * sd.drag * sft; pointForce(-vx * c, 0, -vz * c); }                                              // a hull dragged through mud
        } else bx[k * 4] = by[k * 4] = bz[k * 4] = 0;
      }
      if (close.length && !wall) {
        let best = 0, nx = 0, ny = 1, nz = 0; for (let j = 0; j < close.length; j++) if (sphereVs(close[j], P0, P1, P2, Pr) && Qp > best) { best = Qp; nx = Qx; ny = Qy; nz = Qz; }
        const s = k * 4 + 1; if (best > 0) { best = Math.min(best, .4); const n = pointContact(k, s, nx, ny, nz, tune.bodyK * best + K3 * best * best, tune.bodyK, tune.bodyMu); if (belly) bellyN += n; } else bx[s] = by[s] = bz[s] = 0;
      }
      if (stone) for (let j = 0; j < 2; j++) {
        const q = k * 2 + j, s = k * 4 + 2 + j; if (gD[q] > 1) { bx[s] = by[s] = bz[s] = 0; continue; }
        const d = Pr - gD[q] - (P0 - gP[k * 3]) * gX[q] - (P1 - gP[k * 3 + 1]) * gY[q] - (P2 - gP[k * 3 + 2]) * gZ[q]; if (d <= 0) { bx[s] = by[s] = bz[s] = 0; continue; }
        const p = Math.min(d, .4); if (wall) { pointContact(k, s, gX[q], gY[q], gZ[q], (1.4e5 * p + 1.6e6 * p * p) * kB, 1.4e5 * kB, .35); continue; } const n = pointContact(k, s, gX[q], gY[q], gZ[q], tune.bodyK * p + K3 * p * p, tune.bodyK, tune.bodyMu); restN += n; if (belly) bellyN += n;
      }
    }
  }
  // Upright cylinders (trunks, posts) against the body rectangle (k = -1) and the four tyres, in plan view
  function trunks() {
    const B = spec.body;
    for (let j = 0; j < trees.length; j++) {
      const o = trees[j]; if (o.dead) continue; let imp = 0, dx = 0, dz = 0;
      for (let k = -1; k < NW; k++) {
        let X, Y, Z, ax, az, ex, ez, hw, f0, f1; // rectangle: centre, right, forward, half width, extents along forward
        if (k < 0) { const n = Math.hypot(m6, m8); if (n < .3 || Math.abs(m4) < .3) continue; X = px - (m0 * cx + m3 * (cy - .25) + m6 * cz); Z = pz - (m2 * cx + m5 * (cy - .25) + m8 * cz); Y = py; ex = -m6 / n; ez = -m8 / n; hw = B.halfW * .97; f0 = -B.rear; f1 = -B.front; if (o.y + o.h < Y - .35 || o.y > Y + 1.3) continue; }
        else { if (UY[k] < .4) continue; X = HX[k]; Y = HY[k]; Z = HZ[k]; const n = Math.hypot(FX[k], FZ[k]) || 1; ex = FX[k] / n; ez = FZ[k] / n; hw = W * .5; f1 = R0 * .97; f0 = -f1; if (o.y + o.h < Y - .1 || o.y > Y + .3) continue; }
        ax = -ez; az = ex; const rx = o.x - X, rz = o.z - Z, u = rx * ax + rz * az, w = rx * ex + rz * ez, cu = clamp(u, -hw, hw), cw = clamp(w, f0, f1); let eu = u - cu, ew = w - cw, pen; const d = Math.hypot(eu, ew); if (d > o.r) continue;
        if (d > 1e-5) { pen = o.r - d; eu /= d; ew /= d; } else { const pu = hw - Math.abs(u), pw = Math.min(w - f0, f1 - w); eu = ew = 0; if (pu < pw) { eu = u > 0 ? 1 : -1; pen = pu + o.r; } else { ew = w - f0 < f1 - w ? -1 : 1; pen = pw + o.r; } }
        const nx = -(ax * eu + ex * ew), nz = -(az * eu + ez * ew), qx_ = X + ax * cu + ex * cw - px, qz_ = Z + az * cu + ez * cw - pz, qy_ = k < 0 ? clamp(o.y + .9 - py, -.5, .2) : Y - py;
        const uX = vx + wy * qz_ - wz * qy_, uZ = vz + wx * qy_ - wy * qx_, un = uX * nx + uZ * nz, N = Math.min(5e5, 1.1e6 * Math.min(pen, .35) - 26000 * un); if (N <= 0) continue;
        const tX = uX - un * nx, tZ = uZ - un * nz, mu = .35 * N / Math.max(.15, Math.hypot(tX, tZ)), solid = Math.min(1, o.strength / 6000);
        if (-un > 1 && !treeImp.has(o)) impact(-un * Math.min(1, o.strength / 2500 + .15), qx_ + px, qy_ + py, qz_ + pz, solid); if (wk.mode && -un > 1 && o.strength > 900 && !treeImp.has(o)) { const e = -un * Math.min(1, o.strength / 6000); if (k >= 0) wk.wheelHit(k, e, 0, true); else { rot(); Plx = m0 * qx_ + m1 * qy_ + m2 * qz_; Ply = m3 * qx_ + m4 * qy_ + m5 * qz_; Plz = m6 * qx_ + m7 * qy_ + m8 * qz_; Pr = 0; toLocal(nx, 0, nz); wk.hit(e, hp, hd, 'panel'); } }
        addF(nx * N - tX * mu, 0, nz * N - tZ * mu, qx_, qy_, qz_); imp += N * DT; dx -= nx; dz -= nz;
      }
      // breakage: impulse collected over a sliding ~0.16 s window
      if (imp > 0) { const s = (treeImp.get(o) || 0) * (1 - DT / .16) + imp; treeImp.set(o, s); if (s > o.strength) { const l = Math.hypot(dx, dz) || 1, e = { obj: o, dx: dx / l, dz: dz / l }; o.dead = true; treeImp.delete(o); trees.splice(j--, 1); if (o.onBreak) o.onBreak(o, e.dx, e.dz); emit('break', e); } } else if (treeImp.has(o)) treeImp.delete(o);
    }
  }
  function water() {
    waterDepth = 0; let w = bodyWater; for (let i = 0; i < NW; i++) if (wWater[i] > w) w = wWater[i]; if (w < py - 6) { floodT = 0; return; } const B = spec.body, area = (B.rear - B.front) * B.halfW * 2 / 6, wl = spec.ride ? (B.rear - B.front) / 4.5 : 1, kW = light ? clamp(area / 1.3, .12, 1) : 1;
    for (let a = -1; a < 2; a++) for (let s = -1; s < 2; s += 2) { // six hull columns; the body leaks, so only part of its volume floats it
      const lx = s * B.halfW * .6 - cx, ly = B.bottom - cy, lz = a * (bogie ? 2.2 : 1.45) * wl - cz, rx = m0 * lx + m3 * ly + m6 * lz, ry = m1 * lx + m4 * ly + m7 * lz, rz = m2 * lx + m5 * ly + m8 * lz, d = clamp((w - py - ry) / Math.max(.35, Math.abs(m4)), 0, 1.35); if (d <= 0) continue; if (d > waterDepth) waterDepth = d;
      const ux = vx + wy * rz - wz * ry, uy = vy + wz * rx - wx * rz, uz = vz + wx * ry - wy * rx, sp = Math.hypot(ux, uy, uz), cf = (ux * m6 + uy * m7 + uz * m8) * 150 * kW * d * (sp + .4), cs = (ux * m0 + uy * m1 + uz * m2) * 420 * kW * d * (sp + .5), cu = (ux * m3 + uy * m4 + uz * m5) * 900 * kW * Math.min(1, d * 2) * (sp + .8);
      addF(-m6 * cf - m0 * cs - m3 * cu, 9810 * area * d * .165 - m7 * cf - m1 * cs - m4 * cu, -m8 * cf - m2 * cs - m5 * cu, rx, ry + d * .5, rz);
    }
    if (w > intakeY() && engineOn) { floodT += DT; if (floodT > .7) { damage = Math.min(1, damage + .12 * tune.damageScale); floodT = 0; stall('water'); } } else if (m4 > 0) floodT = Math.max(0, floodT - DT);
  }
  const intakeY = () => { const s = spec.snorkel; return py + m1 * (s[0] - cx) + m4 * (s[1] - cy) + m7 * (s[2] - cz); };
  function winchForce() {
    if (!winch.active) { winch.T = 0; winch.reel = 0; return; } const l = spec.winchMount, lx = l[0] - cx, ly = l[1] - cy, lz = l[2] - cz, rx = m0 * lx + m3 * ly + m6 * lz, ry = m1 * lx + m4 * ly + m7 * lz, rz = m2 * lx + m5 * ly + m8 * lz, dx = winch.ax - px - rx, dy = winch.ay - py - ry, dz = winch.az - pz - rz, D = Math.hypot(dx, dy, dz) || 1e-6;
    const ux = vx + wy * rz - wz * ry, uy = vy + wz * rx - wx * rz, uz = vz + wx * ry - wy * rx, rate = -(ux * dx + uy * dy + uz * dz) / D, dir = (input.winchIn ? 1 : 0) - (input.winchOut ? 1 : 0); let T = D > winch.len ? Math.max(0, tune.winchK * (D - winch.len) + 9000 * rate) : 0;
    const load = T / pullMax; if (dir > 0 && D > 1.1) { winch.reel += (reelV * clamp(1.02 - load * load * .75, 0, 1) - winch.reel) * DT * 5; if (load > 1) winch.reel = 0; } else if (dir < 0) winch.reel += (-reelV * 1.6 - winch.reel) * DT * 5; else winch.reel *= 1 - DT * 14;
    winch.len = Math.max(.6, winch.len - winch.reel * DT); if (dir > 0 && winch.len > D + .02) winch.len = Math.max(D, winch.len - 2.5 * DT);   // slack is taken up quickly
    if (load > 1.08) winch.len += Math.min(.8, (load - 1.08) * 6) * DT;                                                                          // the drum brake slips
    if (load > 2.1) { winch.active = false; emit('winchSnap', { x: px + rx, y: py + ry, z: pz + rz, tension: T }); T = 0; }                        // shock load: gone
    winch.T = T; if (T > 0) addF(dx * T / D, dy * T / D, dz * T / D, rx, ry, rz);
  }
  // ================================================================ trailer: the ball hitch joins two bodies inside the same step
  let trl = null; const ballL = [0, 0, 0], ballW = new THREE.Vector3(); // ball in truck coordinates: behind the receiver, at the trailer's coupler height
  function seatBall() { const h = spec.hitch || [0, 0, spec.body.rear + .06]; ballL[0] = 0; ballL[1] = trl.spec.ballH - (R0 - .034 - restY); ballL[2] = h[2] + .22; }
  function ballPos() { const x = ballL[0] - cx, y = ballL[1] - cy, z = ballL[2] - cz; return ballW.set(px + m0 * x + m3 * y + m6 * z, py + m1 * x + m4 * y + m7 * z, pz + m2 * x + m5 * y + m8 * z); }
  function tow() {
    if (!trl) return; ballPos(); const rx = ballW.x - px, ry = ballW.y - py, rz = ballW.z - pz, n = Math.hypot(m6, m8) || 1; trl.truckYawRate = wy;
    const h = trl.sub(DT, ballW.x, ballW.y, ballW.z, vx + wy * rz - wz * ry, vy + wz * rx - wx * rz, vz + wx * ry - wy * rx, -m6 / n, -m8 / n, Math.max(brk, aid, hold > .5 ? 1 : 0, input.handbrake ? 1 : 0)); if (trl.coupled) { addF(h.x, h.y, h.z, rx, ry, rz); ty += h.ty; }
  }
  // backing up with a trailer: the wheel says where the trailer's tail should go, and the truck steers so that it gets there
  function reverseSteer(want, lim) { const th = trl.state.angle, goal = clamp(want, -1, 1) * .55, t = WBs * (Math.sin(clamp(th, -1.2, 1.2)) / 4.45 + .75 * (th - goal)); return clamp(Math.atan(t), -lim, lim); }
  const winchPull = () => winch.active && (input.winchIn || input.winchOut);

  // ================================================================ the rider: balance on two wheels, body weight in the air
  // He leans the machine so that gravity and the turn cancel out. All of it is a torque on the chassis; grip still decides where the bike goes.
  function rider(sp) {
    const Wx = m0 * wx + m1 * wy + m2 * wz, Wz = m6 * wx + m7 * wy + m8 * wz, v = speedLong(), fr = Fz[0] + Fz[1] > 40, re = Fz[2] + Fz[3] > 40; airR = fr || re ? 0 : airR + DT;
    if (bike) {
      const roll = Math.asin(clamp(m1, -1, 1)), hs = Math.hypot(vx, vz); let want = 0; vRef = down > 0 || lift > 0 ? hs : vRef + (hs - vRef) * Math.min(1, DT * 10); if (tune.crashStop && vRef - hs > tune.crashStop) fall();
      if (down <= 0) {
        gLat += (v * wy / G - gLat) * Math.min(1, DT * 7); const k = Math.tan(steer - cast) / WB * v * v / G, g = gLat, mu = Math.max(.12, tune.gripAll * gripMul * .9 * Math.min(PMu[NM * 4 + 3] || .7, 1.1)), lim = Math.min(tune.leanMax, Math.atan(mu * 1.1)); want = airR > .05 ? (tune.whip ? wh * .62 : leanT * .6) : clamp(-Math.atan(.75 * k - .25 * g), -lim, lim);
        const rate = clamp((want - leanT) * 9, -tune.leanRate, tune.leanRate); leanT += rate * DT; const w = tune.balance * (airR > .05 ? .6 : 1), A = lift > 0 ? 1 - lift * .75 : 1, hh = Math.max(.3, cy - restY + R0), J = Iz + (tune.popV ? M * hh * hh * sat((Fz[0] + Fz[1] + Fz[2] + Fz[3]) / (M * G * .8)) : airR > .05 ? 0 : M * hh * hh); ltz -= A * J * (w * w * clamp(roll - leanT, -.5, .5) + 1.8 * w * (Wz - rate * (1 - lift))); if (lift > 0) lift = Math.max(0, lift - DT / 1.1);
        offT = tune.popV && m4 < .4 && (fr || re || sp < 2) ? offT + DT : 0; if (Math.abs(roll) > 1.12 && lift <= 0 || offT > .5) fall();
      } else if (sp < 1.4 && (downT += DT) > (Math.max(input.throttle, input.brake) > .1 ? .7 : 1.8)) { down = 0; lift = 1; leanT = roll; hold = 1; if (m4 < .55) stand = 1; }
    }
    if (tune.popV) moto(v, fr, re);
    // pitch: angle over the ground between the two wheels
    const nose = Math.asin(clamp(-m7, -1, 1)), gnd = Math.atan2(hC[0] + hC[1] - hC[2] - hC[3], 2 * WB), over = nose - gnd;
    if (airR > .06) { cutT = cutB = 1; if (tune.airTrim && down <= 0) { const path = Math.atan2(vy, Math.max(3, Math.abs(v))), aim = lerp(clamp(path * .75, -.6, .5) + tune.airReach * ((input.throttle || 0) - (input.brake || 0)), landA, landW); ltx += Ix * (tune.airTrim * clamp(aim - nose, -.6, .6) - 1.7 * Math.sqrt(tune.airTrim) * Wx); if (tune.whip) { const side = Math.atan2(vx * m0 + vy * m1 + vz * m2, Math.max(4, Math.abs(v))), Wy = m3 * wx + m4 * wy + m5 * wz; lty += Iy * (26 * clamp(-side - wh * tune.whip, -1, 1) - 8 * Wy); } else lty -= Iy * 1.5 * (m3 * wx + m4 * wy + m5 * wz); if (!bike) ltz -= Iz * (tune.airTrim * .7 * clamp(Math.asin(clamp(m1, -1, 1)), -.6, .6) + 1.4 * Math.sqrt(tune.airTrim) * Wz); } }
    else if (tune.airTrim) { if (tune.level && down <= 0) { slopeS += (gnd - slopeS) * Math.min(1, DT * 9); const soft = 1 - .75 * sat(over * 5) * (input.throttle || 0); ltx += Ix * (tune.level * soft * smooth(3, 9, Math.abs(v)) * clamp(slopeS - nose, -.35, .35) - 1.5 * Math.sqrt(tune.level) * soft * smooth(2, 7, Math.abs(v)) * (Wx - m1 * wy)); }
      const up = over + Wx * .22, k = tune.wheelie, b = tune.stoppie; cutT = !fr ? clamp(1 - (up - k) * 6, 0, 1) : 1; cutB = !re ? clamp(1 - (-up - b) * 6, 0, 1) : 1;
      if (tune.slipMax) { const sl = Math.max(Fz[2] > 1 ? vslip[2] : 0, Fz[3] > 1 ? vslip[3] : 0) - tune.slipMax * (1 + .06 * Math.abs(v)) - 70 * Math.max(zk[2], zk[3]); rollOff += (sat(sl / (1.5 + tune.slipMax)) - rollOff) * Math.min(1, DT * 14); cutT *= 1 - .92 * rollOff; }
      if (tune.yawHelp && down <= 0 && fr | re) { const Wy = m3 * wx + m4 * wy + m5 * wz, w0 = -v * Math.tan(steer - cast) / WB, v0_ = Math.abs(v), k = tune.yawHelp * (bike ? smooth(.1, 1.5, Math.abs(v)) : smooth(1, 5, Math.abs(v))) * (hC && PMu[NM * 4 + 3] < .35 ? .5 : 1); lty -= Iy * k * clamp(Wy - (tune.popV ? w0 * m4 * (1 + .22 * (input.throttle || 0) * Math.abs(input.steer || 0) * smooth(5, 12, v0_)) : w0), -2.5, 2.5); } if (!fr && up > k) ltx -= Ix * 22 * Math.min(1, up - k) + Ix * 3 * Math.max(0, Wx); if (!re && -up > b) ltx += Ix * 30 * Math.min(1, -up - b) + Ix * 3 * Math.max(0, -Wx); }
  }
  // Motocross: hold to load the springs, let go at the lip to be thrown off it. In the air he hangs a little longer, steers the tail out and lines the wheels up with the landing.
  function moto(v, fr, re) {
    const g = fr || re, holdP = !!input.preload && down <= 0; if (g) { airC = 0; slopeS ||= 0; } else airC += DT;
    if (holdP && g && pop <= 0) { pl = Math.min(1, pl + DT / .32); lfy -= M * G * .85 * pl; } else if (pl > 0) { if (pl > .15 && airC < .16) { pop = .09; popF = M * tune.popV * pl / .09; } pl = 0; }
    if (pop > 0) { pop -= DT; const k = popF; fx += m3 * k * .35; fy += (.35 * m4 + .65) * k; fz += m5 * k * .35; }
    if (airR <= .06) { landW = 0; wh = 0; landT = 9; airN = 0;
      if (tune.carve && g && down <= 0 && v > 3) { // the tyres carve instead of scrubbing: part of a slide is turned back into forward speed, and the tail never comes all the way round
        const vl = vx * m0 + vy * m1 + vz * m2, k = tune.carve * smooth(3, 8, v) * (input.handbrake ? .3 : 1), f = clamp(-vl * 5, -k * G, k * G) * M, push = Math.min(Math.abs(f * vl) / v, .5 * M * G); fx += m0 * f - m6 * push; fz += m2 * f - m8 * push; const b = Math.atan2(vl, v), ex = b - clamp(b, -.45, .45); if (ex) lty -= Iy * (70 * ex + 5 * (m3 * wx + m4 * wy + m5 * wz) * sat(Math.abs(ex) * 6)); }
      return; }
    if (airN++ % 12 === 0) { // where and when he comes down, and how that ground is tilted along his path
      const hs = Math.hypot(vx, vz), gy = G * (1 - tune.float), h0 = py - (cy - restY + R0); let t = .02; for (let i = 0; i < 24; i++) { terr.sample(px + vx * t, pz + vz * t, S2); if (h0 + vy * t - .5 * gy * t * t <= S2.h) break; t += t < .5 ? .05 : .12; } landT = t;
      const nx = -m6, nz = -m8, n = Math.hypot(nx, nz) || 1, X = px + vx * t, Z = pz + vz * t, l = WB * .6; terr.sample(X + nx / n * l, Z + nz / n * l, S2); const a = S2.h; terr.sample(X - nx / n * l, Z - nz / n * l, S2); landA = clamp(Math.atan2(a - S2.h, 2 * l), -.75, .6); vn = -vy + hs * Math.tan(landA) * (v < 0 ? -1 : 1); }
    else landT -= DT;
    landW = 1 - smooth(.18, .62, landT); wh += (clamp(-(input.steer || 0), -1, 1) * (1 - landW) * smooth(.06, .3, airR) - wh) * Math.min(1, DT * 7);
    fy += M * G * tune.float * (vy < 2 ? 1 : .5);
    if (tune.cushion && landT < .30 && down <= 0) { const ex = vn + G * landT - tune.cushion; if (ex > 0) fy += M * Math.min(90, ex / Math.max(.05, landT)); }
  }
  let offT = 0, pl = 0, pop = 0, popF = 0, airC = 9, airN = 0, landT = 9, landA = 0, landW = 0, vn = 0, wh = 0, slopeS = 0;
  let airR = 0, stand = 0, rollOff = 0, cast = 0, gLat = 0, vRef = 0;
  // the front wheel trails its steering axis, so it turns into a slide on its own
  function castor() { const l = speedLong(), y = vx * m0 + vy * m1 + vz * m2; cast += ((l > 2 ? clamp(Math.atan2(y, l), -.6, .6) * tune.caster * smooth(2, 5, l) : 0) - cast) * Math.min(1, DT * 30); return cast; }
  function fall() { if (down > 0) return; down = 1; downT = 0; lift = 0; cutT = 0; cutB = 1; emit('fall', { x: px, y: py, z: pz }); }

  // ================================================================ one 480 Hz step
  function substep() {
    ox = px; oy = py; oz = pz; oqx = qx; oqy = qy; oqz = qz; oqw = qw; rot(); wheelFrames();
    const sp = Math.sqrt(vx * vx + vy * vy + vz * vz); moved += sp * DT; if (++patchAge >= 8 || moved > Math.max(.10, sp * .012)) samplePatches();
    fx = fy = fz = tx = ty = tz = lfx = lfy = lfz = ltx = lty = ltz = 0; aF.fill(0); aT.fill(0);
    const kp = tune.tyreK * lerp(.52, 1.48, pressure); for (let i = 0; i < NW; i++) tyre(i, kp * wk.kt[i]);
    suspension(); if (bike) for (let a = 0; a < NA; a++) { ltz += aT[a]; aT[a] = 0; } driveline(); body(); if (bike || tune.airTrim) rider(sp); if (trees.length) trunks(); water(); winchForce(); tow(); if (exOn) external();
    const ad = -.6 * tune.aeroCdA * sp; fx += vx * ad; fy += vy * ad; fz += vz * ad;
    // chassis: world -> local, anisotropic mass (the axles ride along in X/Z only)
    const ax = (m0 * fx + m1 * fy + m2 * fz + lfx) / M, ay = (m3 * fx + m4 * fy + m5 * fz + lfy) / ms, az = (m6 * fx + m7 * fy + m8 * fz + lfz) / M;
    const Wx = m0 * wx + m1 * wy + m2 * wz, Wy = m3 * wx + m4 * wy + m5 * wz, Wz = m6 * wx + m7 * wy + m8 * wz;
    const al = (m0 * tx + m1 * ty + m2 * tz + ltx - (Iz - Iy) * Wy * Wz) / Ix, am = (m3 * tx + m4 * ty + m5 * tz + lty - (Ix - Iz) * Wz * Wx) / Iy, an = (m6 * tx + m7 * ty + m8 * tz + ltz - (Iy - Ix) * Wx * Wy) / Iz;
    vx += (m0 * ax + m3 * ay + m6 * az) * DT; vy += (m1 * ax + m4 * ay + m7 * az - G) * DT; vz += (m2 * ax + m5 * ay + m8 * az) * DT;
    wx += (m0 * al + m3 * am + m6 * an) * DT; wy += (m1 * al + m4 * am + m7 * an) * DT; wz += (m2 * al + m5 * am + m8 * an) * DT;
    for (let a = 0; a < NA; a++) { // axles, relative to the chassis (gravity cancels: both fall alike)
      hv[a] = clamp(hv[a] + (aF[a] / mA - (ay - al * (ZA[a] - cz))) * DT, -12, 12); pv[a] = clamp(pv[a] + (aT[a] / IA - an) * DT, -14, 14); heave[a] = clamp(heave[a] + hv[a] * DT, -droop - .12 - (bogie ? tune.bogieTravel : 0), bump + .16 + (bogie ? tune.bogieTravel : 0)); phi[a] = clamp(phi[a] + pv[a] * DT, -.5, .5); if (bike) phi[a] = pv[a] = 0; }
    if (restN > 0 && sumOf(Fz) < 100) { const k = 1 - 1.6 * DT; wx *= k; wy *= k; wz *= k; } // lying on its body: rocking dies out
    const v2 = vx * vx + vy * vy + vz * vz; if (v2 > 5625) { const s = 75 / Math.sqrt(v2); vx *= s; vy *= s; vz *= s; } const w2 = wx * wx + wy * wy + wz * wz; if (w2 > 100) { const s = 10 / Math.sqrt(w2); wx *= s; wy *= s; wz *= s; }
    px += vx * DT; py += vy * DT; pz += vz * DT; const h = DT * .5, a = qx, b = qy, c = qz, d = qw; qx += h * (wx * d + wy * c - wz * b); qy += h * (wy * d + wz * a - wx * c); qz += h * (wz * d + wx * b - wy * a); qw -= h * (wx * a + wy * b + wz * c); const n = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw); qx *= n; qy *= n; qz *= n; qw *= n;
    // steering: speed-sensitive lock and rate, slower against scrub at standstill, eases in at the end of its travel
    const v = Math.abs(speedLong()), lim = Math.min(spec.steerMax, Math.atan(WB * tune.latLimit / Math.max(1, v * v)) + (tune.steerMin ?? .035)), target = trl && trl.coupled && gear < 0 && input.assist !== false ? reverseSteer(input.steer || 0, lim) : clamp(input.steer || 0, -1, 1) * lim + (tune.caster ? castor(v) : 0), back = Math.abs(target) < Math.abs(steer) || target * steer < 0, rate = (back || tune.caster && Math.abs(cast) > .03 ? tune.steerReturn : tune.steerRate) * (v < .4 && !back ? .68 : 1) / (1 + v * .035);
    steerV += (clamp((target - steer) * 9, -rate, rate) - steerV) * Math.min(1, DT * 22); steer = clamp(steer + steerV * DT, -spec.steerMax, spec.steerMax);
  }

  // ================================================================ a second truck in the same 480 Hz loop: recovery strap, winch line and bumping
  const ex = new Float64Array(6); let exOn = false;                                                           // force and torque about the centre of mass, from the other body
  function external() { fx += ex[0]; fy += ex[1]; fz += ex[2]; tx += ex[3]; ty += ex[4]; tz += ex[5]; ex.fill(0); if (bog > 0) { const s = Math.hypot(vx, vz), k = bogF * bog / (s + .06); fx -= vx * k; fz -= vz * k; bog = Math.max(0, bog - s * DT / 6); } }
  const body_ = { // what the other truck may touch
    at(l, o) { rot(); const x = l[0] - cx, y = l[1] - cy, z = l[2] - cz, rx = m0 * x + m3 * y + m6 * z, ry = m1 * x + m4 * y + m7 * z, rz = m2 * x + m5 * y + m8 * z; o[0] = px + rx; o[1] = py + ry; o[2] = pz + rz; o[3] = vx + wy * rz - wz * ry; o[4] = vy + wz * rx - wx * rz; o[5] = vz + wx * ry - wy * rx; return o; },
    push(X, Y, Z, x, y, z) { const rx = x - px, ry = y - py, rz = z - pz; ex[0] += X; ex[1] += Y; ex[2] += Z; ex[3] += ry * Z - rz * Y; ex[4] += rz * X - rx * Z; ex[5] += rx * Y - ry * X; exOn = true; },
    tick, finish(dt, k) { save(); ruts(dt); publish(k); }, spec, get mass() { return M; }, get x() { return px; }, get y() { return py; }, get z() { return pz; },
  };
  const A6 = new Float64Array(6), B6 = new Float64Array(6), rings = s => { const B = s.body, r = B.halfW, L = B.rear - B.front, n = Math.max(3, Math.round(L / (r * 1.5))), y = (B.bottom + B.hood) / 2; return Array.from({ length: n }, (_, i) => [0, y, B.front + r + (L - 2 * r) * i / (n - 1), r]); };
  function link() {
    const o = peer.body, st = peer.strap; if (!peer.rA) { peer.rA = rings(spec); peer.rB = rings(o.spec); }
    if (st) { // elastic strap: only pulls
      body_.at(st.a, A6); o.at(st.b, B6); const dx = B6[0] - A6[0], dy = B6[1] - A6[1], dz = B6[2] - A6[2], D = Math.hypot(dx, dy, dz) || 1e-6, rate = ((B6[3] - A6[3]) * dx + (B6[4] - A6[4]) * dy + (B6[5] - A6[5]) * dz) / D, T = D > st.len ? Math.min(150000, Math.max(0, st.k * (D - st.len) + st.c * rate)) : 0; st.T = T; st.D = D;
      if (T > 0) { const k = T / D, g = k * (st.gain || 1); body_.push(dx * k, dy * k, dz * k, A6[0], A6[1], A6[2]); o.push(-dx * g, -dy * g, -dz * g, B6[0], B6[1], B6[2]); }
    }
    if (winch.active && winch.obj === peer) { // the winch is hooked to the other truck: the hook moves with it and feels the same pull
      o.at(peer.winchAt, B6); winch.ax = B6[0]; winch.ay = B6[1]; winch.az = B6[2]; if (winch.T > 0) { const l = spec.winchMount; body_.at(l, A6); const dx = A6[0] - B6[0], dy = A6[1] - B6[1], dz = A6[2] - B6[2], D = Math.hypot(dx, dy, dz) || 1, k = winch.T / D; o.push(dx * k, dy * k, dz * k, B6[0], B6[1], B6[2]); }
    }
    if ((o.x - px) ** 2 + (o.z - pz) ** 2 < 100) for (const p of peer.rA) { body_.at(p, A6); for (const q of peer.rB) { o.at(q, B6); const dx = A6[0] - B6[0], dy = (A6[1] - B6[1]) * .6, dz = A6[2] - B6[2], D = Math.hypot(dx, dy, dz) || 1e-3, pen = p[3] + q[3] - D; if (pen <= 0) continue;
      const nx = dx / D, nz = dz / D, vn = (A6[3] - B6[3]) * nx + (A6[5] - B6[5]) * nz, F = Math.max(0, Math.min(1.6e5, 2.2e5 * pen - 9000 * vn)), X = (A6[0] + B6[0]) / 2, Y = (A6[1] + B6[1]) / 2, Z = (A6[2] + B6[2]) / 2; body_.push(F * nx, 0, F * nz, X, Y, Z); o.push(-F * nx, 0, -F * nz, X, Y, Z); if (vn < -1.2 && impactCool <= 0) { impactCool = .3; emit('impact', { mag: -vn, x: X, y: Y, z: Z }); peer.hit = Math.max(peer.hit || 0, -vn); } } }
  }

  // ================================================================ 60 Hz logic: pedals, gear selection, housekeeping
  function logic(dt) {
    if (down > 0) { cutT = 0; thr = 0; } if (stand) { stand = 0; const n = Math.hypot(m6, m8); place(state.pos.x, state.pos.z, n > .25 ? Math.atan2(m6, m8) : 0); }
    if (towed) { gear = 0; thr = 0; aid = 0; hold = 0; brk += (sat(input.brake || 0) - brk) * Math.min(1, dt * 14); temp += (.3 - temp) * dt * .01; return; } // no driver at the pedals but the one on the brake
    const v = speedLong(), T = sat(input.throttle || 0), B = sat(input.brake || 0), autoG = gmode === 'auto'; let t = T, b = B;
    if (autoG) { // the brake pedal at standstill selects reverse; the throttle returns to forward
      if (gear > 0 && B > .08 && T < .05 && Math.abs(v) < .45 && !input.handbrake) { dirT += dt; if (dirT > .32) { setGear(-1); dirT = 0; } } else if (gear < 0 && T > .05 && B < .05 && v > -.6) setGear(1); else if (gear > 0) dirT = 0;
      if (gear < 0) { t = B; b = T; if (v > .7 && B > 0) { b = Math.max(b, B); t = 0; } }
    }
    if (!engineOn && fuel <= 0) { t = 0; b = B; if (gear < 0 && autoG) setGear(1); dirT = 0; } // dry tank: the brake is only a brake and the throttle does nothing, so the truck stays put
    thr += (t - thr) * Math.min(1, dt * (t > thr ? 9 : 16)); if (thr < .004) thr = 0; brk += (b - brk) * Math.min(1, dt * 14); if (brk < .004) brk = 0; if (!engineOn) thr = 0;
    aid = tune.descent && range === 'low' && gear > 0 && t < .03 && b < .03 && v > 0 && m7 > .12 ? clamp(aid + (v > tune.descent ? .5 : -.8) * dt, 0, .5) : 0;
    // hill hold: the truck stays where the driver left it and lets go as drive torque arrives
    const feetOff = t < .03 && b < .03, sp = Math.hypot(vx, vy, vz), still = (sp < .22 || hold > .5 && sp < .9 || v * (gear < 0 ? -1 : 1) < 0 && sp < 3) && m4 > .3, pull = winchPull(); if (feetOff && still && !pull) hold = Math.min(1, hold + dt * 3); else if (t >= .03) hold = Math.max(0, hold - dt * (2.2 + 5 * t)); else if (!still || pull) hold = Math.max(0, hold - dt * 5);
    creepOff = feetOff || b > .05;
    if (pendingRange && Math.abs(v) < 4.5) { range = pendingRange; pendingRange = null; shiftT = .35; emit('shift', { gear, range }); }
    accF += ((v - vPrev) / dt - accF) * Math.min(1, dt * 5); vPrev = v; shiftWait -= dt;
    if (autoG && gear > 0 && shiftWait < 0 && shiftT <= 0) {
      const gr = tune.gears, top = range === 'low' ? Math.min(gr.length, tune.lowTop) : gr.length, road = Math.abs(v) / R0 * gearRatio(gear) * RPM, spinning = maxOf(om) * R0 - v > 2.2, rpm = spinning ? road : Math.max(road, wd * RPM), next = gear < top ? rpm * gr[gear] / gr[gear - 1] : 0;
      const overrun = thr < .05 && (range === 'low' || accF > .2); // running downhill: stay in gear, or go down one, for engine braking
      if (overrun) { if (rpm > tune.shiftMax && gear < top) setGear(gear + 1); else if (gear > 1 && rpm * gr[gear - 2] / gr[gear - 1] < (range === 'low' ? tune.shiftMax * .97 : accF > .35 ? tune.shiftMax * .85 : tune.shiftMax * .38)) setGear(gear - 1); }
      else if (gear < top && rpm > lerp(tune.shiftUp[0], tune.shiftUp[1], thr) && next > tune.idle * 1.53) { const need = drvF - M * accF, fN = engineTorque(next, boost) * .92 * gearRatio(gear + 1) / R0; if (thr < .12 || fN > need * 1.12) setGear(gear + 1); } // only if the next gear can carry the present load
      else if (gear > 1) { const prev = rpm * gr[gear - 2] / gr[gear - 1]; if (prev < tune.shiftUp[1] * .97 && (rpm < lerp(tune.shiftDown[0], tune.shiftDown[1], thr) || (thr > .85 && rpm < tune.shiftUp[1] * .61 && accF < .25))) setGear(gear - 1); }
    }
    if (!engineOn) { crankT += dt; if (crankT > 1.6 && fuel > 0 && Math.max(T, B) > .1 && m4 > .2 && Math.max(bodyWater, wWater[0], wWater[1]) < intakeY()) startEngine(); }
    else if (m4 < -.2) { floodT += dt * .3; if (floodT > .9) { floodT = 0; stall('rollover'); } }                                                                // upside down: oil starvation
    const heat = engineOn ? .22 + .55 * eload * we / 300 : 0, cool = .28 + .02 * Math.min(25, Math.abs(v)) + (waterDepth > .35 ? .5 : 0); temp = clamp(temp + (clamp(heat / (cool * lerp(.20, 1, wk.cool)) * .72, 0, 1.15) - temp) * dt * lerp(.03, .012, wk.cool), 0, 1);
    if (wk.mode) { const lost = wk.tick(dt, engineOn, temp); if (lost && fuel > .2) fuel = Math.max(.2, fuel - lost * fuelOn); if (temp > .985 && engineOn && wk.mode === 1) damage = Math.min(1, damage + dt * .002); }
    if (rearSteer) rs2 += ((range === 'low' ? 1 - smooth(4, 8, Math.abs(v)) : 0) - rs2) * Math.min(1, dt * 3);
    impactCool -= dt; for (let i = 0; i < NW; i++) { const inW = wWater[i] > HY[i] - R0 + .06; if (inW && !wasIn[i]) { const s = Math.hypot(vx, vy, vz); if (s > .8) emit('splash', { mag: s, x: HX[i], y: wWater[i], z: HZ[i], i }); } wasIn[i] = inW ? 1 : 0; }
  }
  function setGear(g) { if (g === gear) return; gear = g; shiftT = .24; shiftWait = .75; emit('shift', { gear: g, range }); }
  function startEngine() { if (fuel <= 0) return false; engineOn = true; we = tune.idle / RPM; floodT = 0; return true; }

  // ================================================================ public step
  const good = new Float64Array(7 + NA * 2), save = () => { const a = good; a[0] = px; a[1] = py; a[2] = pz; a[3] = qx; a[4] = qy; a[5] = qz; a[6] = qw; for (let i = 0; i < NA; i++) { a[7 + i] = heave[i]; a[7 + NA + i] = phi[i]; } };
  function step(dt) {
    if (!(dt > 0)) return; acc = Math.min(acc + dt, .1);
    while (acc >= DT) { acc -= DT; if (peer) { link(); tick(); peer.body.tick(); } else tick(); }
    save(); ruts(dt); publish(acc / DT); if (trl) { trl.ruts(dt); trl.publish(acc / DT); } if (peer) peer.body.finish(dt, acc / DT);
  }
  function tick() {
    {
      logicT += DT; if (logicT >= 1 / 60 - 1e-9) { logic(logicT); logicT = 0; } substep();
      if (!(Math.abs(px + py + pz + qw + vx + vy + vz + wx + wy + wz + sumOf(heave) + sumOf(phi) + sumOf(om) + we + wd + steer) < 1e9) || trl && !trl.finite) { // NaN / Inf guard: back to the last good pose, at rest
        const a = good; px = a[0]; py = a[1] + .05; pz = a[2]; qx = a[3]; qy = a[4]; qz = a[5]; qw = a[6]; for (let i = 0; i < NA; i++) { heave[i] = a[7 + i]; phi[i] = a[7 + NA + i]; } if (!(Math.abs(steer) < 2)) steer = 0; we = tune.idle / RPM; zero(); v.faults++; if (trl) towBehind(); }
    }
  }
  function zero() { down = lift = leanT = airR = vRef = 0; cutT = cutB = 1; vx = vy = vz = wx = wy = wz = wd = steerV = boost = accF = vPrev = eload = 0; for (const a of [hv, pv, om, sx, sy, bx, by, bz, zk, clog, cSkip, cHit]) a.fill(0); V0.fill(-1e9); patchAge = 1e9; wePrev = we; }
  // press ruts into the terrain once per frame
  function ruts(dt) {
    if (!terr.deform) return; for (let i = 0; i < NW; i++) {
      const as = Math.abs(vslip[i]), mv = Math.abs(HVX[i]) + Math.abs(HVZ[i]); if (Fz[i] < 300 || zk[i] < .004 || (mv < .03 && as < .15)) continue; const rev = HVX[i] * hbx[i] + HVZ[i] * hbz[i] < 0 ? -1 : 1;
      terr.deform(ctX[i], ctZ[i], W * .5, V0[i] - zk[i], hbx[i] * rev, hbz[i] * rev, sat(.35 + dt * 30), sat(.12 + as * .22 + Math.abs(vlat[i]) * .15)); }
  }
  function publish(k) {
    const s = state; rot(); let ax = oqx, ay = oqy, az = oqz, aw = oqw; if (ax * qx + ay * qy + az * qz + aw * qw < 0) { ax = -ax; ay = -ay; az = -az; aw = -aw; }
    s.quat.set(lerp(ax, qx, k), lerp(ay, qy, k), lerp(az, qz, k), lerp(aw, qw, k)).normalize(); s.pos.set(lerp(ox, px, k) - (m0 * cx + m3 * cy + m6 * cz), lerp(oy, py, k) - (m1 * cx + m4 * cy + m7 * cz), lerp(oz, pz, k) - (m2 * cx + m5 * cy + m8 * cz));
    s.vel.set(vx, vy, vz); s.ang.set(wx, wy, wz); s.speedLong = speedLong(); s.speed = Math.hypot(vx, vy, vz); let contacts = 0;
    for (let i = 0; i < NW; i++) {
      const w = s.wheels[i], a = i >> 1, h = i & 1 ? HT : -HT, sp = Math.sin(phi[a]), cp = Math.cos(phi[a]); w.hub.set(h * cp, restY + heave[a] + h * sp, ZA[a]); w.steer = stA[i]; w.spin = spin[i]; w.omega = om[i]; w.susp = heave[a] + h * sp; w.suspV = hv[a] + h * cp * pv[a]; w.stop = stopF[i];
      w.contact = Fz[i] > 50; if (w.contact) { contacts++; w.cx = ctX[i]; w.cy = ctY[i]; w.cz = ctZ[i]; } else { w.cx = HX[i] - UX[i] * R0; w.cy = HY[i] - UY[i] * R0; w.cz = HZ[i] - UZ[i] * R0; }
      w.load = Fz[i]; w.slip = w.contact ? vslip[i] : 0; w.slipLat = w.contact ? vlat[i] : 0; w.sink = zk[i]; w.surf = wSurf[i]; w.squash = squash[i]; w.inWater = wWater[i] > HY[i] - R0 + .04; w.wet = Math.max(sat(wWet[i]), w.inWater ? 1 : 0);
    }
    for (let a = 0; a < NA; a++) s.axleRoll[a] = phi[a]; s.steer = steer; s.throttle = thr; s.brake = brk; s.handbrake = !!input.handbrake; s.rpm = we * RPM; s.load = sat(eload); s.boost = boost; s.gear = gear; s.gearMode = gmode; s.range = range; s.awd = tune.fullTime ? cLock : awd; s.lockF = lockF && !bike; s.lockR = lockR && !spool; s.down = down > 0; s.lifting = lift; s.preload = pl; s.whip = wh; s.pop = pop > 0; s.lean = leanT; s.airT = airR; s.engineOn = engineOn; s.fuel = fuel; s.damage = damage; s.air = wk.air; s.wk = wk; s.temp = temp; s.waterDepth = waterDepth; s.pressure = pressure; s.held = hold > .5; s.cargo = cargo; s.belly = bellyN;
    const n = s.winch; n.active = winch.active; n.reeling = Math.abs(winch.reel) > .01 ? Math.sign(winch.reel) : 0; n.tension = winch.T; n.length = winch.len; n.anchor.set(winch.ax, winch.ay, winch.az); airborneN = contacts ? 0 : airborneN + 1; s.airborne = airborneN > 2 && bellyN === 0; s.upright = m4;
  }
  // line the trailer up straight behind the truck, coupler on the ball
  function towBehind() { if (!trl.coupled) return; rot(); seatBall(); const b = ballPos(), n = Math.hypot(m6, m8) || 1; trl.place(b.x, b.z, Math.atan2(m6 / n, m8 / n), b.y); }
  // stand the truck on the ground at (x,z). yaw 0 faces -Z, positive turns left
  function place(x, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw), h = new Array(NW).fill(0); ground.focus(x, z, bogie ? 8 : 6);
    for (let i = 0; i < NW; i++) { const lx = i & 1 ? HT : -HT, lz = ZA[i >> 1]; let H = -1e9; for (let k = -1; k < 2; k++) { const l = lz + k * .2; ground.sample(x + c * lx + s * l, z - s * lx + c * l, S); if (k === 0 || S.obj) H = Math.max(H, Math.max(S.firm, S.h - .04)); } h[i] = H; }
    let hr = 0, side = 0; for (let i = 0; i < NW; i++) { if (i > 1) hr += h[i] / (NW - 2); side += (i & 1 ? h[i] : -h[i]) / NA; } const hf = (h[0] + h[1]) / 2, mean = hf + (hr - hf) * -ZA[0] / WB;
    const pitch = clamp(Math.atan2(hf - hr, WB), -.8, .8), roll = clamp(Math.atan2(side, spec.track), -.7, .7), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
    qx = q.x; qy = q.y; qz = q.z; qw = q.w; rot(); heave.fill(0); phi.fill(0); zero(); hold = 1; steer = 0; thr = brk = 0; if (gmode === 'auto') gear = 1; const H = -restY + R0 - .034;
    px = x + m3 * H + m0 * cx + m3 * cy + m6 * cz; py = mean + m4 * H + m1 * cx + m4 * cy + m7 * cz; pz = z + m5 * H + m2 * cx + m5 * cy + m8 * cz;
    wheelFrames(); let lift = 0; for (let k = 0; k < nBody; k++) { pointPos(k); ground.sample(P0, P2, S, P1 + .6); lift = Math.max(lift, S.h - (P1 - Pr)); } if (lift > 0) py += lift + .02;   // no body sphere may start inside something
    for (let n = 0; n < 14; n++) { samplePatches(); let b = .01, q = -1; for (let k = 0; k < nPt; k++) if (gD[k * 2] < 1) { pointPos(k); const d = Pr - gD[k * 2]; if (d > b) { b = d; q = k * 2; } } if (q < 0) break; b += .015; px += gX[q] * b; py += Math.max(0, gY[q]) * b; pz += gZ[q] * b; wheelFrames(); }   // nor beside a boulder with a door in it
    ox = px; oy = py; oz = pz; oqx = qx; oqy = qy; oqz = qz; oqw = qw; acc = 0; wheelFrames(); samplePatches(); save(); publish(1); if (trl) towBehind();
  }

  const v = {
    input, state, upgrades, tune, spec, faults: 0, step, applyUpgrades,
    setLocks(f, r) { if (spool) return; lockF = !!f; lockR = !!r; state.lockF = lockF; state.lockR = lockR; },
    setAWD(b) { if (tune.fullTime) { cLock = !!b; state.awd = cLock; } else { awd = !!b && own; state.awd = awd; } },
    setRange(r) { if (spec.noLow) return range; pendingRange = r === range ? null : r; return range; },                                   // engages below 4.5 m/s
    setGearMode(m) { gmode = m === 'manual' ? 'manual' : 'auto'; if (gmode === 'auto' && gear === 0) setGear(1); state.gearMode = gmode; },
    shift(d) { gmode = 'manual'; state.gearMode = gmode; const g = clamp(gear + Math.sign(d), -1, tune.gears.length), s = speedLong(); if (g < 0 && s > 1.2 || g > 0 && gear <= 0 && s < -1.2) return; if (d < 0 && g > 0 && Math.abs(s) / R0 * gearRatio(g) * RPM > tune.redline * 1.05) return; setGear(g); },
    setTyrePressure(p) { pressure = sat(p); state.pressure = pressure; }, get tyrePressure() { return pressure; },
    setCargo(kg) { cargo = Math.max(0, +kg || 0); mass(); state.cargo = cargo; }, get trailer() { return trl; }, setTrailer(t) { trl = t; if (t) seatBall(); }, ball() { rot(); if (trl) seatBall(); return ballPos(); }, get ballLocal() { return ballL; }, hitch() { trl.couple(v.ball()); }, towBehind, // hitch(): from where it stands; towBehind(): set it straight behind
    attachWinch(p, obj = null) { const l = spec.winchMount, o = state.pos; rot(); winch.ax = p.x; winch.ay = p.y; winch.az = p.z; winch.obj = obj; winch.active = true; winch.reel = 0; winch.T = 0; winch.len = Math.hypot(p.x - (o.x + m0 * l[0] + m3 * l[1] + m6 * l[2]), p.y - (o.y + m1 * l[0] + m4 * l[1] + m7 * l[2]), p.z - (o.z + m2 * l[0] + m5 * l[1] + m8 * l[2])) + .05; state.winch.active = true; return winch.len; },
    releaseWinch() { winch.active = false; winch.obj = null; winch.T = 0; winch.reel = 0; state.winch.active = false; state.winch.tension = 0; state.winch.reeling = 0; },
    reset(x, z, heading = 0) { v.releaseWinch(); if (!engineOn) startEngine(); place(x, z, heading); },
    recover() { v.releaseWinch(); if (!engineOn) startEngine(); const flat = Math.hypot(m6, m8) > .25; place(state.pos.x, state.pos.z, flat ? Math.atan2(m6, m8) : Math.atan2(-m2, m0)); },
    startEngine, stopEngine() { stall('key'); }, refuel(a = 1) { v.setFuel(fuel + a); }, setFuel(f) { fuel = sat(+f || 0); state.fuel = fuel; }, burnFuel(b) { fuelOn = b ? 1 : 0; }, setDamage(d) { damage = sat(+d || 0); state.damage = damage; },
    // a second truck: setPeer({body: other.body, strap: {a, b, len, k, c} | null, winchAt}) steps it together with this one
    body: body_, setPeer(p) { if (winch.obj && winch.obj === peer) v.releaseWinch(); peer = p; }, get peer() { return peer; }, setTowed(b) { towed = !!b; if (!b && gear === 0) gear = 1; }, setBog(k, F = 0) { bog = sat(k); bogF = F; exOn = true; }, get bog() { return bog; },
    wreck: wk, setSim(m) { if (bike && m === 1) m = 2; wk.mode = m; tune.damageScale = m === 2 ? .35 : (spec.tune?.damageScale ?? 1); }, setParts(o) { wk.set(o); BP.forEach((p, k) => p.splice(0, 3, ...BP0[k].slice(0, 3))); stub.fill(0); },
    repair(a = 1) { if (a >= 1) v.setParts(null); damage = Math.max(0, damage - a); temp = Math.min(temp, .4); if (!engineOn) startEngine(); state.damage = damage; state.temp = temp; state.engineOn = engineOn; },
    on(e, fn) { (listeners[e] = listeners[e] || []).push(fn); return v; }, off(e, fn) { if (listeners[e]) listeners[e] = listeners[e].filter(f => f !== fn); },
    // for tests and debug overlays
    debug: { heave, hits: () => Array.from(cHit, (h, k) => h > .14 ? k : -1).filter(k => k >= 0), BP, nBody, gaps: () => { const o = []; for (let k = 0; k < nPt; k++) { if (gD[k * 2] > 1) continue; pointPos(k); o.push([k, Pr - gD[k * 2] - (P0 - gP[k * 3]) * gX[k * 2] - (P1 - gP[k * 3 + 1]) * gY[k * 2] - (P2 - gP[k * 3 + 2]) * gZ[k * 2]]); } return o; }, zk, hold: () => hold, patches: () => patchCount, drive: () => drvF, turbine: () => wd * RPM, V0,
      setVel(x, y, z, a = 0, b = 0, c = 0) { vx = x; vy = y; vz = z; wx = a; wy = b; wz = c; const f = speedLong(); for (let i = 0; i < NW; i++) om[i] = f / R0; wd = f / R0 * gearRatio(gear); hold = 0; },
      raise(h) { py += h; oy += h; heave.fill(-droop * .8); }, setPose(x, y, z, q) { qx = q.x; qy = q.y; qz = q.z; qw = q.w; rot(); px = x + m0 * cx + m3 * cy + m6 * cz; py = y + m1 * cx + m4 * cy + m7 * cz; pz = z + m2 * cx + m5 * cy + m8 * cz; zero(); },
      energy() { const a = m0 * wx + m1 * wy + m2 * wz, b = m3 * wx + m4 * wy + m5 * wz, c = m6 * wx + m7 * wy + m8 * wz; return .5 * M * (vx * vx + vy * vy + vz * vz) + .5 * (Ix * a * a + Iy * b * b + Iz * c * c) + M * G * py; } },
  };
  applyUpgrades(); mass(); place(0, 0, 0); return v;
}
