"""Dashboard hula dancer: a hand-painted resin figure on a turned wood base. Body from MakeHuman (CC0, via ara3d-data, see tools/drivers/README.md);
hair, clothes, flowers and base are modelled here. python3 build.py [detail]  -> /tmp/hula/<detail>/*  (then pack.mjs)"""
import sys,os; sys.path.insert(0,'/tmp/ch')
from human import *; import cv2
LO=len(sys.argv)>1 and sys.argv[1]=='lo'; OUT='/tmp/hula/'+('lo/' if LO else 'hi/'); os.makedirs(OUT,exist_ok=True); rng=np.random.default_rng(12); V=lambda *a:np.array(a,float); TAU=2*np.pi
nrm=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def snorm(P,T): n=np.zeros_like(P); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(n,T[:,k],f) for k in range(3)]; return nrm(n)
def rot(ax,a): x,y,z=nrm(np.array(ax,float)); c,s=np.cos(a),np.sin(a); C=1-c; return np.array([[x*x*C+c,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,y*y*C+c,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,z*z*C+c]])
def between(a,b): a,b=nrm(a),nrm(b); c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-7 else rot(c,np.arctan2(s,a@b))
# ---------------------------------------------------------------- atlas layout (1024 x 1024): x,y,w,h
RECT=dict(face=(0,0,400,736),eyes=(0,740,96,96),raffia=(404,0,300,512),hair=(708,0,200,512),leaf=(912,0,112,512),fabric=(404,516,256,256),wood=(664,516,256,256),sand=(404,776,160,160),brass=(568,776,300,96),petal=(872,776,150,150),sw=(100,740,256,64))
SWN=['skin','skin2','white','yellow','brass','black','coral','pink']
def uvr(u,v,r): x,y,w,h=RECT[r]; u=np.clip(u,.012,.988); v=np.clip(v,.012,.988); return np.stack([(x+u*w)/1024,(y+(1-v)*h)/1024],-1)
def swuv(n): x,y,w,h=RECT['sw']; return V((x+(SWN.index(n)+.5)*32)/1024,(y+32)/1024)
# ---------------------------------------------------------------- body and pose
E='expression/units/asian/'; v=shape({'macrodetails/asian-female-young':.55,'macrodetails/caucasian-female-young':.25,'macrodetails/african-female-young':.20,'macrodetails/universal-female-young-averagemuscle-averageweight':1,E+'mouth-corner-puller':.75,E+'mouth-upward-retraction':.15,E+'eye-left-slit':.35,E+'eye-right-slit':.35,E+'eyebrows-left-up':.2,E+'eyebrows-right-up':.25})
BN=[b['name'] for b in BM['bones']]; PAR={b['name']:b['parent'] for b in BM['bones']}; BI={n:i for i,n in enumerate(BN)}; WD=np.zeros((NV,len(BN)),np.float32)
for i,(b,w) in enumerate(body_w()): np.add.at(WD[i],b,w)
WD/=np.maximum(WD.sum(1,keepdims=True),1e-6); hd={n:joint(v,n+'____head') for n in BN}; tl={n:joint(v,n+'____tail') for n in BN}; L={}
order=[]; [order.append(n) for _ in range(40) for n in BN if n not in order and (PAR[n] is None or PAR[n] in order)]
def solve():
    G={}
    for n in order:
        R0,t0=G[PAR[n]] if PAR[n] else (np.eye(3),np.zeros(3)); R=L.get(n,np.eye(3)); h=hd[n]; hp=R0@h+t0; Rn=R0@R; G[n]=(Rn,hp-Rn@h)
    return G
def aim(names,end,target):       # turn a chain so that it points along target (world)
    G=solve(); n=names[0]; R,t=G[n]; cur=(G[end][0]@hd[end]+G[end][1])-(R@hd[n]+t); P=G[PAR[n]][0]; L[n]=P.T@between(cur,V(*target))@P@L.get(n,np.eye(3))
def twist(n,ang,end): G=solve(); a=(G[end][0]@hd[end]+G[end][1])-(G[n][0]@hd[n]+G[n][1]); P=G[PAR[n]][0]; L[n]=P.T@rot(a,ang)@P@L.get(n,np.eye(3))
def turn(n,ax,ang): P=solve()[PAR[n]][0] if PAR[n] else np.eye(3); L[n]=P.T@rot(ax,ang)@P@L.get(n,np.eye(3))
# hips out to her left, ribs countering, chin toward the leading hand. L = her left (+x), facing +z
turn('root',(0,0,1),-.07); turn('spine04',(0,0,1),.07); turn('spine03',(0,0,1),.06); turn('spine02',(0,1,0),.10); turn('spine01',(1,0,0),-.05); turn('neck01',(0,1,0),.10); turn('neck02',(0,0,1),-.06); turn('head',(0,1,0),.16); turn('head',(0,0,1),-.08); turn('head',(1,0,0),-.02)
for s,k in (('L',1),('R',-1)):
    aim(['upperleg01.'+s],'lowerleg01.'+s,(-.035*k+.045,-1,.24 if s=='L' else .20)); aim(['lowerleg01.'+s],'foot.'+s,(-.055*k-.05,-1,-.24 if s=='L' else -.20))
