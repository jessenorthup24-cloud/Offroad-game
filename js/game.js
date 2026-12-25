// Progression: haul jobs, trail trials, lookouts, lost cargo, skill payouts, garage upgrades, save data. No rendering here.
import { POIS, TRAILS, LINKS, BIOMES } from './config.js'; import { SITES, PROJECTS, LOADS, OPENED, BONUS, GRAND, project, steps, isBuilt, builtCount, applyDepots } from './rebuild.js'; import { clamp, mulberry } from './noise.js'; import { VEHICLES, vehicle } from './vehicles/index.js'; import { RESCUES, radioCall, spot } from './rescue.js';
export const poi=id=>POIS.find(p=>p.id===id)||SITES.find(p=>p.id===id);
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
export { RESCUES };
const findJob=id=>JOBS.find(j=>j.id===id)||HAULS.find(j=>j.id===id)||RESCUES.find(j=>j.id===id)||LOADS.find(j=>j.id===id)||OPENED.find(j=>j.id===id);
// completed jobs needed before work of this difficulty is offered
export const NEED=[0,0,0,2,5,9];
// dollars a litre: the further from Base Camp, the dearer
export const pumpPrice=p=>({camp:3,sawmill:3.4,geo:3.9,mesa:3.9,oasis:4.5,lodge:5,bogcamp:4.2,arch:4.4,wreck:5.2,vent:4.8,lake:5.6})[p?.id]??3.9;
export const UPGRADES=[
  { id:'tyres',      name:'Tyres',      tiers:['All-terrain','Mud-terrain','Competition mud','Sticky competition'], gain:'More bite in mud, snow and sand' },
  { id:'engine',     name:'Engine',     tiers:['Stock engine','Stage 1 tune','Stage 2 build','Race build'], gain:'More torque and power' },
  { id:'suspension', name:'Suspension', tiers:['Stock coils','Long travel','Remote reservoir','Coilover crawler'], gain:'More travel, better control' },
  { id:'winch',      name:'Winch',       tiers:['5.5 t','7 t','9 t','12 t synthetic'], gain:'Stronger pull, faster reel' },
  { id:'lift',       name:'Lift kit',   tiers:['Stock height','2-inch','4-inch','6-inch'], gain:'Clearance over ledges and ruts' },
];
export const COST=[1,2,3];   // upgrade points for each step
export const PAINTS=[['Dune tan','#8a7650'],['Field olive','#4d5139'],['Glacier white','#c9c8c1'],['Gunmetal','#3b4043'],['Rust red','#6f2a1c'],['Night blue','#1e2f42'],['Expedition yellow','#b98a22'],['Desert teal','#2c6a6b'],['Signal orange','#b0481a'],['Lime','#6f8f1f'],['Satin black','#17181a'],['Ultraviolet','#5e1a72']];
export const PAINT0={kestrel:4,drover:1,dustback:2,ironhorn:6,behemoth:5,gila:7,tarantula:9,jackrabbit:11,javelina:8,thunderhead:2}; // factory colours
const KEY='deeprut.save.v1';
export class Game{
  constructor(hooks){ this.h=hooks; this.s={cash:600,done:{},trials:{},towers:{},visited:{camp:1},crates:{},up:{tyres:0,engine:0,suspension:0,winch:0,lift:0},paint:0,vehicle:'bulldog',ups:{},paints:{},job:null,stats:{km:0},v:2,owned:{bulldog:1},jobs:0,pts:0,cans:1,fuels:{},hurt:{},radio:null,radioN:0,sites:{},wreck:{},crawls:{},kits:4}; let old=false; try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d){ old=!d.v; Object.assign(this.s,d,{up:{...this.s.up,...d.up},stats:{...this.s.stats,...d.stats}}); } }catch{}
    if(old)this._convert();
    if(this.s.loan){ this.s.vehicle=this.s.loan.v; if(this.s.loan.p)this.s.pos=this.s.loan.p; delete this.s.loan; } // closed the game while out in the club's crawler
    { const s=this.s; if(!s.ups.bulldog)s.ups.bulldog={...s.up}; if(s.paints.bulldog==null)s.paints.bulldog=s.paint; this.useVehicle(s.vehicle); }
    applyDepots(this.s); this.job=null; this.trial=null; this.crawl=null; this.way=null; this.crates=[]; this.near=null; this.sk={air:0,tilt:0,wade:0,stuck:0,cool:0}; this._save=0; }
  // saves from before trucks had to be earned: work already done still counts, parts come back as points, and you start in the Bulldog again
  _convert(){ const s=this.s; s.v=2; s.owned={bulldog:1}; s.vehicle='bulldog'; s.ups={}; s.up={tyres:0,engine:0,suspension:0,winch:0,lift:0}; s.paint=s.paints.bulldog??0; s.jobs=0; s.pts=0; for(const id in s.done){ const j=findJob(id); if(j){ s.jobs++; s.pts+=j.diff; } } s.fuels={}; s.hurt={}; s.fuel=1; this.converted=true; }
  // why a job cannot be taken yet, or '' if it can
  why(j){ if(j.needs&&!isBuilt(this.s,j.needs))return `Needs ${project(j.needs).name}`; if(this.s.jobs<NEED[j.diff])return `Opens after ${NEED[j.diff]} jobs`; if(j.proj){ if(steps(this.s,j.proj)!==j.step)return 'Not yet'; if(this.job?.id!==j.id&&this.s.cash+(this.s.job?.paid||0)<j.cost)return `Materials cost $${j.cost.toLocaleString()}`; } return ''; }
  open(j){ return !this.why(j); }
  // every finished project raises all job pay a little, for good
  get bonus(){ return 1+BONUS*builtCount(this.s); }
  worth(j){ return Math.round(j.pay*(!j.radio&&this.s.done[j.id]?.6:1)*this.bonus/10)*10; }
  canBuy(v){ return !this.s.owned[v.id]&&this.s.jobs>=v.jobs&&this.s.cash>=v.price; }
  buyVehicle(id){ const v=vehicle(id); if(!this.canBuy(v))return false; this.s.cash-=v.price; this.s.owned[id]=1; this.s.fuels[id]=1; this.s.hurt[id]=0; this.save(); this.h.sound('cash'); return true; }
  get maxDiff(){ let d=1; for(let i=1;i<6;i++)if(this.s.jobs>=NEED[i])d=i; return d; }
  radio(){ const s=this.s; return s.radio??=radioCall(Math.min(4,this.maxDiff),Math.random,++s.radioN); }
  newRadio(){ this.s.radio=null; const r=this.radio(); this.save(); return r; }
  carrying(){ const j=this.job; return !!j&&(j.rescue?!!this.h.casualty?.()?.hooked:!!j.stage); }
  // pay-out shared by every kind of job. First time: as many points as the job is hard. Repeats: one point.
  finish(j,n,why){ if(j.proj)return this.build(j); const s=this.s,first=j.radio||!s.done[j.id],pts=j.radio?1:first?j.diff:1,before=s.jobs; if(!j.radio)s.done[j.id]=(s.done[j.id]||0)+1; else s.radio=null; if(first)s.jobs++; s.pts+=pts; this.job=null; s.job=null; this.pay(n,why); const got=VEHICLES.filter(v=>v.jobs>before&&v.jobs<=s.jobs),harder=NEED.some((k,i)=>i>2&&k>before&&k<=s.jobs); this.h.jobDone(j,n,pts,got,harder); }
  // a load reached its site: it counts as a job, pays in points, and the site moves on a step
  build(j){ const s=this.s,p=project(j.proj),before=s.jobs; s.sites[p.id]=j.step+1; s.done[j.id]=1; s.jobs++; s.pts+=j.diff; this.job=null; s.job=null; const last=isBuilt(s,p.id),all=last&&builtCount(s)===PROJECTS.length; if(all)s.cash+=GRAND; applyDepots(s); _tr=null; this.save(); this.h.sound('cash'); const got=VEHICLES.filter(v=>v.jobs>before&&v.jobs<=s.jobs),harder=NEED.some((k,i)=>i>2&&k>before&&k<=s.jobs); this.h.built(p,j,last,all,got,harder); }
  rescueDone(){ const j=this.job,c=this.h.casualty(); if(!j)return; const care=clamp(1-(c?.damage||0)*.8,.5,1),n=Math.round(this.worth(j)*care/10)*10; this.h.released(); this.finish(j,n,j.state==='fuel'?'They are on their way':`${c?.name||'Truck'} brought in`); }
  // each vehicle keeps its own upgrades and paint
  useVehicle(id){ const s=this.s; s.vehicle=id; s.up=s.ups[id]??={tyres:0,engine:0,suspension:0,winch:0,lift:0}; s.paint=s.paints[id]??PAINT0[id]??0; }
  setPaint(i){ this.s.paint=this.s.paints[this.s.vehicle]=i; this.save(); }
  save(){ if(this.h.parts&&this._up)this.s.wreck[this.s.vehicle]=this.h.parts()??null; if(this.h.saveTow)this.s.tow=this.h.saveTow(); try{ localStorage.setItem(KEY,JSON.stringify(this.s)); }catch{} }
  resume(){ if(this.s.job){ const sj=this.s.job,j=sj.radio||findJob(sj.id); if(j?.rescue){ this.job={...j,stage:sj.stage||0,...(sj.p?{p:sj.p,loose:!!sj.loose}:{})}; this.h.callOut(this.job); return; } if(j){ this.job={...j,stage:this.s.job.stage}; if(this.job.stage&&!j.trailer)this.h.cargo(j.cargo,j.kg); } } }   // trailer loads come back with the trailer (App.restoreTrailer)
  pay(n,why){ this.s.cash+=n; this.h.toast(why,n); this.h.sound('cash'); this.save(); }
  // 15 lost supply crates, 3 per biome, placed deterministically off the trails
  placeCrates(terrain){ const r=mulberry(4242),w=[0,0,0,0,0]; for(const b of BIOMES){ let n=0,t=0; while(n<3&&t++<900){ const a=r()*6.283,d=70+r()*230,x=b.x+Math.cos(a)*d,z=b.z+Math.sin(a)*d; if(Math.max(Math.abs(x),Math.abs(z))>860)continue; terrain.biomeWeights(x,z,w); if(w[b.id]<.7||terrain.slopeAt(x,z)>.3||terrain.waterAt(x,z)>terrain.heightAt(x,z)-.2||terrain.trailAt(x,z)>.1)continue; if(this.crates.some(c=>Math.hypot(c.x-x,c.z-z)<120))continue; this.crates.push({id:b.key+n,x,z,biome:b.id}); n++; } } return this.crates; }
  target(){ if(this.crawl){ const k=this.crawl,w=k.G[k.i]; return k.done||!w?null:{x:w.m.x,z:w.m.z,name:`Gate ${k.n+1}`,r:2,low:1}; } if(this.job?.rescue&&!this.trial){ const j=this.job,c=this.h.casualty?.(),q=c||(this._sp??=spot(j)); if(j.state==='fuel'||!j.stage||!c)return {x:q.x,z:q.z,name:vehicle(j.veh).name,r:9}; if(!c.hooked){ return c.d>30?{x:c.x,z:c.z,name:c.name,r:9}:{x:c.hx,z:c.hz,name:c.tip,r:3}; } const p=poi(j.to); return {x:p.x,z:p.z,name:p.name,r:p.r}; } if(this.trial){ const c=this.trial.cps[this.trial.i]; return {x:c[0],z:c[1],name:`Gate ${this.trial.i+1}/${this.trial.cps.length}`,r:11}; } if(this.job){ const t=this.job.trailer&&this.job.stage&&this.h.trailer?.(); if(t&&t.exists&&!t.coupled)return {x:t.pos.x,z:t.pos.z,name:'Your trailer',r:5}; const p=poi(this.job.stage?this.job.to:this.job.from); return {x:p.x,z:p.z,name:p.name,r:p.r}; } return this.way; }
  freeFuelOn(b){ this.h.freeFuel(b); }
  // a finished crawling course: the first time counts as a job, a better medal pays the difference
  crawlDone(c,score,medal,time,veh,loan){ const s=this.s,b=s.crawls[c.id],worth=m=>({Gold:1500,Silver:900,Bronze:500,Finished:250}[m]||0)*(.5+c.diff*.35)*(loan?.5:1)|0,before=s.jobs,first=!b; let pts=0; if(first){ s.jobs++; pts=c.diff; s.pts+=pts; } const gain=worth(medal)-(b?.paid||0),cash=gain>0?gain:Math.round(worth(medal)/10); s.crawls[c.id]={score:Math.max(score,b?.score||0),medal:!b||score>b.score?medal:b.medal,time:!b||score>b.score?time:b.time,veh:!b||score>b.score?veh:b.veh,paid:Math.max(worth(medal),b?.paid||0)}; this.pay(cash,`${c.name}: ${medal}`); return { pts, got:VEHICLES.filter(v=>v.jobs>before&&v.jobs<=s.jobs) }; }
  acceptJob(id){ if(this.crawl){ this.h.toast('Leave the course first'); return; } const j=id==='radio'?this.radio():findJob(id); if(!this.open(j)&&!j.radio)return; if(this.forFun){ this.h.toast(`The ${vehicle(this.s.vehicle).name} is just for fun. Take a work truck for jobs`); return; } if(this.job)this.dropJob(); this.job={...j,stage:0}; this._sp=null; if(j.cost)this.s.cash-=j.cost; this.s.job={id,stage:0,...(j.radio?{radio:j}:{}),...(j.cost?{paid:j.cost}:{})}; if(j.rescue){ this.trial=null; this.h.toast(`On our way: ${j.title}`); this.h.callOut(this.job); this.save(); return; } this.trial=null; this._ask=false; this.h.cargo(null,0); this.h.tow?.(null,0); this.h.toast(`Job taken: ${j.title}`); this.save(); }
  // leisure machines, and anything out on a test drive, do not work
  get forFun(){ return !!vehicle(this.s.vehicle).leisure||!!this.s.loan?.test; }
  dropJob(){ if(this.job?.rescue)this.h.released(true); if(this.s.job?.paid){ this.s.cash+=this.s.job.paid; this.h.toast('Materials returned',this.s.job.paid); } this.job=null; this.s.job=null; this.h.cargo(null,0); this.h.tow?.(null,0); this.save(); }
  startTrial(id){ if(this.crawl){ this.h.toast('Leave the course first'); return; } if(this.carrying()){ this.h.toast('Deliver or drop your load first'); return; } if(this.job?.rescue)this.dropJob(); this.h.unhitch?.(); this.h.freeFuel(true); const t=TRAILS.find(t=>t.id===id),pts=t.pts,loop=Math.hypot(pts[0][0]-pts.at(-1)[0],pts[0][1]-pts.at(-1)[1])<1; let L=0; for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]); L*=1.06; const v=[0,11,8.5,6.8,5,3.2][t.diff], gold=L/v; this.from=this.trial?this.from:this.h.where(); this.trial={t,cps:pts.slice(1),i:0,time:0,count:3.2,gold,silver:gold*1.35,bronze:gold*1.9,loop}; const a=pts[0],b=pts[1]; this.h.teleport(a[0],a[1],Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))); }
  endTrial(){ if(!this.trial)return; this.trial=null; this.h.freeFuel(false); if(this.from)this.h.teleport(...this.from); }
  buy(id){ const u=UPGRADES.find(u=>u.id===id),l=this.s.up[id]; if(l>=3||this.s.pts<COST[l])return false; this.s.pts-=COST[l]; this.s.up[id]++; this.save(); this.h.upgrade(this.s.up); this.h.sound('wrench'); return true; }
  // taking a part off gives its points back, so they can go into another truck
  strip(id){ const l=this.s.up[id]; if(!l)return; this.s.up[id]--; this.s.pts+=COST[l-1]; this.save(); this.h.upgrade(this.s.up); this.h.sound('wrench'); }
  update(dt,st,g){ const x=st.pos.x,z=st.pos.z,sp=Math.abs(st.speed); this._save+=dt; this.s.stats.km+=sp*dt/1000; if(this._save>12){ this._save=0; this.s.pos=[x,z,this.h.heading()]; this.s.fuel=this.s.fuels[this.s.vehicle]=st.fuel; this.s.hurt[this.s.vehicle]=st.damage; this.s.wreck[this.s.vehicle]=this.h.parts?.()??null; if(this.job?.rescue){ const c=this.h.casualty(); if(c&&this.job.stage&&this.s.job)Object.assign(this.s.job,{p:[c.x,c.z,c.h],loose:c.loose}); } this.save(); }
    this._fuel(st,sp*dt);
    // places
    this.near=null; for(const p of POIS){ const d=Math.hypot(p.x-x,p.z-z); if(d<p.r+6){ this.near=p; if(!this.s.visited[p.id]){ this.s.visited[p.id]=1; this.h.discover(p); this.pay(150,`Discovered ${p.name}`); } if(p.kind==='tower'&&!this.s.towers[p.id]&&sp<1.5){ this.s.towers[p.id]=1; this.pay(400,`${BIOMES[p.biome].name} charted`); this.h.tower(p); } } }
    if(this.way&&Math.hypot(this.way.x-x,this.way.z-z)<this.way.r)this.way=null;
    for(const c of this.crates)if(!this.s.crates[c.id]&&Math.hypot(c.x-x,c.z-z)<3.4){ this.s.crates[c.id]=1; { const can=this.s.cans<2; if(can)this.s.cans++; this.pay(500,`Lost cargo recovered${can?' with a jerry can':''} (${Object.keys(this.s.crates).length}/15)`); } this.h.crate(c); }
    // job
    if(this.job?.rescue){ const j=this.job,c=this.h.casualty(); if(c){ if(!j.stage&&c.d<16){ j.stage=1; if(this.s.job)this.s.job.stage=1; this.h.found(j,c); this.save(); } else if(j.stage&&j.to){ const p=poi(j.to); if(Math.hypot(p.x-c.x,p.z-c.z)<p.r+5&&c.speed<.7&&sp<.8&&c.loose&&c.up)this.rescueDone(); } } }
    else if(this.job){ const p=poi(this.job.stage?this.job.to:this.job.from),tj=this.job.trailer,tr=tj?this.h.trailer?.():null; if(Math.hypot(p.x-x,p.z-z)<p.r&&sp<.8){ if(tj&&!tr?.coupled){ if(!this._ask){ this._ask=true; this.h.toast(this.job.stage?'Your trailer is not hitched':'This load needs the trailer. Tap Get trailer'); } } else if(!this.job.stage){ this.job.stage=1; this._ask=false; this.s.job.stage=1; if(tj)this.h.tow(this.job.cargo,this.job.kg); else this.h.cargo(this.job.cargo,this.job.kg); this.h.toast(`Loaded: ${this.job.kg} kg for ${poi(this.job.to).name}`); this.h.sound('load'); this.save(); } else { const hl=tj?tr.health:1,care=Math.max(.6,1-st.damage*.5)*(.5+.5*hl),j=this.job,n=Math.round(this.worth(j)*care/10)*10; if(tj)this.h.tow(null,0); else this.h.cargo(null,0); if(tj&&hl>.97&&j.pay)this.pay(Math.round(j.pay*.01)*10,'Clean haul'); this.finish(j,n,`${j.title} delivered`); } } }
    // trial
    const T=this.trial; if(T){ if(T.count>0){ const o=Math.ceil(T.count); T.count-=dt; const n=Math.ceil(T.count); if(n!==o)this.h.count(Math.max(0,n)); } else { T.time+=dt; const c=T.cps[T.i]; if(Math.hypot(c[0]-x,c[1]-z)<11){ T.i++; this.h.sound('gate'); if(T.i>=T.cps.length){ const m=T.time<=T.gold?'Gold':T.time<=T.silver?'Silver':T.time<=T.bronze?'Bronze':'Finished',worth=x=>({Gold:1600,Silver:900,Bronze:500,Finished:200}[x]||0)*(.6+T.t.diff*.2)|0,b=this.s.trials[T.t.id],pay=worth(m)-worth(b?.medal); /* a better medal pays the difference, a repeat pays pocket money */ if(!b||T.time<b.time)this.s.trials[T.t.id]={time:T.time,medal:m}; this.trial=null; this.h.freeFuel(false); this.pay(pay>0?pay:worth(m)/8|0,`${T.t.name}: ${m}`); this.h.trialDone(T,m); } } } }
    this._skills(dt,st); }
  // range left, judged half by the book and half by how you have been driving; warnings on the way down
  _fuel(st,ds){ const f=st.fuel,book=1/(vehicle(this.s.vehicle).range*1000); this._bm??=book; if(this._pf!==undefined&&f<this._pf&&ds>0){ this._bd=(this._bd||0)+ds; this._bf=(this._bf||0)+this._pf-f; if(this._bd>40){ this._bm+=(clamp(this._bf/this._bd,book*.4,book*4)-this._bm)*.22; this._bd=this._bf=0; } } this._pf=f; this.range=f/((this._bm+book)/2);
    const l=f<=0?3:f<.1?2:f<.25?1:0; if(l>(this._fl??l)&&!this.trial&&!this.crawl){ this.h.toast(l===1?`Fuel is getting low. About ${(this.range/1000).toFixed(1)} km left`:l===2?'Nearly dry. Find a pump':'Out of fuel'); this.h.sound('tick'); } this._fl=l; }
  pump(x,z){ let b=null,bd=1e9; for(const p of POIS)if(p.kind==='camp'||p.kind==='depot'){ const d=Math.hypot(p.x-x,p.z-z); if(d<bd){ bd=d; b=p; } } return b; }
  // small cash for driving that deserves it
  _skills(dt,st){ const k=this.sk,sp=Math.abs(st.speed); k.cool-=dt; const say=(n,t)=>{ if(k.cool>0)return; k.cool=2.5; this.pay(n,t); };
    if(st.airborne&&st.upright>.35&&sp>1.5)k.air+=dt; else { if(k.air>.55&&k.air<5&&st.upright>.6)say(Math.round(k.air*90)*1,`Airtime ${k.air.toFixed(1)} s`); k.air=0; }
    const tilt=Math.acos(clamp(st.upright,-1,1))*57.3; if(tilt>30&&tilt<60&&sp>.4&&!st.airborne)k.tilt+=dt; else { if(k.tilt>1.6&&tilt<30)say(60+Math.min(12,k.tilt)*25|0,`Steep line held ${k.tilt.toFixed(1)} s`); k.tilt=0; }
    if(st.waterDepth>.65&&sp>.4)k.wade+=dt; else { if(k.wade>2.5&&st.waterDepth<.3)say(60+Math.min(12,k.wade)*15|0,'Deep ford crossed'); if(st.waterDepth<.3)k.wade=0; }
    let sink=0; for(const w of st.wheels)sink+=w.sink; sink/=st.wheels.length; if(sink>.16&&sp<1.2&&st.throttle>.3)k.stuck+=dt; else if(k.stuck>3&&sp>2.5&&sink<.1){ say(150,'Self-recovery'); k.stuck=0; } else if(sp>3)k.stuck=Math.max(0,k.stuck-dt*.3); }
}

