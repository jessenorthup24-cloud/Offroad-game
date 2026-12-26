// Sky, clouds, sun/moon light, image-based lighting, fog colour and exposure. One small CPU atmosphere model feeds all of them so they never disagree.
import * as THREE from 'three';
import { FOG, LIT, IGN } from './env-common.js'; import { clamp, lerp, smooth, sat } from './noise.js';
const DEG=Math.PI/180, V3=THREE.Vector3;

// ---------------------------------------------------------------- atmosphere (single scattering + isotropic multi-scatter term), metres
const RG=6360e3, RT=6440e3, BR=[5.802e-6,13.558e-6,33.1e-6], BM=6.5e-6, BMX=7.2e-6, BO=[.65e-6,1.881e-6,.085e-6], HR=8000, HM=1200, E0=[4.9,4.85,4.75];
const TH=24, TM=96, TT=new Float32Array(TH*TM*3);                                              // transmittance table: height^2 x sun cosine (-.2..1)
function rayTop(r,mu){ return -r*mu+Math.sqrt(Math.max(0,r*r*(mu*mu-1)+RT*RT)); }
(function(){ for(let i=0;i<TH;i++)for(let j=0;j<TM;j++){ const r=RG+(i/(TH-1))**2*70e3+1, mu=-.2+1.2*j/(TM-1), d=rayTop(r,mu),n=40; let a=0,b=0,c=0,hit=0; for(let k=0;k<n;k++){ const t=(k+.5)/n,s=t*t*d,ds=2*t*d/n,h=Math.sqrt(r*r+s*s+2*r*mu*s)-RG; if(h<-3000)hit=1; a+=Math.exp(-Math.max(h,0)/HR)*ds; b+=Math.exp(-Math.max(h,0)/HM)*ds; c+=Math.max(0,1-Math.abs(h-25e3)/15e3)*ds; }
  for(let k=0;k<3;k++)TT[(i*TM+j)*3+k]=hit?0:Math.exp(-(BR[k]*a+BMX*b+BO[k]*c)); } })();
function trans(h,mu,o){ const y=Math.sqrt(sat(h/70e3))*(TH-1),x=sat((mu+.2)/1.2)*(TM-1),i=Math.min(TH-2,y|0),j=Math.min(TM-2,x|0),v=y-i,u=x-j; for(let k=0;k<3;k++){ const a=(i*TM+j)*3+k,b=a+TM*3; o[k]=(TT[a]*(1-u)+TT[a+3]*u)*(1-v)+(TT[b]*(1-u)+TT[b+3]*u)*v; } return o; }
const _t=[0,0,0],_v=[0,0,0];
// sky radiance for view elevation el, azimuth from the light az, light elevation sl (radians). Unit light = E0.
export function skyRadiance(el,az,sl,o){ const N=18,r0=RG+300,mu=Math.sin(el),d=rayTop(r0,mu),cs=Math.sin(sl)*mu+Math.cos(sl)*Math.cos(el)*Math.cos(az), pR=.0596831*(1+cs*cs), g=.76,pM=.1193662*(1-g*g)*(1+cs*cs)/((2+g*g)*Math.pow(1+g*g-2*g*cs,1.5)); let oR=0,oM=0,oO=0; o[0]=o[1]=o[2]=0; const pMS=.0795775*1.05;
  for(let k=0;k<N;k++){ const t=(k+.5)/N,s=t*t*t*d,ds=3*t*t*d/N,r=Math.sqrt(r0*r0+s*s+2*r0*mu*s),h=Math.max(0,r-RG),eR=Math.exp(-h/HR),eM=Math.exp(-h/HM); const mus=((r0+s*mu)*Math.sin(sl)+s*Math.cos(el)*Math.cos(az)*Math.cos(sl))/r; oR+=eR*ds;oM+=eM*ds;oO+=Math.max(0,1-Math.abs(h-25e3)/15e3)*ds; trans(h,mus,_t); const ms=smooth(-.18,.35,mus);
    for(let c=0;c<3;c++){ const T=Math.exp(-(BR[c]*oR+BMX*oM+BO[c]*oO)); o[c]+=T*ds*(_t[c]*(BR[c]*eR*pR+BM*eM*pM)+ms*[.62,.80,1.12][c]*pMS*(.32+.68*_t[c])*(BR[c]*eR+BM*eM)); } }
  for(let c=0;c<3;c++)o[c]*=E0[c]; return o; }