turn('clavicle.L',(0,0,1),.16); aim(['upperarm01.L'],'lowerarm01.L',(1,-.10,.34)); aim(['lowerarm01.L'],'wrist.L',(1,.30,.36)); aim(['wrist.L'],'finger3-1.L',(1,.06,.30))
turn('clavicle.R',(0,0,1),-.05); aim(['upperarm01.R'],'lowerarm01.R',(-.66,-.40,.62)); aim(['lowerarm01.R'],'wrist.R',(.80,.26,.62)); aim(['wrist.R'],'finger3-1.R',(1,-.10,.32))
def palm(s):                     # current palm normal (world)
    G=solve(); q=lambda n:G[n][0]@hd[n]+G[n][1]; d=q('finger3-1.'+s)-q('wrist.'+s); a=q('finger2-1.'+s)-q('finger5-1.'+s); n=nrm(np.cross(d,a)); return n,d
for s,k in (('L',1),('R',-1)):   # roll forearm and hand until the palm looks down
    n,d=palm(s); n=n if s=='R' else -n; tgt=V(0,-1,.25); f=lambda a:(rot(d,a)@n)@tgt; b=max(np.linspace(-np.pi,np.pi,181),key=f); n0=n; twist('lowerarm02.'+s,b*.5,'wrist.'+s); G=solve(); P=G[PAR['wrist.'+s]][0]; L['wrist.'+s]=P.T@rot(d,b*.5)@P@L.get('wrist.'+s,np.eye(3))
for s in 'LR':                   # soft fingers: a wave from wrist to tips
    G=solve(); q=lambda n:G[n][0]@hd[n]+G[n][1]; ax=nrm(q('finger2-1.'+s)-q('finger5-1.'+s)); ax=ax if s=='L' else -ax
    for f in range(2,6):
        for j,a in ((1,-.10-.05*(f-2)),(2,.16+.05*(f-2)),(3,.14)): turn(f'finger{f}-{j}.{s}',ax,-a if s=='L' else a)
G=solve(); X0=v.copy(); vp=np.zeros_like(v)
for n in BN: w=WD[:,BI[n]]; i=w>0; vp[i]+=w[i,None]*(v[i]@G[n][0].T+G[n][1])
J=lambda n:G[n][0]@hd[n]+G[n][1]
f4=BA['faceVerts'].reshape(-1,4)[:13378]; u4=BA['faceUVs'].reshape(-1,4)[:13378]; UV0=BA['uvs'].reshape(-1,2).astype(float); body=np.arange(NV)<13380
W=lambda *k:WD[:,[i for i,n in enumerate(BN) if n.startswith(k)]].sum(1)
armw=W('upperarm','lowerarm','wrist','metacarpal','finger','shoulder'); headw=W('head','jaw','special','levator','oculi','orbic','oris','riso','tempor','tongue','eye','neck02','neck03')
floor=vp[body][:,1].min(); T0=np.vstack([f4[:,[0,1,2]],f4[:,[0,2,3]]]); TU=np.vstack([u4[:,[0,1,2]],u4[:,[0,2,3]]]); N0=snorm(vp,T0)
waist=J('spine04'); hip=(J('upperleg01.L')+J('upperleg01.R'))/2; neck=J('neck01'); head=J('head'); sh={'L':J('upperarm01.L'),'R':J('upperarm01.R')}; ank=(J('foot.L')+J('foot.R'))/2
yW=hip[1]+.95                    # where the skirt is tied
# ---------------------------------------------------------------- mesh collector; K = (leg follow, torso bend, head nod, skirt swing), A = (arm wave, side)
Ps,Ns,Us,Ks,As,Is=[],[],[],[],[],[]; cnt=0; tags=[]
def add(P,N,U,T,K,A=None,tag='x'):
    global cnt; n=len(P); Ps.append(P);Ns.append(N);Us.append(U);Ks.append(np.broadcast_to(K,(n,4)).astype(float));As.append(np.zeros((n,2)) if A is None else A);Is.append(np.asarray(T)+cnt);cnt+=n; tags.extend([tag]*n)
