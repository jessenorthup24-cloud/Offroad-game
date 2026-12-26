// Truck materials. One weathering model (mud / dust / rain / wear) is shared by every surface through onBeforeCompile patches of
// MeshStandard/MeshPhysicalMaterial, so sun, shadows, IBL and fog stay stock three.js.
import * as THREE from 'three'; import { SSR, ssrUniforms } from './pc-look.js';
import { NBONE } from './truck-parts.js';

// --- vertex: rigid bones + stretch blending ------------------------------------------------------------------------------------
const VERT_PARS = /* glsl */`
attribute vec4 aCol; attribute vec4 aSur;
varying vec4 vCol; varying vec3 vSur; flat varying float vKM; varying vec3 vObj; varying vec3 vObN; varying vec2 vUvM; varying float vDent; float tkDn=0.;
#ifdef TK_INST
  attribute vec4 iA;   // spin, squash (m), air 0..1, mud 0..1
  attribute vec4 iB;   // down direction (y,z) in the un-spun wheel frame, wetness, scale of tyre width
  varying vec4 vInst;
  void tkSkin(inout vec3 p, inout vec3 n){
    float s=sin(iA.x), c=cos(iA.x); mat2 R=mat2(c,s,-s,c);
    #ifdef TK_TYRE
      float rr=length(p.yz), lug=aSur.z;
      if(lug<.05 && rr>.46){ p+=n*iA.w*.0115; }                       // packed grooves
      p.x*=iB.w;
    #endif
    p.yz=R*p.yz; n.yz=R*n.yz;
    #ifdef TK_TYRE
      float flatR=.510-iA.y, d=dot(p.yz,iB.xy), over=d-flatR; float an=max(dot(p.yz/rr,iB.xy),0.);
      if(over>-.03){ float o=over+.03; float q=o*o/(.12)*step(over,.03)+over*step(.03,over); p.yz-=iB.xy*q*.96; }   // flatten on the contact patch
      float side=smoothstep(.235,.30,rr)*(1.-smoothstep(.43,.50,rr)*.45), a2=an*an, a8=a2*a2*a2*a2*a2;
      float ang=atan(dot(p.yz,vec2(-iB.y,iB.x)),dot(p.yz,iB.xy));
      p.x+=sign(p.x)*side*a8*iA.y*(.62+.10*(1.-iA.z)*cos(ang*46.));    // sidewall bulge, wrinkles when aired down
      p.yz-=iB.xy*side*a8*iA.y*.25;
    #endif
  }
#else
  attribute vec4 aBon; uniform mat4 uBone[${NBONE}]; uniform vec4 uDent[16]; uniform int uDentN;   // dents: centre + radius, push + seed
  // crumpled metal: every dent pushes the skin in along the blow, folds it a little, and turns the normals with it
  void tkDent(inout vec3 p, inout vec3 n){ vec3 q=p, m=n; for(int i=0;i<uDentN;i++){ vec4 A=uDent[i*2], D=uDent[i*2+1]; vec3 d=q-A.xyz; float w=1.-dot(d,d)/(A.w*A.w); if(w<=0.)continue; float ph=dot(q,vec3(17.,23.,14.))+D.w, f=w*w*(1.+.22*sin(ph)); p+=D.xyz*f; tkDn+=length(D.xyz)*w*w; vec3 g=-4.*w*d/(A.w*A.w)*(1.+.22*sin(ph))+w*w*.22*cos(ph)*vec3(17.,23.,14.); m-=g*dot(D.xyz,n); } n=normalize(m); }
  void tkSkin(inout vec3 p, inout vec3 n){
    int a=int(aBon.x+.5), b=int(aBon.y+.5); if(uDentN>0&&a==0&&b==0)tkDent(p,n); vec3 n0=mat3(uBone[a])*n;
    if(a==b){ p=(uBone[a]*vec4(p,1.)).xyz; n=n0; return; }
    float w=aBon.z/255., r=aBon.w/2000.; vec3 c=p-n*r;                  // slide the centre line, keep the wire round
    n=normalize(mix(n0,mat3(uBone[b])*n,w)); p=mix((uBone[a]*vec4(c,1.)).xyz,(uBone[b]*vec4(c,1.)).xyz,w)+n*r;
  }
#endif
`;
const DEPTH_PARS = VERT_PARS.replace(/flat varying/g, 'varying').replace(/varying [^;]*;/g, '');

