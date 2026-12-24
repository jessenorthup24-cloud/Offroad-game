// Drover character. Overrides of TUNE in js/vehicle-physics.js plus the engine voice.
// Intercooled 2.5-litre turbo-diesel four, 5-speed, two-speed transfer case (1.41 / 3.3 x), 3.54 axles, permanent 4x4 with a lockable centre.
export const TUNE_ = {
  // suspension: soft, long, well-damped coils; hardly any anti-roll bar
  springK: 23500, springProg: 210000, springKR: 1.18, damperBump: 2100, damperRebound: 3900, dampR: 1.1, damperKnee: .8, springBase: .515,
  arbF: 1500, arbR: 2800, arbLow: .8, suspFriction: 110, panhard: .13, antiSquat: .12, antiDive: .12, comDrop: .20,
  stopK: 1.7e5, stopK2: 5e6,
  // tall narrow tyres: less float, they cut through to the firm layer and bite
  tyreK: 345000, tyreC: 2000, kLong: 150000, kLat: 92000, relaxLong: .27, relaxLat: .50, latGrip: .86, loadSens: .085, firmGrip: .80, softGrip: 1.10, rutWall: .62, plough: 7200, dig: .60,
  // engine
  torque: 372, /* indicated: about 325 N·m at the flywheel at 1,900 */ idle: 780, redline: 4200, engineI: .36, turbineI: .10, wheelI: 9.0, na: .56, spool: [950, 2000], lag: .42, friction: [22, .10, .00012],
  curve: [[600, .60], [900, .77], [1200, .86], [1500, .95], [1900, 1], [2400, .99], [3000, .94], [3600, .86], [4000, .80], [4300, .55]],
  converterK: .0095, converterRatio: 1.72,
  gears: [5.00, 3.00, 1.97, 1.41, 1.09], reverse: 4.85, final: 3.54, low: 3.3, lowTop: 4,
  shiftUp: [1850, 3750], shiftDown: [1150, 1750], shiftMax: 4000, topSpeed: 33, aeroCdA: 2.15, fuelScale: 2.2, tank: 100,
  // permanent four-wheel drive
  fullTime: true, centreLSD: 850, brakeLSD: 520, diffR: .150, descent: 1.5,
  brakeF: 3300, brakeR: 2300, handbrake: 4300, steerRate: 1.25, steerReturn: 2.1, latLimit: 6.0,
  winchPull: 42000, winchSpeed: .40, mire: 1050, splash: 300, bodyK: 6e5,
};
export const ENGINE = { cyl: 4, redline: 4200, size: 1.12, clatter: 1.35, turbo: .7, uneven: .35, bark: .85, intake: 1.1, bass: .9 };
