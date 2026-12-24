// HDR frame: MSAA float target -> dual-filter bloom -> filmic grade (AgX), haze-friendly vignette, fine grain, lens drops. Owns the canvas output on every tier.
import * as THREE from 'three'; import { TONEMAP } from './env-common.js'; import { clamp } from './noise.js';
const VS=`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export function createPost(ctx){ const { renderer,q,uniforms:U }=ctx, gl=renderer.getContext(), ok=!!renderer.extensions.has('EXT_color_buffer_float'); const full=q.post!==false, lite=!!q.mobile, bloom=full||q.bloom, LV=lite?3:5, B0=lite?2:1;   // mobile: bloom starts at quarter size
  const quad=new THREE.Mesh(new THREE.BufferGeometry()); quad.geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)); quad.geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,0,2],2)); quad.frustumCulled=false; const qs=new THREE.Scene(),qc=new THREE.Camera(); qs.add(quad);
  const mk=(fs,u,x={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float; varying vec2 vUv;\n'+fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,...x});
  const pack=t=>{ t.internalFormat='R11F_G11F_B10F'; t.format=THREE.RGBFormat; t.type=THREE.HalfFloatType; t.generateMipmaps=false; t.minFilter=t.magFilter=THREE.LinearFilter; return t; };
  const rt=(w,h,s=0,depth=false)=>{ const r=new THREE.WebGLRenderTarget(w,h,{samples:s,depthBuffer:depth,type:THREE.HalfFloatType,resolveDepthBuffer:false,resolveStencilBuffer:false}); pack(r.texture); return r; };
  let main,mip=[],W=0,H=0,samples=4;
  const down=mk(`uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=texture2D(t,vUv+o*px).rgb; c=(c.r>=0.&&c.g>=0.&&c.b>=0.)?min(c,220.):vec3(0.); return first>.5?c/(1.+dot(c,vec3(.25,.5,.25))*.35):c; } void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); gl_FragColor=vec4(c/8.,1.); }`,{t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}});
  const up=mk(`uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,vUv+vec2(-2.,0.)*px).rgb+texture2D(t,vUv+vec2(2.,0.)*px).rgb+texture2D(t,vUv+vec2(0.,-2.)*px).rgb+texture2D(t,vUv+vec2(0.,2.)*px).rgb+2.*(texture2D(t,vUv+vec2(-1.,1.)*px).rgb+texture2D(t,vUv+px).rgb+texture2D(t,vUv+vec2(1.,-1.)*px).rgb+texture2D(t,vUv-px).rgb); gl_FragColor=vec4(c/12.*k,1.); }`,{t:{value:null},px:{value:new THREE.Vector2()},k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
  const u={t:{value:null},b:{value:null},uSharp:{value:0},uExp:{value:1},uBloom:{value:bloom?.075:0},uTime:U.uTime,uAsp:{value:1.7},uGrade:U.uGrade||{value:new THREE.Vector3(1,1,1)},uLift:{value:new THREE.Vector3()},uSat:U.uSat||{value:1},uCon:{value:1},uFlash:{value:0},uDmg:{value:0},uDrops:{value:0},uSunS:{value:new THREE.Vector3(0,0,-1)},uShaft:{value:0},uGrain:{value:full?.008:0},px:{value:new THREE.Vector2()},lut:{value:null}};
  // Mobile: tone curve, saturation, contrast and sRGB encoding are baked into a 32x32x32 table, so each screen pixel does two reads
  // instead of six powers and three logs. Rebuilt only when the grade changes.
  const N3=32,LUTV=/* glsl */`vec3 drGrade(vec3 c,float sat,float con){ c=drTonemap(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(l+(c-l)*sat,0.); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); return mix(vec3(.46),c,con); }`;
  let lut=null,lutK=''; const lutM=lite?mk(`uniform float uSat,uCon; ${TONEMAP} ${LUTV} void main(){ vec2 q=floor(gl_FragCoord.xy); vec3 i=vec3(mod(q.x,32.),q.y,floor(q.x/32.)); gl_FragColor=vec4(clamp(drGrade(exp2(i/31.*17.-12.5),uSat,uCon),0.,1.),1.); }`,{uSat:u.uSat,uCon:u.uCon}):null;
  const comp=mk(`uniform sampler2D t,b; uniform float uSharp,uExp,uBloom,uTime,uAsp,uSat,uCon,uFlash,uDmg,uDrops,uShaft,uGrain; uniform vec3 uGrade,uLift,uSunS; uniform vec2 px; ${lite?`uniform sampler2D lut; vec3 drLut(vec3 c){ vec3 k=clamp((log2(max(c,1e-6))+12.5)*(31./17.),0.,31.); float z=min(floor(k.b),30.); vec2 a=vec2((k.r+.5+z*32.)/1024.,(k.g+.5)/32.); return mix(texture2D(lut,a).rgb,texture2D(lut,a+vec2(32./1024.,0.)).rgb,k.b-z); }`:TONEMAP}
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    #ifdef DROPS
    vec3 drops(vec2 uv){ vec3 r=vec3(0.); for(int i=0;i<2;i++){ float s=i==0?9.:17.; vec2 g=uv*vec2(uAsp,1.)*s; g.y+=uTime*(i==0?.10:.02); vec2 c=floor(g),f=fract(g)-.5; float n=h(c+float(i)*17.),t=fract(uTime*.11+n*7.); vec2 o=(vec2(h(c+3.),h(c+9.))-.5)*.5; float R=(.10+.17*n)*step(1.-uDrops*.55,h(c+21.))*(1.-smoothstep(.75,1.,t)); vec2 d=f-o; d.x*=1.12; float l=length(d); if(l<R){ float k=l/R; r.xy+=-d/s*(1.-k*k*.5)*1.9*smoothstep(1.,.8,k); r.z=max(r.z,smoothstep(1.,.65,k)); } } return r; }
    #endif
    void main(){ vec2 uv=vUv; float wet=0.;
    #ifdef DROPS
      if(uDrops>.01){ vec3 d=drops(uv); uv+=d.xy; wet=d.z; }
    #endif
      vec3 c=texture2D(t,uv).rgb;
    #ifdef SHARPEN
      if(uSharp>.01){ vec3 a=texture2D(t,uv+vec2(px.x,0.)).rgb,e=texture2D(t,uv-vec2(px.x,0.)).rgb,g=texture2D(t,uv+vec2(0.,px.y)).rgb,k=texture2D(t,uv-vec2(0.,px.y)).rgb; vec3 lo=min(c,min(min(a,e),min(g,k))),hi=max(c,max(max(a,e),max(g,k))); c=clamp(c+(c*4.-a-e-g-k)*uSharp,lo,hi); }
    #endif
      c=(c.r>=0.&&c.g>=0.&&c.b>=0.)?c:vec3(0.);
    #ifdef BLOOM
      vec3 bl=texture2D(b,uv).rgb; c=mix(c,bl,uBloom+wet*.10);
    #ifdef SHAFTS
      if(uShaft>.01){ vec2 d=(uSunS.xy-uv)*.075; vec3 s=vec3(0.); float w=1.; vec2 p=uv; for(int i=0;i<10;i++){ p+=d; s+=max(texture2D(b,p).rgb-1.1/uExp,0.)*w; w*=.86; } c+=min(s,vec3(6.))*.013*uShaft; }
    #endif
    #endif
      vec2 q=(vUv-.5)*vec2(min(uAsp,1.9)/1.6,1.); float r2=dot(q,q); c*=uExp*(1.-.30*r2-.22*r2*r2-uDmg*r2);
      c=c*uGrade+uLift; ${lite?'c=drLut(c); float l=0.;':`c=drTonemap(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(l+(c-l)*uSat,0.);
      c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); c=mix(vec3(.46),c,uCon);`}
      float n=h(gl_FragCoord.xy+fract(uTime)*61.7)-.5; c+=n*(uGrain*(1.-.6*l)+1./255.); c=mix(c,vec3(1.,.97,.92),uFlash); gl_FragColor=vec4(c,1.); }`,u,{defines:{...(bloom?{BLOOM:1}:{}),...(full&&!lite?{DROPS:1}:{}),...(hi(q)?{SHAFTS:1}:{}),...(lite?{SHARPEN:1}:{})}});
  const draw=(m,t)=>{ quad.material=m; renderer.setRenderTarget(t); renderer.render(qs,qc); };
  const P=new THREE.Vector3(),fw=new THREE.Vector3(); const post={ flash:0,damage:0,drops:0,grade:u.uGrade.value,lift:u.uLift.value,bloom:u.uBloom,sat:u.uSat,con:u.uCon,get samples(){ return samples; },set samples(n){ if(n!==samples){ samples=n; const w=W,h=H; W=0; post.setSize(w,h,1); } },shafts:hi(q)?1:0,
    setSize(w,h,dpr=1){ const ww=Math.max(2,Math.round(w*dpr)),hh=Math.max(2,Math.round(h*dpr)); if(ww===W&&hh===H)return; W=ww;H=hh; if(!ok)return; main?.dispose(); mip.forEach(m=>m.dispose()); main=rt(W,H,samples,true); mip=[]; if(bloom){ let a=W>>B0,b=H>>B0; for(let i=0;i<LV;i++){ mip.push(rt(Math.max(2,a),Math.max(2,b))); a>>=1;b>>=1; } } u.uAsp.value=W/H; { const cw=gl.drawingBufferWidth; u.uSharp.value=clamp((cw/W-1.02)*.9,0,.22); } u.px.value.set(1/W,1/H); },
    render(scene,camera,dt=.016){ if(!W){ const s=renderer.getDrawingBufferSize(new THREE.Vector2()); post.setSize(s.x,s.y,1); } const tm=renderer.toneMapping; if(!ok){ renderer.toneMapping=THREE.CustomToneMapping; renderer.setRenderTarget(null); renderer.render(scene,camera); renderer.toneMapping=tm; return; }
      renderer.toneMapping=THREE.NoToneMapping; renderer.setRenderTarget(main); renderer.render(scene,camera); const au=renderer.autoClear, sh=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false; renderer.autoClear=false;
      if(bloom){ let src=main; for(let i=0;i<LV;i++){ down.uniforms.t.value=src.texture; down.uniforms.px.value.set(1/src.width,1/src.height); down.uniforms.first.value=i===0?1:0; renderer.autoClear=true; draw(down,mip[i]); src=mip[i]; } renderer.autoClear=false; for(let i=LV-2;i>=0;i--){ up.uniforms.t.value=mip[i+1].texture; up.uniforms.px.value.set(.5/mip[i+1].width,.5/mip[i+1].height); up.uniforms.k.value=.9; draw(up,mip[i]); } u.b.value=mip[0].texture; }
      if(lite){ const k=u.uSat.value.toFixed(2)+u.uCon.value.toFixed(2); if(k!==lutK){ lutK=k; if(!lut){ lut=new THREE.WebGLRenderTarget(N3*N3,N3,{depthBuffer:false,type:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}); u.lut.value=lut.texture; } draw(lutM,lut); } }
      u.t.value=main.texture; u.uExp.value=renderer.toneMappingExposure; const wet=U.uWet.value; post.drops+=((U.uRain?.value||0)*.9-post.drops)*Math.min(1,dt*.5); u.uDrops.value=post.drops; u.uDmg.value=post.damage*.8; u.uFlash.value=post.flash; post.flash*=Math.exp(-dt*9);
      if(full&&post.shafts){ fw.set(0,0,-1).applyQuaternion(camera.quaternion); const d=fw.dot(U.uSunDir.value); if(d>.25){ P.copy(camera.position).addScaledVector(U.uSunDir.value,1000).project(camera); u.uSunS.value.copy(P).multiplyScalar(.5).addScalar(.5); u.uShaft.value=clamp((d-.25)*2.2,0,1)*post.shafts*clamp(1.6-2.4*U.uSunDir.value.y,.2,1); } else u.uShaft.value=0; }
      draw(comp,null); renderer.autoClear=au; renderer.shadowMap.autoUpdate=sh; renderer.toneMapping=tm; } };
  return post; }
const hi=q=>q.name==='high'||q.name==='ultra';
