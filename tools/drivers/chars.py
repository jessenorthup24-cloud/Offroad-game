import numpy as np, cv2, sys
from human import A,joint,proxy,tris
R=lambda *a:np.array(a,float)
Y='macrodetails/caucasian-male-young'; O_='macrodetails/caucasian-male-old'; U='macrodetails/universal-male-'
CH={
 'cole':dict(mix={Y:.55,O_:.45,U+'young-maxmuscle-averageweight':.30,U+'old-averagemuscle-maxweight':.18,'head/head-rectangular':.35,'chin/chin-width-incr':.4,'chin/chin-prominent-incr':.3},skin='middleage_caucasian_male',outfit='male_casualsuit03',shoes='shoes01',beard=((52,36,26),.86,1.0),wear=dict(cap=dict(),glasses=1,belt='belt'),cloth=dict(shirt='plaid',c1=(112,24,20),c2=(22,20,20),c3=(150,120,84),jeans=(.70,.74,.82)),cap=(44,42,38),eyes='brown'),
 'walt':dict(mix={O_:1,U+'old-averagemuscle-maxweight':.30,'head/head-oval':.3},skin='old_caucasian_male',outfit='male_casualsuit05',shoes='shoes04',beard=((178,172,164),.80,1.1),wear=dict(fedora=1,belt='belt'),cloth=dict(shirt='plaid',c1=(52,66,58),c2=(24,28,30),c3=(140,132,104),vest=(104,86,58),jeans=(.62,.62,.64)),hat=(108,82,56),eyes='blue'),
 'marcus':dict(mix={'macrodetails/african-male-young':.7,'macrodetails/african-male-old':.3,U+'young-maxmuscle-averageweight':.55},skin='middleage_african_male',outfit='male_casualsuit06',shoes='shoes01',beard=((16,11,9),.62,.9),wear=dict(cap=dict(),glasses=1,belt='belt'),cloth=dict(tee=(70,78,58),jeans=(.55,.58,.66)),cap=(30,32,34),eyes='darkbrown'),
 'dean':dict(mix={Y:1,U+'young-maxmuscle-averageweight':.35,'head/head-fat-incr':.25},skin='young_caucasian_male2',outfit='male_worksuit01',shoes='shoes01',beard=((92,58,34),.45,.9),wear=dict(cap=dict(),headset=1,belt='belt'),cloth=dict(bib=(104,84,54),tee=(58,62,66)),cap=(48,40,30),eyes='green'),
 'racer':dict(mix={Y:.8,O_:.2,U+'young-maxmuscle-averageweight':.30},skin='middleage_caucasian_male',outfit='male_casualsuit01',shoes='shoes02',beard=None,gloves=(20,20,21),wear=dict(helmet=1,belt='harness'),cloth=dict(suit=(26,30,36),band=(176,60,24)),cap=(40,40,40),eyes='brown'),
 # motocross rider: same build as the racer, open-faced helmet with peak, chin bar and goggles
 'moto':dict(mix={Y:.8,O_:.2,U+'young-maxmuscle-averageweight':.30},skin='middleage_caucasian_male',outfit='male_casualsuit01',shoes='shoes02',beard=None,gloves=(20,20,21),wear=dict(mxhelmet=1),cloth=dict(suit=(50,55,63),band=(200,82,20)),cap=(40,40,40),eyes='brown',sw={'visor':((132,56,10),.05),'red':((206,82,18),.6),'rubber':((20,20,22),.85),'foam':((30,31,33),.95),'frame':((44,45,48),.42)}),
}
def head_ray(H):
    """radius of the head from its centre in a direction, by nearest skin vertices"""
    b=H['body']; e=(H['eye']['L']+H['eye']['R'])/2; c=R(0,e[1]+.18,e[2]-.92); sel=b[(b[:,1]>e[1]-1.3)&(np.abs(b[:,0])<.86)]; d=sel-c; l=np.linalg.norm(d,axis=1); d=d/l[:,None]
    def f(dir_,k=24): 
        w=np.exp((d@dir_-1)*260); return float((w*l).sum()/max(w.sum(),1e-9))
    return c,e,f
