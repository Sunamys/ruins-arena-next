"""His face, built on the points measured in the picture, so that the paint fits by itself: every corner of the mesh is a known place in the picture. Turned to look ahead, given its depth, rounded between the points, and carried on over the skull."""
import os; import numpy as np,cv2; from scipy.ndimage import gaussian_filter
LR=np.load('ref.npz')['L'].astype(float); d=np.load('fitted.npz'); SV,SF,own=d['v'].astype(float),d['f'],d['L']; tri=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'triangles.npy'))
cnt={}; es=lambda t:[tuple(sorted((t[i],t[(i+1)%3]))) for i in range(3)]
for t in tri:
    for e in es(t): cnt[e]=cnt.get(e,0)+1
tri=np.array([t for t in tri if sum(cnt[e]==3 for e in es(t))<3])
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
EYES=[([33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],468),([263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249],473)]
UP=[78,191,80,81,82,13,312,311,310,415,308]; LOW=[78,95,88,178,87,14,317,402,318,324,308]
o2=np.stack([-(own[:,0]-500)/44,-(own[:,1]-500)/44],1); mir=np.array([np.argmin(np.hypot(o2[:468,0]+p[0],o2[:468,1]-p[1])) for p in o2[:468]]); mir=np.r_[mir,np.arange(468,478)]; mir[468:478]=[473,474,477,476,475,468,469,472,471,470]
# look ahead: the turn at which the middles of all pairs stand on one line, with the depth the points themselves have
X=np.stack([LR[:,0],-LR[:,1],-LR[:,2]],1); ro=np.arctan(((X-X[mir])[:468,0]*(X-X[mir])[:468,1]).sum()/((X-X[mir])[:468,0]**2).sum()); c,s=np.cos(-ro),np.sin(-ro); X[:,:2]=X[:,:2]@np.array([[c,s],[-s,c]]); M=(X+X[mir])/2
G=np.stack([M[:468,2],M[:468,1],np.ones(468)],1); k=np.linalg.lstsq(G,M[:468,0],rcond=None)[0]; psi=np.arctan(k[0]); print('turned by %.1f degrees'%np.degrees(psi)); x=X[:,0]*np.cos(psi)-X[:,2]*np.sin(psi); z=X[:,0]*np.sin(psi)+X[:,2]*np.cos(psi); p=np.radians(1.5); X=np.stack([x,X[:,1]*np.cos(p)-z*np.sin(p),X[:,1]*np.sin(p)+z*np.cos(p)],1)
m=np.median((X[:468,0]+X[mir][:468,0])/2); X[:,0]-=m; S=X[mir]*[-1,1,1]; mean=(X+S)/2; X=mean+(X-mean)*np.array([.25,.5,.0])   # the same bones left and right; a little of the frown's own slant stays
sc=(o2[:468,1]*(X[:468,1]-X[:468,1].mean())).sum()/((X[:468,1]-X[:468,1].mean())**2).sum(); P=np.stack([X[:,2]*sc,X[:,1]*sc,-X[:,0]*sc],1); P[:,1]+=o2[:468,1].mean()-P[:468,1].mean()
# how deep, from the skull that was fitted before
front=SV[SV[:,0]>0]; from scipy.spatial import cKDTree; tr=cKDTree(front[:,[2,1]]); ii=tr.query(P[:468][:,[2,1]],k=12)[1]; dx=front[ii,0].max(1); core=(np.abs(P[:468,2])<5)&(P[:468,1]>-8)&(P[:468,1]<4.5); a,b=np.polyfit(P[:468][core,0],dx[core],1); print('depth of the points against the skull: x',a.round(2)); a=np.clip(a,.85,1.2); P[:,0]=P[:,0]*a; P[:,0]+=np.median(dx[core]-P[:468][core,0]); print('width',P[:468,2].min().round(2),P[:468,2].max().round(2),'high',P[:468,1].min().round(2),P[:468,1].max().round(2))
V=[*P[:468]]; T=[*map(tuple,tri)]; UVp=[*LR[:468,:2]]
def orient(t): a,b,c=(np.array(V[i]) for i in t); return t if np.cross(b-a,c-a)[0]>0 else (t[0],t[2],t[1])
# a face seen from the front: every piece looks forward; under the nose and at the edges it follows its neighbours
side={}; good=[None]*len(T)
for i,t in enumerate(T):
    for e in es(t): side.setdefault(e,[]).append(i)