def split(P,N,T,TU_,U,K,A,tag):  # corners with their own picture coordinates
    key,inv=np.unique(np.stack([T.ravel(),TU_.ravel()],1),axis=0,return_inverse=True); inv=inv.ravel(); add(P[key[:,0]],N[key[:,0]],U[key[:,1]],inv.reshape(-1,3),K[key[:,0]],A[key[:,0]],tag)
kleg=lambda y:sm(ank[1]+.3,hip[1]-.2,y); ktor=lambda y:sm(yW-.05,yW+.42,y)      # solid from the waist up
def Kat(P,h=0.,s=0.): P=np.atleast_2d(P); y=P[:,1]; return np.stack([kleg(y),ktor(y),np.full(len(P),h) if np.isscalar(h) else h,np.full(len(P),s) if np.isscalar(s) else s],1)
KB=np.stack([kleg(vp[:,1]),np.maximum(ktor(vp[:,1])*(1-armw),armw>.5),sm(0,1,headw),0*headw],1); AB=np.stack([armw*(np.linalg.norm(vp-np.where((vp[:,:1]>0),sh['L'],sh['R']),axis=1)/7.),(vp[:,0]>0)*1.],1)
def grid(fn,nu,nv,uf,rect,K,tag,flip=False,closed=False,A=None):
    g=np.array([[fn(i/nu,j/nv) for j in range(nv+1)] for i in range(nu+1)]); P=g.reshape(-1,3); T=[]
    for i in range(nu):
        for j in range(nv): a=i*(nv+1)+j; b=a+nv+1; T+=[(a,b,b+1),(a,b+1,a+1)]
    T=np.array(T); T=T[:,::-1] if flip else T; N=snorm(P,T)
    if closed: m=nrm(N[:nv+1]+N[-nv-1:]); N[:nv+1]=m; N[-nv-1:]=m
    uv=np.array([uf(i/nu,j/nv) for i in range(nu+1) for j in range(nv+1)],float); uv=uvr(uv[:,0],uv[:,1],rect) if rect in RECT else np.broadcast_to(swuv(rect),(len(P),2)); add(P,N,uv,T,K(P) if callable(K) else K,A,tag)
# ---- outline of the body at a height, seen from an axis (arms left out), stretched like cloth
tor=body&(armw<.35)&(headw<.6)
def ring(y,c,n=72,dy=.22,hull=True,sel=None):
    s=(tor if sel is None else sel)&(np.abs(vp[:,1]-y)<dy); q=vp[s][:,[0,2]]-c; a=np.arange(n)/n*TAU
    if len(q)<3: return np.zeros(n)
    H=cv2.convexHull(q.astype(np.float32)).reshape(-1,2) if hull else q; d=np.stack([np.sin(a),np.cos(a)],1); r=np.full(n,1e9); e=np.roll(H,-1,0)-H; nn=np.stack([e[:,1],-e[:,0]],1); nn*=np.sign((nn*H).sum(1))[:,None]; off=(nn*H).sum(1)
    for k in range(len(H)): t=d@nn[k]; ok=t>1e-6; r[ok]=np.minimum(r[ok],off[k]/t[ok])
    return r
