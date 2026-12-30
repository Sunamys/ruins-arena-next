"""Stands Arthur on the game's bones: legs straight, head level, arms hanging, his right arm made from his left, a tunic beneath the cloak, and what holds every point. python fit.py folder scripts. Writes joined.npz (points, faces, bones, and where on the heavy model each point takes its paint)."""
import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; import blend; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
D=sys.argv[1]; t=np.load(D+'/thin.npz'); V0,F=t['V'].astype(float),t['F']; L=np.load(D+'/lab.npz')['L']; tc=np.load(D+'/tcol.npz')['c']; fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
SC=55.5; HIPY,HW,KN,ANK=53.,5.8,28.,5.; SH,SY,UA,FA=9.6,80.5,17.,14.5
zs=[-.95,-.6,-.2,.0,.18,.34,.5,.62,.95]; cx=[.13,.12,.09,.082,.078,.088,.092,.1,.1]; cy=[-.01,-.015,-.045,-.05,-.07,-.05,-.03,-.03,-.03]
def body(P): P=np.asarray(P,float); return np.stack([-(P[...,1]-np.interp(P[...,2],zs,cy)),P[...,2]+.951,-(P[...,0]-np.interp(P[...,2],zs,cx))],-1)*SC
def rot(a,b): a,b=unit(a),unit(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
ry=lambda t:np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]])
# ---- every kind of stuff gets points of its own, so that what only lay on it can part from it
P0=[];FF=[];LL=[];n=0
for k in (0,1,3,4,6):
    f=F[L==k]
    if k==1: f=F[(L==1)|(L==2)]; l=L[(L==1)|(L==2)]
    else: l=np.full(len(f),k)
    u,i=np.unique(f,return_inverse=True); P0.append(V0[u]); FF.append(i.reshape(-1,3)+n); LL.append(l); n+=len(u)
S0=np.vstack(P0); F=np.vstack(FF); L=np.concatenate(LL); nv=len(S0); lab=np.zeros(nv,int); lab[F.ravel()]=np.repeat(np.where(L==2,1,L),3); B0=body(S0); Q=B0.copy(); x0,y0,z0=S0.T; X,Y,Z=B0.T
# ---- legs: each turned in two pieces so that it hangs from its hip, the foot nearly ahead. The skirt comes along with them
down=np.array([0,-1.,0]); J={}; legw=np.zeros((nv,2)); shift=np.zeros((2,60,3)); hs=np.linspace(0,60,60)
for i,(hip,kn,an) in enumerate((((.18,-.05,0.),(.242,.0,-.47),(.300,.05,-.86)),((-.018,-.05,0.),(-.015,-.02,-.47),(-.036,.004,-.86)))):
    d=-1 if i==0 else 1; h,k,a=(SC*np.array([-(q[1]+.05),q[2]+.951,-(q[0]-.081)]) for q in (hip,kn,an)); raw=np.stack([-(y0+.05),z0+.951,-(x0-.081)],1)*SC
    side=(x0>np.interp(z0,[-.95,-.6,-.35,-.1,.1],[.13,.125,.105,.075,.075])) if i==0 else (x0<=np.interp(z0,[-.95,-.6,-.35,-.1,.1],[.13,.125,.105,.075,.075])); m=np.flatnonzero((lab==4)&side); p=raw[m]
    sole=p[p[:,1]<1.2][:,[0,2]]; ax=np.linalg.svd(sole-sole.mean(0),full_matrices=False)[2][0]; ax*=np.sign(ax[0]); toe=np.arctan2(ax[1],ax[0]); T=[np.array([0,HIPY,d*HW]),np.array([0,KN,d*HW]),np.array([0,ANK,d*HW])]; print('leg',i,'toes out',np.degrees(toe).round(),h.round(1),k.round(1),a.round(1))
    def go(p,a_,b_,A,B): R=rot(b_-a_,down); q=(p-a_)@R.T; q[:,1]*=np.linalg.norm(B-A)/np.linalg.norm(b_-a_); return q+A
    f1=fade(k[1]+4,k[1]-4,p[:,1])[:,None]; f2=fade(a[1]+3.5,a[1]-1.5,p[:,1])[:,None]; q1,q2=go(p,h,k,T[0],T[1]),go(p,k,a,T[1],T[2]); turn=ry(toe-d*np.radians(9)); shin=rot(a-k,down); q2=(q2-T[2])@ry((toe-d*np.radians(9))*1.)@np.eye(3)+T[2] if False else q2
    q3=(p-a)@turn.T+T[2]; tw=ry((toe-d*np.radians(9))*.5); g=q1*(1-f1)+q2*f1; g=g*(1-f2)+q3*f2; Q[m]=g; legw[m,i]=1
    path=np.stack([np.interp(hs,[a[1],k[1],h[1]],[q[j] for q in (a,k,h)]) for j in (0,1,2)],1); shift[i]=T[2]*[1,0,1]-path*[1,0,1]
