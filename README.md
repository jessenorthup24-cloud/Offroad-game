# Deeprut

Off-road driving in the browser: six trucks, five regions, deformable mud, a winch, a trailer and haul jobs. It installs as an app and plays offline.

**Play:** https://jessenorthup24-cloud.github.io/Offroad-game/

## Install
- Android: open the link in Chrome, then tap **Install app** on the title screen.
- iPhone or iPad: open it in Safari, tap Share, then Add to Home Screen.
- Any other browser: it plays in the tab, and offline once the first download finishes.

## Updating
Every push to `main` deploys through GitHub Actions. Players get the new version the next time they open the game, and only the changed files are downloaded. Saves stay on the device.

## Working on it
Plain ES modules, no bundler. Serve the folder with any static server and open `index.html` (offline mode stays off in development).

- `tools/build_site.mjs` collects the site and writes the offline file list. The workflow runs it.
- `tools/pwa_test.py` checks offline start, updates and saves in headless Chromium.
- `npm ci && node tools/physics_test.mjs` runs the driving tests.
- `DESIGN.md` has the module contracts, `js/vehicles/README.md` explains how to add a truck.

## Credits
three.js (MIT). Ground, cliff and bark scans: ambientCG (CC0). Foliage textures: EZ-Tree by Daniel Greenheck (MIT). Barlow typeface (SIL Open Font License).
