#!/usr/bin/env python3
"""World team: bakes assets/world/surf_a.webp + surf_n.webp — 12 tileable 512² solid surfaces stacked vertically (bark + building materials).
Bark: ambientCG Bark004/012/015 (CC0) and texturecan birch (CC0), taken from the EZ-Tree repo. Everything else is synthesised here from noise.
surf_n: R,G = GL normal xy, B = roughness."""
import cv2,numpy as np,os
S=512;D='/home/claude/src_dl/world/lfs/';ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rd(p,f=1): return cv2.resize(cv2.imread(D+p,f),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def noise(fx,fy,seed,oct=4,g=.5,aniso=None):      # tileable spectral noise, fx/fy = features across the tile
    r=np.random.default_rng(seed);f=np.fft.fftfreq(S)*S;X,Y=np.meshgrid(f,f);out=0
    for o in range(oct):
        k=np.sqrt((X/fx)**2+(Y/fy)**2)/2**o;a=np.exp(-((k-1)/.45)**2)*np.exp(2j*np.pi*r.random((S,S)));n=np.fft.ifft2(a).real;out=out+n/n.std()*g**o
    return (out/out.std()).astype(np.float32)
def nrm(h,k): dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(dx*dx+dy*dy+1);return -dx/l,dy/l
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def col(rgb): return np.array(rgb[::-1],np.float32)
def mix(a,b,t): t=t[...,None] if t.ndim==2 else t;return a*(1-t)+b*t
def recol(a,rgb,sat=.4,con=1.): L=a.mean(2,keepdims=True);m=L.mean();return np.clip(col(rgb)*((L/m-1)*con+1)+(a-L)*sat,0,1)
Y,X=np.mgrid[0:S,0:S]/S
out=[]
def add(alb,n,rough,ao=None):
    if ao is not None: alb=alb*ao[...,None]
    out.append((np.clip(alb,0,1),n[0],n[1],np.clip(np.broadcast_to(rough,(S,S)),0,1)))
def bark(a,n,rgb,sat,con,r=.92,ng=None):
    c=rd(a);nn=rd(n) if ng is None else rd(n);add(recol(c,rgb,sat,con),(nn[...,2]*2-1,nn[...,1]*2-1),r)
bark('Bark012_1K-JPG_Color.jpg','Bark012_1K-JPG_NormalGL.jpg',(.30,.255,.215),.35,1.35)                                   #0 spruce
bark('Bark004_1K-JPG_Color.jpg','Bark004_1K-JPG_NormalGL.jpg',(.36,.285,.235),.55,1.15)                                     #1 pine
bark('npmassets/bark/birch_color_1k.jpg','npmassets/bark/birch_normal_1k.jpg',(.66,.645,.61),.8,1.1,.7)                   #2 birch
g1=noise(26,1.2,3,5,.7);g2=noise(9,.8,4,3);crack=st(1.25,1.9,g1*.7+g2*.6);dw=recol(rd('Bark015_1K-JPG_Color.jpg'),(.43,.41,.38),.12,.6)
h=g1*.5-crack*2.2;add(mix(dw*(1+.10*g1[...,None]+.08*g2[...,None]),dw*.32,crack),nrm(h,.5),.9)                             #3 silvered dead wood (grain along v)
# 4 planks: 5 boards per tile, grain along u
nb=5;b=np.floor(Y*nb).astype(int);fy=Y*nb-b;G=np.zeros((S,S),np.float32);tone=np.zeros((S,S,3),np.float32);G2=noise(1.1,40,5,5,.75);r=np.random.default_rng(6);kn=noise(4,11,8,2)
for i in range(nb):
    m=b==i;G[m]=np.roll(G2,r.integers(S),1)[m];t=r.random();tone[m]=col((.36+.09*t,.325+.06*t,.285+.03*t))*(.82+.36*r.random())
gap=1-st(.0,.045,np.minimum(fy,1-fy));joint=np.zeros_like(X)
for i in range(nb): xj=r.random();joint[b==i]=(1-st(.002,.006,np.abs((X-xj+.5)%1-.5)))[b==i]
gap=np.maximum(gap,joint);chk=st(1.5,2.2,G+.3*kn);nail=np.zeros_like(X)
for i in range(nb):
    for xx in(.12,.62):
        for yy in(.25,.75): nail=np.maximum(nail,1-st(.003,.006,np.hypot(X-xx,(Y-(i+yy)/nb))))
stain=st(-.3,1.6,noise(3,3,9,4,.6));a=tone*(1+.16*G[...,None]);a=mix(a,a*.45,chk*.8);a=mix(a,a*col((.72,.76,.62)),stain*.55);a=mix(a,np.ones_like(a)*col((.035,.03,.025)),gap);a=mix(a,np.ones_like(a)*col((.20,.12,.08)),nail)
add(a,nrm(G*.35-gap*7-chk*1.3,.35),.88)
# 5 end grain
q=np.hypot(X-.5+.007*noise(3,3,20,2),Y-.5+.006*noise(4,4,21,2));ring=np.sin(q*2*np.pi*26+1.5*noise(2,2,22,2)*.4);th=np.arctan2(Y-.5,X-.5);rad=np.zeros_like(X)
for i in range(9): t0=r.random()*6.28;d=np.abs((th-t0+np.pi)%(2*np.pi)-np.pi);rad=np.maximum(rad,(1-st(.006,.035,d+.03*np.abs(noise(6,6,30+i,2))*.3))*st(.0,.1,q)*(1-st(.2+.25*r.random(),.5,q)))
one=np.ones((S,S,3),np.float32)
a=one*col((.50,.39,.26))*(1+.10*ring[...,None]+.06*noise(40,40,23,2)[...,None]);a=mix(a,one*col((.30,.22,.15)),st(.3,.47,q)*.55);a=mix(a,one*col((.06,.045,.035)),rad);a=mix(a,one*col((.17,.13,.10)),st(.462,.475,q));add(a,nrm(ring*.4-rad*4,.35),.9)
def rust(seed,sc=3): return noise(sc,sc,seed,6,.68)
rustc=lambda s:mix(one*col((.30,.155,.085)),one*col((.145,.085,.06)),st(-1,1,noise(12,12,s,5,.7)))*(1+.10*noise(60,60,s+1,2)[...,None])
# 6 corrugated painted sheet, 8 vertical ribs per tile, streaky rust
rib=np.sin(X*2*np.pi*8);ru=rust(40)*.6+noise(14,1.6,41,4,.6)*.7;lap=1-st(.004,.012,np.abs(Y-.5));k=st(.55,1.05,ru+.5*lap+.2*rib);base=one*col((.42,.46,.44))*(1+.05*noise(3,5,42,4)[...,None]);dirt=st(-.2,1.8,noise(20,1.2,43,3))
a=mix(base,base*col((.70,.62,.50)),dirt*.7);a=mix(a,rustc(44),k);a=a*(.86+.14*(rib*.5+.5))[...,None];add(a,nrm(rib*6-lap*2+k*.4*noise(70,70,45,2),.35),.55+.35*k)
# 7 rusty steel plate
k=st(-1.1,.7,rust(50));pit=noise(70,70,51,3);a=mix(one*col((.27,.265,.26))*(1+.08*pit[...,None]),rustc(52),k);add(a,nrm(pit*.35*k+noise(9,9,53,3)*.3,.45),.5+.4*k)
# 8 canvas
wv=np.sin(X*2*np.pi*128)*np.sin(Y*2*np.pi*128);fold=noise(2.2,1.4,60,4,.55);a=one*col((.40,.385,.29))*(1+.07*wv[...,None]+.06*fold[...,None]);a=mix(a,a*col((.62,.58,.50)),st(.2,2,noise(3,2,61,5,.6))*.8);add(a,nrm(fold*3.2+wv*.15,.8),.95)
# 9 concrete
c1=noise(5,5,70,6,.62);p=st(1.7,2.3,noise(50,50,71,2));a=one*col((.47,.455,.43))*(1+.07*c1[...,None]+.03*noise(110,110,72,2)[...,None]);a=mix(a,a*.5,p*.7);a=mix(a,a*col((.66,.62,.55)),st(.3,2,noise(8,2,73,4))*.7);add(a,nrm(c1*.4-p*1.2,.45),.92)
# 10 chipped neutral paint on steel (tinted per vertex)
R0=rust(80,5)+.35*noise(40,40,81,3);k=st(1.25,1.7,R0);e=st(1.05,1.25,R0)-k;a=one*.62*(1+.03*noise(3,3,82,4)[...,None]);a=mix(a,a*col((.75,.66,.54)),st(0,2,noise(9,1.5,83,4))*.75);a=mix(a,a*.6,np.clip(e,0,1)*.6);a=mix(a,rustc(84),k);add(a,nrm(-k*1.2+noise(5,5,85,3)*.25,.4),.45+.45*k)
# 11 split-cedar shingles, 8 courses
nc=8;cy=np.floor(Y*nc).astype(int);fy=Y*nc-cy;a=np.zeros((S,S,3),np.float32);h=np.zeros((S,S),np.float32);G=noise(60,2,90,4,.7)
for i in range(nc):
    x0=0;ws=[]
    while x0<1: w=.07+.08*r.random();ws.append((x0,min(1,x0+w)));x0+=w
    off=r.random()
    for (u0,u1) in ws:
        xs=(X+off)%1;m=(cy==i)&(xs>=u0)&(xs<u1);t=r.random();ed=np.minimum(xs-u0,u1-xs);a[m]=(col((.33+.10*t,.295+.08*t,.255+.06*t))*(.78+.4*r.random()));h[m]=(fy*2.2+.5*r.random()-3*(1-st(0,.006,ed)))[m]
sh=st(0,.20,fy);a=a*(1+.17*G[...,None])*(.35+.65*sh)[...,None];moss=st(.7,1.6,noise(4,4,91,5,.6)+.6*(1-fy)-.3);a=mix(a,one*col((.17,.19,.09))*(1+.2*noise(80,80,92,2)[...,None]),moss*.7);add(a,nrm(h+G*.25,.45),.93)
A=np.vstack([o[0] for o in out]);N=np.vstack([np.dstack([o[3],o[2]*.5+.5,o[1]*.5+.5]) for o in out]);u8=lambda v:(np.clip(v,0,1)*255+.5).astype(np.uint8)
cv2.imwrite(ROOT+'/assets/world/surf_a.webp',u8(A),[cv2.IMWRITE_WEBP_QUALITY,82]);cv2.imwrite(ROOT+'/assets/world/surf_n.webp',u8(N),[cv2.IMWRITE_WEBP_QUALITY,80])
print(os.path.getsize(ROOT+'/assets/world/surf_a.webp'),os.path.getsize(ROOT+'/assets/world/surf_n.webp'));g=[cv2.resize(u8(o[0]),(340,340),interpolation=cv2.INTER_AREA) for o in out];cv2.imwrite(ROOT+'/shots/world_surf.jpg',np.vstack([np.hstack(g[i:i+4]) for i in(0,4,8)]))