foot=lab==4; low=Q[foot][:,1].min(); 
sk=np.flatnonzero((lab==0)&(z0<.06)); p=np.stack([-(y0+.05),z0+.951,-(x0-.081)],1)[sk]*SC; r=fade(-.12,.12,(np.interp(p[:,1],hs,(shift[0,:,2]+shift[1,:,2])*0)+(x0[sk]-np.interp(z0[sk],[-.6,-.35,-.1,.1],[.125,.105,.075,.075])))); s=np.stack([np.stack([np.interp(p[:,1],hs,shift[i][:,j]) for j in (0,1,2)],1) for i in (0,1)]); g=p+s[0]*r[:,None]+s[1]*(1-r)[:,None]; w=fade(.06,-.06,z0[sk])[:,None]; g=B0[sk]*(1-w)+g*w
def rein(g,cap,give): r=np.hypot(g[:,0],g[:,2]); k=np.where(r>cap,(cap+(r-cap)*give)/np.maximum(r,1e-6),1); return g*np.stack([k,np.ones(len(g)),k],1)
Q[sk]=rein(g,np.interp(g[:,1],[18,35,53],[15.5,13.5,12]),.35)
# where his hand had touched the skirt, the scrap of it is smoothed away
e_=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); g_=coo_matrix((np.ones(2*len(e_)),(np.r_[e_[:,0],e_[:,1]],np.r_[e_[:,1],e_[:,0]])),(nv,nv)).tocsr(); n_=np.maximum(1,np.asarray(g_.sum(1)).ravel())[:,None]; m=(lab==0)&(x0>.255)&(z0>-.14)&(z0<.036)&(y0<-.02)
for _ in range(60): Q[m]=((g_@Q)/n_)[m]
# ---- the cloak hangs closer to him
c=np.flatnonzero(lab==1); Q[c]=rein(B0[c],np.interp(B0[c][:,1],[5,30,60,85],[24,21.5,18,16]),.3)
edges=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); G=coo_matrix((np.ones(2*len(edges)),(np.r_[edges[:,0],edges[:,1]],np.r_[edges[:,1],edges[:,0]])),(nv,nv)).tocsr(); dg=np.maximum(1,np.asarray(G.sum(1)).ravel())[:,None]
Q0=Q.copy()
for _ in range(25): # room for his right arm beneath it
    q=Q[c]; ay=np.clip(q[:,1],SY-UA-6,SY); R=np.interp(q[:,1],[SY-UA-6,SY-UA-1,SY-4,SY+5],[4.6,6.4,6.3,5.6]); v=q-np.stack([np.zeros(len(q)),ay,np.full(len(q),SH)],1); d=np.linalg.norm(v,axis=1); push=np.where((d<R)&(q[:,1]<SY+8)&((q[:,2]>SH-2.5)|(abs(q[:,0])>2.5)),R-d,0)*fade(SY-UA-9,SY-UA-5,q[:,1]); v[:,2]=np.where(v[:,2]<0,v[:,2]*.3,v[:,2]); dd=np.zeros_like(Q); dd[c]=unit(v)*push[:,None]
    for _ in range(6): sm=(G@dd)/dg; dd=np.where(np.linalg.norm(dd,axis=1)[:,None]>np.linalg.norm(sm,axis=1)[:,None],dd,sm*.97)
    Q[c]+=dd[c]*.7
