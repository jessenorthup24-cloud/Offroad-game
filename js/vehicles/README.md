# Vehicle team brief (lead-owned; read with DESIGN.md "Working rules")
You own ONLY: js/vehicles/<id>.js (split into <id>-*.js freely), js/vehicles/<id>-ao.js (generated), assets/vehicles/<id>.webp, test/<id>*.html, shots/<id>_*. Everything else is shared: read it, never edit it. If the shared code truly blocks you, message "main" with the smallest change.

## Module contract — js/vehicles/<id>.js
export const SPEC   = same shape as TRUCK in js/config.js (all fields), plus
  tune:{...}        overrides of TUNE in js/vehicle-physics.js (see the "per-vehicle character" block: curve, na, spool, lag, friction, shiftUp/Down/Max, lowTop, springKR, dampR, suspFrictionR, arbLow, fullTime, centreLSD, portal, diffR, plus every other value)
  gauge:{rpm,kmh} dial ranges ; camScale, camH chase-camera scale ; cams:{hood,cockpit,wheel} optional ; bodyPoints optional collision spheres [x,y,z,r] (last two = belly skids)
export const DESIGN = { id, body(G), chassis(O), interior(O,D), wheel?(R), tyre?(T), HARD, KINGPIN, WHEEL_C, WHEEL_TILT, DIAL, spare:{pos,yaw|tilt}|null, flaps:[[y,z]x4], wipers:{axis,L,R,sweep}, cargo:{pos,scale} } — same meaning as BULLDOG in js/truck-build.js. G = {P paint, O opaque, L lamps, W glass, D dials, T tyre, R wheel} accumulators (class Geo, js/truck-geo.js).
export const ENGINE = voice for js/audio.js EngineDSP {cyl, redline, size, clatter, turbo, uneven, bark, intake, bass}
Do NOT import 'three' DOM features; the module must also run in node (physics tests, AO baker).
Local frame: metres, forward -Z, right +X, origin = top of frame rails midway between the axles. Wheels/tyres are authored at R 0.51 x W 0.36 and scaled to SPEC.tyreR/tyreW automatically (tyre builder is optional: reuse the default unless your tread needs to differ).
Moving parts use BONEs exactly as js/truck-chassis.js / truck-body.js / truck-interior.js do (axles, knuckles, shocks, props, pitman, steering wheel, needles, flaps, aerial, wipers, winch hook, toolbox). Start by reading those files: reuse their helpers (import, or copy and adapt into your own file); the Bulldog is the quality bar.

## Originality (hard rule)
These are ORIGINAL vehicles in the spirit of a class. They must feel like the same kind of machine (size, stance, purpose, engineering) but nobody should be able to name a real model from a screenshot. No real names, badges, wordmarks or logos. Do not reproduce any real vehicle's signature face, grille, lamp layout, window shapes, body creases or silhouette; invent your own coherent design language for each: grille and lamps, glasshouse, panel stamping, bumpers, wheels. The four must also look clearly different from each other and from the Bulldog.

## Accuracy
Handling is where realism to the class matters: masses, wheelbase, track, tyre size, travel, axle ratios, gearing, torque curve, transfer case behaviour, turning circle, centre of mass, approach/departure/breakover angles must be the plausible real engineering for that class. The driver should be able to tell the vehicles apart blindfolded.

## Quality and budget
A photograph of a used, real machine: bevels, shut lines, seals, fasteners, correct suspension geometry that articulates without gaps, readable cabin, wear and mud. Triangles: high ≤ 230 k main pass, low (detail .4) ≤ 72 k; same draw calls as the Bulldog (automatic). Build time ≤ 0.6 s high in node. Physics body envelope must match the visual body within 5 cm.

## Tools
- `node tools/truck_bake_ao.mjs 8 count <id>` triangle counts ; `... 48 bake <id>` writes the AO file (run last, after final geometry)
- `python3 tools/shot.py 'test/truck.html?v=<id>&q=high' shots/<id>_%d.png --w 900 --h 520 --js "view('front34')" --js "view('rear34')" --js "view('lowside',{pose:{hub:[.16,-.2,-.2,.16],steer:.4}})" ...` views: front34 rear34 chase side lowside under wheel cockpit ... (see VIEWS; pass {cam:[..],at:[..]} for your own, {dirt:{body:.7,..}}, {night:true})
- `VEHICLE=<id> node tools/physics_test.mjs [name] [--trace=.1]` (some limits are written for the Bulldog; judge the traces, list what fails and why it is right for your class) ; `VEHICLE=<id> node tools/physics_world.mjs all`
- In game: `python3 tools/shot.py 'index.html?debug&q=low&v=<id>' shots/<id>_g%d.png --js "app.hud.show(true);document.getElementById('load').style.display='none';dbg.stage(0,16,.4,1)" --js "dbg.drive('canyon_main',200)"`. Also check --js "app.setVehicle('bulldog').then(()=>app.setVehicle('<id>'))".
- The box has 2 cores shared by four teams and one render lock: batch your views in one command, small sizes, few frames. LOOK at every screenshot and iterate at least four times, being your own harshest art director.
- Thumbnail: 480x300 webp, 3/4 front, factory paint, natural light, plain dark warm studio or outdoor ground, vehicle filling the frame -> assets/vehicles/<id>.webp (≤ 40 KB). Factory paint index is set in js/game.js PAINT0/PAINTS (kestrel rust red #6f2a1c, drover field olive #4d5139, dustback glacier white #c9c8c1, ironhorn expedition yellow #b98a22).

## Report back (short)
Garage text (one sentence, under 90 characters), stats 1-10 for Power, Flotation, Flex, Clearance, Speed, Stability (Bulldog = 6,6,6,6,6,7), 0-60 km/h, top speed, max slope climbed low+locked, turning radius, tri counts, what you verified, what you did not, known weaknesses.
