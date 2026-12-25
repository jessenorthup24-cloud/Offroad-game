// "Ironhorn" — portal-axle utility truck: numbers shared by the physics, the camera rig and the builders.
// Frame rails sit 1.05 m above level ground; hubs are 0.47 m below them, the axle housings 0.15 m above the hub line.
export const SPEC = {
  mass: 4600, com: [0, .30, -.17],        // physics lowers it by tune.comDrop; ~1.15 m above ground, cab-heavy when empty
  inertia: [10200, 10900, 3500],
  wheelbase: 2.90, frontZ: -1.45, rearZ: 1.45, track: 1.84,
  tyreR: .61, tyreW: .40, rimR: .263, wheelMass: 145, axleMass: 310,
  restHubY: -.47, bump: .25, droop: .30,
  steerMax: .67,
  body: { holdT: 8200, front: -2.50, rear: 2.54, halfW: 1.08, bottom: -.20, hood: .92, roof: 1.83, cabFront: -1.80, cabRear: -.36 },
  winchMount: [0, .32, -2.52], hitch: [0, .0, 2.55], exhaust: [.78, 2.02, .06], snorkel: [.42, 2.10, -.06],
  headlights: [[-.80, .135, -2.48], [.80, .135, -2.48]], taillights: [[-.86, .27, 2.55], [.86, .27, 2.55]],
  roofLights: [[-.45, 1.905, -1.47], [-.15, 1.905, -1.47], [.15, 1.905, -1.47], [.45, 1.905, -1.47]],
  driverEye: [-.47, 1.42, -.98],
  gauge: { rpm: 3000, kmh: 120 }, camScale: 1.22, camH: 1.32,
  cams: {
    hood: { local: [0, 2.14, -.72], look: [0, 1.20, -9] },
    cockpit: { local: [-.47, 1.42, -.98], look: [-.42, .62, -9] },
    wheel: { local: [-2.65, -.10, .55], look: [-.60, -.30, -2.6] },
  },
  // collision spheres [x,y,z,r]; the last two are the belly skids under gearbox and rear frame
  hull: 'ironhorn', bodyPoints: [
    [-.95, .13, -2.38, .12], [.95, .13, -2.38, .12], [0, .10, -2.37, .13], [-.48, .10, -2.37, .13], [.48, .10, -2.37, .13],   // front beam
    [-.68, .78, -2.02, .11], [.68, .78, -2.02, .11],                                                          // nose
    [-.76, 1.73, -1.44, .10], [.76, 1.73, -1.44, .10], [-.76, 1.73, -.54, .10], [.76, 1.73, -.54, .10],       // cab roof
    [-.93, .88, -1.72, .10], [.93, .88, -1.72, .10], [-.93, .60, -.50, .10], [.93, .60, -.50, .10],           // cab flanks
    [-.93, .00, -.52, .10], [.93, .00, -.52, .10], [-.94, -.14, .20, .11], [.94, -.14, .20, .11], [-.94, -.14, .66, .11], [.94, -.14, .66, .11],             // steps, lockers and tank
    [-1.00, .48, .38, .10], [1.00, .48, .38, .10], [-1.00, .48, 2.42, .10], [1.00, .48, 2.42, .10], [-1.00, .82, 2.42, .09], [1.00, .82, 2.42, .09], [-1.00, .82, .38, .09], [1.00, .82, .38, .09], // flatbed
    [-.87, .05, 2.41, .11], [.87, .05, 2.41, .11], [0, .05, 2.43, .11],                                                            // rear beam
    [0, -.20, -.40, .15], [0, -.17, .55, .14],
  ],
  tune: {
    portal: .15, diffR: .195, comDrop: .20,
    // long soft coils, narrow spring base, thin bars: the axles do the work and the body follows slowly
    springK: 37000, springProg: 360000, springKR: 1.3, damperBump: 5400, damperRebound: 7800, dampR: 1.2, damperKnee: .8, springBase: .58,
    arbF: 27000, arbR: 14000, arbLow: .3, stopK: 4.2e5, stopK2: 9e6, suspFriction: 260, panhard: .17, antiSquat: .10, antiDive: .08,
    // tall 48-inch bar-tread tyres
    tyreK: 640000, tyreC: 4300, kLong: 280000, kLat: 118000, relaxLong: .36, relaxLat: .56, latGrip: .85, loadSens: .025, softGrip: 1.30, firmGrip: .78, dig: .50, plough: 7600, mire: 1500, splash: 520, rutWall: .42,
    // 6.4 l turbo-diesel six, eight close gears, portal-reduction axles
    gripAll: 1.05, gears: [6.36, 4.88, 3.75, 2.88, 2.21, 1.70, 1.30, 1.0], reverse: 5.6, final: 6.45, low: 2.2, lowTop: 5,
    idle: 700, redline: 2600, engineI: 3.2, turbineI: .55, wheelI: 30, torque: 900,
    curve: [[600, .64], [900, .84], [1200, .97], [1350, 1], [1700, 1], [2000, .90], [2300, .77], [2600, .62]], na: .52, spool: [850, 1600], lag: .22, friction: [48, .36, .0024],
    converterK: .031, converterRatio: 1.75, shiftUp: [1300, 2250], shiftDown: [950, 1300], shiftMax: 2550,
    brakeF: 8600, brakeR: 6200, handbrake: 11000, brakeLSD: 1300, topSpeed: 26.1, fuelScale: 56, tank: 160, descent: 1.1,
    steerRate: .95, steerReturn: 1.45, latLimit: 5.2,
    aeroCdA: 4.4, winchPull: 92000, winchSpeed: .30, winchK: 3.6e5, bellySoft: 220, bodyK: 1.0e6, damageScale: .55,
  },
};

// Voice for js/audio.js EngineDSP: a big, slow, knocking turbo six
export const ENGINE = { cyl: 6, redline: 2600, size: .72, clatter: 1.1, turbo: 1.2, uneven: .5, bark: .8, intake: .9, bass: 1.4 };
