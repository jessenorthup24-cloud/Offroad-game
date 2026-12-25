// Kestrel hard dimensions + physics spec. Everything else (body, chassis, cabin) is built around these numbers.
// Local metres, forward -Z, right +X, origin = top of the frame rails midway between the axles.
export const ZF = -1.21, ZR = 1.21, HT = .80, Y = -.35;      // axle lines, half track, hub height at ride height

export const SPEC = {
  mass: 1950, com: [0, .275, 0],
  inertia: [2250, 2250, 780],                    // short and narrow: it pitches and yaws on a whim
  wheelbase: 2.42, frontZ: ZF, rearZ: ZR, track: 1.60,
  tyreR: .47, tyreW: .32, rimR: .205, wheelMass: 50, axleMass: 104,   // 37 x 12.5
  restHubY: Y, bump: .20, droop: .30, steerMax: .64,
  body: { front: -1.86, rear: 1.72, halfW: .90, bottom: -.08, hood: .60, roof: 1.29, cabFront: -.60, cabRear: .52 },
  winchMount: [0, .035, -1.93], hitch: [0, -.01, 1.78], exhaust: [.70, -.10, .575], snorkel: [.60, .80, -.64],
  headlights: [[-.545, .41, -1.72], [.545, .41, -1.72]], taillights: [[-.64, .33, 1.68], [.64, .33, 1.68]],
  roofLights: [[-.36, 1.262, -.35], [-.12, 1.262, -.35], [.12, 1.262, -.35], [.36, 1.262, -.35]],
  driverEye: [-.36, .965, .06], cams: { cockpit: { local: [-.36, .965, .06], look: [-.345, -.02, -9] } },   // eye under the header, so the view is all sky and bonnet
  gauge: { rpm: 7000, kmh: 160 }, camScale: .86, camH: .90,
  // collision spheres on the real outline: bumper, visor, fender rails, bonnet, cage, belt, sliders, tail, spare, belly skids (last two)
  hull: 'kestrel', bodyPoints: [
    [-.36, .02, -1.80, .085], [.36, .02, -1.80, .085], [0, .02, -1.82, .085],
    [-.74, .41, -1.62, .08], [.74, .41, -1.62, .08], [-.88, .31, -1.45, .05], [.88, .31, -1.45, .05], [-.50, .49, -1.05, .07], [.50, .49, -1.05, .07],
    [-.54, 1.235, -.28, .055], [.54, 1.235, -.28, .055], [-.54, 1.235, .46, .055], [.54, 1.235, .46, .055],
    [-.70, .45, -.55, .07], [.70, .45, -.55, .07], [-.70, .45, .52, .07], [.70, .45, .52, .07],
    [-.80, -.075, -.48, .06], [.80, -.075, -.48, .06], [-.80, -.075, .48, .06], [.80, -.075, .48, .06],
    [-.42, .01, 1.70, .07], [.42, .01, 1.70, .07], [-.69, .44, 1.58, .07], [.69, .44, 1.58, .07], [-.88, .31, 1.45, .05], [.88, .31, 1.45, .05],
    [.17, .74, 1.95, .12], [.17, .09, 1.95, .12],
    [0, -.04, -.32, .115], [0, -.04, .44, .115],
  ],
  tune: {
    // long-travel coilovers on long links: soft in roll, quick to pitch
    springK: 23500, springProg: 330000, damperBump: 2350, damperRebound: 3450, springBase: .45,
    arbF: 3200, arbR: 9800, arbLow: .03, suspFriction: 90, panhard: .13, antiSquat: .22, antiDive: .08, comDrop: .20,
    tyreK: 345000, tyreC: 1900, kLong: 160000, kLat: 104000, latGrip: .90, loadSens: .22, relaxLat: .34,
    softGrip: 1.13, bellySoft: 170, plough: 9200,
    // naturally aspirated petrol six, 6-speed, 4:1 transfer case, 4.56 axles, lockers at both ends
    gears: [4.46, 2.51, 1.56, 1.14, .85, .67], reverse: 4.06, final: 4.56, low: 4.0, lowTop: 4,
    // 272 = 350 N·m at the crank less what accessories, gearbox, transfer case and two axles eat before the tyres
    idle: 700, redline: 6400, torque: 272, na: 1, spool: [9000, 9900], curve: [[600, .50], [1000, .61], [1500, .72], [2000, .80], [2600, .88], [3200, .95], [4000, 1], [4800, .985], [5600, .93], [6400, .84]],
    friction: [13, .028, .00006], overrun: .09,       // overrun: petrol pumping loss instead of the exhaust brake
    engineI: .20, turbineI: .09, wheelI: 10.5, converterK: .0052, converterRatio: 1.6,
    shiftUp: [2300, 5950], shiftDown: [1350, 3000], shiftMax: 4700,
    brakeF: 2850, brakeR: 2050, handbrake: 3600, brakeLSD: 420, topSpeed: 35.0,
    steerRate: 2.2, steerReturn: 3.2, latLimit: 10,
    aeroCdA: 2.4, winchPull: 42000, winchSpeed: .50, diffR: .160, tank: 66, fuelScale: 35, descent: 2.0,
  },
};
