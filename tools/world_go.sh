#!/bin/bash
# world_go.sh COLS W H QUERY js... -> shots/w.jpg contact sheet
cd /home/claude/mud; C=$1;W=$2;H=$3;Q=$4;shift 4; for f in js/env*.js js/postfx.js js/terrain*.js; do for k in 1 2 3 4 5 6; do node --check --input-type=module < $f 2>/dev/null && break; echo "syntax $f"; sleep 20; done; done; rm -f shots/world_[0-9].png; A=();N=$#;for j in "$@";do A+=(--js "$j");done
timeout 590 python3 tools/shot.py "test/world.html?$Q" shots/world_%d.png --w $W --h $H --timeout 90 "${A[@]}" 2>&1 | cut -c1-1100; python3 tools/world_grid.py shots/world_ $N $C shots/w.jpg
