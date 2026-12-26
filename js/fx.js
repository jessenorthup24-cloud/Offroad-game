// Vehicle effects: clods, roost, dust, spray, wake foam, exhaust, steam, sparks, winch line, beam haze and the soft contact shade.
// Particles are fire-and-forget: the CPU writes a record into a ring buffer when one is born, the vertex shader integrates its whole flight.
// Draw calls: clods 1, sprites 1, contact shade 1, beam haze 1 (night/fog only), winch line 2 (only while hooked up).
import * as THREE from 'three'; import { SSR, PC } from './pc-look.js';
import { TRUCK, LAYER } from './config.js';
import { clamp, smooth, mulberry } from './noise.js';
import { SURF_TINT } from './truck-tint.js';
import { Geo } from './truck-geo.js';
import { M } from './truck-parts.js';
import { hook } from './truck-body.js';

const STRIDE = 20; // P(xyz,birth) V(xyz,life) C(rgb,size) G(groundY|landT, gravity, drag, seed) K(tile,growth,alpha,wind)
const ATTR = ['aP', 'aV', 'aC', 'aG', 'aK'];
export const TILE = { PUFF: 0, DROPS: 4, SLURRY: 5, STREAK: 6, FOAM: 7 };

class Pool {
  constructor(geo, mat, n) {
    this.n = n; this.i = 0; this.live = 0; this.data = new Float32Array(n * STRIDE); this.data.fill(-1e6); this.buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); ATTR.forEach((a, k) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(this.buf, 4, k * 4))); g.instanceCount = n;
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.lo = -1; this.cnt = 0; this.until = 0;
  }
  add(T, x, y, z, vx, vy, vz, life, c, k, size, gy, grav, drag, tile, grow, alpha, wind) {
    const d = this.data, o = this.i * STRIDE; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = T; d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = life; d[o + 8] = c.r * k; d[o + 9] = c.g * k; d[o + 10] = c.b * k; d[o + 11] = size; d[o + 12] = gy; d[o + 13] = grav; d[o + 14] = drag; d[o + 15] = Math.random(); d[o + 16] = tile; d[o + 17] = grow; d[o + 18] = alpha; d[o + 19] = wind;
    if (this.lo < 0) this.lo = this.i; this.cnt++; this.i = (this.i + 1) % this.n; this.until = Math.max(this.until, T + life);
  }
  flush(T) {
    this.mesh.visible = T < this.until; if (this.lo < 0) return; const b = this.buf; if (this.cnt >= this.n) b.addUpdateRange(0, this.n * STRIDE); else { const e = this.lo + this.cnt; b.addUpdateRange(this.lo * STRIDE, (Math.min(e, this.n) - this.lo) * STRIDE); if (e > this.n) b.addUpdateRange(0, (e - this.n) * STRIDE); } b.needsUpdate = true; this.lo = -1; this.cnt = 0;
  }
}

const MOTION = /* glsl */`
attribute vec4 aP,aV,aC,aG,aK; uniform float uT; uniform vec2 uWind;
`;
const LIGHT = /* glsl */`uniform vec3 uSunDir,uSunColor,uSkyColor;`;

