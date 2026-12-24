// World team shared code: fog + tone-map shader chunks (installed once at import), texture-array loader, 3D noise, placement probe.
import * as THREE from 'three';
import { hash2 } from './noise.js';

// ---------------------------------------------------------------- shared uniform values
// Plain {x,y,z,w} objects: UniformsUtils.clone() copies them by reference, so every material in the scene sees one live value.
export const FOG = {
  sun:   { x:.5, y:.4, z:.6, w:.0004 },   // xyz: direction to the light, w: haze density per metre at base height
  glow:  { x:.2, y:.15, z:.1, w:.0022 },  // rgb: sun in-scatter colour, w: haze height falloff (1/m)
  low:   { x:0, y:0, z:.12, w:1 },        // x: base height, y: ground-fog density, z: ground-fog falloff, w: max opacity
};
export const LIT = {                       // image-based ambient for the cheap (Lambert) vegetation materials, kept in step with scene.environment
  up:   { value:new THREE.Color(.5,.6,.8) }, down:{ value:new THREE.Color(.1,.09,.07) }, side:{ value:new THREE.Color(.1,.08,.05) },   // side = extra from the sunward horizon
};

// ---------------------------------------------------------------- filmic curve
// AgX (Troy Sobotka; polynomial fit as used by Blender/Filament/three) with some contrast and chroma restored. In: linear scene, out: linear display.
export const TONEMAP = /* glsl */`
vec3 drTonemap(vec3 c){
  const mat3 I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
  const mat3 O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
  c=I*max(c,0.); c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);
  vec3 a=c*c, b=a*a; c=15.5*b*a-40.14*b*c+31.96*b-6.868*a*c+.4298*a+.1191*c-.00232;
  float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(1.34)); c=max(l+(c-l)*1.0,0.); l=dot(c,vec3(.2126,.7152,.0722)); c=l+(c-l)*1.20;
  return pow(max(O*c,0.),vec3(2.2)); }`;

