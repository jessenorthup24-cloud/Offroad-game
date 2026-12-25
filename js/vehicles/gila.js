// "Gila": two-door retro crawler. SPEC (physics), DESIGN (art hooks for truck-build.js / truck.js), ENGINE (voice for audio.js).
import { SPEC } from './gila-dims.js';
import { buildBody, FLAPS, WIPE } from './gila-body.js';
import { buildChassis, HARD, KINGPIN } from './gila-chassis.js';
import { buildInterior, WHEEL_C, WHEEL_TILT, DIAL } from './gila-interior.js';
import { buildTyre, buildWheel } from './gila-wheel.js';
export { SPEC };
export const DESIGN = {
  id: 'gila', driver: { who: 'cole', seat: .262, back: [.350, .415], floor: .02, toe: -.50, eye: [.978, .06], r: .166 }, body: buildBody, chassis: buildChassis, interior: buildInterior, tyre: buildTyre, wheel: buildWheel,
  HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL, spare: null, flaps: FLAPS, wipers: WIPE,
  cargo: { pos: [0, -.003, .200], scale: .54, timber: { pos: [0, -.202, .360], scale: .42 } },   // behind the seats, under the open tailgate window
};
// Cross-plane petrol V8 through short headers: deep, uneven, no turbo
export const ENGINE = { cyl: 8, redline: 5600, size: 1.0, clatter: .10, turbo: 0, uneven: .85, bark: 1.45, intake: 1.25, bass: 1.35 };