export function spline(pts,step=3){ const o=[]; for(let i=0;i<pts.length-1;i++){ const a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],d=pts[i+2]||c,n=Math.max(2,Math.hypot(c[0]-b[0],c[1]-b[1])/step|0); for(let k=0;k<n;k++){ const t=k/n,u=t*t,w=u*t; o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*u+(3*b[j]-a[j]-3*c[j]+d[j])*w))); } } o.push(pts.at(-1)); return o; }
let _tr=null,_built=()=>false; export const useBuilt=f=>{ _built=f; _tr=null; };
export function nearestTrail(x,z,h){ _tr??=[...TRAILS,...LINKS.filter(l=>_built(l.id))].map(t=>spline(t.pts,4)); let b=null,bd=1e9; for(const p of _tr)for(let i=0;i<p.length-1;i++){ const d=(p[i][0]-x)**2+(p[i][1]-z)**2; if(d<bd){ bd=d; b=[p[i],p[i+1]]; } } const a=Math.atan2(-(b[1][0]-b[0][0]),-(b[1][1]-b[0][1])),e=Math.atan2(Math.sin(a-h),Math.cos(a-h)); return {x:b[0][0],z:b[0][1],h:Math.abs(e)>1.571?a+Math.PI:a}; } // keeps the way you were facing

export function reset(){ try{ localStorage.removeItem(KEY); }catch{} }
