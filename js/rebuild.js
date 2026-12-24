// Rebuilding the region: what is broken, what each repair needs, and what it opens. DOM-free. Models live in js/rebuild-view.js.
import { POIS, LINKS } from './config.js';
// Sites on the lost roads. Filled in by placeSites() once the terrain exists; outposts are ordinary POIs.
export const SITES = [
  { id:'s_mill',  link:'mill',  end:-1, back:36, name:'Blackwater Bridge', r:13, biome:0, kind:'site' },
  { id:'s_dry',   link:'dry',   end:-1, back:39, name:'Dry Fork Bridge',   r:13, biome:1, kind:'site' },
  { id:'s_miner', link:'miner', end: 1, back:44, name:"Miner's Cut",       r:13, biome:2, kind:'site' },
  { id:'s_ember', link:'ember', end:-1, back:44, name:'Emberfall Pass',    r:13, biome:3, kind:'site' },
];
const L = (from, cargo, kg, cost, diff, title, text, trailer) => ({ from, cargo, kg, cost, diff, title, text, trailer: !!trailer });
// kind: timber | steel (bridges), slide (blocked pass), logs (corduroy road), station (outpost that becomes a depot)
export const PROJECTS = [
  { id:'mill', name:'Blackwater Bridge', kind:'timber', link:'mill', to:'s_mill', done:'Bridge open', opens:'Old Mill Road joins the sawmill to the Geothermal Station.', loads:[
    L('sawmill','timber',650,250,1,'Trestle posts','Heavy posts for the legs of the bridge. The gorge is just up the old road from the mill.'),
    L('sawmill','sawlogs',1500,600,2,'Bridge beams','Twelve long logs to lay across the trestles. Trailer work, but a short run.',1),
    L('sawmill','lumber',1400,700,2,'Deck planks','The last load. Once the deck is down you can drive straight across.',1)] },
  { id:'bogcamp', name:'Bog Outpost', kind:'station', to:'bogcamp', done:'Outpost open', opens:'Fuel, garage and trailer at the far end of the taiga.', loads:[
    L('sawmill','timber',650,300,3,'Shed frame','Posts and rafters. The road past the mill is soft, so keep your momentum.'),
    L('sawmill','barrels',560,450,3,'First fuel','Drums to fill the new tank. They slosh, so take the ford gently.')] },
  { id:'logs', name:'Bog Causeway', kind:'logs', to:'bogcamp', done:'Causeway laid', opens:'A log road over the mud holes between the sawmill and Bog Outpost.', loads:[
    L('sawmill','timber',650,300,3,'Causeway, near half','Logs for the first mud holes past the sawmill. The crew lays them as you unload.'),
    L('sawmill','sawlogs',1500,700,4,'Causeway, far half','A full trailer of logs for the deep holes by the outpost.',1)] },
  { id:'arch', name:'Redstone Arch', kind:'station', to:'arch', done:'Outpost open', opens:'Fuel, garage and trailer beside the arch.', loads:[
    L('mesa','crate',420,400,2,'Workshop tools','Everything for a small workshop. Watch the ledges in the wash.'),
    L('camp','tank',2400,900,3,'Fuel tank','A full-size tank on the trailer, all the way through the wash.',1)] },
  { id:'dry', name:'Dry Fork Bridge', kind:'steel', link:'dry', to:'s_dry', done:'Bridge open', opens:'Dry Fork Road joins the canyon to the desert.', loads:[
    L('camp','digger',1900,900,3,'Digger for the footings','They have to dig down to solid rock on both sides. The road up the wall is steep.',1),
    L('mesa','girders',2600,1600,3,'Steel girders','The heaviest load on the map. Low range and patience on the climb.',1),
    L('mesa','pipes',2200,1300,3,'Deck and railings','The last of the steel.',1)] },
  { id:'wreck', name:'Convoy Station', kind:'station', to:'wreck', done:'Outpost open', opens:'Fuel, garage and trailer deep in the dunes.', loads:[
    L('oasis','crate',380,500,3,'Shelter kit','Canvas, poles and tools. Air down before you leave the oasis.'),
    L('oasis','tank',2400,1100,4,'Fuel tank','Deep sand with two and a half tonnes behind you. Never stop facing uphill.',1)] },
  { id:'miner', name:"Miner's Cut", kind:'slide', link:'miner', to:'s_miner', done:'Pass open', opens:'A direct road from the Mesa Dig Site up to Frostfang Lodge.', loads:[
    L('mesa','digger',1900,900,3,'Digger for the slide','It clears the loose rock first. A short, steep climb from the dig site.',1),
    L('mesa','crate',260,800,3,'Blasting supplies','For the big boulders in the middle. Drive like you know what is in the box.'),
    L('camp','timber',700,700,3,'Shoring timber','Timber to hold the walls back once the road is clear.')] },
  { id:'vent', name:'Steam Vents', kind:'station', to:'vent', done:'Outpost open', opens:"Fuel, garage and trailer halfway round Devil's Clinker.", loads:[
    L('geo','drill',600,700,4,'Well pipe',"Across Devil's Clinker with long pipe on the back."),
    L('geo','barrels',560,700,4,'First fuel','The same road again with drums. Pick your line and crawl.')] },
  { id:'ember', name:'Emberfall Pass', kind:'slide', link:'ember', to:'s_ember', done:'Pass open', opens:'A road from the lava fields to the frozen lake.', loads:[
    L('geo','crate',260,900,3,'Blasting supplies','The road is cut off by lava rock near the top. Start with the biggest pieces.'),
    L('camp','digger',1900,1100,3,'Digger for the slide','A long climb on ash with the digger behind you.',1),
    L('geo','pipes',2200,1200,3,'Drainage pipe','Meltwater brought the slope down once. This keeps it up.',1)] },
  { id:'lake', name:'Frozen Lake Cabin', kind:'station', to:'lake', done:'Outpost open', opens:'Fuel, garage and trailer at the top of the pass.', loads:[
    L('lodge','timber',600,800,4,'Snow shed','Frame and roof for the pump. Deep snow the whole way.'),
    L('lodge','barrels',560,900,4,'First fuel','Drums across the traverse. Brake early on the ice.')] },
];
export const project = id => PROJECTS.find(p => p.id === id);
export const LOADS = PROJECTS.flatMap(p => p.loads.map((l, i) => ({ ...l, id: `${p.id}.${i}`, proj: p.id, step: i, to: p.to, pay: 0 })));
// work that only exists because something was rebuilt
export const OPENED = [
  { id:'o1', needs:'mill',  title:'Sulphur for the mill',  from:'geo',    to:'sawmill', cargo:'barrels',  kg:600,  pay:2900, diff:2, text:'Over the new bridge and down Old Mill Road. Fast money now that the road is open.' },
  { id:'o2', needs:'mill',  title:'Hall timbers',          from:'sawmill',to:'geo',     cargo:'lumber',   kg:1600, pay:5200, diff:3, text:'Framing for a new turbine hall. The bridge takes the weight.', trailer:true },
  { id:'o3', needs:'logs',  title:'Peat samples',          from:'bogcamp',to:'camp',    cargo:'crate',    kg:300,  pay:3000, diff:3, text:'Out across the causeway and home before they dry out.' },
  { id:'o4', needs:'dry',   title:'Steel for the oasis',   from:'mesa',   to:'oasis',   cargo:'girders',  kg:2600, pay:8200, diff:4, text:'Up the canyon wall, over the steel bridge and down into the sand.', trailer:true },
  { id:'o5', needs:'miner', title:'Core samples',          from:'mesa',   to:'lodge',   cargo:'crate',    kg:300,  pay:3600, diff:3, text:'Desert floor to snow line in one climb.' },
  { id:'o6', needs:'miner', title:'Lodge power set',       from:'mesa',   to:'lodge',   cargo:'generator',kg:2600, pay:9000, diff:4, text:'The big generator up the cut. Rear lock in before the steep part.', trailer:true },
  { id:'o7', needs:'ember', title:'Ice cores',             from:'lake',   to:'geo',     cargo:'crate',    kg:320,  pay:4800, diff:4, text:'They must not melt. Down the pass and straight to the station.' },
  { id:'o8', needs:'wreck', title:'Convoy salvage',        from:'wreck',  to:'camp',    cargo:'digger',   kg:1900, pay:7800, diff:4, text:'The digger has done its work out there. Bring it home through the dunes.', trailer:true },
];
export const BONUS = .04, GRAND = 25000;
export const steps = (s, id) => s.sites?.[id] || 0;
export const isBuilt = (s, id) => steps(s, id) >= project(id).loads.length;
export const builtCount = s => PROJECTS.reduce((n, p) => n + isBuilt(s, p.id), 0);

// world.sites comes from terrain-gen: centre of the break and its path. A site stands a little way back from it, on the side the loads come from.
export function placeSites(world) { for (const q of SITES) { const w = world.sites[q.link], p = w.path, i = Math.max(0, Math.min(p.n - 1, w.c + Math.round(q.end * q.back / p.ds))); q.x = p.x[i]; q.z = p.z[i]; q.y = p.y[i]; } }
// rebuilt outposts work like depots everywhere: pumps, garage, trailer, travel, radio calls
export function applyDepots(s) { for (const p of PROJECTS) if (p.kind === 'station') { const q = POIS.find(q => q.id === p.id); q.kind = isBuilt(s, p.id) ? 'depot' : 'outpost'; if (p.id === 'wreck' && q.kind === 'depot') q.name = p.name; } }
// stretches of lost road nobody can drive yet, for the reset-to-trail button
export const openLinks = s => LINKS.filter(l => isBuilt(s, l.id));
