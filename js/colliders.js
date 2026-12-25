// Static collision world + composite ground sampler. LEAD-OWNED.
// Rocks, logs and boxes act as "height augments": tyres roll up and over them. Trees/posts are vertical cylinders that block the body and tyres.
import { SURFACE, LAYER } from './config.js'; import { ROCK_SHAPES } from './rock-shapes.js';
export const FLAT = { ROCK:1, LOG:2, BOX:3, TREE:4, STONE:5 };
// Stones: the shape of the boulder as drawn, tilt included. An octahedral map holds the distance from the centre to the surface in the unit frame of the instance (tools/rock_bake.mjs).
export const ON=41; let SHAPES=null,SET=0;
const shape=k=>{ SHAPES??=ROCK_SHAPES.map(s=>s.map(b=>{ const t=atob(b),a=new Float32Array(t.length); let m=0; for(let i=0;i<a.length;i++){ a[i]=t.charCodeAt(i)/160; if(a[i]>m)m=a[i]; } a.max=m; return a; })); return SHAPES[SET][k]; };
export const stoneDetail=low=>{ SET=low?1:0; };
function reach(T,x,y,z){ const l=1/(Math.abs(x)+Math.abs(y)+Math.abs(z)+1e-12); let u=x*l,v=z*l; if(y<0){ const a=(1-Math.abs(v))*(u<0?-1:1); v=(1-Math.abs(u))*(v<0?-1:1); u=a; } u=(u*.5+.5)*(ON-1); v=(v*.5+.5)*(ON-1); let i=u|0,j=v|0; if(i>ON-2)i=ON-2; if(j>ON-2)j=ON-2; u-=i; v-=j; const k=j*ON+i; return (T[k]*(1-u)+T[k+1]*u)*(1-v)+(T[k+ON]*(1-u)+T[k+ON+1]*u)*v; }
// signed distance from a world point to a stone (first order, good near the surface) and the outward normal in N
export const N=[0,1,0];
export function stoneDist(o,x,y,z,far=1e9){ x-=o.x; y-=o.y; z-=o.z; const m=o.m,a=(m[0]*x+m[1]*y+m[2]*z)/o.rx,b=(m[3]*x+m[4]*y+m[5]*z)/o.ry,c=(m[6]*x+m[7]*y+m[8]*z)/o.rz,T=o.T,k=Math.sqrt(a*a+b*b+c*c); if((k-T.max)*o.rm>far)return 1e9; if(k<1e-4){ N[0]=0; N[1]=1; N[2]=0; return -o.ry*T.max; }
  const e=.045*k,f=k-reach(T,a,b,c),g=(p,q,r)=>Math.sqrt(p*p+q*q+r*r)-reach(T,p,q,r),ga=(g(a+e,b,c)-g(a-e,b,c))/(2*e*o.rx),gb=(g(a,b+e,c)-g(a,b-e,c))/(2*e*o.ry),gc=(g(a,b,c+e)-g(a,b,c-e))/(2*e*o.rz),l=Math.sqrt(ga*ga+gb*gb+gc*gc)||1e-6; N[0]=(m[0]*ga+m[3]*gb+m[6]*gc)/l; N[1]=(m[1]*ga+m[4]*gb+m[7]*gc)/l; N[2]=(m[2]*ga+m[5]*gb+m[8]*gc)/l; return f/l; }
// height of a stone's upper surface at (x,z): walk down the vertical until it meets the surface
function stoneTop(o,x,z,floor){ x-=o.x; z-=o.z; const m=o.m,A=(m[0]*x+m[2]*z)/o.rx,B=(m[3]*x+m[5]*z)/o.ry,C=(m[6]*x+m[8]*z)/o.rz,p=m[1]/o.rx,q=m[4]/o.ry,r=m[7]/o.rz,d2=p*p+q*q+r*r,T=o.T,t0=-(A*p+B*q+C*r)/d2,A0=A+p*t0,B0=B+q*t0,C0=C+r*t0,s2=T.max*T.max-A0*A0-B0*B0-C0*C0; if(s2<=0)return -Infinity; const d=Math.sqrt(d2),lo=Math.max(t0-.4*Math.sqrt(s2)/d,floor-o.y); let h=t0+Math.sqrt(s2)/d,ph=h,pf=1; if(h<lo)return -Infinity;
  for(let i=0;i<24;i++){ const a=A+p*h,b=B+q*h,c=C+r*h,f=Math.sqrt(a*a+b*b+c*c)-reach(T,a,b,c); if(f<=0){ let u=h,v=ph,fu=f,fv=pf; for(let k=0;k<3;k++){ const w=u+(v-u)*fu/(fu-fv),aa=A+p*w,bb=B+q*w,cc=C+r*w,fw=Math.sqrt(aa*aa+bb*bb+cc*cc)-reach(T,aa,bb,cc); if(fw>0){ v=w; fv=fw; } else { u=w; fu=fw; } } return o.y+u; } if(h<=lo)break; ph=h; pf=f; h=Math.max(lo,h-Math.max(f*.8,.03)/d); }
  return -Infinity; }
