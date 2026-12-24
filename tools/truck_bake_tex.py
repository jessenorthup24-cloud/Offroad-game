#!/usr/bin/env python3
"""Bakes the truck's own textures into assets/truck/ (all procedural, tileable).
grime.webp  R = spatter order field (droplet appears once mud amount exceeds the value) G = grunge + fine scratches  B = clump height
mudn.webp   RG = tangent normal of the clump/grain height, B = fine grain
tyre.webp   RG = tangent normal of the sidewall relief (x = 1/3 circumference, y = bead->shoulder), B = height (dirt catches in the low parts)"""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R=np.random.default_rng(11); OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'assets','truck')
def noise(n,beta,lo=1,hi=1e9):                     # tileable coloured noise, unit range
    f=np.fft.fftfreq(n)*n; r=np.hypot(*np.meshgrid(f,f)); r[0,0]=1; a=r**-beta*(r>=lo)*(r<=hi); a[0,0]=0
    x=np.real(np.fft.ifft2(np.fft.fft2(R.standard_normal((n,n)))*a)); lo_,hi_=np.percentile(x,[.5,99.5]); return np.clip((x-lo_)/(hi_-lo_),0,1)
def normal(h,s): dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; l=1/np.sqrt(dx*dx+dy*dy+1); return -dx*l,dy*l
n=1024
# --- clumps: ridged billows with a cracked, lumpy top
c=noise(n,1.7,3); r=1-np.abs(noise(n,1.5,5)*2-1); d=noise(n,1.6,16); clump=np.clip(.46*c+.36*r**1.5+.18*d,0,1); clump=(clump-clump.min())/(np.ptp(clump))
rank=np.argsort(np.argsort(clump.ravel())).reshape(n,n)/(n*n)                       # equalised so coverage == threshold
# --- spatter: droplets, larger ones ragged, clustered; field = amount at which each shows up
sp=np.ones((n,n)); dens=noise(n,1.8,2,12)
yy,xx=np.mgrid[-34:35,-34:35]
for i in range(30000):
    x,y=R.integers(0,n,2); t=R.random()**.8
    if R.random()>dens[y,x]**1.6*1.4: continue
    q=min(15,.7+.62*R.pareto(1.45)); st=1+.9*R.random()**3; a=R.normal(1.57,.55); ca,sa=np.cos(a),np.sin(a)
    u=(xx*ca+yy*sa)/st; v=-xx*sa+yy*ca; an=np.arctan2(v,u); am=min(1,q/6); rag=1+am*(.10*np.sin(an*2+R.random()*6)+.09*np.sin(an*5+R.random()*6)+.06*np.sin(an*9+R.random()*6)+.04*np.sin(an*14+R.random()*6))
    k=np.hypot(u,v)/(q*rag); val=np.where(k<1,t*.92+.08*k*k,1.0); iy=(yy+y)%n; ix=(xx+x)%n; sp[iy,ix]=np.minimum(sp[iy,ix],val)
# --- grunge + scratches
g=.55*noise(n,1.3,2)+.45*noise(n,.7,30)
im=Image.new('L',(n,n),0); dr=ImageDraw.Draw(im)
for i in range(420):
    x,y=R.random(2)*n; a=R.normal(0,.35) if R.random()<.7 else R.random()*3.14; L=8+R.pareto(1.3)*30; L=min(L,420); w=1; b=int(60+R.random()*150); p=[(x,y)]
    for s in range(6): x+=np.cos(a)*L/6; y+=np.sin(a)*L/6; a+=R.normal(0,.03); p.append((x,y))
    for ox in(-n,0,n):
        for oy in(-n,0,n): dr.line([(q[0]+ox,q[1]+oy) for q in p],fill=b,width=w)
sc=np.asarray(im.filter(ImageFilter.GaussianBlur(.5)))/255.
G=np.clip(g*.62+sc*.55,0,1)
Image.fromarray((np.stack([sp,G,rank],2)*255).astype('uint8')).save(OUT+'/grime.webp',quality=86,method=6)
fine=noise(n,.55,40); h=clump*1.0+.018*fine; nx,ny=normal(h,26)
N=np.stack([nx*.5+.5,ny*.5+.5,fine],2); Image.fromarray((np.clip(N,0,1)*255).astype('uint8')).resize((512,512),Image.LANCZOS).save(OUT+'/mudn.webp',quality=90,method=6)
# --- tyre sidewall, 2048x640 working, y=0 bead .. y=1 shoulder (image top = shoulder)
W,H=2048,640; h=Image.new('L',(W,H),90); d=ImageDraw.Draw(h); Y=lambda v:int((1-v)*H)
for v,w,k in [(.05,5,150),(.09,3,120),(.30,4,135),(.325,2,120),(.74,4,140),(.765,2,120)]: d.rectangle([0,Y(v)-w,W,Y(v)+w],fill=k)
F=lambda s,b=True: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if b else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
def text(s,x,v,size,fill,stretch=1.0,b=True,outline=0):
    f=F(size,b); bb=f.getbbox(s); t=Image.new('L',(bb[2]-bb[0]+20,bb[3]-bb[1]+20),0); td=ImageDraw.Draw(t); td.text((10-bb[0],10-bb[1]),s,font=f,fill=255,stroke_width=outline,stroke_fill=120 if outline else None); t=t.resize((int(t.width*stretch),t.height),Image.LANCZOS); h.paste(fill,(int(x-t.width/2),Y(v)-t.height//2),t)
for i in range(0,W,16): d.rectangle([i,Y(.735),i+6,Y(.335)],fill=97)                      # fine radial serration behind the lettering band
d.rectangle([90,Y(.70),1130,Y(.37)],fill=90)
text('TRAILHOLD',470,.535,150,205,.70); text('M/T',985,.535,150,205,1.0)
d.rectangle([1210,Y(.66),1990,Y(.655)],fill=140)
text('40x14.50 R17 LT',1600,.60,72,170); text('TREADWEAR 180   LOAD RANGE D   121Q',1600,.50,34,150,1,False); text('TUBELESS   STEEL BELTED RADIAL   MAX LOAD 1450 KG',1600,.435,30,150,1,False)
text('ROTATION  >>>',640,.20,44,150); text('MUD TERRAIN   3-PLY SIDEWALL',1560,.20,42,150)
for i in range(0,W,64): d.polygon([(i+4,Y(.985)),(i+44,Y(.985)),(i+36,Y(.80)),(i+12,Y(.80))],fill=150)   # shoulder scallops
a=np.asarray(h.filter(ImageFilter.GaussianBlur(1.6))).astype(float)/255; a+=.012*R.standard_normal(a.shape); nx,ny=normal(a,9)
t=np.stack([nx*.5+.5,ny*.5+.5,a],2); Image.fromarray((np.clip(t,0,1)*255).astype('uint8')).resize((1024,320),Image.LANCZOS).save(OUT+'/tyre.webp',quality=90,method=6)
s=Image.new('RGB',(1536,1100)); s.paste(Image.open(OUT+'/grime.webp').resize((768,768)),(0,0)); s.paste(Image.open(OUT+'/mudn.webp').resize((768,768)),(768,0)); s.paste(Image.open(OUT+'/tyre.webp'),(0,770)); s.save('/tmp/trucktex.png')
