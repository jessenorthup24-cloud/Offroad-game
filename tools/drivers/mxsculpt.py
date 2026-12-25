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
SIDE=[(-12.0,-6.9),(-13.1,-4.6),(-12.5,-1.1),(-13.4,3.1),(-12.8,6.0),(-11.6,9.0),(-8.4,11.6),(-3.3,13.6),(1.2,14.2),(4.2,13.7),(7.4,12.3),(10.4,10.3),(13.0,7.9),(14.7,5.9),(15.2,4.9),(12.,2.6),(8,-2.),(11.5,-5.6),(14.6,-5.3),(16.3,-5.0),(17.4,-6.9),(17.6,-8.6),(16.9,-12.4),(16.5,-14.6),(15.0,-16.2),(11.2,-15.8),(7.8,-13.9),(4.9,-12.5),(-.8,-10.8),(-8.6,-8.7)]   # proportions measured on photographs of real helmets
PORT=[(1.0,.6),(1.5,2.9),(3.4,4.5),(6.0,4.9),(10.0,3.9),(14.4,4.5),(31,6.),(31,-4.),(15.6,-5.1),(13.8,-6.0),(11.6,-6.5),(6.0,-6.7),(3.0,-5.6),(1.5,-3.2)]
CHEEK=[(-15,-3.4),(-9.4,-2.7),(-5.2,-1.9),(-1.4,-4.9),(2.2,-7.7),(6.0,-8.7),(11.8,-8.3),(15,-7.0),(19,-6.2),(19,-20),(-15,-20)]     # the lower, thicker shell panel
FLASH=[(-15,6.2),(-8.6,7.2),(-3.6,6.4),(-2.2,4.4),(-5.4,2.5),(-10,1.9),(-15,2.2)]                                                # raised blade behind the hinge
VENT=[(7.2,-10.3),(9.6,-10.4),(13.9,-13.4),(13.0,-14.0),(9.0,-12.3)]
def plan(z):   # half width of the shell seen from above
    b=12.7*np.sqrt(np.maximum(1-np.abs((np.minimum(z,1.)-1.)/15.2)**2.3,0)); f=12.7-.133*np.maximum(z-1.,0)**1.5; return np.where(z>1,f,b)
def body(x,y,z,off=0.):
    ax=np.abs(x); s=poly(SIDE,z,y)-off; e=np.sqrt((x/12.7)**2+((y+.3)/14.4)**2+(z/np.where(z>0,16.4,13.7))**2); el=(e-1)*12.9-off; low=(ax-plan(z)*(1-.0010*np.maximum(-y-3,0)**2*(1+.35*st(2,11,z)))-off)*.93; t=st(-3.5,5.5,y); w=low*(1-t)+np.maximum(el,low)*t; return smax(s*.96,w,2.4)
