"""Picture atlas for the hula dancer: warm painted skin, made-up face, raffia, hair, leaves, print cloth, wood, sand, brass, petals. BGR floats."""
import numpy as np, cv2; from human import *
def run(q):
    R=q['RECT']; rng=np.random.default_rng(5); S=1024; T=np.zeros((S,S,3),np.float32); RO=np.full((S,S),.5,np.float32); B=lambda r,g,b:np.array([b,g,r],np.float32)/255; TX=A+'textures/'
    def noise(w,h,sx,sy): n=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),sigmaX=max(sx,.01),sigmaY=max(sy,.01)); return n/n.std()
    def put(n,im,ro): x,y,w,h=R[n]; T[y:y+h,x:x+w]=im; RO[y:y+h,x:x+w]=ro
    sk=B(176,112,70)
    # ---- face: the scan's own shading laid over one even painted tone, so it meets the plain body without a seam
    x,y,w,h=R['face']; F=q['FX']; s=cv2.imread(TX+'skin_young_asian_female.jpg').astype(np.float32)/255; n=2048; crop=s[int(F[1]*n):int(F[3]*n),int(F[0]*n):int(F[2]*n)]; H0,W0=crop.shape[:2]
    UV=BA['uvs'].reshape(-1,2); f=BA['faceVerts'].reshape(-1,4)[:13378]; uf=BA['faceUVs'].reshape(-1,4)[:13378]; v=q['X0']; eL,eR=joint(v,'eye.L____head'),joint(v,'eye.R____head'); e=(eL+eR)/2
    pos=np.zeros((H0,W0,3),np.float32); has=np.zeros((H0,W0),bool); fu=UV[uf]; sel=(fu[:,:,0]>F[0]-.003).all(1)&(1-fu[:,:,1]>F[1]-.003).all(1)&(1-fu[:,:,1]<F[3]+.003).all(1)
    for a,b in zip(f[sel],uf[sel]):
        for t in ((0,1,2),(0,2,3)):
            p=np.stack([(UV[b[list(t)],0]-F[0])*n,(1-UV[b[list(t)],1]-F[1])*n],1); z=v[a[list(t)]]-e; x0,y0=np.floor(p.min(0)).astype(int); x1,y1=np.ceil(p.max(0)).astype(int); X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); d=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
            if abs(d)<1e-9: continue
            l0=((p[1,1]-p[2,1])*(X-p[2,0])+(p[2,0]-p[1,0])*(Y-p[2,1]))/d; l1=((p[2,1]-p[0,1])*(X-p[2,0])+(p[0,0]-p[2,0])*(Y-p[2,1]))/d; l2=1-l0-l1; ok=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)&(X>=0)&(X<W0)&(Y>=0)&(Y<H0); pos[Y[ok],X[ok]]=(l0[...,None]*z[0]+l1[...,None]*z[1]+l2[...,None]*z[2])[ok]; has[Y[ok],X[ok]]=True
    px,py,pz=pos[...,0],pos[...,1],pos[...,2]; ax=np.abs(px); g=cv2.GaussianBlur(crop,(0,0),2); med=np.median(crop[(ax<.8)&(np.abs(py+.5)<.5)&has],0); rel=np.clip(g/med,.55,1.18); im=sk*(1+(rel-1)*.55)
    sm=lambda a,b,t:(lambda k:k*k*(3-2*k))(np.clip((t-a)/(b-a),0,1)); out=has&((py>1.05)|(pz<-.75)|(py<-1.75)); k=cv2.GaussianBlur(out.astype(np.float32),(0,0),22)[...,None]; im=im*(1-k)+sk*k
    front=has&(pz>-.6); mix=lambda m,c:(im*(1-m[...,None])+c*m[...,None])
    ch=np.exp(-(((ax-.52)/.26)**2+((py+.38)/.20)**2))*front; im=mix(ch*.40,B(196,92,64)); im=mix(np.exp(-(((ax)/.10)**2+((py+.22)/.30)**2))*front*.22,B(222,160,112))      # blush, light down the nose
    sat=crop[...,2]-crop[...,1]; lips=cv2.GaussianBlur(((sat>np.median(sat[front])+.085)&(ax<.36)&(py<-.52)&(py>-1.0)&front).astype(np.float32),(0,0),3); im=mix(np.clip(lips*1.15,0,1)*.88,B(178,44,42)*(.80+.35*np.clip(rel.mean(2,keepdims=True),0,1.2)))
    ex=abs(eL[0]-e[0]); dx=ax-ex
    lid=np.exp(-((dx-.02)/.30)**4)*np.exp(-((py-.17-.02*dx)/.085)**2)*front; im=mix(lid*.42,B(110,62,42)); up=.085-.75*dx*dx+.05*dx; ln=np.exp(-((py-up)/.019)**2)*sm(-.19,-.10,dx)*sm(.27,.17,dx)*front; im=mix(np.clip(ln*1.1,0,1)*.92,B(20,13,11)); lw=-.105+.55*dx*dx; ln=np.exp(-((py-lw)/.016)**2)*sm(-.18,-.08,dx)*sm(.28,.18,dx)*front; im=mix(ln*.5,B(40,24,18))
    by=.325+.10*np.clip((dx+.18)/.32,0,1)-.55*np.clip(dx-.12,0,1)**1.3; bw=.042*sm(-.22,-.10,dx)*(1-.6*sm(.05,.38,dx)); br=sm(1.15,.45,np.abs(py-by)/np.maximum(bw,.004))*sm(-.21,-.13,dx)*sm(.38,.28,dx)*front; im=mix(br*.80,B(34,21,15))
    hl=has&((py>.95)|(pz<-1.0)); im=mix(cv2.GaussianBlur(hl.astype(np.float32),(0,0),14)*sm(.5,1.1,py)*.8,B(28,18,13))        # shaded under the hair
    put('face',cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA),cv2.resize((.46-.20*np.clip(lips,0,1)).astype(np.float32),(w,h)))
    x,y,w,h=R['eyes']; ey=cv2.imread(TX+'eyes_brown.png').astype(np.float32)/255; ey=cv2.resize(ey[...,:3],(w,h),interpolation=cv2.INTER_AREA); put('eyes',np.clip(ey*1.08,0,1),.10)
    # ---- strands
    x,y,w,h=R['raffia']; yy=np.linspace(0,1,h)[:,None]; st=noise(w,h,1.1,90)*.5+noise(w,h,4,160)*.6; im=B(196,152,74)*(1+.19*st[...,None]); im=im*(1-.25*sm(.75,1,yy)[...,None])*(.80+.20*sm(0,.12,yy))[...,None]; gr=np.clip(noise(w,h,16,400)*.5-.25,0,.75)[...,None]; im=im*(1-gr)+B(122,128,48)*(1+.2*st[...,None])*gr; put('raffia',np.clip(im,0,1),.58)
    x,y,w,h=R['hair']; st=noise(w,h,.9,120)*.6+noise(w,h,3.5,200)*.7; im=B(26,17,13)*(1+.42*st[...,None]); im+=B(70,44,30)*np.clip(noise(w,h,1.2,140)-1.2,0,1)[...,None]*.6; put('hair',np.clip(im,.012,1),.34)
    x,y,w,h=R['leaf']; xx=np.linspace(0,1,w)[None]; yy=np.linspace(0,1,h)[:,None]; vein=np.exp(-((((xx*4)%1)-.5)/.05)**2); im=B(48,82,30)*(1+.16*noise(w,h,1.2,50)[...,None]+.10*noise(w,h,20,60)[...,None]); im=im*(1-.0*vein[...,None])+B(120,150,70)*.35*vein[...,None]; put('leaf',np.clip(im,0,1),.36)
    # ---- wrap print: white hibiscus outlines and leaves on deep red
    x,y,w,h=R['fabric']; Z=2; im=np.zeros((h*Z,w*Z,3),np.float32); im[:]=B(150,24,30)
    for i in range(26):
        cx,cy,r,a0=rng.random()*w*Z,rng.random()*h*Z,(26+rng.random()*22)*Z*.5,rng.random()*6.28
        for ox in (-w*Z,0,w*Z):
            for oy in (-h*Z,0,h*Z):
                c=np.array([cx+ox,cy+oy])
                if (c<-60).any() or (c>max(w,h)*Z+60).any(): continue
                if i%3==2: cv2.ellipse(im,tuple(int(k) for k in c),(int(r),int(r*.32)),np.degrees(a0),0,360,B(226,150,52).tolist(),-1,cv2.LINE_AA); continue
                for k in range(5): a=a0+k*1.2566; p=c+np.array([np.cos(a),np.sin(a)])*r*.55; cv2.ellipse(im,tuple(int(t) for t in p),(int(r*.55),int(r*.36)),np.degrees(a),0,360,B(240,232,216).tolist(),-1,cv2.LINE_AA)
                cv2.circle(im,tuple(int(k) for k in c),int(r*.17),B(224,150,40).tolist(),-1,cv2.LINE_AA)
    im=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA); fold=noise(w,h,9,60)[...,None]; put('fabric',np.clip(im*(1+.07*fold),0,1),.62)
    x,y,w,h=R['wood']; xx,yy=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h)); gn=np.sin((yy*46+3.2*noise(w,h,60,14)+2*np.sin(xx*5)))*.5+noise(w,h,40,.8)*.35; im=B(112,58,28)*(1+.26*gn[...,None])*(1+.10*noise(w,h,50,50)[...,None]); put('wood',np.clip(im,0,1),.24)
    x,y,w,h=R['sand']; im=B(214,184,138)*(1+.10*noise(w,h,.7,.7)[...,None]+.05*noise(w,h,6,6)[...,None]); put('sand',np.clip(im,0,1),.92)
    x,y,w,h=R['brass']; from PIL import Image,ImageDraw,ImageFont; Z=4; pi=Image.new('RGB',(w*Z,h*Z),(196,150,70)); d=ImageDraw.Draw(pi); d.rectangle((14,14,w*Z-15,h*Z-15),outline=(74,48,16),width=7); d.text((w*Z/2,h*Z/2),'ALOHA',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',250),fill=(58,36,12),anchor='mm'); im=cv2.resize(np.asarray(pi)[:,:,::-1].astype(np.float32)/255,(w,h),interpolation=cv2.INTER_AREA)*(1+.05*noise(w,h,30,.6)[...,None]); put('brass',np.clip(im,0,1),.28)
    # ---- petals: left half frangipani (white, yellow throat), right half red hibiscus. v = 0 at the heart
    x,y,w,h=R['petal']; v_=1-np.linspace(0,1,h)[:,None]; hw=w//2; u=np.linspace(-1,1,hw)[None]; k=sm(.62,.05,v_+.10*u*u)[...,None]; a=B(248,243,232)*(1-k)+B(250,186,44)*k; a=a*(1-.10*np.abs(u)[...,None]**3)*(1+.02*noise(hw,h,2,20)[...,None]); u2=np.linspace(-1,1,w-hw)[None]; k=sm(.40,.02,v_)[...,None]; b=B(206,24,34)*(1-k)+B(92,4,22)*k; b=b*(1+.13*np.cos(u2*16)*sm(0,.4,v_)*sm(1,.6,v_))[...,None]; put('petal',np.clip(np.concatenate([a,b],1),0,1),.42)
    x,y,w,h=R['sw']; cols=dict(skin=(sk,.46),skin2=(sk*.8,.46),white=(B(236,226,208),.3),yellow=(B(246,190,50),.5),brass=(B(196,150,70),.28),black=(B(14,14,14),.4),coral=(B(200,70,60),.4),pink=(B(236,150,160),.4))
    for i,n_ in enumerate(q['SWN']): T[y:y+h,x+i*32:x+i*32+32]=cols[n_][0]; RO[y:y+h,x+i*32:x+i*32+32]=cols[n_][1]
    O='/home/claude/offroad-game/assets/hula/'; os.makedirs(O,exist_ok=True); cv2.imwrite(O+'hula.webp',(np.clip(T,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88]); ro=cv2.resize(np.dstack([0*RO,RO,0*RO]),(256,256),interpolation=cv2.INTER_AREA); cv2.imwrite(O+'hula-r.webp',(ro*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]); cv2.imwrite('/tmp/hula/atlas.jpg',(np.clip(T,0,1)*255).astype(np.uint8))
import os
