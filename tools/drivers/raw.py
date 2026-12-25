import numpy as np,sys,os
for c in sys.argv[1:]:
    z=np.load('/tmp/ch/'+c+'.npz'); d='/tmp/ch/raw/'+c+'/'; os.makedirs(d,exist_ok=True)
    for k in('P','N','U','I','bi','bw'): z[k].astype({'I':np.uint32,'bi':np.uint8}.get(k,np.float32)).tofile(d+k)
    t=z['tag']; K=np.where(np.isin(t,['skin_face']),2,np.where(np.isin(t,['skin_hands','cap','helmet','hat','gear','eyes']),1,0)).astype(np.float32); K.tofile(d+'K')
    b=np.zeros(len(t)); [np.add.at(b,np.arange(len(t)),z['bw'][:,k]*np.isin(z['bi'][:,k],[3,4])) for k in range(4)]; (np.isin(t,['cap','hat','helmet','gear','eyes'])|((b>.35)&(t=='skin_face'))).astype(np.uint8).tofile(d+'HD')
