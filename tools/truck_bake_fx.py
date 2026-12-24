#!/usr/bin/env python3
"""Bakes assets/truck/fx.webp: 4x2 atlas of 256px particle tiles. RG = pseudo-normal, B = density.
0-3 billowing puffs, 4 droplet sheet, 5 coarse splatter sheet, 6 streak (spark / jet), 7 foam ring (lies on water)"""
import numpy as np, os
from PIL import Image
R=np.random.default_rng(5); N=256; OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'assets','truck','fx.webp')
f=np.fft.fftfreq(N)*N; rr=np.hypot(*np.meshgrid(f,f)); rr[0,0]=1
def noise(b,lo=1): a=rr**-b*(rr>=lo); a[0,0]=0; x=np.real(np.fft.ifft2(np.fft.fft2(R.standard_normal((N,N)))*a)); l,h=np.percentile(x,[1,99]); return np.clip((x-l)/(h-l),0,1)
y,x=np.mgrid[0:N,0:N]/(N-1)*2-1; r=np.hypot(x,y)
def blur(a,s): g=np.exp(-2*(np.pi*rr*s/N)**2); g[0,0]=1; return np.real(np.fft.ifft2(np.fft.fft2(a)*g))
def tile(d,h,k): gx,gy=np.gradient(h,axis=1)*k,-np.gradient(h,axis=0)*k; l=1/np.sqrt(gx**2+gy**2+1); return np.stack([-gx*l*.5+.5,-gy*l*.5+.5,np.clip(d,0,1)],2)
T=[]
def warp(a,k):                                                                          # domain-warped lookup: turbulent wisps
    u,v=(noise(2.0,2)-.5)*k,(noise(2.0,2)-.5)*k; iy=((y+v+1)/2*(N-1)).astype(int)%N; ix=((x+u+1)/2*(N-1)).astype(int)%N; return a[iy,ix]
for i in range(4): # soft turbulent dust: warped fbm inside a lopsided falloff
    a=R.random()*6.283; e=np.hypot(x*(1+.25*np.cos(a))+.10*np.cos(a),y*(1+.25*np.sin(a))+.10*np.sin(a)); lump=warp(noise(1.9,3),.55); fine=warp(noise(1.5,8),.35)
    env=np.clip(1-warp(np.clip(e,0,1.2),.38)*1.12,0,1); env=env*env*(3-2*env)*np.clip((.97-r)*3,0,1); d=blur(np.clip(env*(.30+1.0*lump+.45*(fine-.4)),0,1),1.2); T.append(tile(d,blur(d+.6*env,7)*52,1.0))
def drops(n,rmax,spread,stretch):
    h=np.zeros((N,N))
    for j in range(n):
        a=R.random()*6.283; q=min(.93,abs(R.normal(0,spread))); s=min(rmax,.006+.007*R.pareto(1.4))*(1-.5*q); cx,cy=q*np.cos(a),q*np.sin(a); st=1+stretch*q*R.random(); u=(x-cx)*np.cos(a)+(y-cy)*np.sin(a); v=-(x-cx)*np.sin(a)+(y-cy)*np.cos(a); h=np.maximum(h,np.sqrt(np.clip(1-(u/s/st)**2-(v/s)**2,0,1))*s*8)
    return h
for n,rm,sp,st in [(420,.030,.42,2.0),(200,.085,.36,1.5)]:
    h=drops(n,rm,sp,st)
    if rm>.05: # torn sheets of slurry between the drops
        s_=np.clip((warp(noise(1.5,5),.4)*np.exp(-(r/.55)**2)-.36)*5,0,1); h=np.maximum(h*.8,s_*.45*(.6+.6*noise(1.4,8)))
    d=np.clip(blur(np.clip(h*6,0,1),.8)*1.15,0,1); T.append(tile(d,blur(h,.8)*60,.8))
d=np.exp(-(x/.10)**2)*np.exp(-(np.maximum(0,np.abs(y)-.15)/.45)**2); T.append(tile(d,d*0,1))
n=noise(1.2,6); ring=np.exp(-((r-.66)/.13)**2)*1.1+.35*np.exp(-((r-.35)/.22)**2); h=ring*n; T.append(tile(np.clip((ring*(.35+1.1*n)-.30)*1.9,0,1)*np.clip((1-r)*8,0,1),blur(h,1.5)*30,1))
im=np.concatenate([np.concatenate(T[:4],1),np.concatenate(T[4:],1)],0); Image.fromarray((im*255).astype('uint8')).save(OUT,quality=88,method=6); print(os.path.getsize(OUT)); Image.fromarray((im*255).astype('uint8')).save('/tmp/fx.png')