def dirv(yaw,pit): return R(np.sin(yaw)*np.cos(pit),np.sin(pit),np.cos(yaw)*np.cos(pit))
def cap(H,a,W):
    from build import sw_uv
    c,e,f=head_ray(H); M=H['mesh']; line=lambda y:.30+.0*np.cos(y)-.16*(1-np.cos(y))*.5; TAU=2*np.pi
    def crown(u,v,k=0.):
        yaw=(u-.5)*TAU; p0=line(yaw); pit=p0+v*(np.pi/2-p0); d=dirv(yaw,pit); r=max(f(d),f(dirv(yaw,min(1.5,pit+.1))))+.055+.05*np.sin(v*np.pi)+(.17*max(0,np.cos(yaw))**1.5*np.sin(np.clip(v*1.35,0,1)*np.pi)**.8); return c+d*(r+k)
    M.patch(crown,40,14,'cloth','head',flip=False,tag='cap',uvf=lambda u,v:(.02+.96*u,.42+.56*v))
    M.patch(lambda u,v:c+(crown(u,0)-c)*(1-.045*v)+R(0,.0-.03*v,0),40,1,'cloth','head',tag='cap',flip=True,uvf=lambda u,v:(.02+.96*u,.40+.02*v))
    def brim(u,v,k=0.):
        yaw=(u-.5)*2.05; b=crown(.5+yaw/TAU,.03); q=np.cos((u-.5)*np.pi*.94)**.55; L=.70*q*v; x=(u-.5)*2; return b+R(x*.10*v,-.10*v*q-.30*x*x*v*.85-.05*v*v,L)+R(0,k,0)
    M.patch(lambda u,v:brim(u,v,.02),22,6,'cloth','head',tag='cap',flip=True,uvf=lambda u,v:(.03+.94*u,.02+.34*(1-v))); M.patch(lambda u,v:brim(u,v,-.02),22,6,'cloth','head',tag='cap',uvf=lambda u,v:(.03+.94*u,.02+.34*(1-v))); M.patch(lambda u,v:brim(u,1,.02-.04*v),22,1,'cloth','head',tag='cap',flip=True,uvf=lambda u,v:(.03+.94*u,.03))
    t=crown(.5,1); M.patch(lambda u,v:t+R(.075*np.sin(u*TAU)*np.cos(v*1.5),.035*np.sin(v*1.5),.075*np.cos(u*TAU)*np.cos(v*1.5)),10,3,'cloth','head',tag='cap',uvf=lambda u,v:(.5+.02*u,.7+.02*v))
def hat_fedora(H,a,W):
    m,q,p,r,w=proxy('hat_fedora01',H['v']); t,u=tris(q['faceSizes'],q['faceVerts'],q['faceUVs']); from build import rect_uv,smooth_normals,RI,RB
    c=p.mean(0); p=c+(p-c)*[1.03,1.0,1.05]; B=np.zeros((len(p),len(RB)),np.float32); B[:,RI['head']]=1; H['mesh'].add(p,smooth_normals(p,t),t,u,rect_uv(q['uvs'].reshape(-1,2).astype(float),'hat'),B,'hat')
def tube(M,pts,r,seg,sw,bone='head',closed=False,tag='gear'):
    from build import sw_uv
    P=np.array(pts,float); n=len(P)
    def fr(i):
        a=P[(i-1)%n] if closed or i>0 else P[0]; b=P[(i+1)%n] if closed or i<n-1 else P[-1]; t=b-a; t/=np.linalg.norm(t); up=R(0,1,0) if abs(t[1])<.9 else R(1,0,0); x=np.cross(up,t); x/=np.linalg.norm(x); return x,np.cross(t,x)
    F=[fr(i) for i in range(n)]; N=n if closed else n-1
    M.patch(lambda u,v:(lambda i:P[i%n]+(F[i%n][0]*np.cos(v*6.2832)+F[i%n][1]*np.sin(v*6.2832))*r)(int(round(u*N))),N,seg,None,bone,tag=tag,flip=False,uvf=sw_uv(sw))
def glasses(H,a,W):
    from build import sw_uv
    M=H['mesh']; eL,eR=H['eye']['L'],H['eye']['R']; c,e,f=head_ray(H); b=H['body']; zf=lambda x,y:b[(np.abs(b[:,0]-x)<.12)&(np.abs(b[:,1]-y)<.12)&(b[:,2]>e[2]-.6)][:,2].max()
    for s,E in ((1,eL),(-1,eR)):
        C0=E+R(s*.05,-.03,0); z0=max(zf(C0[0],C0[1]),zf(C0[0]-s*.1,C0[1]+.12))+.085
        def pt(x,y,k=0.): return C0*[1,1,0]+R(s*x,y,z0-.16*max(0,x+.05)**2*2.2-.06*y*y+k-(.10*max(0,x)))
        def out(a): ca,sa=np.cos(a),np.sin(a); x=.305*np.sign(ca)*abs(ca)**.75; y=.215*np.sign(sa)*abs(sa)**.80; return x,y-.05*(x<0)*(sa<0)*abs(x)/.3+.02*x
        M.patch(lambda u,v:pt(*(np.array(out(u*6.2832))*v)),22,4,None,'head',flip=s>0,tag='gear',uvf=sw_uv('lens')); tube(M,[pt(*out(i/22*6.2832),k=.004) for i in range(22)],.020,5,'frame',closed=True)
        ear=R(s*np.abs(b[(np.abs(b[:,1]-e[1])<.15)&(np.abs(b[:,2]-(e[2]-1.0))<.25)][:,0]).max(),e[1]+.12,e[2]-1.02); h=pt(.30,.12); tube(M,[h,h+R(s*.05,.0,-.10),(h+ear)/2+R(s*.05,0,0),ear+R(s*.01,0,0),ear+R(-s*.01,-.12,-.16)],.018,5,'frame')
    zb=max(zf(0,e[1]+.0),zf(0,e[1]+.1)); tube(M,[eR+R(.26,.02,0)*[1,1,0]*1+R(0,0,zb+.02-eR[2]),R(0,e[1]+.05,zb+.05),eL+R(-.26,.02,0)+R(0,0,zb+.02-eL[2])],.018,5,'frame')