def lookup(r,a): n=len(r); x=(a/TAU%1)*n; i=int(x)%n; f=x-int(x); return r[i]*(1-f)+r[(i+1)%n]*f
# skin: arms, legs, midriff, shoulders, head. What the clothes hide is left out
chest=J('spine02'); bustY=vp[(tor)&(vp[:,2]>chest[2])&(vp[:,1]>waist[1]+1.0)&(vp[:,1]<neck[1]-.6)]; bustY=bustY[np.argmax(bustY[:,2])][1]; topA,topB=bustY-.62,bustY+.60; cT=V(0,0)+vp[tor&(np.abs(vp[:,1]-bustY)<.3)][:,[0,2]].mean(0)
hide=np.zeros(NV,bool); hide|=tor&(vp[:,1]>topA+.14)&(vp[:,1]<topB-.16); hide|=(armw<.5)&(vp[:,1]>hip[1]-2.0)&(vp[:,1]<yW-.12); hide|=~body
scalp=X0-joint(X0,'head____head')
use=~hide[f4].any(1); f2=np.concatenate([use,use]); T1,U1=T0[f2],TU[f2]
FX=(.622,.170,.995,.860)         # face part of the skin picture: u0, top, u1, bottom
uc=UV0[U1]; inf=(uc[:,:,0]>FX[0]-.002).all(1)&(1-uc[:,:,1]>FX[1]-.002).all(1)&(1-uc[:,:,1]<FX[3]+.002).all(1); faceU=uvr((UV0[:,0]-FX[0])/(FX[2]-FX[0]),1-((1-UV0[:,1])-FX[1])/(FX[3]-FX[1]),'face')
ref=cv2.imread(A+'textures/skin_young_asian_female.jpg').astype(float)/255; cc=UV0[U1].mean(1); px=ref[np.clip(((1-cc[:,1])*2047).astype(int),0,2047),np.clip((cc[:,0]*2047).astype(int),0,2047)]; inner=(px[:,2]-px[:,1]>.36)&~((cc[:,0]>.87)&(cc[:,1]>.4)&(cc[:,1]<.56))   # mouth and socket linings
split(vp,N0,T1[inf&~inner],U1[inf&~inner],faceU,KB,AB,'face'); o=~inf&~inner; flat=np.broadcast_to(swuv('skin'),(len(vp),2)); split(vp,N0,T1[o],T1[o],flat,KB,AB,'body')
# eyes
m,a,p,r,w=proxy('eyes_low-poly',X0); et,eu=tris(a['faceSizes'],a['faceVerts'],a['faceUVs']); hR,ht=G['head']; p=p@hR.T+ht; euv=a['uvs'].reshape(-1,2).astype(float); split(p,snorm(p,et),et,eu,uvr(euv[:,0],euv[:,1],'eyes'),np.broadcast_to(V(1,1,1,0),(len(p),4)),np.zeros((len(p),2)),'face')
eyeL=G['head'][0]@joint(X0,'eye.L____head')+ht; eyeR=G['head'][0]@joint(X0,'eye.R____head')+ht; hc=(eyeL+eyeR)/2; HF=hR   # head frame: x left, y up, z forward
# ---------------------------------------------------------------- wrap top and waistband
def cloth(yA,yB,c,off,nu,nv,rect,rep,tag,edge=.05,lean=0.):
    rr=[ring(yA+(yB-yA)*j/nv,c) for j in range(nv+1)]; rr=[np.convolve(np.r_[q[-3:],q,q[:3]],np.ones(5)/5,'same')[3:-3] for q in rr]
    def f(u,v_): j=v_*nv; i=int(round(j)); a_=u*TAU; r_=lookup(rr[i],a_)+off+edge*np.sin(np.pi*v_)**.5-(.05 if v_ in(0,1) else 0); return V(c[0]+np.sin(a_)*r_,yA+(yB-yA)*v_+lean*np.cos(a_),c[1]+np.cos(a_)*r_)
    grid(f,nu,nv,lambda u,v_:((u*rep)%1.0001 if rep==1 else abs((u*rep+.5)%2-1),v_),rect,Kat,tag,closed=True); return f
cloth(topA,topB,cT,.05,32 if LO else 72,6 if LO else 9,'fabric',4,'cloth',.07,.05)
cS=vp[tor&(np.abs(vp[:,1]-yW)<.3)][:,[0,2]].mean(0); hipR=[ring(y,cS,sel=body&(armw<.5)) for y in np.linspace(yW,hip[1]-.8,6)]
# grass skirt: three layers of flat raffia strands tied under a leaf waistband
yT,yB=yW+.02,J('lowerleg01.L')[1]+.05; LEN=yT-yB; hr=lambda a_,t:lookup(hipR[min(5,int(t*5.99*2.2)) if t<.45 else 5],a_)
kneeR=ring(yB+.3,cS,dy=.5,sel=body&(armw<.5))
def strand(a_,lay,wd,ln,ph,seg):
    c=[]; 
    for j in range(seg+1):
        t=j/seg; r_=max(max(lookup(hipR[min(5,int(t*13))],a_) if True else 0,lookup(kneeR,a_)*(t>.5))+.05+.055*lay+(.10 if LO else 0), lookup(hipR[1],a_)+.07*lay+ (.25+.13*lay)*t**1.1+.02); r_+=.05*np.sin(ph+t*5)*t; y=yT-LEN*ln*t; aa=a_+.035*np.sin(ph*1.7+t*3.2)*t; c.append((V(cS[0]+np.sin(aa)*r_,y,cS[1]+np.cos(aa)*r_),V(np.cos(aa),0,-np.sin(aa)),V(np.sin(aa),.25,np.cos(aa)),t))
    P=[];N=[];U=[];K=[]; u0=rng.random()*.86; tw=(rng.random()-.5)*.9
    for (q,s,n,t) in c:
        ww=wd*(1-.45*t**2.5); s2=nrm(s+n*tw*t)
        for k in (-1,1): P.append(q+s2*ww*k); N.append(nrm(n+s2*k*.55)); U.append((u0+(.5+.5*k)*.12,1-t*.98)); K.append((float(kleg(q[1])),0,0,t))
    T=[]; [T.extend([(2*j,2*j+2,2*j+3),(2*j,2*j+3,2*j+1)]) for j in range(seg)]; U=np.array(U); add(np.array(P),np.array(N),uvr(U[:,0],U[:,1],'raffia'),np.array(T),np.array(K),tag='skirt')