def HR(x,y,z): return (np.sqrt((x/10.3)**2+((y+.2)/11.7)**2+((z+.4)/np.where(z>-.4,11.7,10.3))**2)-1)*10.2
def shell(x,y,z):
    ax=np.abs(x); b0=body(x,y,z); p=poly(PORT,z,y)-.5
    # stepped panels
    d=b0; k=poly(CHEEK,z,y); d=np.minimum(d,cham(b0-.42,k,.35)); k=poly(FLASH,z,y); d=np.minimum(d,cham(b0-.34,k,.30))
    # crown: raised spine with an air channel either side
    sp=ax-(3.3-.05*np.maximum(-z,0)); top=np.maximum(-(y-6.5),z-8.2); d=np.minimum(d,cham(cham(b0-.55,sp,.45),top,.4))
    # groove round the hinge plate, seam under the cheek
    s=np.hypot(z-.6,y-8.2); d=np.maximum(d,-np.maximum(np.maximum(np.abs(s-2.2)-.11,-(b0+.25)),6-ax))
    # port opening, then its raised frame
    d=np.maximum(d,-p); fr=cham(np.maximum(b0-.62,-(b0+1.9)),np.maximum(p-1.35,-p-.15),.30); fr=np.where(z<14.2,fr,9.); d=smin(d,np.maximum(fr,z-13.7),.18)
    # hollow: head room, open at the bottom, chin bar 2.6 cm thick
    hd=HR(x,y,z); tun=np.maximum(np.maximum(ax-plan(z)+2.3,-z-8.0),np.maximum(z-13.0-.10*(y+10),y-1)); hollow=smin(hd,tun,1.5); d=smax(d,-hollow,.45)
    # snout: tapered mouth with a floor lip, cheek slots, crown and rear vents
    MY=-10.9; my=(y-MY)/3.1; mw=2.7-.55*np.clip(my,-1,1); mouth=np.maximum(np.maximum(ax-mw,np.abs(y-MY)-2.6),14.3-z); d=cham(d,-mouth,.35); d=np.minimum(d,np.maximum(np.maximum(ax-mw-.2,np.abs(y-MY)-2.75),np.maximum(14.5-z,z-14.85)))
    for q in (-12.4,-10.9,-9.4): d=np.minimum(d,np.maximum(np.maximum(ax-mw-.3,np.abs(y-q-.12*(z-15.5))-.17),np.maximum(14.6-z,z-16.35-.10*(q+10.9))))
    d=np.minimum(d,np.maximum(np.maximum(ax-.22,np.abs(y-MY)-2.75),np.maximum(14.6-z,z-16.2)))
    v=poly(VENT,z,y); d=cham(d,-np.maximum(v,-(b0+.75)),.22)
    for q in (.33,.66): r=np.abs((z-9)*.55+(y+11.0)+(q-.5)*3)-.13; d=np.minimum(d,np.maximum(np.maximum(r,v),np.maximum(b0+.12,-(b0+.85))))
    iv=np.maximum(np.abs(ax-4.7)-.62,np.maximum(np.abs((z-7.0)*.8-(y-11.2)*.6)-1.1,-(b0+1.5))); d=np.maximum(d,-np.where(y>4,iv,9));
    # rear blade: one clean lip across the back
    d=smin(d,np.maximum(np.maximum(np.abs(y-7.3)-.30,b0-.85*st(-7,-12.5,z)),z+7),.7); return d
PT=np.array([(-2,15.0),(1,15.05),(4,14.75),(7,14.05),(10,13.2),(13,12.5),(16,12.0),(20,11.6),(25,11.35)])
def _sm(z,X,Y):
    from scipy.interpolate import PchipInterpolator as I
    k=(id(Y),); _sm.c=getattr(_sm,'c',{}); f=_sm.c.get(k) or _sm.c.setdefault(k,I(X,Y)); return f(np.clip(z,X[0],X[-1]))
_X,_Y=PT[:,0],PT[:,1]; _DX=np.array([-2,1,5,10,15,20,25.]); _DY=np.array([6.6,6.4,5.7,4.7,3.7,2.6,1.5]); _WY=np.array([12.0,12.0,11.7,11.0,10.2,9.3,8.2])
def width(z): return _sm(z,_DX,_WY)
def peakY(x,z): u=np.abs(x)/width(z); f=_sm(z,_X,_Y)-_sm(z,_DX,_DY)*(np.maximum(u-.30,0)/.70)**1.55; g=.25+14.4*np.sqrt(np.maximum(1-(x/12.75)**2-(z/16.4)**2,.02)); t=st(1.5,9,z); return g*(1-t)+f*t   # starts on the crown itself
def peak(x,y,z):
    ax=np.abs(x); W=width(z); Y=peakY(x,z); th=.25+.22*st(9,3,z); d=(np.abs(y-Y)-th)*np.interp(ax/W,[.3,.7,1],[.95,.72,.58])
    nose=z-(24.3-.030*ax**2-.7*np.exp(-(x/1.7)**2)); back=(.6+.018*ax**2)-z; d=np.maximum(d,np.maximum(ax-W,np.maximum(nose,back)))
    sk=z-.50*(ax-6); w=np.maximum(np.maximum(14.6-sk,sk-18.4),np.maximum(4.9-ax,ax-7.4)); d=cham(d,-(w-.22),.16)                 # one slot a side
    for q,h in ((0.,.36),(4.05,.30)): d=np.minimum(d,np.maximum(np.maximum(np.abs(ax-q)-(.55 if q==0 else .30)+(y-Y)*.35,np.abs(y-Y-h*.5)-h*.5-.2),np.maximum(nose+.5,2-z)))
    # folded edge along the sides, and the plate that carries the hinge and lies on the shell
    d=smin(d,np.maximum(np.maximum(np.abs(ax-W+.30)-.32,np.abs(y-Y)-.62),np.maximum(nose+3.0,3.0-z)),.45); b0=body(x,y,z); pl=poly([(-3.4,9.6),(-.6,5.6),(1.6,6.2),(4.6,8.0),(7.6,8.9),(7.0,10.6),(3.0,11.6),(-1.6,11.2)],z,y)-.15
    return smin(d,cham(np.abs(b0-.62)-.30,np.maximum(pl,5-ax),.20),.6)
