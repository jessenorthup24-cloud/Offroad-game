import sys; sys.path.insert(0,'/tmp/ch'); from human import *; import cv2, os
OUT='/home/claude/offroad-game/assets/drivers/'; os.makedirs(OUT,exist_ok=True); TX=A+'textures/'
def im(f): r=cv2.imread(TX+f); assert r is not None,f; return r.astype(np.float32)/255
RB=['hips','spine','chest','neck','head']+[b+s for s in ('L','R') for b in ('clav','arm','fore','twist','hand','thigh','shin','foot')]; RI={n:i for i,n in enumerate(RB)}
def rb(n):
    s=n[-1] if n.endswith(('.L','.R')) else ''; b=n[:-2] if s else n
    if b in('root','spine05','pelvis'): return 'hips'
    if b in('spine04','spine03'): return 'spine'
    if b in('spine02','spine01','breast'): return 'chest'
    if b.startswith('neck'): return 'neck'
    if b in('clavicle','shoulder01'): return 'clav'+s
    if b.startswith('upperarm'): return 'arm'+s
    if b=='lowerarm01': return 'fore'+s
    if b=='lowerarm02': return 'twist'+s
    if b=='wrist' or b.startswith(('metacarpal','finger')): return 'hand'+s
    if b.startswith('upperleg'): return 'thigh'+s
    if b.startswith('lowerleg'): return 'shin'+s
    if b=='foot' or b.startswith(('toe','metatars')): return 'foot'+s
    return 'head'
BN=[b['name'] for b in BM['bones']]; PAR={b['name']:b['parent'] for b in BM['bones']}; MAP=np.array([RI[rb(n)] for n in BN])
def rot(ax,a):
    x,y,z=ax/np.linalg.norm(ax); c,s=np.cos(a),np.sin(a); C=1-c; return np.array([[x*x*C+c,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,y*y*C+c,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,z*z*C+c]])
nrm=lambda a:a/np.linalg.norm(a)
W=body_w(); WD=np.zeros((NV,len(BN)),np.float32)
for i,(b,w) in enumerate(W): np.add.at(WD[i],b,w)
WD/=np.maximum(WD.sum(1,keepdims=True),1e-6)
def grip(v,curl=(58,72,42)):
    """close both hands round a rim; returns new vertices and the grip frame of each hand"""
    v=v.copy(); G={}
    for s in 'LR':
        J=lambda n,e='head':joint(v0,f'{n}.{s}____{e}')
        v0=v.copy(); k2,k5=J('finger2-1'),J('finger5-1'); D=nrm(J('finger3-3')-J('finger3-1')); L=nrm(k5-k2); L=nrm(L-D*(L@D)); N=np.cross(L,D); bend=(J('finger3-2')-(J('finger3-1')+J('finger3-3','tail'))/2); N=-N if N@bend>0 else N   # N points out of the palm
        M={n:(np.eye(3),np.zeros(3)) for n in BN}; joints={}
        for f in range(1,6):
            R=np.eye(3); t=np.zeros(3)
            for k in range(1,4):
                n=f'finger{f}-{k}.{s}'; h=J(f'finger{f}-{k}'); d=nrm(J(f'finger{f}-{k}','tail')-h)
                if f>1: ax=nrm(np.cross(d,N)); a=np.radians(curl[k-1]*(1+.05*(f-3)))
                else: ax=nrm(np.cross(d,nrm(N*.9+L*.55))); a=np.radians((16,30,34)[k-1])
                Q=rot(ax,a); hp=R@h+t; R=R@Q; t=hp-R@h; M[n]=(R,t); joints[(f,k)]=hp; joints[(f,4)]=R@J(f'finger{f}-{k}','tail')+t
        idx=[i for i,n in enumerate(BN) if n.startswith('finger') and n.endswith('.'+s)]; w=WD[:,idx]; rest=1-w.sum(1); new=v0*rest[:,None]
        for q,i in enumerate(idx): R,t=M[BN[i]]; new+=w[:,q,None]*(v0@R.T+t)
        v=new; c=np.mean([joints[(f,k)] for f in range(2,6) for k in (1,2,3,4)],0); ax=nrm(joints[(5,2)]-joints[(2,2)]); wr=J('wrist'); G[s]=dict(c=c,axis=ax,palm=N,wrist=wr)
    return v,G
