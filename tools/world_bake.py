#!/usr/bin/env python3
"""World team: bakes assets/world/leaf_a.webp (4 layers of 1024² stacked, RGBA) and leaf_n.webp (512², RG normal, B AO).
Source twig cards: EZ-Tree repo (MIT) textures/leaves at /home/claude/src_dl/world/lfs."""
import base64,io,sys,threading,http.server,socketserver,fcntl,os,numpy as np,cv2
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC='/home/claude/src_dl/world/lfs'
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript'}
    def log_message(s,*a):pass
    def translate_path(s,p): p=p.split('?')[0]; return SRC+p[4:] if p.startswith('/src/') else ROOT+p
socketserver.ThreadingTCPServer.daemon_threads=True
s=socketserver.ThreadingTCPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start()
only=[int(x) for x in sys.argv[1:]]; os.makedirs('/tmp/wb',exist_ok=True)
lock=open('/tmp/shot.lock','w');fcntl.flock(lock,fcntl.LOCK_EX)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page();pg.set_default_timeout(200000)
    pg.on('console',lambda m:print(m.type,m.text[:300]) if m.type in('error',) else None);pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto(f'http://127.0.0.1:{s.server_address[1]}/tools/world_bake.html');pg.wait_for_function('window.__ready')
    for i in range(pg.evaluate('count')):
        if only and i not in only: continue
        for k,d in enumerate(pg.evaluate(f'bake({i})')): open(f'/tmp/wb/{i:02d}_{k}.png','wb').write(base64.b64decode(d))
    b.close()
fcntl.flock(lock,fcntl.LOCK_UN)
def dn(im,n): # premultiplied area downsample
    a=im[...,3:].astype(np.float32)/255; c=im[...,:3].astype(np.float32)*a; h=im.shape[0]//n
    c=c.reshape(h,n,h,n,3).mean((1,3)); a=a.reshape(h,n,h,n,1).mean((1,3)); return c/np.maximum(a,1e-4),a
def dilate(c,a): # push colour into transparent texels
    w=(a>.05).astype(np.float32); c=c*w
    acc=c.copy(); cov=w.copy(); cc,ww=c.copy(),w.copy()
    for s_ in (1,2,4,8,16,32,64,128): 
        bc=cv2.GaussianBlur(c*w,(0,0),s_); bw=cv2.GaussianBlur(w,(0,0),s_)
        if bw.ndim==2: bw=bw[...,None]
        m=(cov<.5)&(bw>.004); mm=m[...,0]; acc[mm]=(bc/np.maximum(bw,1e-5))[mm]; cov[mm]=1
    return acc
A=np.zeros((4096,1024,4),np.uint8);Nn=np.zeros((2048,512,3),np.uint8)
for i in range(16):
    a0=cv2.imread(f'/tmp/wb/{i:02d}_0.png',-1);n0=cv2.imread(f'/tmp/wb/{i:02d}_1.png',-1); n0[...,3]=a0[...,3]
    c,a=dn(a0,2); L,t=divmod(i,4); y,x=L*1024+(t//2)*512,(t%2)*512
    al=np.clip(a*1.15,0,1); al[:3]=0; al[:,:3]=0; al[:,-3:]=0
    A[y:y+512,x:x+512]=np.concatenate([dilate(c,a),al*255],2).clip(0,255)
    c,a=dn(n0,4); Nn[y//2:y//2+256,x//2:x//2+256]=dilate(c,a).clip(0,255)
cv2.imwrite(ROOT+'/assets/world/leaf_a.webp',A,[cv2.IMWRITE_WEBP_QUALITY,84]);cv2.imwrite(ROOT+'/assets/world/leaf_n.webp',Nn,[cv2.IMWRITE_WEBP_QUALITY,84])
bg=np.array([190,170,160],np.float32); al=A[...,3:]/255.; v=(A[...,:3]*al+bg*(1-al)).astype(np.uint8); cv2.imwrite(ROOT+'/shots/world_cards.jpg',cv2.resize(np.vstack([np.hstack([v[:1024],v[1024:2048]]),np.hstack([v[2048:3072],v[3072:]])]),(1400,1400),interpolation=cv2.INTER_AREA))
print(os.path.getsize(ROOT+'/assets/world/leaf_a.webp'),os.path.getsize(ROOT+'/assets/world/leaf_n.webp'))
