import cv2, numpy as np
S=1024; D='/home/claude/src_dl/'; T=D+'hdemo/addons/zylann.hterrain_demo/textures/ground/src/'; R=D+'t3d/project/demo/assets/textures/'
def rd(p,f=1): return cv2.resize(cv2.imread(p,f),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def gray(p): i=rd(p,0); lo,hi=np.percentile(i,1),np.percentile(i,99); return np.clip((i-lo)/(hi-lo),0,1)
rng=np.random.default_rng(7)
def tn(scale,oct=4,seed=0,ax=1,ay=1,g=.5):   # tileable spectral noise
    r=np.random.default_rng(seed); f=np.fft.fftfreq(S)*S; fx,fy=np.meshgrid(f*ax,f*ay); k=np.sqrt(fx*fx+fy*fy)
    out=np.zeros((S,S),np.float32)
    for o in range(oct):
        s=scale*2**o; amp=np.exp(-((k-s)/(s*.45))**2)*np.exp(2j*np.pi*r.random((S,S)))
        n=np.fft.ifft2(amp).real; out+=(n/n.std()*g**o).astype(np.float32)
    return out/out.std()
def nrm(h,k): # tileable normal from height; returns nx,ny in GL convention (+y up in image)
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k
    l=np.sqrt(dx*dx+dy*dy+1); return -dx/l, dy/l
def load_n(p): i=cv2.resize(cv2.imread(p,cv2.IMREAD_COLOR),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255*2-1; return i[...,2],i[...,1]
def flat(a,sig=170): # remove low-frequency tint so tiling hides
    m=a.mean((0,1)); b=cv2.GaussianBlur(np.pad(a,((S//2,)*2,(S//2,)*2,(0,0)),'wrap'),(0,0),sig)[S//2:-S//2,S//2:-S//2]; return np.clip(a-(b-m)*.75,0,1)
def recol(a,rgb,sat=0.,con=1.): # keep detail luminance, force hue mean to rgb (srgb 0-1)
    L=a.mean(2,keepdims=True); m=L.mean(); t=np.array(rgb[::-1],np.float32)
    d=(L/m-1)*con+1; chroma=(a-L)*sat; return np.clip(t*d+chroma,0,1)
def save(i,name,alb,nx,ny,h):
    h=np.clip(h,0,1); cv2.imwrite(f'assets/ground/{i:02d}_a.webp',(np.clip(alb,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82])
    b=np.dstack([h,ny*.5+.5,nx*.5+.5]); cv2.imwrite(f'assets/ground/{i:02d}_n.webp',(np.clip(b,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86]); names.append(name); prev.append(alb)
def add(n1,n2,k=1): return n1[0]+n2[0]*k,n1[1]+n2[1]*k
def N(h): lo,hi=np.percentile(h,.5),np.percentile(h,99.5); return np.clip((h-lo)/(hi-lo),0,1)
names=[];prev=[]
lv=flat(rd(T+'leaves/leaves_albedo.png')); lvn=load_n(T+'leaves/leaves_normal.png'); lvh=gray(T+'leaves/leaves_depth.png')
sd=flat(rd(T+'sand/sand_albedo.png')); sdn=load_n(T+'sand/sand_normal.png'); sdh=gray(T+'sand/sand_depth.png')
gr=flat(rd(T+'grass/grass_albedo.png')); grn=load_n(T+'grass/grass_normal.png'); grh=gray(T+'grass/grass_depth.png')
rk=flat(rd(T+'rocks07/Rocks07_col.png')); rkn=load_n(T+'rocks07/Rocks07_nrm.jpg'); rkh=gray(T+'rocks07/Rocks07_disp.jpg')
def rgba(p): i=cv2.resize(cv2.imread(p,-1),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255; return i[...,:3],i[...,3]
cl,clh=rgba(R+'rock023_alb_ht.png'); cn,_=rgba(R+'rock023_nrm_rgh.png'); cln=(cn[...,2]*2-1,cn[...,1]*2-1); cl=flat(cl)
mo,moh=rgba(R+'ground037_alb_ht.png'); mn,_=rgba(R+'ground037_nrm_rgh.png'); mon=(mn[...,2]*2-1,mn[...,1]*2-1); mo=flat(mo)
lvb=np.clip(lv*np.array([.50,.62,.74]),0,1)
save(0,'forest_floor',lvb,*lvn,lvh)
mo2=np.clip((mo.mean(2,keepdims=True)*.38+mo*.62)*np.array([.74,.76,.76]),0,1); save(1,'moss_grass',mo2,*mon,N(moh))
cl1=tn(9,5,1); dirt=recol(sd,(.42,.32,.23),.4,1.6)*(1+.05*cl1[...,None]); save(2,'dirt',dirt,*add(sdn,nrm(cl1,.55)),N(cl1*.6+sdh))
m=tn(6,6,2,g=.62); r=np.abs(tn(5,4,3,g=.6)); mh=N(m*.8-r*.7); mud=recol(sd,(.235,.170,.115),.3,1.1)*(.72+.5*mh[...,None]); save(3,'mud',mud,*add(nrm(mh,9),sdn,.35),mh)
def shrink(a,n=2): 
    b=cv2.resize(a,(S//n,S//n),interpolation=cv2.INTER_AREA); return np.tile(b,(n,n)+((1,) if a.ndim==3 else ()))
gv=recol(shrink(rk),(.45,.42,.38),.8,1.25); gvn=(shrink(rkn[0]),shrink(rkn[1])); save(4,'gravel',gv,*gvn,shrink(rkh))
save(5,'grey_cliff',recol(cl,(.44,.43,.41),1.,1.1),*cln,N(clh))
band=np.sin(np.linspace(0,2*np.pi*3,S,endpoint=False))[:,None]*.5+np.sin(np.linspace(0,2*np.pi*7,S,endpoint=False)+1)[:,None]*.3
rs=recol(cl,(.585,.375,.275),.4,1.05); rs=rs*(1+.13*band[...,None])+np.maximum(band,0)[...,None]*np.array([.05,.045,.03]); save(6,'red_sandstone',rs,*cln,N(clh))
c2=tn(12,4,5); save(7,'desert_soil',recol(sd,(.575,.41,.295),.4,1.4)*(1+.06*c2[...,None]),*add(sdn,nrm(c2,.35)),N(sdh+c2*.4))
yy,xx=np.mgrid[0:S,0:S]/S*2*np.pi; w=tn(3,2,8)*.55; rp=np.sin(yy*22+w*2.2+.4*np.sin(xx*2)); rph=N(np.where(rp>0,np.abs(rp)**.8,rp*.7)+tn(60,2,9)*.05)
save(8,'dune_sand',recol(sd,(.76,.625,.455),.2,.55)*(.93+.11*rph[...,None]),*add(nrm(rph,3.0),sdn,.45),rph)
s1=tn(4,4,10,g=.45); s2=tn(130,2,11); sh=N(s1+.10*s2); save(9,'snow',np.clip(np.array([.955,.935,.915])*(.95+.05*sh[...,None])+s2[...,None]*.006,0,1),*add(nrm(sh,1.6),nrm(s2,.05)),sh)
save(10,'basalt',recol(rk,(.17,.165,.165),.35,1.45),*rkn,rkh)
a1=tn(20,4,12,g=.7); save(11,'ash',recol(sd,(.20,.19,.185),.25,1.8)*(1+.10*a1[...,None]),*add(sdn,nrm(a1,.8),.8),N(a1*.7+sdh))
print(names); g=[cv2.resize((np.clip(p,0,1)*255).astype(np.uint8),(300,300),interpolation=cv2.INTER_AREA) for p in prev]
cv2.imwrite('shots/ground_sheet.jpg',np.vstack([np.hstack(g[k:k+4]) for k in (0,4,8)]))