const C=8;                                     // hash cell size (m)
export class Colliders{
  constructor(){ this.cells=new Map(); this.items=[]; this._stamp=0; }
  _add(o){ o._s=0; o.id=this.items.length; this.items.push(o); const r=o.br; for(let i=Math.floor((o.x-r)/C);i<=Math.floor((o.x+r)/C);i++)for(let j=Math.floor((o.z-r)/C);j<=Math.floor((o.z+r)/C);j++){const k=i*73856093^j*19349663;let a=this.cells.get(k);if(!a)this.cells.set(k,a=[]);a.push(o);} return o; }
  // ellipsoid boulder, yaw about Y. surf = LAYER id for grip
  addRock(x,y,z,rx,ry,rz,yaw=0,surf=LAYER.CLIFF){ return this._add({t:FLAT.ROCK,x,y,z,rx,ry,rz,c:Math.cos(yaw),s:Math.sin(yaw),surf,br:Math.max(rx,rz)}); }
  // boulder as drawn: centre, half axes, rotation quaternion, kind = index into the baked shapes
  addStone(x,y,z,rx,ry,rz,q,kind,surf=LAYER.CLIFF){ const a=q.x,b=q.y,c=q.z,d=q.w,m=[1-2*(b*b+c*c),2*(a*b+c*d),2*(a*c-b*d),2*(a*b-c*d),1-2*(a*a+c*c),2*(b*c+a*d),2*(a*c+b*d),2*(b*c-a*d),1-2*(a*a+b*b)],T=shape(kind),rm=Math.min(rx,ry,rz),M=T.max; /* rows: the stone's axes in the world */
    return this._add({t:FLAT.STONE,x,y,z,rx,ry,rz,rm,m,T,surf,br:M*Math.max(Math.hypot(m[0]*rx,m[3]*ry,m[6]*rz),Math.hypot(m[2]*rx,m[5]*ry,m[8]*rz),rx,rz)}); }
  // horizontal log / pipe between two ends
  addLog(x0,y0,z0,x1,y1,z1,r,surf=LAYER.FOREST){ return this._add({t:FLAT.LOG,x:(x0+x1)/2,z:(z0+z1)/2,x0,y0,z0,x1,y1,z1,r,surf,br:Math.hypot(x1-x0,z1-z0)/2+r}); }
  // oriented box (yaw), top is drivable, sides block. y = centre. pitch = slope along local Z (rad) for ramps
  addBox(x,y,z,hx,hy,hz,yaw=0,surf=LAYER.GRAVEL,pitch=0){ return this._add({t:FLAT.BOX,x,y,z,hx,hy,hz,c:Math.cos(yaw),s:Math.sin(yaw),tp:Math.tan(pitch),surf,br:Math.hypot(hx,hz)}); }
  // vertical cylinder. strength = N·s impulse that snaps it (Infinity = solid). onBreak(o,dirX,dirZ) called by physics
  addTree(x,y,z,r,h,strength=Infinity,onBreak=null,ref=null){ return this._add({t:FLAT.TREE,x,y,z,r,h,strength,onBreak,ref,dead:false,br:r}); }
  query(x,z,r,out){ out.length=0; const st=++this._stamp; for(let i=Math.floor((x-r)/C);i<=Math.floor((x+r)/C);i++)for(let j=Math.floor((z-r)/C);j<=Math.floor((z+r)/C);j++){const a=this.cells.get(i*73856093^j*19349663);if(a)for(const o of a)if(o._s!==st){o._s=st;if(!o.dead){const dx=o.x-x,dz=o.z-z,q=r+o.br;if(dx*dx+dz*dz<=q*q)out.push(o);}}} return out; }
  // top height of an augment at (x,z), or -Infinity
  static top(o,x,z,floor=-1e9){ if(o.t===5)return stoneTop(o,x,z,floor); const dx=x-o.x,dz=z-o.z;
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
    for(let i=0;i<n.length;i++){ const o=n[i]; if(o.t===4)continue; if(o.t===5){ const dx=x-o.x,dz=z-o.z; if(dx*dx+dz*dz>o.br*o.br)continue; } const h=Colliders.top(o,x,z,out.h); if(h>out.h&&h<yMax){ out.h=out.firm=h; out.surf=o.surf; out.mu=SURFACE[o.surf].mu*(1-.25*out.wet); out.obj=o; } }
    if(out.obj?.t===5){ stoneDist(out.obj,x,out.h,z); const u=Math.max(.05,N[1]),l=1/Math.hypot(N[0],u,N[2]); out.nx=N[0]*l; out.ny=u*l; out.nz=N[2]*l; } else if(out.obj){ const e=.06,o=out.obj,a=Colliders.top(o,x+e,z),b=Colliders.top(o,x-e,z),c=Colliders.top(o,x,z+e),d=Colliders.top(o,x,z-e),f=v=>v<-1e8?out.h-.12:v; let nx=f(b)-f(a),nz=f(d)-f(c),ny=2*e,l=1/Math.hypot(nx,ny,nz); out.nx=nx*l;out.ny=ny*l;out.nz=nz*l; }
    return out; }
  static make(){ return {h:0,firm:0,nx:0,ny:1,nz:0,surf:2,mu:.8,wet:0,water:-1e9,obj:null}; }
}