// --- fragment: weathering ---------------------------------------------------------------------------------------------------------
const FRAG_PARS = /* glsl */`
varying vec4 vCol; varying vec3 vSur; flat varying float vKM; varying vec3 vObj; varying vec3 vObN; varying vec2 vUvM; varying float vDent;
#ifdef TK_INST
 varying vec4 vInst;
#endif
uniform sampler2D uGrime, uMudN; uniform vec4 uMud;      // body mud, dust film, mud wetness, scratches/damage
uniform vec3 uMudCol, uDustCol, uPaint; uniform float uRain;
float tkKeep=0., tkMud=0., tkDust=0., tkWetF=0., tkBare=0., tkHgt=0., tkKind, tkMetal; vec3 tkAlb; float tkRough; vec2 tkNrm=vec2(0.); vec4 tkG;
// tangent frame from derivatives (no tangents needed)
vec3 tkPerturb(vec3 N, vec3 eye, vec2 uv, vec2 nxy, float h){
  vec3 q0=dFdx(eye), q1=dFdy(eye), a=cross(q1,N), b=cross(N,q0); vec2 s0=dFdx(uv), s1=dFdy(uv);
  vec3 T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float dt=max(dot(T,T),dot(B,B)), k=dt==0.?0.:inversesqrt(dt);
  float det=dot(q0,a); vec2 dh=clamp(vec2(dFdx(h),dFdy(h)),-.006,.006)*smoothstep(.15,.7,tkMud+tkKeep); vec3 g=sign(det)*(dh.x*a+dh.y*b);
  vec3 M=normalize(max(abs(det),1e-9)*N-g); return normalize(M+(T*nxy.x+B*nxy.y)*k);
}
// amount = local mud load 0..1.3 , up = object-space normal.y
void tkWeather(float amount, float up, vec2 uv){
  tkG=texture2D(uGrime,uv*.92);
  #ifdef TK_LOW
    vec4 g2=tkG;
  #else
    vec4 g2=texture2D(uGrime,uv*.23+.37);
  #endif
  float clump=tkG.b*.62+g2.b*.38, order=min(tkG.r,g2.r*1.15);
  float spat=smoothstep(-.02,.05,amount*1.18-order-.04);
  float thick=smoothstep(.0,.16,amount*1.30-.16-clump*.98);
  float smear=smoothstep(.25,.9,amount+(g2.g-.5)*.8)*.62;               // thin film between the lumps
  tkMud=clamp(max(max(spat*(.80+.2*clump),thick),smear),0.,1.);
  tkHgt=thick*(.0018+.0052*clump)+spat*.0011;
  tkWetF=uMud.z*(.45+.55*smoothstep(.35,.7,clump+thick*.2));
  float bodyD=(.24+.60*smoothstep(.15,.95,up)+.30*smoothstep(1.1,-.2,vObj.y));
  tkDust=clamp(uMud.y*bodyD*(.45+1.05*tkG.g*g2.g*2.4),0.,.92)*(1.-uRain*.7);
}
void tkApply(){
  vec3 dry=mix(uMudCol,vec3(dot(uMudCol,vec3(.333))),.16)*1.75+.012, wetc=uMudCol*.62;
  float var=.72+.56*tkG.g; vec3 mc=mix(dry,wetc,clamp(tkWetF*1.15,0.,1.))*var;
  tkAlb=mix(tkAlb,uDustCol*(.8+.4*tkG.g),tkDust); tkRough=mix(tkRough,.93,tkDust); tkMetal*=1.-tkDust;
  tkAlb=mix(tkAlb,mc,tkMud); tkRough=mix(tkRough,mix(.94,.20+.25*tkG.b,tkWetF),tkMud); tkMetal*=1.-tkMud;
  float rw=uRain*(1.-.5*tkMud); tkAlb*=1.-.28*rw; tkRough=mix(tkRough,max(.12,tkRough*.45),rw*.8);
}
`;
const NORMAL_APPLY = /* glsl */`
  vec3 nonPerturbedNormal2=normal; normal=tkPerturb(normal,-vViewPosition,tkUv,tkNrm,tkHgt);
`;
// indirect light is occluded by the baked cavity AO, and direct light a little (deep recesses)
const AO = /* glsl */`
  float tkAO=clamp(vCol.a,0.,1.); float tkAO2=mix(1.,tkAO,.92); reflectedLight.indirectDiffuse*=tkAO2; reflectedLight.directDiffuse*=mix(1.,tkAO,.30);
  float tkNV=saturate(dot(geometryNormal,geometryViewDir)); float tkSO=saturate(pow(tkNV+tkAO,exp2(-16.*tkRough-1.))-1.+tkAO); reflectedLight.indirectSpecular*=tkSO; reflectedLight.directSpecular*=mix(1.,tkSO,.5);
  #ifdef USE_CLEARCOAT
    clearcoatSpecularIndirect*=tkSO*mix(.4,1.,tkAO);
  #endif
`;

