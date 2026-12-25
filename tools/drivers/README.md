Builds the drivers in assets/drivers from the CC0 MakeHuman data in the npm package `ara3d-data` (only its `assets` folder is used).
Unpack that package to /tmp/ch/ara3d-data, copy these files to /tmp/ch, then run `bash all.sh cole walt marcus dean racer moto` and `node tools/driver_bake_ao.mjs`.
`chars.py` holds the people: body shape, skin, clothes, headwear, beard. Seats are measured per vehicle in `driver: {...}` of each DESIGN.