def belt(H,a,W):
    # webbing lying on the clothes: follows the front of the outfit, moves with the skin under it
    from build import sw_uv,RB
    M=H['mesh']; P=M.P[0]; B=M.B[0]; J=lambda n:joint(H['v'],n+'____head'); nk,hp=J('neck01'),J('spine05'); side=1; paths={'belt':[([side*1.02,nk[1]-.32],[-.98,hp[1]+.35])],'harness':[([.62,nk[1]-.28],[.30,hp[1]+1.35]),([-.62,nk[1]-.28],[-.30,hp[1]+1.35]),([.95,hp[1]+.28],[-.95,hp[1]+.28])]}[a]
    front=P[:,2]>-.2
    for q0,q1 in paths:
        q0,q1=np.array(q0),np.array(q1); n=26; d=(q1-q0)/np.linalg.norm(q1-q0); w=np.array([-d[1],d[0]])*.24
        def at(u,v):
            q=q0+(q1-q0)*u+w*(v-.5); k=np.exp(-((P[:,0]-q[0])**2+(P[:,1]-q[1])**2)/.035)*front; m=P[front&((P[:,0]-q[0])**2+(P[:,1]-q[1])**2<.06)]; z=np.sort(m[:,2])[-3:].mean() if len(m)>3 else (k*P[:,2]).sum()/max(k.sum(),1e-9); return q,z
        g=np.zeros((n+1,3,3)); 
        for i in range(n+1):
            for j in range(3): q,z=at(i/n,j/2); g[i,j]=[q[0],q[1],z]
        z=g[:,:,2].max(1); z=np.convolve(np.pad(z,3,mode='edge'),np.ones(7)/7,'valid'); z=np.maximum(z,np.convolve(np.pad(g[:,:,2].max(1),1,mode='edge'),np.ones(3)/3,'valid')); g[:,:,2]=(z[:,None]+g[:,:,2]*0)+.05
        i0=len(M.P); M.patch(lambda u,v:g[int(round(u*n)),int(round(v*2))],n,2,None,'chest',tag='belt',uvf=sw_uv('red' if a=='harness' else 'foam'),two=True)
        for k in range(i0,len(M.P)): D=((M.P[k][:,None,:]-P[None,:,:])**2).sum(2); near=np.argsort(D,1)[:,:6]; M.B[k]=B[near].mean(1)
def headset(H,a,W):
    from build import sw_uv
    M=H['mesh']; c,e,f=head_ray(H); b=H['body']; near=b[(np.abs(b[:,1]-(e[1]-.05))<.25)&(np.abs(b[:,2]-(e[2]-.95))<.35)]; ex=np.abs(near[:,0]).max(); cy,cz=e[1]-.05,e[2]-.93
    tube(M,[c*[0,1,0]+R(0,0,cz+.02)+R((ex+.05)*np.sin(t),(f(dirv(0,1.5))+.16)*np.cos(t)-.0,0) for t in np.linspace(-1.42,1.42,17)],.045,6,'frame')
    for s in (1,-1):
        o=R(s*(ex+.03),cy,cz); prof=[(.00,.30),(.05,.34),(.13,.33),(.17,.27),(.19,.0)]; M.patch(lambda u,v:(lambda q:o+R(s*q[0],q[1]*1.18*np.cos(u*6.2832),q[1]*np.sin(u*6.2832)))(np.array(prof[int(round(v*4))])),20,4,None,'head',flip=s<0,tag='gear',uvf=sw_uv('frame')); M.patch(lambda u,v:o+R(-s*.10*v,.31*1.18*np.cos(u*6.2832)*(1-.1*v),.31*np.sin(u*6.2832)*(1-.1*v)),20,1,None,'head',flip=s>0,tag='gear',uvf=sw_uv('foam'))
    m=joint(H['v'],'oris01____tail') if False else e+R(0,-.72,.18); tube(M,[R(ex+.16,cy-.1,cz+.1),R(ex+.14,cy-.45,cz+.5),R(ex-.1,m[1]+.03,m[2]-.25),R(.24,m[1],m[2]+.06)],.016,5,'frame'); tube(M,[R(.30,m[1],m[2]+.04),R(.12,m[1],m[2]+.09)],.055,7,'foam')
