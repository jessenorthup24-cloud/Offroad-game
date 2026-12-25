"""Motocross helmet, sculpted as a distance field in centimetres (x right, y up, z forward, origin = centre of the head) and turned into a mesh.
Original design: wedge chin bar with an open snout, raised port frame, stepped cheek, air channel over the crown, slotted peak on two arms."""
import numpy as np
def poly(P,a,b):
    """signed distance to a closed polygon (negative inside) in the plane (a,b)"""
    P=np.asarray(P,float); d=np.full(a.shape,1e9); s=np.ones(a.shape); n=len(P)
    for i in range(n):
        p,q=P[i],P[i-1]; e=q-p; w0=a-p[0]; w1=b-p[1]; t=np.clip((w0*e[0]+w1*e[1])/(e@e),0,1); d=np.minimum(d,(w0-e[0]*t)**2+(w1-e[1]*t)**2); c1=b>=p[1]; c2=b<q[1]; c3=e[0]*w1>e[1]*w0; f=(c1&c2&c3)|(~c1&~c2&~c3); s=np.where(f,-s,s)
    return s*np.sqrt(d)
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def cham(a,b,k): return np.maximum(np.maximum(a,b),(a+b+k)*.7071)      # bevelled intersection
st=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
SIDE=[(-10.2,-12.2),(-12.6,-8.5),(-13.7,-3.5),(-14.0,1.5),(-13.0,6.4),(-10.2,10.4),(-6.2,12.9),(-1.4,14.0),(3.4,13.7),(7.6,12.0),(11.0,9.2),(13.2,6.4),(14.6,4.1),(13.4,2.6),(9,-2.),(12.,-5.4),(15.6,-5.3),(17.6,-4.6),(21.2,-7.6),(19.7,-9.6),(20.6,-14.6),(19.4,-17.1),(15.4,-16.4),(8.4,-14.7),(1.,-13.4),(-5.,-12.9)]
PORT=[(.6,.6),(2.6,4.4),(5.2,5.0),(12.2,3.6),(31,6.4),(31,-3.),(17.,-5.0),(15.3,-6.4),(9.2,-8.1),(4.0,-7.0),(1.6,-3.6)]
CHEEK=[(-15,-6.4),(-9.6,-5.2),(-5.2,-3.7),(-1.6,-6.9),(3.2,-9.4),(10.5,-10.2),(16.8,-8.4),(24,-6.4),(24,-20),(-15,-20)]     # the lower, thicker shell panel
FLASH=[(-15,6.8),(-8,7.6),(-1.2,7.2),(1.2,4.6),(-3.4,3.2),(-9,3.4),(-15,2.6)]                                                # raised blade behind the hinge
VENT=[(8.6,-11.2),(11.4,-11.6),(16.6,-14.7),(15.6,-15.2),(10.6,-13.4)]
def plan(z):   # half width of the shell seen from above
    b=12.7*np.sqrt(np.maximum(1-np.abs((np.minimum(z,1.)-1.)/15.2)**2.3,0)); f=12.7-.255*np.maximum(z-1.,0)**1.24; return np.where(z>1,f,b)
def body(x,y,z,off=0.):
    ax=np.abs(x); s=poly(SIDE,z,y)-off; e=np.sqrt((x/12.7)**2+((y+.3)/14.4)**2+((z+.2)/14.3)**2); el=(e-1)*12.9-off; low=(ax-plan(z)*(1-.0011*np.maximum(-y-3,0)**2*(1-.55*st(-2,12,z)))-off)*.93; t=st(-3.5,5.5,y); w=low*(1-t)+np.maximum(el,low)*t; return smax(s*.96,w,2.4)