# the lining goes along with the red cloth over it
rv=np.zeros(nv,bool); rv[F[L==1].ravel()]=True; li=np.flatnonzero((lab==1)&~rv); ri=np.flatnonzero(rv); d,i=cKDTree(B0[ri]).query(B0[li],k=5); mv=(Q-Q0); ww=1/(d+.2)**2; Q[li]=Q0[li]+(mv[ri[i]]*(ww/ww.sum(1)[:,None])[...,None]).sum(1)
print('arm still through the cloak',int((push>.4).sum()))
# ---- his left arm hangs straight, and is a little longer than Meshy made it: it was short for him
s,l,w_=(body(np.array(q)) for q in ((.262,-.02,.49),(.362,-.012,.25),(.354,-.072,.045))); print('arm as made',np.linalg.norm(l-s).round(1),np.linalg.norm(w_-l).round(1)); arm=np.where(lab==0,np.where(z0>.33,fade(.222,.285,x0-.35*np.maximum(0,z0-.42)),(x0>.243)&(z0>.0)&(y0<.1)),0.).astype(float); arm*=(z0>-.0); low_=(lab==0)&(z0<=.33)&(x0>.243)&(z0>-.02); 
arm[low_]=((z0>.0)&(x0>np.where(z0>.2,.243,.265+.0*z0))&(np.linalg.norm(np.cross(S0-[.362,-.012,.25],unit(np.array([.354,-.072,.045])-np.array([.362,-.012,.25]))),axis=1)<np.where(z0>.2,.125,.095)))[low_]
S_=np.array([0,SY,-SH]); E_=S_+down*UA; f=fade(-3,3,(B0-l)@unit(unit(l-s)+unit(w_-l))); T1=(B0-s)@rot(l-s,down).T; T1[:,1]*=UA/np.linalg.norm(l-s); T1+=S_; T2=(B0-l)@rot(w_-l,down).T; T2[:,1]*=FA/np.linalg.norm(w_-l); T2+=E_; A=T1*(1-f)[:,None]+T2*f[:,None]; Q=Q+(A-Q)*arm[:,None]; fore=f
# ---- his head level, turned to the front
a=np.radians(-25); dv,rv=np.array([np.sin(a),-np.cos(a),0]),np.array([np.cos(a),np.sin(a),0]); O=np.array([.08,-.05,.74])
def mark(px,py): u,v=(px-320)/1511,(340-py)/1511; q=S0[lab==3]; k=q-O; d=np.hypot(k@rv-u,k[:,2]-v); i=np.argsort(d)[:14]; i=i[np.argmax((q[i]-O)@dv)]; return q[i]
el,er,chin=(np.array([-q[1],q[2],-q[0]])*SC for q in (mark(410,332),mark(285,350),mark(335,498))); lf=unit(el-er); up=(el+er)/2-chin; up=unit(up-lf*(up@lf)); fw=np.cross(up,-lf); fw=fw if fw[0]>0 else -fw; print('face looks',fw.round(2),'up',up.round(2),'left',lf.round(2)); PIT=np.radians(float(sys.argv[3]) if len(sys.argv)>3 else 4); fw,up=fw*np.cos(PIT)-up*np.sin(PIT),up*np.cos(PIT)+fw*np.sin(PIT); RH=np.stack([fw,up,-lf])
NK=np.array([.8,87.5,-.4]); HD=np.array([.4,88.,-1.5]); hd=(lab==3)
hv=np.where(hd,fade(82.5,89.5,Y),0); H=(B0-NK)@RH.T+HD; Q=Q*(1-hv)[:,None]+H*hv[:,None]; print('head',Q[hd].min(0).round(1),Q[hd].max(0).round(1),'chin',((chin*0+chin)-0).round(1))
# ---- the net of the cloak, laid through its middle
B_=['pelvis','spine','chest','head','upper0','upper1','fore0','fore1','thigh0','thigh1','shin0','shin1','foot0','foot1']; NB=len(B_); I={k:i for i,k in enumerate(B_)}; NK_=121; COLS,ROWS=11,11; TOP,HEM=79.,8.; ck=lab==1
out=Q[:,2]; sleeve=ck*fade(5,12.5,out)*fade(46,60,Q[:,1])*(1-.55*fade(80,90,Q[:,1])); cv=np.flatnonzero(ck); v=Q[cv]; av=sleeve[cv]; an=np.degrees(np.arctan2(v[:,2],-(v[:,0]+1.5))); rows=[]
for r_ in range(ROWS):
    y=TOP+(HEM-TOP)*r_/(ROWS-1); m=abs(v[:,1]-y)<4
    if m.sum()<60: m=abs(v[:,1]-y)<9
    back=m&(an>-125)&(an<150)&(v[:,0]<np.where(v[:,2]>9,10,1)); lo,hi=np.percentile(an[back],[1.5,98.5]); g=np.linspace(lo,hi,90); p=[]
    for q in g: k=np.exp(-((an-q)/6)**2-((v[:,1]-y)/3)**2)*back; k/=k.sum()+1e-12; p.append([*(k@v),k@av])
    p=np.array(p); s=np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,[0,2]],axis=0).T))]; at=np.linspace(0,s[-1],COLS); q=np.stack([np.interp(at,s,p[:,i]) for i in range(4)],1); q[:,1]=y; rows.append(q)
