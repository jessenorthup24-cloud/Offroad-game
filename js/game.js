// Progression: haul jobs, trail trials, lookouts, lost cargo, skill payouts, garage upgrades, save data. No rendering here.
import { POIS, TRAILS, BIOMES } from './config.js'; import { clamp, mulberry } from './noise.js';
export const poi=id=>POIS.find(p=>p.id===id);
export const JOBS=[
  { id:'j1', title:'Saw blades',        from:'camp',   to:'sawmill', cargo:'crate',  kg:250, pay:900,  diff:1, text:'Light first run down the haul road. Keep it rolling through the wet stretch.' },
  { id:'j2', title:'Bog rations',       from:'sawmill',to:'bogcamp', cargo:'crate',  kg:320, pay:1500, diff:3, text:'The road turns to soup past the mill. Low range, lockers in, steady throttle.' },
  { id:'j3', title:'Pipe timber',       from:'sawmill',to:'geo',     cargo:'timber', kg:650, pay:2300, diff:2, text:'Shoring timber for the steam wells. Loose ash on the last climb.' },
  { id:'j4', title:'Heating oil',       from:'camp',   to:'lodge',   cargo:'barrels',kg:560, pay:2100, diff:3, text:'The lodge is running cold. Drums slosh, so take the switchbacks gently.' },
  { id:'j5', title:'Drill string',      from:'mesa',   to:'camp',    cargo:'drill',  kg:700, pay:2200, diff:2, text:'Bring the worn drill string back through the wash for repair.' },
  { id:'j6', title:'Arch survey kit',   from:'mesa',   to:'arch',    cargo:'crate',  kg:280, pay:1400, diff:2, text:'Survey gear for the crew at the arch. Watch the ledges.' },
  { id:'j7', title:'Vent sensors',      from:'geo',    to:'vent',    cargo:'crate',  kg:240, pay:2400, diff:5, text:"Straight across Devil's Clinker. Pick a line and crawl it." },
  { id:'j8', title:'Ice cabin fuel',    from:'lodge',  to:'lake',    cargo:'barrels',kg:520, pay:2600, diff:4, text:'Deep snow over the traverse, then onto the ice. Brake early.' },
  { id:'j9', title:'Water run',         from:'oasis',  to:'wreck',   cargo:'barrels',kg:600, pay:2400, diff:3, text:'Air down, stay on the throttle and never stop facing uphill.' },
  { id:'j10',title:'The long haul',     from:'oasis',  to:'lodge',   cargo:'drill',  kg:850, pay:6500, diff:4, text:'Desert to glacier in one trip. Everything you have learned, with 850 kg on the back.' },
];
// Loads that go on the trailer. Same shape as JOBS; cargo names come from js/trailer-loads.js
export const HAULS=[
  { id:'h1', title:'Backup generator',  from:'camp',   to:'geo',     cargo:'generator',kg:1400, pay:2600, diff:2, text:'A good first tow. Brake early, swing wide, and let the truck settle before each bend.' },
  { id:'h2', title:'Digger for the mesa',from:'camp',  to:'mesa',    cargo:'digger',   kg:1900, pay:3400, diff:2, text:'A mini excavator, chained at four corners. It sits tall, so take the wash crossings slowly.' },
  { id:'h3', title:'Drill casing',      from:'mesa',   to:'camp',    cargo:'pipes',    kg:2200, pay:3500, diff:2, text:'Eighteen lengths of steel pipe. Low, heavy, and slow to stop.' },
  { id:'h4', title:'Oasis water tank',  from:'camp',   to:'oasis',   cargo:'tank',     kg:2400, pay:4000, diff:3, text:'Full tank and pump. Keep it rolling in the sand and do not stop halfway up a dune.' },
  { id:'h5', title:'Sawlogs',           from:'sawmill',to:'camp',    cargo:'sawlogs',  kg:1500, pay:4600, diff:4, text:'Back through the mud with twelve logs behind you. Low range, rear lock, tyres aired down.' },
  { id:'h6', title:'Convoy recovery',   from:'oasis',  to:'wreck',   cargo:'digger',   kg:1900, pay:5600, diff:4, text:'They need the digger at the buried convoy. Deep sand the whole way.' },
  { id:'h7', title:'Lodge roof timber', from:'sawmill',to:'lodge',   cargo:'lumber',   kg:1400, pay:7400, diff:5, text:'Mud first, then the climb into the snow. Mud tyres and a good winch will earn their keep.' },
  { id:'h8', title:'Power for the wells',from:'mesa',  to:'geo',     cargo:'generator',kg:2600, pay:7800, diff:3, text:'The big set, right across the map. Two and a half tonnes that will push you downhill.' },
].map(j=>({...j,trailer:true}));
const findJob=id=>JOBS.find(j=>j.id===id)||HAULS.find(j=>j.id===id);
export const UPGRADES=[
  { id:'tyres',      name:'Tyres',      cost:[1200,2800,5200], tiers:['All-terrain','Mud-terrain','Competition mud','Sticky competition'], gain:'More bite in mud, snow and sand' },
  { id:'engine',     name:'Engine',     cost:[1500,3200,6000], tiers:['Stock engine','Stage 1 tune','Stage 2 build','Race build'], gain:'More torque and power' },
  { id:'suspension', name:'Suspension', cost:[1100,2600,4800], tiers:['Stock coils','Long travel','Remote reservoir','Coilover crawler'], gain:'More travel, better control' },
  { id:'winch',      name:'Winch',      cost:[700,1600,3000],  tiers:['5.5 t','7 t','9 t','12 t synthetic'], gain:'Stronger pull, faster reel' },
  { id:'lift',       name:'Lift kit',   cost:[1000,2400,4200], tiers:['Stock height','2-inch','4-inch','6-inch'], gain:'Clearance over ledges and ruts' },
];
export const PAINTS=[['Dune tan','#8a7650'],['Field olive','#4d5139'],['Glacier white','#c9c8c1'],['Gunmetal','#3b4043'],['Rust red','#6f2a1c'],['Night blue','#1e2f42'],['Expedition yellow','#b98a22']];
const PAINT0={kestrel:4,drover:1,dustback:2,ironhorn:6,behemoth:5}; // factory colours
const KEY='deeprut.save.v1';
export class Game{
  constructor(hooks){ this.h=hooks; this.s={cash:600,done:{},trials:{},towers:{},visited:{camp:1},crates:{},up:{tyres:0,engine:0,suspension:0,winch:0,lift:0},paint:0,vehicle:'bulldog',ups:{},paints:{},job:null,stats:{km:0}}; try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d)Object.assign(this.s,d,{up:{...this.s.up,...d.up},stats:{...this.s.stats,...d.stats}}); }catch{}
    { const s=this.s; if(!s.ups.bulldog)s.ups.bulldog={...s.up}; if(s.paints.bulldog==null)s.paints.bulldog=s.paint; this.useVehicle(s.vehicle); }
    this.job=null; this.trial=null; this.way=null; this.crates=[]; this.near=null; this.sk={air:0,tilt:0,wade:0,stuck:0,cool:0}; this._save=0; }
  // each vehicle keeps its own upgrades and paint
  useVehicle(id){ const s=this.s; s.vehicle=id; s.up=s.ups[id]??={tyres:0,engine:0,suspension:0,winch:0,lift:0}; s.paint=s.paints[id]??PAINT0[id]??0; }
  setPaint(i){ this.s.paint=this.s.paints[this.s.vehicle]=i; this.save(); }
  save(){ if(this.h.saveTow)this.s.tow=this.h.saveTow(); try{ localStorage.setItem(KEY,JSON.stringify(this.s)); }catch{} }
  resume(){ if(this.s.job){ const j=findJob(this.s.job.id); if(j){ this.job={...j,stage:this.s.job.stage}; if(this.job.stage&&!j.trailer)this.h.cargo(j.cargo,j.kg); } } }   // trailer loads come back with the trailer (App.restoreTrailer)
  pay(n,why){ this.s.cash+=n; this.h.toast(why,n); this.h.sound('cash'); this.save(); }
  // 15 lost supply crates, 3 per biome, placed deterministically off the trails
  placeCrates(terrain){ const r=mulberry(4242),w=[0,0,0,0,0]; for(const b of BIOMES){ let n=0,t=0; while(n<3&&t++<900){ const a=r()*6.283,d=70+r()*230,x=b.x+Math.cos(a)*d,z=b.z+Math.sin(a)*d; if(Math.max(Math.abs(x),Math.abs(z))>860)continue; terrain.biomeWeights(x,z,w); if(w[b.id]<.7||terrain.slopeAt(x,z)>.3||terrain.waterAt(x,z)>terrain.heightAt(x,z)-.2||terrain.trailAt(x,z)>.1)continue; if(this.crates.some(c=>Math.hypot(c.x-x,c.z-z)<120))continue; this.crates.push({id:b.key+n,x,z,biome:b.id}); n++; } } return this.crates; }
  target(){ if(this.trial){ const c=this.trial.cps[this.trial.i]; return {x:c[0],z:c[1],name:`Gate ${this.trial.i+1}/${this.trial.cps.length}`,r:11}; } if(this.job){ const t=this.job.trailer&&this.job.stage&&this.h.trailer?.(); if(t&&t.exists&&!t.coupled)return {x:t.pos.x,z:t.pos.z,name:'Your trailer',r:5}; const p=poi(this.job.stage?this.job.to:this.job.from); return {x:p.x,z:p.z,name:p.name,r:p.r}; } return this.way; }
  acceptJob(id){ const j=findJob(id); this.job={...j,stage:0}; this.s.job={id,stage:0}; this.trial=null; this._ask=false; this.h.cargo(null,0); this.h.tow?.(null,0); this.h.toast(`Job taken: ${j.title}`); this.save(); }
  dropJob(){ this.job=null; this.s.job=null; this.h.cargo(null,0); this.h.tow?.(null,0); this.save(); }
  startTrial(id){ this.h.unhitch?.(); const t=TRAILS.find(t=>t.id===id),pts=t.pts,loop=Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<1; let L=0; for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); L*=1.06; const v=[0,11,8.5,6.8,5,3.2][t.diff], gold=L/v; this.trial={t,cps:pts.slice(1),i:0,time:0,count:3.2,gold,silver:gold*1.35,bronze:gold*1.9,loop}; const a=pts[0],b=pts[1]; this.h.teleport(a[0],a[1],Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))); }
  endTrial(){ this.trial=null; }
  buy(id){ const u=UPGRADES.find(u=>u.id===id),l=this.s.up[id]; if(l>=3||this.s.cash<u.cost[l])return false; this.s.cash-=u.cost[l]; this.s.up[id]++; this.save(); this.h.upgrade(this.s.up); this.h.sound('wrench'); return true; }
  update(dt,st,g){ const x=st.pos.x,z=st.pos.z,sp=Math.abs(st.speed); this._save+=dt; this.s.stats.km+=sp*dt/1000; if(this._save>12){ this._save=0; this.s.pos=[x,z,this.h.heading()]; this.s.fuel=st.fuel; this.save(); }
    // places
    this.near=null; for(const p of POIS){ const d=Math.hypot(p.x-x,p.z-z); if(d<p.r+6){ this.near=p; if(!this.s.visited[p.id]){ this.s.visited[p.id]=1; this.h.discover(p); this.pay(150,`Discovered ${p.name}`); } if(p.kind==='tower'&&!this.s.towers[p.id]&&sp<1.5){ this.s.towers[p.id]=1; this.pay(400,`${BIOMES[p.biome].name} charted`); this.h.tower(p); } } }
    if(this.way&&Math.hypot(this.way.x-x,this.way.z-z)<this.way.r)this.way=null;
    for(const c of this.crates)if(!this.s.crates[c.id]&&Math.hypot(c.x-x,c.z-z)<3.4){ this.s.crates[c.id]=1; this.pay(500,`Lost cargo recovered (${Object.keys(this.s.crates).length}/15)`); this.h.crate(c); }
    // job
    if(this.job){ const p=poi(this.job.stage?this.job.to:this.job.from),tj=this.job.trailer,tr=tj?this.h.trailer?.():null; if(Math.hypot(p.x-x,p.z-z)<p.r&&sp<.8){ if(tj&&!tr?.coupled){ if(!this._ask){ this._ask=true; this.h.toast(this.job.stage?'Your trailer is not hitched':'This load needs the trailer. Tap Get trailer'); } } else if(!this.job.stage){ this.job.stage=1; this._ask=false; this.s.job.stage=1; if(tj)this.h.tow(this.job.cargo,this.job.kg); else this.h.cargo(this.job.cargo,this.job.kg); this.h.toast(`Loaded: ${this.job.kg} kg for ${poi(this.job.to).name}`); this.h.sound('load'); this.save(); } else { const hl=tj?tr.health:1,care=Math.max(.6,1-st.damage*.5)*(.5+.5*hl),j=this.job,n=Math.round(j.pay*care*(this.s.done[j.id]?.6:1)/10)*10; this.s.done[j.id]=(this.s.done[j.id]||0)+1; this.job=null; this.s.job=null; if(tj)this.h.tow(null,0); else this.h.cargo(null,0); this.pay(n,`${j.title} delivered`); if(tj&&hl>.97)this.pay(Math.round(j.pay*.01)*10,'Clean haul'); this.h.jobDone(j,n); } } }
    // trial
    const T=this.trial; if(T){ if(T.count>0){ const o=Math.ceil(T.count); T.count-=dt; const n=Math.ceil(T.count); if(n!==o)this.h.count(Math.max(0,n)); } else { T.time+=dt; const c=T.cps[T.i]; if(Math.hypot(c[0]-x,c[1]-z)<11){ T.i++; this.h.sound('gate'); if(T.i>=T.cps.length){ const m=T.time<=T.gold?'Gold':T.time<=T.silver?'Silver':T.time<=T.bronze?'Bronze':'Finished',pay={Gold:1600,Silver:900,Bronze:500,Finished:200}[m]*(.6+T.t.diff*.2)|0,b=this.s.trials[T.t.id],first=!b; if(!b||T.time<b.time)this.s.trials[T.t.id]={time:T.time,medal:m}; this.trial=null; this.pay(first||T.time<b.time?pay:pay/4|0,`${T.t.name}: ${m}`); this.h.trialDone(T,m); } } } }
    this._skills(dt,st); }
  // small cash for driving that deserves it
  _skills(dt,st){ const k=this.sk,sp=Math.abs(st.speed); k.cool-=dt; const say=(n,t)=>{ if(k.cool>0)return; k.cool=2.5; this.pay(n,t); };
    if(st.airborne)k.air+=dt; else { if(k.air>.55&&st.upright>.6)say(Math.round(k.air*90)*1,`Airtime ${k.air.toFixed(1)} s`); k.air=0; }
    const tilt=Math.acos(clamp(st.upright,-1,1))*57.3; if(tilt>30&&tilt<60&&sp>.4&&!st.airborne)k.tilt+=dt; else { if(k.tilt>1.6&&tilt<30)say(60+k.tilt*25|0,`Steep line held ${k.tilt.toFixed(1)} s`); k.tilt=0; }
    if(st.waterDepth>.65&&sp>.4)k.wade+=dt; else { if(k.wade>2.5&&st.waterDepth<.3)say(60+k.wade*15|0,'Deep ford crossed'); if(st.waterDepth<.3)k.wade=0; }
    let sink=0; for(const w of st.wheels)sink+=w.sink; sink/=st.wheels.length; if(sink>.16&&sp<1.2&&st.throttle>.3)k.stuck+=dt; else if(k.stuck>3&&sp>2.5&&sink<.1){ say(150,'Self-recovery'); k.stuck=0; } else if(sp>3)k.stuck=Math.max(0,k.stuck-dt*.3); }
}

export function spline(pts,step=3){ const o=[]; for(let i=0;i<pts.length-1;i++){ const a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],d=pts[i+2]||c,n=Math.max(2,Math.hypot(c[0]-b[0],c[1]-b[1])/step|0); for(let k=0;k<n;k++){ const t=k/n,u=t*t,w=u*t; o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*u+(3*b[j]-a[j]-3*c[j]+d[j])*w))); } } o.push(pts.at(-1)); return o; }
let _tr=null;
export function nearestTrail(x,z,h){ _tr??=TRAILS.map(t=>spline(t.pts,4)); let b=null,bd=1e9; for(const p of _tr)for(let i=0;i<p.length-1;i++){ const d=(p[i][0]-x)**2+(p[i][1]-z)**2; if(d<bd){ bd=d; b=[p[i],p[i+1]]; } } const a=Math.atan2(-(b[1][0]-b[0][0]),-(b[1][1]-b[0][1])),e=Math.atan2(Math.sin(a-h),Math.cos(a-h)); return {x:b[0][0],z:b[0][1],h:Math.abs(e)>1.571?a+Math.PI:a}; } // keeps the way you were facing
