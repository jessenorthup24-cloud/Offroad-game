// "Kestrel": short-wheelbase open trail rig. SPEC (physics), DESIGN (art hooks for truck-build.js / truck.js), ENGINE (voice for audio.js).
import { SPEC, ZF, ZR } from './kestrel-dims.js';
import { buildBody, FLAPS, WIPE, SPARE } from './kestrel-body.js';
import { buildChassis, HARD, KINGPIN } from './kestrel-chassis.js';
import { buildInterior, WHEEL_C, WHEEL_TILT, DIAL } from './kestrel-interior.js';
import { buildWheel } from './kestrel-wheel.js';
export { SPEC };
export const DESIGN = {
  id: 'kestrel', driver: { who: 'marcus', seat: .262, back: [.350, .415], floor: .02, toe: -.50, eye: [.960, .06], r: .166 }, body: buildBody, chassis: buildChassis, interior: buildInterior, wheel: buildWheel,
  HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL,
  spare: { pos: SPARE, yaw: -Math.PI / 2 }, flaps: FLAPS, wipers: WIPE,
  cargo: { pos: [0, -.003, .058], scale: .56, timber: { pos: [0, -.202, .225], scale: .42 } },   // on the tub floor (.075); strap ends land on the wheel boxes, the short poles stay between them
};
// Petrol V6 with a loose exhaust: smooth firing, bright induction, almost no clatter, no turbo
export const ENGINE = { cyl: 6, redline: 6400, size: 1.35, clatter: .06, turbo: 0, uneven: .32, bark: 1.25, intake: 1.45, bass: .80 };