let AMB=1.9;                                                  // artistic lift of all sky light, applied to vegetation ambient and scene.environment alike
const NAZ=64,NEL=48;                                            // sky-view table: u = azimuth from light 0..pi, v = sqrt(elevation)
const DOME_VS=/* glsl */`varying vec3 vD; void main(){ vD=(modelMatrix*vec4(position,0.)).xyz; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*vD,1.); gl_Position=p.xyww; }`;
const DOME_FS=/* glsl */`precision highp float; precision highp sampler3D; varying vec3 vD;
uniform sampler2D uLut,uC0,uC1; uniform sampler3D uNoise; uniform float uMix,uNight,uEnv,uCirrus,uTimeS,uDim,uFogTau; uniform vec3 uL,uDisc,uCloudSun,uCloudAmb,uSkyTint,uGround,uMoon,uSunR,uAir,uFogC,uFogG; uniform vec2 uWindC;
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec4 cloudAt(sampler2D t,vec2 uv){ const float e=.8/CSF; return .25*(texture2D(t,uv+vec2(e,e*.4))+texture2D(t,uv+vec2(-e*.4,e))+texture2D(t,uv+vec2(-e,-e*.4))+texture2D(t,uv+vec2(e*.4,-e))); }
void main(){ vec3 d=normalize(vD); float up=max(d.y,0.);
  vec2 a=normalize(d.xz+1e-5),b=normalize(uL.xz+1e-5); float az=acos(clamp(dot(a,b),-1.,1.))/3.14159265, v=sqrt(asin(clamp(up,0.,1.))/1.5707963);
  vec3 c=texture2D(uLut,vec2(az*(${NAZ-1}./${NAZ}.)+.5/${NAZ}.,v*(${NEL-1}./${NEL}.)+.5/${NEL}.)).rgb*uSkyTint+uAir*(.6+.4*(1.-up));
  float m=dot(d,uL);
  if(uEnv<.5){ // disc of the light, stars, moon
    float m0=dot(d,uSunR),disc=smoothstep(.99993,.99998,m0); float r=clamp((1.-dot(d,uSunR))/(1.-.99994),0.,1.); c+=uDisc*(disc*(1.-.55*r)+.030*exp((m0-1.)*9000.)+.0045*exp((m0-1.)*900.)+.0009*exp((m0-1.)*90.))*smoothstep(-.03,.0,d.y);
    if(uNight>.01){ vec3 q=d*vec3(170.),i=floor(q),f=fract(q)-.5; float h=h13(i); if(h>.986){ vec3 o=(vec3(h13(i+7.),h13(i+13.),h13(i+29.))-.5)*.6; float s=exp(-dot(f-o,f-o)*170.); float mag=pow((h-.986)/.014,5.); c+=uNight*s*(.010+.24*mag)*mix(vec3(.7,.82,1.),vec3(1.,.86,.7),h13(i+3.))*smoothstep(.0,.25,d.y); }
      float md=dot(d,uMoon); if(md>.99985){ vec3 e=normalize(cross(uMoon,vec3(0.,1.,.01))),g=cross(e,uMoon); vec2 p=vec2(dot(d,e),dot(d,g))/.0165; float z=sqrt(max(0.,1.-dot(p,p))); vec3 n=normalize(e*p.x+g*p.y-uMoon*z); float mare=texture(uNoise,vec3(p*.22+.3,.5)).r*.6+texture(uNoise,vec3(p*.6,.2)).r*.4; float lit=smoothstep(-.05,.25,dot(n,uSunR)); c=mix(c,uNight*vec3(1.05,1.0,.9)*(.35+.85*smoothstep(.62,.30,mare))*lit*1.15,smoothstep(1.,.96,length(p))); } }
  }
  // high thin cirrus, lit almost only by forward scattering
  if(d.y>.02&&uCirrus>.01){ vec2 p=d.xz/(d.y+.12)*.16+uWindC*.00002; float n=texture(uNoise,vec3(p*vec2(1.,3.2)+.13,.31)).g*.55+texture(uNoise,vec3(p*vec2(3.1,8.),.77)).g*.3+texture(uNoise,vec3(p*vec2(9.,17.),.11)).g*.15; float k=smoothstep(.50,.86,n+.12*texture(uNoise,vec3(p*.35,.6)).r)*uCirrus*smoothstep(.02,.22,d.y); c=mix(c,uCloudSun*(.20+.5*pow(max(m,0.),6.))+uCloudAmb*.8,k*.55); }
  if(d.y>-.01){ vec2 uv=d.xz/(1.+max(d.y,0.))*.49+.5; vec4 k=mix(cloudAt(uC0,uv),cloudAt(uC1,uv),uMix); float al=k.a*smoothstep(.0,.05,d.y); vec3 cc=uCloudSun*k.r*k.r*2.2+uCloudAmb*k.g; float far=exp(-k.b*4.2); cc=mix(uFogC*1.02+uFogG*.3*max(m,0.)*max(m,0.),cc,far); c=mix(c,cc,al); }
  // infinite haze slab: identical to what far ridges receive
  float t=uFogTau/max(d.y+.012,.012); vec3 fc=uFogC*(1.+.10*max(m,0.)*max(m,0.))+uFogG*(.26*pow(max(m,0.),2.)+.62*pow(max(m,0.),8.)); c=mix(c,fc,(1.-exp(-t*vec3(.78,1.,1.32)))*step(-.0121,d.y+1.));
  if(uEnv>.5&&d.y<0.)c=mix(fc,uGround,smoothstep(.0,-.06,d.y));
  if(uEnv>.5&&d.y>0.)c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.38);
  gl_FragColor=vec4(max(c,0.)*uDim,1.); }`;