seed=max(range(len(T)),key=lambda i:abs(np.cross(V[T[i][1]]-V[T[i][0]],V[T[i][2]]-V[T[i][0]])[0])); good[seed]=orient(T[seed]); st=[seed]
while st:
    i=st.pop(); t=good[i]
    for j in range(3):
        a,b=t[j],t[(j+1)%3]
        for n in side[tuple(sorted((a,b)))]:
            if good[n] is None: u=T[n]; w=[q for q in u if q not in (a,b)][0]; good[n]=(b,a,w); st.append(n)
T=good; hard=set()
for loop,mid in EYES: # an eyeball behind the lids
    ring=[]; cen=P[mid].copy(); L=P[loop]; cen=.35*cen+.65*L.mean(0); cen[0]=L[:,0].mean()
    for q,i in enumerate(loop): V.append(V[i]-np.array([.09,0,0])); UVp.append(LR[i,:2]); ring.append(len(V)-1); hard.add(len(V)-1)
    n=len(loop); T+=[t for q in range(n) for a,b,c,e in [(loop[q],loop[(q+1)%n],ring[q],ring[(q+1)%n])] for t in ((a,c,b),(b,c,e))]; last=ring
    for f in (.62,.28):
        r2=[]
        for q,i in enumerate(loop): w=cen+(P[i]-cen)*f; base=V[ring[q]][0]*f+(1-f)*(cen[0]-.09); w[0]=base+.24*(1-f*f); V.append(w); UVp.append(LR[mid,:2]+(LR[i,:2]-LR[mid,:2])*f if f<.5 else (LR[mid,:2]*.5+LR[loop,:2].mean(0)*.5)*(1-f)+LR[i,:2]*f); r2.append(len(V)-1)
        T+=[t for q in range(n) for a,b,c,e in [(last[q],last[(q+1)%n],r2[q],r2[(q+1)%n])] for t in ((a,c,b),(b,c,e))]; last=r2
    V.append(np.array([cen[0]-.09+.24,cen[1],cen[2]])); UVp.append(LR[mid,:2]); T+=[(last[q],len(V)-1,last[(q+1)%n]) for q in range(n)]
    a,b,c=[np.array(V[i]) for i in T[-1]]; 
    if np.cross(b-a,c-a)[0]<0: k0=len(T)-n*7; T[k0:]=[(a,c,b) for a,b,c in T[k0:]]
k0=len(T)
for i in range(10): a,b,c,e=UP[i],UP[i+1],LOW[i],LOW[i+1]; T+=[t for t in ((a,b,c),(b,e,c)) if len(set(t))==3]
T[k0:]=[orient(t) for t in T[k0:]]
# round the skull: from the edge of the face back over the cheeks, the jaw and the brow
O=np.array([-.5,1.0,0]); A_=SV[SF[:,0]]; E1,E2=SV[SF[:,1]]-A_,SV[SF[:,2]]-A_
def hit(D):
    h=np.cross(D,E2); a=(E1*h).sum(1); ok=np.abs(a)>1e-9; f=np.where(ok,1/np.where(ok,a,1),0); s_=O-A_; u=f*(s_*h).sum(1); q=np.cross(s_,E1); v=f*(q@D); t=f*(E2*q).sum(1); g=ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(t>0); return t[g].max() if g.any() else 9.
# the jawbone: down from the earlobe to the height of the mouth, round its corner, and forward to the chin
JAW=[np.array(p,float) for p in ((-1.5,-.6,5.75),(-1.45,-3.2,5.55),(-.75,-5.55,5.0),(1.6,-7.0,3.85),(4.6,-8.2,2.0))]; JR=[1.0,1.15,1.2,1.05,.95]; tt=np.linspace(4,13,181)
def jaw(D):
    p=O+tt[:,None]*D; p=p*np.array([1,1,np.sign(D[2]) or 1]); best=0
    for a,b,ra,rb in zip(JAW,JAW[1:],JR,JR[1:]):
        d=b-a; t=np.clip(((p-a)@d)/(d@d),0,1); e=np.linalg.norm(p-a-t[:,None]*d,axis=1)-(ra+(rb-ra)*t); g=tt[e<0]; best=max(best,g.max() if len(g) else 0)
    return best
