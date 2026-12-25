// Simulated damage: which parts of a vehicle are hurt, what breaks them, and what that does to the drive. No rendering here.
// The physics (vehicle-physics.js) reports hits, bottoming and shaft loads; this keeps the state and hands back factors.
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
export const MAXD=8;                                                         // dents kept per vehicle
const HARD=new Set([5,6,10]);                                                 // cliff, sandstone and basalt cut tyres
export function createWreck(spec,NW,emit){
  const W={ mode:0, air:new Float32Array(NW).fill(1), leak:new Float32Array(NW), shaft:new Uint8Array(NW), shock:new Uint8Array(NW), toe:[0,0], rad:0, cool:1, skid:0, lampA:[0,0], lamp:[0,0], glass:0, dents:[], ver:0, n:0,
    kt:new Float64Array(NW).fill(1), mu:new Float64Array(NW).fill(1), rr:new Float64Array(NW).fill(1), strain:new Float64Array(NW), fat:new Float64Array(NW), sf:new Float64Array(NW), cut:new Float64Array(NW), acc:new Float64Array(64), crush:0, broke:0, warnT:0, tough:1 };
  const B=spec.body, GT=(spec.mass||2300)*9.81, lim=(spec.shaftK||.58)*GT*spec.tyreR*(NW>4?.62:1), stopLim=GT/NW*(spec.shockK||4.2), tell=(part,i=0)=>{ W.ver++; count(); emit('part',{part,i}); };
  const count=()=>{ let b=0; for(let i=0;i<NW;i++)b+=W.shaft[i]; W.broke=b; W.n=faults(W,NW).length; };
  W.limit=lim; W.stopLim=stopLim;
  // body contact at speed e (m/s into the surface). p = point, d = direction the metal is pushed, both in the vehicle frame
  W.hit=(e,p,d,kind)=>{ if(!W.mode)return; e-=1.1; if(e<=0)return; const z=p[2],y=p[1],skid=kind==='skid',front=z<B.front+.55;
    if(!skid&&kind!=='axle')W.dent(p,d,.011*Math.pow(e,1.2)*(kind==='bumper'?.6:1)); if(kind==='roof'||y>B.hood+.2&&z>B.cabFront-.3&&z<B.cabFront+.5)glass(.16*Math.pow(e,1.1)); if(W.mode===2)return lamps(p,e,front);
    const h=Math.pow(e,1.6); lamps(p,e,front); if(front&&!skid&&kind!=='axle'){ const was=W.rad; W.rad=Math.min(1,W.rad+.034*h/W.tough); if(was<.5&&W.rad>=.5)tell('radiator'); }
    if(skid&&z>-.1){ const was=W.skid; W.skid=Math.min(1,W.skid+.06*h/W.tough); if(was<.5&&W.skid>=.5)tell('tank'); } };
  const lamps=(p,e,front)=>{ if(!front||Math.abs(p[0])<B.halfW*.35)return; const s=p[0]<0?0:1; W.lampA[s]+=.14*e*(p[1]>B.hood-.45?1.5:.7); if(W.lampA[s]>.6&&!W.lamp[s]){ W.lamp[s]=1; tell('lamp',s); } };
  const glass=a=>{ if(spec.open)return; const was=W.glass; W.glass=Math.min(1,W.glass+a); W.ver++; if(was<.25&&W.glass>=.25)tell('glass'); };
  // a hub or an axle housing clouted sideways: bends the steering arms, cuts sidewalls
  W.wheelHit=(i,e,surf,nose)=>{ if(W.mode!==1)return; e-=1.5; if(e<=0)return; if(i<2){ const was=Math.abs(W.toe[i]); W.toe[i]=clamp(W.toe[i]+(i?1:-1)*.010*Math.pow(e,1.3)*(nose?1:.6)/W.tough,-.13,.13); W.ver++; if(was<.03&&Math.abs(W.toe[i])>=.03)tell('steer',i); } if(e>.6)cut(i,.16*e*(HARD.has(surf)?1:.4)); };
  const cut=(i,a)=>{ if(W.leak[i]||W.air[i]<.5)return; W.cut[i]+=a; if(W.cut[i]>=1){ W.leak[i]=.45; W.cut[i]=0; tell('tyre',i); } };
  // rim driven onto rock through a flattened tyre: v = closing speed, over = how far past the rim (m)
  W.pinch=(i,v,over,surf,soft)=>{ if(W.mode===1&&v>1.0&&HARD.has(surf)&&!soft)cut(i,(v-1.0)*.10+over*1.2); };
  W.stop=(i,f,dt)=>{ if(W.mode!==1||W.shock[i])return; const x=f/stopLim/W.tough-1; if(x>0){ W.sf[i]+=x*dt*60; if(W.sf[i]>1){ W.shock[i]=1; W.sf[i]=0; tell('shock',i); } } else if(W.sf[i]>0)W.sf[i]-=dt*.02; };
  W.load=(i,T,dt,driven)=>{ if(W.mode!==1||W.shaft[i])return; W.strain[i]+=(Math.abs(T)-W.strain[i])*Math.min(1,dt*60); const x=W.strain[i]/(lim*W.tough); if(x>1){ W.fat[i]+=(x-1)*dt*5; if(W.fat[i]>1){ let left=0; for(let k=0;k<NW;k++)if(driven(k)&&!W.shaft[k])left++; W.fat[i]=0; if(left>2){ W.shaft[i]=1; tell('shaft',i); } } else if(W.fat[i]>.45&&W.warnT<=0){ W.warnT=9; emit('strain',{i}); } } else if(W.fat[i]>0)W.fat[i]-=dt*.05; };
  // weight resting on a panel and grinding along rock
  W.grind=(k,N,slip,p,d,dt)=>{ if(!W.mode||N<8000)return; const a=W.acc; a[k]+=(N/8000-1)*dt*(.25+Math.min(2,slip)); if(a[k]>.45){ a[k]=0; W.dent(p,d,.014); W.crush=1; } };
  W.dent=(p,d,h)=>{ if(h<.004)return; const D=W.dents; let b=null,bd=1e9; for(const q of D){ const r=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]); if(r<bd){ bd=r; b=q; } } if(b&&(bd<.38||D.length>=MAXD)){ const t=h/(b[6]+h); for(let i=0;i<3;i++){ b[i]=lerp(b[i],p[i],bd<.38?t:0); b[3+i]=lerp(b[3+i],d[i],t); } b[6]=Math.min(.24,b[6]+h*.75); } else D.push([p[0],p[1],p[2],d[0],d[1],d[2],Math.min(.24,h)]); W.ver++; };
  // slow things, 60 times a second. Returns fuel lost (share of a tank)
  W.tick=(dt,running,temp)=>{ if(!W.mode)return 0; W.warnT-=dt; for(let i=0;i<NW;i++){ if(W.leak[i]){ W.air[i]-=W.leak[i]*dt; if(W.air[i]<=0){ W.air[i]=0; W.leak[i]=0; } } const a=W.air[i]; W.kt[i]=lerp(.085,1,a); W.mu[i]=lerp(.80,1,a); W.rr[i]=lerp(5,1,a); if(W.cut[i]>0)W.cut[i]-=dt*.004; }
    if(W.rad>=.5&&W.cool>0)W.cool=Math.max(0,W.cool-dt*(running?.012:.004)*(.5+W.rad)); if(W.cool<.02&&!W._hot&&temp>.9){ W._hot=1; emit('part',{part:'hot',i:0}); } return W.skid>=.5&&running?dt*.0011*W.skid:0; };
  W.fix=id=>{ const k=id.replace(/\d/,''),i=+(id.match(/\d/)||[0])[0]; if(k==='tyre'){ W.air[i]=1; W.leak[i]=W.cut[i]=0; W.kt[i]=W.mu[i]=W.rr[i]=1; } else if(k==='shaft'){ W.shaft[i]=0; W.fat[i]=0; } else if(k==='shock'){ W.shock[i]=0; W.sf[i]=0; } else if(k==='steer')W.toe[i]=0; else if(k==='radiator'){ W.rad=.15; W.cool=1; W._hot=0; } else if(k==='tank')W.skid=.15; else if(k==='lamp'){ W.lamp[i]=0; W.lampA[i]=0; } else if(k==='glass')W.glass=0; W.ver++; count(); };
  W.repair=()=>{ for(const f of faults(W,NW))W.fix(f.id); W.rad=W.skid=W.glass=0; W.cool=1; W.toe[0]=W.toe[1]=0; W.lampA[0]=W.lampA[1]=0; W.cut.fill(0); W.fat.fill(0); W.sf.fill(0); W.acc.fill(0); W.dents.length=0; W.ver++; count(); };
  const r2=a=>Array.from(a,v=>+v.toFixed(3));
  W.save=()=>W.n||W.dents.length||W.rad||W.skid||W.glass||W.lampA[0]||W.lampA[1]?{ a:r2(W.air),s:r2(W.shaft),p:r2(W.shock),t:r2(W.toe),r:+W.rad.toFixed(3),c:+W.cool.toFixed(3),k:+W.skid.toFixed(3),l:r2(W.lamp),g:+W.glass.toFixed(3),d:W.dents.map(r2) }:null;
  W.set=o=>{ W.repair(); if(o&&o.a?.length===NW){ W.air.set(o.a.map(v=>v<.5?0:1)); W.shaft.set(o.s); W.shock.set(o.p); W.toe=o.t.slice(); W.rad=o.r; W.cool=o.c; W.skid=o.k; W.lamp=o.l.slice(); W.lampA=o.l.map(v=>v?1:0); W.glass=o.g; W.dents=o.d.map(q=>q.slice()); W.ver++; count(); W.tick(1e-6,false,0); } };
  return W; }