def helmet(H,a,W):
    from build import sw_uv,rect_uv
    M=H['mesh']; c,e,f=head_ray(H); c=c+R(0,-.02,.04); T=2*np.pi
    def sh(yaw,pit,k=1.):   # full-face shell: egg-shaped crown, chin bar pushed forward, neck roll
        d=dirv(yaw,pit); front=max(0,np.cos(yaw)); low=max(0,-np.sin(pit)); rx,ry,rz=1.27,1.40,1.45; r=1/np.sqrt((d[0]/rx)**2+(d[1]/ry)**2+(d[2]/rz)**2); r*=1+.13*front**3*low**.8*np.exp(-((pit+.52)/.42)**2)-.05*low*(1-front); return c+d*r*k
    y0,y1=-1.02,1.5707; vt,vb=.36,-.27; half=1.32
    def hole(yaw,pit): return abs(yaw)<half and vb-.03*np.cos(yaw)<pit<vt
    # shell in three bands so the eye port is an actual opening
    uvh=lambda yaw,pit:(.5+yaw/T*.98,np.clip((pit-y0)/(y1-y0),0,1)*.98+.01)
    def band(ya,yb,pa,pb,nu,nv,k=1.,fl=False,sw=None): M.patch(lambda u,v:sh(ya+u*(yb-ya),pa+v*(pb-pa),k),nu,nv,'outfit_h' if False else 'cloth','head',flip=fl,tag='helmet',uvf=lambda u,v:uvh(ya+u*(yb-ya),pa+v*(pb-pa)))
    band(-np.pi,np.pi,vt,y1,56,14); band(-np.pi,np.pi,y0,vb,56,12); band(half,2*np.pi-half,vb,vt,30,8)
    edge=[sh(half*x,vt,1.012) for x in np.linspace(-1,1,20)]+[sh(half,p,1.004) for p in np.linspace(vt,vb,6)[1:-1]]+[sh(half*x,vb,1.004) for x in np.linspace(1,-1,20)]+[sh(-half,p,1.004) for p in np.linspace(vb,vt,6)[1:-1]]; tube(M,edge,.028,6,'rubber',closed=True)
    M.patch(lambda u,v:sh((u-.5)*2*(half+.10),vb-.05+v*(vt-vb+.10),1.055),26,8,None,'head',tag='gear',uvf=sw_uv('visor')); 
    M.patch(lambda u,v:sh((u-.5)*2*half,vb+v*(vt-vb),.90),12,4,None,'head',tag='gear',uvf=sw_uv('foam'))
    for s in (1,-1):
        o=sh(s*(half+.17),.05,1.02); n=dirv(s*(half+.17),.0); x=np.cross(R(0,1,0),n); prof=[(.0,.17),(.05,.16),(.06,.05),(.045,.0)]; M.patch(lambda u,v:(lambda q:o+n*q[0]+(x*np.cos(u*T)+R(0,1,0)*np.sin(u*T))*q[1])(np.array(prof[int(round(v*3))])),18,3,None,'head',tag='gear',uvf=sw_uv('frame'))
        for k in range(3): o2=sh(s*(.16+.13*k),-.56,1.012); d=dirv(s*(.16+.13*k),-.45); M.patch(lambda u,v:o2+R((u-.5)*.07,(v-.5)*.17,0)+d*.004,1,1,None,'head',tag='gear',uvf=sw_uv('rubber'))
    tube(M,[sh(y,y0,.97)+R(0,-.02,0) for y in np.linspace(-np.pi,np.pi,29)[:-1]],.075,7,'foam',closed=True)
    M.patch(lambda u,v:sh((u-.5)*.9,vt+.07+.0*v,1.0)+dirv((u-.5)*.9,.35)*(.02+.34*v*np.cos((u-.5)*2.6))+R(0,.05*v,0),14,3,'cloth','head',tag='helmet',two=True,uvf=lambda u,v:(.47+.06*u,.70))
