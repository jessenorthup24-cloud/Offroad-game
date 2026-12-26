// "Jackrabbit": big-bore 750 twin dirt bike with its rider. Local metres, forward -Z, right +X, origin = engine cradle height midway between the axles.
// Handling lab: node test/jackrabbit_lab.mjs
export const ZF = -.755, ZR = .745, Y = .01;       // axle lines, hub height at ride height
export const SPEC = {
  bike: true, ride: true, noLow: true, rwd: true, leisure: true,
  mass: 238, com: [0, .42, .03], inertia: [46, 40, 17],                  // bike 152 kg, rider 86
  wheelbase: 1.50, frontZ: ZF, rearZ: ZR, track: .07,                    // physics: two thin discs side by side per wheel
  tyreR: .345, tyreW: .075, rimR: .25, wheelMass: 7, axleMass: 8,
  restHubY: Y, bump: .25, droop: .12, steerMax: .66,                     // 370 mm of travel
  body: { front: -.82, rear: .98, halfW: .40, bottom: 0, hood: .64, roof: 1.50, cabFront: -.35, cabRear: .5 },
  winchMount: [0, .4, -.8], hitch: [0, .2, 1.0], exhaust: [.18, .505, .85], snorkel: [0, .60, .05],
  headlights: [[-.028, .68, -.51], [.028, .68, -.51]], taillights: [[-.03, .62, .99], [.03, .62, .99]], roofLights: [],
  driverEye: [0, 1.36, -.14], cams: { cockpit: { local: [0, 1.33, -.27], look: [0, -1.1, -9] }, hood: { local: [0, 1.02, -.36], look: [0, -.9, -9] } },
  gauge: { rpm: 11000, kmh: 200 }, camScale: .52, camH: .80,
  // bar ends, bends, pegs, tail, helmet, shoulders, number plate, shroud corners, belly (last two)
  hull: 'jackrabbit', bodyPoints: [[-.40, .885, -.23, .045], [.40, .885, -.23, .045], [-.24, .055, .11, .045], [.24, .055, .11, .045], [0, .61, .95, .06], [0, 1.37, -.06, .15], [-.21, 1.08, .03, .09], [.21, 1.08, .03, .09], [0, .72, -.47, .07], [-.15, .40, -.33, .05], [.15, .40, -.33, .05], [0, .02, -.16, .08], [0, .02, .10, .08]],
  tune: {
    // long, soft, well damped; the cubic rate and the stops save it on the big ones
    springK: 4700, springProg: 90000, damperBump: 560, damperRebound: 900, damperKnee: 1.4, cone: 2.2, springBase: .1, arbF: 0, arbR: 0, suspFriction: 8, stopK: 45000, stopK2: 1.2e6, panhard: 0, antiSquat: .12, antiDive: .06, comDrop: 0,
    // knobblies: bite in anything loose, let go gently
    tyreK: 90000, tyreC: 260, kLong: 60000, kLat: 60000, latGrip: 1, scrub: .5, loadSens: .02, gripAll: 1.55, plough: 550, splash: 35, mire: 85, softGrip: 1.6, dig: .2,
    gears: [2.50, 2.00, 1.68, 1.44, 1.26, 1.13], reverse: 16, final: 5.0, low: 1, lowTop: 6,
    idle: 1350, redline: 9500, torque: 108, na: 1, spool: [15000, 16000], curve: [[1000, .48], [2500, .70], [4000, .86], [5500, .95], [6800, 1], [7800, .94], [8800, .80], [9500, .66]],   // 84 N m, about 78 hp at 8000
    friction: [1.6, .006, .000006], overrun: .015, engineI: .014, turbineI: .006, wheelI: .36, converterK: .0006, converterRatio: 1.35,
    shiftUp: [3600, 8900], shiftDown: [2200, 5200], shiftMax: 9200,
    brakeF: 230, brakeR: 130, handbrake: 260, holdT: 260, brakeLSD: 0, topSpeed: 47, steerRate: 4.6, steerReturn: 7, latLimit: 10.5, steerMin: .002,
    aeroCdA: .58, winchPull: 1, winchSpeed: .1, bellySoft: 60, bodyMu: .5, diffR: .05, tank: 14, fuelScale: 14, descent: 0,
    airTrim: 34, airReach: .55, slipMax: 2, caster: 0, yawHelp: 70, balance: 11, leanMax: .86, leanRate: 6, wheelie: .16, stoppie: .24, crash: 12, crashStop: 9.5,
    // arcade motocross: preload and pop, hang time, whips, soft landings, level over whoops
    popV: 3.2, carve: .35, float: .16, cushion: 5.5, whip: .75, level: 60,
  },
};
