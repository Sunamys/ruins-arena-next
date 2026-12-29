"""python tools/lilith/hose.py fitted.npz ivory.png out.png: the cloth behind (seat, backs of the thighs and knees, calves) painted like the front of her pelvis, as the owner asked: the same cream, with the same share of gray shadows, laid on as folds. The outlines were traced on pictures of her from behind and in front, 1000 dots for 66 units."""
import sys,numpy as np,cv2
d=np.load(sys.argv[1]); p=cv2.imread(sys.argv[2])[...,::-1].astype(np.float32)/255; N=len(p); v,f,u=d['body_v'],d['body_f'],d['body_u']; ramp=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
two=lambda q:[q,[(480-x,y) for x,y in q]]
BACK=[[(80,30),(180,55),(240,100),(320,50),(362,78),(425,90),(425,150),(402,170),(372,193),(252,342),(246,208),(232,208),(229,338),(108,193),(92,150)]]+two([(60,262),(72,252),(110,290),(226,412),(228,500),(218,492),(160,476),(104,494),(98,500)])+two([(98,535),(160,518),(222,535),(222,615),(165,640),(98,618)])+two([(95,725),(103,695),(121,681),(140,683),(166,712),(190,683),(203,681),(218,700),(220,760),(208,900),(166,905),(118,900)])
FRONT=[[(50,98),(108,72),(232,153),(362,72),(420,105),(376,172),(334,232),(252,300),(247,205),(220,205),(221,296),(152,232),(110,184),(86,135)]]
def draw(L,soft): m=np.zeros((1000,480),np.uint8); [cv2.fillPoly(m,[np.array(q,np.int32)],255) for q in L]; return cv2.GaussianBlur(m,(0,0),soft).astype(np.float32)/255
BELT=[[(78,172),(116,168),(168,92),(262,14),(240,-6),(150,48),(84,140)],[(236,-4),(300,34),(352,78),(395,92),(398,62),(300,-6)]]; B_,F_=draw(BACK,1.3)*(1-draw(BELT,1.3)),draw(FRONT,1.3); pool=np.maximum(0,B_-draw(BACK,9)),np.maximum(0,F_-draw(FRONT,9)) # the wash gathers at its edges
_,j=np.unique((v*300).round().astype(np.int64),axis=0,return_inverse=True); j=j.ravel(); t=v[f]; n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); vn=np.zeros((j.max()+1,3)); [np.add.at(vn,j[f[:,i]],n) for i in range(3)]; vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9; vn=vn[j]
B=list(d['bones']); arm=d['body_w'][:,[B.index(k) for k in('upper0','upper1','fore0','fore1')]].sum(1)>.3; use=(v[f][:,:,1].max(1)<75)&(v[f][:,:,1].min(1)>8)&~arm[f].any(1); Fr=np.zeros((N,N),np.float32); pos=np.zeros((N,N,3),np.float32); nor=np.zeros((N,N,3),np.float32); W=np.zeros((N,N),np.float32); E=np.zeros((N,N),np.float32)
mid=np.array([np.median(v[(abs(v[:,1]-h)<1.5)&(v[:,1]<75)&~arm][:,0]) for h in range(0,80)]); at=lambda m,x,y:cv2.remap(m,x.astype(np.float32).reshape(-1,1),y.astype(np.float32).reshape(-1,1),cv2.INTER_LINEAR).ravel()
for edge,k in [(2,k) for k in np.flatnonzero(use)]+[(.05,k) for k in np.flatnonzero(use)]: # first a rim round each face, then the faces themselves over it
    q=np.stack([u[f[k]][:,0],1-u[f[k]][:,1]],-1)*N-.5; lo=np.maximum(np.floor(q.min(0)-2).astype(int),0); hi=np.minimum(np.ceil(q.max(0)+2).astype(int),N-1); X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); a,b=q[1]-q[0],q[2]-q[0]; D=a[0]*b[1]-a[1]*b[0]
    if abs(D)<1e-9: continue
    s=((X-q[0,0])*b[1]-(Y-q[0,1])*b[0])/D; r=(a[0]*(Y-q[0,1])-a[1]*(X-q[0,0]))/D; l=edge/max(abs(D)**.5,1); on=(s>-l)&(r>-l)&(s+r<1+l)
    if not on.any(): continue
    w=np.stack([1-s-r,s,r],-1)[on]; g=w@v[f[k]]; nx=(w@vn[f[k]])[:,0]; back=1-ramp(-.05,.22,nx); low=ramp(40,37,g[:,1]) if 0 else (g[:,1]<33).astype(float); back=back*(1-low)+low*(1-ramp(-.2,.6,g[:,0]-np.interp(g[:,1],np.arange(80),mid)+.3)); y=(74-g[:,1])/.066; zb=240+g[:,2]/.066; W[Y[on],X[on]]=at(B_,zb,y)*back; Fr[Y[on],X[on]]=at(F_,480-zb,y)*(1-back); E[Y[on],X[on]]=at(pool[0],zb,y); pos[Y[on],X[on]]=g; nor[Y[on],X[on]]=w@vn[f[k]]
