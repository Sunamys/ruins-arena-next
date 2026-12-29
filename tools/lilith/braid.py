# One thick braid down her back in place of two that meet in a tail, as the owner asked: painted hair by hair in her own colors, on ready_front.webp and ready_back.webp. Run after hair.py.
import cv2, numpy as np
K=6; R=np.random.default_rng(7)
LIGHT,MID,DARK,DEEP=[np.array(c,float) for c in ((214,232,240),(168,197,214),(112,146,172),(62,88,114))]
def tone(t): t=float(np.clip(t,0,1))*3; P=[DEEP,DARK,MID,LIGHT]; i=min(2,int(t)); return P[i]+(P[i+1]-P[i])*(t-i)
def curve(p,n=24):
    t=np.linspace(0,1,n)[:,None]; p=[np.array(q,float) for q in p]
    return (1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3]
class Sheet:
    """A part of the picture, six times as large, to paint on."""
    def __init__(s,im,x0,y0,x1,y1): s.im=im; s.o=(x0,y0,x1,y1); s.c=cv2.resize(im[y0:y1,x0:x1],None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC).astype(np.uint8); s.was=s.c.copy()
    def px(s,p): return np.round((np.asarray(p,float)-s.o[:2])*K*16).astype(np.int32)
    def hair(s,p,t,w=.5): cv2.polylines(s.c,[s.px(p)],False,tuple(float(v) for v in tone(t)),max(1,int(round(w*K))),cv2.LINE_AA,4)
    def area(s,p,blur=.6):
        q=[np.array(a,float) for a in p]; o=[]
        for a,b in zip(q,q[1:]+q[:1]): o+=[a*.8+b*.2,a*.2+b*.8]
        m=np.zeros(s.c.shape[:2],np.uint8); cv2.fillPoly(m,[s.px(o)],255,cv2.LINE_AA,4); return cv2.GaussianBlur(m,(0,0),blur*K)[...,None]/255.
    def keep(s,m): s.c=(s.was*(1-m)+s.c*m).astype(np.uint8); s.was=s.c.copy()
    def done(s): x0,y0,x1,y1=s.o; s.im[y0:y1,x0:x1]=cv2.resize(s.c,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)
def sweep(s,starts,mids,end,spread,n,base):
    """Hair lying side by side from `starts` over `mids` to `end`."""
    a=np.array(starts,float); m=np.array(mids,float); u=np.linspace(0,1,len(a)); order=R.permutation(n)
    f=lambda A,k: np.array([np.interp(k,u,A[:,0]),np.interp(k,u,A[:,1])])
    for i in range(n*3):
        k=(order[i%n]+R.random())/n; g=.5+.5*np.sin(k*23+1.3)*np.sin(k*11+.4); p=f(a,k)+R.normal(0,2.2,2); q=f(m,k)+R.normal(0,1.6,2); e=np.array(end)+np.array([(k-.5)*spread[0],(abs(k-.5)*-2+1)*spread[1]])
        s.hair(curve([p,p*.45+q*.55,q,e]),base+.36*g-.10*abs(k-.5)+R.normal(0,.08),1.1 if i<n else R.uniform(.2,.5))
def plait(s,line,width,laps):
    """Three strands laid over one another along `line`: every lap comes in from one side and dives under the next."""
    P=curve(line,400); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.stack([-T[:,1],T[:,0]],1); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; L/=L[-1]
    at=lambda v,w: (lambda i: P[i]+N[i]*w*width(v))(int(np.clip(np.searchsorted(L,v),0,399)))
    edges=np.cumsum([width(i/laps)**.8 for i in range(laps+1)]); edges=(edges-edges[0])/(edges[-1]-edges[0])
    cv2.fillPoly(s.c,[s.px([at(v,-.44) for v in np.linspace(0,1,60)]+[at(v,.44) for v in np.linspace(1,0,60)])],tuple(tone(.30)),cv2.LINE_AA,4)
    for i in range(-1,laps):
        v0,h,side=(edges[i],edges[i+1]-edges[i],1 if i%2 else -1) if i>=0 else (-edges[1],edges[1],1)
        warm=R.normal(0,.05)
        for j in range(150):
            q=(j%50+R.random())/50; first=j<50; # q: from the upper edge of the lap to the lower
            a=(v0+h*(-.75+q*1.75),side*(.40+.13*np.sin(np.pi*q))); b=(v0+h*(-.05+q*1.95),side*(.56-.10*abs(q-.5))); c=(v0+h*(.62+q*1.62),side*(.10)); d=(v0+h*(1.30+q*1.05),side*(-.30+.12*q))
            pts=curve([at(np.clip(x[0],0,1),x[1]) for x in (a,b,c,d)],18); round_=np.sin(np.pi*np.clip(q*.92+.04,0,1))**.7; lit=.26+.52*round_+warm+(.05 if side<0 else -.04)+R.normal(0,.11)
            for z in range(0,17,3): along=z/17; s.hair(pts[z:z+4],lit-.38*max(0,along-.62)/.38-.16*max(0,.2-along)/.2,1.0 if first else R.uniform(.2,.42))
        for q in (0.0,1.0): # the shade between two laps
            a,b,c,d=[(v0+h*(-.75+q*1.75),side*.42),(v0+h*(-.05+q*1.95),side*.54),(v0+h*(.62+q*1.62),side*.1),(v0+h*(1.30+q*1.05),side*(-.30+.12*q))]; s.hair(curve([at(np.clip(x[0],0,1),x[1]) for x in (a,b,c,d)],18),  .16+.12*R.random(),.32)
    return at
