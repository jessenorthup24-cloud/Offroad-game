# Deeprut

Off-road driving in the browser: eight trucks to earn, five regions, deformable mud, a winch, trailer hauls, rescue calls, and fuel you have to plan for. It installs as an app and plays offline.

Every truck has a driver who steers, works the pedals and looks where he is going. Plays with touch, keyboard or a game controller (all menus included). Music is CC0 and can be switched off in Settings.

**Play:** https://jessenorthup24-cloud.github.io/Offroad-game/

## Install
- Android: open the link in Chrome, then tap **Install app** on the title screen.
- iPhone or iPad: open it in Safari, tap Share, then Add to Home Screen.
- Any other browser: it plays in the tab, and offline once the first download finishes.

## Updating
Every push to `main` deploys through GitHub Actions. Players get the new version the next time they open the game, and only the changed files are downloaded. Saves stay on the device.

## How it plays
- You start in the Bulldog. Other trucks go on sale after a number of finished jobs, and cost cash (`js/vehicles/index.js`).
- Jobs pay cash and upgrade points. A first-time job gives 1 to 5 points by difficulty, a repeat or a radio call gives 1. Upgrades cost points only, and taking a part off returns them.
- Fuel burns with load and revs. Pumps are at Base Camp and the depots, and cost more the further out they are (`pumpPrice` in `js/game.js`).
- Rock crawling: six courses sculpted as fine rock grids in `js/courses.js` (0.3 m bedrock, joints, pour-overs, wedges, slabs, chokes), drawn by `js/course-view.js`, rules in `js/crawl.js`, gates in `js/course-gates.js`.
- Damage: `js/damage.js` keeps tyres, shafts, shocks, steering, radiator, tank, lamps, glass and dents; the physics reports hits and loads to it.
- Rebuilding: ten projects (two bridges, two blocked passes, a log causeway, five outposts), each two or three loads. What they need and open is in `js/rebuild.js`, models and colliders for every stage in `js/rebuild-view.js`, the lost roads in `LINKS` (`js/config.js`).
- Rescue calls: bring fuel, tow a dead truck, pull a bogged one loose, or put a rolled one back on its wheels (`js/rescue.js`, `js/recovery.js`).

## Working on it
Plain ES modules, no bundler. Serve the folder with any static server and open `index.html` (offline mode stays off in development).

- `tools/build_site.mjs` collects the site and writes the offline file list. The workflow runs it.
- `tools/pwa_test.py` checks offline start, updates and saves in headless Chromium.
- `npm ci && node tools/physics_test.mjs` runs the driving tests.
- `node tools/rescue_test.mjs` tows every stranded truck home with a simple robot, `node tools/fuel_range.mjs` measures range.
- `tools/course_line.mjs none gates` finds the best line through each course and writes the gates; `none drive all gila` drives them. `tools/crawl_test.py` runs the events and repairs in the real app, `tools/damage_test.mjs` shows what breaks when.
- `tools/rebuild_test.py` takes, loads and delivers every rebuild load in the real app.
- `tools/flow_test.py` plays through fuel, money, unlocks and saves in the real app.
- `DESIGN.md` has the module contracts, `js/vehicles/README.md` explains how to add a truck.

## Credits
three.js (MIT). Ground, cliff and bark scans: ambientCG (CC0). Foliage textures: EZ-Tree by Daniel Greenheck (MIT). Barlow typeface (SIL Open Font License).
