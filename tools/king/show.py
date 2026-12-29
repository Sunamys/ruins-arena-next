"""The whole of him as he is sewn, standing straight: python show.py out.png yaw ... (90 is from his left)"""
import sys,numpy as np; from see import render
d=np.load('sewn.npz'); K=sorted({k[:-2] for k in d}); TWO=('sleeve','linen','glove','hose','cuff','boot','foot','palm'); I=[]
for k in K:
    v,f,u=d[k+'_v'].astype(float),d[k+'_f'],d[k+'_u']
    if k=='palm': v=v+[0,44.1,-15]
    if k in ('sword','fist'): continue
    I.append((v,f,u,'sheet.png'))
    if k in TWO: I.append((v*[1,1,-1],f[:,::-1],u,'sheet.png'))
render(I,sys.argv[1],[float(a) for a in sys.argv[2:]] or [50,0,180],pitch=4,size=(760,1000),centre=(0,47,0),span=100)
