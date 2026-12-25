// "Javelina": 1000 cc V-twin 4x4 sport quad with its rider. Local metres, forward -Z, right +X, origin = belly skid height midway between the axles.
export const ZF = -.665, ZR = .665, HT = .525, Y = .035;      // axle lines, half track, hub height at ride height
export const SPEC = {
  leisure: true, ride: true, open: true, ind: [1, 1],
  mass: 455, com: [0, .29, .03], inertia: [165, 118, 78],      // quad 369 kg, rider 86
  wheelbase: ZR - ZF, frontZ: ZF, rearZ: ZR, track: HT * 2,
  tyreR: .343, tyreW: .254, rimR: .178, wheelMass: 17, axleMass: 12,   // 27 x 9 / 27 x 11 on 14s
  restHubY: Y, bump: .14, droop: .15, steerMax: .52,
  body: { front: -1.10, rear: 1.06, halfW: .62, bottom: .12, hood: .60, roof: 1.42, cabFront: -.35, cabRear: .50 },
  winchMount: [0, .16, -1.10], hitch: [0, .12, 1.06], exhaust: [.06, .383, 1.04], snorkel: [0, .70, -.42],
  headlights: [[-.21, .455, -.955], [.21, .455, -.955]], taillights: [[-.27, .515, 1.03], [.27, .515, 1.03]], roofLights: [],
  driverEye: [0, 1.31, -.06], cams: { cockpit: { local: [0, 1.38, -.05], look: [0, -1.5, -9] }, hood: { local: [0, 1.00, -.46], look: [0, -1.3, -9] }, wheel: { local: [-1.55, .06, .30], look: [-.40, -.06, -1.70] } },
  gauge: { rpm: 10000, kmh: 160 }, camScale: .58, camH: .82,
  hull: 'javelina', bodyPoints: [
    [-.40, .22, -1.05, .05], [.40, .22, -1.05, .05], [0, .16, -1.05, .05], [-.40, .36, -1.06, .05], [.40, .36, -1.06, .05], [0, .52, -.95, .07],
    [-.55, .50, -.80, .06], [.55, .50, -.80, .06], [-.55, .48, -.50, .05], [.55, .48, -.50, .05],
    [-.50, .10, -.18, .05], [.50, .10, -.18, .05], [-.50, .10, .18, .05], [.50, .10, .18, .05],
    [-.55, .50, .55, .06], [.55, .50, .55, .06], [-.52, .50, .88, .06], [.52, .50, .88, .06], [-.22, .30, 1.00, .06], [.22, .30, 1.00, .06], [0, .60, .98, .06],
    [-.43, .87, -.24, .05], [.43, .87, -.24, .05], [0, .78, -.42, .08],
    [0, 1.39, -.11, .14], [-.24, 1.09, .02, .11], [.24, 1.09, .02, .11], [0, .92, .14, .16], [-.28, .55, -.16, .09], [.28, .55, -.16, .09],
    [0, .08, -.26, .08], [0, .08, .28, .08],
  ],
  tune: {
    // 290 mm of travel on light coilovers; stiffens late, plenty of rebound so it lands and stays down
    springK: 9000, springProg: 420000, damperBump: 900, damperRebound: 1300, damperKnee: 1.3, springBase: .44, arbF: 800, arbR: 800, arbLow: .5, suspFriction: 14, stopK: 52000, stopK2: 1.3e6, panhard: .04, antiSquat: .14, antiDive: .08, comDrop: .04,
    // soft 6-ply tyres at low pressure: big footprint for the weight
    tyreK: 98000, tyreC: 850, kLong: 62000, kLat: 60000, latGrip: .86, relaxLat: .36, scrub: .30, loadSens: .02, gripAll: 1.04, softGrip: 1.36, bellySoft: 60, plough: 1100, splash: 80, mire: 120, bodyMu: .45,
    // CVT: one long pull behind a clutch that lets the twin flare, plus three overlapping steps, so the revs never fall far
    gears: [2.05, 1.48, 1.10, .84], reverse: 1.9, final: 9.6, low: 2.1, lowTop: 2,
    idle: 1250, redline: 8600, torque: 90, na: 1, spool: [15000, 16000], curve: [[1000, .62], [2000, .80], [3500, .93], [5200, 1], [6500, .985], [7600, .90], [8600, .72]],
    friction: [2.6, .008, .0000085], overrun: .035, engineI: .018, turbineI: .012, wheelI: 1.25, converterK: .00030, converterRatio: 1.9,
    shiftUp: [3600, 7800], shiftDown: [1900, 4000], shiftMax: 8300,
    brakeF: 330, brakeR: 250, handbrake: 420, holdT: 420, brakeLSD: 130, topSpeed: 35.2, steerRate: 2.6, steerReturn: 4.4, latLimit: 10.5, steerMin: .008,
    aeroCdA: 1.05, winchPull: 1, winchSpeed: .1, diffR: .07, tank: 21, fuelScale: 10, descent: 1.4,
    airTrim: 15, slipMax: 4, caster: .32, yawHelp: .9, wheelie: .34, stoppie: .22,
  },
};
