# HANDOFF (written Fri 25 Dec 2026)
Read this first in a new session, then DESIGN.md.

## Where things are
- Repo `jessenorthup24-cloud/Offroad-game`. Push to `main` = GitHub Actions deploys the PWA to https://jessenorthup24-cloud.github.io/Offroad-game/
- **Live build: `6004c6c` on `main`.** On Direct3D PCs it falls back to the older ground (hotfix for the "Checking the ground" hang).
- **Everything below is on branch `wip/loader-and-mx-bike`. NOT live, NOT merged, not fully tested.**

## Done on the branch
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

## Still to do, in order
1. Run `python3 tools/shader_time/guard.py` (fakes an RTX on Direct3D; paths point at /home/claude/offroad-game). It was started but no result had been seen. Check for page errors and that the ground reports `full`.
2. Look at the Extreme ground in every biome against `6004c6c`: the relief and gravel code was restructured and has not been looked at since.
3. Look at the bike in game: wheel against fender at full compression (travel grew), rider crouch on preload, Preload button label, hint toast, camera in big air.
4. Run `tools/flow_test.py`, `tools/physics_test.mjs`, `tools/pwa_test.py` (build a site first with `tools/build_site.mjs`), and compare the tablet (`low`) pictures.
5. Merge to `main`, confirm the deploy, then have Jesse check: does the PC load, how does the bike feel, is the chime gone. PC graphics card is still unknown (Settings, Graphics report shows it).

## Windows shader timing rig
`tools/shader_time/`: dump.py writes every GLSL program to JSON (writes to /tmp/el), time.html compiles and times them, run.sh runs that in wine + win32 Electron 33 (needs downloading again into /tmp/el/app, `electron/` holds the small app). Must run with `env -i` and Xvfb :9; serve /tmp/el on port 8123. Kill leftover electron.exe between runs or timings are garbage.

## Standing rules from Jesse
- Must look and run great on the 4 GB tablet; performance cost is the top priority.
- Vehicles and gear: original designs, no real brands or likeness.
- Leisure vehicles (dirt bike, quad, trophy truck) never haul or do jobs.
- Sub-agents only when he asks.

## Offered, no answer yet (do not do without a yes)
Ukulele for the hula girl; small hula girl on the quad's rack; sharper Poly Haven ground scans (needs dl.polyhaven.org allowed); motocross jerseys and boots; brighter helmet colours; new garage pictures with drivers.
