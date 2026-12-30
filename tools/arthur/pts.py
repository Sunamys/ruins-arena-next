import sys,numpy as np,cv2; sys.path.insert(0,sys.path[0] if 0 else '../k2py'); from lib import draw
from scipy.spatial import cKDTree
d=np.load('heavy.npz'); t=np.load('thin.npz'); V,F=t['V'].astype(float),t['F']; C=V[F].mean(1); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
j=cKDTree(np.hstack([d['C'],d['N']*.01])).query(np.hstack([C,n*.01]),k=12,workers=4)[1]; c=np.median(d['col'][j],1); np.savez('tcol.npz',c=c,C=C,N=n)
cv2.imwrite('thin.png',np.vstack([np.hstack([draw(V,F,c*255,a,(0,0,0),2,640,680) for a in (0,90,180,270)]),np.hstack([draw(V,F,c*255,a,(.08,-.05,.74),.45,640,680,edge=True) for a in (0,-25,90,180)])]))