for lay,n in enumerate((34,38,30) if LO else (92,104,84)):
    for i in range(n): strand((i+rng.random()*.7)/n*TAU,lay,(.17 if LO else .068)*(.8+.5*rng.random()),.90+.13*rng.random(),rng.random()*TAU,3 if LO else 5)
band=cloth(yT-.16,yT+.20,cS,.17,28 if LO else 64,3,'leaf',2,'cloth',.06)
# leaves laid over the waistband, wrists, ankles and crown: small folded blades
def blade(o,d,up,ln,wd,K,rect='leaf',seg=2,A=None,tag='leaf',cur=.25):
    d,up=nrm(d),nrm(up); s=nrm(np.cross(d,up)); P=[];N=[];U=[]; u0=.08+.6*rng.random()
    for j in range(seg+1):
        t=j/seg; ww=wd*np.sin(np.pi*min(1,.16+.84*t))**.7*(1 if t<1 else .05); q=o+d*ln*t+up*(cur*ln*(t-t*t)*1.2)
        for k in (-1,0,1): P.append(q+s*ww*k+up*(ww*.30*abs(k))); N.append(nrm(up-s*k*.45)); U.append((u0+.12*(k+1),t))
    T=[]; [T.extend([(3*j+k,3*j+k+1,3*j+k+4),(3*j+k,3*j+k+4,3*j+k+3)]) for j in range(seg) for k in (0,1)]; P=np.array(P); U=np.array(U); add(P,np.array(N),uvr(U[:,0],U[:,1],rect),np.array(T),K(P) if callable(K) else np.broadcast_to(K,(len(P),4)),None if A is None else np.broadcast_to(A,(len(P),2)),tag)
for i in range(18 if LO else 40): a_=i/(18 if LO else 40)*TAU; q=band(a_/TAU,.5); d=V(np.cos(a_),-.75+.5*(i%2),-np.sin(a_)); blade(q+V(np.sin(a_),0,np.cos(a_))*.03,d,V(np.sin(a_),.1,np.cos(a_)),.62,.10 if not LO else .16,Kat,seg=1 if LO else 2)
def cuff(jn,par,f,n,ln):
    c=J(jn)*(1-f)+J(par)*f; ax=nrm(J(jn)-J(par)); s=body&(np.linalg.norm(vp-c,axis=1)<1.0); q=vp[s]-c; q=q[np.abs(q@ax)<.22]; rad=np.linalg.norm(q-np.outer(q@ax,ax),axis=1); rad=np.percentile(rad,80); e=nrm(np.cross(ax,V(.3,.2,1))); g=np.cross(ax,e); i0=np.argmin(np.linalg.norm(vp-c,axis=1)*1+(~body)*99); k0,a0=KB[i0],AB[i0]
    for i in range(n): t=i/n*TAU; o=e*np.cos(t)+g*np.sin(t); tn=-e*np.sin(t)+g*np.cos(t); blade(c+o*(rad+.02)-ax*.10*(i%2),tn+ax*(.55 if i%2 else -.45)+o*.22,o,ln,.10,k0,A=a0,seg=1 if LO else 2)
for s in 'LR': cuff('wrist.'+s,'lowerarm02.'+s,.18,9 if LO else 15,.42); cuff('foot.'+s,'lowerleg02.'+s,.22,9 if LO else 16,.52)
# ---------------------------------------------------------------- flowers
def flower(o,n,R,K,kind='plum',A=None,sp=None,cup=.35,sg=3):
    n=nrm(n); e=nrm(np.cross(n,V(.2,1,.3))); g=np.cross(n,e); sp=rng.random()*TAU if sp is None else sp; P=[];N=[];U=[];T=[]; seg=1 if LO else sg
    for k in range(5):
        a_=sp+k/5*TAU; d=e*np.cos(a_)+g*np.sin(a_); s=np.cross(n,d); b=len(P)
        for j in range(seg+1):
            t=j/seg if seg>1 else (0,1)[j]; ww=R*(.10+.50*np.sin(np.pi*min(1,.10+.80*t))**.8)*(1 if kind=='plum' else 1.18); q=o+d*R*t+n*(R*cup*np.sin(t*2.0)*.75-(R*.10*t*t))
            for m_ in (-1,1): P.append(q+s*ww*m_+n*(.16*ww*m_)); N.append(nrm(n+d*(-.35+.5*t)+s*m_*.15)); U.append((.5+.46*m_*min(1,ww/(R*.62)),t))
        T+= [x for j in range(seg) for x in ((b+2*j,b+2*j+2,b+2*j+3),(b+2*j,b+2*j+3,b+2*j+1))]
    U=np.array(U); uv=uvr(U[:,0]*.5+(0 if kind=='plum' else .5),U[:,1],'petal'); P=np.array(P); kk=K(P) if callable(K) else np.broadcast_to(K,(len(P),4)); aa=None if A is None else np.broadcast_to(A,(len(P),2)); add(P,np.array(N),uv,np.array(T),kk,aa,'flower')
    if kind!='plum':  # hibiscus: long stamen
        tip=o+n*R*1.05+e*R*.18; tube([o,o+n*R*.5+e*R*.02,tip],[R*.05,R*.045,R*.05],5,'yellow',K,A)
