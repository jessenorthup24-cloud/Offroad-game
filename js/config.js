// Shared contract: world layout, biomes, surfaces, vehicle spec, quality tiers. LEAD-OWNED — do not edit from a team module.
// Units: metres, kg, seconds, radians, newtons. +Y up, +X east, +Z south. Vehicle local frame: forward = -Z, right = +X.
export const WORLD = { size: 2048, half: 1024, playHalf: 930, gravity: 9.81, seed: 1337 };

// Ground material layers == texture array layers (assets/ground/NN_a.webp = albedo sRGB, NN_n.webp = R:normal.x G:normal.y B:height)
export const LAYER = { FOREST:0, MOSS:1, DIRT:2, MUD:3, GRAVEL:4, CLIFF:5, SANDSTONE:6, DESERT:7, DUNE:8, SNOW:9, BASALT:10, ASH:11 };

// Physical behaviour per layer. mu: peak tyre friction. slide: fraction of mu kept at full slip. roll: rolling resistance coeff.
// bearing: load capacity of the soft part (kPa at 0.1 m sink; high = firm). drag: ploughing drag multiplier when sunk. dust: particle type
export const SURFACE = [
  { name:'Forest floor', mu:.72, slide:.80, roll:.030, bearing:260, drag:1.0, dust:'leaf', audio:'dirt' },
  { name:'Moss',         mu:.62, slide:.78, roll:.030, bearing:240, drag:1.0, dust:'dirt', audio:'dirt' },
  { name:'Dirt',         mu:.80, slide:.82, roll:.022, bearing:420, drag:1.0, dust:'dust', audio:'dirt' },
  { name:'Mud',          mu:.42, slide:.72, roll:.090, bearing:70,  drag:1.9, dust:'mud',  audio:'mud'  },
  { name:'Gravel',       mu:.74, slide:.84, roll:.026, bearing:500, drag:1.0, dust:'dust', audio:'gravel' },
  { name:'Rock',         mu:.98, slide:.86, roll:.014, bearing:9e3, drag:1.0, dust:'none', audio:'rock' },
  { name:'Slickrock',    mu:1.05,slide:.88, roll:.014, bearing:9e3, drag:1.0, dust:'dust', audio:'rock' },
  { name:'Desert soil',  mu:.76, slide:.82, roll:.026, bearing:360, drag:1.0, dust:'dust', audio:'dirt' },
  { name:'Dune sand',    mu:.56, slide:.86, roll:.060, bearing:105, drag:1.35,dust:'sand', audio:'sand' },
  { name:'Snow',         mu:.36, slide:.78, roll:.055, bearing:85,  drag:1.15,dust:'snow', audio:'snow' },
  { name:'Basalt',       mu:.94, slide:.85, roll:.016, bearing:9e3, drag:1.0, dust:'none', audio:'rock' },
  { name:'Volcanic ash', mu:.58, slide:.84, roll:.050, bearing:130, drag:1.3, dust:'ash',  audio:'sand' },
];

export const BIOME = { TAIGA:0, CANYON:1, ALPINE:2, VOLCANIC:3, DUNES:4 };
// centre + radius of influence; terrain blends with noise-warped weights. Hub meadow sits on the taiga foothills at the origin.
export const BIOMES = [
  { id:0, key:'taiga',    name:'Blackwater Taiga', x:-430, z: 470, tag:'Bottomless mud, bogs and river fords' },
  { id:1, key:'canyon',   name:'Redstone Canyon',  x: 610, z: -90, tag:'Slickrock ledges, mesas and a dry wash' },
  { id:2, key:'alpine',   name:'Frostfang Pass',   x:  30, z:-640, tag:'Deep snow, switchbacks and a frozen lake' },
  { id:3, key:'volcanic', name:'Emberfall Flats',  x:-640, z:-240, tag:'Lava rock, ash fields and steam vents' },
  { id:4, key:'dunes',    name:'Saffron Sea',      x: 520, z: 620, tag:'Towering dunes and soft sand' },
];