def bolt(x,y,z):
    ax=np.abs(x); r=np.hypot(z-.6,y-8.2); d=cham(r-1.5,np.maximum(9.6-ax,body(x,y,z)-1.45),.22); d=np.maximum(d,-np.maximum(np.abs(r-1.15)-.12,-(body(x,y,z)-1.25))); c,s=np.cos(.6),np.sin(.6); return np.maximum(d,-np.maximum(np.maximum(np.abs((z-.6)*s-(y-8.2)*c)-.17,r-.8),-(body(x,y,z)-1.15)))
PARTS={'shell':(shell,((-14.6,14.6),(-17.6,15.4),(-15.0,19.2))),'peak':(peak,((-14.4,14.4),(4.6,17),(-4.4,25.4))),'bolt':(bolt,((-14.4,14.4),(6,10.4),(-1.6,2.8)))}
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
    A=np.zeros((1024,512,3),np.float32); R=np.full((1024,512),.5,np.float32); rgb=lambda *c:np.array(c,np.float32)/255; yy,xx=np.mgrid[0:1024,0:512].astype(np.float32); O=rgb(232,96,20); K=rgb(43,44,47); G=rgb(138,141,146); L=rgb(196,198,196)
    def twill(a,b): i,j=np.floor(a),np.floor(b); warp=((i+j)%4)<2; f=np.where(warp,np.abs((a%1)-.5),np.abs((b%1)-.5)); return np.clip(np.where(warp,.315,.215)*(1.15-f*.6),0,1)[...,None]*np.array([.97,1.,1.05],np.float32)
    aa=lambda d,w=.10:np.clip(.5-d/w,0,1)[...,None]
    def over(M,c,a): M[:]=M*(1-a)+c*a
    # side
    S=np.s_[0:WY-8,:]; z=xx[S]/KS+Z0; y=Y0-yy[S]/KS; T=twill((z+y)*2.9,(z-y)*2.9); r=np.full(z.shape,.20,np.float32); ck=poly(CHEEK,z,y); L=rgb(196,198,196); over(T,L,aa(ck+.05)); r=np.where(ck<0,.30,r); sn=z-(12.2+.35*(y+10)); over(T,K,aa(np.maximum(-sn,ck))); r=np.where((sn>0)&(ck<0),.45,r); over(T,O,aa(np.maximum(np.abs(sn+.75)-.42,ck+.3))); over(T,K,aa(np.maximum(np.abs(sn+1.65)-.16,ck+.3)))
    for i in range(6): q=np.maximum(np.maximum(np.abs(z+9.6-i*1.35-.55*(y+6))-.42*(1-.10*i),np.abs(y+6.4)-1.5+.13*i),ck+.7); over(T,K if i%3 else O,aa(q))
    for i in range(9):          # slashes that thin out toward the back
        for j in range(4): zc=.2-i*1.62-j*.55; yc=.9-j*1.45; k=1-.085*i; q=np.maximum(np.abs((z-zc)-.55*(y-yc))-.56*k,np.abs(y-yc)-.52*k); c=O if (i*3+j*5)%7==0 and i<6 else G*(1-.05*i); a=aa(np.maximum(q,-ck+.5))*(1-.07*i); over(T,c,a); r=np.where(q<0,.42,r)
    over(T,O,aa(np.abs(ck-.42)-.15)*(z>-14)[...,None]); q=poly([(2.6,-9.6),(6.4,-10.4),(12.9,-14.9),(8.4,-13.3)],z,y); over(T,K,aa(np.maximum(q,-(q+.28)))); q=np.maximum(np.maximum(np.abs((y+7.6)-.24*(z-12))-.55,-(z-9.0-.8*(y+7.6))),z-17.3); 0
    q=poly(FLASH,z,y); over(T,O,aa(q-.02)); over(T,K,aa(np.maximum(np.abs(q+.55)-.09,q))); r=np.where(q<0,.34,r); pt=poly(PORT,z,y)-.5; over(T,K*.75,aa(np.abs(pt-.5)-.86)); r=np.where(np.abs(pt-.5)<.86,.62,r); A[S]=T; R[S]=r
    # crown wrap
    S=np.s_[WY-4:PY-6,:]; th=xx[S]/(WS*.82)-1.15; x=(yy[S]-WY-4)/12.6; s_=th*13.6; T=twill((s_*.75+x)*2.0,(s_*.75-x)*2.0); r=np.full(x.shape,.20,np.float32); over(T,K,aa(x-3.3)*((th>.62)&(th<2.75))[...,None]); over(T,O,aa(np.abs(x-2.35)-.22)*((th>.70)&(th<2.55))[...,None]); over(T,O,aa(np.abs(x)-.55+.25*np.sin(th))*((th>.9)&(th<2.3))[...,None]); fr=(th<-.05); over(T,K,fr[...,None].astype(np.float32)); r=np.where(fr|(x<3.3),.46,r); over(T,O,aa(np.abs(x-(3.9+1.2*(th+1.0)))-.20)*(th<-.25)[...,None]); low=(th>3.62); over(T,L,low[...,None].astype(np.float32)); r=np.where(low,.30,r); A[S]=T; R[S]=r
    # peak
    S=np.s_[PY-4:PY+240,:]; z=xx[S]/PK-2.4; x=(yy[S]-PY)/PK/.92; T=np.zeros(z.shape+(3,),np.float32); T[:]=K; r=np.full(z.shape,.42,np.float32); c=aa(np.maximum(x-3.9,-z+3)); over(T,twill((z+x)*2.9,(z-x)*2.9),c); r=np.where(x<3.9,.20,r); over(T,O,aa(np.abs(x-4.35)-.20)*((z>4)&(z<24))[...,None]); q=np.maximum(np.maximum(np.abs((z-22.6)+.55*(x-7))-.75,4.9-x),x-9.6); over(T,O,aa(q)); q=np.maximum(np.maximum(np.abs((z-24.3)+.55*(x-7))-.28,4.9-x),x-9.0); over(T,G,aa(q)); q=np.maximum(np.maximum(np.abs((z-7.2)-.55*(x-8))-.5,5.2-x),x-10.6); over(T,G,aa(q)); over(T,G,aa(np.abs(x)-.18)); A[S]=T; R[S]=r
    return A,R
