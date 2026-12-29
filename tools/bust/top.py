"""His hair, lock by lock, and the crown."""
import numpy as np
from skimage.measure import marching_cubes
from PIL import Image, ImageFilter
rng=np.random.default_rng(11); C=np.array([-1.3,2.4,0]); R=np.array([8.7,7.7,7.15])
V=[];F=[];U=[];nv=0
def put(v,f,u): global nv; V.append(v);F.append(f+nv);U.append(u); nv+=len(v)
def skin(q,y,out):
    """The surface of the head at an angle and a height, `out` off it. Under the widest part it falls straighter, toward the nape."""
    k=(y-C[1])/R[1]; r=np.sqrt(np.clip(1-np.minimum(k,.985)**2*(1 if k>0 else .42),.02,1)); back=np.clip(-np.cos(q),0,1)*(k<0)*k*1.2
    n=np.array([np.cos(q)/R[0]*r,max(k,-.15)/R[1],np.sin(q)/R[2]*r]); n/=np.linalg.norm(n); return np.array([C[0]+np.cos(q)*R[0]*r-back,y,np.sin(q)*R[2]*r])+n*out,n
def lock(pts,w,th,twist=0.0,n=11):
    """pts: (angle, height, off the head). Flat and hollow at the root, ridged along the back, drawn to a point."""
    P=[];N=[]; pts=np.array(pts,float); m=len(pts)
    for t in np.linspace(0,m-1,n):
        i=min(int(t),m-2); h=t-i; a,b,c,d=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,m-1)]; p=.5*((2*b)+(-a+c)*h+(2*a-5*b+4*c-d)*h*h+(-a+3*b-3*c+d)*h**3); s,nn=skin(*p); P.append(s);N.append(nn)
    P=np.array(P);N=np.array(N); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); B=np.cross(T,N); B/=np.linalg.norm(B,axis=1,keepdims=True)+1e-6; N=np.cross(B,T)
    sec=np.array([(-1,-.1),(-.62,.62),(-.2,.72),(.12,1.0),(.6,.55),(1,-.1),(.5,-.35),(-.5,-.35)]); g=len(sec); col=rng.integers(0,8); vs=[];us=[]
    for i in range(n):
        t=i/(n-1); ww=w*min(1,.45+t*2.2)*(1-t**2.4)**.8+.02; hh=th*(1-t**2)**.7+.02; a=twist*t; b,nn=B[i]*np.cos(a)+N[i]*np.sin(a),N[i]*np.cos(a)-B[i]*np.sin(a)
        for j,(p,q) in enumerate(sec): vs.append(P[i]+b*p*ww+nn*q*hh); us.append(((col+.06+.88*(p+1)/2)/8,1-t))
    f=[]
    for i in range(n-1):
        for j in range(g): a,b=i*g+j,i*g+(j+1)%g; f+=[(a,a+g,b),(b,a+g,b+g)]
    f+=[(0,j,j+1) for j in range(1,g-1)]; put(np.array(vs),np.array(f),np.array(us))
J=lambda s:rng.normal(0,s)
# the cap under it all, thin and close
def line(q): a=abs((q+np.pi)%(2*np.pi)-np.pi); return np.interp(a,[0,.7,1.1,1.32,1.5,1.62,1.9,2.4,3.15],[6.2,5.6,4.4,1.8,1.9,2.6,-1.8,-4.2,-5.2])
nq,nh=72,14; vs=[];us=[]
for i in range(nq+1):
    q=2*np.pi*i/nq; lo=line(q)
    for j in range(nh+1): t=j/nh; y=C[1]+R[1]*.998*np.cos(t*np.arccos(np.clip((lo-C[1])/(R[1]*1.0),-1,1))) if lo>C[1]-R[1] else 0; vs.append(skin(q,y,.75*(1-t**6)-.12)[0]); us.append(((i*.37)%1,1-.55*t))
f=[(i*(nh+1)+j,(i+1)*(nh+1)+j,i*(nh+1)+j+1) for i in range(nq) for j in range(nh)]+[((i+1)*(nh+1)+j,(i+1)*(nh+1)+j+1,i*(nh+1)+j+1) for i in range(nq) for j in range(nh)]; put(np.array(vs),np.array(f)[:,::-1],np.array(us))
# the top, combed from the whorl at the back out to the crown
for i in range(26):
    q=-np.pi+2*np.pi*i/26+J(.05); s=.28*np.sin(q); lock([(q-s*2.2,9.95,.5),(q-s,8.7+J(.15),.95+rng.random()*.35),(q+J(.05),7.1,1.0+rng.random()*.3),(q+.08+J(.06),5.2,.75)],1.45,.5)
