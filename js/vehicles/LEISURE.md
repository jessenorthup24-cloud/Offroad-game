# Leisure vehicles brief (lead-owned). Read js/vehicles/README.md first: everything there still applies unless changed here.
Three play machines, bought for fun: **no jobs, no cargo, no trailer, no winch jobs**. `cargo` in DESIGN may be `null`; no tow ball, no toolbox, no work kit on the body.
Ids: `jackrabbit` (750 cc twin dirt bike), `javelina` (1000 cc 4x4 sport quad), `thunderhead` (unlimited desert trophy truck). Original designs: no real maker's name, logo, colour scheme, face or silhouette signature.

## New in the shared code (use it, do not edit it)
SPEC flags: `leisure:true`; `rwd:true` rear drive only; `noLow:true` no low range; `spool:true` rear axle locked for good; `ind:[1,1]` axles (front, rear) with independent suspension: wheels keep their camber, the diff is bolted to the frame; `ride:true` you sit ON it (rider pose, lower lamps); `bike:true` two wheels in line.
SPEC.mass includes the rider when `ride`. Below 1500 kg all contact stiffness follows the weight; still scale springK, springProg, damperBump/Rebound, stopK, stopK2, tyreK, tyreC, kLong, kLat, suspFriction, plough, splash, mire, brakes, engineI, wheelI, converterK, friction, holdT, aeroCdA to the machine (the defaults are for a 2.2 t truck). `scrub` < 1 for light wheels (explicit damping of tyre slip goes unstable at about wheelI < 2 with scrub 1). physics runs at 480 Hz.
Rider / air tune (see the end of TUNE): `airTrim` (pitch control in the air: throttle lifts the nose, brake drops it), `slipMax` throttle feel, `caster` self-steer into a slide, `yawHelp`, `wheelie`, `stoppie`, bikes also `balance`, `leanMax`, `crash`.
state adds: `lean` (rad, bike; + = left side down... check sign in the lab), `airborne`, `airT`, `down` (bike lies on its side; the rider picks it up when it stops and you give throttle), `lifting`.
Bike physics: each wheel is TWO thin discs 7 cm apart (track .07), so there are still 4 wheels FL FR RL RR in state.wheels.

DESIGN hooks:
- `axleR:[front,rear]`, `axleW:[front,rear]` drawn tyre radius / width per axle (physics uses SPEC.tyreR, take the mean). The drawn hub sits (tyreR - axleR[a]) lower; `rig` gets it as `drop[a]`.
- `single:true` one drawn wheel per axle (bikes). `hubZ(axle, dy)` extra z of the DRAWN hub when it has moved dy (fork rake, swing-arm arc).
- `tyre(T)`, `wheel(R)`: your own tread and wheel, authored at R .51 x W .36, then scaled per axle. Left wheels are the right wheel turned 180 deg; a single wheel is not turned, so it may be asymmetric (disc one side, sprocket the other). Wheel geometry spins; put calipers, chain etc. on chassis bones. If front and rear must differ, exploit the scale or model the differences as chassis parts.
- `steerRatio` handlebar turn per rad of steering (bars: 1). BONE.WHEEL turns about WHEEL_C along the axis (0,-sin T,cos T), T = WHEEL_TILT. For a steering head raked r from vertical T = r - PI/2.
- `rig(api)` returns `update(dt, state, wheels)`, called every frame after the standard bones are posed: set any `bone[B.X]` (THREE.Matrix4 in the vehicle frame, identity = rest pose) you like. api = {THREE,B,bone,spec,design,AZ,about,axles,drop,link}. `link(out,A0,B0,A1,B1,keep?)` = rigid move of a bar from rest ends A0,B0 to A1,B1; `about(out,P,quat)` = rotation about a point. No allocation per frame. Bones free for you when unused by the standard rig: AXF AXR (posed by default from the hubs), KNL KNR, SHB0-3 SHR0-3 (posed from HARD.shock: override if your shock mounts to an arm), DSF DSR PNF PNR TCF TCR, PIT, FLAP0-3, ANT, HOOK, TOOLBOX (stay visible: put nothing you mind being hidden), WIPL WIPR, AXT KNL3 KNR3 DST PNT TCT BML BMR (completely free on two axles). 40 bones in all, no more. State.winch.active is false for you.
- riders: `driver:{ who:'racer', ride:{ hip:[x,y,z] pelvis in the saddle, lean rad forward, grip:[x,y,z] right hand's grip centre (rest pose), bar:[1,-.05,.18] direction of that grip outward, peg:[x,y,z] right foot peg top, up:[dy,dz] how far he stands up, crouch, knee, elbow, toe, toeOut, scale } }`. He already looks right on the lead's stub: copy its numbers and refine. Bake his shading with `node tools/driver_bake_ao.mjs <id>` (writes assets/drivers/ao-<id>.bin: yours).
- a truck driver: as in tarantula.js (`driver:{who,seat,back,floor,toe,eye,r}`).

The lead's stub `js/vehicles/jackrabbit.js` + `jackrabbit-spec.js` shows all hooks working; `/tmp/bk.mjs <id>` is a small physics lab (rest, launch, turns, jump, whoops, climb, side slope, brake, mud; needs js/vehicles/<id>-spec.js exporting SPEC, so split the spec out for everybody).

## You also own
js/vehicles/<id>*.js, assets/vehicles/<id>.webp, assets/drivers/ao-<id>.bin, js/vehicles/<id>-lod-{low,medium}.js (tools/truck_bake_lod.mjs, last), test/<id>*, shots/<id>_*. The lead registers the vehicle in index.js/game.js, bakes hull spheres and does the game rules. Keep `bodyPoints` good: skins, bars, rider (head and shoulders on bike and quad!), last two = belly.
DO NOT run git commands, do not touch other files, do not start other agents. If shared code blocks you, finish everything else and put the smallest needed change in your report.

## Bar
"Hyper realistic": a photo of a used, real machine. Fasteners, welds, hoses, cables, brake lines, chain with real links, cooling fins, radiators, spokes, levers, plastics with thickness and shut lines, stickers only as abstract shapes. Suspension that visibly works through its whole travel with no gaps: test poses at full bump, full droop, crossed, full lock. Look at your own renders (at least five rounds) from every side, close and far, with mud and at night, as your own harshest art director.
Budgets: high <= 190 k triangles in the main pass (bike and quad <= 130 k), low (detail .4) <= 60 k (bike/quad 45 k). It has to run on a 4 GB tablet.
Physics: 0 faults, stable at rest, no wobble at top speed, controllable with a keyboard (steer is -1/0/1) and with a thumb stick, lands jumps, and fun. Tell the truth about what you did not check.
The box has 2 cores for four of us: keep commands short, one render at a time (the lock queues you), batch views in one call, small images.