const QUAD_VS=`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const NOISE_FS=/* glsl */`precision highp float; varying vec2 vUv; uniform float z;
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec3 p,float n){ vec3 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); 
 #define H(o) (dot(h33(mod(i+o,n)+n)*2.-1.,fract(p)-o))
 return mix(mix(mix(H(vec3(0,0,0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z); }
float wo(vec3 p,float n){ vec3 i=floor(p),f=fract(p); float d=1.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int k=-1;k<2;k++){ vec3 o=vec3(x,y,k); vec3 r=o+h33(mod(i+o,n)+n*3.)-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
void main(){ vec3 p=vec3(vUv,z); float pf=0.,a=1.; for(int i=0;i<4;i++){ float f=4.*exp2(float(i)); pf+=a*vn(p*f,f); a*=.5; } pf=clamp(pf*.75+.5,0.,1.);
 float w=wo(p*4.,4.)*.6+wo(p*8.,8.)*.27+wo(p*16.,16.)*.13, w2=wo(p*8.,8.)*.6+wo(p*16.,16.)*.4; float pw=clamp((pf-(1.-w))/w*.9+.12,0.,1.); gl_FragColor=vec4(pw,pf,w2,1.); }`;
// Cumulus slab ray-marched into a stereographic half-dome: r = sqrt sun energy, g = sky ambient, b = haze distance, a = opacity. Lit colours are applied when the dome is drawn.
const CLOUD_FS=/* glsl */`precision highp float; precision highp sampler3D; varying vec2 vUv; uniform sampler3D uNoise; uniform vec2 uOff; uniform vec3 uL; uniform float uCov,uDen,uSoft;
${IGN}
float dens(vec3 p,bool fine){ float h=(p.y-1500.)/1500.; if(h<0.||h>1.)return 0.; vec3 q=vec3(p.xz+uOff,p.y).xzy; float big=texture(uNoise,q*vec3(1./23000.,1./31000.,1./23000.)+.37).g; float cov=clamp(uCov+(big-.5)*(uCov>.8?.55:1.1),0.,1.1);
  float s=texture(uNoise,q/5200.).r*.68+texture(uNoise,q/1900.).r*.32; float prof=smoothstep(0.,.10,h)*mix(smoothstep(1.,.25,h),smoothstep(1.,.7,h),uSoft); float d=s*prof-(1.-cov)*.80; if(d<=0.)return 0.; if(fine){ float e=texture(uNoise,q/620.+vec3(0.,.3,0.)).b; d-=(1.-e)*.17*mix(1.,.35,h); } return clamp(d*3.4,0.,1.)*uDen; }
void main(){ vec2 p=(vUv-.5)/.49; float r2=dot(p,p); if(r2>1.02){ gl_FragColor=vec4(0.); return; } vec3 d=vec3(2.*p.x,max(1.-r2,.0),2.*p.y)/(1.+r2); float R=6.4e6, y=d.y, a=2.*1500./(y+sqrt(y*y+2.*1500./R)), b=2.*3000./(y+sqrt(y*y+2.*3000./R)); b=min(b,a+9000.);
  const int N=40; float dt=(b-a)/float(N), t=a+dt*drIGN(gl_FragCoord.xy), T=1.,S=0.,A=0.,D=0.,W=0.; float m=dot(d,uL), ph=mix(.55*(1.-.36)/pow(1.36-1.2*m,1.5),.8/pow(1.09+.6*m,1.5),.35);
  for(int i=0;i<N&&T>.02;i++,t+=dt){ vec3 q=d*t; q.y+=t*t*(1.-y*y)/(2.*R); float e=dens(q,t<26000.); if(e>.001){ float s=0.,l=70.; vec3 u=q; for(int k=0;k<5;k++){ u+=uL*l; s+=dens(u,k<2)*l; l*=1.75; } float h=(q.y-1500.)/1500., ex=e*dt*.0105, o=s*.0088; float sun=(exp(-o)*.75+exp(-o*.22)*.25)*(1.-.55*exp(-e*3.5)); float st=T*(1.-exp(-ex)); S+=st*sun*ph; A+=st*(.38+.62*h)*mix(1.,.62,e); D+=st*t; W+=st; T*=exp(-ex); } }
  float al=1.-T; W=max(W,1e-4); gl_FragColor=vec4(sqrt(clamp(S/W*.45,0.,1.)),clamp(A/W,0.,1.),clamp(D/W/60000.,0.,1.),smoothstep(.0,.97,al)); }`;

export const WEATHER={ // cover, density, sun visibility, fog density /m, ground fog /m, cirrus, wind m/s, rain, snow, dust, mist tint
  clear:   {cov:.40,den:1.0,soft:0, sun:1,   haze:.00026,low:0,     cir:.75,wind:3,  rain:0,snow:0,dust:0},
  overcast:{cov:1.0,den:.95,soft:1, sun:.10, haze:.00058,low:.0008, cir:0,  wind:5,  rain:0,snow:0,dust:0},
  rain:    {cov:1.1,den:1.2,soft:1, sun:.035,haze:.00125,low:.0016, cir:0,  wind:7,  rain:1,snow:0,dust:0},
  snow:    {cov:1.05,den:.8, soft:1, sun:.09, haze:.0021, low:.0016, cir:0,  wind:5,  rain:0,snow:1,dust:0},
  dust:    {cov:.45,den:.8, soft:.4,sun:.42, haze:.0052, low:.0040, cir:.2, wind:13, rain:0,snow:0,dust:1},
  fog:     {cov:.9,den:.8, soft:1, sun:.22, haze:.0032, low:.014,  cir:0,  wind:1.2,rain:0,snow:0,dust:0},
};

export function createSky(ctx,state){ const { renderer,scene,q,uniforms:U }=ctx; if(q.pc>1)AMB=1.5; const hi=q.name==='high'||q.name==='ultra', CS=hi?1024:q.name==='medium'?768:512, TILES=8;
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); quad.frustumCulled=false; const qs=new THREE.Scene(); qs.add(quad); const qc=new THREE.Camera(); const mat=(fs,u)=>new THREE.ShaderMaterial({vertexShader:QUAD_VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
  const pass=(m,rt,layer=0)=>{ const o=renderer.getRenderTarget(),sh=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false; quad.material=m; renderer.setRenderTarget(rt,layer); renderer.render(qs,qc); renderer.setRenderTarget(o); renderer.shadowMap.autoUpdate=sh; };
  // cloud noise volume
  const NS=64, noise=new THREE.WebGL3DRenderTarget(NS,NS,NS,{format:THREE.RGBAFormat,type:THREE.UnsignedByteType,depthBuffer:false}); { const t=noise.texture; t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping; t.minFilter=t.magFilter=THREE.LinearFilter; const m=mat(NOISE_FS,{z:{value:0}}); for(let i=0;i<NS;i++){ m.uniforms.z.value=(i+.5)/NS; pass(m,noise,i); } m.dispose(); }
  const rts=[0,1,2].map(()=>new THREE.WebGLRenderTarget(CS,CS,{type:THREE.UnsignedByteType,depthBuffer:false,generateMipmaps:false})); const cm=mat(CLOUD_FS,{uNoise:{value:noise.texture},uOff:{value:new THREE.Vector2(3000,900)},uL:{value:new V3(0,1,0)},uCov:{value:.4},uDen:{value:1},uSoft:{value:0}}); let ci=0,tile=0; const off=new THREE.Vector2(3000,900);
  // sky table
  const data=new Uint16Array(NAZ*NEL*4), F=new Float32Array(NAZ*NEL*3), lut=new THREE.DataTexture(data,NAZ,NEL,THREE.RGBAFormat,THREE.HalfFloatType); lut.minFilter=lut.magFilter=THREE.LinearFilter; let row=NEL,lutAlt=9,wantAlt=0; const o=[0,0,0];
  const bakeRows=n=>{ for(;n>0&&row<NEL;n--,row++){ const v=row/(NEL-1),el=v*v*Math.PI/2; for(let i=0;i<NAZ;i++){ skyRadiance(el,i/(NAZ-1)*Math.PI,wantAlt,o); const k=row*NAZ+i; for(let c=0;c<3;c++){ F[k*3+c]=o[c]; data[k*4+c]=THREE.DataUtils.toHalfFloat(o[c]); } data[k*4+3]=15360; } } if(row===NEL){ lut.needsUpdate=true; lutAlt=wantAlt; analyse(); row=NEL+1; } };
  // cosine-weighted sky irradiance and horizon colours from the table (for the clear part of the sky)
  const A={ irr:[0,0,0], hor:[0,0,0], horS:[0,0,0], zen:[0,0,0], sideS:[0,0,0] }; function analyse(){ for(const k in A)A[k][0]=A[k][1]=A[k][2]=0; let w=0; for(let r=0;r<NEL;r++){ const v=r/(NEL-1),el=v*v*Math.PI/2,de=2*v/(NEL-1)*Math.PI/2; for(let i=0;i<NAZ;i+=3){ const dA=Math.cos(el)*de*(2*Math.PI*3/NAZ),k=(r*NAZ+i)*3; for(let c=0;c<3;c++)A.irr[c]+=F[k+c]*Math.sin(el)*dA; } }
    const at=(r,i,a)=>{ const k=(r*NAZ+i)*3; for(let c=0;c<3;c++)a[c]=F[k+c]; }; for(let c=0;c<3;c++){ let s=0,n=0; for(let r=4;r<14;r+=2)for(let i=20;i<NAZ;i+=4){ s+=F[(r*NAZ+i)*3+c]; n++; } A.hor[c]=s/n; } at(9,1,A.horS); at(NEL-1,0,A.zen); }
  const du={uLut:{value:lut},uC0:{value:null},uC1:{value:null},uNoise:{value:noise.texture},uMix:{value:0},uNight:{value:0},uEnv:{value:0},uCirrus:{value:1},uTimeS:U.uTime,uDim:{value:1},uFogTau:{value:.1},uL:{value:new V3(0,1,0)},uDisc:{value:new V3()},uCloudSun:{value:new V3()},uCloudAmb:{value:new V3()},uSkyTint:{value:new V3(1,1,1)},uGround:{value:new V3()},uMoon:{value:new V3(0,1,0)},uSunR:{value:new V3(0,1,0)},uAir:{value:new V3()},uFogC:{value:new V3()},uFogG:{value:new V3()},uWindC:{value:off}};
  const domeMat=new THREE.ShaderMaterial({vertexShader:DOME_VS,fragmentShader:DOME_FS,uniforms:du,defines:{CSF:CS.toFixed(1)},side:THREE.BackSide,depthWrite:false,depthTest:true,toneMapped:false,fog:false}); const domeG=new THREE.IcosahedronGeometry(1,3); const dome=new THREE.Mesh(domeG,domeMat); dome.frustumCulled=false; dome.renderOrder=900; dome.name='sky'; scene.add(dome);   // drawn last of the opaques: early-z rejects hidden sky
  const eu={}; for(const k in du)eu[k]=du[k]; eu.uEnv={value:1}; const envDome=new THREE.Mesh(domeG,new THREE.ShaderMaterial({vertexShader:DOME_VS,fragmentShader:DOME_FS,uniforms:eu,defines:domeMat.defines,side:THREE.BackSide,depthWrite:false,toneMapped:false,fog:false})); const envScene=new THREE.Scene(); envDome.frustumCulled=false; envScene.add(envDome);
  const ER=hi?128:64, cube=new THREE.WebGLCubeRenderTarget(ER,{type:THREE.HalfFloatType,generateMipmaps:false}), cubeCam=new THREE.CubeCamera(.1,10,cube), pm=new THREE.PMREMGenerator(renderer); let env=null,face=99; cubeCam.coordinateSystem=THREE.WebGLCoordinateSystem; cubeCam.updateCoordinateSystem(); cubeCam.updateMatrixWorld(true);
  const drawFace=i=>{ const old=renderer.getRenderTarget(),tm=renderer.toneMapping,sh=renderer.shadowMap.autoUpdate; renderer.toneMapping=THREE.NoToneMapping; renderer.shadowMap.autoUpdate=false; renderer.setRenderTarget(cube,i); renderer.render(envScene,cubeCam.children[i]); renderer.setRenderTarget(old); renderer.toneMapping=tm; renderer.shadowMap.autoUpdate=sh; };
  const filter=()=>{ const sh=renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate=false; const t=pm.fromCubemap(cube.texture,env); renderer.shadowMap.autoUpdate=sh; if(!env){ env=t; scene.environment=t.texture; } };
  // sun
  const sun=new THREE.DirectionalLight(0xffffff,1); sun.castShadow=true; const S=q.shadowRange, c=sun.shadow.camera; c.left=c.bottom=-S;c.right=c.top=S;c.near=1;c.far=900; sun.shadow.mapSize.set(q.shadow,q.shadow); sun.shadow.bias=-.00025; sun.shadow.normalBias=S*2/q.shadow*2.6; sun.shadow.radius=1.15; scene.add(sun,sun.target); scene.environmentIntensity=AMB; scene.fog=new THREE.FogExp2(0xffffff,.0004);
  const L=new V3(),sd=new V3(),md=new V3(),T=[0,0,0],T2=[0,0,0]; const LAT=47*DEG, bodyDir=(h,dec,out)=>{ const H=(h-12.55)*15*DEG, s=Math.sin(LAT)*Math.sin(dec)+Math.cos(LAT)*Math.cos(dec)*Math.cos(H), e=-Math.cos(dec)*Math.sin(H), n=Math.cos(LAT)*Math.sin(dec)-Math.sin(LAT)*Math.cos(dec)*Math.cos(H); return out.set(e,s,-n); };   // +X east, +Z south
  const right=new V3(),upv=new V3(),ctr=new V3(),f=new V3(); let exp=0,lastAlt=9,lastSig='',envT=0; const g=new THREE.Color(); const lum=a=>a[0]*.2126+a[1]*.7152+a[2]*.0722; const tmp=[0,0,0],irr=[0,0,0];
  const _n=new V3(); const api={ sun, dome, wb:new V3(1,1,1), night:0, exposure:1, moon:md, sunDir:sd, noise:noise.texture,
    // w: interpolated weather, ground: average ground albedo [r,g,b], dt seconds, snap: recompute everything now
    update(dt,time,w,ground,camera,truck,snap){
      bodyDir(time,-7*DEG,sd); bodyDir(time+11.3,9*DEG,md); const alt=Math.asin(sd.y)/DEG, night=api.night=smooth(3,-7,alt), useMoon=alt<-3.6; L.copy(useMoon?md:sd); const la=Math.asin(clamp(L.y,-1,1));
      wantAlt=Math.max(la,useMoon?.02:-.3); if(snap||(Math.abs(wantAlt-lutAlt)>.0022&&row>NEL)){ row=0; } bakeRows(snap?NEL:6);
      const power=useMoon?.095*smooth(-3.8,-8,alt):1; trans(300,Math.sin(la),T); trans(2600,Math.sin(la+.012),T2);
      const vis=w.sun, tint=w.dust; for(let i=0;i<3;i++){ T[i]*=E0[i]*power*vis*(tint?lerp(1,[1,.80,.55][i],tint):1); } if(useMoon){ T[0]*=.80;T[1]*=.92;T[2]*=1.18; }
      const above=smooth(-.012,.03,L.y); g.setRGB(T[0]*above,T[1]*above,T[2]*above); const inten=Math.max(g.r,g.g,g.b,1e-5); sun.intensity=inten; sun.color.setRGB(g.r/inten,g.g/inten,g.b/inten); sun.castShadow=inten>.004;
      // diffuse light: clear sky dims with cover, clouds return a grey share of the sun they swallow
      const thick=smooth(.5,.9,w.cov)*(1-w.dust*.6), Ed=Math.max(0,Math.sin(la)), gsun=lum([E0[0]*T2[0],E0[1]*T2[1],E0[2]*T2[2]])*power*(Ed*.36+.03*smooth(-.1,.1,la))*(1-.35*w.rain); const nightAir=[.0085,.0118,.0180], dc=[1.02,.84,.55];
      for(let i=0;i<3;i++){ const clear=A.irr[i]*power, grey=gsun*[.93,.99,1.07][i]+clear*.30; irr[i]=AMB*lerp(clear*(1+.25*w.cov),grey,thick)+nightAir[i]*5.5*night; if(w.dust)irr[i]=lerp(irr[i],(lum(irr)*.9+inten*.10)*dc[i],w.dust); if(w.fogw)irr[i]=lerp(irr[i],lum(irr)*1.25,w.fogw*.7); }
      const down=lum(T)*Math.max(0,L.y)*above; for(let i=0;i<3;i++){ tmp[i]=ground[i]*(irr[i]+T[i]*above*Math.max(0,L.y))*.75; }
      { const l=lum(irr); LIT.up.value.setRGB(lerp(irr[0],l,.38),lerp(irr[1],l,.38),lerp(irr[2],l,.38)); } LIT.down.value.setRGB(...tmp); LIT.side.value.setRGB(A.horS[0]*power*(1-thick)*.5,A.horS[1]*power*(1-thick)*.5,A.horS[2]*power*(1-thick)*.5);
      // fog colour from the horizon band
      const fc=du.uFogC.value; for(let i=0;i<3;i++){ const clear=A.hor[i]*power+nightAir[i]*night, grey=irr[i]/AMB/Math.PI*(1.02-.30*w.rain); tmp[i]=lerp(clear*[.94,.98,1.0][i],grey,Math.max(thick,w.dust,w.fogw||0)); } fc.set(...tmp); const gl=du.uFogG.value; for(let i=0;i<3;i++)tmp[i]=(A.horS[i]*power*.55*(1-thick)+T[i]*.045*(1+w.dust*2+(w.fogw||0)*2.5)); gl.set(...tmp);
      // neutral (ash-grey) air over the lava fields, and a camera white balance that takes out part of the light's tint
      if(w.neutral){ const n=w.neutral*.85,a=(fc.x+fc.y+fc.z)/3,c=(gl.x+gl.y+gl.z)/3; fc.lerp(_n.set(a*.97,a,a*1.05),n); gl.lerp(_n.set(c,c*.98,c*.96),n*.8); }
      { const s=Math.max(.08,L.y)*above,r=irr[0]*.8+T[0]*s,gg=irr[1]*.8+T[1]*s,bb=irr[2]*.8+T[2]*s,m=(r+gg+bb)/3,k=lerp(.50,.15,night); api.wb.set(Math.pow(m/r,k*(r>bb?1:.2)),Math.pow(m/gg,k*(r>bb?1:.2)),Math.pow(m/bb,k*(r>bb?1:.2))); const l=api.wb.x*.2126+api.wb.y*.7152+api.wb.z*.0722; api.wb.multiplyScalar(1/l); }
      scene.fog.color.setRGB(fc.x,fc.y,fc.z); scene.fog.density=w.haze; FOG.sun.x=L.x;FOG.sun.y=L.y;FOG.sun.z=L.z;FOG.sun.w=w.haze; FOG.glow.x=gl.x;FOG.glow.y=gl.y;FOG.glow.z=gl.z;FOG.glow.w=lerp(.0026,.0045,w.dust); FOG.low.y=w.low; FOG.low.z=w.lowK||.09; FOG.low.x+=(truck.y-2-FOG.low.x)*(snap?1:Math.min(1,dt*.2)); FOG.low.w=1;
      U.uFogColor.value.copy(scene.fog.color); U.uFogDensity.value=w.haze; U.uSunDir.value.copy(L); U.uSunColor.value.setRGB(g.r,g.g,g.b); U.uSkyColor.value.setRGB(irr[0]/Math.PI,irr[1]/Math.PI,irr[2]/Math.PI);
      // dome
      du.uL.value.copy(L); du.uSunR.value.copy(sd); du.uMoon.value.copy(md); du.uNight.value=night*(1-thick); du.uCirrus.value=w.cir; du.uFogTau.value=w.haze*lerp(260,520,w.dust)+w.low*7; const ds=useMoon?0:260*vis; du.uDisc.value.set(T[0]*ds,T[1]*ds,T[2]*ds); const k=useMoon?power*.9:1; const dk=lerp(1,.40,thick);
      du.uCloudSun.value.set(E0[0]*T2[0]*k*dk,E0[1]*T2[1]*k*dk,E0[2]*T2[2]*k*dk).multiplyScalar(.62*smooth(-.075,.0,la)); { const m=(irr[0]+irr[1]+irr[2])/3; du.uCloudAmb.value.set(lerp(irr[0],m,.55),lerp(irr[1],m,.55),lerp(irr[2],m,.55)).multiplyScalar(lerp(.40,.33-.10*w.rain,thick)/AMB*1.1); if(w.dust){ const v=du.uCloudAmb.value; v.lerp(fc,w.dust*.7); } }
      du.uSkyTint.value.setScalar(power); du.uAir.value.set(...nightAir).multiplyScalar(night); if(w.dust)du.uSkyTint.value.set(power*lerp(1,.9,w.dust),power*lerp(1,.68,w.dust),power*lerp(1,.42,w.dust)); du.uGround.value.set(ground[0],ground[1],ground[2]).multiply(LIT.down.value.r?new V3(irr[0]/AMB+T[0]*Math.max(0,L.y),irr[1]/AMB+T[1]*Math.max(0,L.y),irr[2]/AMB+T[2]*Math.max(0,L.y)):fc).multiplyScalar(1/Math.PI);
      // clouds: a tile per frame, cross-fade between finished domes
      off.x+=dt*w.wind*1.6; off.y+=dt*w.wind*.7; const total=TILES*TILES; let n=snap?total*2:Math.abs(la-lastAlt)>.02?8:1; for(;n>0;n--){ if(tile===0){ const cu=cm.uniforms; cu.uOff.value.copy(off); cu.uL.value.copy(L); cu.uL.value.y=Math.max(L.y,.03); cu.uL.value.normalize(); cu.uCov.value=w.cov; cu.uDen.value=w.den; cu.uSoft.value=w.soft; lastAlt=la; } const rt=rts[ci],s=CS/TILES; rt.scissorTest=true; if(snap){ rt.scissor.set(0,0,CS,CS); tile=total-1; n-=total-1; } else rt.scissor.set(tile%TILES*s,(tile/TILES|0)*s,s,s); rt.viewport.set(0,0,CS,CS); pass(cm,rt); if(++tile===total){ tile=0; du.uC0.value=du.uC1.value||rt.texture; du.uC1.value=rt.texture; ci=(ci+1)%3; } } du.uMix.value=tile/total; if(snap)du.uMix.value=1;
      // image based lighting, one cube face per frame
      if(snap){ for(let i=0;i<6;i++)drawFace(i); filter(); face=99; } else if(face<6)drawFace(face++); else if(face===6){ filter(); face++; envT=0; } else { envT+=Math.max(dt,.016); const sig=(alt*2|0)+'|'+(w.cov*12|0)+(w.dust*6|0)+(ground[0]*14|0); if((sig!==lastSig&&envT>(hi?.5:4))||envT>25){ lastSig=sig; face=0; } }
      // exposure: a camera that adapts most, not all, of the way
      const E=down+lum(irr); const target=clamp(1.72*Math.pow(3.9/Math.max(E,1e-3),.58),1.1,lerp(8.5,5.6,night))*(1+.35*thick)*(1-.24*sat((lum(ground)-.35)*2.5)*(1-night)); if(!exp||snap)exp=target; exp+=(target-exp)*(1-Math.exp(-Math.max(dt,state.photo?.05:0)*1.2)); api.exposure=exp; renderer.toneMappingExposure=exp;
      // shadow frustum follows the truck, biased toward where the camera looks, snapped to texels in light space
      f.set(0,0,-1).applyQuaternion(camera.quaternion); f.y=0; f.normalize(); ctr.copy(truck).addScaledVector(f,S*.42); right.set(0,1,0).cross(L).normalize(); upv.copy(L).cross(right); const tx=2*S/q.shadow, a=Math.round(ctr.dot(right)/tx)*tx,b=Math.round(ctr.dot(upv)/tx)*tx,z=ctr.dot(L); ctr.copy(right).multiplyScalar(a).addScaledVector(upv,b).addScaledVector(L,z); sun.target.position.copy(ctr); sun.position.copy(ctr).addScaledVector(L,420); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
      dome.position.set(0,0,0); } };
  return api; }
