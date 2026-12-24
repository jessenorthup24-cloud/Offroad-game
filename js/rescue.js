// Stranded trucks: where they are, what is wrong with them, and how they behave on the end of a strap. No rendering, so node can test it.
import { TRAILS, POIS } from './config.js'; import { clamp } from './noise.js';
// at = [trail, share of its length, metres to the right, turn from the trail direction]; face -1 points back down the trail.
// state: 'fuel' dry tank | 'dead' will not start | 'bog' sunk in | 'rolled' on its side. bog 0..1.2 = how firmly it sits
export const RESCUES=[
  { id:'r1', title:'Dry tank',          veh:'kestrel',  at:['dunes_main',.52,1.6,0],   state:'fuel',            pay:800,  diff:1, text:'A Kestrel ran dry on the Caravan Route. Share 20 litres and they can drive out.' },
  { id:'r2', title:'Dead on the road',  veh:'drover',   at:['taiga_main',.22,1.8,0],   state:'dead',  to:'sawmill', pay:1300, diff:1, text:'A Packhorse with a dead engine. Hook the strap to its front and bring it to the mill.' },
  { id:'r3', title:'Stuck in the wash', veh:'dustback', at:['canyon_main',.50,1.2,0],  state:'bog',bog:.55,to:'mesa',  pay:1900, diff:2, text:'A Dustback sank into the wash. Low range and a steady pull, then tow it to the dig site.' },
  { id:'r4', title:'Snowed in',         veh:'drover',   at:['alpine_main',.62,1.2,.2], state:'bog',bog:.7, to:'lodge', pay:3600, diff:4, text:'A Packhorse is stuck below the lodge. Stock tyres will not tow it up that climb.' },
  { id:'r5', title:'On its side',       veh:'kestrel',  at:['volc_main',.66,1.8,1.2],  state:'rolled',      to:'geo',   pay:2600, diff:3, text:'A Kestrel tipped over on the Cinder Road. Pull it upright from the side, then tow it in.' },
  { id:'r6', title:'Up to the axles',   veh:'dustback', at:['dunes_run',.22,1.5,0],face:-1, state:'bog',bog:1, to:'oasis', pay:4300, diff:4, text:'A heavy Dustback, buried in soft sand. Air down, take a run at it, or use the winch.' },
  { id:'r7', title:'Drowned Mile call', veh:'drover',   at:['taiga_bog',.34,1,0],face:-1, state:'bog',bog:1, to:'sawmill', pay:4800, diff:4, text:'The worst mud on the map has a Packhorse in it. Bring mud tyres and a good winch.' },
  { id:'r8', title:'Clinker recovery',  veh:'ironhorn', at:['volc_crawl',.90,1,0],     state:'dead',        to:'geo',   pay:7200, diff:5, text:'Four and a half tonnes of dead Ironhorn on broken lava. Send something big.' },
].map(j=>({...j,rescue:true}));

const line=(pts,step=3)=>{ const o=[]; for(let i=0;i<pts.length-1;i++){ const a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],d=pts[i+2]||c,n=Math.max(2,Math.hypot(c[0]-b[0],c[1]-b[1])/step|0); for(let k=0;k<n;k++){ const t=k/n,u=t*t,w=u*t; o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*u+(3*b[j]-a[j]-3*c[j]+d[j])*w))); } } o.push(pts.at(-1)); return o; };
// world position and heading of a call
export function spot(j){ if(j.p)return {x:j.p[0],z:j.p[1],h:j.p[2]}; const [id,f,off,turn]=j.at,P=line(TRAILS.find(t=>t.id===id).pts),i=clamp(Math.round(f*(P.length-1)),1,P.length-2),dx=P[i+1][0]-P[i-1][0],dz=P[i+1][1]-P[i-1][1],l=Math.hypot(dx,dz),h=Math.atan2(-dx,-dz)+(j.face===-1?Math.PI:0); return {x:P[i][0]-dz/l*off,z:P[i][1]+dx/l*off,h:h+turn}; }