# sides and back: three tiers swept back over the ear, their ends flicking out
for d in (-1,1):
    for q0,y0,q1,y1,o,w in [(1.02,6.2,1.5,3.0,1.0,.85),(1.12,5.6,1.42,1.3,.75,.6),(1.2,6.3,1.95,3.1,1.35,.95),(1.38,6.3,2.2,2.2,1.5,.95),(1.6,6.3,2.4,1.0,1.6,1.0),(1.75,5.6,2.12,.2,1.1,.8)]: lock([(d*q0,y0,.5),(d*(q0*.6+q1*.4),y0*.62+y1*.38+.3,o),(d*(q0*.2+q1*.8),y0*.18+y1*.82,o),(d*q1,y1,o+.55+rng.random()*.5)],w,.42,d*.25)
    lock([(d*1.2,4.8,.35),(d*1.27,2.6,.42),(d*1.3,.4,.3)],.62,.26); lock([(d*1.34,4.4,.45),(d*1.38,2.6,.5),(d*1.36,1.2,.4)],.5,.26)
for r,(y0,y1,o,w,n,len_) in enumerate([(1.8,-6.6,.75,.9,11,.0),(3.8,-4.6,1.15,1.0,11,.0),(6.2,-1.6,1.45,1.1,12,.0)]):
    for i in range(n):
        q=1.98+(2*np.pi-3.96)*(i+.5*(r%2)+.25)/n; sw=.16*(1 if q<np.pi else -1); lock([(q-sw*.6,y0,.35),(q-sw*.2,y0*.62+y1*.38,o),(q+J(.03),y0*.25+y1*.75,o*.95),(q+sw*.8+J(.06),y1+J(.45),o+.45+rng.random()*.7)],w*(.9+.25*rng.random()),.46,J(.25))
# the fringe: parted over his left eye, blown across to his right
for q0,y0,q1,y1,o,w,fl in [(-.5,6.6,-.98,3.2,.9,.75,.5),(-.75,6.5,-1.12,2.4,.8,.7,.5),(-.32,6.7,-.62,3.9,1.0,.6,.7),(-.12,6.8,.3,2.1,1.2,.9,1.0),(.08,6.8,.52,1.5,1.3,.95,1.2),(.3,6.7,.76,.7,1.2,.95,1.5),(.52,6.6,1.0,.3,1.1,.9,1.7),(.74,6.5,1.14,2.2,1.0,.8,1.3),(-.02,6.8,.12,2.5,1.0,.55,.6),(.22,6.6,.36,1.2,.9,.5,.7),(.92,6.3,1.24,1.2,.8,.65,.7)]:
    lock([(q0,y0,.45),(q0*.72+q1*.28,y0*.66+y1*.34,o+.15),(q0*.25+q1*.75,y0*.25+y1*.75+.1,o+.1),(q1+J(.02),y1,o*.8+fl*.6)],w,.36,.2)
