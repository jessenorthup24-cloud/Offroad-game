// The garage. Each entry is light; the heavy model module is only loaded when the vehicle is chosen.
import { TRUCK } from '../config.js';
const lazy = id => async () => { const m = await import(`./${id}.js`), a = await import(`./${id}-ao.js`).catch(() => null); return { spec: m.SPEC, design: m.DESIGN, ao: a?.AO, engine: m.ENGINE }; };
// jobs = completed jobs before the dealer will sell it, price in dollars, range = km on a full tank (tools/fuel_range.mjs)
// stats 1..10: power, grip in the soft stuff, articulation, clearance, road speed, stability
export const VEHICLES = [
  { id: 'bulldog', jobs: 0, price: 0, range: 3.4, name: 'Bulldog', kind: 'Expedition 4x4', text: 'Your first truck. Plain, honest and stock. It will go most places if you help it.', stats: { Power: 6, Flotation: 6, Flex: 6, Clearance: 6, Speed: 6, Stability: 7 }, load: async () => ({ spec: TRUCK, engine: {} }) },
  { id: 'drover', jobs: 2, price: 4500, range: 4.9, name: 'Packhorse', kind: 'Alloy expedition wagon', text: 'Alloy wagon that crosses continents. Soft, narrow, calm, and in no hurry at all.', stats: { Power: 4, Flotation: 6, Flex: 9, Clearance: 6, Speed: 7, Stability: 5 }, load: lazy('drover') },
  { id: 'kestrel', jobs: 4, price: 8000, range: 2.7, name: 'Kestrel', kind: 'Short-wheelbase trail rig', text: 'Light, open and eager. Climbs like a goat, turns on a coin, bites back at speed.', stats: { Power: 6, Flotation: 7, Flex: 9, Clearance: 9, Speed: 8, Stability: 3 }, load: lazy('kestrel') },
  { id: 'dustback', jobs: 7, price: 14000, range: 4.2, name: 'Dustback', kind: 'Heavy desert hauler', text: 'Long, steady desert hauler. V8 torque, leaf springs, and it barely notices a load.', stats: { Power: 7, Flotation: 6, Flex: 5, Clearance: 5, Speed: 9, Stability: 9 }, load: lazy('dustback') },
  { id: 'gila', jobs: 9, price: 19000, range: 2.6, name: 'Gila', kind: 'V8 rock crawler', text: 'Retro two-door built to crawl. V8, sticky 42s, walks up rock. Hates deep mud.', stats: { Power: 8, Flotation: 5, Flex: 10, Clearance: 9, Speed: 6, Stability: 6 }, load: lazy('gila') },
  { id: 'ironhorn', jobs: 11, price: 24000, range: 2.9, name: 'Ironhorn', kind: 'Portal-axle climber', text: 'Half tractor, half truck. Portal axles and 48s walk over what stops everyone else.', stats: { Power: 8, Flotation: 8, Flex: 9, Clearance: 10, Speed: 3, Stability: 4 }, load: lazy('ironhorn') },
  { id: 'tarantula', jobs: 13, price: 30000, range: 2.5, name: 'Tarantula', kind: 'Tube-frame rock crawler', text: 'Bare cage, 43s on beadlocks, steers at both ends in low. Built for rock, nothing else.', stats: { Power: 9, Flotation: 6, Flex: 10, Clearance: 10, Speed: 6, Stability: 7 }, load: lazy('tarantula') },
  { id: 'behemoth', jobs: 16, price: 40000, range: 3.6, name: 'Behemoth', kind: '6x6 big rig', text: 'Nine tonnes on six driven wheels. The rear pair walks like a rover and helps steer.', stats: { Power: 10, Flotation: 9, Flex: 8, Clearance: 9, Speed: 5, Stability: 8 }, load: lazy('behemoth') },
];
export const vehicle = id => VEHICLES.find(v => v.id === id) || VEHICLES[0];
