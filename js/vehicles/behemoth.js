// "Behemoth": 6x6 long-nose big rig whose rear wheels walk on rover-style beams. Original design; see README.md for the module contract.
export { SPEC, ENGINE } from './behemoth-spec.js';
import { SPEC } from './behemoth-spec.js';
import { buildBody, FLAPS as f, WIPE, DECK, scrZ } from './behemoth-body.js';
import { buildChassis, HARD, KINGPIN } from './behemoth-chassis.js';
import { buildInterior, WHEEL_C, WHEEL_TILT, DIAL } from './behemoth-interior.js';
import { buildTyre, buildWheel } from './behemoth-wheel.js';
export const DESIGN = { id: 'behemoth', driver: { who: 'dean', seat: .850, back: [-.460, -.480], floor: .47, toe: -1.62, eye: [1.612, -.86], r: .242, fwd: .08 }, body: buildBody, chassis: buildChassis, interior: buildInterior, tyre: buildTyre, wheel: buildWheel, HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL,
  spare: null, flaps: [[f[0][1], f[0][0]], [f[0][1], f[0][0]], [f[1][1], f[1][0]], [f[1][1], f[1][0]]],
  wipers: { axis: [0, -.320, .947], L: [WIPE[0][0], WIPE[0][1], scrZ(WIPE[0][1])], R: [WIPE[1][0], WIPE[1][1], scrZ(WIPE[1][1])], sweep: 1.72 }, cargo: { pos: [0, DECK - .138, .55], scale: 1 } };
