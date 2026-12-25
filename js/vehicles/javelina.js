// "Javelina": 1000 cc V-twin 4x4 sport quad with its rider. SPEC (physics), DESIGN (art hooks), ENGINE (voice for audio.js).
import { SPEC } from './javelina-spec.js';
import { HARD, WHEEL_C, WHEEL_TILT, DIAL } from './javelina-parts.js';
import { buildChassis, rig } from './javelina-chassis.js';
import { buildBody } from './javelina-body.js';
import { buildInterior } from './javelina-cockpit.js';
import { buildTyre, buildWheel } from './javelina-wheel.js';
export { SPEC };
export const DESIGN = {
  id: 'javelina', body: buildBody, chassis: buildChassis, interior: buildInterior, tyre: buildTyre, wheel: buildWheel, rig,
  axleR: [.343, .343], axleW: [.229, .279], steerRatio: 1, HARD, KINGPIN: .525, WHEEL_C, WHEEL_TILT, DIAL, spare: null, cargo: null,
  flaps: [[0, 0], [0, 0], [0, 0], [0, 0]], wipers: { axis: [0, 0, 1], L: [0, .6, -.5], R: [0, .6, -.5], sweep: 1 },
  driver: { who: 'moto', ride: { hip: [0, .690, .170], lean: .30, grip: [.352, .8615, -.2498], bar: [.12, .015, .035], palm: [0, -.95, .30], peg: [.330, .125, .020], up: [.19, -.05], knee: .46, crouch: .34, elbow: .25, toe: .02, toeOut: .14 } },
};
// Big lumpy V-twin: two uneven, heavy firing pulses, plenty of bark and airbox, hardly any valve clatter
export const ENGINE = { cyl: 2, redline: 8600, size: .78, clatter: .16, turbo: 0, uneven: .95, bark: 1.45, intake: 1.35, bass: 1.25 };
