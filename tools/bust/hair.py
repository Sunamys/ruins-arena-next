"""His hair, lock by lock along the painted strands of the picture and in their own paint; what the picture cannot show (top, back, nape) goes on in the same strands."""
import numpy as np,cv2; from where import *; from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
rng=np.random.default_rng(7); big=cv2.imread('big.png').astype('f4'); s=np.load('strands_field.npz'); M,DX,DY=s['m'],s['dx'],s['dy']; part=np.array([705,520.]); H,W=M.shape
at=lambda a,p:a[int(np.clip(p[1],0,H-1)),int(np.clip(p[0],0,W-1))]
def follow(p,sign,n):
    o=[];d0=None;p=np.array(p,float)
    for _ in range(n):
        if not at(M,p): break
        d=np.array([at(DX,p),at(DY,p)]); d=d*np.sign(d@d0) if d0 is not None else d*np.sign(d@(p-part)+1e-6)*sign; 
        if d0 is not None and d@d0<.6: break
        d0=.75*d0+.25*d if d0 is not None else d; d0/=np.linalg.norm(d0); p=p+d0*4; o.append(p.copy())
    return o
# lines along the strands, each at a distance from the others
ME2=cv2.erode(M,np.ones((21,21))); used=np.zeros((H,W),'u1'); lines=[]; ys,xs=np.nonzero(M); order=rng.permutation(len(ys)); far=8
for gap,least in ((15,46),(11,26),(8,14)):
    used2=cv2.dilate(used,np.ones((2*gap+1,)*2)) ; 
    for i in order[:26000]:
        p=(xs[i],ys[i])
        if used2[p[1],p[0]]: continue
        n=int(rng.integers(26,48)); a=follow(p,-1,n)[::-1]; b=follow(p,1,n); L=np.array(a+[p]+b,float)
        if len(L)<least: continue
        lines.append(L); mk=np.zeros((H,W),'u1'); cv2.polylines(mk,[L.astype('i4')],False,1,1); used|=mk; used2|=cv2.dilate(mk,np.ones((2*gap+1,)*2))
print('strands',len(lines))
V=[];F=[];U=[];Wt=[];nv=0; PX,PY,TW,TH,PH=0,495,1345,600,300  # the picture's part of the painting: 672 by 300, and 148 rows of strands below
def put(v,f,u,w):
    global nv; v=np.asarray(v,float); f=np.asarray(f); p=v[f]; n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); flat=len(f)>200   # every piece faces outward, or the line of ink would fill it
    if (np.einsum('ij,ij->',n,p[:,0]-(np.array([C[0],3,C[1]]) if flat else v.mean(0))))<0: f=f[:,::-1]
    V.append(np.asarray(v,float));F.append(np.asarray(f)+nv);U.append(np.asarray(u,float));Wt.append(np.asarray(w,float)); nv+=len(v)
pic=lambda p:np.stack([(p[:,0]-PX)/TW,1-(p[:,1]-PY)/TH*(PH/448)],1)
sec=np.array([(-1,-.15),(-.45,.75),(.3,.95),(1,-.15),(0,-.4)])
def lock(P,N,w,th,uv,loose,phase,tip=2.2,root=.55):
    """P: along the lock; w: half its width; uv(i,k): where its paint is, k from -1 to 1 across."""
    n=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; B=np.cross(T,N); B/=np.linalg.norm(B,axis=1,keepdims=True)+1e-9; N=np.cross(B,T); g=len(sec); vs=[];us=[];ws=[]
    for i in range(n):
        t=i/(n-1); ww=w*min(1,root+t*2.4)*max(0,1-t**tip)**.75+.015; hh=th*max(0,1-t**2.4)**.6+.012
        for p,q in sec: vs.append(P[i]+B[i]*p*ww+N[i]*q*hh); us.append(uv(i,p*ww/w)); ws.append((loose*t**1.5,phase))
    f=[t for i in range(n-1) for j in range(g) for a,b in [(i*g+j,i*g+(j+1)%g)] for t in ((a,a+g,b),(b,a+g,b+g))]+[(0,j,j+1) for j in range(1,g-1)]*0; put(vs,f,us,ws)
