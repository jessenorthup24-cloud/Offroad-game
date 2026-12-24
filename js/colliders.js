// Static collision world + composite ground sampler. LEAD-OWNED.
// Rocks/logs/boxes act as "height augments": tyres roll up and over them. Trees/posts are vertical cylinders that block the body and tyres.
import { SURFACE, LAYER } from './config.js';
export const FLAT = { ROCK:1, LOG:2, BOX:3, TREE:4 };
const C=8;                                     // hash cell size (m)
export class Colliders{
  constructor(){ this.cells=new Map(); this.items=[]; this._stamp=0; }
  _add(o){ o._s=0; o.id=this.items.length; this.items.push(o); const r=o.br; for(let i=Math.floor((o.x-r)/C);i<=Math.floor((o.x+r)/C);i++)for(let j=Math.floor((o.z-r)/C);j<=Math.floor((o.z+r)/C);j++){const k=i*73856093^j*19349663;let a=this.cells.get(k);if(!a)this.cells.set(k,a=[]);a.push(o);} return o; }
  // ellipsoid boulder, yaw about Y. surf = LAYER id for grip
  addRock(x,y,z,rx,ry,rz,yaw=0,surf=LAYER.CLIFF){ return this._add({t:FLAT.ROCK,x,y,z,rx,ry,rz,c:Math.cos(yaw),s:Math.sin(yaw),surf,br:Math.max(rx,rz)}); }
  // horizontal log / pipe between two ends
  addLog(x0,y0,z0,x1,y1,z1,r,surf=LAYER.FOREST){ return this._add({t:FLAT.LOG,x:(x0+x1)/2,z:(z0+z1)/2,x0,y0,z0,x1,y1,z1,r,surf,br:Math.hypot(x1-x0,z1-z0)/2+r}); }
  // oriented box (yaw), top is drivable, sides block. y = centre. pitch = slope along local Z (rad) for ramps
  addBox(x,y,z,hx,hy,hz,yaw=0,surf=LAYER.GRAVEL,pitch=0){ return this._add({t:FLAT.BOX,x,y,z,hx,hy,hz,c:Math.cos(yaw),s:Math.sin(yaw),tp:Math.tan(pitch),surf,br:Math.hypot(hx,hz)}); }
  // vertical cylinder. strength = N·s impulse that snaps it (Infinity = solid). onBreak(o,dirX,dirZ) called by physics
  addTree(x,y,z,r,h,strength=Infinity,onBreak=null,ref=null){ return this._add({t:FLAT.TREE,x,y,z,r,h,strength,onBreak,ref,dead:false,br:r}); }
  query(x,z,r,out){ out.length=0; const st=++this._stamp; for(let i=Math.floor((x-r)/C);i<=Math.floor((x+r)/C);i++)for(let j=Math.floor((z-r)/C);j<=Math.floor((z+r)/C);j++){const a=this.cells.get(i*73856093^j*19349663);if(a)for(const o of a)if(o._s!==st){o._s=st;if(!o.dead){const dx=o.x-x,dz=o.z-z,q=r+o.br;if(dx*dx+dz*dz<=q*q)out.push(o);}}} return out; }
  // top height of an augment at (x,z), or -Infinity
  static top(o,x,z){ const dx=x-o.x,dz=z-o.z;
    if(o.t===1){ const a=(dx*o.c-dz*o.s)/o.rx,b=(dx*o.s+dz*o.c)/o.rz,q=1-a*a-b*b; return q>0?o.y+o.ry*Math.sqrt(q):-Infinity; }
    if(o.t===2){ const ex=o.x1-o.x0,ez=o.z1-o.z0,L=ex*ex+ez*ez,t=((x-o.x0)*ex+(z-o.z0)*ez)/L; if(t<0||t>1)return -Infinity; const px=o.x0+ex*t-x,pz=o.z0+ez*t-z,q=o.r*o.r-px*px-pz*pz; return q>0?o.y0+(o.y1-o.y0)*t+Math.sqrt(q):-Infinity; }
    if(o.t===3){ const a=dx*o.c-dz*o.s,b=dx*o.s+dz*o.c; return Math.abs(a)<=o.hx&&Math.abs(b)<=o.hz?o.y+o.hy-b*o.tp:-Infinity; }
    return -Infinity; }
}
// Ground = deformable terrain + augments. sample() fills and returns `out`:
// { h: visible surface y, firm: y of the load-bearing layer under mud/snow/sand (<=h), nx,ny,nz, surf: LAYER id, mu, wet 0..1, water: water surface y or -1e9, obj: augment or null }
export class Ground{
  constructor(terrain,colliders){ this.terrain=terrain; this.col=colliders; this.near=[]; }
  // call once per physics step around the truck, so sample() is cheap
  focus(x,z,r=7){ this.col.query(x,z,r,this.near); }
  sample(x,z,out,yMax=Infinity){ this.terrain.sample(x,z,out); out.obj=null; const n=this.near;
    for(let i=0;i<n.length;i++){ const o=n[i]; if(o.t===4)continue; const h=Colliders.top(o,x,z); if(h>out.h&&h<yMax){ out.h=out.firm=h; out.surf=o.surf; out.mu=SURFACE[o.surf].mu*(1-.25*out.wet); out.obj=o; } }
    if(out.obj){ const e=.06,o=out.obj,a=Colliders.top(o,x+e,z),b=Colliders.top(o,x-e,z),c=Colliders.top(o,x,z+e),d=Colliders.top(o,x,z-e),f=v=>v<-1e8?out.h-.12:v; let nx=f(b)-f(a),nz=f(d)-f(c),ny=2*e,l=1/Math.hypot(nx,ny,nz); out.nx=nx*l;out.ny=ny*l;out.nz=nz*l; }
    return out; }
  static make(){ return {h:0,firm:0,nx:0,ny:1,nz:0,surf:2,mu:.8,wet:0,water:-1e9,obj:null}; }
}