def tube(pts,rad,sides,rect,K,A=None,tag='x',flat=None,uv=None,cap=True):
    pts=np.array(pts,float); n=len(pts); t=nrm(np.gradient(pts,axis=0)); x=nrm(np.cross(t[0],V(.31,.2,.93))); P=[];N=[];U=[]
    for i in range(n):
        x=nrm(x-t[i]*(x@t[i])) if flat is None else nrm(flat[i]-t[i]*(flat[i]@t[i])); y=np.cross(t[i],x); a2,b2=(rad[i],rad[i]) if np.isscalar(rad[i]) else rad[i]
        for k in range(sides+1): q=k/sides*TAU; P.append(pts[i]+x*np.cos(q)*b2+y*np.sin(q)*a2); N.append(nrm(x*np.cos(q)/max(b2,1e-4)+y*np.sin(q)/max(a2,1e-4))); U.append((k/sides,i/(n-1)))
    T=[]; [T.extend([(i*(sides+1)+k,(i+1)*(sides+1)+k+1,(i+1)*(sides+1)+k),(i*(sides+1)+k,i*(sides+1)+k+1,(i+1)*(sides+1)+k+1)]) for i in range(n-1) for k in range(sides)]
    P=np.array(P); U=np.array(U); uv2=(uvr(uv[0]+U[:,0]*uv[1],1-U[:,1],rect) if rect in RECT else np.broadcast_to(swuv(rect),(len(P),2))); add(P,np.array(N),uv2,np.array(T)[:,::-1],K(P) if callable(K) else np.broadcast_to(K,(len(P),4)),None if A is None else np.broadcast_to(A,(len(P),2)),tag)
# lei: a full strand lying on collar bones, chest and upper back
nn=24 if LO else 40; bodyT=body&(armw<.75)
def lei(t):
    a_=t*TAU; fr=.5+.5*np.cos(a_); y=neck[1]+.42-1.75*fr**1.25-.10*(1-fr); rx=.92+.34*np.sin(a_)**2+.05*fr; d=V(np.sin(a_)*1.12,0,np.cos(a_)); c=V(neck[0],y,neck[2]+.05); q=vp[bodyT]; r_=q-c; al=r_@d; pe=np.linalg.norm(r_-np.outer(al,d),axis=1); s=(pe<.30)&(al>0)&(al<2.6); R_=(al[s].max() if s.any() else .8); R_=max(R_,.72); return c+d*(R_+.16),nrm(d+V(0,.45+.4*(1-fr),0))
lp=[lei(i/nn) for i in range(nn)]; P_=np.array([p for p,_ in lp]); 
for _ in range(2): P_=.5*P_+.25*(np.roll(P_,1,0)+np.roll(P_,-1,0))
for i in range(nn): flower(P_[i]+rng.normal(0,.03,3),lp[i][1]+rng.normal(0,.22,3),(.40 if LO else .345)*(.92+.2*rng.random()),lambda P:Kat(P,.12),'plum')
if not LO:
    for i in range(nn): flower((P_[i]+P_[(i+1)%nn])/2-lp[i][1]*.10+V(0,.10*(-1)**i,0),lp[i][1]+V(0,.9*(-1)**i,0)+rng.normal(0,.2,3),.30,lambda P:Kat(P,.12),'plum',sg=2)
