# HANDOFF (written Fri 25 Dec 2026)
Read this first in a new session, then DESIGN.md.

## Where things are
- Repo `jessenorthup24-cloud/Offroad-game`. Push to `main` = GitHub Actions deploys the PWA to https://jessenorthup24-cloud.github.io/Offroad-game/
- `wip/loader-and-mx-bike` was tested and merged into `main` on 25 Dec 2026. The build before it was `6004c6c` (go back to that if the PC load goes wrong again).

## Done in the last round
1. **PC load hang, cause and fix.** Windows' shader compiler (ANGLE -> HLSL -> FXC) hung on the Extreme ground shader. Measured with the real d3dcompiler: two things together cause it: loops whose length is a constant (it unrolls them), and `gl_FragCoord` maths inside a shader as big as the ground's.
   - js/pc-look.js: loop lengths now come from uniforms (`uPL.z` = 36 ray steps, `uPL.w` = 5 refine steps, `nb` from shadowRadius); pixel position goes through the `DRPX` macro.
   - js/terrain-shader.js: defines its own `DRPX` from vViewPosition (`PIXEL`). Relief march runs once for the strongest layer, and close-up grain (`fineGrain`) once for the winning layer, instead of in the 3-layer loop.
   - Result: Extreme ground went from over 250 s to 3.4 s. All 99 programs: 20.0 s in the slow test rig (old look: 16.1 s).
2. **First-launch loader.** js/main.js `_shaders()`: "Preparing graphics, x of y", compiles all materials in parallel for the picture's own target (`post.target`). Chrome caches the results. After 100 s on a PC tier it reloads, and `_loadGuard` starts simpler. The Direct3D block in `_loadGuard` is removed.
3. **Taiga "wood chime" sound.** js/audio.js: it was most likely the `stream` loop (ringing drops played everywhere in the taiga), plus the `knockwood` woodpecker. `stream` is now plain noise and only near open water (`_nearWater` in main.js, `env.water`); `knockwood` and `bird2` are removed. Not listened to.
4. **Dirt bike, MX Unleashed feel** (Jesse: "handling feels horrible, suspension is terrible, not fun"). js/vehicles/jackrabbit-spec.js and `moto()` / `rider()` in js/vehicle-physics.js, all switched on by `tune.popV`, so other vehicles should be unaffected:
   more travel (.25/.12 m), bottoming damping (`cone`), landing `cushion`, ground levelling (`level`), hang time (`float`), more torque and grip, faster steering, slide catching (`carve`).
   Controls: hold Space / A / the handbrake button (labelled Preload on the bike) to load the suspension, release at the lip to pop; steer in the air = whip; gas/brake = nose up/down. The bike lines up with the landing by itself.
   Bench (`node test/jackrabbit_lab.mjs`): jumps up to 28 m/s land clean (before: fell from 16 m/s up); whoops hold about 15 m/s (before 6 to 13); full-lock corners at 18 and 28 m/s no longer collapse; trees and a 1.6 m bank at 12 m/s still throw him.

5. **Found while testing, fixed before the merge**
   - js/postfx-pc.js: `post.target` threw (`rtM is not defined`), so on Ultra and Extreme the loader prepared 4 shaders instead of 48 and the rest compiled in one go at the first picture. The error was caught and only showed as a console warning; guard.py now prints warnings too.
   - js/camera.js: the camera falls with the vehicle on big drops (the bike used to slide out of the bottom of the picture).
   - js/driver.js: the rider crouches on preload (he sat up before). js/main.js: the preload hint also shows when the game starts on the bike.
   - tools/pwa_test.py: waits for every file to come back before the update step (was a race in the test).

## Tested
guard.py: all three cases pass, ground `full` on Extreme. Extreme ground against `6004c6c` in all five biomes: same look, fewer stones poking through snow. Tablet (`low`) pictures: no visible difference. physics_test 53/53, flow_test and pwa_test all pass. Wheel clears the fenders at .21 m of squash.
Not tested: a real Windows PC with a graphics card, a real tablet, and nobody has listened to the taiga.

## Still to do
Have Jesse check: does the PC load, how does the bike feel, is the chime gone. PC graphics card is still unknown (Settings, Graphics report shows it).

## Windows shader timing rig
`tools/shader_time/`: dump.py writes every GLSL program to JSON (writes to /tmp/el), time.html compiles and times them, run.sh runs that in wine + win32 Electron 33 (needs downloading again into /tmp/el/app, `electron/` holds the small app). Must run with `env -i` and Xvfb :9; serve /tmp/el on port 8123. Kill leftover electron.exe between runs or timings are garbage.

## Standing rules from Jesse
- Must look and run great on the 4 GB tablet; performance cost is the top priority.
- Vehicles and gear: original designs, no real brands or likeness.
- Leisure vehicles (dirt bike, quad, trophy truck) never haul or do jobs.
- Sub-agents only when he asks.

## Offered, no answer yet (do not do without a yes)
Ukulele for the hula girl; small hula girl on the quad's rack; sharper Poly Haven ground scans (needs dl.polyhaven.org allowed); motocross jerseys and boots; brighter helmet colours; new garage pictures with drivers.
