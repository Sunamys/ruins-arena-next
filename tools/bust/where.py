"""Where things on his head are: the view of the picture, the skull, and the shell of his hair pressed in by the crown."""
import numpy as np; from scipy.ndimage import gaussian_filter
cam=np.load('cam.npz')['cam']; d=np.load('fitted.npz'); HV,HF=d['v'].astype(float),d['f']
_s=np.load('skin.npz'); _a,_b,_c=(_s['v'][_s['f'][:,i]] for i in range(3)); HV=np.vstack([HV[HV[:,0]<0]]+[_a*(1-u-w)+_b*u+_c*w for u in (0,.25,.5,.75) for w in (0,.25,.5,.75) if u+w<=1])  # the skull, with the new face on it
C=np.array([-1.3,-.25]); RX,RZ=9.95,9.35                       # the middle of the crown, and its size inside
base=lambda x,z:7.3+.059*z+.025*(x-C[0])                         # its lower edge: a little higher on his right, as in the picture
def crown(q,off=0): return np.stack([C[0]+(RX+off)*np.cos(q),0*q,C[1]+(RZ+off)*np.sin(q)],-1)
rc=lambda q:1/np.sqrt((np.cos(q)/RX)**2+(np.sin(q)/RZ)**2)
_q=np.linspace(-np.pi,np.pi,97); _y=np.linspace(-11,11,89); a=np.arctan2(HV[:,2]-C[1],HV[:,0]-C[0]); r=np.hypot(HV[:,2]-C[1],HV[:,0]-C[0]); i=np.round((a+np.pi)/(2*np.pi)*96).astype(int); j=np.round((HV[:,1]+11)/22*88).astype(int); G=np.zeros((97,89)); ok=(j>=0)&(j<89); np.maximum.at(G,(i[ok],j[ok]),r[ok]); G[0]=G[96]=np.maximum(G[0],G[96])
for k in range(89):
    z=G[:,k]==0
    if z.any() and not z.all(): G[z,k]=np.interp(_q[z],_q[~z],G[~z,k])
from scipy.interpolate import RegularGridInterpolator as RG
_R=RG((_q,_y),G,bounds_error=False,fill_value=None); wrap=lambda q:(q+np.pi)%(2*np.pi)-np.pi
skull=lambda q,y:_R(np.stack([wrap(np.asarray(q,float)),np.broadcast_to(np.clip(y,-10.5,9),np.shape(q))],-1))
def shell(q,y,out=0.):
    """Out from the axis of the head: close to the skull low down, and filling the crown where it sits."""
    q=np.asarray(q,float); y=np.asarray(y,float); b=7.3+0*q; s=skull(q,np.minimum(y,6))+.35; w=np.clip((y-1.2)/(b-1.2),0,1)**1.15; R=s+(rc(q)-.35-s)*w; return R+out
def place(q,y,out=0.): R=shell(q,y,out); return np.stack([C[0]+R*np.cos(q),np.asarray(y,float)+0*q,C[1]+R*np.sin(q)],-1)
_s=np.linspace(-1.95,1.95,157)
def lift(uv,out=0.):
    """From a place in the picture to the shell in front of it. What the picture shows outside the shell stands off to the side."""
    o=[]
    for (u,v),e in zip(uv,np.broadcast_to(out,len(uv))):
        y=(cam[1,3]-v)/54.4
        for _ in range(3): P=place(_s,y+0*_s,e); U=P@cam[0,:3]+cam[0,3]; k=np.abs(U-u).argmin(); y=(v-cam[1,3]-cam[1,0]*P[k,0]-cam[1,2]*P[k,2])/cam[1,1]
        p=P[k].copy(); p[1]=y; p[2]+=(u-U[k])/cam[0,2]; o.append(p)
    return np.array(o)