const SIDE=(i,NW)=>`${NW>4?['Front','Middle','Rear'][i>>1]:i<2?'Front':'Rear'} ${i&1?'right':'left'}`;
export const partName=(part,i,NW)=>({ tyre:`${SIDE(i,NW)} tyre is flat`, shaft:`${SIDE(i,NW)} axle shaft snapped`, shock:`${SIDE(i,NW)} shock is broken`, steer:`${i?'Right':'Left'} steering arm is bent`, radiator:'Radiator is leaking', tank:'Fuel tank is leaking', lamp:`${i?'Right':'Left'} headlight is smashed`, glass:'Windscreen is cracked', hot:'Engine is overheating' })[part];
// what is wrong, what it does, what it costs in the garage, and whether a trailside kit can fix it
export function faults(W,NW=W.air.length){ const L=[],add=(id,part,i,cost,fx,kit=true)=>L.push({id,part,i,name:partName(part,i,NW),cost,fx,kit}); for(let i=0;i<NW;i++)if(W.air[i]<.6||W.leak[i])add('tyre'+i,'tyre',i,140,'Drags to that side, less grip'); for(let i=0;i<NW;i++)if(W.shaft[i])add('shaft'+i,'shaft',i,280,'No drive on that wheel. Lock the axle to keep its partner turning'); if(W.rad>=.5)add('radiator','radiator',0,220,'Coolant runs out, then the engine overheats and loses power'); if(W.skid>=.5)add('tank','tank',0,160,'Loses fuel while the engine runs'); for(let i=0;i<2;i++)if(Math.abs(W.toe[i])>=.03)add('steer'+i,'steer',i,160,'Pulls to one side'); for(let i=0;i<NW;i++)if(W.shock[i])add('shock'+i,'shock',i,190,'That corner sags and bounces'); for(let i=0;i<2;i++)if(W.lamp[i])add('lamp'+i,'lamp',i,50,'Half the light at night',false); if(W.glass>=.25)add('glass','glass',0,110,'Harder to see from the cab',false); return L; }