export function createFX(ctx, ground, spec = TRUCK) {
  const { scene, q, assets, uniforms: U } = ctx, pk = q.particles, low = q.name === 'low', uT = { value: 0 }, base = { uT, uWind: U.uWind, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyColor: U.uSkyColor }, fogU = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
  const root = new THREE.Group(); root.name = 'truckFX'; scene.add(root);
  const mk = (vs, fs, u, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...fogU, ...base, ...u }, vertexShader: vs, fragmentShader: fs, fog: true, ...o });

  // ---- solid clods: lumpy ico shells that tumble, land, flatten and sink away
  const ico = new THREE.IcosahedronGeometry(1, 0), cg = new THREE.BufferGeometry(), r0 = mulberry(9), ip = ico.attributes.position, key = new Map(), cp = []; for (let i = 0; i < ip.count; i++) { const k = [ip.getX(i), ip.getY(i), ip.getZ(i)].map(v => v.toFixed(3)).join(); if (!key.has(k)) key.set(k, .62 + .62 * r0()); const s = key.get(k); cp.push(ip.getX(i) * s, ip.getY(i) * s * .72, ip.getZ(i) * s * 1.15); } cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.computeVertexNormals(); const cgn = cg.attributes.normal; { const acc = new Map(); for (let i = 0; i < ip.count; i++) { const k = [ip.getX(i), ip.getY(i), ip.getZ(i)].map(v => v.toFixed(3)).join(), a = acc.get(k) || [0, 0, 0]; a[0] += cgn.getX(i); a[1] += cgn.getY(i); a[2] += cgn.getZ(i); acc.set(k, a); } for (let i = 0; i < ip.count; i++) { const a = acc.get([ip.getX(i), ip.getY(i), ip.getZ(i)].map(v => v.toFixed(3)).join()), n = new THREE.Vector3(...a).normalize().lerp(new THREE.Vector3(cgn.getX(i), cgn.getY(i), cgn.getZ(i)), .2).normalize(); cgn.setXYZ(i, n.x, n.y, n.z); } }
  cg.setIndex(Array.from({ length: ip.count }, (_, i) => i));
  const clods = new Pool(cg, mk(/* glsl */`${MOTION} varying vec3 vN,vC,vW; varying float vWet;
    #include <common>
    #include <fog_pars_vertex>
    void main(){ float t=uT-aP.w; if(t<0.||t>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float tl=min(t,aG.x), land=smoothstep(0.,.05,t-aG.x), out_=1.-smoothstep(aV.w*.75,aV.w,t); vec3 c=aP.xyz+aV.xyz*tl; c.y-=.5*aG.y*tl*tl;
      float a=aG.w*6.28+tl*(4.+aG.w*14.)*aK.w, b=aG.w*40.+tl*(3.+fract(aG.w*7.)*9.)*aK.w; float ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b); mat3 R=mat3(ca,sa,0.,-sa,ca,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb);
      vec3 sh=vec3(.75+.6*fract(aG.w*17.),.32+.55*fract(aG.w*31.),.7+.7*fract(aG.w*53.)); vec3 p=R*(position*sh), n=R*normalize(normal/sh); out_*=smoothstep(.35,1.3,distance(c,cameraPosition)); float flatY=mix(1.,.34,land*aK.x); p.y*=flatY; p.xz*=mix(1.,1.45,land*aK.x); n.y/=max(flatY,.4);
      p=c+p*aC.w*out_; vN=normalize(n); vC=aC.rgb*(.65+.8*fract(aG.w*91.)); vWet=aK.z; vW=p; vec4 mvPosition=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`, /* glsl */`${LIGHT} varying vec3 vN,vC,vW; varying float vWet;
    #include <common>
    #include <fog_pars_fragment>
    void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW),H=normalize(V+uSunDir); float nl=saturate(dot(N,uSunDir)); float up=.62+.38*N.y;
      vec3 c=vC*(uSkyColor*up+uSunColor*RECIPROCAL_PI*nl); float f=.03+.5*pow(1.-saturate(dot(N,V)),5.); c+=vWet*(uSunColor*pow(saturate(dot(N,H)),50.)*nl*.16+uSkyColor*f*.45); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`, {}), Math.round(620 * pk) + 60); clods.mesh.name = 'fx_clods'; root.add(clods.mesh);

  // ---- lit sprites: dust, roost, slurry, spray, foam, smoke, sparks in one premultiplied draw
  const tex = new THREE.Texture(); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.flipY = false; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; let ready = false; assets.image('truck/fx.webp').then(i => { tex.image = i; tex.needsUpdate = true; ready = true; });
  const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
  const puffs = new Pool(quad, mk(/* glsl */`${MOTION} varying vec2 vU; varying vec4 vC; varying vec3 vR,vF,vD; varying vec4 vK; varying float vGd; ${q.pc>1?'varying vec4 vPv; uniform highp mat4 uPVP;':''}
    #include <common>
    #include <fog_pars_vertex>
    void main(){ float t=uT-aP.w; if(t<0.||t>aV.w){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float k=aG.z, ek=exp(-k*t), e=k>.01?(1.-ek)/k:t; vec3 p=aP.xyz+aV.xyz*e; float gt=k>.01?(t-e)/k:.5*t*t; p.y-=aG.y*gt; p.xz+=uWind*aK.w*(t-(1.-exp(-t*1.4))/1.4);
      float n=t/aV.w, s=aC.w*(1.+aK.y*sqrt(t))${q.pc>1?'*(aK.x>3.5&&aK.x<4.5?.55:1.)':''}; vec2 c=position.xy; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      if(aK.x>6.5){ X=vec3(1.,0.,0.); Y=vec3(0.,0.,-1.); }
      vec3 vel=aV.xyz*ek-vec3(0.,aG.y*(k>.01?(1.-ek)/k:t),0.); float a=aG.w*6.2832+(aG.w-.5)*1.1*t; float str=1.;
      if(aK.x>3.5&&aK.x<6.5){ vec2 sv=vec2(dot(vel,X),dot(vel,Y)); float l=length(sv); if(l>.3){ a=atan(sv.y,sv.x)-1.5708; str=1.+min(l*(aK.x>5.5?.22:.05),aK.x>5.5?9.:1.1); } }
      float ca=cos(a),sa=sin(a); vec2 q=c*vec2(1.,str); q=mat2(ca,sa,-sa,ca)*q; vec3 w=p+(X*q.x+Y*q.y)*s; if(aK.x<3.5) w.y=max(w.y,mix(w.y,aG.x+.02*s,.6));   // billows roll along the ground instead of cutting into it
      vR=X*ca+Y*sa; vF=-X*sa+Y*ca; float tile=floor(aK.x+.5); if(tile<.5) tile=floor(aG.w*3.99); if(tile>6.5&&fract(aG.w*13.)<.80) tile=5.; /* foam: mostly torn lace, now and then a ring */ vU=(c*.5+.5)*.96+.02; vU.y=1.-vU.y; vU=(vU+vec2(mod(tile,4.),floor(tile/4.)))*vec2(.25,.5);
      vC=vec4(aC.rgb,aK.z*(tile>6.5?.45:1.)*smoothstep(0.,aK.x<3.5?.10:.02,t)*pow(1.-n,aK.x<3.5?1.6:.7)); float cd=distance(w,cameraPosition); vK=vec4(n,aK.x,aK.x>3.5&&aK.x<4.5?smoothstep(.8,3.2,cd):smoothstep(.25,1.5,cd),aG.w); vD=normalize(w-cameraPosition); vGd=aK.x<3.5||aK.x>6.5?(aK.x>6.5?1.:smoothstep(-.1,.45*s+.05,w.y-aG.x)):smoothstep(-.12,.02,w.y-aG.x);
      ${q.pc>1?'vPv=uPVP*vec4(w,1.);':''} vec4 mvPosition=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`, /* glsl */`${LIGHT} uniform sampler2D uTex; varying vec2 vU; varying vec4 vC; varying vec3 vR,vF,vD; varying vec4 vK; varying float vGd; ${q.pc>1?'varying vec4 vPv; '+SSR:''}
    #include <common>
    #include <fog_pars_fragment>
    void main(){ vec3 tx=texture2D(uTex,vU).xyz; float puff=step(vK.y,3.5), er=vK.x*.42; float foam=step(6.5,vK.y), gloss=1.-step(.2,fract(vK.y)); float d=mix(tx.z,smoothstep(er,er+.60,tx.z*1.12),puff); d=mix(d,smoothstep(vK.x*.75,vK.x*.75+.5,tx.z),foam); float a=d*vC.a*vK.z*vGd; ${q.pc>1?'if(uPL.y>.5&&foam<.5){ float z=1./gl_FragCoord.w,bz=drPZ(vPv.xy/vPv.w*.5+.5); a*=puff>.5?smoothstep(.0,.55,bz-vPv.w)*.62:smoothstep(-.05,.06,bz-vPv.w); }':''} if(a<.004)discard;
      vec3 V=-normalize(vD), c;
      if(vK.y>5.5&&vK.y<6.5){ gl_FragColor=vec4(vC.rgb*a,0.); }                                                  // sparks: additive
      else { vec2 n2=(tx.xy-.502)*2.; vec3 N=normalize(vR*n2.x+vF*n2.y+V*sqrt(max(.05,1.-dot(n2,n2)))); float mu=saturate(dot(-V,uSunDir)); float nl=dot(N,uSunDir);
        float back=pow(mu,7.)*1.5+pow(mu,2.)*.25; if(puff<.5) back*=.30; float wrap=mix(saturate(nl),saturate(nl*.55+.45),puff); float thin=1.-.6*d;
        c=vC.rgb*(uSkyColor*(.78+.22*N.y)+uSunColor*RECIPROCAL_PI*(wrap*.85+back*thin));
        ${q.pc>1?'if(puff<.5)c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.72);':''}
        if(puff<.5){ vec3 H=normalize(V+uSunDir); float l=dot(vC.rgb,vec3(.35)); c+=gloss*(uSunColor*pow(saturate(dot(N,H)),40.)*(.02+.20*l)+${q.pc>1?'vec3(dot(uSkyColor,vec3(.3,.6,.1)))':'uSkyColor'}*(.012+.13*l)); }
        gl_FragColor=vec4(c,a); }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
      if(!(vK.y>5.5&&vK.y<6.5)) gl_FragColor.rgb*=gl_FragColor.a;
    }`, { uTex: { value: tex }, ...(q.pc > 1 ? PC : {}) }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }), Math.round(560 * pk) + 40); puffs.mesh.name = 'fx_sprites'; puffs.mesh.renderOrder = 8; root.add(puffs.mesh);

  // ---- contact shade: ground-hugging grid that multiplies in the ambient occlusion under the truck (sun shadows are the shadow map's job)
  const SX = low ? 8 : 12, SZ = low ? 14 : 22, sg = new THREE.PlaneGeometry(3.4, 6.2, SX, SZ).rotateX(-Math.PI / 2), sPos = sg.attributes.position, sRest = Float32Array.from(sPos.array); sPos.setUsage(THREE.DynamicDrawUsage); const uW = { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4()) }, uDim = { value: new THREE.Vector2(3.4, 6.2) }, uB2 = { value: new THREE.Vector2(.78, 2.05) }, uH = { value: 0 };
  const shade = new THREE.Mesh(sg, mk(/* glsl */`attribute vec2 aL; varying vec2 vL;
    #include <common>
    #include <fog_pars_vertex>
    void main(){ vL=aL; vec4 mvPosition=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`, /* glsl */`uniform vec4 uW[6]; uniform float uH; uniform vec2 uB2,uDim; varying vec2 vL;
    void main(){ vec2 q=abs(vL)-uB2; float d=length(max(q,0.))+min(max(q.x,q.y),0.); float o=.62*uH*(1.-smoothstep(-.75,.55,d)); float k=1.-o;
      for(int i=0;i<6;i++){ vec2 e=(vL-uW[i].xy)/vec2(.27,.40); k*=1.-.72*uW[i].z*exp(-dot(e,e)*1.1); } k=mix(1.,k,1.-smoothstep(.45,.62,length(vL/uDim))); gl_FragColor=vec4(vec3(k),1.); }`, { uW, uH, uB2, uDim }, { transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); sg.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(sPos.count * 2), 2)); for (let i = 0; i < sPos.count; i++) sg.attributes.aL.setXY(i, sRest[i * 3], sRest[i * 3 + 2]); shade.material.toneMapped = false; shade.frustumCulled = false; shade.renderOrder = 1; shade.name = 'fx_contact'; root.add(shade);

  // ---- beam haze
  let SPEC = spec; const bg = new THREE.BufferGeometry(), bp = [], bi = [], add = (x, y, z, r0, r1, len, dy, g) => { const o = bp.length / 7, n = 20, m = 7; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, t = j / m, tt = t * t * .7 + t * .3, r = r0 + (r1 - r0) * tt; bp.push(x + Math.cos(a) * r * (g ? 1.7 : 1.15), y + Math.sin(a) * r * .72 + dy * tt, z - len * tt, Math.cos(a), Math.sin(a), tt, g); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; bi.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } };
  const cones = () => { bp.length = bi.length = 0; for (const h of SPEC.headlights.slice(0, 2)) add(h[0], h[1], h[2] - .02, .085, 1.9, 11, -.7, 0); const rl = SPEC.roofLights[0] || [0, 1.76, -.55]; add(0, rl[1], rl[2] - .05, .28, 3.2, 12, -1.5, 1); uB2.value.set(SPEC.body.halfW - .17, (SPEC.body.rear - SPEC.body.front) / 2 - .2); const ib = new THREE.InterleavedBuffer(new Float32Array(bp), 7); bg.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); bg.setAttribute('aB', new THREE.InterleavedBufferAttribute(ib, 4, 3)); bg.setIndex(bi); }; cones();
  const uB = { value: new THREE.Vector2() }, haze = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: { uB, uT }, vertexShader: /* glsl */`attribute vec4 aB; varying vec4 vB; varying vec3 vN,vP,vW; void main(){ vB=aB; vN=normalMatrix*normalize(vec3(aB.xy,.12)); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vP=m.xyz; gl_Position=projectionMatrix*m; }`, fragmentShader: /* glsl */`uniform vec2 uB; uniform float uT; varying vec4 vB; varying vec3 vN,vP,vW; void main(){ float f=clamp(abs(dot(vN,vP))/max(length(vN)*length(vP),1e-4),1e-4,1.); float t=clamp(vB.z,0.,1.); float n=.75+.25*sin(vW.x*1.7+uT*.6)*sin(vW.z*1.3-uT*.4+vW.y*2.); float a=pow(max(f-.10,1e-4),2.4)*pow(max(1.-t,1e-4),2.4)*(.25+.75*smoothstep(0.,.22,t))*smoothstep(0.,.03,t)*mix(uB.x,uB.y,vB.w)*n*smoothstep(.3,2.,-vP.z); a=clamp(a*.8,0.,.3); gl_FragColor=vec4(vec3(1.,.95,.84)*a,0.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.a=0.; }`, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); haze.frustumCulled = false; haze.visible = false; haze.renderOrder = 9; haze.name = 'fx_beams'; root.add(haze);

  // ---- winch line: tube re-posed along a sagging curve, hook + tree strap at the far end
  const CN = low ? 20 : 36, CR = 6, wg = new THREE.BufferGeometry(), wPos = new Float32Array((CN + 1) * (CR + 1) * 3), wNor = new Float32Array(wPos.length), wIdx = []; for (let i = 0; i < CN; i++) for (let j = 0; j < CR; j++) { const a = i * (CR + 1) + j; wIdx.push(a, a + 1, a + CR + 2, a, a + CR + 2, a + CR + 1); } wg.setAttribute('position', new THREE.BufferAttribute(wPos, 3).setUsage(THREE.DynamicDrawUsage)); wg.setAttribute('normal', new THREE.BufferAttribute(wNor, 3).setUsage(THREE.DynamicDrawUsage)); wg.setIndex(wIdx);
  const line = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x6f6b60, roughness: .5, metalness: .7, side: THREE.DoubleSide })); line.frustumCulled = false; line.castShadow = true; line.visible = false; line.name = 'fx_winch'; root.add(line);
  const hk = new Geo(low ? .4 : 1); hook(hk, [0, 0, -.05], [Math.PI / 2, 0, 0], 1.25); hk.use(M.strap).tube([[-.17, 0, .42], [-.03, 0, .06], [0, 0, .035], [.03, 0, .06], [.17, 0, .42]], .016, { seg: 5, f: .05 }); const hg = hk.build(null, null); { const a = hg.attributes.aCol, c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = (a.array[i * 4 + j] / 255) ** 2.2; hg.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const k of ['aCol', 'aSur', 'aBon', 'uv']) hg.deleteAttribute(k); }
  const hookM = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .2 })); hookM.castShadow = true; hookM.visible = false; hookM.frustumCulled = false; hookM.name = 'fx_hook'; root.add(hookM);

  // ---- emission -------------------------------------------------------------------------------------------------------------------
  const V = () => new THREE.Vector3(), f = V(), r = V(), u = V(), o = V(), p = V(), wp = V(), wd = V(), A = V(), B = V(), D = V(), S1 = V(), S2 = V(), gs = { h: 0, firm: 0, nx: 0, ny: 1, nz: 0, surf: 2, mu: .8, wet: 0, water: -1e9, obj: null }, acc = new Float32Array(112), rnd = Math.random, R2 = (a = 1) => (rnd() - .5) * 2 * a;
  const WHITE = new THREE.Color(.80, .84, .86), SOOT = new THREE.Color(.035, .034, .033), STEAM = new THREE.Color(.75, .77, .79), HOT = new THREE.Color(9, 4.2, 1.1), FOAM = new THREE.Color(.62, .64, .60), tmp = new THREE.Color(), LEAF = new THREE.Color(.10, .075, .03);
  // number of particles due this frame for emitter slot k at `rate` per second
  const due = (k, rate, dt) => { acc[k] += rate * dt * pk; const n = acc[k] | 0; acc[k] -= n; return Math.min(n, 14); };
  const heightAt = (x, z) => ground?.terrain ? ground.terrain.heightAt(x, z) : 0;
  // clod with its landing time solved here so the shader can stop it on the ground
  function clod(x, y, z, vx, vy, vz, size, col, k, wet, splat, g = 9.81) { let tl = .5; for (let i = 0; i < 2; i++) { const h = heightAt(x + vx * tl, z + vz * tl) + size * .25, d = vy * vy + 2 * g * (y - h); tl = d > 0 ? (vy + Math.sqrt(d)) / g : .02; } clods.add(uT.value, x, y, z, vx, vy, vz, tl + .35 + rnd() * .9, col, k, size, tl, g, 0, splat, wet * .5, wet, 1); }
  const sprite = (tile, x, y, z, vx, vy, vz, life, col, k, size, gy, grav, drag, grow, alpha, wind) => puffs.add(uT.value, x, y, z, vx, vy, vz, life, col, k, size, gy, grav, drag, tile, grow, alpha, wind);

  function wheel(i, w, s, dt, rain) {
    if (!w.contact) return; const R = SPEC.tyreR, sgn = Math.sign(w.omega) || 1, vt = Math.abs(w.omega) * R, slip = Math.min(14, Math.abs(w.slip)), lat = Math.min(8, Math.abs(w.slipLat)), v = Math.abs(s.speed), T = SURF_TINT[w.surf] || SURF_TINT[2], L = w.surf, k = i * 8; ground.sample ? ground.sample(w.cx, w.cz, gs) : (gs.water = -1e9); const depth = gs.water - w.cy, gy = w.cy;
    // wheel heading and the direction its tread throws (rearwards when driving forward)
    const st = w.steer || 0, cs = Math.cos(st), sn = Math.sin(st); wd.set(f.x * cs + r.x * sn, f.y * cs + r.y * sn, f.z * cs + r.z * sn); const bx = -wd.x * sgn, bz = -wd.z * sgn;
    const outX = r.x * (i & 1 ? 1 : -1), outZ = r.z * (i & 1 ? 1 : -1), px = w.cx + bx * .30, pz = w.cz + bz * .30, py = w.cy + .10;
    if (depth > .04) return water(i, w, s, dt, depth, bx, bz, outX, outZ, vt, slip);
    const wet = Math.max(w.wet, rain * .7), thr = Math.min(9, .35 * vt + .55 * slip), act = Math.min(1, slip / 3.2), spin = Math.min(1, vt / 3), sink = Math.min(1, w.sink * 6), dirty = L === LAYER.MUD ? 1 : (L <= 2 || L === LAYER.DESERT || L === LAYER.GRAVEL) ? smooth(.35, .85, wet) * .8 : 0;
    const toss = (n, size0, size1, col, bright, wetK, splat, up, g) => { for (let j = 0; j < n; j++) { const h = rnd(), a = .30 + h * up, q = thr * (.45 + .65 * rnd()), sx = R2(.16); clod(px + r.x * sx + bx * h * .12, py + h * .30, pz + r.z * sx + bz * h * .12, bx * q * Math.cos(a) + s.vel.x * .55 + R2(.7) + outX * rnd() * .5, q * Math.sin(a) + .5 + rnd() * .7, bz * q * Math.cos(a) + s.vel.z * .55 + R2(.7) + outZ * rnd() * .5, size0 + (size1 - size0) * rnd() ** 3, col, bright * (.75 + .5 * rnd()), wetK, splat, g); } };
    const sheet = (tile, n, size, col, bright, alpha, life, up, g, grow, drag) => { for (let j = 0; j < n; j++) { const a = .25 + rnd() * up, q = thr * (.5 + .5 * rnd()), sx = R2(.13); sprite(tile, px + r.x * sx, py + .06 + rnd() * .2, pz + r.z * sx, bx * q * Math.cos(a) + s.vel.x * .5 + R2(.4), q * Math.sin(a) + .4, bz * q * Math.cos(a) + s.vel.z * .5 + R2(.4), life * (.6 + .6 * rnd()), col, bright, size * (.7 + .6 * rnd()), gy, g, drag, grow, alpha, .1); } };
    if (dirty > .05) { // ---- mud: fat clods, slurry sheets, a constant drizzle off the turning tread
      const e = dirty * spin * (act * (.55 + sink) + .10); toss(due(k, 95 * e, dt), .0035, .030, T.c, .62, .8, 1, 1.05, 9.81); sheet(TILE.SLURRY, due(k + 1, 40 * e, dt), .15, T.c, .60, .95, .62, .95, 9.81, 1.3, .3); sheet(TILE.DROPS, due(k + 2, 26 * e, dt), .24, T.c, .62, .8, .6, 1.1, 9.81, 1.6, .3);
    }
    if (L === LAYER.DUNE || L === LAYER.SNOW || L === LAYER.ASH) { // ---- loose cover: a continuous roost with body, then a hanging veil
      const snow = L === LAYER.SNOW, e = spin * (act * (.8 + sink) + .10 + .15 * Math.min(1, v / 10)), col = snow ? T.c : T.d, b = snow ? .95 : .85; toss(due(k, (snow ? 26 : 16) * e, dt), .006, snow ? .045 : .016, T.c, snow ? .95 : .8, 0, .8, .9, snow ? 7 : 9.81); sheet(TILE.DROPS + .3, due(k + 1, 34 * e, dt), .26, col, b, snow ? .75 : .8, .6, .85, snow ? 5 : 8.5, 2.0, .8); sheet(TILE.PUFF, due(k + 2, 38 * e, dt), .20, col, b, snow ? .55 : .62, .80, .80, snow ? 3 : 5, 2.8, 1.5);
      const dn = due(k + 3, (L === LAYER.ASH ? 13 : 8) * Math.min(1, e + v * .03), dt); for (let j = 0; j < dn; j++) sprite(TILE.PUFF, px + R2(.2), py + .1 + rnd() * .2, pz + R2(.2), s.vel.x * .22 + bx * .8 + R2(.4), .35 + rnd() * .5, s.vel.z * .22 + bz * .8 + R2(.4), 1.6 + rnd() * 1.8, T.d, .95, .34 + rnd() * .24, gy, -.05, 1.5, 1.9, snow ? .17 : .24, .75);
    } else { // ---- firm ground: dust that hangs and drifts, grit and small stones when the tyres scrabble
      const dry = Math.max(0, 1 - wet * 1.5) * T.dust, e = dry * spin * Math.min(1, v * .055 + act * .75 + lat * .12), n = due(k + 3, 34 * e, dt); for (let j = 0; j < n; j++) sprite(TILE.PUFF, px + R2(.18), py + rnd() * .15, pz + R2(.18), s.vel.x * .25 + bx * thr * .16 + outX * rnd() * .6 + R2(.35), .25 + rnd() * .6 + act * .5, s.vel.z * .25 + bz * thr * .16 + outZ * rnd() * .6 + R2(.35), 1.5 + rnd() * 2.6, T.d, .95, .28 + rnd() * .30, gy, -.05, 1.6, 2.3, .16 + .24 * e, .9);
      if (dirty < .5) { const rock = L === LAYER.CLIFF || L === LAYER.SANDSTONE || L === LAYER.BASALT; toss(due(k + 4, (rock ? 3 : 24) * act * spin * (1 - dirty), dt), .005, L === LAYER.GRAVEL ? .024 : .016, L === LAYER.FOREST && rnd() < .5 ? LEAF : T.c, .85, wet * .4, 0, .85, 9.81); if (rock && act > .55 && wet < .4) { const m = due(k + 5, 7 * act, dt); for (let j = 0; j < m; j++) sprite(TILE.PUFF, px, py - .04, pz, bx * .8 + R2(.3), .3 + rnd() * .3, bz * .8 + R2(.3), .8 + rnd() * .8, tmp.setRGB(.36, .37, .39), 1, .10, gy, -.2, 2, 3, .13, .8); } }
    }
  }

  function water(i, w, s, dt, depth, bx, bz, ox, oz, vt, slip) {
    const v = Math.abs(s.speed), k = i * 8, y = gs.water, e = Math.min(1, v / 5 + slip / 9) * Math.min(1, depth * 6), fr = i < 2 ? 1 : .55, mud = SURF_TINT[w.surf].c, n = due(k, 42 * e * fr, dt); tmp.copy(WHITE).lerp(mud, .28);
    for (let j = 0; j < n; j++) { const a = rnd(), q = (1 + v * .50 + slip * .22) * (.5 + .7 * rnd()); sprite(TILE.DROPS, w.cx + ox * .2 + bx * R2(.3), y + .03, w.cz + oz * .2 + bz * R2(.3), ox * q * (.5 + a) + s.vel.x * .45 + bx * slip * .35, q * (.75 - .3 * a) + .5, oz * q * (.5 + a) + s.vel.z * .45 + bz * slip * .35, .45 + rnd() * .5, tmp, .95, .14 + .17 * rnd() * e, y, 9.81, .25, 1.35, .42, .15); }
    const m = due(k + 1, 22 * e * fr, dt); for (let j = 0; j < m; j++) sprite(TILE.PUFF, w.cx + ox * .3, y + .1, w.cz + oz * .3, ox * (.5 + v * .22) + s.vel.x * .4, .6 + v * .10 + rnd() * .5, oz * (.5 + v * .22) + s.vel.z * .4, .5 + rnd() * .5, WHITE, .95, .20, y, 3.2, 1.2, 2.6, .22 * e, .5);
    const g = due(k + 2, 1.5 + 9 * e, dt); for (let j = 0; j < g; j++) sprite(TILE.FOAM, w.cx + R2(.2), y + .012 + rnd() * .006, w.cz + R2(.2), ox * .25, 0, oz * .25, 1.0 + rnd() * 1.6, FOAM, 1, .22 + .26 * rnd(), y, 0, .5, .75, (.14 + .34 * e) * Math.min(1, depth * 7), 0);
    if (i === 0 && depth > .30 && v > .6) { // bow wave across the bumper
      const b = Math.min(1, (depth - .25) * 1.8) * Math.min(1, v / 3.5), c = due(60, 46 * b, dt); for (let j = 0; j < c; j++) { const x = R2(.85), q = v * .5 + .5; o.copy(s.pos).addScaledVector(f, 2.38).addScaledVector(r, x); sprite(rnd() < .55 ? TILE.DROPS : TILE.FOAM, o.x, y + .02, o.z, f.x * q + r.x * x * q * .9, rnd() * 1.3 * b, f.z * q + r.z * x * q * .9, .5 + rnd() * .5, tmp, .95, .16 + .2 * rnd(), y, rnd() < .5 ? 7 : 6, .8, 1.5, .5 * b, 0); }
      const d = due(61, 7 * b, dt); for (let j = 0; j < d; j++) { const sd = rnd() < .5 ? -1 : 1; o.copy(s.pos).addScaledVector(f, 1.9).addScaledVector(r, sd * (1 + rnd() * .3)); sprite(TILE.FOAM, o.x, y + .015, o.z, f.x * v * .35 + r.x * sd * (.5 + v * .3), 0, f.z * v * .35 + r.z * sd * (.5 + v * .3), 2 + rnd() * 1.4, FOAM, 1, .45, y, 0, .7, .9, .30 * b, 0); }
    }
  }

  function engine(dt, s, env) {
    if (s.engineOn) { // diesel stack: faint shimmer at idle, sooty under load at low rpm
      const load = clamp(s.load, 0, 1), rp = clamp(s.rpm / 3600, .15, 1), soot = load * smooth(.95, .35, rp) * .8 + load * .25; p.set(SPEC.exhaust[0] + .10, SPEC.exhaust[1] - .03, SPEC.exhaust[2] + .06).applyQuaternion(s.quat).add(s.pos); const n = due(50, 7 + 30 * rp * (.35 + load), dt), k = 1.2 + 3.2 * rp * (.4 + load); tmp.copy(STEAM).multiplyScalar(.24).lerp(SOOT, clamp(soot * 1.6, 0, 1)); if (s.waterDepth > .85) return;
      for (let j = 0; j < n; j++) sprite(TILE.PUFF, p.x, p.y, p.z, s.vel.x * .9 + r.x * k * .8 - f.x * k * .7 + R2(.18), s.vel.y * .5 - .1 + R2(.2), s.vel.z * .9 + r.z * k * .8 - f.z * k * .7 + R2(.18), .7 + rnd() * 1.1, tmp, 1, .055, heightAt(p.x, p.z), -.55, 2.6, 4.2, .05 + .34 * soot, .85);
    }
    const hot = Math.max(smooth(.86, 1.05, s.temp || 0), s.waterDepth > .55 && s.temp > .35 ? .35 : 0) + smooth(.65, 1, s.damage) * .8 + (s.wk && s.wk.rad >= .5 && s.wk.cool > 0 && s.engineOn ? .22 : 0); if (hot > .02) { const n = due(51, 16 * hot, dt); for (let j = 0; j < n; j++) { p.set(R2(.6), .80, -2.0 + rnd() * .8).applyQuaternion(s.quat).add(s.pos); sprite(TILE.PUFF, p.x, p.y, p.z, s.vel.x * .7 + R2(.3), .9 + rnd() * .7, s.vel.z * .7 + R2(.3), 1.1 + rnd() * 1.4, s.damage > .8 ? SOOT : STEAM, 1, .12, -1e3, -.5, 1.1, 2.6, .16 * hot + .04, .9); } }
  }

  function winch(s) {
    const w = s.winch; line.visible = hookM.visible = !!w.active; if (!w.active) return; A.set(0, SPEC.winchMount[1], SPEC.winchMount[2] - .04).applyQuaternion(s.quat).add(s.pos); B.copy(w.anchor); D.subVectors(B, A); const dist = D.length() || 1, dir = D.divideScalar(dist); B.addScaledVector(dir, -.42); const L = dist - .42, slack = Math.max(0, (w.length || dist) - dist), taut = clamp((w.tension || 0) / 9000, 0, 1), mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; let sag = Math.sqrt(3 * L * slack / 8) + L * .012 * (1 - taut); sag = Math.min(sag, Math.max(.01, (A.y + B.y) / 2 - heightAt(mx, mz) - .02)); const vib = taut > .2 && w.reeling ? .006 * taut : 0, T = uT.value;
    S1.set(0, 1, 0).cross(dir).normalize(); S2.crossVectors(dir, S1); const cam = Math.max(1, _cam.position.distanceTo(A)); let q = 0; for (let i = 0; i <= CN; i++) { const t = i / CN, e = 4 * t * (1 - t), rad = Math.max(.0065, cam * .00085), sw = vib * e * Math.sin(T * 90 + t * 19); for (let j = 0; j <= CR; j++, q += 3) { const a = j / CR * 6.2832, c = Math.cos(a), n = Math.sin(a), nx = S1.x * c + S2.x * n, ny = S1.y * c + S2.y * n, nz = S1.z * c + S2.z * n; wPos[q] = A.x + (B.x - A.x) * t + nx * rad + S1.x * sw; wPos[q + 1] = A.y + (B.y - A.y) * t - sag * e + ny * rad + sw; wPos[q + 2] = A.z + (B.z - A.z) * t + nz * rad + S1.z * sw; wNor[q] = nx; wNor[q + 1] = ny; wNor[q + 2] = nz; } } wg.attributes.position.needsUpdate = wg.attributes.normal.needsUpdate = true;
    hookM.position.copy(B); hookM.up.set(0, 1, 0); hookM.lookAt(w.anchor);
  }

  function contact(s) {
    const e = s.quat, yaw = Math.atan2(-f.x, -f.z), c = Math.cos(yaw), n = Math.sin(yaw), y0 = heightAt(s.pos.x, s.pos.z), clear = s.pos.y - y0; uH.value = 1 - smooth(1.0, 2.4, clear); shade.visible = uH.value > .01 && !(s.waterDepth > .3); if (!shade.visible) return;
    for (let i = 0; i < sPos.count; i++) { const x = sRest[i * 3], z = sRest[i * 3 + 2], X = s.pos.x + x * c + z * n, Z = s.pos.z - x * n + z * c; sPos.array[i * 3] = X; sPos.array[i * 3 + 1] = heightAt(X, Z) + .022; sPos.array[i * 3 + 2] = Z; } sPos.needsUpdate = true;
    for (let i = 0; i < 6; i++) { const w = s.wheels[i]; if (!w) { uW.value[i].set(0, 0, 0, 0); continue; } o.copy(w.hub).applyQuaternion(e); uW.value[i].set(o.x * c - o.z * n, o.x * n + o.z * c, w.contact ? 1 : .25, 0); }
  }
  let _cam = ctx.camera;
  const fx = { group: root, clods, puffs };

  // the trailer's rear axle throws dirt too (its front wheels run in the truck's own cloud)
  fx.trailer = (dt, s) => { if (!(dt > 0) || !ready || s.speed < .3) return; f.set(0, 0, -1).applyQuaternion(s.quat); r.set(1, 0, 0).applyQuaternion(s.quat); u.set(0, 1, 0).applyQuaternion(s.quat); for (let i = 2; i < 4; i++) wheel(8 + i, s.wheels[i], s, dt * .7, U.uWet.value); };
  fx.update = (dt, s, camera, env) => {
    if (camera) _cam = camera; uT.value += dt; f.set(0, 0, -1).applyQuaternion(s.quat); r.set(1, 0, 0).applyQuaternion(s.quat); u.set(0, 1, 0).applyQuaternion(s.quat); const rain = U.uWet.value;
    if (dt > 0 && ready) { for (let i = 0; i < s.wheels.length; i++) wheel(i, s.wheels[i], s, dt, rain); engine(dt, s, env); }
    winch(s); contact(s); clods.flush(uT.value); puffs.flush(uT.value);
    // beam haze follows the lamps, scaled by darkness and by how much there is in the air
    const L = ctx.truckLights, sk = U.uSkyColor.value, night = env?.night ?? 1 - smooth(.02, .30, (sk.r + sk.g + sk.b) / 3), murk = clamp(.10 + U.uFogDensity.value * 90 + rain * .15, .08, 1), k = Math.max(night, murk > .5 ? .35 : 0) * murk; uB.value.set(L && (L.head || L.high) ? k * (L.high ? .27 : .20) : 0, L?.roof ? k * .16 : 0); haze.visible = uB.value.x + uB.value.y > .004; if (haze.visible) { haze.position.copy(s.pos); haze.quaternion.copy(s.quat); }
  };

  // one-off bursts for events: 'spark' 'mud' 'dust' 'sand' 'snow' 'splash'|'water' 'steam' 'smoke' 'leaf'
  fx.burst = (kind, pos, vel, n = 12) => {
    n = Math.max(1, Math.round(n * Math.max(.5, pk))); const vx = vel?.x || 0, vy = vel?.y || 0, vz = vel?.z || 0, gy = heightAt(pos.x, pos.z);
    for (let j = 0; j < n; j++) {
      const x = pos.x + R2(.12), y = pos.y + rnd() * .1, z = pos.z + R2(.12), a = rnd() * 6.2832, q = rnd();
      if (kind === 'spark') { const e = 1.5 + 5 * q; sprite(TILE.STREAK, x, y, z, vx * .35 + Math.cos(a) * e, 1 + rnd() * 3.2, vz * .35 + Math.sin(a) * e, .18 + rnd() * .45, HOT, .5 + rnd(), .010 + .006 * rnd(), gy, 9.81, .6, 0, 1, 0); if (j % 5 === 0) sprite(TILE.PUFF, x, y, z, R2(.5), .3, R2(.5), .9, SURF_TINT[LAYER.CLIFF].d, 1, .10, gy, 0, 1.8, 2.2, .14, .8); }
      else if (kind === 'splash' || kind === 'water') { const e = 1 + 3.2 * q; o.copy(pos).addScaledVector(f, 1.6 * rnd()).addScaledVector(r, R2(1)); const wy = ground?.sample ? (ground.sample(o.x, o.z, gs), gs.water > -1e8 ? gs.water : pos.y - .5) : pos.y - .5; sprite(rnd() < .75 ? TILE.DROPS : TILE.PUFF, o.x, wy + .05, o.z, vx * .5 + Math.cos(a) * e, 1.2 + rnd() * 3.2, vz * .5 + Math.sin(a) * e, .5 + rnd() * .7, WHITE, .95, .22 + .25 * rnd(), wy, 9.81, .3, 1.8, .55, .1); if (j % 6 === 0) sprite(TILE.FOAM, o.x, wy + .014, o.z, R2(.3), 0, R2(.3), 2 + rnd(), FOAM, 1, .5, wy, 0, .5, 1.2, .3, 0); }
      else if (kind === 'steam' || kind === 'smoke') sprite(TILE.PUFF, x, y, z, vx * .6 + R2(.4), .8 + rnd(), vz * .6 + R2(.4), 1.2 + rnd() * 1.6, kind === 'smoke' ? SOOT : STEAM, 1, .14, -1e3, -.5, 1.1, 2.6, .22, .9);
      else { const id = { mud: 3, dust: 2, sand: 8, snow: 9, ash: 11, leaf: 0 }[kind] ?? 2, T = SURF_TINT[id]; if (kind !== 'dust' && (kind === 'mud' || kind === 'leaf' || j % 2)) clod(x, y, z, vx * .4 + Math.cos(a) * 2.2 * q, 1 + rnd() * 2.6, vz * .4 + Math.sin(a) * 2.2 * q, .008 + .04 * rnd() ** 2, kind === 'leaf' ? LEAF : T.c, .7, kind === 'mud' ? .8 : 0, 1); else sprite(TILE.PUFF, x, y, z, vx * .3 + Math.cos(a) * 1.6 * q, .4 + rnd() * .8, vz * .3 + Math.sin(a) * 1.6 * q, 1.2 + rnd() * 1.8, T.d, .95, .28, gy, 0, 1.7, 1.8, .22, .9); }
    }
  };
  fx.setSpec = s => { SPEC = s; cones(); const L = Math.max(6.2, s.body.rear - s.body.front + 1.2), W = Math.max(3.4, s.body.halfW * 2 + 1.1); if (L === uDim.value.y && W === uDim.value.x) return; uDim.value.set(W, L); const A = sg.attributes.aL; for (let i = 0; i < sPos.count; i++) { sRest[i * 3] = (i % (SX + 1) / SX - .5) * W; sRest[i * 3 + 2] = ((i / (SX + 1) | 0) / SZ - .5) * L; A.setXY(i, sRest[i * 3], sRest[i * 3 + 2]); } A.needsUpdate = true; }; // the soft shadow on the ground fits the vehicle
  return fx;
}