// surface bodies: fill tkAlb / tkRough / tkMetal, call weathering
const SURF_COMMON = /* glsl */`
  float km=floor(vKM*255.+.5); tkKind=floor(km/32.+.001); tkMetal=(km-tkKind*32.)/31.; tkAlb=pow(max(vCol.rgb,vec3(0.)),vec3(2.2)); tkRough=vSur.x; vec2 tkUv=vUvM;
`;
const SURF_OPAQUE = SURF_COMMON + /* glsl */`
  if(tkKind>4.5&&tkKind<5.5) tkAlb=uPaint;
  float expo=vSur.y;
  #ifdef TK_INST
    float amt=vInst.x*(expo*1.1); tkWeather(amt,-.2,tkUv);
  #else
    tkWeather(uMud.x*expo*1.25,vObN.y,tkUv); tkDust*=step(.004,expo);
  #endif
  #ifndef TK_LOW
    float sc=tkKind<1.5?0.:tkKind<2.5?7.:tkKind<3.5?3.2:tkKind<4.5?5.:0.; if(sc>0.){ vec3 dn=texture2D(uMudN,tkUv*sc).xyz; tkNrm=(dn.xy-.503)*(tkKind>2.5&&tkKind<3.5?.34:.20); tkRough+=(dn.z-.5)*.10; }
    if(tkKind>6.5){ vec2 bu=tkUv*vec2(2.6,.42); vec4 b=texture2D(uGrime,bu); vec3 bn=texture2D(uMudN,bu*1.3).xyz; float fis=smoothstep(.62,.30,b.b); tkNrm=(bn.xy-.503)*1.5; tkAlb*=(.55+.9*b.g)*(1.-.62*fis); tkRough=.95; }
    if(tkKind>.5&&tkKind<1.5){ vec2 w=tkUv*1500.; float f=1.-smoothstep(.6,1.8,fwidth(w.x)+fwidth(w.y)); tkAlb*=1.-.22*f*(.5+.5*sin(w.x)*sin(w.y)); tkAlb*=.86+.3*tkG.g; }
  #endif
  // worn edges: chips to primer / bare steel, rust creeping in on castings
  float wr=smoothstep(.62,.80,vSur.z*(.42+.34*uMud.w)+tkG.g*.62-.05+(1.-tkG.b)*.10);
  #ifndef TK_INST
    { float dk=smoothstep(.012,.10,vDent); wr=max(wr,smoothstep(.42,.66,dk*.6+tkG.g*.55-.1)*step(.02,dk)*.9); }
  #endif
  tkBare=wr; if((tkMetal<.6||tkKind>2.5)&&tkKind<6.5){ tkAlb=mix(tkAlb,mix(vec3(.16,.155,.15),vec3(.115,.052,.024),smoothstep(.45,.62,tkG.g)),wr*.75); tkMetal=mix(tkMetal,.75,wr*.7); tkRough=mix(tkRough,.48,wr*.7); }
  if(tkKind>2.5&&tkKind<3.5) tkAlb=mix(tkAlb,tkAlb*vec3(1.35,.95,.70),smoothstep(.52,.75,tkG.g)*.5);
  tkApply(); tkNrm=mix(tkNrm,(texture2D(uMudN,tkUv*1.35).xy-.503)*.95,tkMud);
  diffuseColor.rgb=tkAlb;
`;
const SURF_PAINT = SURF_COMMON + /* glsl */`
  float isP=step(4.5,tkKind); tkAlb=mix(tkAlb,uPaint,isP);
  tkWeather(uMud.x*vSur.y*1.25,vObN.y,tkUv);
  vec3 dn=texture2D(uMudN,tkUv*.55).xyz; float dk=smoothstep(.012,.10,vDent); tkNrm=(dn.xy-.503)*(.010+.10*max(0.,uMud.w-.5)+.55*dk);      // stamping waviness; dents with damage
  float fade=.90+.22*texture2D(uGrime,vUvM*.11).g; tkAlb*=fade;                                   // sun-chalked, uneven film
  float scr=smoothstep(.60,.86,tkG.g+.10*uMud.w)*(.35+.65*uMud.w); tkAlb=mix(tkAlb,tkAlb*1.5+.025,scr*.5);
  float wr=smoothstep(.66,.78,vSur.z*(.36+.42*uMud.w)+tkG.g*.62-.02+(1.-tkG.b)*.09), rust=smoothstep(.72,.86,vSur.z*(.36+.42*uMud.w)+tkG.g*.62-.02+(1.-tkG.b)*.09);
  { float raw=smoothstep(.40,.62,dk*.62+tkG.g*.55+(1.-tkG.b)*.12-.12)*step(.02,dk); wr=max(wr,raw); rust*=1.-raw*.6; tkAlb*=1.-.22*dk; tkMetal=max(tkMetal,raw*.55); tkBare=raw; }          // paint cracked off the folds
  tkAlb=mix(tkAlb,mix(vec3(.20,.19,.175),vec3(.125,.12,.115)*(.6+.8*tkG.b),tkBare),wr*.85); tkAlb=mix(tkAlb,vec3(.13,.055,.026),rust*.8); tkRough=mix(tkRough,.62,wr);
  tkApply(); tkNrm=mix(tkNrm,(texture2D(uMudN,tkUv*1.35).xy-.503)*.95,tkMud);
  float tkClear=(1.-tkMud)*(1.-.88*tkDust)*(1.-wr)*(1.-.45*scr), tkClearR=clamp(.10+.22*tkG.g*tkG.g+.45*tkDust-.10*uRain,.05,1.);
  diffuseColor.rgb=tkAlb;
`;
const SURF_TYRE = SURF_COMMON + /* glsl */`
  float lug=vSur.z, isLug=step(3.5,vUvM.x), rad=length(vObj.yz); tkUv=vec2(atan(vObj.y,vObj.z)*rad+vObj.x*.4,rad+vObj.x);
  float mudA=vInst.x; tkWeather(clamp(mudA*(rad>.455?.80:.72+.35*smoothstep(.25,.45,rad)),0.,1.2),0.,vec2(vUvM.x*.75+vObj.x*isLug*2.,rad*1.0+vObj.x*isLug*3.)); tkDust*=.75;
  float groove=smoothstep(lug-.18,lug+.22,mudA*1.12-.06+(tkG.b-.5)*.45)*step(.462,rad); tkMud=mix(tkMud*(isLug>.5?mix(1.,.45,smoothstep(.85,1.,lug)):1.),1.,groove*step(.08,mudA)); tkHgt=mix(tkHgt,.004*tkG.b,groove);
  tkAlb=vec3(.0165,.0162,.0158)*(.8+.5*tkG.g); tkRough=.86; tkMetal=0.; vec2 nuv=vUvM;
  if(isLug<.5&&vUvM.y<1.){ vec3 t=texture2D(uTyre,vec2(vUvM.x,1.-vUvM.y)).xyz; float k=1.-smoothstep(.93,1.,vUvM.y); tkNrm=(t.xy-.502)*2.1*k*(1.-.75*tkMud); tkAlb*=.85+.6*smoothstep(.40,.75,t.z)*k; tkRough=mix(.88,.70,smoothstep(.45,.75,t.z)*k); tkMud*=1.-.45*smoothstep(.5,.78,t.z)*k*(1.-smoothstep(.7,1.1,mudA)); }
  else if(isLug>.5&&lug>.9){ vec2 q=vec2(fract(vUvM.x*3.),vUvM.y); float z=abs(fract(vUvM.x*9.)-.5)*.10; float l=min(abs(q.y-.36-z+.02),abs(q.y-.66-z+.02)); float s=1.-smoothstep(.012,.03,l); tkAlb*=1.-.8*s; tkHgt-=.0015*s; tkKeep=1.; tkRough=.78; tkAlb*=1.25; }
  tkAlb=mix(tkAlb,uDustCol,.10+.10*tkG.g);                                                          // rubber in the wild is never black
  tkWetF=max(vInst.y*(.5+.5*tkG.b),tkWetF*.4); float rk=vInst.y*.75; tkRough=mix(tkRough,.32,rk*(1.-tkMud)); tkApply(); tkNrm=mix(tkNrm,(texture2D(uMudN,vUvM*vec2(.75,isLug>.5?.2:.23)*1.8).xy-.503)*.9,tkMud*.9);
  diffuseColor.rgb=tkAlb;
`;
const SURF_LAMP = SURF_COMMON + /* glsl */`
  int gi=int(floor((km+.5)/16.)); float lb=vObj.z<0.&&gi<10?(vObj.x<0.?uLampOK.x:uLampOK.y):1.; vec2 pu=vUvM*330.; float fw=1.-smoothstep(.8,2.2,fwidth(pu.x)+fwidth(pu.y)); tkNrm=vec2(sin(pu.x),sin(pu.y))*.28*fw*step(5.5,float(gi));
  tkWeather(uMud.x*vSur.y*.9,0.,tkUv); vec3 em=uLamp[gi]*lb; tkAlb*=mix(.25,1.,lb); float cell=mix(1.,.55+.75*(.5+.5*sin(pu.x))*(.5+.5*sin(pu.y)),fw); totalEmissiveRadiance+=em*cell*(1.-.85*tkMud)*(1.-.4*tkDust);
  tkMetal=0.; tkApply(); diffuseColor.rgb=tkAlb;
`;
const SURF_GLASS = SURF_COMMON + /* glsl */`
  tkMetal=0.; float up2=.35; tkWeather(uMud.x*vSur.y*1.05,up2,vec2(vObj.z+vObj.x,vObj.y)); tkDust=clamp(tkDust*1.05,0.,.85); 
  if(tkKind>1.5){ // swept arcs of the two wipers stay clean, with a dirty rim where the blades turn
    float cl=0.; for(int i=0;i<2;i++){ vec2 d=vec2(vObj.x-(i==0?uWip.x:uWip.y),(vObj.y-uWip.z)*1.05); float r=length(d), a=atan(d.y,d.x); float m=smoothstep(.05,.075,r)*(1.-smoothstep(uWip.w-.015,uWip.w+.005,r))*smoothstep(.02,.06,a)*(1.-smoothstep(uWipS,uWipS+.05,a)); cl=max(cl,m*(.93+.07*sin(r*260.))); }
    tkMud*=1.-.97*cl; tkDust*=1.-.86*cl; tkHgt*=1.-cl; }
  tkApply(); float tkA=max(tkMud*.98,mix(.0,.75,tkDust));
  if(uCrack.w>.02&&tkKind>1.5){ // star cracks running out from the blow
    vec2 d=vec2(vObj.x-uCrack.x,(vObj.y-uCrack.y)*1.25); float r=length(d)+1e-3, a=atan(d.y,d.x)/6.2832+.5, j=.16*sin(r*9.+floor(a*9.)*2.4)+.07*sin(r*31.+floor(a*17.)*4.1), R=.18+1.5*uCrack.w, px=length(fwidth(vObj.xy))*.5+.0005;
    float s1=abs(fract(a*9.+j*.9*r+.31*sin(floor(a*9.)*5.))-.5)/9.*6.2832*r, s2=abs(fract(a*17.+j*1.6*r+.2)-.5)/17.*6.2832*r, rg=abs(fract(r*7.+j+floor(a*9.)*.37)-.5)/7.;
    float c=max((1.-smoothstep(px*.5,px*1.6,s1))*smoothstep(R,R*.55,r),max((1.-smoothstep(px*.4,px*1.3,s2))*smoothstep(R*.45,R*.2,r),(1.-smoothstep(px*.4,px*1.3,rg))*smoothstep(R*.42,R*.15,r)*.8)); c=max(c,.55*smoothstep(.05,.0,r)); tkAlb=mix(tkAlb,vec3(.55,.60,.62),c); tkA=max(tkA,c*.62); }
  diffuseColor.rgb=tkAlb;
`;

