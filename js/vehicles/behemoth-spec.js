// "Behemoth" — 6x6 long-nose big rig on a rover-style bogie: numbers shared by the physics, the camera rig and the builders.
// Frame rails sit 1.12 m above level ground; the hub line is 0.46 m below them. Three axles, all driven; the last one counter-steers.
const Z2 = 1.15, Z3 = 2.65, ZF = -2.30;
export const SPEC = {
  mass: 9200, com: [0, .52, .30],         // physics lowers it by tune.comDrop; ~1.35 m above ground, nose-heavy when empty
  inertia: [31000, 34500, 8600],
  axleZ: [ZF, Z2, Z3], rearSteer: .75,    // the last axle turns three quarters of the angle a perfect circle would ask for
  wheelbase: (Z2 + Z3) / 2 - ZF, frontZ: ZF, rearZ: (Z2 + Z3) / 2, track: 2.04,
  tyreR: .66, tyreW: .47, rimR: .29, wheelMass: 240, axleMass: 520,
  cargoAt: [0, 1.05, 1.80],
  restHubY: -.46, bump: .22, droop: .28,
  steerMax: .64,
  body: { holdT: 13500, front: -3.50, rear: 3.52, halfW: 1.24, bottom: -.22, hood: 1.24, roof: 2.12, cabFront: -1.62, cabRear: .12 },
  winchMount: [0, .06, -3.52], hitch: [0, -.06, 3.56], exhaust: [.93, 2.62, .30], snorkel: [-.93, 1.50, -1.70],
  headlights: [[-.985, .42, -3.235], [.985, .42, -3.235]], taillights: [[-1.02, .36, 3.50], [1.02, .36, 3.50]],
  roofLights: [[-.57, 2.265, -1.13], [-.19, 2.265, -1.13], [.19, 2.265, -1.13], [.57, 2.265, -1.13]],
  driverEye: [-.52, 1.62, -.86],
  gauge: { rpm: 3000, kmh: 120 }, camScale: 1.46, camH: 1.25,
  cams: {
    hood: { local: [0, 2.46, -.90], look: [0, 1.30, -10] },
    cockpit: { local: [-.52, 1.62, -.86], look: [-.46, .86, -9] },
    wheel: { local: [-3.05, .10, .05], look: [-.70, -.30, 2.30] },    // looks at the walking bogie, the part worth watching
  },
  // collision spheres [x,y,z,r]; the last two are the belly skids under gearbox and bogie frame
  hull: 'behemoth', bodyPoints: [
    [-1.05, .02, -3.33, .14], [1.05, .02, -3.33, .14], [0, .0, -3.38, .14], [-.52, .0, -3.38, .14], [.52, .0, -3.38, .14],            // bumper
    [-.62, 1.06, -3.12, .12], [.62, 1.06, -3.12, .12], [-1.08, .62, -3.05, .12], [1.08, .62, -3.05, .12],                              // nose, wings
    [-.80, 2.0, -1.16, .11], [.80, 2.0, -1.16, .11], [-.82, 2.0, .0, .11], [.82, 2.0, .0, .11],                                         // cab roof
    [-1.0, 1.15, -1.45, .11], [1.0, 1.15, -1.45, .11], [-1.0, .75, .0, .11], [1.0, .75, .0, .11],                                      // cab flanks
    [-1.05, -.12, -1.05, .13], [1.05, -.12, -1.05, .13], [-1.05, -.12, .20, .13], [1.05, -.12, .20, .13],                              // tanks and steps
    [-1.08, .62, .55, .11], [1.08, .62, .55, .11], [-1.08, .62, 3.38, .11], [1.08, .62, 3.38, .11], [-1.05, .62, 1.9, .10], [1.05, .62, 1.9, .10],                                        // deck
    [-.95, .12, 3.38, .13], [.95, .12, 3.38, .13], [0, .0, 3.40, .13],                                                                    // rear beam
    [0, -.22, -.55, .17], [0, -.20, .45, .16],
  ],
  tune: {
    portal: 0, diffR: .215, comDrop: .28, holdT: 9500,
    springK: 50000, springProg: 460000, springKR: 1.06, damperBump: 8800, damperRebound: 12500, dampR: .92, damperKnee: .8, springBase: .74,
    arbF: 60000, arbR: 30000, arbLow: .4, stopK: 6.4e5, stopK2: 1.2e7, suspFriction: 420, panhard: .16, antiSquat: .12, antiDive: .10,
    bogieStiff: .10, bogieTravel: .16,
    // 52-inch low-pressure balloon tyres
    tyreK: 760000, tyreC: 6600, kLong: 350000, kLat: 155000, relaxLong: .38, relaxLat: .58, latGrip: .88, loadSens: .022, softGrip: 1.34, firmGrip: .80, dig: .44, plough: 8600, mire: 1500, splash: 620, rutWall: .40,
    // 12.8 l turbo-diesel straight six, ten close gears, planetary hubs
    gripAll: 1.05, gears: [9.6, 7.25, 5.5, 4.2, 3.2, 2.45, 1.86, 1.42, 1.18, 1.0], reverse: 8.8, final: 6.1, low: 1.9, lowTop: 6,
    idle: 620, redline: 2300, engineI: 5.6, turbineI: .9, wheelI: 58, torque: 1950,
    curve: [[500, .60], [800, .86], [1000, .98], [1150, 1], [1500, 1], [1750, .92], [2000, .80], [2300, .60]], na: .50, spool: [800, 1400], lag: .26, friction: [92, .7, .0050],
    converterK: .085, converterRatio: 1.8, shiftUp: [1150, 1950], shiftDown: [820, 1150], shiftMax: 2250,
    brakeF: 13500, brakeR: 9800, handbrake: 15000, brakeLSD: 2000, topSpeed: 25.5, fuelScale: 96, tank: 300, descent: 1.1,
    steerRate: .85, steerReturn: 1.35, latLimit: 4.6,
    aeroCdA: 6.4, winchPull: 150000, winchSpeed: .28, winchK: 5.0e5, bellySoft: 300, bodyK: 1.6e6, damageScale: .42,
  },
};

// Voice for js/audio.js EngineDSP: a very big, slow, whistling turbo six
export const ENGINE = { cyl: 6, redline: 2300, size: 1.0, clatter: 1.0, turbo: 1.5, uneven: .35, bark: 1.0, intake: 1.0, bass: 1.8 };