// Points of interest. Terrain flattens/eases a pad of radius r at each; environment dresses them; missions use them.
export const POIS = [
  { id:'camp',    name:'Base Camp',         x:   0, z:   0, r:34, biome:0, kind:'camp'   },
  { id:'sawmill', name:'Old Sawmill',       x:-330, z: 330, r:24, biome:0, kind:'depot'  },
  { id:'bogcamp', name:'Bog Outpost',       x:-640, z: 650, r:18, biome:0, kind:'outpost'},
  { id:'t_taiga', name:'Taiga Lookout',     x:-180, z: 690, r:14, biome:0, kind:'tower'  },
  { id:'mesa',    name:'Mesa Dig Site',     x: 520, z:-300, r:22, biome:1, kind:'depot'  },
  { id:'arch',    name:'Redstone Arch',     x: 790, z: -60, r:20, biome:1, kind:'outpost'},
  { id:'t_canyon',name:'Canyon Lookout',    x: 640, z: 150, r:14, biome:1, kind:'tower'  },
  { id:'lodge',   name:'Frostfang Lodge',   x: 130, z:-520, r:22, biome:2, kind:'depot'  },
  { id:'lake',    name:'Frozen Lake Cabin', x:-190, z:-760, r:18, biome:2, kind:'outpost'},
  { id:'t_alpine',name:'Summit Lookout',    x: 190, z:-800, r:14, biome:2, kind:'tower'  },
  { id:'geo',     name:'Geothermal Station',x:-560, z:-120, r:24, biome:3, kind:'depot'  },
  { id:'vent',    name:'Steam Vents',       x:-800, z:-420, r:20, biome:3, kind:'outpost'},
  { id:'t_volc',  name:'Ember Lookout',     x:-500, z:-440, r:14, biome:3, kind:'tower'  },
  { id:'oasis',   name:'Saffron Oasis',     x: 420, z: 500, r:26, biome:4, kind:'depot'  },
  { id:'wreck',   name:'Buried Convoy',     x: 740, z: 720, r:20, biome:4, kind:'outpost'},
  { id:'t_dunes', name:'Dune Lookout',      x: 610, z: 470, r:14, biome:4, kind:'tower'  },
];

// Trails: control points [x,z]; Catmull-Rom through them. Terrain cuts a drivable bed (w = width). diff 1 easy .. 5 brutal.
export const TRAILS = [
  { id:'taiga_main', name:'Timber Haul Road',  biome:0, w:7,  diff:2, pts:[[0,0],[-70,90],[-190,150],[-250,250],[-330,330],[-440,400],[-500,520],[-640,650]] },
  { id:'taiga_bog',  name:'Drowned Mile',      biome:0, w:6,  diff:4, pts:[[-330,330],[-300,430],[-360,540],[-300,640],[-180,690]] },
  { id:'canyon_main',name:'Redstone Wash',     biome:1, w:8,  diff:2, pts:[[0,0],[110,-30],[240,10],[360,-60],[450,-190],[520,-300],[640,-250],[700,-150],[790,-60]] },
  { id:'canyon_rim', name:'Rimrock Staircase', biome:1, w:6,  diff:5, pts:[[790,-60],[740,40],[640,150],[520,110],[430,20],[360,-60]] },
  { id:'alpine_main',name:'Frostfang Climb',   biome:2, w:7,  diff:3, pts:[[0,0],[20,-110],[-60,-210],[40,-300],[-20,-400],[130,-520]] },
  { id:'alpine_top', name:'Whiteout Traverse', biome:2, w:6,  diff:4, pts:[[130,-520],[60,-610],[-60,-650],[-190,-760],[-40,-830],[80,-770],[190,-800]] },
  { id:'volc_main',  name:'Cinder Road',       biome:3, w:7,  diff:2, pts:[[0,0],[-120,-40],[-240,-20],[-360,-90],[-460,-70],[-560,-120]] },
  { id:'volc_crawl', name:"Devil's Clinker",   biome:3, w:6,  diff:5, pts:[[-560,-120],[-680,-180],[-740,-310],[-800,-420],[-690,-500],[-580,-520],[-500,-440],[-460,-290],[-560,-120]] },
  { id:'dunes_main', name:'Caravan Route',     biome:4, w:9,  diff:2, pts:[[0,0],[90,110],[180,230],[290,330],[350,430],[420,500]] },
  { id:'dunes_run',  name:'Saffron Run',       biome:4, w:10, diff:3, pts:[[420,500],[510,590],[620,640],[740,720],[800,600],[720,500],[610,470],[500,420],[420,500]] },
];