def trace(az,el,N=420,parts=('shell','peak','bolt'),R=24.,at=(0,-.5,3)):
    f=lambda x,y,z:np.minimum.reduce([PARTS[k][0](x,y,z) for k in parts]); d=np.array([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)]); r=np.cross([0,1,0],d); r/=np.linalg.norm(r); u=np.cross(d,r); a=np.linspace(-1,1,N)*R; X,Y=np.meshgrid(a,-a); o=np.array(at)+d*46+X.ravel()[:,None]*r+Y.ravel()[:,None]*u; t=np.zeros(len(o)); live=np.ones(len(o),bool)
    for _ in range(90): i=np.where(live)[0]; q=f(*(o[i]-d*t[i,None]).T); t[i]+=np.clip(q*.75,.01,6); live[i]=(q>.02)&(t[i]<95); 
    hit=t<95; p=o-d*t[:,None]; im=np.full((N*N,3),.93); n=grad(f,p[hit],.08); n/=np.maximum(np.linalg.norm(n,axis=1),1e-6)[:,None]; L=np.array([.35,.8,.45])@np.stack([r,u,d]) if 0 else (r*.5+u*.75+d*.45); L/=np.linalg.norm(L); h=(L+d)/np.linalg.norm(L+d); s=.10+.55*np.maximum(n@L,0)+.25*np.maximum(n@d,0)+.5*np.maximum(n@h,0)**40; im[hit]=np.clip(s,0,1)[:,None]*[.8,.84,.9]; return (im.reshape(N,N,3)*255).astype(np.uint8)
if __name__=='__main__':   # preview of the bare shape: side, front, back
    import cv2; N=360; cv2.imwrite('/tmp/mx.png',np.hstack([trace(np.pi/2-.24,.02,N,R=20.5,at=(0,-1.,5.0)),trace(0,.03,N,R=20.5,at=(0,-1,4)),trace(2.6,.35,N,R=20.5,at=(0,-1,3))]))
