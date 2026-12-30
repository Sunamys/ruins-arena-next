"""His painting: each piece of clothing in one solid color, with only its folds shaded, as the owner asked; the cloak, his face and his hair as Meshy painted them, taken point by point from the heavy model. python paint.py folder scripts [size]"""
import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from scipy.spatial import cKDTree
D=sys.argv[1]; N=int(sys.argv[3]) if len(sys.argv)>3 else 2048; j=np.load(D+'/joined.npz'); F,L,P,SRC=j['F'],j['L'],j['P'],j['src']; U=np.load(D+'/lay.npz')['U']; h=np.load(D+'/heavy.npz'); C,HN,col=h['C'],h['N'],h['col'].astype(float); pc=np.load(D+'/piece.npz'); HP,HL=pc['P'],pc['HL']; fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); hsv=lambda c:cv2.cvtColor(np.asarray(c,np.float32)[None],cv2.COLOR_RGB2HSV)[0]; rng=np.random.RandomState(5); lum=lambda c:c@np.array([.3,.59,.11])
idx=np.full((N,N),-1,np.int32); q8=np.round(np.stack([U[...,0]*N,(1-U[...,1])*N],-1)*16-8).astype(np.int32)
for i in range(len(F)): cv2.fillConvexPoly(idx,q8[i],int(i),cv2.LINE_8,4)
grow=idx.copy()
for _ in range(5): d=cv2.dilate((grow+1).astype(np.float32),np.ones((3,3))).astype(np.int32)-1; grow=np.where(grow<0,d,grow)
yy,xx=np.nonzero(grow>=0); f=grow[yy,xx]; t=np.stack([U[f][...,0]*N,(1-U[f][...,1])*N],-1); p=np.stack([xx+.5,yy+.5],1); a,b,c=t[:,0],t[:,1],t[:,2]; cr=lambda u,v:u[:,0]*v[:,1]-u[:,1]*v[:,0]; A=cr(b-a,c-a); A=np.where(abs(A)<1e-9,1e-9,A); w1=cr(p-a,c-a)/A; w2=cr(b-a,p-a)/A; w=np.clip(np.stack([1-w1-w2,w1,w2],1),0,1); w/=w.sum(1)[:,None]
S=(SRC[F[f]]*w[...,None]).sum(1); G=(P[F[f]]*w[...,None]).sum(1); l=L[f]; print('spots',len(f),'filled',round((idx>=0).mean(),2),flush=True)
# ---- the paint there, only from the same kind of stuff
out=np.zeros((len(f),3)); fold=np.zeros(len(f)); kinds=np.zeros((len(f),8)); near=np.zeros((len(f),1),int); bend=np.zeros(len(C),np.float32)
def cave(I): # how deep in a fold each face lies: what is round it stands before it
    T=cKDTree(C[I]); r=np.zeros(len(I)); sub=I[rng.choice(len(I),max(len(I)//14,1),replace=False)]; T2=cKDTree(C[sub])
    for tr,at,k in ((T,I,28),(T2,sub,24)): d,q=tr.query(C[I],k=k,workers=4); v=C[at[q]]-C[I][:,None]; r+=((v*HN[I][:,None]).sum(2)/(d.mean(1)[:,None]+1e-6)).mean(1)*.5
    return r
for k in np.unique(l):
    m=np.flatnonzero(l==k); I=np.flatnonzero(HL==k); bend[I]=cave(I); dd,i=cKDTree(C[I]).query(S[m],k=5,workers=4); ww=1/(dd+4e-4)**2; ww/=ww.sum(1)[:,None]; o=I[i]; out[m]=(col[o]*ww[...,None]).sum(1); fold[m]=(bend[o]*ww).sum(1)
    for e in range(8): kinds[m,e]=((HP[o]==e)*ww).sum(1)
def grain(s,k=5):
    q=np.zeros(len(G))
    for _ in range(k*3): d_=unit(rng.normal(size=3)); q+=np.sin(G@d_*rng.uniform(.6,1.6)*s+rng.uniform(0,6.28))
    return q/np.sqrt(k*1.5)
RGB=lambda *q:np.array(q)/255.; SOLID=np.stack([RGB(38,66,128),RGB(208,164,78),RGB(112,72,42),RGB(232,214,178),RGB(84,54,35),RGB(176,132,86),RGB(126,86,52)])
side=(l==4)&(G[:,1]>40)&(G[:,0]<3.5)&(abs(G[:,2])>4.5); kinds[side]=0; kinds[side,0]=1 # what shows of his trousers through the slit at his hip is tunic
g1,g2=grain(.45),grain(2.2); own=kinds[:,:7]; dressed=own.sum(1); base=(own@SOLID)/np.maximum(dressed,1e-6)[:,None]; k=own.argmax(1); fine=np.clip(lum(out)/np.maximum(np.array([.22,.40,.36,.72,.25,.55,.36])[k],.05),.6,1.45); keepfine=np.array([0,.55,.35,0,.12,0,.12])[k]
shade=1-.62*np.clip(fold,0,.6)+.22*np.clip(-fold,0,.5); cool=np.array([.86,.92,1.06]); c=base*(shade*(1+.028*g1+.022*g2)*fine**keepfine)[:,None]; dark=np.clip(1-shade,0,.35)[:,None]*1.6; c=c*(1-dark)+c*cool*dark
under=(l==0)&(G[:,1]>62)&(np.linalg.norm(S-S,axis=1)>-1); m=dressed>.5; out[m]=c[m]
# low on the front of his cloak Meshy's painting ran into the tunic's: it is red there too
vn=np.zeros_like(P); n_=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(vn,F[:,e],n_) for e in range(3)]; nn=unit(vn)[F[f]]; nn=(nn*w[...,None]).sum(1); q=hsv(out); trim=(q[:,0]>28)&(q[:,0]<52)&(q[:,1]>.45)&(q[:,2]<.74); m=np.flatnonzero(((l==1)|(l==2))&(S[:,2]>.17)&(S[:,2]<.42)&(S[:,1]<.07)&(S[:,0]<.10)&((nn[:,0]>.1)|(nn[:,2]>.35))&~trim&~((q[:,0]<18)|(q[:,0]>340))); hq=hsv(col); I=np.flatnonzero((HL==1)&((hq[:,0]<14)|(hq[:,0]>345))&(hq[:,1]>.45)&(C[:,2]>.15)&(C[:,2]<.5)); print('red again',len(m)); d,i=cKDTree(C[I]).query(S[m],k=12,workers=4); out[m]=col[I[i]].mean(1)

# his crown: bright, clean gold and clear blue stones; his hair as it was, a little more golden
hd=l==3; q=hsv(out); gem=hd&(S[:,2]>.7)&(q[:,0]>195)&(q[:,0]<250)&(q[:,1]>.45)&(S[:,2]>.76); T=cKDTree(C[HL==3]); hc=hsv(col[HL==3]); gv=((hc[:,0]>29)&(hc[:,0]<52)&(hc[:,1]>.40))
i=np.flatnonzero(hd&(G[:,1]>np.where(G[:,0]>1,99.2,98.4))); vote=gv[T.query(S[i],k=14,workers=4)[1]].mean(1); cw=np.zeros(len(l)); fr=(G[i,0]>1.5)&(G[i,1]<99.9); gs=gv&(hc[:,1]>.5); v2=gs[T.query(S[i],k=30,workers=4)[1]].mean(1); cw[i]=np.where(fr,fade(.42,.62,v2),fade(.3,.5,vote))*(~gem[i]); L0=lum(out); med=np.median(L0[cw>.6]); g=RGB(226,182,88)*(np.clip(L0/med,.55,1.5)**.75*shade**.6)[:,None]; out=out*(1-cw[:,None])+g*cw[:,None]; out[gem]=RGB(52,92,196)*np.clip(L0[gem]/np.median(L0[gem]),.6,1.8)[:,None]
np.savez(D+'/spots.npz',S=S,G=G,l=l,yy=yy,xx=xx,cw=cw,gem=gem)
# ---- his eyes, painted anew: Meshy had smeared them. Gray-blue, calm and stern, the lids a little low
ey=np.flatnonzero((l==3)&(G[:,0]>2.2)&(abs(G[:,1]-96.6)<2.2)&(abs(G[:,2])<4.6)&(nn[:,0]>.0)); CY,CZ=96.62,(2.02,2.02)
for s_ in (-1,1): # -1 his left
    e=ey[G[ey,2]*s_>.2]; u=G[e,2]*s_-CZ[(s_+1)//2]; v=G[e,1]-CY-.07*u; W_=1.22; c=out[e]; sk=np.array([.80,.60,.49]); ln=lambda c,a,q:c*(1-a[:,None])+np.array(q)*a[:,None]; aa=lambda d,k=.045:fade(-k,k,d)
    r=np.clip(1-(u/W_)**2,0,1); up=.345*r**.62-.03*u; lo=-.31*r**.8-.02; c=ln(c,aa(1-np.hypot((u+.12)/1.78,(v-.02)/.68),.22),sk*.90)                                                   # the smear goes
    c=ln(c,.42*np.exp(-((v-up-.20)/.055)**2)*(abs(u)<1.25),sk*.62); c=ln(c,.25*fade(.75,.1,v-up)*(v>up)*(abs(u)<1.4),sk*.70)                                                   # the fold of the lid, and the shade under the brow
    inn=aa(up-v)*aa(v-lo)*(abs(u)<W_); c=ln(c,inn,[.87,.84,.79]); iu,iv=.02,.03; d=np.hypot(u-iu,v-iv); c=ln(c,inn*aa(.47-d),[.17,.23,.33]); c=ln(c,inn*aa(.39-d),np.array([.35,.46,.59])); c=ln(c,inn*aa(.39-d)*fade(.05,-.25,v-iv)*.55,[.58,.70,.80]); c=ln(c,inn*aa(.17-d),[.05,.05,.07]); c=ln(c,inn*.5*fade(-.02,.34,v-up+.36),[.30,.24,.24]); c=ln(c,inn*aa(.085-np.hypot(u-iu+.16*s_*-1,v-iv-.15)),[.98,.97,.94])
    c=ln(c,np.exp(-((v-up)/(.085+.03*(u>0)))**2)*(abs(u)<W_+.06),[.16,.10,.09]); c=ln(c,.5*np.exp(-((v-lo)/.05)**2)*(abs(u)<W_),[.42,.26,.21]); c=ln(c,.5*np.exp(-((u+W_-.02)**2+(v+.03)**2)/.012),[.72,.42,.36]); out[e]=c
out*=(1+.012*grain(1.3)+.012*grain(4.))[:,None]; im=np.zeros((N,N,3),np.float32); im[:]=[.45,.30,.25]; im[yy,xx]=out.clip(0,1); cv2.imwrite(D+'/paint.png',(im[...,::-1]*255).round().astype(np.uint8)); print('painted')
