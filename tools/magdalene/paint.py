"""Her painting, point by point from the heavy model, with her face, hair and stained cloth painted anew. python paint.py folder scripts [size]"""
import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from scipy.spatial import cKDTree
D=sys.argv[1]; N=int(sys.argv[3]) if len(sys.argv)>3 else 2048; j=np.load(D+'/joined.npz'); F,L,P,SRC=j['F'],j['L'],j['P'],j['src']; U=np.load(D+'/lay.npz')['U']; e=np.load(D+'/cols.npz'); p0=np.load(D+'/p0.npz'); fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); hsv=lambda c:cv2.cvtColor(np.asarray(c,np.float32)[None],cv2.COLOR_RGB2HSV)[0]; rgb=lambda c:cv2.cvtColor(np.asarray(c,np.float32)[None],cv2.COLOR_HSV2RGB)[0]; rng=np.random.RandomState(5)
# ---- where each spot of the picture lies on her
idx=np.full((N,N),-1,np.int32); q8=np.round(np.stack([U[...,0]*N,(1-U[...,1])*N],-1)*16-8).astype(np.int32)
for i in np.flatnonzero(L!=4): cv2.fillConvexPoly(idx,q8[i],int(i),cv2.LINE_8,4)
grow=idx.copy()
for _ in range(5): # the paint runs on past every edge
    d=cv2.dilate((grow+1).astype(np.float32),np.ones((3,3))).astype(np.int32)-1; grow=np.where(grow<0,d,grow)
yy,xx=np.nonzero(grow>=0); f=grow[yy,xx]; t=np.stack([U[f][...,0]*N,(1-U[f][...,1])*N],-1); p=np.stack([xx+.5,yy+.5],1); a,b,c=t[:,0],t[:,1],t[:,2]; cr=lambda u,v:u[:,0]*v[:,1]-u[:,1]*v[:,0]; A=cr(b-a,c-a); A=np.where(abs(A)<1e-9,1e-9,A); w1=cr(p-a,c-a)/A; w2=cr(b-a,p-a)/A; w=np.clip(np.stack([1-w1-w2,w1,w2],1),0,1); w/=w.sum(1)[:,None]
S=(SRC[F[f]]*w[...,None]).sum(1); G=(P[F[f]]*w[...,None]).sum(1); l=L[f]; vn=np.zeros_like(P); n_=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(vn,F[:,k],n_) for k in range(3)]; vn=unit(vn); nn=unit((vn[F[f]]*w[...,None]).sum(1)); print('spots',len(f),flush=True)
# ---- the paint there, only from the same kind of stuff
hl=p0['L'][cKDTree(np.hstack([p0['C'],p0['N']*.01])).query(np.hstack([e['C'],e['N']*.01]),workers=4)[1]]; hh=hsv(e['red']); w_=np.flatnonzero((hl==1)|(hl==2)); isred=((hh[:,0]<17)|(hh[:,0]>345))&(hh[:,1]>.66); q=np.flatnonzero(l==1); i=cKDTree(e['C'][w_]).query(S[q],k=9,workers=4)[1]; sash=(G[q,0]>0)&(G[q,1]>60)&(G[q,2]>.5); c_=hsv(e['red'][w_[i]].mean(1)); l[q[(isred[w_[i]].mean(1)>.5)|(sash&(c_[:,0]<31)&(c_[:,1]>.56)&(c_[:,2]<.62)&(G[q,1]>66+.35*np.maximum(0,6-G[q,2])))]]=2; col=np.zeros((len(f),3)); kind=lambda k:{5:1,6:3,7:0}.get(k,k); hh=hsv(e['red'])
for k in np.unique(l):
    m=l==k; g=hl==kind(k)
    if k in (1,5): g&=(hh[:,2]>.3)&(hh[:,0]>19)&(hh[:,0]<60)&(e['red'][:,1]>.52*e['red'][:,0])
    if k==6: g=(e['C'][:,2]<-.2)&((hl==3)|((hl==0)&(e['C'][:,0]<.1)))&((hh[:,1]>.5)|(hh[:,2]<.35))&(hh[:,0]<33)
    if k==0: g=(hl==0)&(e['C'][:,2]>-.5)
    g=np.flatnonzero(g); dd,i=cKDTree(e['C'][g]).query(S[m],k=4,workers=4); ww=1/(dd+4e-4)**2; ww/=ww.sum(1)[:,None]; col[m]=(e['red'][g[i]]*ww[...,None]).sum(1)