def soft(a,b,k=.9): h=max(k-abs(a-b),0)/k; return max(a,b)+h*h*k*.25
rel=np.array([V[i] for i in OVAL])-O; r0=np.linalg.norm(rel,axis=1); th=np.arccos(rel[:,0]/r0); ph=np.arctan2(rel[:,1],rel[:,2]); ph=np.unwrap(ph); mid=LR[OVAL,:2].mean(0); last=list(OVAL); steps=(.05,.11,.18,.26,.35,.46,.6,.78,.97); n=len(OVAL); assert (OVAL[0],OVAL[n//2])==(10,152)
far=lambda i,s_:(lambda t:np.array([np.cos(t),np.sin(t)*np.sin(ph[i]),np.sin(t)*np.cos(ph[i])]))(th[i]+(np.radians(174)-th[i])*s_)
G=np.array([[soft(hit(D),jaw(D)) for D in (far(i,s_) for i in range(n))] for s_ in (0,)+steps])   # how far out the skin lies, ring by ring
for _ in range(5): G[1:]=.5*G[1:]+.25*np.roll(G[1:],1,1)+.25*np.roll(G[1:],-1,1)                    # one clean line for the jaw, without lumps
for _ in range(2): G[1:-1]=.5*G[1:-1]+.25*G[:-2]+.25*G[2:]
other=(-np.arange(n))%n; G=.5*G+.5*G[:,other]                                                        # and the same on both sides
for k_,s_ in enumerate(steps):
    ring=[]; R=G[k_+1]+(r0-G[0])*(1-s_)**5
    for i in range(n): V.append(O+far(i,s_)*R[i]); e=LR[OVAL[i],:2]-mid; UVp.append(LR[OVAL[i],:2]+e/np.linalg.norm(e)*(8+13*k_)); ring.append(len(V)-1)
    k0=len(T); T+=[t for i in range(n) for a,b,c,e in [(last[i],last[(i+1)%n],ring[i],ring[(i+1)%n])] for t in ((a,c,b),(b,c,e))]; a,b,c=[np.array(V[i]) for i in T[k0]]
    if np.cross(b-a,c-a)@(a-O)<0: T[k0:]=[(a,c,b) for a,b,c in T[k0:]]
    last=ring
V,T,UVp=np.array(V),np.array(T),np.array(UVp)
# rounded between the points (curved triangles that pass through every one of them)
N=np.zeros_like(V); fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
for i in range(3): e1=V[T[:,(i+1)%3]]-V[T[:,i]]; e2=V[T[:,(i+2)%3]]-V[T[:,i]]; ang=np.arccos(np.clip((e1*e2).sum(1)/(np.linalg.norm(e1,axis=1)*np.linalg.norm(e2,axis=1)+1e-12),-1,1)); np.add.at(N,T[:,i],fn/(np.linalg.norm(fn,axis=1,keepdims=True)+1e-12)*ang[:,None])
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
def rounded(n):
    p=[V[T[:,i]] for i in range(3)]; q=[N[T[:,i]] for i in range(3)]; w=lambda i,j:((p[j]-p[i])*q[i]).sum(1,keepdims=True); b=lambda i,j:(2*p[i]+p[j]-w(i,j)*q[i])/3
    b210,b120,b021,b012,b102,b201=b(0,1),b(1,0),b(1,2),b(2,1),b(2,0),b(0,2); E=(b210+b120+b021+b012+b102+b201)/6; b111=E+(E-(p[0]+p[1]+p[2])/3)/2; vs=[];us=[];idx={}
    for i in range(n+1):
        for j in range(n+1-i): u,v_=i/n,j/n; w_=1-u-v_; idx[i,j]=len(vs); vs.append(p[0]*w_**3+p[1]*u**3+p[2]*v_**3+b210*3*w_*w_*u+b120*3*w_*u*u+b201*3*w_*w_*v_+b021*3*u*u*v_+b102*3*w_*v_*v_+b012*3*u*v_*v_+b111*6*w_*u*v_); us.append(UVp[T[:,0]]*w_+UVp[T[:,1]]*u+UVp[T[:,2]]*v_)
    f=[(idx[i,j],idx[i+1,j],idx[i,j+1]) for i in range(n) for j in range(n-i)]+[(idx[i+1,j],idx[i+1,j+1],idx[i,j+1]) for i in range(n) for j in range(n-1-i)]; m=len(vs); vs=np.stack(vs,1).reshape(-1,3); us=np.stack(us,1).reshape(-1,2); f=(np.array(f)[None]+np.arange(len(T))[:,None,None]*m).reshape(-1,3); key=np.round(np.c_[vs*300,us*2]).astype(int); _,i,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); f=inv[f]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]; return vs[i],us[i],f
fv,fu,ff=rounded(3); np.savez('skin.npz',v=fv,uv=fu,f=ff); print('face',len(fv),len(ff))