# streaks of paint along the locks, in eight shades
h,w=256,512; n=np.random.default_rng(3).standard_normal((h,w)); im=Image.fromarray(((n*40+128).clip(0,255)).astype('u1')); from scipy.ndimage import gaussian_filter
fine=gaussian_filter(n,(60,1.2)); fine/=fine.std(); mid=gaussian_filter(n,(90,5)); mid/=mid.std(); t=np.linspace(1,0,h)[:,None]*np.ones((1,w)); t=t[::-1]
val=.46+.13*fine+.11*mid+.30*np.sin(np.pi*np.clip(t*1.15-.1,0,1))-.16*(t<.12)+(np.array([.05,-.09,.1,-.02,.12,-.12,.02,.07])[(np.arange(w)*8//w)])[None,:]
stops=[(0,(74,53,31)),(.3,(116,88,52)),(.55,(160,127,78)),(.78,(196,165,108)),(1,(226,202,148))]; val=val.clip(0,1)
rgb=np.stack([np.interp(val,[s for s,_ in stops],[c[k] for _,c in stops]) for k in range(3)],-1); Image.fromarray(rgb.astype('u1')).save('hair.png')
# ---- the crown: one motif, drawn flat with its scrolls, given body, and bent round the head eight times
rx,rz,cy,cx=9.95,8.65,4.9,-1.1; peri=np.pi*(3*(rx+rz)-np.sqrt((3*rx+rz)*(rx+3*rz))); n_=8; Lp=peri/n_; h=.11
S,Y,T_=np.meshgrid(np.arange(-Lp/2,Lp/2+h,h),np.arange(-.6,8.2,h),np.arange(-.9,.95,h),indexing='ij')
def seg(p,q,a,b): d=np.subtract(q,p); t=np.clip(((np.abs(S)-p[0])*d[0]+(Y-p[1])*d[1])/(d@d),0,1); return np.hypot(np.abs(S)-p[0]-t*d[0],Y-p[1]-t*d[1])-(a+(b-a)*t)
sm=lambda a,b,k:(lambda q:np.minimum(a,b)-q*q*k*.25)(np.maximum(k-np.abs(a-b),0)/k)
band=np.abs(Y-.85)-.85
def curve(pts): 
    o=None
    for (p,a),(q,b) in zip(pts,pts[1:]): c=seg(p,q,a,b); o=c if o is None else np.minimum(o,c)
    return o
sp=lambda c,r0,r1,a0,a1,w0,w1,m=16:[((c[0]+(r0+(r1-r0)*t)*np.cos(a0+(a1-a0)*t),c[1]+(r0+(r1-r0)*t)*np.sin(a0+(a1-a0)*t)),w0+(w1-w0)*t) for t in np.linspace(0,1,m)]
leaf=curve([((0,1.4),.62),((0,2.6),.36),((0,3.7),.72),((0,4.6),.48),((0,5.6),.21),((0,6.6),.03)])
scroll=curve([((.25,1.5),.34),((.75,2.3),.3)]+sp((1.5,2.75),.86,.22,3.6,-2.6,.29,.2)); low=curve([((Lp/2,1.6),.42),((Lp/2,2.5),.32),((Lp/2,3.2),.03)])
flat=sm(sm(leaf,scroll,.35),low,.4); body=np.maximum(flat,np.abs(T_)-.26); body=np.sqrt(np.maximum(flat+.16,0)**2+np.maximum(np.abs(T_)-.12,0)**2)-.18; ridge=np.hypot(np.maximum(flat+.5,0),np.abs(T_)-.1)-.22
b3=np.maximum(band,np.abs(T_)-.3); rims=np.minimum(np.hypot(Y-.05,T_-.12),np.hypot(Y-1.65,T_-.12))-.3; all_=sm(sm(b3,body,.3),rims,.25)
pad=np.pad(all_,((0,0),(1,1),(1,1)),constant_values=1); v,f,_,_=marching_cubes(np.ascontiguousarray(pad),0,spacing=(h,h,h)); v+=[-Lp/2,-.6-h,-.9-h]
def bend(v,k):
    q=(v[:,0]+k*Lp)/peri*2*np.pi; o=v[:,2]+v[:,1]*.13; tilt=-.05; X=(rx+o)*np.cos(q); y=v[:,1]; return np.stack([cx+X-tilt*0,cy+y+X*tilt*-1*0+X*.045,(rz+o)*np.sin(q)],1)
cv=np.concatenate([bend(v,k) for k in range(n_)]); cf=np.concatenate([f+len(v)*k for k in range(n_)])
u,w_=np.mgrid[0:np.pi:9j,0:2*np.pi:13j]; e=np.stack([.52*np.sin(u)*np.cos(w_),.85+.66*np.cos(u),.38+.3*np.sin(u)*np.sin(w_)],-1).reshape(-1,3); ff=np.array([(i*13+j,i*13+j+1,(i+1)*13+j) for i in range(8) for j in range(12)]+[(i*13+j+1,(i+1)*13+j+1,(i+1)*13+j) for i in range(8) for j in range(12)])
gv=np.concatenate([bend(e,k) for k in range(n_)]); gf=np.concatenate([ff+len(e)*k for k in range(n_)])
def out(v,f): # face outward
    v=np.asarray(v);a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]; vol=np.einsum('ij,ij->',np.cross(a,b),c); return f if vol>0 else f[:,::-1]
F=[out(v,f-f.min()) + f.min() for v,f in zip(V,F)]
np.savez('top.npz',hv=np.concatenate(V),hf=np.concatenate(F),hu=np.concatenate(U),cv=cv,cf=out(cv,cf),gv=gv,gf=out(gv,gf)); print(nv,sum(map(len,F)),len(cv),len(cf))
