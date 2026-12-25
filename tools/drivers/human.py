import sys; sys.path.insert(0,'/tmp/ch'); from mh import *
BM,BA=pack('base.pack'); TM,TA=pack('targets.pack'); T=TM['targets']; NV=BM['vertexCount']
def target(name):
    o,n,s=T[name]; d=np.cumsum(TA['idx'][o:o+n].astype(np.int64)) ; f=lambda c:(np.cumsum(TA[c+'lo'][o:o+n].astype(np.int64)|(TA[c+'hi'][o:o+n].astype(np.int64)<<8))&65535).astype(np.uint16).astype(np.int16)*s; return d,np.stack([f('x'),f('y'),f('z')],1)
def shape(mix):
    v=BA['positions'].reshape(-1,3).astype(np.float64).copy()
    for k,w in mix.items():
        if w: i,d=target(k); v[i]+=d*w
    return v
def joint(v,name): return v[BM['joints'][name]].mean(0)
def proxy(file,v):
    m,a=pack('proxies/'+file+'.pack'); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3).astype(np.float64)
    s=np.array([abs(v[p][k]-v[q][k])/d for k,(p,q,d) in enumerate(m['scale'])]); return m,a,(v[r]*w[:,:,None]).sum(1)+o*s,r,w
def body_w():
    o=BA['wOff']; return [(BA['wBone'][o[i]:o[i+1]],BA['wVal'][o[i]:o[i+1]]) for i in range(NV)]
def tris(sizes,fv,fu,keep=None):
    t=[];u=[];p=0
    for n in map(int,sizes):
        q=fv[p:p+n];r=fu[p:p+n];p+=n
        if keep is not None and not all(keep[x] for x in q): continue
        if len(set(q.tolist()))<3: continue
        for k in range(1,n-1): t.append((q[0],q[k],q[k+1]));u.append((r[0],r[k],r[k+1]))
    return np.array(t),np.array(u)