lum=lambda c:c@np.array([.3,.59,.11])
def broad(m,s): # the same paint seen from afar: what is left when the fine strokes are gone
    cell=np.round(G[m]/s).astype(int); u,i=np.unique(cell,axis=0,return_inverse=True); i=i.ravel(); n=np.bincount(i); c=np.stack([np.bincount(i,col[m][:,k])/n for k in range(3)],1); ctr=u*s; dd,j=cKDTree(ctr).query(G[m],k=8,workers=4); ww=np.exp(-(dd/s/.9)**2)+1e-6; ww/=ww.sum(1)[:,None]; return (c[j]*ww[...,None]).sum(1)
def grain(s,k=5):
    q=np.zeros(len(G)); 
    for _ in range(k*3): d_=unit(rng.normal(size=3)); q+=np.sin(G@d_*rng.uniform(.6,1.6)*s+rng.uniform(0,6.28))
    return q/np.sqrt(k*1.5)
# robe: cream, its dark stains lifted, its patches and folds kept
m=(l==1)|(l==5); far=broad(m,5.); L_=lum(far); goal=.70; lift=np.clip(goal/np.maximum(L_,.12),.85,3.2)**.85; c=col[m]*lift[:,None]; ch0=np.array([1.12,.985,.78]); hu=hsv(c); hot=np.maximum(fade(27,19,hu[:,0]),fade(.52,.7,hu[:,1]))[:,None]; ch=far/L_[:,None]; c=c*(1+.65*(ch0/ch-1)); c=c*(1-hot)+lum(c)[:,None]*ch0*hot; dk=fade(.46,.30,lum(c))[:,None]; c=c*(1-dk)+ch0*(.40+.25*lum(c))[:,None]*dk; col[m]=c
# cloak: one red, brick in the light and wine in the folds; what the paint had of green and gray goes
m=l==2; c=col[m]; far=broad(m,4.); L_=lum(far); fine=np.clip(lum(c)/np.maximum(L_,.05),.55,1.5); v=np.clip(.5+.5*(L_-L_.mean())/(2.2*L_.std()+1e-6),0,1); a_,b_=np.array([.43,.105,.075]),np.array([.66,.19,.115]); base=a_+(b_-a_)*v[:,None]; h=hsv(c); true=((h[:,0]<20)|(h[:,0]>345))&(h[:,1]>.6); tr=true[:,None]*.45; col[m]=(base*(fine[:,None]**.9))*(1-tr)+c*tr
# skin away from the face: a little evened
m=((l==3)|(l==6)); c=col[m]; h=hsv(c); sk=fade(.42,.6,h[:,2])*fade(.82,.62,h[:,1]); base=np.array([.89,.68,.51]); c2=c*(1-.55*sk[:,None])+base*(lum(c)/.62)[:,None].clip(.72,1.12)*.55*sk[:,None]; col[m]=c2
m=l==6; c=col[m]; h=hsv(c); strap=fade(.42,.30,h[:,2]); even=np.array([.86,.64,.47])*(1+.05*grain(2.)[m]+.06*np.clip(nn[m][:,1],0,1))[:,None]; c=even*.8+c*.2; c=c*(1-strap[:,None])+col[m]*strap[:,None]; so=fade(1.25,.95,G[m][:,1])[:,None]; col[m]=c*(1-so)+np.array([.27,.16,.10])*so
# ---- her face, painted flat in front of her and laid on
M=1680; X0,Z1,SP=-.12,.92,.24; k_=M/SP; img=np.zeros((M,M,3),np.float32); e1=unit(np.array([.069,-.031])); e2=np.array([.031,.069])/np.hypot(.031,.069); O=np.array([.0085,.8215]); gx,gz=np.meshgrid(X0+(np.arange(M)+.5)/k_,Z1-(np.arange(M)+.5)/k_); uu=(gx-O[0])*e1[0]+(gz-O[1])*e1[1]; vv=(gx-O[0])*e2[0]+(gz-O[1])*e2[1]
RGB=lambda *q:np.array(q,np.float32)/255; img[:]=RGB(236,188,148); gau=lambda u,v,su,sv:np.exp(-((uu-u)/su)**2-((vv-v)/sv)**2)
def lay(a,c): global img; img=img*(1-a[...,None])+RGB(*c)*a[...,None]
for s in (-1,1):
    lay(.42*gau(s*.047,-.032,.021,.016),(222,128,98)); lay(.30*gau(s*.036,.012,.021,.0085),(176,112,86)); lay(.22*gau(s*.062,-.05,.012,.04),(196,136,100)); lay(.2*gau(s*.040,-.0125,.014,.003),(190,120,98)); lay(.16*gau(s*.0105,-.012,.004,.02),(190,130,98)); lay(.4*gau(s*.0062,-.0365,.0032,.0017),(120,60,46)); lay(.25*gau(s*.0118,-.033,.0025,.005),(196,122,92))