h=cv2.cvtColor(p,cv2.COLOR_RGB2HSV); cloth=ramp(.44,.58,h[...,2]); lum=p@np.array([.3,.59,.11],np.float32); wide=cv2.GaussianBlur(lum,(0,0),5)
# what the front is made of: its colors from the darkest to the lightest
m=(Fr>.9)&(h[...,2]>.40)&(h[...,1]<.44)&(h[...,0]>24); c=p[m]; o=np.argsort(wide[m]); K=64; tone=np.array([np.median(q,0) for q in np.array_split(c[o],K)]); tone=cv2.GaussianBlur(tone.astype(np.float32),(1,0),0,sigmaX=.1,sigmaY=2) if 0 else np.stack([np.convolve(np.pad(tone[:,i],4,'edge'),np.ones(9)/9,'valid') for i in range(3)],1); print('front, dark to light',tone[[2,16,32,48,61]].round(2).tolist())
on=W>.02; q,n=pos[on].astype(float),nor[on].astype(float); x,y,z=q.T; S_=lambda a,b,t:ramp(a,b,t); leg=np.abs(z); rng=np.random.RandomState(3)
def noise(a,b): r=0; [r:=r+np.sin(a*np.cos(t)*k+b*np.sin(t)*k+e) for t,k,e in zip(rng.uniform(0,6.28,7),rng.uniform(.6,1.7,7),rng.uniform(0,6.28,7))]; return r/2.6
seat=S_(46,54,y); knee=S_(41.5,40,y)*S_(31.5,33,y); calf=S_(31.5,28,y); w_=.35*noise(z*.5,y*.4) # an unsteady hand
# one soft light from above, matte: what faces up is light, what turns under or away goes gray
s_=.20*n[:,1]-.16*S_(.55,1,np.abs(n[:,2]))
fold=60.7+.045*(leg-4.2)**2+.4*w_; low=fold-y; s_-=.42*S_(-1.6,.25,low)*np.exp(-np.maximum(0,low)/2.4)*S_(9.6,6.2,leg)*S_(.2,1.8,leg)   # the fold where the seat meets the thigh
s_-=seat*(.20*np.exp(-(leg/.85)**2)*S_(70,64,y)+.10*np.exp(-(leg/2.4)**2)*S_(69,62,y)); s_-=(1-seat)*(1-calf)*.13*S_(4.2,1.8,leg)       # the seam, and the inside of the thighs
s_-=knee*(.13*np.exp(-((y-36.6+.3*w_)/.55)**2)+.09*np.exp(-((y-34.4+.3*w_)/.45)**2)+.07*np.exp(-((y-39+.3*w_)/.5)**2)); s_-=calf*.12*np.exp(-((leg-5.6)/.45)**2); s_-=.55*E[on]+.02*w_
fine=(lum-wide)[on]; t=np.clip(.70+s_,0,1); col=np.stack([np.interp(t*(K-1),np.arange(K),tone[:,i]) for i in range(3)],1)+.8*fine.clip(-.07,.05)[:,None]
k=(W*cloth)[on][:,None]; r=p.copy(); r[on]=p[on]*(1-k)+col*k; cv2.imwrite(sys.argv[3],(r[...,::-1].clip(0,1)*255).round().astype(np.uint8)); print('front',np.median(c,0).round(2),'behind',np.median(r[W>.9],0).round(2))
