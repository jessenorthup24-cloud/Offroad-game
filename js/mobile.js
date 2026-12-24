// Shader economies for tile-based phone and tablet GPUs, installed once before any material compiles (low and medium tiers).
import * as THREE from 'three'; import { LIT } from './env-common.js';
const live={ uIrrU:{x:0,y:0,z:0}, uIrrD:{x:0,y:0,z:0}, uIrrS:{x:0,y:0,z:0}, uIrrL:{x:0,y:1,z:0} };   // plain objects are shared by reference between materials
export function syncLight(sunDir){ const c=(o,v)=>{ o.x=v.r;o.y=v.g;o.z=v.b; }; c(live.uIrrU,LIT.up.value); c(live.uIrrD,LIT.down.value); c(live.uIrrS,LIT.side.value); const l=1/Math.max(1e-3,Math.hypot(sunDir.x,sunDir.z)); live.uIrrL.x=sunDir.x*l; live.uIrrL.z=sunDir.z*l; }
export function installMobile(){ const C=THREE.ShaderChunk; const swap=(k,a,b)=>{ const n=C[k].replace(a,b); if(n===C[k])console.warn('mobile patch missed',k); C[k]=n; };
  // sun shadow: one bilinear 2x2 comparison instead of 9-17 reads
  swap('shadowmap_pars_fragment',/#if defined\( SHADOWMAP_TYPE_PCF \)[\s\S]*?\n\t\t#endif/,`vec2 dq=shadowCoord.xy*shadowMapSize-.5, df=fract(dq), db=(floor(dq)+.5)/shadowMapSize, dt=1./shadowMapSize;
      #ifdef DR_S1
      shadow=texture2DCompare(shadowMap,shadowCoord.xy,shadowCoord.z);
#else
      shadow=mix(mix(texture2DCompare(shadowMap,db,shadowCoord.z),texture2DCompare(shadowMap,db+vec2(dt.x,0.),shadowCoord.z),df.x),mix(texture2DCompare(shadowMap,db+vec2(0.,dt.y),shadowCoord.z),texture2DCompare(shadowMap,db+dt,shadowCoord.z),df.x),df.y);
#endif`);   // foliage (DR_S1) gets by with a single read
  // haze: worked out per vertex, only blended per pixel. Meshes are dense enough that the difference cannot be seen
  const body=C.fog_pars_fragment; C.fog_pars_vertex=body.replace('varying vec3 vFogV;','varying vec3 vFogT,vFogA;').replace('#define vFogDepth (-vFogV.z)','').replace('vec3 drFog(vec3 c, vec3 v){','void drFogV(vec3 v){').replace('return mix(c,drFogColor(d),f); }','vFogT=1.-f; vFogA=drFogColor(d)*f; }');
  C.fog_vertex='#ifdef USE_FOG\n drFogV(mvPosition.xyz);\n#endif'; C.fog_pars_fragment='#ifdef USE_FOG\n uniform vec3 fogColor; uniform vec4 uFogSun; varying vec3 vFogT,vFogA;\n#endif';
  for(const k of['tonemapping_fragment','fog_fragment'])swap(k,'drFog(gl_FragColor.rgb, vFogV)','gl_FragColor.rgb*vFogT+vFogA');
  // headlamp maths and its beam texture only run while the lamps are lit
  swap('lights_fragment_begin','SpotLight spotLight;','if( spotLights[ 0 ].color.r > 0. ){ SpotLight spotLight;'); swap('lights_fragment_begin',/#pragma unroll_loop_end\s*#endif\s*#if \( NUM_DIR_LIGHTS/,'#pragma unroll_loop_end\n\n\t}\n#endif\n\n#if ( NUM_DIR_LIGHTS');
  // sky light: analytic hemisphere; the filtered environment map is read only by glossy surfaces (paint, glass, water)
  swap('envmap_physical_pars_fragment','#ifdef USE_ENVMAP','#ifdef USE_ENVMAP\nuniform vec3 uIrrU,uIrrD,uIrrS,uIrrL;\nvec3 drHemi(vec3 w){ return mix(uIrrD,uIrrU,.5+.5*w.y)+uIrrS*max(0.,dot(w.xz,uIrrL.xz))*.6; }');
  swap('envmap_physical_pars_fragment',/vec4 envMapColor = textureCubeUV\( envMap, envMapRotation \* worldNormal, 1\.0 \);\s*return PI \* envMapColor\.rgb \* envMapIntensity;/,'return drHemi( worldNormal );');
  swap('envmap_physical_pars_fragment','vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );','if( roughness > .42 ) return drHemi( reflectVec ) * RECIPROCAL_PI;\n\t\t\tvec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );');
  for(const k of['standard','physical'])for(const n in live)THREE.ShaderLib[k].uniforms[n]={value:live[n]}; }
// The sky shader (clouds, cirrus, haze) is drawn at 40% size into its own target, then stretched behind the scene.
export class SkyProxy{ constructor(renderer,scene){ this.r=renderer; const d=this.dome=scene.getObjectByName('sky'); this.scene=new THREE.Scene(); const c=new THREE.Mesh(d.geometry,d.material); c.frustumCulled=false; this.scene.add(c); this.rt=null; this.size=new THREE.Vector2(); this.u={t:{value:null},px:{value:this.size}};
    d.material=new THREE.ShaderMaterial({name:'sky-proxy',vertexShader:d.material.vertexShader,fragmentShader:'uniform sampler2D t; uniform vec2 px; void main(){ gl_FragColor=vec4(texture2D(t,gl_FragCoord.xy/px).rgb,1.); }',uniforms:this.u,side:THREE.BackSide,depthWrite:false,toneMapped:false,fog:false}); }
  render(camera,w,h){ this.size.set(w,h); const a=Math.max(8,Math.round(w*.4)),b=Math.max(8,Math.round(h*.4)); if(!this.rt||this.rt.width!==a||this.rt.height!==b){ this.rt?.dispose(); this.rt=new THREE.WebGLRenderTarget(a,b,{depthBuffer:false,type:THREE.HalfFloatType,format:THREE.RGBFormat}); this.rt.texture.internalFormat='R11F_G11F_B10F'; this.u.t.value=this.rt.texture; } const r=this.r,s=r.shadowMap,o=s.autoUpdate,n=s.needsUpdate; s.autoUpdate=s.needsUpdate=false; r.setRenderTarget(this.rt); r.render(this.scene,camera); r.setRenderTarget(null); s.autoUpdate=o; s.needsUpdate=n; } }