if __name__=='__main__':
    b=cv2.imread('tools/lilith/ready_back.webp'); bare=cv2.imread('dist/checks/bare_back.png'); f=cv2.imread('tools/lilith/ready_front.webp')
    # Where the old hair lay on her back the engraving is the same as on her other side.
    hole=cv2.imread('dist/checks/bare_hole.png',0); flip=cv2.warpAffine(bare,np.float32([[-1,0,1003],[0,1,0]]),(1024,1024),flags=cv2.INTER_CUBIC); hole[:178]=0; a=cv2.GaussianBlur(cv2.dilate(hole,np.ones((5,5))),(0,0),2)[...,None]/255.; bare=(bare*(1-a)+flip*a).clip(0,255).astype(np.uint8)
    s=Sheet(bare,430,25,580,370); head=s.area([(458,70),(454.5,90),(457,109),(463,121),(475,129),(487,138),(500,142),(513,139),(526,130.5),(540,116.5),(551,101),(559,87),(561,74),(556,50),(530,40),(500,36),(476,42),(462,56)],.8)*s.area([(440,96),(452,92),(466,100),(482,116),(499,122),(516,118),(534,104),(548,88),(575,74),(590,200),(430,200)],6.5)
    sweep(s,[(454,58),(460,48),(470,42),(484,38),(499,36),(515,38),(532,43),(548,54),(560,62)],[(458,104),(468,116),(481,112),(491,108),(500,106),(510,109),(520,113),(536,110),(552,98)],(499,136),(17,5),420,.46); s.c=cv2.GaussianBlur(s.c,(0,0),.45*K); s.keep(head)
    line=[(499,130),(505,190),(494,250),(494,334)]; w=lambda v: 31-3*v-11*v*v if v>.06 else 22+150*v
    # its shade on the armor
    m=np.zeros(s.c.shape[:2],np.uint8); cv2.polylines(m,[s.px(curve(line,60)+np.array([5,4]))],False,255,24*K,cv2.LINE_AA,4); m=cv2.GaussianBlur(m,(0,0),3.2*K)[...,None]/255.*.42; m[:int((150-25)*K)]*=.4; s.c=(s.c*(1-m)+np.array([38,62,92])*m).astype(np.uint8)
    plait(s,line,w,13)
    s.c=cv2.GaussianBlur(s.c,(0,0),.3*K)
    # a gold clasp, and the ends below it
    for i in range(130): k=R.uniform(-1,1); s.hair(curve([(494+k*4.5,333),(494+k*8,340),(493+k*7,349),(492+k*2.5+R.normal(0,.8),357+R.normal(0,3))]),.45+.3*R.random()-.2*abs(k),R.uniform(.3,.7))
    for y in np.linspace(330.5,336.5,30): t=(y-330.5)/6; cv2.polylines(s.c,[s.px([(487,y-.6),(490,y+.5),(494,y+.9),(498,y+.5),(501,y-.6)])],False,tuple((np.array([60,130,185])*(.55+.75*np.sin(np.pi*t)))+np.array([90,90,70])*max(0,np.sin(np.pi*t)-.8)*4),int(.4*K),cv2.LINE_AA,4)
    s.done()
    # In front the hair is swept back over the crown, without the little braid there.
    s=Sheet(f,430,25,520,195); m=s.area([(490,38),(478,40),(466,50),(457,64),(453,78),(455,88),(466,88),(474,86),(480,74),(488,58),(497,42)],.9)
    sweep(s,[(452,66),(460,52),(470,42),(482,37),(496,36)],[(450,74),(458,68),(466,62),(474,58),(484,54)],(464,92),(20,0),170,.52); s.keep(m); s.done()
    for n,i in (('front',f),('back',bare)): cv2.imwrite(f'tools/lilith/ready_{n}.webp',i,[cv2.IMWRITE_WEBP_QUALITY,97])
