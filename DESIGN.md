# DEEPRUT — technical contract (lead-owned)
Mobile-first (Galaxy S24 Ultra 60 fps; budget tablet 30 fps on `low`) hyper-realistic off-road sandbox in the MudRunner / SnowRunner tradition. three.js r180 WebGL2, plain ES modules, no build step, no CDN.
Realism target: a photograph of a filthy expedition truck in raw wilderness. Natural desaturated colour, real scale, physically plausible light. NEVER cartoonish, neon, or low-poly flat-shaded. No occult/fortune-telling content. No real brand names or logos anywhere.

Paths: `js/*.js` modules, `assets/` files, `lib/three.module.min.js` (importmap `three` -> ./lib/three.module.min.js, `three/addons/` -> ./lib/addons/ ; copy an addon out of node_modules/three/examples/jsm/ into lib/addons/ keeping its relative path if you need it).
Shippable file types only: .js .json .webp .jpg .png .html (NO .glb/.bin — encode baked geometry as base64 inside a .js module). Budget for the whole game < 28 MB; your share is stated in your brief.
Read js/config.js, js/noise.js, js/assets.js, js/colliders.js, js/mock.js first. Units m/kg/s. +Y up. Truck local forward = -Z, right = +X. Wheel order 0 FL, 1 FR, 2 RL, 3 RR.

`ctx` passed to every factory: `{ renderer, scene, camera, q /*QUALITY tier*/, assets /*Assets*/, uniforms }`, where
uniforms = { uTime:{value:0}, uWind:{value:Vector2} , uSunDir:{value:Vector3 (towards sun)}, uSunColor:{value:Color}, uSkyColor:{value:Color}, uFogColor:{value:Color}, uFogDensity:{value}, uWet:{value 0..1 rain wetness}, uTruck:{value:Vector3 world pos} } — shared by reference; environment.js writes the light/fog ones, main.js writes uTime/uTruck.
All lit materials are MeshStandard/PhysicalMaterial (patched through onBeforeCompile when custom), so sun, shadows, IBL and fog apply to everything alike. Terrain must receive shadows; every solid object casts and receives.
Fog: environment.js replaces THREE.ShaderChunk.fog_* once at import (height + distance fog using scene.fog = FogExp2), so materials only need `fog:true`.
Exactly one shadow-casting DirectionalLight, owned by environment.js, following the truck.

## terrain.js (Terrain team)
`export async function createTerrain(ctx, onProgress) -> terrain`
- `heightAt(x,z)` visible surface incl. ruts (cheap, no alloc)
- `sample(x,z,out)` fills {h, firm, nx,ny,nz, surf, mu, wet, water}. h = visible surface incl. ruts; firm = load-bearing layer below soft mud/snow/sand (h - firm = remaining soft depth); normal of the visible surface (≈0.3 m baseline); surf = dominant LAYER; mu from SURFACE blended, reduced by wetness; water = surface y of river/lake/bog pool here, or -1e9. Must be < ~2 µs: called ~150x per physics step.
- `deform(x,z,halfWidth,targetY,dirX,dirZ,strength,churn)` press the soft layer toward targetY (never below firm) in a soft-edged footprint, pile displaced material into side berms (and a little ahead), mark it churned/wet (0..1) for shading. Called per wheel per frame.
- `biomeWeights(x,z,arr5)`; `trailAt(x,z)` 0..1 closeness to trail bed; `waterAt(x,z)`; `slopeAt(x,z)`; `layerWeightsAt(x,z,arr12)`
- `update(camera, truckPos, dt)`; `mesh` (Object3D added to the scene by the module); `minimap(size) -> canvas` shaded-relief top-down colour map incl. water and trails, north up.
- CPU height and GPU height must agree within 2 cm within 30 m of the truck.
## vehicle-physics.js (Physics team)
`export function createVehicle(ground /*Ground*/, spec=TRUCK) -> v`
- `v.input = {throttle,brake 0..1, steer -1..1 (+ = right), handbrake, winchIn, winchOut}` ; `v.step(dt)` (fixed substeps + leftover interpolation) ; `v.state` exactly the shape in mock.js mockVehicleState() (hub = wheel centre in truck-local space; steer rad (+ = right); spin rad; omega rad/s; cx,cy,cz world contact; slip/slipLat m/s; sink m; squash = tyre deflection m; wet 0..1; axleRoll[front,rear] rad)
- `setLocks(front,rear)`, `setAWD(b)`, `setRange('low'|'high')`, `setGearMode('auto'|'manual')`, `shift(±1)` , `setTyrePressure(0..1)`, `upgrades = {tyres,engine,suspension,winch,lift}` 0..3 with `applyUpgrades()`
- `attachWinch(worldVec3, obj)`, `releaseWinch()`, `reset(x,z,heading)`, `recover()` (upright in place), `on(evt,fn)` events: 'impact'{mag,x,y,z}, 'splash', 'shift', 'stall', 'break'{obj,dx,dz}, 'winchSnap'
- `addTrailer`/cargo mass: `setCargo(kg)`
- calls ground.terrain.deform for ruts.
## audio.js (Physics team) `export function createAudio() -> {resume(), update(dt,v,env), event(name,data), setVolume(0..1), mute(b)}` — fully synthesised WebAudio, no files. env={biome:arr5, rain, wind, surf, speed, timeOfDay, inWater}
## truck.js (Vehicle art team)
`export async function createTruck(ctx, spec=TRUCK) -> t` ; `t.group` (added to scene) ; `t.update(dt, state, ground)` poses everything from physics state ; `t.setLights({head,high,roof,hazard})`, brake/reverse lamps automatic ; `t.setPaint(hex)`, `t.setUpgrades(u)`, `t.setCargo(kind|null)`, `t.dirt` (accumulates from surfaces, washed by water/rain; `t.wash(amount)`), `t.setCockpit(bool)`, `t.damage(level)`
## fx.js (Vehicle art team) `export function createFX(ctx, ground) -> {update(dt, state, camera), burst(kind,pos,vel,n)}` tyre roost, mud clods, water spray & wake, dust, snow, sand, exhaust, winch cable, headlight beams.
## environment.js (World team)
`export async function createEnvironment(ctx, terrain, colliders, onProgress) -> env`
- `env.setTime(hours)`, `env.time`, `env.setWeather('clear'|'overcast'|'rain'|'snow'|'dust'|'fog', seconds)`, `env.weather`, `env.auto` ; `env.update(dt, camera, truckPos)` ; `env.night` 0..1 ; `env.sun` DirectionalLight ; `env.breakTree(obj,dx,dz)` ; `env.winchPoints(x,z,r) -> [{pos:Vector3,obj}]` sturdy trees/rocks/posts ; `env.objects` POI dressing incl. tower/cargo/garage meshes by poi id
- registers every rock/log/tree/structure in `colliders`
## postfx.js (World team) `export function createPost(ctx) -> {render(scene,camera,dt), setSize(w,h,dpr), flash, damage}` HDR target + MSAA, bloom, filmic grade, vignette, lens dirt/rain drops; graceful bypass when q.post=false (then renderer tone mapping must look equivalent).