RECT={'outfit':(0,0,1024,1024),'face':(1024,0,512,1024),'hands':(1536,0,512,218),'torso':(1536,220,512,200),'shoes':(1536,422,512,256),'eyes':(1536,680,128,128),'hat':(1536,768+44,212,212),'cloth':(1792,680,256,256),'sw':(1664,680,128,64),'brow':(1664,746,128,64)}
CROP={'face':(.622,.17,.985,.86),'hands':(.325,.80,.775,.997),'torso':(0,.02,.775,.315)}     # u0, top, u1, bottom of the skin picture
SW={'lens':(0,(10,11,13),.06),'frame':(1,(16,16,17),.35),'metal':(2,(150,150,148),.3),'rubber':(3,(14,14,14),.8),'foam':(4,(24,24,25),.95),'white':(5,(205,204,198),.4),'red':(6,(120,24,18),.5),'visor':(7,(12,14,18),.05)}
def smooth_normals(P,T):
    n=np.zeros_like(P); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(n,T[:,k],f) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
class Mesh:
    def __init__(s): s.P=[];s.N=[];s.U=[];s.B=[];s.I=[];s.n=0;s.tag=[]
    def add(s,P,N,T,UVi,uv,B,tag):   # split at UV seams
        key=np.stack([T.ravel(),UVi.ravel()],1); u,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); s.P.append(P[u[:,0]]);s.N.append(N[u[:,0]]);s.U.append(uv[u[:,1]]);s.B.append(B[u[:,0]]);s.I.append(inv.reshape(-1,3)+s.n);s.tag+=[tag]*len(u);s.n+=len(u)
    def patch(s,f,nu,nv,rect,bone,flip=False,tag='x',uvf=None,two=False):
        g=np.array([[f(i/nu,j/nv) for j in range(nv+1)] for i in range(nu+1)]).reshape(-1,3); T=[]
        for i in range(nu):
            for j in range(nv): a=i*(nv+1)+j; b=a+nv+1; T+=[(a,b,b+1),(a,b+1,a+1)]
        T=np.array(T); T=T[:,::-1] if flip else T; uv=np.array([(uvf(i/nu,j/nv) if uvf else (i/nu,j/nv)) for i in range(nu+1) for j in range(nv+1)],float); uv=rect_uv(uv,rect) if isinstance(rect,str) else uv
        B=np.zeros((len(g),len(RB)),np.float32); B[:,RI[bone]]=1; s.add(g,smooth_normals(g,T),T,T,uv,B,tag); 
        if two: s.add(g,-smooth_normals(g,T),T[:,::-1],T[:,::-1],uv,B,tag)
