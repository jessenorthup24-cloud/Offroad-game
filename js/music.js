// Background music: seven CC0 instrumentals by HoliznaCC0 (assets/CREDITS.txt). One track at a time, fetched when it is due, with quiet stretches in between so the engine and the wind get their turn.
const T=[['speed','50 Over the Speed Limit',1],['club','Mutant Club',1],['funky','Funky Pop',1],['daydreams','Day Dreams',1],['shade','A Little Shade',0],['towns','Small Towns, Smaller Lives',0],['blues','Winter Blues',0]];
export class Music{
  constructor(app){ this.a=app; this.el=null; this.now=null; this.v=0; this.on=false; this.low=false; this.away=false; this.wait=6; this.last=[]; this.tok=0; }
  get mode(){ return this.a.opt.music; } get title(){ return this.now?`${this.now[1]}, by HoliznaCC0`:''; }
  start(){ if(this.on)return; this.on=true; this.id=setInterval(()=>this._tick(.2),200); }
  duck(b){ this.low=b; } hold(b){ this.away=b; if(!this.el)return; if(b)this.el.pause(); else if(this.mode!=='off')this.el.play().catch(()=>{}); }
  // courses and timed trials ask for something quicker
  _pick(have){ const g=this.a.game,hot=!!(g?.crawl||g?.trial),m=this.mode,want=m==='calm'?0:m==='upbeat'||hot?1:Math.random()<.42?1:0; if(have)return have[Math.random()*have.length|0]; let L=T.filter(t=>t[2]===want&&!this.last.includes(t[0])); if(!L.length)L=T.filter(t=>t[2]===want&&t[0]!==this.last.at(-1)); return L[Math.random()*L.length|0]; }
  async next(cached){ const k=++this.tok; this._drop(); this.wait=1e9; try{ /* without a connection only songs heard before are on the device */ let have=null; if(cached||!navigator.onLine){ have=[]; const c=await caches.open('deeprut-music'),K=(await c.keys()).map(q=>q.url); have=T.filter(t=>K.some(u=>u.endsWith(`/${t[0]}.ogg`))); if(!have.length)throw 0; } const t=this._pick(have),r=await fetch(new URL(`../assets/music/${t[0]}.ogg`,import.meta.url)); if(!r.ok)throw new Error(r.status); const b=await r.blob(); if(k!==this.tok||this.mode==='off')return; const e=new Audio(); this.url=e.src=URL.createObjectURL(b); e.volume=0; e.onended=()=>{ if(this.el===e){ this._drop(); this.wait=18+Math.random()*30; } }; this.el=e; this.now=t; this.last.push(t[0]); if(this.last.length>3)this.last.shift(); this.v=0; if(!this.away)await e.play(); this.a.pad?.menuNote?.(); this._note(); if(!this.a.paused)this.a.hud.toast(`♪ ${t[1]}`); }catch{ if(k!==this.tok)return; if(!cached&&navigator.onLine)return this.next(true); this._drop(); this.wait=60; } }
  _drop(){ const e=this.el; this.el=this.now=null; if(e){ e.onended=null; e.pause(); e.removeAttribute('src'); } if(this.url){ URL.revokeObjectURL(this.url); this.url=null; } this._note(); }
  _note(){ const e=document.getElementById('song'); if(e)e.textContent=this.status(); }
  status(){ return this.mode==='off'?'Music is off.':this.now?`Now playing: ${this.title}.`:'Between songs.'; }
  set(m){ if(m==='off'){ this.tok++; this._drop(); } else if(this.on)this.next(); this._note(); }
  _tick(dt){ const o=this.a.opt; if(this.away||this.mode==='off')return; if(!this.el){ this.wait-=dt; if(this.wait<=0)this.next(); return; } const goal=o.musicVol*o.vol*(this.low?.45:1); this.v+=(goal-this.v)*Math.min(1,dt*1.6); this.el.volume=Math.min(1,Math.max(0,this.v*this.v*1.15)); }
}
