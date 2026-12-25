// Gila hard dimensions + physics spec: a seventies-proportioned two-door 4x4 rebuilt as a rock crawler. Everything else is built around these numbers.
// Local metres, forward -Z, right +X, origin = top of the frame rails midway between the axles.
export const ZF = -1.30, ZR = 1.30, HT = .90, Y = -.36;      // axle lines, half track, hub height at ride height

export const SPEC = {
  mass: 2350, com: [0, .235, -.04],              // V8 over the front axle, everything heavy hung low
  inertia: [2950, 3050, 1080],
  wheelbase: 2.60, frontZ: ZF, rearZ: ZR, track: 1.80,
  tyreR: .535, tyreW: .37, rimR: .216, wheelMass: 72, axleMass: 165,   // 42 x 14.5 on a 17
  restHubY: Y, bump: .22, droop: .36, steerMax: .72,
  body: { front: -1.90, rear: 1.80, halfW: .86, bottom: -.09, hood: .68, roof: 1.23, cabFront: -.60, cabRear: 1.45 },
  winchMount: [0, .035, -1.93], hitch: [0, -.01, 1.86], exhaust: [.70, -.10, .565], snorkel: [.0, .70, -.80],
  headlights: [[-.575, .472, -1.76], [.575, .472, -1.76]], taillights: [[-.64, .46, 1.75], [.64, .46, 1.75]],
  roofLights: [[-.39, 1.285, -.44], [-.13, 1.285, -.44], [.13, 1.285, -.44], [.39, 1.285, -.44]],
  driverEye: [-.36, .985, .06], cams: { cockpit: { local: [-.36, .985, .06], look: [-.345, .02, -9] }, hood: { local: [0, 1.34, -.50], look: [0, .35, -9] } },
  gauge: { rpm: 7000, kmh: 160 }, camScale: .94, camH: .98,
  // collision spheres on the real outline: bumper, face, fenders, bonnet, cage, belt, sliders, tail, belly skids (last two)
  hull: 'gila', bodyPoints: [
    [-.36, .02, -1.80, .085], [.36, .02, -1.80, .085], [0, .02, -1.82, .085],
    [-.68, .47, -1.66, .085], [.68, .47, -1.66, .085], [-.72, .53, -1.10, .08], [.72, .53, -1.10, .08],
    [-.69, 1.215, -.34, .055], [.69, 1.215, -.34, .055], [-.68, 1.215, .50, .055], [.68, 1.215, .50, .055], [-.68, 1.21, 1.38, .055], [.68, 1.21, 1.38, .055],
    [-.74, .55, -.50, .07], [.74, .55, -.50, .07], [-.74, .55, .52, .07], [.74, .55, .52, .07],
    [-.82, -.085, -.50, .07], [.82, -.085, -.50, .07], [-.82, -.085, .0, .07], [.82, -.085, .0, .07], [-.82, -.085, .50, .07], [.82, -.085, .50, .07],
    [-.40, .01, 1.76, .075], [.40, .01, 1.76, .075], [-.73, .50, 1.68, .08], [.73, .50, 1.68, .08],
    [0, -.04, -.32, .115], [0, -.04, .44, .115],
  ],
  tune: {
    // very long travel, soft coils, bars that let go in low range: the axles follow the rock and the body stays level
    springK: 24500, springProg: 300000, damperBump: 3600, damperRebound: 5200, springBase: .56,
    arbF: 5200, arbR: 12500, arbLow: .02, suspFriction: 90, panhard: .10, antiSquat: .30, antiDive: .10, comDrop: .32,
    // sticky, tall, soft-carcass tyres
    tyreK: 420000, tyreC: 2500, kLong: 190000, kLat: 135000, latGrip: .96, loadSens: .06, relaxLat: .40,
    gripAll: 1.08, softGrip: 1.16, bellySoft: 170, plough: 8800,
    // big-block-feel petrol V8, 4-speed automatic behind a loose converter, doubled transfer case, 5.38 axles, lockers at both ends
    gears: [2.75, 1.57, 1.0, .75], reverse: 2.60, final: 5.38, low: 6.2, lowTop: 2,
    idle: 720, redline: 5600, torque: 400, na: 1, spool: [9000, 9900], curve: [[600, .66], [1000, .80], [1500, .90], [2000, .96], [2600, 1], [3200, .995], [4000, .95], [4800, .86], [5600, .70]],
    friction: [18, .035, .00006], overrun: .10,
    engineI: .30, turbineI: .12, wheelI: 17, converterK: .0078, converterRatio: 2.1,
    shiftUp: [1900, 5000], shiftDown: [1100, 2400], shiftMax: 5200,
    brakeF: 3900, brakeR: 3000, handbrake: 5200, brakeLSD: 700, topSpeed: 30.0,
    steerRate: 1.7, steerReturn: 2.6, latLimit: 8,
    aeroCdA: 2.7, winchPull: 54000, winchSpeed: .42, diffR: .172, tank: 84, fuelScale: 58, descent: .9,
  },
};