def HR(x,y,z): return (np.sqrt((x/10.3)**2+((y+.2)/11.7)**2+((z+.6)/11.7)**2)-1)*10.6
def shell(x,y,z):
    ax=np.abs(x); b0=body(x,y,z); p=poly(PORT,z,y)-.5
    # stepped panels
    d=b0; k=poly(CHEEK,z,y); d=np.minimum(d,cham(b0-.42,k,.35)); k=poly(FLASH,z,y); d=np.minimum(d,cham(b0-.34,k,.30))
    # crown: raised spine with an air channel either side
    sp=ax-(3.3-.05*np.maximum(-z,0)); top=np.maximum(-(y-6.5),z-9.2); d=np.minimum(d,cham(cham(b0-.55,sp,.45),top,.4))
    # groove round the hinge plate, seam under the cheek
    s=np.hypot(z-.2,y-7.4); d=np.maximum(d,-np.maximum(np.maximum(np.abs(s-2.55)-.12,-(b0+.25)),6-ax))
    # port opening, then its raised frame
    d=np.maximum(d,-p); fr=cham(np.maximum(b0-.62,-(b0+1.9)),np.maximum(p-1.35,-p-.15),.30); fr=np.where(z<16.6,fr,9.); d=smin(d,np.maximum(fr,z-15.6),.18)
    # hollow: head room, open at the bottom, chin bar 2.6 cm thick
    hd=HR(x,y,z); tun=np.maximum(np.maximum(ax-plan(z)+2.3,-z-9.0),np.maximum(z-15.9-.16*(y+10),y-1)); hollow=smin(hd,tun,1.5); d=smax(d,-hollow,.45)
    # snout: tapered mouth with a floor lip, cheek slots, crown and rear vents
    my=(y+11.6)/(3.3); mw=2.75-.5*np.clip(my,-1,1); mouth=np.maximum(np.maximum(ax-mw,np.abs(y+11.6)-2.75),16.9-z); d=cham(d,-mouth,.35); d=np.minimum(d,np.maximum(np.maximum(ax-mw-.2,np.abs(y+11.6)-2.9),np.maximum(17.15-z,z-17.5)))
    for q in (-13.2,-11.6,-10.0): d=np.minimum(d,np.maximum(np.maximum(ax-mw-.3,np.abs(y-q-.12*(z-18))-.17),np.maximum(17.2-z,z-19.3-.05*(q+12))))
    d=np.minimum(d,np.maximum(np.maximum(ax-.22,np.abs(y+11.6)-2.9),np.maximum(17.2-z,z-19.2)))
    v=poly(VENT,z,y); d=cham(d,-np.maximum(v,-(b0+1.1)),.22)
    for q in (.33,.66): r=np.abs((z-9)*.55+(y+11.6)+(q-.5)*3)-.13; d=np.minimum(d,np.maximum(np.maximum(r,v),np.maximum(b0+.15,-(b0+1.2))))
    iv=np.maximum(np.abs(ax-4.7)-.62,np.maximum(np.abs((z-6.6)*.8-(y-10.8)*.6)-1.3,-(b0+1.5))); d=np.maximum(d,-np.where(y>4,iv,9));
    # rear blade: one clean lip across the back
    d=smin(d,np.maximum(np.maximum(np.abs(y-7.3)-.30,b0-.85*st(-7,-12.5,z)),z+7),.7); return d
def peakY(x,z): u=np.abs(x)/11.6; return 15.0+.215*(z-2)-.0042*(z-2)**2-5.6*np.maximum(u-.12,0)**2.5
def peak(x,y,z):
    ax=np.abs(x); W=11.9-.095*np.maximum(z-2,0)-.006*np.maximum(z-12,0)**2; Y=peakY(x,z); th=.27+.25*st(6,2,z); d=np.abs(y-Y)*.82-th
    nose=z-(25.4-.030*ax**2-1.0*np.exp(-(x/1.7)**2)); back=(1.6+.09*ax**1.55*0-.0*ax)-z; d=np.maximum(d,np.maximum(ax-W,np.maximum(nose,back)))
    # windows: two slots a side, angled forward
    for z0,z1,a0,a1 in ((9.8,15.2,5.5,9.0),(16.6,20.6,5.4,8.4)): sk=z-.55*(ax-7); w=np.maximum(np.maximum(z0-sk,sk-z1),np.maximum(a0-ax,ax-a1)); d=cham(d,-(w-.25),.18)
    for q,h in ((0.,.42),(4.35,.34)): d=np.minimum(d,np.maximum(np.maximum(np.abs(ax-q)-(.55 if q==0 else .30)+(y-Y)*.35,np.abs(y-Y-h*.5)-h*.5-.2),np.maximum(nose+.5,3-z)))
    # side rails that run back to the hinge
    rail=[(-1.8,7.4),(-.4,9.2),(4.0,11.6),(12.5,14.1),(20.6,15.7),(21.8,14.2),(14.0,11.9),(6.5,9.2),(2.4,6.2),(.2,5.4),(-1.4,6.0)]; xr=np.interp(z,[-2,3,8,14,22],[13.0,12.65,11.6,10.8,9.7]); r=np.maximum(np.abs(ax-xr)-.36,poly(rail,z,y)); d=smin(d,r,.55); hole=[(6.4,10.1),(9.8,11.2),(13.4,12.7),(8.2,11.6)]; d=np.maximum(d,-np.where(ax>8,poly(hole,z,y)-.12,9)); return d