# ---------------------------------------------------------------- hair: a sculpted cap with long locks to the waist, parted, tucked behind her left ear
hw=np.broadcast_to(V(1,1,1,0),(1,4)); hq=vp[body&(headw>.9)]; C=hc+HF@V(0,.42,-.88); loc=(hq-C)@HF
def hrad(d): d=nrm(d); q=nrm(loc)@d; w_=np.exp((q-1)*220); return float((w_*np.linalg.norm(loc,axis=1)).sum()/max(w_.sum(),1e-9))
def hdir(yaw,pit): return V(np.sin(yaw)*np.cos(pit),np.sin(pit),np.cos(yaw)*np.cos(pit))
line=lambda yaw:.44-.62*sm(.35,1.35,abs(yaw))-.85*sm(1.35,2.2,abs(yaw))        # hairline: high on the brow, in front of the ears, down the nape
def capf(u,v_): yaw=(u-.5)*TAU; p0=line(yaw); pit=p0+v_*(np.pi/2-p0); d=hdir(yaw,pit); wv=.035*np.sin(yaw*17+3*np.sin(pit*3))*(1-v_); part=-.07*np.exp(-((np.sin(yaw)*np.cos(pit)-.10)/.05)**2)*(np.cos(yaw)>-.3); r_=hrad(d)+.03+.20*sm(0,.30,v_)+wv+part; return C+HF@(d*r_)
grid(capf,28 if LO else 72,8 if LO else 18,lambda u,v_:(abs((u*3)%2-1),v_),'hair',lambda P:np.broadcast_to(V(1,1,1,0),(len(P),4)),'hair',closed=True)
bs=body&(armw<.6)
def back(y,a_):      # how far the hair has to stay from the neck axis at a height, in a direction
    c=V(neck[0],y,neck[2]); d=V(np.sin(a_),0,np.cos(a_)); q=vp[bs&(np.abs(vp[:,1]-y)<.35)]-c; al=q@d; pe=np.abs(q@V(np.cos(a_),0,-np.sin(a_))); s=(pe<.22)&(al>0); return al[s].max() if s.any() else .3
ends=[]; nl=22 if LO else 64
for i in range(nl):
    f=(i+.5)/nl; yaw=(1.40+f*(TAU-2.80))+rng.normal(0,.03); lay=i%2; yaw0=yaw-TAU if yaw>np.pi else yaw; pts=[];flt=[];rad=[]; front=abs(yaw0)<1.75; p0=line(yaw0)
    for q in np.linspace(1.15 if not lay else .75,p0+.04,4 if LO else 6): d=hdir(yaw0,q); pts.append(C+HF@(d*(hrad(d)+.19+.05*lay)))
    st=pts[-1]; aw=np.arctan2(st[0]-neck[0],st[2]-neck[2]); yE=(bustY-.35 if front else waist[1]+.2)+rng.random()*.7-(.35 if lay else 0); m_=6 if LO else 9; spread=rng.normal(0,.05); r0=np.hypot(st[0]-neck[0],st[2]-neck[2]); aT=(np.sign(yaw0)*(2.05 if not front else .92+.25*rng.random()) if abs(yaw0)<2.1 else yaw0)
    for j in range(1,m_+1):
        t=j/m_; y=st[1]+(yE-st[1])*t; a_=aw+(aT-aw)*sm(.15,.7,t)+.07*np.sin(t*7+i*1.3)*t+spread*t; r_=max(back(y,a_)+.15+.07*lay,r0*(1-sm(.0,.45,t))+.9*sm(0,.45,t)*0+.2); pts.append(V(neck[0]+np.sin(a_)*r_,y,neck[2]+np.cos(a_)*r_))
    pts=np.array(pts)
    for _ in range(3): pts[1:-1]=.5*pts[1:-1]+.25*(pts[:-2]+pts[2:])
    n=len(pts); cen=V(neck[0],0,neck[2]); flt=[nrm((p-(C if p[1]>C[1]-.3 else V(neck[0],p[1],neck[2])))) for p in pts]; wd=.40 if LO else .205; rad=[(wd*(.55+.45*np.sin(np.pi*min(1,.12+j/(n-1)*.95)))*(1-.75*(j/(n-1))**6),.10 if LO else .085*(1-.5*(j/(n-1))**4)) for j in range(n)]
    def KH(P): return np.broadcast_to(V(1,1,1,0),(len(P),4))
    tube(pts,rad,4 if LO else 5,'hair',KH,flat=flt,uv=(rng.random()*.6,.38),tag='hair')