// Endless radio calls: a random truck in random trouble on a trail that suits the player's record
const FAULT={ fuel:['Out of fuel','Share 20 litres and they can drive out.'], dead:['Breakdown','The engine is gone. Hook up and tow it in.'], bog:['Stuck fast','It has sunk in. Pull it loose, then tow it in.'], rolled:['Rolled over','Pull it back onto its wheels from the side, then tow it in.'] };
const NAMES={ kestrel:'Kestrel', drover:'Packhorse', dustback:'Dustback' };
export function radioCall(maxDiff,rnd=Math.random,n=0){ const T=TRAILS.filter(t=>t.diff<=maxDiff&&t.id!=='volc_crawl'),t=T[rnd()*T.length|0],f=.2+rnd()*.6,r=rnd(),state=r<.2?'fuel':r<.5?'dead':r<.82?'bog':'rolled',veh=['kestrel','drover','dustback'][rnd()*3|0],j={ at:[t.id,f,1.4,state==='rolled'?1.2:(rnd()-.5)*.4], state, veh, bog:state==='bog'?.4+rnd()*.15*t.diff:0 },s=spot(j);
  let to=null,bd=1e9; const P=line(t.pts,12),far=p=>Math.hypot(p.x-s.x,p.z-s.z),D=POIS.filter(p=>(p.kind==='camp'||p.kind==='depot')&&far(p)>80),on=D.filter(p=>P.some(q=>Math.hypot(q[0]-p.x,q[1]-p.z)<40)); /* a depot on the same trail if there is one, or the player would have to tow cross-country */ for(const p of on.length?on:D){ const d=far(p); if(d<bd){ bd=d; to=p; } } const m=t.pts.length>>1,ahead=to&&Math.hypot(t.pts.at(-1)[0]-to.x,t.pts.at(-1)[1]-to.z)>Math.hypot(t.pts[0][0]-to.x,t.pts[0][1]-to.z); if(ahead&&state!=='rolled')j.face=-1;
  const diff=clamp(t.diff+(state==='rolled'?1:0)-(state==='fuel'?1:0),1,5),pay=Math.round((state==='fuel'?500+diff*120:600+bd*1.7+diff*260+j.bog*500)/50)*50; return { ...j, id:'radio', n, title:FAULT[state][0], to:state==='fuel'?undefined:to.id, pay, diff, radio:true, rescue:true, text:`${NAMES[veh]} on the ${t.name}. ${FAULT[state][1]}` }; }