def mxhelmet(H,a,W):
    """sculpted shell (mxsculpt.py) + goggles with their strap"""
    from build import sw_uv,RECT,RB,RI; import mxsculpt as X, os
    M=H['mesh']; e=(H['eye']['L']+H['eye']['R'])/2; c=R(0,e[1]+.16,e[2]-.88); T=2*np.pi; x0,y0,_,_=RECT['face']
    for k,h in (('shell',.24),('peak',.20),('bolt',.16)):
        F='/tmp/ch/mx_%s.npz'%k
        if not os.path.exists(F) or os.path.getmtime(F)<os.path.getmtime(X.__file__): np.savez(F,**dict(zip('pnt',X.mesh(k,h))))
        z=np.load(F); p,n,t=z['p'],z['n'],z['t']; px,m=X.charts(k,p,n,t); ok=m!='drop'; t,px,m=t[ok],px[ok],m[ok]; uv=np.stack([(x0+px[...,0]*1.)/2048,1-(y0+px[...,1])/1024],2)
        for i in range(3):
            for q in ('foam','frame','rubber'): w=m==q; uv[w,i]=sw_uv(q)((p[t[w,i],2]*.9)%1,(p[t[w,i],1]*.9)%1).T if False else np.array(sw_uv(q)(.5,.5))
        U,ui=np.unique(uv.reshape(-1,2).round(6),axis=0,return_inverse=True); ui=ui.reshape(-1,3); B=np.zeros((len(p),len(RB)),np.float32); B[:,RI['head']]=1
        for s in (1,-1): f=R(s,1,1); M.add(p*f*.96/10+c,n*f,t if s>0 else t[:,::-1],ui if s>0 else ui[:,::-1],U,B,'helmet')
    gb=e+R(0,.03,.33); W2,Ht=.80,.42
    def out(t): x=np.sign(np.cos(t))*abs(np.cos(t))**.60*W2; y=np.sign(np.sin(t))*abs(np.sin(t))**.68*Ht; y+=(.19*np.exp(-(x/.17)**2) if y<0 else -.03*(x/W2)**2); return x,y
    def gp(x,y,z=0.,k=1.): return gb+R(x*k,y*k,z-.42*(abs(x*k)/W2)**2.2-.05*(y/Ht)**2)
    M.patch(lambda u,v:gp(*out(u*T),z=.08-.46*v,k=1.0+.05*v),40,4,None,'head',tag='gear',two=True,uvf=sw_uv('foam')); M.patch(lambda u,v:(lambda q:gp(q[0]*v,q[1]*v,z=.10))(out(u*T)),40,6,None,'head',tag='gear',two=True,uvf=sw_uv('visor'))
    tube(M,[gp(*out(i/40*T),z=.09,k=1.03) for i in range(40)],.062,8,'frame',closed=True); tube(M,[gp(*out(i/40*T),z=.135,k=.955) for i in range(40)],.018,5,'red',closed=True)
    def rad(yaw,y,off):   # outside of the shell in one direction, at a height
        lo,hi=4.,24.
        for _ in range(24): m=(lo+hi)/2; q=float(X.body(*[np.array([w]) for w in (abs(np.sin(yaw))*m,y,np.cos(yaw)*m)])[0]); lo,hi=(m,hi) if q<off else (lo,m)
        return lo
    for s in (1,-1):
        a0=gp(s*W2*1.05,.0,.04)
        def st(u,v,s=s,a0=a0): y=s*(1.36+(np.pi-1.36)*u); h=.15+.2*u+(v-.5)*3.0; r=rad(y,h,.34)*.096; q=c+R(np.sin(y)*r,h*.096,np.cos(y)*r); w=min(1,u/.09); return (a0+R(0,(v-.5)*.38,0))*(1-w)+q*w
        M.patch(lambda u,v:st(u,v),26,4,None,'head',tag='gear',two=True,uvf=sw_uv('frame'))
        for k in (.18,.70): M.patch(lambda u,v:st(.10+.90*u,k+.12*v)+dirv(s*(1.36+1.7*u),0)*.012,24,1,None,'head',tag='gear',two=True,uvf=sw_uv('red'))
