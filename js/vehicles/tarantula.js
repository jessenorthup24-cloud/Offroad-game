// "Tarantula": bare tube-frame competition crawler with a driver on board and steering at both ends. SPEC (physics), DESIGN (art hooks), ENGINE (voice for audio.js).
import { SPEC, ZR } from './tarantula-dims.js';
import { buildBody, FLAPS } from './tarantula-body.js';
import { buildChassis, HARD, KINGPIN } from './tarantula-chassis.js';
import { buildInterior, WHEEL_C, WHEEL_TILT, DIAL } from './tarantula-interior.js';
import { buildTyre, buildWheel } from './tarantula-wheel.js';
export { SPEC };
export const DESIGN = {
  id: 'tarantula', driver: { who: 'racer', seat: .172, back: [.350, .405], floor: -.088, toe: -.60, eye: [.905, .03], r: .166 }, body: buildBody, chassis: buildChassis, interior: buildInterior, tyre: buildTyre, wheel: buildWheel,
  HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL, spare: null, flaps: FLAPS, wipers: { axis: [0, 0, 1], L: [-.3, .6, -.5], R: [.3, .6, -.5], sweep: 1 },
  cargo: { pos: [0, .200, .560], scale: .40, timber: { pos: [0, .200, .560], scale: .34 } },   // strapped to the rear deck
};
// Injected alloy V8, open headers into one silencer: sharp, loud, revs quickly
export const ENGINE = { cyl: 8, redline: 6400, size: .85, clatter: .08, turbo: 0, uneven: .75, bark: 1.75, intake: 1.45, bass: 1.05 };