def bolt(x,y,z):
    ax=np.abs(x); r=np.hypot(z-.2,y-7.4); d=cham(r-1.75,np.maximum(12.2-ax,ax-13.75),.22); d=np.maximum(d,-np.maximum(np.abs(r-1.15)-.12,13.5-ax)); c,s=np.cos(.6),np.sin(.6); return np.maximum(d,-np.maximum(np.maximum(np.abs((z-.2)*s-(y-7.4)*c)-.17,r-.95),13.35-ax))
PARTS={'shell':(shell,((-14.6,14.6),(-18.4,15.6),(-15.8,22.6))),'peak':(peak,((-14,14),(4.6,19),(-2.6,26))),'bolt':(bolt,((-14.2,14.2),(5,9.8),(-2.4,2.8)))}
def grad(f,p,e=.07): return np.stack([f(*(p+np.eye(3)[i]*e).T)-f(*(p-np.eye(3)[i]*e).T) for i in range(3)],1)
def mesh(name,h):
    from skimage.measure import marching_cubes as mc
    f,B=PARTS[name]; ax=[np.arange(a,b+h,h) for a,b in B]; ax[0]=ax[0][ax[0]>=-h*1.01]; ax[0]=np.concatenate([[-h],np.arange(0,B[0][1]+h,h)])   # right half only, mirrored later
    g=np.empty([len(a) for a in ax],np.float32)
    for i,xv in enumerate(ax[0]): Y,Z=np.meshgrid(ax[1],ax[2],indexing='ij'); g[i]=f(np.full(Y.shape,xv),Y,Z)
    v,t,_,_=mc(g,0.); p=np.stack([np.interp(v[:,k],np.arange(len(ax[k])),ax[k]) for k in range(3)],1)
    for _ in range(4): n=grad(f,p); l=np.maximum((n*n).sum(1),1e-9)**.5; d=f(*p.T); q=n/l[:,None]*np.clip(d*.14/l,-h*.5,h*.5)[:,None]; p=p-q*.8
    n=grad(f,p,.10); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]; keep=(p[t][:,:,0]>=-h*.02).all(1); p[:,0]=np.where(np.abs(p[:,0])<h*.6,np.where(p[:,0]<h*.35,0,p[:,0]),p[:,0]); t=t[(p[t][:,:,0]>=0).all(1)&keep]
    c=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]); fl=(c*n[t].mean(1)).sum(1).mean()<0; return p,n,(t[:,::-1] if fl else t)
