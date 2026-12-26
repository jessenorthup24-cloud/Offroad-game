// Desktop-only rendering helpers, loaded on PCs with a real graphics card: last-frame history (for mirror reflections of the scene itself),
// contact-hardening sun shadows, and the shared effect level that the frame-rate guard turns down when a machine cannot keep up.
import * as THREE from 'three';
// uPL.x = effect level 0..3 (3 everything), y = history usable, z and w = ray steps and refinement steps.
// Windows compiles these shaders with a compiler that unrolls every loop whose length it knows, which can take minutes. So loop lengths come from
// uniforms, and shaders as big as the ground's define DRPX themselves (gl_FragCoord there costs it minutes too).
export const PC={ tPrev:{value:null}, tPrevZ:{value:null}, uPVP:{value:new THREE.Matrix4()}, uPJ:{value:new THREE.Vector4(1,1,-1,-.3)}, uPL:{value:new THREE.Vector4(3,0,36,5)} };

// March a world-space ray against the previous frame's depth. rgb = what it hit (linear HDR), a = confidence.
export const SSR=/* glsl */`
#ifndef DRPX
#define DRPX gl_FragCoord.xy
#endif
uniform sampler2D tPrev; uniform highp sampler2D tPrevZ; uniform highp mat4 uPVP; uniform highp vec4 uPJ; uniform vec4 uPL;
float drPZ(vec2 u){ return uPJ.w/(textureLod(tPrevZ,u,0.).x*2.-1.+uPJ.z); }
vec4 drSSR(highp vec3 P,vec3 R,float t0,float far){ if(uPL.y<.5||uPL.x<1.5)return vec4(0.); float n=fract(52.9829189*fract(dot(DRPX,vec2(.06711056,.00583715)))), t=t0*(1.+.18*n), pt=0.; vec2 uv=vec2(0.); int st=0,im=int(uPL.z);
  for(int i=0;i<im&&st==0;i++){ highp vec4 c=uPVP*vec4(P+R*t,1.); uv=c.xy/max(c.w,.1)*.5+.5; vec2 q=abs(uv-.5); if(c.w<.1||max(q.x,q.y)>.5)st=2; else { float z=drPZ(uv), df=c.w-z; if(df>.02+.0015*c.w&&df<.45+(t-pt)*2.2)st=1; else { pt=t; t=t*1.17+.05; if(t>far)st=2; } } }
  if(st!=1)return vec4(0.);
  float a=pt,b=t; for(int i=0;i<int(uPL.w);i++){ float m=.5*(a+b); highp vec4 c=uPVP*vec4(P+R*m,1.); vec2 u=c.xy/c.w*.5+.5; if(c.w>drPZ(u)){ b=m; uv=u; } else a=m; }
  vec2 e=smoothstep(vec2(0.),vec2(.07,.10),uv)*smoothstep(vec2(0.),vec2(.07,.06),1.-uv); float bk=1.-smoothstep(.0,.45,dot(R,normalize(cameraPosition-P))); return vec4(min(textureLod(tPrev,uv,0.).rgb,vec3(40.)),bk*e.x*e.y*(1.-smoothstep(far*.6,far,b))); }
float drFr(float nv){ float f=1.-clamp(nv,0.,1.); return .02+.98*f*f*f*f*f; }
`;
export const ssrUniforms=s=>{ s.uniforms.tPrev=PC.tPrev; s.uniforms.tPrevZ=PC.tPrevZ; s.uniforms.uPVP=PC.uPVP; s.uniforms.uPJ=PC.uPJ; s.uniforms.uPL=PC.uPL; };

// Sun shadows whose edges widen with the distance to whatever casts them: crisp under the truck, soft under a tall pine.
// The level travels in the light's own shadowRadius, so built-in materials follow it too. 899 = depth range of the sun's shadow camera in metres.
export function installSoftSun(range,size){ const C=THREE.ShaderChunk, src=C.shadowmap_pars_fragment, a=src.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b=src.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'); if(a<0||b<a){ console.warn('soft sun: chunk changed'); return; } const tx=(2*range/size).toFixed(5);
  const body=/* glsl */`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
	
#ifndef DRPX
#define DRPX gl_FragCoord.xy
#endif
	{ vec2 ts=1./shadowMapSize; float z=shadowCoord.z; vec2 uv=shadowCoord.xy;
	  float an=6.2832*fract(sin(dot(DRPX,vec2(12.9898,78.233)))*43758.5453)*.35+dot(floor(mod(DRPX,2.)),vec2(.196,.098)); bool fine=shadowRadius>1.; float R=1.1;
	  if(fine){ float s=0.,m=0.; int nb=int(8.*min(shadowRadius,1.)); for(int i=0;i<nb;i++){ float r=sqrt((float(i)+.5)/8.)*7.,g=an+float(i)*2.399963; float d=unpackRGBAToDepth(textureLod(shadowMap,uv+vec2(cos(g),sin(g))*r*ts,0.)); if(d<z){ s+=d; m+=1.; } }
	    if(m<.5)R=0.; else R=clamp((z-s/m)*899.*.021/${tx},.85,7.5); }
	  if(R>0.){ shadow=0.; int N=fine?(R>1.6?16:8):6; for(int i=0;i<N;i++){ float r=sqrt((float(i)+.5)/float(N))*R,g=an+float(i)*2.399963; vec2 p=(uv+vec2(cos(g),sin(g))*r*ts)*shadowMapSize-.5,f=fract(p); p=(floor(p)+.5)*ts;
	      
#define SUNC(q) step(z,unpackRGBAToDepth(textureLod(shadowMap,q,0.)))
	      shadow+=mix(mix(SUNC(p),SUNC(p+vec2(ts.x,0.)),f.x),mix(SUNC(p+vec2(0.,ts.y)),SUNC(p+ts),f.x),f.y); } shadow/=float(N); } }
	`;
  C.shadowmap_pars_fragment=src.slice(0,a)+body+src.slice(b); }
