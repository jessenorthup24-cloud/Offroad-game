(()=>{const A=app,r=A.renderer,g=r.getContext(),px=new Uint8Array(4);dbg.stage(PX,PZ,PH,1);const W=1030,H=492;A.dpr=1;A.resize();
const sync=()=>{r.setRenderTarget(null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)};
const time=(n=4)=>{A.draw(.016);sync();const t=performance.now();for(let i=0;i<n;i++){A.draw(.016);sync()}return (performance.now()-t)/n};
const out={};out.all=time();const R=r.info.render;out.calls=R.calls;out.tris=R.triangles;
const kids=[...A.scene.children].filter(o=>o.visible&&!o.isLight);const cost={};
for(const o of kids){if(!o.children.length&&!o.isMesh&&!o.isPoints)continue;let has=false;o.traverse(c=>{if(c.isLight)has=true});if(has)continue;o.visible=false;const t=time(2);o.visible=true;cost[(o.name||o.type)+'#'+kids.indexOf(o)]=+(out.all-t).toFixed(0)}
out.cost=Object.fromEntries(Object.entries(cost).sort((a,b)=>b[1]-a[1]).slice(0,16));
const s=r.shadowMap.enabled;r.shadowMap.autoUpdate=false;out.noShadowPass=+(out.all-time()).toFixed(0);r.shadowMap.autoUpdate=true;
const e=A.scene.environment;out.env=!!e;
const T=performance.now();for(let i=0;i<60;i++)A.v.step(1/60);out.physMs=(performance.now()-T)/60;const T2=performance.now();for(let i=0;i<30;i++){A.world(1/60)}out.worldMs=(performance.now()-T2)/30;
out.mem=r.info.memory;out.progs=r.info.programs.length;return out})()