const REACH=7.5, LEN=5.2, L6=new Float64Array(6), M6=new Float64Array(6);
export class Casualty{
  // v: a vehicle from createVehicle with its own Ground (the two trucks must not share the list of nearby rocks)
  constructor(v,job){ this.v=v; this.job=job; const S=v.spec,w=S.winchMount,h=S.hitch; this.front=[0,w[1],w[2]+.05]; this.rear=[0,h[1],h[2]-.05]; this.peer={ body:v.body, strap:null, winchAt:this.front }; this.end=null; this.freed=false; this.up=job.state!=='rolled'; this.asleep=false; v.setCargo(0); this.place(); }
  place(){ const j=this.job,s=spot(j),v=this.v; v.setTowed(false); v.reset(s.x,s.z,s.h); v.stopEngine(); v.setTowed(true); v.setFuel(j.state==='fuel'?0:.3); v.input.throttle=v.input.steer=0; v.input.brake=1; this.start={x:s.x,z:s.z};
    if(j.state==='bog'&&!j.loose)v.setBog(1,v.body.mass*9.81*j.bog*.62); else v.setBog(0);
    if(j.state==='rolled'&&!j.loose){ const q=v.state.quat.clone(),r=q.clone().set(0,0,Math.sin(.8),Math.cos(.8)); q.multiply(r); v.debug.setPose(v.state.pos.x,v.state.pos.y+v.spec.body.halfW*.55,v.state.pos.z,q); } this.freed=!!j.loose||j.state==='dead'||j.state==='fuel'; this.up=this.freed||j.state==='bog'; for(let i=0;i<45;i++)v.step(1/30); }
  get st(){ return this.v.state; }
  get hooked(){ return !!this.peer.strap; }
  // closest pair of tow points: ours front or rear, theirs front or rear, or the high side if it lies on its side
  pair(p){ const S=p.spec,mine=[[0,S.hitch[1],S.hitch[2]],[0,S.winchMount[1],S.winchMount[2]]],B=this.v.spec.body,out={d:1e9}; let theirs=[this.front,this.rear]; if(this.st.upright<.6){ const a=[B.halfW,B.hood*.8,0],b=[-B.halfW,B.hood*.8,0]; this.v.body.at(a,L6); const ya=L6[1]; this.v.body.at(b,L6); theirs=[ya>L6[1]?a:b]; }
    for(const a of mine){ p.body.at(a,L6); for(const b of theirs){ this.v.body.at(b,M6); const d=Math.hypot(L6[0]-M6[0],L6[1]-M6[1],L6[2]-M6[2]); if(d<out.d){ out.d=d; out.a=a; out.b=b; } } } return out; }
  canHook(p){ const o=this.pair(p); return o.d<REACH?o:null; }
  hook(p){ const o=this.canHook(p); if(!o)return false; this.peer.strap={ a:o.a, b:o.b, len:Math.max(LEN,o.d+.15), k:52000, c:4200, T:0, D:o.d, gain:o.b===this.front||o.b===this.rear?1:clamp(this.v.body.mass/1600,1,2.2) }; // a side pull works through a snatch block, so a light truck can right a heavy one
    this.end=o.b===this.front?'front':o.b===this.rear?'rear':'side'; this.asleep=false; return true; }
  unhook(){ this.peer.strap=null; this.end=null; }
  // the person in the towed truck: steers after the strap and keeps it tight with the brake
  drive(dt,p){ const v=this.v,I=v.input,s=this.peer.strap,w=p.state.winch.active&&p.state.winch.tension>300&&this.winched; let br=1,steer=0; if(s||w){ const o=s?s.a:p.spec.winchMount,f=s?s.b:this.front; p.body.at(o,L6); v.body.at(f,M6); const q=v.state.quat,dx=L6[0]-M6[0],dy=L6[1]-M6[1],dz=L6[2]-M6[2],
        x=(1-2*(q.y*q.y+q.z*q.z))*dx+2*(q.x*q.y+q.w*q.z)*dy+2*(q.x*q.z-q.w*q.y)*dz, z=2*(q.x*q.z+q.w*q.y)*dx+2*(q.y*q.z-q.w*q.x)*dy+(1-2*(q.x*q.x+q.y*q.y))*dz, rear=f===this.rear, a=Math.atan2(x,rear?z:-z); steer=clamp(a*1.7,-1,1);
        const sl=s?s.len-s.D:0,vm=v.state.speed,vp=p.state.speed; br=sl>.35&&vm>vp-.1?clamp(.25+sl*.45,0,.9):0; if(vp<.25&&vm>.25&&sl>-.05)br=.8; if(v.state.upright<.6)br=1; }
    I.brake=br; I.steer=steer; I.handbrake=br>.95; 
    if(this.end==='side'&&this.st.upright>.70){ const S=this.st; this.unhook(); v.debug.setVel(S.vel.x*.45,Math.min(0,S.vel.y),S.vel.z*.45,S.ang.x*.3,S.ang.y*.3,S.ang.z*.3); } // over the balance point: the side hook lets go and it drops onto its wheels
    if(!this.up&&this.st.upright>.8&&this.st.speed<.6){ this.up=true; this.righted=true; this.unhook(); } if(!this.freed&&(this.job.state==='bog'?v.bog<.02:this.up)){ this.freed=true; this.loose=true; } }
  get far(){ return Math.hypot(this.st.pos.x-this.start.x,this.st.pos.z-this.start.z); }
}