lay(.3*gau(0,-.026,.010,.007),(226,130,104)); lay(.25*gau(0,-.0405,.012,.003),(186,118,90)); lay(.35*gau(0,-.012,.0035,.018),(252,214,176)); lay(.25*gau(0,.06,.04,.02),(248,206,168)); lay(.28*gau(0,-.0735,.013,.0035),(190,124,94))
px=lambda u,v:np.array([((O[0]+u*e1[0]+v*e2[0])-X0)*k_,(Z1-(O[1]+u*e1[1]+v*e2[1]))*k_]); pts=lambda q:np.round(np.array([px(*r) for r in q])*16).astype(np.int32)
def curve(q,n=60): # a smooth line through some points
    q=np.array(q,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; from scipy.interpolate import PchipInterpolator as Pc; s=np.linspace(0,t[-1],n); return np.stack([Pc(t,q[:,0])(s),Pc(t,q[:,1])(s)],1)
def shape(q,c,a=1.,soft=1.2): k=np.zeros((M,M),np.uint8); cv2.fillPoly(k,[pts(q)],255,cv2.LINE_AA,4); lay(cv2.GaussianBlur(k,(0,0),soft).astype(np.float32)/255*a,c); return cv2.GaussianBlur(k,(0,0),soft).astype(np.float32)/255
def stroke(q,w,c,a=1.,soft=1.2): # a brush line whose width changes along it
    q=curve(q); d=np.gradient(q,axis=0); d=unit(d); n=np.stack([-d[:,1],d[:,0]],1); w=np.interp(np.linspace(0,1,len(q)),np.linspace(0,1,len(w)),w)[:,None]/2; return shape(np.vstack([q+n*w,(q-n*w)[::-1]]),c,a,soft)
frk=rng.uniform([-.066,-.05],[.066,.004],(420,2)) # freckles over the nose and the cheeks
for u,v in frk:
    d=np.exp(-((abs(u)-.032)/.022)**2-((v+.022)/.013)**2)+.8*np.exp(-(u/.012)**2-((v+.018)/.012)**2)
    if rng.rand()<d*.75 and not (abs(abs(u)-.0378)<.0195 and v>-.009): r=rng.uniform(.00045,.0009); lay(rng.uniform(.28,.6)*np.exp(-(((uu-u)**2+(vv-v)**2)/r**2)),(158,92,60))
for s in (-1,1): # eyes: dark, deep and older than the rest of her
    e_=lambda q:[(s*u,v) for u,v in q]; up=curve(e_([(.0205,-.0026),(.0255,.0024),(.0335,.0062),(.0425,.0058),(.0505,.0022),(.0552,-.0012)])); lo=curve(e_([(.0205,-.0026),(.0265,-.0046),(.0355,-.0064),(.0455,-.0056),(.0552,-.0012)])); al=np.zeros((M,M),np.uint8); eye=np.vstack([up,lo[::-1]]); cv2.fillPoly(al,[pts(eye)],255,cv2.LINE_AA,4); al=cv2.GaussianBlur(al,(0,0),1.).astype(np.float32)/255; keep=img.copy()
    lay(np.ones((M,M),np.float32),(238,228,214)); lay(.45*fade(.001,.006,vv),(150,128,118)); lay(.35*gau(s*.0215,-.002,.0025,.0025),(214,140,120)); iu,iv=s*.0382,.0002; r=np.hypot(uu-iu,vv-iv); lay(1-fade(.0066,.0072,r),(52,31,22)); lay((1-fade(.0052,.0063,r))*fade(.003,-.005,vv-iv)*.75,(134,82,42)); lay((1-fade(.0026,.0032,r)),(14,10,10)); lay(.35*fade(.0005,.0055,vv),(20,12,12)); lay(np.exp(-((uu-iu+.0022)**2+(vv-iv-.0026)**2)/.00085**2),(255,252,244)); lay(.5*np.exp(-((uu-iu-.0024)**2+(vv-iv+.0028)**2)/.0008**2),(226,190,140)); img=keep*(1-al[...,None])+img*al[...,None]
    stroke(up,[.0008,.0017,.0023,.0024,.0024,.0019],(28,18,20)); stroke(e_([(.052,.0012),(.0565,.0008),(.0592,.0024)]),[.0022,.0014,.0003],(28,18,20)); stroke(lo[8:],[.0003,.0007,.0010,.0010],(104,62,50),.8); stroke(e_([(.0225,.0032),(.031,.0098),(.043,.0102),(.054,.0045)]),[.0004,.0010,.0010,.0004],(140,84,64),.75,1.8)
    b=e_([(.0165,.0215),(.025,.0245),(.038,.0275),(.049,.0258),(.0605,.0185)]); stroke(b,[.0045,.0062,.0058,.0042,.0012],(44,33,34),.78,3.)
    q=curve(b,46) 
    for i in range(1,45): # hair by hair
        for _ in range(2): u,v=q[i]+rng.normal(0,.0009,2); g=i/45; dx=s*(.0022+.0022*g); dv=.0034*(1-1.5*g); stroke([(u-dx*.4,v-dv*.6),(u+dx*.3,v+dv*.2),(u+dx,v+dv*.5)],[.0007,.0008,.0002],(24,19,24),.7,.8)
top=[(-.0245,-.0572),(-.013,-.0532),(-.0045,-.0502),(0,-.0514),(.0045,-.0502),(.013,-.0532),(.0245,-.0572)]; midl=[(-.0245,-.0572),(-.012,-.0578),(0,-.0584),(.012,-.0578),(.0245,-.0572)]; bot=[(-.0245,-.0572),(-.013,-.0648),(0,-.0682),(.013,-.0648),(.0245,-.0572)]
shape(np.vstack([curve(top),curve(midl)[::-1]]),(172,84,74),.86,3.); shape(np.vstack([curve(midl),curve(bot)[::-1]]),(196,104,88),.82,3.4); lay(.35*gau(0,-.0632,.009,.0022),(238,164,142)); stroke(midl,[.0008,.0013,.0016,.0013,.0008],(98,42,40),.85,1.6)
for s in (-1,1): lay(.45*gau(s*.0255,-.0568,.0024,.0022),(142,76,60)) # the corners turn up a little
img*= (1+.02*cv2.GaussianBlur(rng.normal(size=(M,M)).astype(np.float32),(0,0),14)[...,None]*14); cv2.imwrite(D+'/facepaint.png',(img[...,::-1].clip(0,1)*255).round().astype(np.uint8))
m=(l==3)&(S[:,2]>.55); s_=S[m]; look=img[np.clip(((Z1-s_[:,2])*k_).astype(int),0,M-1),np.clip(((s_[:,0]-X0)*k_).astype(int),0,M-1)]; n0=nn[m]; frontal=fade(-.1,.25,n0[:,0])*fade(.60,.66,s_[:,2]); base=RGB(228,178,138)*(1-.12*fade(.70,.66,s_[:,2]))[:,None]; c=look*frontal[:,None]+base*(1-frontal[:,None]); robe=(col[m]@[.3,.59,.11]<.38)&(s_[:,2]<.655); on=fade(.60,.655,s_[:,2])[:,None]; col[m]=np.where(robe[:,None],col[m],c*on+col[m]*(1-on))
# ---- soft shade where cloth meets cloth is in her shape already; a little grain of paper over it all
m=(l==7)|((l==0)&(G[:,1]<48)); col[m]=np.array([.50,.34,.19])*(1+np.where(P[F[f[m]]][:,:,1].min(1)<34.5,.16,.2)*np.sin(G[m,1]*4.2+G[m,2]*2.6))[:,None]*(.8+.35*np.clip(nn[m,0],0,1))[:,None]
col*=(1+.02*grain(1.3)+.018*grain(4.))[:,None]
out=np.zeros((N,N,3),np.float32); out[:]=[.62,.45,.33]; out[yy,xx]=col.clip(0,1)
# ---- jet black hair, a cool gleam along it
x0,x1=int(.865*N),N; H=N; wv=x1-x0; sm=lambda a,b:cv2.GaussianBlur(rng.normal(size=(H,wv)).astype(np.float32),(0,0),sigmaX=a,sigmaY=b); st=sm(1.6,40); st/=st.std(); s2=sm(5,130); s2/=s2.std(); gl=np.clip(.5+.28*st+.3*s2,0,1.3); hb=RGB(11,11,14)+(RGB(36,38,47)-RGB(11,11,14))*(gl[...,None]**2.4); out[:,x0:]=hb
cv2.imwrite(D+'/paint.png',(out[...,::-1].clip(0,1)*255).round().astype(np.uint8)); print('painted')