def rect_uv(uv,r): x,y,w,h=RECT[r]; return np.stack([(x+uv[:,0]*w)/2048,1-(y+(1-uv[:,1])*h)/1024],1)
def sw_uv(name): x,y,w,h=RECT['sw']; i=SW[name][0]; return lambda u,v:((x+(i%4+.3+.4*u)*32)/2048,1-(y+(i//4+.3+.4*v)*32)/1024)
from chars import CH,cap,hat_fedora,glasses,headset,helmet,mxhelmet,textures,belt
def build(cid):
    C=CH[cid]; v=shape(C['mix']); v,G=grip(v); mesh=Mesh(); Wr=np.zeros((NV,len(RB)),np.float32); [np.add.at(Wr.T,MAP[i],0) for i in ()]
    for j in range(len(BN)): Wr[:,MAP[j]]+=WD[:,j]
    kill=np.zeros(NV,bool); kill[13380:]=True; parts=[]
    for kind,f,rect in [('outfit','outfit_'+C['outfit'],'outfit'),('shoes','shoes_'+C['shoes'],'shoes'),('eyes','eyes_low-poly','eyes')][:2 if 'mxhelmet' in C['wear'] else 3]:
        m,a,p,r,w=proxy(f,v); 
        if 'deleteVerts' in a: kill[a['deleteVerts']]=True
        t,u=tris(a['faceSizes'],a['faceVerts'],a['faceUVs']); wb=(Wr[r]*w[:,:,None]).sum(1); wb=np.maximum(wb,0); wb/=wb.sum(1,keepdims=True); uv=a['uvs'].reshape(-1,2).astype(float)
        if kind=='eyes': wb[:]=0; wb[:,RI['head']]=1
        parts.append((p,smooth_normals(p,t),t,u,rect_uv(uv,rect),wb,kind))
    # skin that is still visible: head, neck, forearms, hands
    keep=~kill; t,u=tris(np.full(len(BA['faceVerts'])//4,4),BA['faceVerts'],BA['faceUVs'],keep); uv=BA['uvs'].reshape(-1,2).astype(float); n=smooth_normals(v,np.vstack([tris(np.full(13378,4),BA['faceVerts'],BA['faceUVs'],np.arange(NV)<13380)[0]]))
    ref=im('skin_young_caucasian_male.jpg'); c=uv[u].mean(1); px=ref[np.clip(((1-c[:,1])*2047).astype(int),0,2047),np.clip((c[:,0]*2047).astype(int),0,2047)]; red=(px[:,2]-px[:,1]>.36)&~((c[:,0]>.84)&(c[:,1]>.35)&(c[:,1]<.62)); t,u=t[~red],u[~red]; q=uv[u]; done=np.zeros(len(t),bool)
    for r,(a0,b0,a1,b1) in CROP.items():
        x=q[:,:,0]; y=1-q[:,:,1]; ok=(~done)&(x>=a0-.004).all(1)&(x<=a1+.004).all(1)&(y>=b0-.004).all(1)&(y<=b1+.004).all(1); done|=ok; uu=np.stack([(uv[:,0]-a0)/(a1-a0),1-((1-uv[:,1])-b0)/(b1-b0)],1); 
        if ok.any(): parts.append((v,n,t[ok],u[ok],np.tile(np.array(sw_uv('foam')(.5,.5)),(len(uu),1)) if r=='face' and 'mxhelmet' in C['wear'] else rect_uv(uu,r),Wr,'skin_'+r))
    print(cid,'skin tris',len(t),'unplaced',int((~done).sum()),[ (p[6],len(p[2])) for p in parts])
    for p in parts: mesh.add(*p)
    H=dict(v=v,eye={s:joint(v,f'eye.{s}____head') for s in 'LR'},mesh=mesh,tri=t,C=C,body=v[:13380])
    for k,a in C.get('wear',{}).items(): {'cap':cap,'fedora':hat_fedora,'glasses':glasses,'headset':headset,'helmet':helmet,'mxhelmet':mxhelmet,'belt':belt}[k](H,a,Wr)
    # everything to metres, facing -Z, origin between the hip joints
    J={}; jj=lambda n,e='head':joint(v,n+'____'+e); hipc=(jj('upperleg01.L')+jj('upperleg01.R'))/2; k=.1*C.get('scale',1); F=lambda p:(np.atleast_2d(p)-hipc)*k*np.array([-1,1,-1])
    J.update(hips=hipc,spine=jj('spine04'),chest=jj('spine02'),neck=jj('neck01'),head=jj('head'))
    for s in 'LR': J.update({'clav'+s:jj('clavicle.'+s),'arm'+s:jj('upperarm01.'+s),'fore'+s:jj('lowerarm01.'+s),'twist'+s:jj('lowerarm02.'+s),'hand'+s:jj('wrist.'+s),'thigh'+s:jj('upperleg01.'+s),'shin'+s:jj('lowerleg01.'+s),'foot'+s:jj('foot.'+s)})
    P=F(np.vstack(mesh.P)); N=np.vstack(mesh.N)*[-1,1,-1]; U=np.vstack(mesh.U); B=np.vstack(mesh.B); I=np.vstack(mesh.I); o=np.argsort(-B,1)[:,:4]; w=np.take_along_axis(B,o,1); w/=w.sum(1,keepdims=True)
    head=dict(id=cid,bones=RB,rest=[F(J[n])[0].round(5).tolist() for n in RB],eye=F((H['eye']['L']+H['eye']['R'])/2)[0].round(5).tolist(),toe=[F(jj('toe1-1.'+s,'tail') if 'toe1-1.'+s+'____tail' in BM['joints'] else jj('foot.'+s,'tail'))[0].round(5).tolist() for s in 'LR'],grip={s:dict(c=F(G[s]['c'])[0].round(5).tolist(),axis=(G[s]['axis']*[-1,1,-1]).round(5).tolist(),palm=(G[s]['palm']*[-1,1,-1]).round(5).tolist()) for s in 'LR'})
    np.savez('/tmp/ch/'+cid+'.npz',P=P.astype(np.float32),N=N.astype(np.float32),U=U.astype(np.float32),I=I.astype(np.uint32),bi=o.astype(np.uint8),bw=w.astype(np.float32),tag=np.array(mesh.tag)); json.dump(head,open('/tmp/ch/'+cid+'.json','w')); textures(cid,C); print(' verts',len(P),'tris',len(I),'height',np.ptp(P[:,1]))
if __name__=='__main__':
    for c in (sys.argv[1:] or CH): build(c)
