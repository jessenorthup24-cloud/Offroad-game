// "Drover" - original alloy-bodied expedition wagon. Numbers shared by the physics, the bodywork and the running gear.
// Origin = top of the frame rails midway between the axles; the ground is at y = restHubY - .40 = -.76 at static ride height.
export const SPEC = {
  mass: 2250, com: [0, .25, .07],            // loaded for travel, a touch tail-heavy; roof load keeps it tall
  inertia: [3500, 3750, 1120],
  wheelbase: 2.79, frontZ: -1.395, rearZ: 1.395, track: 1.49,
  tyreR: .43, tyreW: .265, rimR: .205, wheelMass: 40, axleMass: 112,
  restHubY: -.36, bump: .17, droop: .28,     // long-travel coils
  steerMax: .47,                             // big joints, little lock
  body: { front: -2.20, rear: 2.22, halfW: .85, bottom: -.13, hood: .62, roof: 1.44, cabFront: -.70, cabRear: 2.02 },
  winchMount: [0, .035, -2.23], hitch: [0, -.06, 2.24], exhaust: [.62, -.11, 2.13], snorkel: [.80, 1.38, -.62],
  headlights: [[-.695, .375, -2.03], [.695, .375, -2.03]], taillights: [[-.69, .30, 2.11], [.69, .30, 2.11]], roofLights: [[-.36, 1.52, -.61], [.36, 1.52, -.61]],
  cargoAt: [0, .72, .75],                   // where mission loads act. The platform is really at 1.5 m; at .95 a 650 kg job rolls over on full lock at 40 km/h, so this is eased down to 'tippy'
  driverEye: [-.365, .985, -.06],
  camScale: .98, camH: 1.06,
  cams: { hood: { local: [0, .93, -.86], look: [0, .50, -9] } },
  // collision envelope: bumper corners, bonnet, roof platform, flanks, sills, tail, spare wheel; the last two are the belly skids
  hull: 'drover', bodyPoints: [
    [-.74, .00, -2.09, .10], [.74, .00, -2.09, .10], [0, -.02, -2.11, .10], [-.70, .50, -1.94, .10], [.70, .50, -1.94, .10],
    [-.60, 1.44, -.48, .10], [.60, 1.44, -.48, .10], [-.60, 1.44, 1.90, .10], [.60, 1.44, 1.90, .10], [-.66, 1.08, -.52, .09], [.66, 1.08, -.52, .09], [-.66, 1.08, 1.98, .09], [.66, 1.08, 1.98, .09],
    [-.755, .45, -.70, .09], [.755, .45, -.70, .09], [-.755, .45, .70, .09], [.755, .45, .70, .09], [-.75, -.09, -.60, .08], [.75, -.09, -.60, .08], [-.75, -.09, .66, .08], [.75, -.09, .66, .08],
    [-.68, -.06, 2.10, .10], [.68, -.06, 2.10, .10], [-.72, .55, 2.00, .09], [.72, .55, 2.00, .09], [.165, .44, 2.26, .14],
    [0, -.07, -.32, .11], [0, -.07, .42, .11],
  ],
  gauge: { rpm: 5000, kmh: 120 },
};
