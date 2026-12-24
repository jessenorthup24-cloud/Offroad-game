// Deterministic RNG + fast 2D simplex noise shared by all modules. LEAD-OWNED.
export function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
export function hash2(x,z,s=0){ let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1442695041)|0; h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; }
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sat=v=>v<0?0:v>1?1:v;
export const smooth=(a,b,v)=>{ const t=sat((v-a)/(b-a)); return t*t*(3-2*t); };
export class Simplex{
  constructor(seed=1){ const r=mulberry(seed),p=new Uint8Array(256); for(let i=0;i<256;i++)p[i]=i; for(let i=255;i>0;i--){const j=r()*(i+1)|0,t=p[i];p[i]=p[j];p[j]=t;}
    this.p=new Uint8Array(512); this.gx=new Float32Array(512); this.gz=new Float32Array(512);
    for(let i=0;i<512;i++){ this.p[i]=p[i&255]; const a=this.p[i]/256*Math.PI*2; this.gx[i]=Math.cos(a); this.gz[i]=Math.sin(a);} }
  n(x,y){ const F=.3660254037844386,G=.21132486540518713,s=(x+y)*F,i=Math.floor(x+s),j=Math.floor(y+s),t=(i+j)*G,x0=x-i+t,y0=y-j+t,o=x0>y0?1:0,
    x1=x0-o+G,y1=y0-1+o+G,x2=x0-1+2*G,y2=y0-1+2*G,ii=i&255,jj=j&255,p=this.p; let r=0,q=.5-x0*x0-y0*y0,g;
    if(q>0){g=ii+p[jj];q*=q;r+=q*q*(this.gx[g]*x0+this.gz[g]*y0);} q=.5-x1*x1-y1*y1; if(q>0){g=ii+o+p[jj+1-o];q*=q;r+=q*q*(this.gx[g]*x1+this.gz[g]*y1);}
    q=.5-x2*x2-y2*y2; if(q>0){g=ii+1+p[jj+1];q*=q;r+=q*q*(this.gx[g]*x2+this.gz[g]*y2);} return 99.2*r; }          // ~[-1,1]
  fbm(x,y,o=5,l=2,g=.5){ let a=1,s=0,m=0; for(let k=0;k<o;k++){ s+=a*this.n(x,y); m+=a; a*=g; x=x*l+17.3; y=y*l-9.1; } return s/m; }
  ridged(x,y,o=5,l=2,g=.5){ let a=1,s=0,m=0,w=1; for(let k=0;k<o;k++){ let v=1-Math.abs(this.n(x,y)); v*=v*w; w=sat(v*1.6); s+=a*v; m+=a; a*=g; x=x*l+31.7; y=y*l+11.9; } return s/m; } // [0,1]
}
