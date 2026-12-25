// Runs every builder and returns the filled geometry accumulators. Shared by the game (truck.js) and the offline AO baker (tools/truck_bake_ao.mjs).
import { Geo } from './truck-geo.js';
import { smooth } from './noise.js';
import { TRUCK } from './config.js';
import { buildBody } from './truck-body.js';
import { buildChassis } from './truck-chassis.js';
import { buildInterior } from './truck-interior.js';
import { HARD, KINGPIN } from './truck-chassis.js'; import { WHEEL_C, WHEEL_TILT, DIAL } from './truck-interior.js';
import { buildTyre, buildWheel } from './truck-wheel.js';

// The original Bulldog. Other vehicles export an object of the same shape (see js/vehicles/README.md).
export const BULLDOG = { id: 'bulldog', body: buildBody, chassis: buildChassis, interior: buildInterior, tyre: buildTyre, wheel: buildWheel, HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL, spare: { pos: [.17, .455, 2.462], yaw: -Math.PI / 2 },
  flaps: [[-.02, TRUCK.frontZ + .625], [-.02, TRUCK.frontZ + .625], [.03, TRUCK.rearZ + .635], [.03, TRUCK.rearZ + .635]], wipers: { axis: [0, -.287, .958], L: [-.50, .868, -.65], R: [.18, .868, -.665], sweep: 1.92 }, cargo: { pos: [0, 0, 0], scale: 1 },
  driver: { who: 'cole', seat: .425, back: [.225, .240], floor: .02, toe: -.62, eye: [1.215, .02], r: .188 } };   // who drives, and the cab he has to fit (js/driver.js)

export function buildAll(detail, D_ = BULLDOG) {
  const G = { P: new Geo(detail), O: new Geo(detail), L: new Geo(detail), W: new Geo(detail), D: new Geo(1), T: new Geo(detail), R: new Geo(detail) };
  G.D.use({ c: '#ffffff', r: .4, m: 0, wear: 0, clear: 0, k: 0, mud: 0 });
  D_.body(G); D_.chassis(G.O); D_.interior(G.O, G.D); (D_.tyre || buildTyre)(G.T); (D_.wheel || buildWheel)(G.R); return G;
}
// Light-weight stand-in that only renders into the shadow map: [body + running gear, tyre, wheel]
export function buildShadow(D_ = BULLDOG) {
  const G = { P: new Geo(.4), O: new Geo(.4), L: new Geo(.4), W: new Geo(.4), T: new Geo(.4), R: new Geo(.4) }; D_.body(G); D_.chassis(G.O); (D_.tyre || buildTyre)(G.T); (D_.wheel || buildWheel)(G.R); G.O.merge(G.P); return G;
}
// How much mud a point collects when the truck works in the dirt: low, behind and around the wheels, underneath, and on the rear face (wake)
export const exposureFor = (S = TRUCK) => function exposure(x, y, z, nx, ny, nz) {
  let e = .10 + .55 * smooth(.95, -.25, y) + .16 * smooth(1.6, .6, y); const ax = Math.abs(x);
  for (const w of S.axleZ || [S.frontZ, S.rearZ]) { const d = z - w; e += .60 * smooth(-.55, .55, d) * smooth(1.45, .62, d) * smooth(.92, .10, y) * smooth(.2, .8, ax); e += .22 * smooth(.95, .55, Math.hypot(d, y + .3)) * smooth(.4, .8, ax); }
  if (ny < -.3) e += .30; if (nz > .6) e += .24 * smooth(1.2, .5, y) * smooth(1.6, 2.1, z); if (ny > .7) e *= .72; if (nz < -.6) e += .10 * smooth(-1.9, -2.2, z);
  return Math.min(1, Math.max(.02, e));
};
export const wheelExposure = (x, y, z) => Math.min(1, .62 + .38 * smooth(.10, .20, Math.hypot(y, z)) - .15 * smooth(.12, .16, x));