def outward(P): o=P-np.array([C[0],2.0,C[1]]); o[:,1]*=.55; return o/np.linalg.norm(o,axis=1,keepdims=True)
def even(L,n): s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; q=np.linspace(0,s[-1],n); return np.stack([np.interp(q,s,L[:,k]) for k in range(L.shape[1])],1),s[-1]
# the painted ones
for L in lines:
    n=int(np.clip(len(L)/8,5,8)); mid=L[len(L)//2]; L=np.stack([gaussian_filter(L[:,0],3,mode='nearest'),gaussian_filter(L[:,1],3,mode='nearest')],1); end=L[-1]; dirn=end-L[max(-9,-len(L))]; dirn/=np.linalg.norm(dirn)+1e-9; edge=not at(M,end+dirn*10); ext=rng.uniform(14,34) if edge else rng.uniform(4,14)
    side=np.array([-dirn[1],dirn[0]])*(1 if dirn[0]*1>0 else -1)*-1; L=np.vstack([L,[end+dirn*ext*k+side*ext*.35*k*k for k in (.33,.66,1.)]]); Q,length=even(L,n); level=rng.uniform(0,.55); t=np.linspace(0,1,n); out=.12+level+.12*np.sin(np.pi*t)+(.35*t**3 if edge else 0)
    P=lift(Q,out); P[:,0]=gaussian_filter(P[:,0],1.0,mode='nearest')
    if np.linalg.norm(np.diff(P,axis=0),axis=1).max()>4.5*length/54.4/(n-1)+.5: skipped=globals().get('skipped',0)+1; continue
    if abs(P[:,2].mean())>5 and P[-1,0]-P[0,0]>2: continue   # one that runs forward over the temple was read the wrong way round
    N=outward(P); Tn=np.gradient(Q,axis=0); Tn/=np.linalg.norm(Tn,axis=1,keepdims=True)+1e-9; Nn=np.stack([-Tn[:,1],Tn[:,0]],1); w=rng.uniform(12,17)*np.clip(length/150,.55,1.15)
    # paint is taken from inside the hair only, so no skin or cloak gets on a lock
    def uv(i,k,Q=Q,Nn=Nn,w=w,L=L):
        p=Q[i]+Nn[i]*k*w*.9
        for a in np.linspace(0,1,9):
            c=p*(1-a)+L[max(0,len(L)//2-3)]*a
            if at(ME,c): return pic(c[None])[0]
        return pic(c[None])[0]
    ME=globals().setdefault('ME',cv2.erode(M,np.ones((9,9)))); high=np.interp(mid[1],[540,680],[.55,1]); lock(P,N,w/54.4,.2+.1*rng.random(),uv,high*min(1,length/170),rng.random())
    # his right side was turned away from the painter: it gets the sideburn and the hair at the ear of the other side
    if P[:,2].mean()<-5.2 and P[-1,1]<3.4 and P[0,1]<5.6: X_=P*[1,1,-1]; X_[:,2]+=2*C[1]*0; lock(X_,outward(X_),w/54.4,.24,uv,high*min(1,length/170),rng.random())
# a dark coat beneath, so that no skin shows between them
E=cv2.erode(M,np.ones((25,25))); st=11; idx={}; co=[]
for y in range(500,1100,st):
    for x in range(100,1300,st):
        if E[y,x]: idx[(x,y)]=len(co); co.append((x,y))
co=np.array(co,float); f=[]
for (x,y) in idx:
    q=[idx.get(k) for k in ((x,y),(x+st,y),(x,y+st),(x+st,y+st))]
    if None not in q: f+=[(q[0],q[2],q[1]),(q[1],q[2],q[3])]
P=lift(co,-.12); put(P,np.array(f),pic(co)*[1,1],np.zeros((len(P),2)))
nf=len(f)
# strands for all that the picture does not show, in the same colors
STOPS=[(0,(62,45,27)),(.25,(114,88,53)),(.5,(164,133,84)),(.75,(208,177,119)),(1,(238,215,160))]
def dye(val): val=np.clip(val,0,1); return np.stack([np.interp(val,[a for a,_ in STOPS],[c[i] for _,c in STOPS]) for i in (2,1,0)],-1)
n_=rng.standard_normal((148,672)); fine=gaussian_filter(n_,(40,1.1)); fine/=fine.std(); mid=gaussian_filter(n_,(50,5)); mid/=mid.std(); t_=np.linspace(0,1,148)[:,None]
strips=.44+.13*fine+.10*mid+.24*np.sin(np.pi*np.clip(t_*1.1-.05,0,1))-.20*(1-np.clip(t_*5,0,1))+np.array([.04,-.10,.09,-.03,.12,-.13,.02,.07])[np.arange(672)//84][None]; strips=dye(strips)
def drawn(pts,w,th,loose,out=None,N=None):
    pts=np.array(pts,float); P,_=even(cat(pts),7); col=rng.integers(0,8); lock(P,outward(P) if N is None else N,w,th,lambda i,k:((col+.5+.42*k)/8,(1-.04-.92*i/6)*(148/448)),loose,rng.random())
def cat(p,n=6):
    o=[]; m=len(p)
    for i in range(m-1):
        a,b,c,d=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,m-1)]
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o+[p[-1]])
J=lambda s:rng.normal(0,s); pl=lambda q,y,o:place(np.array([q]),np.array([y]),o)[0]
# the coat of the back, down to the nape
nq,nh=44,12; vs=[];us=[]
for i in range(nq+1):
    q=1.42+(2*np.pi-2.84)*i/nq; a=abs(wrap(q)); lo=np.interp(a,[1.42,1.7,1.95,2.4,3.15],[2.6,2.6,-2.8,-4.0,-4.3])
    for j in range(nh+1): t=j/nh; vs.append(pl(q,7.9+(lo-7.9)*t,-.12-.3*t**5)); us.append(((i%8+.5)/8,(1-.1-.8*t)*(148/448)))
f=[k for i in range(nq) for j in range(nh) for a in [i*(nh+1)+j] for k in ((a,a+nh+1,a+1),(a+nh+1,a+nh+2,a+1))]; put(vs,f,us,np.zeros((len(vs),2)))
# behind the temples and down the back in three tiers, the ends flicking out as at the sides of the picture
for y0,y1,o,w,n in ((2.4,-4.6,.05,.46,18),(4.6,-3.2,.2,.55,20),(6.6,-1.2,.34,.58,21),(7.7,2.0,.5,.58,21)):
    for i in range(n):
        q=1.42+(2*np.pi-2.84)*(i+.5+.3*J(1))/n; a=abs(wrap(q)); side=1 if q<np.pi else -1; sw=side*np.interp(a,[1.4,1.9,2.5,3.14],[.62,.42,.2,.1])+J(.07); lo=max(y1,np.interp(a,[1.4,1.8,2.1,3.2],[3.6,1.9,-3.6,-4.8]))+J(.4); o1=o+rng.uniform(-.05,.15); drawn([pl(q-sw*.75,y0,o*.4),pl(q-sw*.4,y0*.62+lo*.38,o1),pl(q+sw*.1,y0*.25+lo*.75,o1),pl(q+sw*.75,lo,o1*.7+.12+.4*rng.random())],w*rng.uniform(.75,1.2),.2,.9 if y1>-3 else .55)
# the top, pressed in by the crown and rising inside it, combed from the whorl at the back
def dome(q,t): # t: 0 at the whorl, 1 at the crown
    c=np.array([C[0]+(rc(q)-.45)*np.cos(q),base(0,0)+.9,C[1]+(rc(q)-.45)*np.sin(q)]); top=np.array([C[0]-3.6,13.1,C[1]+.6]); a=t*np.pi/2; return np.array([top[0]+(c[0]-top[0])*np.sin(a),c[1]+(top[1]-c[1])*np.cos(a),top[2]+(c[2]-top[2])*np.sin(a)])
vs=[dome(2*np.pi*i/40,j/10)-[0,.25,0] for i in range(41) for j in range(11)]; us=[((i%8+.5)/8,(1-.1-.8*j/10)*(148/448)) for i in range(41) for j in range(11)]; f=[k for i in range(40) for j in range(10) for a in [i*11+j] for k in ((a,a+1,a+11),(a+11,a+1,a+12))]; put(vs,f,us,np.zeros((len(vs),2)))
for ring,(a0,a1,n) in enumerate(((.0,.62,15),(.12,1.02,26),(.4,1.03,26))):
    for i in range(n):
        q=2*np.pi*(i+.5*ring)/n+J(.08); sw=.55+.2*J(1); P=np.array([dome(q+sw*(1-t)**1.3,a0+(a1-a0)*t)+np.array([0,.12+.28*np.sin(np.pi*t),0]) for t in np.linspace(0,1,7)]); N=P-np.array([C[0],5,C[1]]); N/=np.linalg.norm(N,axis=1,keepdims=True); drawn(P,rng.uniform(.6,.85),.26,.12,N=N)
# the painting: the picture's own hair, evened between its sunny and its shaded side, over the strips
crop=big[PY:PY+TH,PX:PX+TW]; yy,xx=np.mgrid[PY:PY+TH,PX:PX+TW]; m=(cv2.erode(M,np.ones((7,7)))[PY:PY+TH,PX:PX+TW]*(yy>512+(xx-150)*.074+16)).astype('f4'); lum=crop.mean(2); lo=gaussian_filter(lum*m,70)/(gaussian_filter(m,70)+1e-3); gain=np.clip((150/np.maximum(lo,20))**.75,.6,2.4)[...,None]; art=crop*gain
near=distance_transform_edt(m<.5,return_indices=True)[1]; art=np.where(m[...,None]>.5,art,art[near[0],near[1]]); art=cv2.resize(art,(672,300),interpolation=cv2.INTER_AREA); g=art.mean(2)/255; art=.2*art+.8*dye((g-.09)*1.32); art=np.vstack([art,strips]); cv2.imwrite('hair.png',art.clip(0,255).astype('u1'))
hv,hf,hu,hw=map(np.concatenate,(V,F,U,Wt))
# every piece faces outward
np.savez('hair.npz',hv=hv.astype('f4'),hf=hf,hu=hu.astype('f4'),hw=hw.astype('f4')); print('skipped',globals().get('skipped',0),'hair',len(hv),len(hf))