net=np.array(rows)
for _ in range(2): net[1:-1]=(net[:-2]+2*net[1:-1]+net[2:])/4
net[:,:,1]=np.linspace(TOP,HEM,ROWS)[:,None]
for R in net: print(f'{R[0,1]:5.1f}',' '.join(f'{x:4.0f},{z:3.0f}' for x,z in R[:,[0,2]]),'arm',' '.join(f'{q:.1f}' for q in R[:,3]))
def knots(P):
    n=len(P); w=np.zeros((n,NK_)); vv=np.clip((TOP-P[:,1])/(TOP-HEM)*(ROWS-1),0,ROWS-1.0001); r=vv.astype(int); q=vv-r; turn=np.maximum.accumulate(np.arctan2(net[:,:,2],-(net[:,:,0]+1.5)),1); rd=turn[r]*(1-q)[:,None]+turn[r+1]*q[:,None]; a=np.arctan2(P[:,2],-(P[:,0]+1.5)); c=np.clip((a[:,None]>rd).sum(1)-1,0,COLS-2); i=np.arange(n); pp=np.clip((a-rd[i,c])/(rd[i,c+1]-rd[i,c]+1e-9),0,1)
    for dr,dc,k in ((0,0,(1-pp)*(1-q)),(0,1,pp*(1-q)),(1,0,(1-pp)*q),(1,1,pp*q)): np.add.at(w,(i,(r+dr)*COLS+c+dc),k)
    return w
# ---- what holds a point
def trunk(P): y=P[:,1]; w=np.zeros((len(P),NB+NK_)); c=fade(65,76,y); p_=1-fade(54,65,y); w[:,2]=c; w[:,1]=np.maximum(0,1-c-p_); w[:,0]=p_; return w
def sway(P):
    y=P[:,1]; w=np.zeros((len(P),NB+NK_)); leg=fade(56,37,y); lo=fade(32,18,y)*.45; r=fade(-8,8,P[:,2]); w[:,0]=1-leg
    for i,s in ((0,1-r),(1,r)): w[:,I[f'thigh{i}']]=leg*(1-lo)*s; w[:,I[f'shin{i}']]=leg*lo*s
    return np.where((y>58)[:,None],trunk(P),w)
