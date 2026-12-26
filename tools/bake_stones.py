# Embedded gravel for the desktop ground shader (original, generated): R,G = normal, B = height, A = per-stone random .36-.94 (1 where there is none). Tile = 2.2 m, saved at 1024.
import numpy as np, cv2
from PIL import Image
S=2048; M=2.2; px=S/M; r=np.random.default_rng(41); H=np.zeros((S,S),np.float32); I=np.ones((S,S),np.float32); occ=np.zeros((S,S),np.uint8)
def noise(k,seed):
    q=np.random.default_rng(seed); f=np.fft.fftfreq(S)*S; a,b=np.meshgrid(f,f); d=np.sqrt(a*a+b*b); n=np.fft.ifft2(np.exp(-((d-k)/(k*.5))**2)*np.exp(2j*np.pi*q.random((S,S)))).real; return (n/n.std()).astype(np.float32)
fine=noise(180,1)*.6+noise(420,2)*.4; mid=noise(60,3)
sizes=np.concatenate([.075*r.random(13)**.6+.030,.012+.022*r.random(230)**1.6,.0055+.007*r.random(2900)**1.5,.0032+.0025*r.random(4200)])   # half-size in metres
sizes=np.sort(sizes)[::-1]; n=0
for s in sizes:
    R=s*px; w=int(R*1.5)+2
    for t in range(6):
        cx,cy=r.random(2)*S; gx=(np.arange(-w,w+1)+int(cx))%S; gy=(np.arange(-w,w+1)+int(cy))%S; asp=.62+.38*r.random(); a=r.random()*6.283; X,Y=np.meshgrid(np.arange(-w,w+1)-(cx%1),np.arange(-w,w+1)-(cy%1)); u=(X*np.cos(a)+Y*np.sin(a))/R; v=(-X*np.sin(a)+Y*np.cos(a))/(R*asp)
        m=5+r.integers(4); an=np.sort(r.random(m))*6.283; e=np.zeros_like(u); 
        for q in an: e=np.maximum(e,(u*np.cos(q)+v*np.sin(q))/(.78+.22*r.random()))
        rnd=np.sqrt(u*u+v*v); k=r.random()*.55+.25; e=e*(1-k)+rnd*k; ins=e<1
        W=np.ix_(gy,gx)
        if (occ[W]&ins).sum()>.10*ins.sum(): continue
        p=1.7+2.2*r.random(); dome=np.clip(1-np.clip(e,0,1)**p,0,1)**.62; tilt=1+(u*(r.random()-.5)+v*(r.random()-.5))*.7
        # a couple of flat broken faces
        for _ in range(2): b=r.random()*6.283; dome=np.minimum(dome,.62+.35*r.random()-(u*np.cos(b)+v*np.sin(b))*(.25+.5*r.random()))
        h=np.clip(dome,0,1)*tilt*min(1.,.16+s/.048)*(1+.05*mid[W]+.035*fine[W]); h=np.where(ins,np.maximum(h,.02),0)
        o=h>H[W]; H[W]=np.where(o,h,H[W]); I[W]=np.where(o,r.random()*.58+.36,I[W]); occ[W]|=ins.astype(np.uint8); n+=1; break
H=np.clip(H/1.15,0,1); g=cv2.GaussianBlur(np.pad(H,8,'wrap'),(0,0),.7)[8:-8,8:-8]; K=.05*px*.5   # full height = 5 cm
dx=(np.roll(g,-1,1)-np.roll(g,1,1))*K; dy=(np.roll(g,-1,0)-np.roll(g,1,0))*K; l=np.sqrt(dx*dx+dy*dy+1)
o=np.dstack([-dx/l*.5+.5,dy/l*.5+.5,H,I]); Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8),'RGBA').resize((1024,1024),Image.BOX).save('assets/ground/stones.webp',quality=90,method=4,exact=True); print(n,(H>0).mean())
Image.fromarray((np.clip(-.5*dx/l-.5*dy/l+.7/l,0,1)*(.35+.65*(H>0))*255).astype(np.uint8)).resize((1024,1024)).save('/tmp/st.jpg')
