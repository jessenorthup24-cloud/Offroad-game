// Touch, keyboard and gamepad → one smoothed driving input. Touch: left thumb slides to steer, right thumb rides analog pedals.
import { clamp } from './noise.js';
export class Input{
  constructor(root,opts){ this.o=opts; this.steer=0;this.throttle=0;this.brake=0;this.hand=false;this.winchIn=false;this.winchOut=false;
    this.t={steer:0,gas:0,brake:0,hand:false,steering:false}; this.keys=new Set(); this.look={dx:0,dy:0,zoom:0,active:false}; this.actions={}; this.enabled=false; this.touchSeen=matchMedia('(pointer:coarse)').matches;
    this.root=root; this._touch(); this._keys(); this._prev={}; }
  on(a,f){ this.actions[a]=f; } fire(a){ if(this.enabled||a==='pause')this.actions[a]?.(); }
  _touch(){ const r=this.root,$=s=>r.querySelector(s),st=$('#steer'),knob=$('#knob'),gas=$('#gas'),brk=$('#brk'),hb=$('#hb'),view=$('#view');
    let sid=-1,sx=0; const range=()=>Math.min(92,innerWidth*.2);
    const setS=v=>{ this.t.steer=v; knob.style.transform=`translate(-50%,-50%) translateX(${v*42}%)`; st.style.setProperty('--s',v); };
    st.addEventListener('pointerdown',e=>{ if(sid>=0)return; sid=e.pointerId; st.setPointerCapture(sid); const b=st.getBoundingClientRect(); sx=clamp(e.clientX,b.left+range()*.6,b.right-range()*.6); this.t.steering=true; setS(clamp((e.clientX-sx)/range(),-1,1)); st.classList.add('on'); e.preventDefault(); });
    st.addEventListener('pointermove',e=>{ if(e.pointerId!==sid)return; const v=clamp((e.clientX-sx)/range(),-1,1); if(Math.abs(v)===1)sx=e.clientX-v*range(); setS(Math.sign(v)*Math.pow(Math.abs(v),1.25)); });
    const end=e=>{ if(e.pointerId!==sid)return; sid=-1; this.t.steering=false; setS(0); st.classList.remove('on'); }; st.addEventListener('pointerup',end); st.addEventListener('pointercancel',end); st.addEventListener('lostpointercapture',end);
    const pedal=(el,k)=>{ let id=-1; const set=e=>{ const b=el.getBoundingClientRect(),y=1-(e.clientY-b.top)/b.height; const v=clamp(.28+y*1.15,.28,1); this.t[k]=v; el.style.setProperty('--v',v); };
      el.addEventListener('pointerdown',e=>{ id=e.pointerId; el.setPointerCapture(id); set(e); el.classList.add('on'); e.preventDefault(); }); el.addEventListener('pointermove',e=>{ if(e.pointerId===id)set(e); });
      const up=e=>{ if(e.pointerId!==id)return; id=-1; this.t[k]=0; el.style.setProperty('--v',0); el.classList.remove('on'); }; el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up); el.addEventListener('lostpointercapture',up); };
    pedal(gas,'gas'); pedal(brk,'brake'); this.hold(hb,v=>this.t.hand=v);
    const pts=new Map(); let pinch=0,tap=null,tap0=null; view.addEventListener('pointerdown',e=>{ pts.set(e.pointerId,[e.clientX,e.clientY]); view.setPointerCapture(e.pointerId); this.look.active=true; pinch=0; tap={x:e.clientX,y:e.clientY,t:e.timeStamp,n:pts.size,m:0}; });
    view.addEventListener('pointermove',e=>{ const p=pts.get(e.pointerId); if(!p)return; const dx=e.clientX-p[0],dy=e.clientY-p[1]; p[0]=e.clientX;p[1]=e.clientY; if(tap)tap.m+=Math.abs(dx)+Math.abs(dy); if(pts.size===1){ this.look.dx+=dx; this.look.dy+=dy; } else { const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]); if(pinch)this.look.zoom+=(pinch-d)*.006; pinch=d; } });
    const vu=e=>{ pts.delete(e.pointerId); /* two quick taps on the view put the camera back behind the truck */ if(tap&&e.type==='pointerup'&&tap.n===1&&tap.m<14&&e.timeStamp-tap.t<260){ if(tap0&&tap.t-tap0.t<420&&Math.hypot(tap.x-tap0.x,tap.y-tap0.y)<60){ this.look.centre=true; tap0=null; } else tap0=tap; } else tap0=null; tap=null; pinch=0; this.look.active=pts.size>0; }; view.addEventListener('pointerup',vu); view.addEventListener('pointercancel',vu); view.addEventListener('wheel',e=>{ this.look.zoom+=e.deltaY*.0012; e.preventDefault(); },{passive:false});
    r.addEventListener('contextmenu',e=>e.preventDefault()); }
  hold(el,f){ let id=-1; el.addEventListener('pointerdown',e=>{ id=e.pointerId; el.setPointerCapture(id); el.classList.add('on'); f(true); e.preventDefault(); }); const u=e=>{ if(e.pointerId===id){ id=-1; el.classList.remove('on'); f(false); } }; el.addEventListener('pointerup',u); el.addEventListener('pointercancel',u); el.addEventListener('lostpointercapture',u); }
  _keys(){ const map={KeyC:'camera',KeyL:'lights',KeyF:'winch',KeyM:'map',KeyJ:'jobs',Escape:'pause',KeyP:'pause',KeyR:'recover',KeyG:'range',KeyT:'awd',KeyY:'hitch',KeyQ:'lockR',KeyE:'lockF',KeyH:'horn',KeyX:'shiftUp',KeyZ:'shiftDown',Enter:'use'};
    addEventListener('keydown',e=>{ if(e.target.matches?.('input,select'))return; if(!e.repeat&&map[e.code])this.fire(map[e.code]); this.keys.add(e.code); if(/^(Arrow|Space)/.test(e.code))e.preventDefault(); }); addEventListener('keyup',e=>this.keys.delete(e.code)); addEventListener('blur',()=>this.keys.clear()); }
  update(dt,speed){ const k=this.keys,h=(...c)=>c.some(x=>k.has(x)); let s=this.t.steer,g=this.t.gas,b=this.t.brake,hb=this.t.hand,digital=!this.t.steering;
    if(h('ArrowLeft','KeyA'))s=-1; if(h('ArrowRight','KeyD'))s=1; if(h('ArrowUp','KeyW'))g=1; if(h('ArrowDown','KeyS'))b=1; if(h('Space'))hb=true;
    const gp=navigator.getGamepads?.()[0]; let wi=this.wIn||h('KeyV'),wo=this.wOut||h('KeyB');
    if(gp?.connected){ const dz=v=>Math.abs(v)<.12?0:(v-Math.sign(v)*.12)/.88; const ax=dz(gp.axes[0]||0); if(ax){ s=Math.sign(ax)*Math.pow(Math.abs(ax),1.6); digital=false; } g=Math.max(g,gp.buttons[7]?.value||0); b=Math.max(b,gp.buttons[6]?.value||0); hb=hb||gp.buttons[0]?.pressed; this.look.dx-=dz(gp.axes[2]||0)*14*dt*60; this.look.dy-=dz(gp.axes[3]||0)*8*dt*60; if(gp.axes[2]||gp.axes[3])this.padLook=1;
      const B={3:'camera',2:'use',1:'winch',4:'lockR',5:'lockF',12:'lights',13:'range',14:'awd',15:'map',9:'pause',8:'recover'}; for(const i in B){ const p=gp.buttons[i]?.pressed; if(p&&!this._prev[i])this.fire(B[i]); this._prev[i]=p; } }
    if(!this.enabled){ s=g=0; b=0; hb=true; wi=wo=false; }
    const sens=this.o.steerSens??1, rate=(digital?3.0:9)*sens*(1/(1+Math.abs(speed)*.03)), ret=5.2; const tgt=clamp(s,-1,1), r=Math.abs(tgt)<Math.abs(this.steer)||tgt*this.steer<0?Math.max(rate,ret):rate; this.steer+=clamp(tgt-this.steer,-r*dt,r*dt);
    this.throttle+=clamp(g-this.throttle,-8*dt,(digital&&g===1?3.4:9)*dt); this.brake+=clamp(b-this.brake,-9*dt,6*dt); this.hand=hb; this.winchIn=!!wi; this.winchOut=!!wo; }
}
