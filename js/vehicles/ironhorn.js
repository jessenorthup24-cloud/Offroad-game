// "Ironhorn": portal-axle utility truck. Original design; see README.md for the module contract.
export { SPEC, ENGINE } from './ironhorn-spec.js';
import { SPEC } from './ironhorn-spec.js';
import { buildBody, FLAPS, WIPE, DECK, scrZ } from './ironhorn-body.js';
import { buildChassis, HARD, KINGPIN } from './ironhorn-chassis.js';
import { buildInterior, WHEEL_C, WHEEL_TILT, DIAL } from './ironhorn-interior.js';
import { buildTyre, buildWheel } from './ironhorn-wheel.js';
const f = FLAPS;
export const DESIGN = { id: 'ironhorn', driver: { who: 'walt', seat: .770, back: [-.560, -.575], floor: .48, toe: -1.86, eye: [1.415, -.98], r: .238, fwd: .17 }, body: buildBody, chassis: buildChassis, interior: buildInterior, tyre: buildTyre, wheel: buildWheel, HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL,
  spare: { pos: [-.40, .72, -.085], yaw: Math.PI / 2 }, flaps: [[f[0][1], f[0][0]], [f[0][1], f[0][0]], [f[1][1], f[1][0]], [f[1][1], f[1][0]]],
  wipers: { axis: [0, -.386, .922], L: [WIPE[0][0], WIPE[0][1], scrZ(WIPE[0][1])], R: [WIPE[1][0], WIPE[1][1], scrZ(WIPE[1][1])], sweep: 1.80 }, cargo: { pos: [0, DECK - .138, -.10], scale: 1 } };
