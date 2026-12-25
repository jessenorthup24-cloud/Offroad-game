// "Jackrabbit": 750 twin dirt bike with its rider on top. SPEC (physics), DESIGN (art hooks), ENGINE (voice for audio.js).
import { SPEC, ZF, ZR } from './jackrabbit-spec.js';
import { RF, RR, WF, WR, HEAD_TILT, GRIP, BARDIR, PEG } from './jackrabbit-parts.js';
import { buildBody } from './jackrabbit-body.js';
import { buildChassis, HARD, WHEEL_C, DIALS } from './jackrabbit-chassis.js';
import { buildTyre, buildWheel } from './jackrabbit-wheel.js';
import { rig, hubZ } from './jackrabbit-rig.js';
export { SPEC };
export const DESIGN = {
  id: 'jackrabbit', single: true, axleR: [RF, RR], axleW: [WF, WR], steerRatio: 1, hubZ, rig,
  body: buildBody, chassis: buildChassis, interior() {}, tyre: buildTyre, wheel: buildWheel, HARD, KINGPIN: 0, WHEEL_C, WHEEL_TILT: HEAD_TILT, DIAL: DIALS, spare: null,
  flaps: [[.5, ZF], [.5, ZF], [.6, ZR], [.6, ZR]], wipers: { axis: [0, 0, 1], L: [0, .6, -.5], R: [0, .6, -.5], sweep: 1 }, cargo: null,
  driver: { who: 'moto', ride: { hip: [0, .684, .205], lean: .34, grip: GRIP, bar: BARDIR, peg: PEG, up: [.22, -.02], knee: .20, elbow: .50, palm: [0, -.95, .30] } },
};
// Big parallel twin with uneven firing through one short can: separate hard pops at idle, a crackling tear at 9500
export const ENGINE = { cyl: 2, redline: 9500, size: 1.2, clatter: .22, turbo: 0, uneven: .75, bark: 2.4, intake: 1.9, bass: .75 };