# ---- unwrapping: side view, a wrap over the crown, and the peak from above, all mirrored left to right. Region is 512 x 1024 px
Z0,Y0,KS=-15.9,15.7,13.2; WY,WS=470,512/5.10; PY,PK=650,18.
def charts(name,p,n,t):
    """triangle -> (uv in pixels per corner, material): 0 painted, else a swatch name"""
    P=p[t]; C=P.mean(1); N_=n[t].mean(1); N_/=np.maximum(np.linalg.norm(N_,axis=1),1e-9)[:,None]; m=np.array([None]*len(t),object); uv=np.zeros(P.shape[:2]+(2,))
    if name=='bolt': m[:]='frame'; return uv,m
    if name=='peak': uv[...,0]=(P[...,2]+2.4)*PK; uv[...,1]=PY+P[...,0]*PK*.92; m[N_[:,1]<-.15]='rubber'; return uv,m
    side=N_[:,0]>.52; uv[...,0]=(P[...,2]-Z0)*KS; uv[...,1]=(Y0-P[...,1])*KS; th=np.arctan2(P[...,1]+0.,P[...,2]); th=np.where(th<-1.15,th+2*np.pi,th); w=np.stack([(th+1.15)*WS*.82,WY+4+P[...,0]*12.6],2); lo=th.max(1)-th.min(1)>3; uv[~side]=w[~side]; m[lo&~side]='rubber'
    c=C.T; b=body(*c); inner=(b<-1.15)|((HR(*c)<.5)&(b<-.7)); m[inner]='foam'; m[inner&((C[:,2]<-2.5)&(C[:,1]>-10.5)|(C[:,1]>7.5))]='drop'; mouth=(C[:,2]>15.5)&(np.abs(C[:,0])<3.6)&(np.abs(C[:,1]+11.6)<3.0)&(b<-.10); m[mouth]='rubber'; v=poly(VENT,C[:,2],C[:,1]); m[(v<-.02)&(b<-.16)]='rubber'; return uv,m
def paint():
    """albedo and roughness of the painted region"""
    A=np.zeros((1024,512,3),np.float32); R=np.full((1024,512),.5,np.float32); rgb=lambda *c:np.array(c,np.float32)/255; yy,xx=np.mgrid[0:1024,0:512].astype(np.float32); O=rgb(232,96,20); K=rgb(43,44,47); G=rgb(138,141,146)
    def twill(a,b): i,j=np.floor(a),np.floor(b); warp=((i+j)%4)<2; f=np.where(warp,np.abs((a%1)-.5),np.abs((b%1)-.5)); return np.clip(np.where(warp,.315,.215)*(1.15-f*.6),0,1)[...,None]*np.array([.97,1.,1.05],np.float32)
    aa=lambda d,w=.10:np.clip(.5-d/w,0,1)[...,None]
    def over(M,c,a): M[:]=M*(1-a)+c*a
    # side
    S=np.s_[0:WY-8,:]; z=xx[S]/KS+Z0; y=Y0-yy[S]/KS; T=twill((z+y)*2.9,(z-y)*2.9); r=np.full(z.shape,.20,np.float32); ck=poly(CHEEK,z,y); over(T,K,aa(ck+.05)); r=np.where(ck<0,.50,r)
    for i in range(9):          # slashes that thin out toward the back
        for j in range(4): zc=.4-i*1.62-j*.55; yc=-1.0-j*1.45; k=1-.085*i; q=np.maximum(np.abs((z-zc)-.55*(y-yc))-.56*k,np.abs(y-yc)-.52*k); c=O if (i*3+j*5)%7==0 and i<6 else G*(1-.05*i); a=aa(np.maximum(q,-ck+.5))*(1-.07*i); over(T,c,a); r=np.where(q<0,.42,r)
    over(T,O,aa(np.abs(ck-.42)-.15)*(z>-14)[...,None]); q=poly([(4.6,-10.9),(8.0,-11.7),(15.2,-16.0),(9.5,-14.2)],z,y); over(T,G,aa(np.maximum(q,-(q+.28)))); q=np.maximum(np.maximum(np.abs((y+8.0)-.24*(z-13))-.55,-(z-11.2-.8*(y+8))),z-20); over(T,O,aa(q))
    q=poly(FLASH,z,y); over(T,O,aa(q-.02)); over(T,K,aa(np.maximum(np.abs(q+.55)-.09,q))); r=np.where(q<0,.34,r); pt=poly(PORT,z,y)-.5; over(T,K*.75,aa(np.abs(pt-.5)-.86)); r=np.where(np.abs(pt-.5)<.86,.62,r); A[S]=T; R[S]=r
    # crown wrap
    S=np.s_[WY-4:PY-6,:]; th=xx[S]/(WS*.82)-1.15; x=(yy[S]-WY-4)/12.6; s_=th*13.6; T=twill((s_*.75+x)*2.0,(s_*.75-x)*2.0); r=np.full(x.shape,.20,np.float32); over(T,K,aa(x-3.3)*((th>.62)&(th<2.75))[...,None]); over(T,O,aa(np.abs(x-2.35)-.22)*((th>.70)&(th<2.55))[...,None]); over(T,O,aa(np.abs(x)-.55+.25*np.sin(th))*((th>.9)&(th<2.3))[...,None]); fr=(th<-.05); over(T,K,fr[...,None].astype(np.float32)); r=np.where(fr|(x<3.3),.46,r); over(T,O,aa(np.abs(x-(3.9+1.2*(th+1.0)))-.20)*(th<-.25)[...,None]); low=(th>3.62); over(T,K,low[...,None].astype(np.float32)); A[S]=T; R[S]=r
    # peak
    S=np.s_[PY-4:PY+240,:]; z=xx[S]/PK-2.4; x=(yy[S]-PY)/PK/.92; T=np.zeros(z.shape+(3,),np.float32); T[:]=K; r=np.full(z.shape,.42,np.float32); c=aa(np.maximum(x-3.9,-z+3)); over(T,twill((z+x)*2.9,(z-x)*2.9),c); r=np.where(x<3.9,.20,r); over(T,O,aa(np.abs(x-4.35)-.20)*((z>4)&(z<24))[...,None]); q=np.maximum(np.maximum(np.abs((z-22.6)+.55*(x-7))-.75,4.9-x),x-9.6); over(T,O,aa(q)); q=np.maximum(np.maximum(np.abs((z-24.3)+.55*(x-7))-.28,4.9-x),x-9.0); over(T,G,aa(q)); q=np.maximum(np.maximum(np.abs((z-7.2)-.55*(x-8))-.5,5.2-x),x-10.6); over(T,G,aa(q)); over(T,G,aa(np.abs(x)-.18)); A[S]=T; R[S]=r
    return A,R
