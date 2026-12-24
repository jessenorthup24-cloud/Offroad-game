#!/bin/bash
# world_ig.sh QUERY js... : integrated game contact sheet -> shots/w.jpg. S(x,z,heading,hour,weather) stages a shot.
cd /home/claude/mud; rm -f shots/world_i*.png; Q=$1; shift; N=$#; F='const S=(x,z,h,t,w)=>{const e=app.env;e.auto=false;app.opt.cycle="off";e.setTime(t);e.setWeather(w,0);const i=dbg.stage(x,z,h,1);for(let k=0;k<3;k++)app.world(.05);e.grass.update(app.camera,true);return Object.assign(dbg.shot(),{p:i.pos})};'
A=(); for j in "$@"; do A+=(--js "(async()=>{document.getElementById('load')?.remove(); $F return $j})()"); done
timeout 590 python3 tools/shot.py "index.html?debug&$Q" shots/world_i%d.png --w ${W:-800} --h ${H:-450} --timeout 240 "${A[@]}" 2>&1 | cut -c1-900; python3 tools/world_grid.py shots/world_i $N 2 shots/w.jpg