const VSET = /* glsl */`
  vDent=tkDn; vCol=aCol; vSur=aSur.xyz; vKM=aSur.w; vObj=position; vObN=normal; vUvM=uv;
  #ifdef TK_INST
    vInst=vec4(iA.w,iB.z,iA.z,0.);
  #endif
`;

export function createTruckMaterials(tex, q, uRain) {
  const low = q.name === 'low';
  const U = {
    uGrime: { value: tex.grime }, uWip: { value: new THREE.Vector4(-.50, .18, .868, .56) }, uWipS: { value: 1.92 }, uMudN: { value: tex.mudn }, uTyre: { value: tex.tyre }, uMud: { value: new THREE.Vector4(0, .12, 0, .25) }, uMudCol: { value: new THREE.Color(.08, .05, .028) }, uDustCol: { value: new THREE.Color(.30, .235, .165) },
    uPaint: { value: new THREE.Color('#716a4a') }, uRain, uBone: { value: Array.from({ length: NBONE }, () => new THREE.Matrix4()) }, uLamp: { value: Array.from({ length: 16 }, () => new THREE.Color(0, 0, 0)) }, uTint: { value: .30 }, uDent: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uDentN: { value: 0 }, uLampOK: { value: new THREE.Vector2(1, 1) }, uCrack: { value: new THREE.Vector4(0, 1, 0, 0) },
  };
  const patch = (m, surf, defs = {}) => {
    m.defines = { ...(m.defines || {}), ...defs, ...(low ? { TK_LOW: 1 } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal; vec3 tkP=position; tkSkin(tkP,objectNormal);' + VSET).replace('#include <begin_vertex>', 'vec3 transformed=tkP;');
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS + (defs.TK_TYRE ? 'uniform sampler2D uTyre;\n' : '') + (defs.TK_LAMP ? 'uniform vec3 uLamp[16]; uniform vec2 uLampOK;\n' : '') + (defs.TK_GLASS ? 'uniform float uTint, uWipS; uniform vec4 uWip, uCrack;\n' : ''))
        .replace('#include <map_fragment>', surf).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(tkRough,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(tkMetal,0.,1.);')
        .replace('#include <normal_fragment_maps>', NORMAL_APPLY).replace('#include <aomap_fragment>', AO);
      if (defs.TK_PAINT && !low) f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=tkClear; material.clearcoatRoughness=clamp(tkClearR,.0525,1.);');
      if (defs.TK_GLASS) f = f.replace('#include <opaque_fragment>', 'float gF=pow(max(1.-tkNV,0.),4.); float gA=clamp(mix(uTint+.35*gF,1.,tkA),0.,1.); gl_FragColor=vec4(totalDiffuse*gA*mix(.55,1.,tkA)+totalSpecular*(1.-.9*tkA),gA);').replace('#include <premultiplied_alpha_fragment>', '');
      if (q.pc > 1 && (defs.TK_PAINT || defs.TK_GLASS)) { ssrUniforms(s); f = f.replace('#include <common>', '#include <common>\n' + SSR).replace(AO, AO + `{ vec3 wV=normalize(vViewPosition*mat3(viewMatrix)), wP=cameraPosition-vViewPosition*mat3(viewMatrix), wN=normalize(geometryNormal*mat3(viewMatrix)), R=reflect(-wV,wN); vec4 sr=drSSR(wP+wN*.05,R,.25,140.); float sF=drFr(dot(wV,wN)); ${defs.TK_PAINT ? 'clearcoatSpecularIndirect=mix(clearcoatSpecularIndirect,sr.rgb*sF*tkSO,sr.a*smoothstep(.42,.12,tkClearR));' : 'reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,sr.rgb*sF,sr.a*smoothstep(.4,.1,tkRough));'} }`); }
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'truck' + (q.pc || 0) + JSON.stringify(m.defines); return m;
  };
  const depth = defs => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.defines = { ...defs }; m.onBeforeCompile = s => { s.uniforms.uBone = U.uBone; s.uniforms.uDent = U.uDent; s.uniforms.uDentN = U.uDentN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DEPTH_PARS).replace('#include <begin_vertex>', 'vec3 transformed=position; vec3 tkN=normal; tkSkin(transformed,tkN);'); }; m.customProgramCacheKey = () => 'truckD' + JSON.stringify(defs); return m; };
  const paintC = low ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
  return {
    U,
    paint: patch(new paintC(low ? {} : { clearcoat: 1, clearcoatRoughness: .1 }), low ? SURF_PAINT + 'tkRough=mix(tkRough,.22,tkClear*.6);' : SURF_PAINT, { TK_PAINT: 1 }),
    opaque: patch(new THREE.MeshStandardMaterial(), SURF_OPAQUE),
    wheel: patch(new THREE.MeshStandardMaterial(), SURF_OPAQUE, { TK_INST: 1 }),
    tyre: patch(new THREE.MeshStandardMaterial(), SURF_TYRE, { TK_INST: 1, TK_TYRE: 1 }),
    lamp: patch(new THREE.MeshStandardMaterial(), SURF_LAMP, { TK_LAMP: 1 }),
    glass: patch(new THREE.MeshStandardMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), SURF_GLASS, { TK_GLASS: 1 }),
    depthBone: depth({}), depthWheel: depth({ TK_INST: 1 }), depthTyre: depth({ TK_INST: 1, TK_TYRE: 1 }),
  };
}

