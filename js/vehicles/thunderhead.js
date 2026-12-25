// "Thunderhead": unlimited desert truck. SPEC (physics), DESIGN (art hooks), ENGINE (voice for audio.js).
import { SPEC } from './thunderhead-spec.js';
import { hubZ } from './thunderhead-parts.js';
import { rig } from './thunderhead-rig.js';
import { buildBody, FLAPS, SPARE } from './thunderhead-body.js';
import { buildChassis, HARD, KINGPIN } from './thunderhead-chassis.js';
import { buildInterior, WHEEL_C, WHEEL_TILT, DIAL, SEAT } from './thunderhead-interior.js';
import { buildTyre, buildWheel } from './thunderhead-wheel.js';
export { SPEC };
export const DESIGN = {
  id: 'thunderhead', driver: SEAT, body: buildBody, chassis: buildChassis, interior: buildInterior, tyre: buildTyre, wheel: buildWheel, rig, hubZ,
  HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL, spare: SPARE, flaps: FLAPS, wipers: { axis: [0, 0, 1], L: [-.3, .6, -.5], R: [.3, .6, -.5], sweep: 1 }, cargo: null,
};
// 950 hp V8 on open headers: hard, sharp, revs to 7600
export const ENGINE = { cyl: 8, redline: 7600, size: .78, clatter: .06, turbo: 0, uneven: .85, bark: 2.15, intake: 1.8, bass: 1.25 };
