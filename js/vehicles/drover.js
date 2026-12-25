// "Drover" - alloy expedition wagon. Contract: js/vehicles/README.md
import { SPEC as BASE } from './drover-spec.js';
import { TUNE_, ENGINE } from './drover-tune.js';
import { buildBody, FLAPS, WIPERS } from './drover-body.js';
import { buildKit } from './drover-kit.js';
import { buildChassis, HARD, KINGPIN } from './drover-chassis.js';
import { buildInterior, WHEEL_C, WHEEL_TILT, DIAL } from './drover-interior.js';
import { buildTyre, buildWheel } from './drover-wheel.js';

export const SPEC = { ...BASE, tune: TUNE_ };
export { ENGINE };
export const DESIGN = {
  id: 'drover', driver: { who: 'walt', seat: .225, back: [.150, .185], floor: .02, toe: -.66, eye: [.980, -.06], r: .205, fwd: .03 }, body: G => { buildBody(G); buildKit(G); }, chassis: buildChassis, interior: buildInterior, tyre: buildTyre, wheel: buildWheel,
  HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL, spare: { pos: [.165, .44, 2.258], yaw: -Math.PI / 2 }, flaps: FLAPS, wipers: WIPERS,
  // mission loads ride on the roof platform behind the cases, scaled to its width
  cargo: { pos: [0, 1.378, .12], scale: .62, timber: { pos: [0, 1.055, -.02], scale: .62 } },
};
