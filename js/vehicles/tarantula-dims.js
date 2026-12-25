// Tarantula hard dimensions + physics spec: a bare tube-frame competition crawler. Everything else is built around these numbers.
// Local metres, forward -Z, right +X, origin = a hand's width above the belly midway between the axles.
export const ZF = -1.46, ZR = 1.46, HT = 1.02, Y = -.28;      // axle lines, half track, hub height at ride height

export const SPEC = {
  open: true,                                    // no glass anywhere
  mass: 1980, com: [0, .045, -.06],              // no body, no doors: the axles and the wet tyres are half the weight
  inertia: [2500, 2750, 760],
  wheelbase: 2.92, frontZ: ZF, rearZ: ZR, track: 2.04,
  tyreR: .550, tyreW: .385, rimR: .216, wheelMass: 80, axleMass: 178,   // 43 x 15 on a 17
  restHubY: Y, bump: .25, droop: .41, steerMax: .74, rearSteer: .62,    // hydraulic rams at both ends; the rear one only wakes up in low range
  shaftK: .74, shockK: 5.6,
  body: { front: -1.70, rear: 1.58, halfW: .70, bottom: -.13, hood: .48, roof: 1.09, cabFront: -.60, cabRear: .56 },
  winchMount: [0, .06, -1.70], hitch: [0, -.01, 1.66], exhaust: [.30, .30, 1.60], snorkel: [.0, .52, -.98],
  headlights: [[-.262, .165, -1.66], [.262, .165, -1.66]], taillights: [[-.285, .225, 1.545], [.285, .225, 1.545]],
  roofLights: [[-.33, 1.085, -.26], [-.11, 1.095, -.26], [.11, 1.095, -.26], [.33, 1.085, -.26]],
  driverEye: [-.31, .925, .03], cams: { cockpit: { local: [-.31, .925, .03], look: [-.30, .02, -9] }, hood: { local: [0, 1.17, -.34], look: [0, .30, -9] } },
  gauge: { rpm: 8000, kmh: 160 }, camScale: .95, camH: .94,
  // collision spheres on the tubes: nose, bonnet line, shock towers, cage, belt, sliders, tail, belly skids (last two)
  hull: 'tarantula', bodyPoints: [
    [-.22, .02, -1.60, .06], [.22, .02, -1.60, .06], [-.22, .25, -1.60, .06], [.22, .25, -1.60, .06],
    [-.46, .62, -1.35, .06], [.46, .62, -1.35, .06], [-.38, .44, -.78, .05], [.38, .44, -.78, .05],
    [-.49, 1.03, -.16, .05], [.49, 1.03, -.16, .05], [-.50, 1.06, .52, .05], [.50, 1.06, .52, .05],
    [-.63, .44, -.38, .05], [.63, .44, -.38, .05], [-.63, .43, .44, .05], [.63, .43, .44, .05],
    [-.66, .02, -.46, .055], [.66, .02, -.46, .055], [-.67, .02, .0, .055], [.67, .02, .0, .055], [-.67, .02, .38, .055], [.67, .02, .38, .055],
    [-.47, .62, 1.33, .06], [.47, .62, 1.33, .06], [-.26, .05, 1.48, .06], [.26, .05, 1.48, .06], [-.27, .34, 1.48, .06], [.27, .34, 1.48, .06],
    [0, -.06, -.40, .09], [0, -.06, .44, .09],
  ],
  tune: {
    // air-light body on very long coilovers: soft at first, a lot of rebound damping, bars loose in low range
    springK: 17800, springProg: 260000, damperBump: 2900, damperRebound: 4700, springBase: .56,
    arbF: 3600, arbR: 10500, arbLow: .02, suspFriction: 90, panhard: .02, antiSquat: .34, antiDive: .12, comDrop: .30,
    // sticky competition compound on a flexing carcass
    tyreK: 380000, tyreC: 2300, kLong: 190000, kLat: 130000, latGrip: .96, loadSens: .05, relaxLat: .42,
    gripAll: 1.13, softGrip: 1.14, bellySoft: 170, plough: 7600,
    // injected alloy V8, three-speed automatic behind a loose converter, doubled transfer case, 5.38 axles, spools at both ends
    gears: [2.48, 1.48, 1.0], reverse: 2.08, final: 5.38, low: 6.8, lowTop: 2,
    idle: 780, redline: 6400, torque: 415, na: 1, spool: [9000, 9900], curve: [[600, .58], [1000, .72], [1500, .84], [2200, .93], [3000, .98], [3800, 1], [4600, .985], [5400, .93], [6400, .78]],
    friction: [16, .032, .00005], overrun: .10,
    engineI: .22, turbineI: .10, wheelI: 20, converterK: .0076, converterRatio: 2.2,
    shiftUp: [2100, 5700], shiftDown: [1200, 2700], shiftMax: 5900,
    brakeF: 4000, brakeR: 3400, handbrake: 5400, brakeLSD: 700, topSpeed: 31.0,
    steerRate: 1.9, steerReturn: 2.9, latLimit: 8,
    aeroCdA: 2.5, winchPull: 48000, winchSpeed: .48, diffR: .172, tank: 60, fuelScale: 58, descent: .9,
  },
};
