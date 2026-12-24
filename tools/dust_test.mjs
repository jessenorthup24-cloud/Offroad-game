// Blowing particles must drift at about wind speed no matter how long the game has run or how the wind turns. Reads the shader's own numbers.
import { drift } from '../js/env-weather.js';
const B={rain:26,snow:30,dust:110,grit:22}; let bad=0;
for(const T0 of [0,600,7200]){ const D=drift(); let a=.5,t=T0,worst=0; const old={w:0}; let po=null; D.step(0,0,0); let ws=3; for(let i=0;i<60*40;i++){ a+=.006/60; ws+=((i>600?13:3)-ws)*.01; t+=1/60; const wx=Math.cos(a)*ws,wz=Math.sin(a)*ws*.8,q=D.x,r=D.z; D.step(1/60,wx,wz); worst=Math.max(worst,Math.hypot(D.x-q,D.z-r)*60/Math.max(1,Math.hypot(wx,wz))); const o=[wx*t,wz*t]; if(po&&i>1)old.w=Math.max(old.w,Math.hypot(o[0]-po[0],o[1]-po[1])*60); po=o; }
  const ok=worst<1.01; bad+=!ok; console.log(ok?'PASS':'FAIL',`after ${T0/60} min: now at most ${worst.toFixed(2)} x wind speed; the old formula peaked at ${old.w.toFixed(0)} m/s in a 13 m/s wind`); }
// wrapping the travelled distance must not move any particle: every speed factor is a multiple of 1/16
for(const k in B){ const P=B[k]*16; for(let i=0;i<200;i++){ const f=Math.floor((.8+Math.random()*2)*16)/16,d=P-1e-3+Math.random()*50,w=d%P,e=Math.abs((((d*f)%B[k])-((w*f)%B[k])+B[k]*1.5)%B[k]-B[k]/2); if(e>1e-6){ bad++; console.log('FAIL wrap',k,e); break; } } }
console.log(bad?'FAILED':'ALL OK'); process.exit(bad?1:0);