// Printed atlas (dials, map screen, switch panel, number plate) drawn once on a canvas
export function dashAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#050505'; x.fillRect(0, 0, 1024, 512); x.textAlign = 'center'; x.textBaseline = 'middle';
  const dial = (cx, max, step, red, label) => { x.save(); x.translate(cx, 256); for (let i = 0; i <= max * 2; i++) { const v = i / 2, a = (-225 + 270 * v / max) * Math.PI / 180, big = i % 2 === 0; x.strokeStyle = v >= red ? '#c8371c' : '#d8d2bd'; x.lineWidth = big ? 5 : 2.5; x.beginPath(); x.moveTo(Math.cos(a) * 112, Math.sin(a) * 112); x.lineTo(Math.cos(a) * (big ? 92 : 100), Math.sin(a) * (big ? 92 : 100)); x.stroke(); if (big) { x.fillStyle = '#d8d2bd'; x.font = '600 22px sans-serif'; x.fillText(String(v * step), Math.cos(a) * 72, Math.sin(a) * 72); } } x.font = '500 15px sans-serif'; x.fillStyle = '#9d9a8c'; x.fillText(label, 0, 46); x.restore(); };
  dial(128, 5, 1, 4, 'x1000 r/min'); dial(384, 6, 20, 99, 'km/h');
  // topographic map screen (canvas y grows downwards; uv v .02-.52 -> lower half)
  const sx = 512, sy = 512 - .52 * 512, sw = 512, sh = .5 * 512; x.save(); x.beginPath(); x.rect(sx, sy, sw, sh); x.clip(); x.fillStyle = '#10150f'; x.fillRect(sx, sy, sw, sh); x.lineWidth = 1.6; for (let k = 0; k < 15; k++) { x.strokeStyle = k % 5 ? '#33452e' : '#557048'; x.beginPath(); for (let a = 0; a <= 6.3; a += .08) { const r = 14 + k * 21 + Math.sin(a * 3 + k * .24) * (6 + k * 1.6) + Math.sin(a * 5 + 1) * k * 1.2; x.lineTo(sx + 190 + Math.cos(a) * r * 1.35, sy + 120 + Math.sin(a) * r); } x.stroke(); } x.strokeStyle = '#c79a4a'; x.lineWidth = 4; x.setLineDash([10, 7]); x.beginPath(); x.moveTo(sx, sy + 220); x.bezierCurveTo(sx + 150, sy + 170, sx + 200, sy + 60, sx + 512, sy + 40); x.stroke(); x.setLineDash([]); x.fillStyle = '#e8e2cf'; x.beginPath(); x.moveTo(sx + 236, sy + 108); x.lineTo(sx + 250, sy + 140); x.lineTo(sx + 236, sy + 132); x.lineTo(sx + 222, sy + 140); x.fill(); x.fillStyle = 'rgba(5,7,5,.75)'; x.fillRect(sx, sy + sh - 34, sw, 34); x.fillStyle = '#cfd2bd'; x.font = '600 18px sans-serif'; x.fillText('N 61.42   ELEV 684 m   HDG 041', sx + 256, sy + sh - 16); x.restore();
  // switches
  const by = 512 - .78 * 512; x.font = '600 15px sans-serif'; ['DIFF F', 'DIFF R', 'LOW', 'WINCH', 'ROOF', 'AIR'].forEach((t, i) => { const bx = 526 + i * 83; x.fillStyle = '#17181a'; x.fillRect(bx, by + 10, 70, 90); x.fillStyle = '#b9b5a4'; x.fillText(t, bx + 35, by + 40); x.fillStyle = i < 2 ? '#c96f16' : '#58695c'; x.fillRect(bx + 20, by + 66, 30, 7); });
  x.fillStyle = '#c3c1b0'; x.fillRect(512, 512 - .98 * 512, 512, .18 * 512); x.strokeStyle = '#26282a'; x.lineWidth = 4; x.strokeRect(518, 512 - .98 * 512 + 6, 500, .18 * 512 - 12); x.fillStyle = '#1d1f22'; x.font = '700 62px sans-serif'; x.fillText('BDG 40-17', 768, 512 - .89 * 512 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Headlamp cookie: two hot spots, sharp low-beam cut-off that kicks up on the near side, faint vertical streaks
export function beamCookie() {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i / n - .5) * 2, v = (.5 - j / n) * 2; let l = 0; for (const o of [-.045, .045]) { const a = (u - o) / .16, b = (v + .085) / .075, a2 = (u - o) / .52, b2 = (v + .16) / .20, a3 = (u - o * 5) / .80, b3 = (v + .38) / .38; l += .26 * Math.exp(-a * a - b * b) + .22 * Math.exp(-a2 * a2 - b2 * b2) + .10 * Math.exp(-a3 * a3 - b3 * b3); } const cut = -.015 + Math.max(0, u - .02) * .20 - Math.max(0, u - .35) * .2, k = Math.min(1, Math.max(0, (cut + .03 - v) / .045)); l *= .04 + .96 * k; l *= .92 + .08 * Math.sin(u * 60) * Math.sin(u * 23 + 1); l *= Math.min(1, Math.max(0, (1 - Math.hypot(u, v)) * 5)); const s = Math.min(255, 255 * Math.pow(l, 1 / 2.2)), k4 = (j * n + i) * 4; d.data[k4] = s; d.data[k4 + 1] = s * .985; d.data[k4 + 2] = s * .95; d.data[k4 + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
