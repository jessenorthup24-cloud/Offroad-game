#!/bin/bash
# usage: test/javelina_shots.sh OUTPREFIX QUALITY W H  view...   (named cameras for a small machine)
cd "$(dirname "$0")/.."; o=$1; q=$2; w=$3; h=$4; shift 4; a=(--js "window.VV=(n,o)=>{let r=view(n,o);for(let i=0;i<40;i++)truck.update(.03,s,null);o={...o,dt:.001};delete o.pose;return view(n,o)};truck.setPaint('#b0481a');s.temp=.6;1")
for v in "$@"; do case $v in
f34) j="view('x',{cam:[-1.9,.75,-2.6],at:[0,.42,-.05],fov:34})";;
r34) j="view('x',{cam:[1.8,1.0,2.7],at:[0,.42,.05],fov:34})";;
side) j="view('x',{cam:[3.6,.45,0],at:[0,.45,0],fov:34})";;
sideL) j="view('x',{cam:[-3.6,.45,0],at:[0,.45,0],fov:34})";;
front) j="view('x',{cam:[0,.55,-3.6],at:[0,.45,0],fov:32})";;
rear) j="view('x',{cam:[0,.75,3.6],at:[0,.45,0],fov:32})";;
top) j="view('x',{cam:[.01,4.2,.1],at:[0,0,0],fov:34})";;
eye) j="view('x',{cam:[0,1.33,-.05],at:[0,.55,-1.2],fov:80})";;
bump) j="view('x',{pose:{hub:[.13,-.14,-.14,.13],steer:.6},cam:[-1.5,.15,-2.2],at:[0,.12,-.3],fov:36})";;
droop) j="view('x',{pose:{hub:[-.15,-.15,-.15,-.15],steer:-.6},cam:[-1.3,.25,-2.0],at:[-.1,.12,-.6],fov:36})";;
rbump) j="view('x',{pose:{hub:[-.14,.14,.14,-.14],steer:0},cam:[1.2,.2,2.0],at:[.1,.12,.5],fov:36})";;
rest) j="view('x',{pose:{hub:[0,0,0,0],steer:0,squash:.016},cam:[2.4,.9,-2.2],at:[0,.42,-.05],fov:34})";;
under) j="view('x',{noground:true,cam:[.9,-1.3,-1.5],at:[0,.05,0],fov:50})";;
foot) j="view('x',{cam:[1.6,.55,-.5],at:[.2,.28,.05],fov:32})";;
footL) j="view('x',{cam:[-1.6,.5,.4],at:[-.2,.25,0],fov:32})";;
hands) j="view('x',{cam:[.9,1.2,-1.05],at:[.1,.82,-.3],fov:32})";;
dash) j="view('x',{cam:[.12,1.15,.0],at:[0,.75,-.42],fov:42})";;
nose) j="view('x',{cam:[-.6,.6,-1.9],at:[0,.4,-.9],fov:32})";;
tail) j="view('x',{cam:[.55,.75,2.0],at:[0,.45,.9],fov:32})";;
arms) j="view('x',{cam:[-.75,.02,-1.75],at:[-.28,.1,-.66],fov:34})";;
lock) j="view('x',{pose:{hub:[0,0,0,0],steer:.62,squash:.016},cam:[1.5,1.5,-1.9],at:[0,.6,-.2],fov:36})";;
lockL) j="view('x',{pose:{hub:[0,0,0,0],steer:-.62,squash:.016},cam:[1.5,1.5,1.7],at:[0,.6,-.1],fov:36})";;
*) j="$v";; esac; j="${j/view(/VV(}"; a+=(--js "$j"); done
python3 tools/shot.py "test/truck.html?v=javelina&q=$q" "shots/javelina_${o}_%d.png" --w $w --h $h "${a[@]}" 2>&1 | grep -v "GL Driver\|GPU" | cut -c1-400
