import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix
D=sys.argv[1]; d=np.load(D+'/red.npz'); V,F,U,A=d['V'],d['F'],d['U'],d['A']; C=V[F].mean(1); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); NF=unit(n)
col=np.mean([sample(A,U.mean(1)*.5+U[:,k]*.5).astype(np.float32) for k in range(3)],0)/255
def other(k): e=np.load(f'{D}/{k}.npz'); c=e['V'][e['F']].mean(1); g=np.mean([sample(e['A'],e['U'].mean(1)*.5+e['U'][:,j]*.5).astype(np.float32) for j in range(3)],0)/255; nn=unit(np.cross(e['V'][e['F'][:,1]]-e['V'][e['F'][:,0]],e['V'][e['F'][:,2]]-e['V'][e['F'][:,0]])); i=cKDTree(np.hstack([c,nn*.004])).query(np.hstack([C,NF*.004]),workers=4)[1]; return g[i]
b,w=other('blue'),other('white'); hsv=lambda c:cv2.cvtColor(c[None].astype(np.float32),cv2.COLOR_RGB2HSV)[0]
np.savez(D+'/cols.npz',red=col,blue=b,white=w,C=C.astype(np.float32),N=NF.astype(np.float32))