const FOG_PARS = /* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor; varying vec3 vFogV;
  #define vFogDepth (-vFogV.z)
  uniform vec4 uFogSun, uFogGlow, uFogLow;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
  // colour of an infinitely thick slab of air in world direction d
  vec3 drFogColor(vec3 d){ float m = max(dot(d,uFogSun.xyz),0.); float m2=m*m, m8=m2*m2; m8*=m8; return fogColor*(1.+.10*m2) + uFogGlow.rgb*(.26*m2+.62*m8); }
  float drSlab(float y0,float dy,float dist,float k){ float a=exp(-clamp(y0*k,-4.,40.)), t=clamp(dy*dist*k,-30.,30.); return dist*a*(abs(t)>1e-3?(1.-exp(-t))/t:1.); }
  vec3 drFog(vec3 c, vec3 v){ float dist=length(v); vec3 d=(v*mat3(viewMatrix))/max(dist,1e-3); float y0=cameraPosition.y-uFogLow.x;
    float tau=uFogSun.w*drSlab(y0,d.y,dist,uFogGlow.w)*dist/(dist+420.), g=uFogLow.y*drSlab(y0,d.y,dist,uFogLow.z)*dist/(dist+70.);
    vec3 f=(1.-exp(-tau*vec3(.78,1.,1.32)-g))*uFogLow.w; return mix(c,drFogColor(d),f); }
#endif`;

(function installChunks(){
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFogV;\n#endif`;
  C.fog_vertex = `#ifdef USE_FOG\n vFogV = mvPosition.xyz;\n#endif`;
  C.fog_pars_fragment = FOG_PARS;
  // Fog must be mixed in before tone mapping; fog_fragment only does work for materials that never include tonemapping_fragment.
  const apply = `#if defined(USE_FOG) && !defined(DR_FOGGED)\n #define DR_FOGGED\n gl_FragColor.rgb = drFog(gl_FragColor.rgb, vFogV);\n#endif\n`;
  C.tonemapping_fragment = apply + C.tonemapping_fragment;
  C.fog_fragment = apply;
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', TONEMAP + '\nvec3 CustomToneMapping( vec3 color ) { return drTonemap(color*toneMappingExposure); }');
  // soft fade at the edge of the single shadow map instead of a hard box
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/return mix\( 1\.0, shadow, shadowIntensity \);/, `{ vec2 drE=abs(shadowCoord.xy-.5); shadow=mix(shadow,1.,smoothstep(.40,.495,max(drE.x,drE.y))); }\n\t\treturn mix( 1.0, shadow, shadowIntensity );`);
  const add = u => { u.uFogSun={value:FOG.sun}; u.uFogGlow={value:FOG.glow}; u.uFogLow={value:FOG.low}; };
  add(THREE.UniformsLib.fog); for (const k in THREE.ShaderLib) if (THREE.ShaderLib[k].uniforms?.fogColor) add(THREE.ShaderLib[k].uniforms);
})();

// ---------------------------------------------------------------- textures
// Load a webp whose square layers are stacked vertically into a mip-mapped DataArrayTexture (repeat wrapped).
export async function arrayTexture(assets,name,layers,size,{srgb=false,aniso=4}={}){ const im=await assets.image(name),src=im.width, c=new OffscreenCanvas(size,size),x=c.getContext('2d',{willReadFrequently:true}),d=new Uint8Array(size*size*4*layers); x.imageSmoothingQuality='high';
  for(let i=0;i<layers;i++){ x.globalCompositeOperation='copy'; x.drawImage(im,0,i*src,src,src,0,0,size,size); d.set(x.getImageData(0,0,size,size).data,i*size*size*4); }
  const t=new THREE.DataArrayTexture(d,size,size,layers); t.format=THREE.RGBAFormat; t.type=THREE.UnsignedByteType; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=aniso; if(srgb)t.colorSpace=THREE.SRGBColorSpace; t.needsUpdate=true; t.onUpdate=()=>{ t.image.data=null; t.onUpdate=null; }; return t; }

// Same, assembled from separate ground-scan files
export async function layerArray(assets,ids,kind,size,srgb,aniso){ const d=new Uint8Array(size*size*4*ids.length); await Promise.all(ids.map(async(id,i)=>d.set((await assets.pixels(`ground/${String(id).padStart(2,'0')}_${kind}.webp`,size)).data,i*size*size*4))); const t=new THREE.DataArrayTexture(d,size,size,ids.length); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=aniso; if(srgb)t.colorSpace=THREE.SRGBColorSpace; t.needsUpdate=true; return t; }

// Long-range terrain shadow (baked by terrain.js into uniforms.uTerrainSun) multiplied into the directional light of a patched material. pos = world position expression in the vertex shader.
const WHITE=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1); WHITE.needsUpdate=true;
export function SUNFIX(s,U,pos){ s.uniforms.uTSun=U.uTerrainSun||{value:WHITE}; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform sampler2D uTSun; varying float vSunV;').replace('#include <fog_vertex>',`#include <fog_vertex>\n vSunV=texture2D(uTSun,((${pos}).xz+1025.)/2048.).r;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSunV;').replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=vSunV;')); }

// ---------------------------------------------------------------- noise
export function noise3(x,y,z,s=0){ const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z); let u=x-i,v=y-j,w=z-k; u=u*u*(3-2*u); v=v*v*(3-2*v); w=w*w*(3-2*w); const h=(a,b,c)=>hash2(a+c*57,b-c*131,s), l=(a,b,t)=>a+(b-a)*t;
  return l(l(l(h(i,j,k),h(i+1,j,k),u),l(h(i,j+1,k),h(i+1,j+1,k),u),v),l(l(h(i,j,k+1),h(i+1,j,k+1),u),l(h(i,j+1,k+1),h(i+1,j+1,k+1),u),v),w)*2-1; }
export function fbm3(x,y,z,o=4,s=0,g=.5){ let a=1,r=0,m=0; for(let i=0;i<o;i++){ r+=a*noise3(x,y,z,s+i); m+=a; a*=g; x=x*2.03+3.1; y=y*2.03-1.7; z=z*2.03+5.3; } return r/m; }

// ---------------------------------------------------------------- terrain probe with fallbacks (mock terrains lack some functions)
export function probe(t){ const o={h:0,nx:0,ny:1,nz:0,surf:2,water:-1e9}; return {
  h:(x,z)=>t.heightAt(x,z),
  slope:(x,z)=>t.slopeAt?(t.world?Math.tan(Math.min(1.5,t.slopeAt(x,z))):t.slopeAt(x,z)):(t.sample(x,z,o),Math.sqrt(1-o.ny*o.ny)/Math.max(.05,o.ny)),
  normal(x,z,out){ const e=.6; out.set(t.heightAt(x-e,z)-t.heightAt(x+e,z),2*e,t.heightAt(x,z-e)-t.heightAt(x,z+e)).normalize(); return out; },
  water:(x,z)=>t.waterAt?t.waterAt(x,z):-1e9, trail:(x,z)=>t.trailAt?t.trailAt(x,z):0,
  biome:(x,z,a)=>t.biomeWeights(x,z,a), layers(x,z,a){ a.fill(0); t.layerWeightsAt?.(x,z,a); let m=0; for(let i=0;i<12;i++)m+=a[i]; if(!(m>0)){ t.sample(x,z,o); a[o.surf]=1; } return a; } }; }

export const IGN = /* glsl */`float drIGN(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