# ---------------------------------------------------------------- pictures
def textures(cid,C):
    from build import im,RECT,CROP,SW,OUT
    K=C['cloth']; o=im('outfit_'+C['outfit']+'.jpg'); g=im('outfit_'+C['outfit']+'_dye.jpg').mean(2); nm=im('outfit_'+C['outfit']+'_normal.jpg'); S=2048; o,nm=[cv2.resize(q,(S,S),interpolation=cv2.INTER_CUBIC) for q in (o,nm)]; g=cv2.resize(g,(S,S),interpolation=cv2.INTER_CUBIC); yy,xx=np.mgrid[0:S,0:S].astype(np.float32); bgr=lambda c:np.array(c[::-1],np.float32)/255
    hsv=cv2.cvtColor(o,cv2.COLOR_BGR2HSV); rng=np.random.default_rng(abs(hash(cid))%9999 if False else len(cid)*7); noise=cv2.GaussianBlur(rng.normal(0,1,(S,S)).astype(np.float32),(0,0),1.1); noise/=noise.std(); big=cv2.resize(cv2.GaussianBlur(rng.normal(0,1,(128,128)).astype(np.float32),(0,0),3),(S,S),interpolation=cv2.INTER_CUBIC); big/=big.std()
    lum=cv2.GaussianBlur((nm[:,:,2]-nm[:,:,2].mean()),(0,0),2)*1.6; fold=np.clip(1+(nm[:,:,1]-.5)*.55+lum*.4,.55,1.4)     # folds painted in softly from the normal map
    weave=1+.05*np.sin(xx*2.2)*np.sin(yy*2.2)+.04*noise
    blue=(hsv[:,:,0]>185)&(hsv[:,:,0]<235)&(hsv[:,:,1]>.12)
    def plaid(c1,c2,c3,p=78): 
        b=lambda t,w,o=0:(np.abs(((t/p+o)%1)-.5)<w/2).astype(np.float32); a=.5*(b(xx,.46)+b(yy,.46)); col=bgr(c1)[None,None]*(1-a[...,None])+bgr(c2)*a[...,None]; l=np.maximum(b(xx,.05,.5),b(yy,.05,.5))*.55+np.maximum(b(xx,.03,.27),b(yy,.03,.27))*.25; tw=.92+.08*np.sin((xx+yy)*1.5); return (col*(1-l[...,None])+bgr(c3)*l[...,None])*tw[...,None]
    out=o.copy(); jeans=None
    if C['outfit'] in('male_casualsuit03','male_casualsuit05'):
        cloth=(cv2.medianBlur((o.max(2)*255).astype(np.uint8),5)>9); cloth&=~((yy>.965*S)&((xx>.83*S) if C['outfit'][-1]=='3' else False))&~((yy<.03*S)&(xx>.80*S)&(C['outfit'][-1]=='5')); nl,lb=cv2.connectedComponents(cloth.astype(np.uint8)); jmask=np.zeros((S,S),bool); ves=np.zeros((S,S),bool); grad=np.abs(o[:,:,2]-cv2.blur(o[:,:,2],(31,31)))
        for q in range(1,nl):
            c=lb==q; k=c.sum()
            if k<900: continue
            h,sa=np.median(hsv[:,:,0][c]),np.median(hsv[:,:,1][c])
            if 190<h<235 and sa>.25: jmask|=c
            elif C['outfit'][-1]=='5' and np.mean(grad[c])<.035: ves|=c
        pl=plaid(K['c1'],K['c2'],K['c3']); sh=cloth&~jmask&~ves; out[sh]=(pl*fold[...,None]*weave[...,None])[sh]
        if ves.any(): out[ves]=(bgr(K['vest'])[None,None]*(g/np.median(g[ves]))[...,None]*fold[...,None]*weave[...,None]*(1+.05*big[...,None]))[ves]
        jeans=jmask&cloth
    elif C['outfit']=='male_casualsuit06':
        j=np.zeros((S,S),bool); j[int(.42*S):,:]=True; jeans=j&blue; w=~jeans; keep=cv2.dilate(jeans.astype(np.uint8),np.ones((5,5)))>0; w&=~((yy>.42*S)&keep); out[w]=(bgr(K['tee'])[None,None]*fold[...,None]*weave[...,None]*(1+.05*big[...,None]))[w]
    elif C['outfit']=='male_worksuit01':
        white=(o.min(2)>.8)&(yy<.4*S)&(xx>.3*S); den=(hsv[:,:,1]>.15)&~white; out[white]=(bgr(K['tee'])[None,None]*fold[...,None]*weave[...,None])[white]; out[den]=(bgr(K['bib'])[None,None]*(g/np.median(g[den]))[...,None]**1.6*fold[...,None]*weave[...,None]*(1+.08*big[...,None]))[den]
    elif C['outfit']=='male_casualsuit01':
        sho=(yy<.27*S)&(xx<.32*S)|((yy>.10*S)&(yy<.21*S)&(xx>.70*S)); q=~sho; out[q]=(bgr(K['suit'])[None,None]*fold[...,None]*(.92+.08*np.sin(xx*1.1+yy*1.1))[...,None]*(1+.03*noise[...,None]))[q]
        band=q&(xx<.32*S)&(np.abs(((yy/S-.62)%.5))<.012); out[band]=(bgr(K['band'])[None,None]*fold[...,None])[band]
    if jeans is not None: out[jeans]=np.clip(o*np.array(K['jeans'][::-1],np.float32),0,1)[jeans]; jl=out[jeans].mean(1,keepdims=True); out[jeans]=(out[jeans]*.62+jl*.38)*.88
    # wear and dust on the lot
    dirt=np.clip(big*.5+.1,0,1)*.16; out=out*(1-dirt[...,None])+np.array([.30,.40,.50],np.float32)*dirt[...,None]*.9
    AT=np.zeros((1024,2048,3),np.float32); NT=np.zeros((1024,2048,3),np.float32); NT[:]=(1,.5,.5); RT=np.full((1024,2048),.92,np.float32)
    def put(r,img,n=None,rough=None):
        x,y,w,h=RECT[r]; AT[y:y+h,x:x+w]=cv2.resize(img,(w,h),interpolation=cv2.INTER_AREA)
        if n is not None: NT[y:y+h,x:x+w]=cv2.resize(n,(w,h),interpolation=cv2.INTER_AREA)
        if rough is not None: RT[y:y+h,x:x+w]=rough
    put('outfit',np.clip(out,0,1),nm)
    # skin: photographic picture, beard grown on the jaw, sun and grime
    sk=cv2.resize(im('skin_'+C['skin']+'.jpg'),(S,S)); sk=np.clip(sk**1.12*np.array([.80,.84,.90],np.float32),0,1)
    if C.get('beard'):
        col,dens,ln=C['beard']; m=beard_mask(); h=np.zeros((S,S),np.float32); base=m*dens
        n1=cv2.GaussianBlur(rng.normal(0,1,(S,S)).astype(np.float32),(0,0),.8); n1/=n1.std(); st=cv2.filter2D(rng.normal(0,1,(S,S)).astype(np.float32),-1,cv2.getGaussianKernel(9,2.2)@np.ones((1,1),np.float32)); st/=st.std()
        hair=np.clip(.62+.30*n1+.25*st,0,1); al=np.clip(base*1.25-(1-hair)*.45*(1-base*.4),0,1)[...,None]; tone=bgr(col)[None,None]*(.70+.42*np.clip(.5+.4*n1,0,1))[...,None]; sk=sk*(1-al)+tone*al; C['_b']=(base,n1)
    gl=cv2.GaussianBlur(sk,(0,0),6).mean(2); hp=sk.mean(2)-gl; gx=cv2.Sobel(hp,cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(hp,cv2.CV_32F,0,1,ksize=3); sn=np.dstack([np.ones_like(hp),np.clip(.5-gy*1.1,0,1),np.clip(.5-gx*1.1,0,1)])  # BGR: z,y,x
    if C.get('gloves'): gc=bgr(C['gloves']); 
    for r,(a0,b0,a1,b1) in CROP.items():
        s=np.s_[int(b0*S):int(b1*S),int(a0*S):int(a1*S)]; q=sk[s]; k=.55
        if C.get('gloves') and r=='hands': q=(gc[None,None]*(.8+2.2*q.mean(2)/q.mean()*.2+.10*noise[s][...])[...,None]); k=.75
        elif C.get('gloves') and r=='torso': q=q*.0+bgr(K['suit'])*(1+.06*noise[s])[...,None]; k=.92
        put(r,np.clip(q,0,1),sn[s],k)
    if C.get('_b'): 
        a0,b0,a1,b1=CROP['face']; b=cv2.resize(C['_b'][0][int(b0*S):int(b1*S),int(a0*S):int(a1*S)],(512,1024)); x,y,w,h=RECT['face']; RT[y:y+h,x:x+w]=RT[y:y+h,x:x+w]*(1-b)+.9*b
    put('shoes',im('outfit_'+C['shoes']+'.jpg')*.75,None,.75); put('eyes',im('eyes_'+C['eyes']+'.png'),None,.12)
    if 'fedora' in C['wear']: h=im('outfit_fedora01.jpg'); l=h.mean(2); put('hat',np.clip(bgr(C['hat'])[None,None]*(l/np.median(l))[...,None]**.8,0,1.),im('outfit_fedora01_normal.jpg'),.95)
    # cap cloth (seams, stitching, washed-out edges) or helmet paint
    N=256; y2,x2=np.mgrid[0:N,0:N].astype(np.float32)/N; v=1-y2
    if 'mxhelmet' in C['wear']:   # the face is behind a balaclava and goggles: its part of the picture carries the helmet
        import mxsculpt; hA,hR=mxsculpt.paint(); x,y,w,h=RECT['face']; AT[y:y+h,x:x+w]=hA[:,:,::-1]; RT[y:y+h,x:x+w]=hR; NT[y:y+h,x:x+w]=(1,.5,.5)
    elif 'helmet' in C['wear']:
        q=np.zeros((N,N,3),np.float32); q[:]=(.80,.82,.83); d=np.abs(x2-.5); st=(d<.030)|((d>.045)&(d<.055)); q[st&(v>.45)]=bgr((176,60,24)); sw=(np.abs(v-(.40+.35*np.abs(x2-.5)*2))<.045); q[sw]=bgr((30,34,40)); sw=(np.abs(v-(.325+.35*np.abs(x2-.5)*2))<.018); q[sw]=bgr((176,60,24)); q[v<.13]=bgr((30,34,40)); q*=(1-.05*np.clip(rng.normal(0,1,(N,N,1)),0,2)).astype(np.float32); put('cloth',q,None,.22)
    else:
        q=np.zeros((N,N,3),np.float32); q[:]=bgr(C.get('cap',(40,38,34))); wv=1+.10*np.sin(x2*N*2.1)*np.sin(y2*N*2.1)+.05*rng.normal(0,1,(N,N)); q*=wv[...,None].astype(np.float32); cr=v>.42
        for k in range(6): s=np.abs(((x2-.5)*.98-(k/6-.5)+.5)%1-.5); q[cr&(s<.0045)]*=.45; q[cr&(np.abs(s-.012)<.003)&((y2*N%6)<3.5)]*=1.7
        for k in range(6): q[(~cr)&(np.abs(v-.05-.05*k)<.0035)&((x2*N%6)<3.8)]*=1.55
        f=cr&(((x2-.5)/.042)**2+((v-.60)/.066)**2<1); q[f]=bgr((150,134,100)); f2=cr&(((x2-.5)/.036)**2+((v-.60)/.057)**2<1); q[f2]=bgr((46,42,36)); pk=v<.632-np.abs(((x2-.5)/.016+.4)%2-1)*.030; q[f2&pk&(v>.560)]=bgr((168,96,40)); q[(np.abs(v-.40)<.012)]*=.7; q+=(np.clip(rng.normal(0,1,(16,16)),0,2).astype(np.float32)*.0).max(); fade=cv2.resize(rng.random((9,9)).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC); q=q*(.85+.35*fade[...,None]); put('cloth',np.clip(q,0,1),None,.93)
    x,y,w,h=RECT['sw']
    for n,(i,c,r) in SW.items():
        c,r=C.get('sw',{}).get(n,(c,r)); AT[y+(i//4)*32:y+(i//4)*32+32,x+(i%4)*32:x+(i%4)*32+32]=bgr(c); RT[y+(i//4)*32:y+(i//4)*32+32,x+(i%4)*32:x+(i%4)*32+32]=r
    lin=np.clip(AT,0,1); W8=lambda f,a,q:cv2.imwrite(OUT+f,(np.clip(a,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
    W8(cid+'.webp',lin,84); W8(cid+'-lo.webp',cv2.resize(lin,(1024,512),interpolation=cv2.INTER_AREA),82); W8(cid+'-n.webp',cv2.resize(NT,(1024,512),interpolation=cv2.INTER_AREA),82); W8(cid+'-r.webp',cv2.resize(np.dstack([np.zeros_like(RT),RT,np.zeros_like(RT)]),(512,256),interpolation=cv2.INTER_AREA),80)
_bm=None
def beard_mask():
    """jaw, chin, upper lip and sideburns on the skin picture, from the 3D position of every skin point"""
    global _bm
    if _bm is not None: return _bm
    from human import shape,BA; v=shape({Y:1}); e=(joint(v,'eye.L____head')+joint(v,'eye.R____head'))/2; f=BA['faceVerts'].reshape(-1,4)[:13378]; u=BA['faceUVs'].reshape(-1,4)[:13378]; uv=BA['uvs'].reshape(-1,2); S=2048; pos=np.zeros((S,S,3),np.float32); 
    sel=(v[f][:,:,1].mean(1)>e[1]-2.2)&(uv[u][:,:,0].min(1)>.60)
    for a,b in zip(f[sel],u[sel]):
        for tri in ((0,1,2),(0,2,3)):
            p=uv[b[list(tri)]]*[S,-S]+[0,S]; q=v[a[list(tri)]]-e; x0,y0=np.floor(p.min(0)).astype(int); x1,y1=np.ceil(p.max(0)).astype(int); X,Yy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
            if abs(d)<1e-9: continue
            l0=((p[1,1]-p[2,1])*(X-p[2,0])+(p[2,0]-p[1,0])*(Yy-p[2,1]))/d; l1=((p[2,1]-p[0,1])*(X-p[2,0])+(p[0,0]-p[2,0])*(Yy-p[2,1]))/d; l2=1-l0-l1; ok=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)&(X>=0)&(X<S)&(Yy>=0)&(Yy<S); P=l0[...,None]*q[0]+l1[...,None]*q[1]+l2[...,None]*q[2]; pos[Yy[ok],X[ok]]=P[ok]
    has=np.abs(pos).sum(2)>0; x,y,z=np.abs(pos[:,:,0]),pos[:,:,1],pos[:,:,2]; sm=lambda a,b,t:np.clip((t-a)/(b-a),0,1)**2*(3-2*np.clip((t-a)/(b-a),0,1))
    # upper edge of the beard: just under the nose in the middle, dropping across the cheek, rising to the sideburn
    top=np.where(x<.30,-.50,-.50-.42*np.clip((x-.30)/.30,0,1)); top=np.maximum(top,-.95+1.10*np.clip((-.34-z)/.42,0,1)); m=sm(.09,-.07,y-top); m*=sm(-1.95,-1.50,y+.35*np.clip(-z-.2,0,1)); back=sm(-.86,-.74,z); m*=back*sm(.80,.73,x)
    lip=np.exp(-((x/.27)**4))*np.exp(-(((y+.735)/.085)**4)); m*=1-.95*lip; m[~has]=0; _bm=cv2.GaussianBlur(m.astype(np.float32),(0,0),5); return _bm
