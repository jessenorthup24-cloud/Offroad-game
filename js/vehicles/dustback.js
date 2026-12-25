// "Dustback" - original heavy-duty desert hauler: long wheelbase, extended two-door cab, alloy drop-side tray, coil-sprung solid front axle,
// leaf-sprung solid rear axle, part-time four-wheel drive with lockers and a lazy V8 turbo-diesel.
import { body } from './dustback-body.js';
import { chassis, HARD, KINGPIN } from './dustback-chassis.js';
import { interior, WHEEL_C, WHEEL_TILT, DIAL } from './dustback-interior.js';
import { wheel } from './dustback-wheel.js';
import { ZF, ZR, HUB, FLOOR, SCREEN_K } from './dustback-parts.js';

export const SPEC = {
  mass: 2750, com: [0, .27, -.13],           // unladen the weight sits on the nose (54 / 46): the tail is light until it is loaded
  inertia: [5900, 6500, 1420],
  wheelbase: ZR - ZF, frontZ: ZF, rearZ: ZR, track: 1.62,
  tyreR: .45, tyreW: .32, rimR: .20, wheelMass: 56, axleMass: 135,
  restHubY: HUB, bump: .16, droop: .20,      // heavy springs: far less travel than the coil-sprung trucks
  steerMax: .515,
  body: { front: -2.58, rear: 2.68, halfW: .93, bottom: -.16, hood: .77, roof: 1.37, cabFront: -.60, cabRear: .65 },
  winchMount: [0, .03, -2.60], hitch: [0, -.05, 2.74], exhaust: [.80, -.13, 2.27], snorkel: [.885, 1.46, -.50],
  headlights: [[-.565, .468, -2.30], [.565, .468, -2.30]], taillights: [[-.74, .165, 2.66], [.74, .165, 2.66]],
  roofLights: [[-.60, 1.49, .93], [-.36, 1.49, .93], [.36, 1.49, .93], [.60, 1.49, .93]],
  driverEye: [-.39, 1.055, .06],
  camScale: 1.08, camH: .94, gauge: { rpm: 5000, kmh: 160 },
  cams: { hood: { local: [0, 1.12, -.78], look: [0, .70, -9] }, wheel: { local: [-2.30, -.16, .42], look: [-.52, -.30, -2.6] } },
  // collision spheres: bullbar, bonnet, roof, flanks, tray, headboard, belly skids (last two)
  hull: 'dustback', bodyPoints: [
    [-.74, -.02, -2.45, .10], [.74, -.02, -2.45, .10], [0, -.04, -2.49, .11], [-.66, .60, -2.17, .11], [.66, .60, -2.17, .11],
    [-.64, 1.27, -.30, .09], [.64, 1.27, -.30, .09], [-.64, 1.27, .56, .09], [.64, 1.27, .56, .09], [-.60, 1.52, .97, .06], [.60, 1.52, .97, .06],
    [-.78, .52, -.58, .09], [.78, .52, -.58, .09], [-.78, .52, .56, .09], [.78, .52, .56, .09],
    [-.79, -.09, -.75, .08], [.79, -.09, -.75, .08], [-.79, -.09, .84, .09], [.79, -.09, .84, .09],
    [-.80, .10, 2.58, .09], [.80, .10, 2.58, .09], [-.84, .47, 2.59, .08], [.84, .47, 2.59, .08], [0, -.04, 2.60, .09],
    [0, -.19, -.30, .12], [0, -.19, .62, .12]],
  tune: {
    // suspension: firm coils in front, leaf packs behind. Leaves rub (friction), carry half as much again and barely let the axle roll
    springK: 33500, springProg: 520000, springKR: 1.55, damperBump: 4300, damperRebound: 6400, dampR: 1.12, damperKnee: .8, springBase: .53,
    suspFriction: 150, suspFrictionR: 5, arbF: 9500, arbR: 13500, panhard: .12, antiSquat: .22, antiDive: .12, comDrop: .22,
    latGrip: .87, tyreK: 425000, kLong: 185000, kLat: 132000,
    // tall narrow-ish tyres that float on sand but pack up and drag in wet ground
    softGrip: 1.05, plough: 9600, splash: 40, dig: .52, mire: 2100, wetSoft: .62, deepSoft: 2.2,
    gears: [4.53, 2.47, 1.52, 1.0, .77], reverse: 4.08, final: 4.10, low: 2.5, lowTop: 4,
    idle: 680, redline: 3900, engineI: .85, turbineI: .16, wheelI: 11.5, torque: 450, converterK: .0118, converterRatio: 1.9,
    curve: [[600, .66], [900, .86], [1200, .985], [1500, 1], [3200, .985], [3500, .87], [3900, .66]], na: .56, spool: [650, 1550], lag: .8,
    friction: [14, .08, .0004], shiftUp: [1500, 3250], shiftDown: [1000, 1450], shiftMax: 3600,
    brakeF: 4700, brakeR: 2500, handbrake: 5200, brakeLSD: 420, topSpeed: 38.4, tank: 180, fuelScale: 51,
    steerRate: 1.10, steerReturn: 2.0, latLimit: 5.9, aeroCdA: 1.35, bellySoft: 260, diffR: .18, descent: 2.0,
  },
};

export const ENGINE = { cyl: 8, redline: 3900, size: .9, clatter: .85, turbo: .8, uneven: .8, bark: .9, intake: .9, bass: 1.25 };

const nk = Math.hypot(1, SCREEN_K);
export const DESIGN = {
  id: 'dustback', driver: { who: 'dean', seat: .325, back: [.300, .300], floor: .03, toe: -.58, eye: [1.050, .06], r: .200 }, body, chassis, interior, wheel, HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL,
  spare: { pos: [.33, .60, .813], yaw: Math.PI / 2 },
  flaps: [[-.09, ZF + .600], [-.09, ZF + .600], [-.02, ZR + .600], [-.02, ZR + .600]],
  wipers: { axis: [0, -SCREEN_K / nk, 1 / nk], L: [-.50, .775, -.615], R: [.18, .775, -.625], sweep: 1.75 },
  cargo: { pos: [0, FLOOR - .138, .12], scale: 1 },
};