def trace(az,el,N=420,parts=('shell','peak','bolt'),R=24.,at=(0,-.5,3)):
    f=lambda x,y,z:np.minimum.reduce([PARTS[k][0](x,y,z) for k in parts]); d=np.array([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)]); r=np.cross([0,1,0],d); r/=np.linalg.norm(r); u=np.cross(d,r); a=np.linspace(-1,1,N)*R; X,Y=np.meshgrid(a,-a); o=np.array(at)+d*46+X.ravel()[:,None]*r+Y.ravel()[:,None]*u; t=np.zeros(len(o)); live=np.ones(len(o),bool)
    for _ in range(90): i=np.where(live)[0]; q=f(*(o[i]-d*t[i,None]).T); t[i]+=np.clip(q*.75,.01,6); live[i]=(q>.02)&(t[i]<95); 
    hit=t<95; p=o-d*t[:,None]; im=np.full((N*N,3),.93); n=grad(f,p[hit],.08); n/=np.maximum(np.linalg.norm(n,axis=1),1e-6)[:,None]; L=np.array([.35,.8,.45])@np.stack([r,u,d]) if 0 else (r*.5+u*.75+d*.45); L/=np.linalg.norm(L); h=(L+d)/np.linalg.norm(L+d); s=.10+.55*np.maximum(n@L,0)+.25*np.maximum(n@d,0)+.5*np.maximum(n@h,0)**40; im[hit]=np.clip(s,0,1)[:,None]*[.8,.84,.9]; return (im.reshape(N,N,3)*255).astype(np.uint8)
if __name__=='__main__':
    import cv2,sys; V=[(1.45,.05),(.75,.15),(0,.05),(2.5,.35)]; cv2.imwrite('/tmp/mx.png',np.vstack([np.hstack([trace(*v) for v in V[:2]]),np.hstack([trace(*v) for v in V[2:]])]))