W=sway(Q)
m=lab==4; y=Q[:,1]; ft=1-fade(ANK-2,ANK+3,y); sn=1-fade(KN-4.5,KN+4.5,y); pv=fade(HIPY-9,HIPY+1,y)*.8; lw=np.zeros_like(W); lw[:,0]=pv
for i in (0,1): lw[:,I[f'foot{i}']]=legw[:,i]*ft; lw[:,I[f'shin{i}']]=legw[:,i]*(1-ft)*sn; lw[:,I[f'thigh{i}']]=legw[:,i]*(1-ft)*(1-sn)*(1-pv)
W[m]=lw[m]; m=(lab==3)|(lab==6); hw=np.zeros_like(W); hw[:,3]=hv; hw[:,2]=1-hv; W[m]=hw[m]
aw=np.zeros_like(W); aw[:,I['upper0']]=1-fore; aw[:,I['fore0']]=fore; m=lab==0; W[m]=(W*(1-arm[:,None])+aw*arm[:,None])[m]
free=(1-fade(66,78,Q[:,1]))*np.where((Q[:,0]>2)&(Q[:,2]<9),1-fade(52,60,Q[:,1]),1); cw=np.zeros_like(W); cw[:,2]=1-sleeve; cw[:,I['upper1']]=sleeve*(1-.12*fade(66,58,y)); cw[:,I['fore1']]=sleeve*.12*fade(66,58,y); cw*=(1-free)[:,None]; cw[:,NB:]+=knots(Q)*free[:,None]; W[ck]=cw[ck]
keep=np.ones(len(F),bool); C=Q[F].mean(1); P_,F_,W_,SR,G_=[Q],[F],[W],[S0],[L]; n=nv
def add(P,f,w,s,l): global n; P_.append(P); F_.append(f+n); W_.append(w); SR.append(s); G_.append(np.full(len(f),l) if np.isscalar(l) else l); n+=len(P)
# the scraps of tunic that had grown into the cloak behind his chest go: a whole tunic takes their place
hid=(L==0)&(arm[F].max(1)<.2)&(C[:,1]>70)&((C[:,0]<-1)&(C[:,2]>-7)|(C[:,2]>5.5)); keep&=~hid
# ---- his right arm is his left one, turned over
af=np.flatnonzero((L==0)&(arm[F].min(1)>.5)); u,i=np.unique(F[af],return_inverse=True); g=Q[u]*[1,1,-1]; slim=1-.17*fade(SY-UA-1,SY-UA+3,g[:,1]); g[:,0]*=slim; g[:,2]=SH+(g[:,2]-SH)*slim; w=W[u].copy(); w[:,[I['upper0'],I['upper1'],I['fore0'],I['fore1']]]=w[:,[I['upper1'],I['upper0'],I['fore1'],I['fore0']]]; add(g,i.reshape(-1,3)[:,::-1],w,S0[u],0)
# ---- the tunic beneath the cloak
yr=np.linspace(62,85,12); K=30; th=np.arange(K)/K*2*np.pi; a_=np.interp(yr,[62,70,78,82,85],[6.6,7.0,6.6,5.0,3.6]); b_=np.interp(yr,[62,70,78,82,85],[7.2,8.2,8.8,7.8,4.4]); mx=np.interp(yr,[62,72,85],[.6,0,-1.2]); u_=np.stack([mx[:,None]+np.cos(th)*a_[:,None],np.repeat(yr[:,None],K,1),np.sin(th)*b_[:,None]],-1); uf=blend.rings(u_); up_=u_.reshape(-1,3); tun=np.flatnonzero((lab==0)&(arm<.05)&(z0>.27)&(z0<.42)&(y0<-.0)&(x0>.0)); hsv=cv2.cvtColor(np.load(D+'/heavy.npz')['col'][cKDTree(np.load(D+'/heavy.npz')['C']).query(S0[tun])[1]][None],cv2.COLOR_RGB2HSV)[0]; tun=tun[(hsv[:,0]>195)&(hsv[:,0]<235)&(hsv[:,1]>.55)]; print('blue spots',len(tun)); add(up_,uf,trunk(up_),S0[tun[cKDTree(Q[tun][:,1:]*[1,.4]).query(up_[:,1:]*[1,.4])[1]]],0)
F_[0]=F[keep]; G_[0]=L[keep]; P=np.vstack(P_); F=np.vstack(F_); W=np.vstack(W_); SRC=np.vstack(SR); L=np.concatenate(G_)
# bits that hang on nothing
k=connected_components(coo_matrix((np.ones(2*len(F)),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(len(P),)*2),directed=False)[1]; sz=np.bincount(k[F[:,0]],minlength=k.max()+1); ok=sz[k[F[:,0]]]>=30; print('bits',(~ok).sum()); F,L=F[ok],L[ok]; u,i=np.unique(F,return_inverse=True); P,W,SRC,F=P[u],W[u],SRC[u],i.reshape(-1,3)
o=np.argsort(-W,1)[:,:4]; q=np.take_along_axis(W,o,1); W2=np.zeros_like(W); np.put_along_axis(W2,o,q/q.sum(1,keepdims=True),1); print('all',len(P),len(F),np.bincount(L),'bare',(W.sum(1)<.98).sum(),'floor',P[:,1].min().round(2),'top',P[:,1].max().round(1))
np.savez(D+'/joined.npz',P=P,F=F,W=W2,src=SRC,L=L,net=net,bones=np.array(B_+[f'k{i}' for i in range(NK_)]))
r=lambda P:np.stack([-P[:,2],-P[:,0],P[:,1]],1); hv_=np.load(D+'/heavy.npz'); cc=np.median(hv_['col'][cKDTree(hv_['C']).query(SRC[F].mean(1),k=7,workers=4)[1]],1)*255
cv2.imwrite(D+'/join.png',np.vstack([np.hstack([draw(r(P),F,cc,a,(0,0,53),112,640,680) for a in (0,90,180,270)]),np.hstack([draw(r(P),F,cc,a,(0,0,53),112,640,680,mask=(L!=2)&(L!=1)) for a in (0,90,180,270)]),np.hstack([draw(r(P),F,cc,a,(0,0,95),30,640,680) for a in (0,40,90,180)])]))