## Working rules
- Edit only your own files + test/<team>*.html + your tools/<team>_*.{py,mjs}. If the contract blocks you, SendMessage to "main" with the smallest proposal and carry on with a sensible assumption.
- Test with `python3 tools/shot.py test/yourpage.html shots/<team>_x.png --js '...'` (software GL, 2 cores, shared lock: use 640x360, few frames, never a free-running rAF loop in test pages; expose window.__ready and window.frame(n)). LOOK at your screenshots with Read, critique them against the realism target, and iterate at least 3 times.
- Performance: no per-frame allocation in hot paths; whole-frame budget on `high` is < 350 draw calls and < 1.6 M triangles including shadows; `low` < 180 calls and < 500 k. Aim shaders at an Adreno 750 / Mali-G57: precision highp only where needed, max 16 samplers per material (three uses shadow map + env map = 2-3 of them).
- Write readable, commented, unminified code. Never use `git`. Don't start other agents.
- Finish with a short report: API deviations, tuning knobs, known weaknesses, measured numbers. Be honest about what you did not verify.

## Desktop look (q.pc: 2 = ultra, 3 = extreme)
- `js/pc-look.js`: last-frame history + `drSSR()` (used by water, wet ground, paint, glass), distance-softened sun shadows (`installSoftSun`, patches three's PCF-soft chunk; level travels in the light's shadowRadius).
- `js/postfx-pc.js`: replaces postfx.js. Half-size pass packs ambient occlusion, sun contact shadow, lit air and distance in one target; 4x4 noise + 4x4 blur. `post.level` 0..3 turns effects down at run time without recompiling.
- Ground (`TERRAIN_TIER 3`): relief mapping with self-shadow, finer second scan, pressed-in gravel (`assets/ground/stones.webp`, layer 12 of the normal array, made by tools/bake_stones.py). Keep fragment samplers at 16 or fewer (15 in use).
- `App._tunePC` picks the level and render size at load, `_scalePC` lowers them if the frame rate drops. Phones and tablets load none of this.

## Dashboard hula dancer (`js/hula.js`, `tools/hula`)
- One mesh, one draw, drawn only in the cockpit view or close to the truck. `SPOT[vehicleId] = [x, y, z, turn, size]` is where her base stands; a vehicle without an entry has none (dirt bike and quad have no dashboard).
- Everything from the waist up is one rigid piece on a spring (`aK.y`), legs and base are fixed, the skirt trails a little (`aK.w`).
- Rebuild: `python3 tools/hula/build.py; python3 tools/hula/build.py lo; node tools/hula/pack.mjs`. Look at her in `test/hula.html`.