# crown of leaves with a red hibiscus over her right ear
for i in range(16 if LO else 34): yaw=(i/(16 if LO else 34)-.5)*TAU; d=hdir(yaw,.62-.30*(1-np.cos(yaw))*.5); q=C+HF@(d*(hrad(d)+.20)); tn=HF@V(np.cos(yaw),.45*(-1)**i,-np.sin(yaw)); blade(q,tn,HF@d,.55,.13 if not LO else .2,V(1,1,1,0),seg=1 if LO else 2)
d=hdir(-1.12,.16); flower(C+HF@(d*(hrad(d)+.26)),HF@(d+V(0,.1,.55)),.62,V(1,1,1,0),'hib',sp=.4,cup=.40); d=hdir(-1.95,.42); flower(C+HF@(d*(hrad(d)+.30)),HF@(d+V(0,.2,.3)),.48,V(1,1,1,0),'plum')
# ---------------------------------------------------------------- base: turned koa, sand, a shell and two fallen flowers, brass plate
bc=V(ank[0],floor,ank[2]+.45); R0=2.55; Z=np.zeros(4); prof=[(0,-1.30),(R0*1.02,-1.30),(R0*1.10,-1.24),(R0*1.13,-1.06),(R0*1.08,-.90),(R0*1.00,-.84),(R0*.985,-.42),(R0*1.03,-.34),(R0*1.05,-.20),(R0*1.02,-.08),(R0*.95,-.03),(R0*.92,-.09)]; nu=32 if LO else 72
grid(lambda u,v_:bc+V(np.sin(u*TAU)*prof[int(round(v_*11))][0],prof[int(round(v_*11))][1],np.cos(u*TAU)*prof[int(round(v_*11))][0]),nu,11,lambda u,v_:(abs((u*4)%2-1),v_),'wood',Z,'base',closed=True)
sandn=lambda x,z:.05*np.sin(x*2.1+.4)*np.cos(z*1.7)+.02*np.sin(x*6+z*5)
grid(lambda u,v_:bc+V(np.sin(u*TAU)*R0*.93*(1-v_),-.085+(.10+sandn(np.sin(u*TAU)*R0*(1-v_),np.cos(u*TAU)*R0*(1-v_)))*sm(0,.25,v_)-.03,np.cos(u*TAU)*R0*.93*(1-v_)),nu,3 if LO else 8,lambda u,v_:(.5+.48*np.sin(u*TAU)*(1-v_),.5+.48*np.cos(u*TAU)*(1-v_)),'sand',Z,'base',closed=True)
pl=lambda u,v_:bc+V(np.sin((u-.5)*1.05)*(R0*1.012),-.80+.36*v_,np.cos((u-.5)*1.05)*(R0*1.012)); grid(pl,10,1,lambda u,v_:(u,v_),'brass',Z,'base')
flower(bc+V(1.75,.02,.75),V(.2,1,.25),.42,Z,'plum'); flower(bc+V(-1.72,.0,.95),V(-.2,1,.35),.36,Z,'plum'); flower(bc+V(-1.35,.0,1.45),V(.1,1,.4),.30,Z,'plum')
for i in range(5): a_=2.2+i*.42; blade(bc+V(np.sin(a_)*1.5,-.02,np.cos(a_)*1.5),V(np.sin(a_),.5,np.cos(a_)),V(0,1,0),.8,.16,Z)
sc=bc+V(1.45,.10,1.35); grid(lambda u,v_:sc+rot((0,1,0),.6)@(rot((1,0,0),.5)@V(np.sin(u*TAU)*.24*np.sin(v_*np.pi*.97+.05)**.7*(1+.08*np.sin(v_*30)),.0+np.cos(u*TAU)*.20*np.sin(v_*np.pi*.97+.05)**.7,(v_-.5)*.72)),10 if LO else 18,5 if LO else 14,lambda u,v_:(u,v_),'white',Z,'base',closed=True)
# ---------------------------------------------------------------- scale to a dashboard: metres, base bottom at 0, facing +z
P=np.vstack(Ps); N=np.vstack(Ns); U=np.vstack(Us); K=np.vstack(Ks); AA=np.vstack(As); I=np.vstack(Is); top=P[:,1].max(); base=bc[1]-1.30; S=.158/(top-base); q=lambda p:((np.asarray(p)-V(bc[0],base,bc[2]))*S)
P=q(P); N=nrm(N); cls=np.array([dict(face=2,body=1,hair=3).get(t,0) for t in tags],np.uint8)
import json; json.dump(dict(scale=S,hip=q(hip).tolist(),waist=q(waist).tolist(),neck=q(J('neck02')).tolist(),shL=q(sh['L']).tolist(),shR=q(sh['R']).tolist(),foot=q(V(ank[0],floor,ank[2])).tolist(),skirt=q(V(cS[0],yT,cS[1])).tolist(),radius=R0*1.13*S,height=.158),open(OUT+'head.json','w'))
for n_,a_ in dict(P=P.astype(np.float32),N=N.astype(np.float32),U=U.astype(np.float32),K=np.clip(K,0,1).astype(np.float32),A=np.clip(AA,0,1).astype(np.float32),I=I.astype(np.uint32),C=cls).items(): a_.tofile(OUT+n_)
print('verts',len(P),'tris',len(I),{t:sum(1 for x in I[:,0] if tags[x]==t) for t in dict.fromkeys(tags)} if LO else '', 'bust',round(bustY,2),'R mm',round(R0*1.13*S*1000))
if not LO: import paint; paint.run(dict(RECT=RECT,FX=FX,SWN=SWN,X0=X0,HF=HF))