// Lost roads between regions. Carved after everything else, so the rest of the world does not move. at = where along the road it is broken (0..1).
// gorge: { half: half span, deep, len: half length of the ravine, water }   notch: { h: height of the ridge the pass cuts through }
export const LINKS = [
  { id:'mill',  name:'Old Mill Road',  biome:0, w:7, diff:2, at:.50, gorge:{ half:14, deep:11, len:118, water:1.1 }, pts:[[-330,330],[-345,268],[-405,228],[-470,190],[-530,130],[-552,60],[-540,0],[-515,-55],[-560,-120]] },
  { id:'dry',   name:'Dry Fork Road',  biome:1, w:9, diff:3, at:.42, gorge:{ half:17, deep:19, len:105 }, pts:[[305,-30],[350,20],[362,80],[340,150],[345,215],[375,290],[400,360],[424,430],[420,500]] },
  { id:'miner', name:"Miner's Cut",    biome:2, w:9, diff:3, at:.50, notch:{ h:17 }, pts:[[130,-520],[165,-470],[205,-415],[255,-378],[330,-372],[385,-400],[430,-372],[470,-335],[520,-300]] },
  { id:'ember', name:'Emberfall Pass', biome:3, w:9, diff:3, at:.70, notch:{ h:17 }, pts:[[-464,-72],[-425,-125],[-388,-185],[-380,-260],[-382,-335],[-372,-415],[-400,-490],[-396,-570],[-392,-640],[-362,-690],[-338,-740],[-285,-765],[-235,-772],[-190,-760]] },
];

// "Bulldog" — original fictional 4x4 expedition truck. Solid axles, coil links, 40-inch mud tyres. Both physics and art read this.
export const TRUCK = {
  mass: 2750, com: [0, .30, .05],          // centre of mass relative to body origin
  inertia: [4600, 5200, 1500],             // pitch(x) yaw(y) roll(z)
  // Body origin = frame centre: midway between axles, at top of frame rails.
  wheelbase: 3.05, frontZ: -1.525, rearZ: 1.525, track: 1.74,   // hub-centre to hub-centre laterally
  tyreR: .51, tyreW: .36, rimR: .22, wheelMass: 62, axleMass: 120,
  restHubY: -.42,                          // hub height relative to origin at static ride height
  bump: .20, droop: .26,                   // hub travel up/down from rest
  steerMax: .62,                           // rad, front only
  // body envelope (relative to origin) for collision and modelling
  body: { front:-2.28, rear:2.22, halfW:.95, bottom:-.12, hood:.82, roof:1.62, cabFront:-.62, cabRear:.78 },
  winchMount: [0, .06, -2.36], hitch: [0, .02, 2.28], exhaust: [.72, -.02, 2.05], snorkel: [.98, 1.62, -.62],
  headlights: [[-.66,.50,-2.24],[.66,.50,-2.24]], taillights: [[-.82,.48,2.23],[.82,.48,2.23]], roofLights:[[-.45,1.76,-.55],[-.15,1.76,-.55],[.15,1.76,-.55],[.45,1.76,-.55]],
  driverEye: [-.38, 1.22, .02],            // cockpit camera
};

// Quality tiers. Target devices: low = budget tablet (Kompanio 540, 4 GB), high = Galaxy S24 Ultra, ultra = desktop GPU.
export const QUALITY = {
  low:   { name:'low',   mobile:true, bloom:true, texSize:512,  dprMax:1.35, shadow:1280, shadowRange:31,  terrainNear:.50, trees:.5, grass:.4,  grassDist:26,  rocks:.6, particles:.5, post:false, aniso:2, viewDist:1500, reflections:false },
  medium:{ name:'medium',mobile:true, bloom:true, texSize:1024, dprMax:1.6, shadow:1536, shadowRange:70,  terrainNear:.33, trees:.7,  grass:.45, grassDist:38,  rocks:.8, particles:.7, post:true,  aniso:4, viewDist:2200, reflections:false },
  high:  { name:'high',  texSize:1024, dprMax:1.6,  shadow:2048, shadowRange:85,  terrainNear:.25, trees:1,   grass:1,   grassDist:60,  rocks:1,  particles:1,  post:true,  aniso:8, viewDist:2600, reflections:true },
  ultra: { name:'ultra', pc:2, texSize:1024, dprMax:2.0,  shadow:4096, shadowRange:110, terrainNear:.20, trees:1.4, grass:1.9, grassDist:85,  rocks:1.2,particles:1.4,post:true,  aniso:16,viewDist:3000, reflections:true },
  // extreme = ultra plus everything a strong desktop card can carry; name stays 'ultra' so every other module treats it as the top tier
  extreme:{ name:'ultra', pc:3, texSize:1024, dprMax:2.0, shadow:4096, shadowRange:110, terrainNear:.20, trees:1.5, grass:2.8, grassDist:110, rocks:1.35,particles:1.8,post:true, aniso:16,viewDist:3000, reflections:true },
};
