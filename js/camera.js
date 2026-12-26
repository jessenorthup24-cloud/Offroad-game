// Chase / low wheel-cam / hood / cockpit cameras with weight, terrain avoidance and drag-to-orbit.
import * as THREE from 'three'; import { clamp, lerp } from './noise.js'; import { TRUCK } from './config.js';
const V=THREE.Vector3, UP=new V(0,1,0);
export const CAMS=[{id:'chase',name:'Chase',d:7.4,h:1.55,p:.165},{id:'far',name:'Far',d:12.5,h:1.8,p:.24},{id:'wheel',name:'Suspension',local:[-2.35,-.12,.35],look:[-.55,-.32,-2.6]},{id:'hood',name:'Hood',local:[0,1.18,-.72],look:[0,.72,-9]},{id:'cockpit',name:'Cockpit',local:TRUCK.driverEye,look:[-.36,1.0,-9]}];
export class CameraRig{
  constructor(cam,ground){ this.c=cam; this.g=ground; this.i=0; this.yaw=0; this.pitch=.26; this.oy=0; this.op=0; this.zoom=1; this.back=false; this.t=new V(); this.p=new V(); this.look=new V(); this.a=new V(); this.b=new V(); this.q=new THREE.Quaternion(); this.shake=0; this.init=false; this.fov=55; this.photo=false; this.dist=8; this.n=0; }
  // re-seat the on-board cameras and scale the chase distance for another vehicle
  setSpec(s){ this._spec=s; const B=s.body,k=s.camScale||1,o=s.cams||{},t=this.tow; Object.assign(CAMS[0],{d:t?6.2*k+6.6:7.4*k,h:1.55*(s.camH||1),p:t?.27:.165}); Object.assign(CAMS[1],{d:12.5*k+(t?7:0),h:1.8*(s.camH||1),p:t?.30:.24}); /* with a trailer on, the camera backs off far enough to see over it */ Object.assign(CAMS[2],o.wheel||{local:[-(s.track/2+1.48),s.restHubY+.30,s.frontZ+1.87],look:[-(s.track/2-.32),s.restHubY+.10,s.frontZ-1.07]}); Object.assign(CAMS[3],o.hood||{local:[0,B.hood+.36,B.cabFront-.10],look:[0,B.hood-.10,-9]}); Object.assign(CAMS[4],o.cockpit||{local:s.driverEye,look:[s.driverEye[0]+.02,s.driverEye[1]-.22,-9]}); this.look0=(s.camH||1)*.95; this.init=false; }
  setTow(b){ if(b===this.tow)return; this.tow=b; this.init=false; if(this._spec)this.setSpec(this._spec); }
  get mode(){ return CAMS[this.i]; }
  next(){ (this.kept??={})[this.mode.id]=[this.oy,this.op]; this.i=(this.i+1)%CAMS.length; this.init=false; [this.oy,this.op]=this.kept[this.mode.id]||[0,0]; this.back=false; return this.mode; }
  // the view stays where the player puts it; a double tap eases it back behind the truck
  centre(){ this.back=true; }
  kick(m){ this.shake=Math.min(1,this.shake+m); }
  update(dt,s,input){ const M=this.mode,L=input.look,inside=!!M.local&&!this.photo; const k=.0052;
    if(L.dx||L.dy){ this.oy-=L.dx*k; this.op+=L.dy*k*.8; this.back=false; } if(L.centre){ L.centre=false; this.centre(); } this.zoom=clamp(this.zoom*(1+L.zoom),.45,2.4); L.dx=L.dy=L.zoom=0; if(this.back){ const r=1-Math.exp(-dt*7); this.oy=Math.atan2(Math.sin(this.oy),Math.cos(this.oy)); this.oy-=this.oy*r; this.op-=this.op*r; if(Math.abs(this.oy)+Math.abs(this.op)<.004){ this.oy=this.op=0; this.back=false; } }
    const f=this.a.set(0,0,-1).applyQuaternion(s.quat), sp=s.vel.length(); const head=Math.atan2(-f.x,-f.z);
    this.shake=Math.max(0,this.shake-dt*1.9); this.n+=dt*31; const sh=this.shake*this.shake;
    if(inside){ this.oy=clamp(this.oy,-2.6,2.6); this.op=clamp(this.op,-.9,.9);
      const p=this.b.fromArray(M.local).applyQuaternion(s.quat).add(s.pos); this.c.position.copy(p); this.look.fromArray(M.look).sub(this.t.fromArray(M.local)).normalize(); this.look.applyAxisAngle(UP,this.oy); this.look.y-=this.op; this.look.applyQuaternion(s.quat).add(p); this.t.set(0,1,0).applyQuaternion(s.quat); if(M.id==='wheel')this.t.lerp(UP,.7).normalize(); this.c.up.copy(this.t); this.c.lookAt(this.look); if(sh)this.c.rotateZ(Math.sin(this.n*1.3)*sh*.03); this.c.near=.06; this._fov(M.id==='cockpit'?66:M.id==='wheel'?64:62,dt); this.init=false; return; }
    // chase: yaw trails the truck's travel, the player's own angle is added on top and kept
    if(!this.init){ this.yaw=head; this.p.copy(s.pos); this.init=true; this.dist=M.d||7.6; }
    let want=head; if(sp>2.5&&s.vel.x*f.x+s.vel.z*f.z>0){ const vh=Math.atan2(-s.vel.x,-s.vel.z); let d=vh-head; d=Math.atan2(Math.sin(d),Math.cos(d)); want=head+clamp(d,-.6,.6)*.45; }
    let d=want-this.yaw; d=Math.atan2(Math.sin(d),Math.cos(d)); if(!this.photo)this.yaw+=d*(1-Math.exp(-dt*lerp(1.7,3.4,clamp(sp/14,0,1))));
    this.op=clamp(this.op,-.42,1.1); const D=(this.photo?6.5:M.d||7.6)*this.zoom+clamp(sp*.045,0,1.2), pit=clamp((M.p||.26)+this.op,-.12,1.45), y=this.yaw+this.oy;
    // follow point lags vertically: soaks up suspension chatter so the truck is seen moving, not the world. A long rise or fall (a jump) tightens it, or he drops out of the picture
    const e=1-Math.exp(-dt*14), ev=1-Math.exp(-dt*(5.5+2*Math.max(0,Math.abs(s.vel.y)-2))); this.p.x+=(s.pos.x-this.p.x)*Math.min(1,e*1.6); this.p.z+=(s.pos.z-this.p.z)*Math.min(1,e*1.6); this.p.y+=(s.pos.y-this.p.y)*ev; if(this.p.distanceTo(s.pos)>2.5)this.p.lerp(s.pos,.35);
    const tx=this.p.x,ty=this.p.y+(M.h||1.5)*.55+.35,tz=this.p.z, cx=Math.sin(y)*Math.cos(pit),cy=Math.sin(pit),cz=Math.cos(y)*Math.cos(pit); let dd=D; for(let i=1;i<=5;i++){ const q=D*i/5,h=this.g.terrain.heightAt(tx+cx*q,tz+cz*q)+.55; if(ty+cy*q<h){ const lift=(h-ty)/q; if(lift>.95){ dd=Math.max(2.8,q*.8); break; } } }
    this.dist+=(dd-this.dist)*(1-Math.exp(-dt*(dd<this.dist?9:2.4))); const C=this.c.position.set(tx+cx*this.dist,ty+cy*this.dist,tz+cz*this.dist); const gh=this.g.terrain.heightAt(C.x,C.z)+.6; if(C.y<gh)C.y=gh; if(sh){ C.x+=Math.sin(this.n)*sh*.14; C.y+=Math.sin(this.n*1.37)*sh*.17; }
    this.c.up.copy(UP); this.look.set(tx-Math.sin(y)*3,this.p.y+(this.look0||.95),tz-Math.cos(y)*3); this.c.lookAt(this.look); this.c.near=.15; this._fov(52+clamp(sp*.32,0,8),dt); }
  _fov(base,dt){ const a=this.c.aspect, hf=2*Math.atan(Math.tan(base*Math.PI/360)*1.5), v=a<1.5?clamp(2*Math.atan(Math.tan(hf/2)/Math.max(a,.62))*180/Math.PI,base,76):base; this.fov+=(v-this.fov)*(1-Math.exp(-dt*3)); if(Math.abs(this.c.fov-this.fov)>.02||this._n!==this.c.near){ this.c.fov=this.fov; this._n=this.c.near; this.c.updateProjectionMatrix(); } }
}
