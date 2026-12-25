// Trailer glue for the app: fetch, hitch, drop, load, save, and keep clear space behind the truck. Mixed into App (main.js).
import { report } from './selftest.js';
const $=i=>document.getElementById(i);
export const Towing={
  get tow(){ return this.trl?.state; },
  // physics and model are only loaded the first time a trailer is needed
  async _trailer(){ if(this.trl)return this.trl; if(this._tl)return this._tl; return this._tl=(async()=>{ const [p,m]=await Promise.all([import('./trailer-physics.js'),import('./trailer.js')]); const view=await m.createTrailerView(this.ctx), t=p.createTrailer(this.ground); view.bind(this.truck); this.tview=view; this.trl=t; this.v.setTrailer(t);
      t.on('impact',e=>{ const k=Math.min(1,e.mag/9); this.audio.event('impact',e); this.rig.kick(k*.4); if(k>.2)this.buzz(70+k*180,.2+k*.6,.2+k*.3); }); t.on('break',e=>{ this.audio.event('break',e); }); return t; })().catch(e=>{ this._tl=null; report.notes.push('trailer: '+e.message); console.warn('trailer',e); return null; }); },
  // is the ground a trailer would stand on free of buildings, rocks and trunks? (x,z) = coupler, yaw = its heading
  _clear(x,z,yaw){ const c=this.colliders,out=[],s=Math.sin(yaw),k=Math.cos(yaw),mx=x+s*4,mz=z+k*4; c.query(mx,mz,5,out); for(const o of out){ if(o.dead||o.t!==4&&(o.y+(o.ry||o.hy||o.r||0)<this.terrain.heightAt(o.x,o.z)+.28))continue; const dx=o.x-x,dz=o.z-z,a=dx*s+dz*k,b=dx*k-dz*s,r=o.t===3?Math.min(o.hx,o.hz)+.2:o.br; if(a>1.2-r&&a<6.8+r&&Math.abs(b)<1.45+r)return false; } return true; },
  // straight behind if possible, otherwise the smallest angle that fits
  _fit(x,z,yaw){ for(const d of[0,.25,-.25,.5,-.5,.75,-.75])if(this._clear(x,z,yaw+d))return yaw+d; return null; },
  // arriving somewhere with a trailer: keep the wanted heading if there is room behind, else turn the pair until there is
  _towHeading(x,z,h){ for(let i=0;i<12;i++){ const a=h+((i+1)>>1)*(i&1?1:-1)*.52; if(this._clear(x+Math.sin(a)*2.5,z+Math.cos(a)*2.5,a))return a; } return h; },
  // distance from ball to coupler, if a parked trailer is around
  hitchGap(){ const t=this.trl; if(!t||!t.state.exists||t.coupled)return 1e9; const b=this.v.ball(),c=t.couplerPos(this.tmp); return Math.hypot(b.x-c.x,b.z-c.z); },
  async toggleHitch(){ if(this._hb)return; this._hb=true; try{ const st=this.st,g=this.game; if(this.spec.leisure&&!this.tow?.coupled){ this.hud.toast('No hitch on this one. Take a work truck'); return; } if(Math.abs(st.speed)>1.2){ this.hud.toast('Stop first'); return; } if(this.tow?.coupled){ this.trl.uncouple(); this._towed(); this.audio.event('clunk'); this.hud.toast('Trailer dropped on its jack'); g.save(); return; }
      const near=g.near&&(g.near.kind==='camp'||g.near.kind==='depot'); if(this.hitchGap()<5){ const s=this.tow; if(s.upright<.6)this._behind(); else this.trl.couple(this.v.ball()); this._towed(); this.audio.event('hook'); this.hud.toast('Trailer hitched'); g.save(); return; }
      if(!near){ this.hud.toast(this.tow?.exists?'Back up closer to the trailer':'Get a trailer at Base Camp or any depot'); return; } if(!this.trl)this.hud.toast('Bringing the trailer round'); if(!await this._trailer()){ this.hud.toast('The trailer could not be loaded'); return; }
      if(this._behind()){ this._towed(); this.audio.event('hook'); this.hud.toast('Trailer hitched'); g.save(); } else this.hud.toast('No room behind the truck. Pull forward a little'); }finally{ this._hb=false; this._towChip(); } },
  // set the trailer down hitched, behind the truck. false = no space
  _behind(force){ const b=this.v.ball(),h=this.heading(),x=b.x,z=b.z,y=b.y; this.trl.remove(); let yaw=this._fit(x,z,h); if(yaw===null){ if(!force)return false; yaw=h; } this.trl.couple(b); this.trl.place(x,z,yaw,y); return true; },
  _towed(){ const on=!!this.tow?.coupled; this._wide=on; this.rig.setTow(on); this._towChip(); },
  towLoad(kind,kg){ if(!this.trl)return; this.trl.setLoad(kind,kg); },
  dropBeforeTrial(){ if(this.tow?.coupled){ this.trl.uncouple(); this._towed(); this.hud.toast('Trailer left where it stood'); } },
  _towChip(){ const g=this.game,t=this.tow,near=g.near&&(g.near.kind==='camp'||g.near.kind==='depot'),gap=t?.coupled?0:this.hitchGap(),show=!!(t?.coupled||gap<9||near); const l=t?.coupled?'Drop trailer':gap<5?'Hitch trailer':gap<9?'Back up to hitch':'Get trailer',k=l+show+!!t?.coupled; if(this._tc===k)return; this._tc=k; const e=$('cT'); e.hidden=!show; e.textContent=l; e.classList.toggle('on',!!t?.coupled); },
  // once a frame, after the truck moved
  _tow(dt){ this._tt=(this._tt||0)+dt; if(this._tt>.25){ this._tt=0; this._towChip(); } if(!this.trl)return; const s=this.trl.state; this.tview.update(dt,s,this.st,this.v,this.camera); if(s.exists&&this.tview.group.visible&&s.coupled)this.fx.trailer?.(dt,s);
    if(s.coupled&&s.upright<.35){ this._ov=(this._ov||0)+dt; if(this._ov>1.5){ this._ov=-20; this.hud.toast('Trailer is over. Tap Reset'); } } else if(this._ov>0)this._ov=0; },
  saveTow(){ const t=this.tow; return t?.exists?{c:t.coupled,p:[t.pos.x,t.pos.z,Math.atan2(2*(t.quat.x*t.quat.z+t.quat.w*t.quat.y),1-2*(t.quat.x**2+t.quat.y**2))],h:t.health}:null; },
  // at start-up: the trailer from the last session, hitched or parked, with the job's load still on it
  async restoreTrailer(){ const s=this.game.s.tow,j=this.game.job; if(!s&&!(j?.trailer&&j.stage))return; if(!await this._trailer())return; if(j?.trailer&&j.stage)this.trl.setLoad(j.cargo,j.kg); if(!s||s.c)this._behind(true); else { const [x,z,a]=s.p; this.trl.place(x-Math.sin(a)*4.45,z-Math.cos(a)*4.45,a); this.trl.uncouple(); } this._towed(); },
};
