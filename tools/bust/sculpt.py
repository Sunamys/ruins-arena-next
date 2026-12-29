"""Arthur's head as one solid: x forward, y up, z to his side; the chin near y -9.4 and the crown of the skull near 10."""
import numpy as np, sys
from skimage.measure import marching_cubes
H=float(sys.argv[1]) if len(sys.argv)>1 else .13
x,y,z0=np.meshgrid(np.arange(-10.8,11.6,H),np.arange(-10.6,11.2,H),np.arange(-9.6,9.6+H,H),indexing='ij',sparse=True)
x=x.astype('f4');y=y.astype('f4');z0=z0.astype('f4'); z=np.abs(z0)
def ell(c,r): 
    a,b,d=(x-c[0])/r[0],(y-c[1])/r[1],(z-c[2])/r[2]; k0=np.sqrt(a*a+b*b+d*d); a,b,d=a/r[0],b/r[1],d/r[2]; k1=np.sqrt(a*a+b*b+d*d)+1e-6; return k0*(k0-1)/k1
def cap(p,q,r1,r2,flat=1.0):
    p=np.array(p,'f4');q=np.array(q,'f4');d=q-p;L=float(d@d); h=np.clip(((x-p[0])*d[0]+(y-p[1])*d[1]+(z-p[2])*d[2])/L,0,1)
    return np.sqrt((x-p[0]-h*d[0])**2+((y-p[1]-h*d[1])*flat)**2+(z-p[2]-h*d[2])**2)-(r1+(r2-r1)*h)
def path(pts,flat=1.0,k=0):
    o=None
    for (p,r),(q,s) in zip(pts,pts[1:]): c=cap(p,q,r,s,flat); o=c if o is None else (sm(o,c,k) if k else np.minimum(o,c))
    return o
def sm(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def cut(a,b,k): h=np.maximum(k-np.abs(a+b),0)/k; return np.maximum(a,-b)+h*h*k*.25
# ---- skull, face, jaw
s=ell((-1.3,2.4,0),(8.7,7.7,7.15))
s=sm(s,ell((2.6,-1.6,0),(5.2,6.6,5.5)),2.5)
s=sm(s,ell((-3.0,-2.5,0),(5,5,5.0)),3)
s=sm(s,path([((-.6,-1.5,5.35),1.0),((-.1,-4.8,4.6),1.1),((3.6,-7.2,2.7),1.1),((6.3,-8.0,.8),1.15)]),1.7)
s=sm(s,ell((6.3,-7.85,0),(1.8,1.35,1.75)),1.2)
s=sm(s,ell((3.6,-5.2,0),(3.9,3.7,3.6)),2.2)
# cheekbones run back to the ear
s=sm(s,path([((5.3,-1.75,3.4),.85),((3.4,-1.25,5.05),.8),((.6,-.9,5.75),.6)]),1.9)
s=sm(s,ell((3.0,-3.4,3.0),(2.9,2.9,2.3)),2.4); s=cut(s,ell((4.0,-4.3,7.0),(3.4,2.2,1.6)),2.0)         # hollow under them
s=cut(s,ell((3.2,2.6,8.1),(2.4,2.6,1.45)),1.8)          # temples
# forehead and brow
s=sm(s,path([((6.7,1.75,.9),.72),((6.85,1.95,2.3),.86),((5.6,2.1,4.2),.82),((4.1,1.4,5.3),.62)]),1.5)
s=sm(s,ell((6.55,2.6,0),(1.0,1.6,1.4)),1.2); s=cut(s,ell((8.4,.15,2.85),(1.9,1.0,1.7)),1.0)         # sockets
# ---- eyes: a ball, lids laid over it, and an opening between them
E=(5.3,.3,2.95)
ball=np.sqrt((x-E[0])**2+(y-E[1])**2+(z-E[2])**2)
inn,out=1.42,4.5; t=np.clip((z-inn)/(out-inn),0,1); line=-.12+.5*t
yu=line+.74*np.clip(np.sin(np.pi*t**.86),0,1)**.72; yl=line-.5*np.clip(np.sin(np.pi*t**1.15),0,1)**.8
lids=ball-2.02; s=sm(s,lids,.75)
s=sm(s,path([((6.85,1.1,1.5),.2),((7.4,1.4,2.7),.3),((6.65,1.3,4.0),.27),((5.75,.75,4.75),.16)]),.5) # the heavy upper lid
gap=np.maximum(np.maximum(y-yu,yl-y),np.maximum(inn-z,z-out)); gap=np.maximum(gap,5.5-x)
s=cut(s,gap*.8,.16)
s=np.minimum(s,ball-1.8)
# ---- nose: straight, narrow, with a squared tip
s=sm(s,path([((7.0,1.5,0),.62),((7.75,.2,0),.55),((8.6,-1.3,0),.6),((9.12,-2.35,0),.7)]),1.0)
s=sm(s,path([((7.0,-.3,.55),.5),((7.9,-2.2,.75),.65)]),.9)
s=sm(s,ell((9.15,-2.5,.28),(.78,.62,.52)),.45)
s=sm(s,ell((8.1,-2.8,.86),(.9,.6,.48)),.55)
s=sm(s,path([((9.1,-2.95,0),.3),((8.0,-3.5,0),.35)]),.45)
s=cut(s,path([((8.65,-3.45,.5),.17),((8.0,-3.3,.66),.2)]),.22)
# ---- mouth: a firm, level line, the lips one skin with the face
s=sm(s,ell((6.0,-5.5,0),(2.2,1.9,2.9)),1.1)
s=sm(s,path([((8.2,-4.92,0),.33),((8.12,-4.78,.55),.37),((7.15,-5.2,2.05),.16)]),.5)
s=sm(s,path([((8.05,-5.95,0),.53),((7.85,-5.9,.85),.48),((7.0,-5.6,2.0),.14)]),.6)
s=cut(s,path([((8.55,-5.43,0),.1),((8.4,-5.36,.55),.09),((7.75,-5.42,1.4),.09),((7.2,-5.5,1.95),.03)],2.2),.22)
s=cut(s,path([((8.5,-3.9,0),.12),((8.45,-4.6,0),.2)]),.4)   # philtrum
s=cut(s,ell((8.3,-6.95,0),(.6,.36,1.4)),.9)
# the throat, which goes down inside the collar
s=sm(s,cap((-3.4,-1.5,0),(-3.4,-3.4,0),4.6,4.0),2.2)  # only the foot of the skull: the neck is made by neck.py
s=np.maximum(s,-10.3-y)
v,f,_,_=marching_cubes(np.ascontiguousarray(s),0,spacing=(H,H,H)); v+=[-10.8,-10.6,-9.6]
from scipy.ndimage import map_coordinates
S=np.asarray(s); g=np.stack(np.gradient(S,H),0); idx=((v-[-10.8,-10.6,-9.6])/H).T
n=np.stack([map_coordinates(q,idx,order=1) for q in g],1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-6
ao=np.ones(len(v))
for d,w in ((.35,.3),(.9,.35),(2.0,.35)): ao-=w*np.clip(1-map_coordinates(S,((v+n*d-[-10.8,-10.6,-9.6])/H).T,order=1,mode='nearest')/d,0,1)
# the bowl of the ear, and the fold behind its rim
ears=(np.abs(v[:,2])>6.55)&(v[:,0]<.3)&(v[:,1]>-3)&(v[:,1]<2.6); print(ears.sum())
np.savez('head.npz',v=v.astype('f4'),f=f[:,::-1],n=n.astype('f4'),ao=ao.astype('f4')); print(len(v),len(f))
