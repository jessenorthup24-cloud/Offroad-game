// "Thunderhead": unlimited desert truck. Hard dimensions + physics. Local metres, forward -Z, right +X, origin = top of the frame tubes midway between the axles.
export const ZF = -1.575, ZR = 1.575, HT = 1.07, Y = -.10;      // axle lines, half track, hub height at ride height
export const SPEC = {
  leisure: true, open: true, rwd: true, spool: true, noLow: true, ind: [1, 0],
  mass: 2600, com: [0, .36, .12],                                 // engine set back behind the front axle, fuel, radiator and spares hang over the rear one
  inertia: [5000, 5300, 1250],
  wheelbase: 3.15, frontZ: ZF, rearZ: ZR, track: HT * 2,
  tyreR: .508, tyreW: .330, rimR: .216, wheelMass: 58, axleMass: 104,
  restHubY: Y, bump: .42, droop: .28, steerMax: .62,
  shaftK: 1.4, shockK: 9,
  body: { front: -2.42, rear: 2.52, halfW: 1.24, bottom: -.13, hood: .88, roof: 1.42, cabFront: -.66, cabRear: .62 },
  winchMount: [0, .10, -2.45], hitch: [0, .13, 2.56], exhaust: [.49, .63, 2.35], snorkel: [0, 1.45, .0],
  headlights: [[-.67, .42, -2.27], [.67, .42, -2.27]], taillights: [[-.94, .70, 2.45], [.94, .70, 2.45]],
  roofLights: [[-.42, 1.446, -.38], [-.14, 1.446, -.38], [.14, 1.446, -.38], [.42, 1.446, -.38]],
  driverEye: [-.36, 1.12, .10], cams: { cockpit: { local: [-.36, 1.12, .06], look: [-.33, .30, -9] }, hood: { local: [0, 1.54, -.30], look: [0, .55, -9] } },
  gauge: { rpm: 9000, kmh: 260 }, camScale: 1.0, camH: 1.02,
  hull: 'thunderhead', bodyPoints: [
    [-.30, .08, -2.41, .06], [.30, .08, -2.41, .06], [-.55, .13, -2.37, .06], [.55, .13, -2.37, .06], [-.50, .46, -2.25, .08], [.50, .46, -2.25, .08], [-.93, .50, -2.16, .08], [.93, .50, -2.16, .08],
    [-1.14, .82, -1.80, .09], [1.14, .82, -1.80, .09], [-1.16, .84, -1.40, .09], [1.16, .84, -1.40, .09], [-1.05, .83, -1.00, .09], [1.05, .83, -1.00, .09], [-.90, .13, -.80, .07], [.90, .13, -.80, .07],
    [-.62, 1.31, -.30, .08], [.62, 1.31, -.30, .08], [-.63, 1.31, .56, .08], [.63, 1.31, .56, .08], [-.51, 1.445, -.40, .045], [.51, 1.445, -.40, .045], [-.86, .76, .00, .08], [.86, .76, .00, .08],
    [-.84, .00, -.55, .07], [.84, .00, -.55, .07], [-.85, .00, .00, .07], [.85, .00, .00, .07], [-.85, .00, .55, .07], [.85, .00, .55, .07],
    [-1.15, .83, 1.25, .09], [1.15, .83, 1.25, .09], [-1.16, .83, 1.90, .09], [1.16, .83, 1.90, .09], [-1.04, .78, 2.36, .09], [1.04, .78, 2.36, .09], [-.94, .51, 2.38, .07], [.94, .51, 2.38, .07],
    [-.43, .17, 2.52, .06], [.43, .17, 2.52, .06], [-.55, .42, 2.48, .06], [.55, .42, 2.48, .06], [-.33, 1.22, 1.85, .12], [.33, 1.22, 1.85, .12],
    [0, -.04, -1.60, .09], [0, -.04, -.75, .10], [0, -.04, .35, .10],
  ],
  tune: {
    // long, soft coil-overs and big bypasses: little rate, much damping, the last third is hydraulic stop
    springK: 15200, springProg: 72000, damperBump: 5500, damperRebound: 8000, damperKnee: 1.6, springKR: 1.06, dampR: 1.08, springBase: .72,
    arbF: 20000, arbR: 3000, suspFriction: 80, panhard: .16, antiSquat: .30, antiDive: .22, comDrop: .12, stopK: 1e5, stopK2: 1.1e6,
    tyreK: 420000, tyreC: 3800, kLong: 220000, kLat: 120000, latGrip: .76, relaxLong: .40, relaxLat: .32, loadSens: .06, gripAll: 1.5, softGrip: 1.22, plough: 8000, mire: 1500, splash: 340, dig: .6,
    gears: [2.55, 1.95, 1.56, 1.31, 1.14, 1.02], reverse: 2.9, final: 6.05, low: 1, lowTop: 6, holdT: 8000,
    idle: 950, redline: 7600, torque: 1000, na: 1, spool: [15000, 16000], curve: [[900, .50], [1800, .66], [2800, .80], [3800, .92], [4800, .985], [5500, 1], [6300, .985], [7100, .945], [7600, .88]],
    friction: [24, .045, .00006], overrun: .13, engineI: .24, turbineI: .11, wheelI: 11.5, converterK: .0062, converterRatio: 1.85,
    shiftUp: [2600, 6350], shiftDown: [1700, 3900], shiftMax: 7300,
    brakeF: 5500, brakeR: 2200, handbrake: 5600, brakeLSD: 0, topSpeed: 60.6, steerRate: 2.8, steerReturn: 5, latLimit: 7.4,
    aeroCdA: 2.1, winchPull: 1, winchSpeed: .1, diffR: .19, tank: 240, fuelScale: 220, descent: 0, damageScale: .25,
    airTrim: 5, slipMax: 1.4, caster: .79, yawHelp: .5, wheelie: .5, stoppie: .5,
  },
};
