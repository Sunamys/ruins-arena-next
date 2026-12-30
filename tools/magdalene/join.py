"""All of her in one: rest points, faces, bones, and where on the heavy model each point takes its paint."""
import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from scipy.spatial import cKDTree
import blend; src=open(sys.argv[2]+'/fit.py').read().split('# ---- which arm')[0]; exec(src)
z_=np.load(D+'/fit0.npz'); arm,lab,f01=z_['arm'],z_['lab'],[z_['f0'],z_['f1']]; o_=np.load(D+'/fit1.npz'); Q,hv=o_['Q'],o_['hv']; X,Y,Z=B0.T; C=B0[F].mean(1); hair=lab==4; cloak=lab==2; HIPY,HW,KN,ANK=51.,4.4,26.,5.+0
B_=['pelvis','spine','chest','head','hair0','hair1','upper0','upper1','fore0','fore1','thigh0','thigh1','shin0','shin1','foot0','foot1']; NB=len(B_); I={k:i for i,k in enumerate(B_)}; NK_=121
brow=np.zeros(nv); sk_=(lab==3)&(V0[:,1]<-.02)
for bx,bz in ((.003,.861),(.0475,.842)): brow=np.maximum(brow,fade(.021,.013,np.hypot(V0[:,0]-bx,V0[:,2]-bz)))
brow*=sk_; adj=G0=None
from scipy.sparse import coo_matrix as _c
_e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); _g=_c((np.ones(2*len(_e)),(np.r_[_e[:,0],_e[:,1]],np.r_[_e[:,1],_e[:,0]])),(nv,nv)).tocsr(); _d=np.maximum(1,np.asarray(_g.sum(1)).ravel())[:,None]
for _ in range(60): Q=Q+((_g@Q)/_d-Q)*brow[:,None]*.6 # no carved brows: they are painted
def _len(P): e=np.sort(_e,1); return e,np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1)
_i,_a=_len(B0); _i,_b=_len(Q); _s=np.where((_a>.05)&(lab[_i[:,0]]==lab[_i[:,1]]),abs(np.log((_b+.02)/(_a+.02))),0); bent=np.zeros(nv); [np.maximum.at(bent,_i[:,k],_s) for k in (0,1)]; bent=fade(.08,.3,bent)
for _ in range(6): bent=np.maximum(bent*.9,(_g@bent)/_d[:,0])
bent*=(1-fade(.5,.75,V0[:,2])*(lab==3)); _t=(lab!=4)|(hv>.02); Q1=blend.relax(B0,Q,F,bent*_t); print('relaxed',(bent>.3).sum(),'moved most',np.linalg.norm(Q1-Q,axis=1).max().round(2),'stretch',np.percentile(_s,99).round(3),'now',np.percentile(np.where(_s>0,abs(np.log((_len(Q1)[1]+.02)/(_a+.02))),0),99).round(3)); Q=Q1
# ---- the net of the cloak, laid through its middle
COLS,ROWS=11,11; TOP,HEM=75.,9.; cv=np.unique(F[L==2]); v=Q[cv]; av=arm[cv]; a=np.degrees(np.arctan2(v[:,2],-(v[:,0]+1.5))); out=[]
for r_ in range(ROWS):
    y=TOP+(HEM-TOP)*r_/(ROWS-1); m=abs(v[:,1]-y)<4; 
    if m.sum()<60: m=abs(v[:,1]-y)<9
    back=m&(a>-120)&(a<150)&(v[:,0]<np.where(v[:,2]>9,9,1)); lo,hi=np.percentile(a[back],[1.5,98.5]); g=np.linspace(lo,hi,90); P=[]
    for q in g: k=np.exp(-((a-q)/6)**2-((v[:,1]-y)/3)**2)*back; k/=k.sum()+1e-12; P.append([*(k@v),k@av[:,1]])
    P=np.array(P); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,[0,2]],axis=0).T))]; at=np.linspace(0,s[-1],COLS); q=np.stack([np.interp(at,s,P[:,i]) for i in range(4)],1); q[:,1]=y; out.append(q)
net=np.array(out); 
for _ in range(2): net[1:-1]=(net[:-2]+2*net[1:-1]+net[2:])/4
net[:,:,1]=np.linspace(TOP,HEM,ROWS)[:,None]
for R in net: print(f'{R[0,1]:5.1f}',' '.join(f'{x:4.0f},{z:3.0f}' for x,z in R[:,[0,2]]),'arm',' '.join(f'{q:.1f}' for q in R[:,3]))
def knots(P):
    n=len(P); w=np.zeros((n,NK_)); vv=np.clip((TOP-P[:,1])/(TOP-HEM)*(ROWS-1),0,ROWS-1.0001); r=vv.astype(int); q=vv-r; turn=np.arctan2(net[:,:,2],-(net[:,:,0]+1.5)); turn=np.maximum.accumulate(turn,1); rd=turn[r]*(1-q)[:,None]+turn[r+1]*q[:,None]; a=np.arctan2(P[:,2],-(P[:,0]+1.5)); c=np.clip((a[:,None]>rd).sum(1)-1,0,COLS-2); i=np.arange(n); pp=np.clip((a-rd[i,c])/(rd[i,c+1]-rd[i,c]+1e-9),0,1)
    for dr,dc,k in ((0,0,(1-pp)*(1-q)),(0,1,pp*(1-q)),(1,0,(1-pp)*q),(1,1,pp*q)): np.add.at(w,(i,(r+dr)*COLS+c+dc),k)
    return w
# ---- what holds a point
def trunk(P): y=P[:,1]; w=np.zeros((len(P),NB+NK_)); c=fade(63,74,y); p_=1-fade(51,63,y); w[:,2]=c; w[:,1]=np.maximum(0,1-c-p_); w[:,0]=p_; return w
def sway(P): # the skirt goes with thighs and shins alike
    y=P[:,1]; w=np.zeros((len(P),NB+NK_)); leg=fade(52,34,y); low=fade(29,10,y)*.62; r=fade(-9,9,P[:,2]); w[:,0]=1-leg
    for i,s in ((0,1-r),(1,r)): w[:,I[f'thigh{i}']]=leg*(1-low)*s; w[:,I[f'shin{i}']]=leg*low*s
    return np.where((y>58)[:,None],trunk(P),w) if (y>58).any() else w
W=trunk(Q); K=np.hstack([np.zeros((nv,NB)),knots(Q)])
# far from the shoulder a point belongs to the arm or it does not: what is halfway would be drawn out in strings when she lifts it
for i in (0,1): d_=np.linalg.norm(B0-J['sh'][i],axis=1); k_=fade(4,9,d_)*~hair; sharp=fade(.42,.58,arm[:,i]); arm[:,i]=np.where(cloak&(i==1),arm[:,i],arm[:,i]*(1-k_)+sharp*k_)
arm[cloak,0]*=fade(80,85,Y[cloak])
free=np.where(cloak,(1-fade(62,75,Y))*np.where((X>2)&(Z<9),1-fade(50,58,Y),1),0); front=hair&(X>1.5)&(Y>50); free=np.where(hair,np.where(front,0,1-fade(70,84,Y)),free)
chest=np.zeros_like(W); chest[:,2]=1; W=np.where((cloak|hair)[:,None]&~front[:,None],chest,W)
armW=np.zeros_like(W)
for i in (0,1): armW[:,I[f'upper{i}']]+=arm[:,i]*(1-f01[i]*np.where(cloak,.15,1)); armW[:,I[f'fore{i}']]+=arm[:,i]*f01[i]*np.where(cloak,.15,1)
sa=arm.sum(1).clip(0,1); W=W*(1-sa)[:,None]+armW; W=W*(1-free)[:,None]+K*free[:,None]; hd=np.zeros_like(W); hd[:,3]=1; W=W*(1-hv)[:,None]+hd*hv[:,None]
# ---- which faces stay
CQ=Q[F].mean(1); fa=arm[F].mean(1); x0,y0,z0=p['C'].T; keep=np.ones(len(F),bool)
beyond=np.zeros(len(F),bool)
for i in (0,1): l,w=J['el'][i],J['wr'][i]; u_=unit(w-l); beyond|=(L!=2)&(L!=4)&(fa[:,i]>.5)&((C-w)@u_>.9)
tass=(L==0)&(C[:,1]<48)&(C[:,1]>28)&(C[:,0]>4)&(abs(C[:,2])<6); belt=(L==0)&(C[:,1]>=48)&(C[:,1]<72)&(fa.max(1)<.3)
footR=(L==0)&(C[:,1]<9.5)&(abs(x0+.05)<.1); legR=((L==3)&(C[:,1]<30)&(fa.max(1)<.3)); footL=(C[:,1]<14)&(x0>.19)&(L!=2)&(L!=4)
keep&=~beyond&~((L==1)&(C[:,1]<57.6)&(fa.max(1)<.3))&~((L==3)&(C[:,1]<52)&(fa.max(1)<.3))&~((L==0)&(C[:,1]<48)&(fa.max(1)<.3))&~footL&~((L==1)&(C[:,1]<48))
E=lambda q:np.linalg.norm(q[F]-q[F][:,[1,2,0]],axis=2); st=(E(Q)/(E(B0)+.15)).max(1); mix=(lab[F].min(1)!=lab[F].max(1)); torn=(st>1.7)&mix&(C[:,1]>74); torn|=(st>3)&mix; keep&=~torn; 
_f=lambda W_,P_,ang:sum_pose(W_,P_,ang)
def sum_pose(W_,P_,ang): # as if she lifted both arms: what would be drawn out then is cut now
    out=np.zeros_like(P_); base=W_.copy(); hold=net[:,:,3].ravel()*np.repeat([1,.9,.8,.5]+[0]*(ROWS-4),COLS)
    for i in (0,1):
        d=-1 if i==0 else 1; S_=np.array([0,SY,d*SH]); a=np.radians(ang); R=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); G_=(P_-S_)@R.T+S_; wa=W_[:,I[f'upper{i}']]+W_[:,I[f'fore{i}']]+(W_[:,NB:]@hold if i else 0); out+=wa[:,None]*(G_-P_)
    return P_+out
R1_=E(Q)
for ang in (75,-50):
    Pz=sum_pose(W,Q,ang); s2=(E(Pz)/(R1_+.25)).max(1); sd=np.minimum(np.linalg.norm(CQ-[0,SY,-SH],axis=1),np.linalg.norm(CQ-[0,SY,SH],axis=1)); cut=(s2>np.where((L==2)&~mix,4.5,1.9))&((sd>8)|mix)&(L!=4); torn|=cut; print('cut at',ang,cut.sum())
from scipy.sparse import coo_matrix as _co; from scipy.sparse.csgraph import connected_components as _cc
kf=np.flatnonzero(keep&~torn); lb_=_cc(_co((np.ones(2*len(kf)),(np.r_[F[kf,0],F[kf,1]],np.r_[F[kf,1],F[kf,2]])),(nv,nv)),directed=False)[1][F[kf,0]]; sz=np.bincount(lb_); bits=kf[(sz[lb_]<60)&(L[kf]!=4)&(L[kf]!=0)]; torn[bits]=True; keep&=~torn; print('bits',len(bits)); print('torn',torn.sum(),'stretched elsewhere',((st>2)&keep).sum())
P_,F_,W_,S_,G_=[Q],[F[keep]],[W],[V0],[L[keep]]; n=nv
def add(P,f,w,s,l): global n; P_.append(P); F_.append(f+n); W_.append(w); S_.append(s); G_.append(np.full(len(f),l)); n+=len(P)
S=np.load(D+'/skirt.npz'); sk=S['sk']; R,A,_=sk.shape; ij=np.arange(R*A).reshape(R,A); a_,b_,c_,d_=ij[:-1],np.roll(ij,-1,1)[:-1],ij[1:],np.roll(ij,-1,1)[1:]; sf=np.concatenate([np.stack([a_,b_,c_],-1).reshape(-1,3),np.stack([b_,d_,c_],-1).reshape(-1,3)]); sp=sk.reshape(-1,3)
nn=np.cross(sp[sf[:,1]]-sp[sf[:,0]],sp[sf[:,2]]-sp[sf[:,0]]); sf=sf if ((sp[sf].mean(1)*[1,0,1])*nn).sum()>0 else sf[:,::-1]
near=S['own'].reshape(-1)>.5; at=np.where(near[:,None],S['at'].reshape(-1,3),S['at2'].reshape(-1,3)); add(sp,sf,sway(sp),at,5)
row0=int(np.argmax(S['ys']<40)); isf=sf[(sf.min(1)>=row0*A)][:,::-1]; inn=sp.copy(); inn[:,[0,2]]*=1-.7/np.hypot(inn[:,0],inn[:,2])[:,None]; add(inn,isf-0,sway(sp),at,5)
# ---- what she wears underneath: the body of the robe and the two sleeves, seen where cloak, sleeve and robe were cut apart
rv=np.flatnonzero(((lab==1)|(lab==2))&(arm.max(1)<.2)&(Q[:,1]>54)&(Q[:,1]<84)); yr=np.linspace(56,83,14); K_=28; tr2=np.arange(K_)/K_*2*np.pi; mx=np.interp(yr,[56,70,83],[0,.3,-.6]); rr=np.full((14,K_),np.nan)
for a,y in enumerate(yr):
    q=Q[rv][abs(Q[rv][:,1]-y)<2.2]; an_=np.arctan2(q[:,2],q[:,0]-mx[a]); d=np.hypot(q[:,0]-mx[a],q[:,2])
    for b in range(K_): m=abs((an_-tr2[b]+np.pi)%(2*np.pi)-np.pi)<.2; rr[a,b]=np.percentile(d[m],12)-.7 if m.sum()>4 else np.nan
full=np.hypot(np.cos(tr2)*np.interp(yr,[56,66,74,80,83],[7.2,6.8,6.8,5,3.6])[:,None],np.sin(tr2)*np.interp(yr,[56,66,74,80,83],[7.8,7.6,8.4,7.6,5.5])[:,None]); rr=np.where(np.isnan(rr),full,np.minimum(rr,full)).clip(3); u_=np.stack([mx[:,None]+np.cos(tr2)*rr,np.repeat(yr[:,None],K_,1),np.sin(tr2)*rr],-1); uf=blend.rings(u_); up2,uf=blend.smooth(u_.reshape(-1,3),uf)
def under(P_,F_,W_): # painted like whatever covers it, so that a cut in the cloak shows more cloak
    both=np.flatnonzero((lab==1)|(lab==2)); nr=both[cKDTree(Q[both]).query(P_,k=5)[1]]; red_=(lab[nr]==2).mean(1)>.5; f_=red_[F_].sum(1)>1; ck=np.flatnonzero((lab==2)&(Q[:,1]>40))
    for on,l_,src in ((f_,2,ck),(~f_,1,robe_)):
        if on.any(): add(P_,F_[on],W_,V0[src[cKDTree(Q[src]).query(P_)[1]]],l_)
robe_=np.flatnonzero((lab==1)&(V0[:,2]>-.1)); under(up2,uf,trunk(up2))
for i in (0,1):
    d=-1 if i==0 else 1; ya=np.linspace(SY-2.5-i*6.5,SY-UA-7,12); ra=np.interp(ya,[SY-UA-7,SY-UA,SY-7,SY-2.5],[1.8,2.2,2.4,1.6]); a_=np.stack([np.cos(tr2)*ra[:,None],np.repeat(ya[:,None],K_,1),d*SH+np.sin(tr2)*ra[:,None]],-1); af=blend.rings(a_); a_=a_.reshape(-1,3); fo=1-fade(SY-UA-4,SY-UA+4,a_[:,1]); aw_=np.zeros((len(a_),NB+NK_)); aw_[:,I[f'fore{i}']]=fo; aw_[:,I[f'upper{i}']]=1-fo; under(a_,af,aw_)
# ---- her legs: the right one straightened, and its mirror image
hip,kn,an=body(np.array([-.10,-.03,0.])),body(np.array([-.10,-.004,-.47])),body(np.array([-.050,-.012,-.868])); cream=(p['red'][:,2]>.42)&(p['red'][:,0]>.72)
dx_,dz_=C[:,0]-an[0],C[:,2]-an[2]; lf=legR|((C[:,1]<11)&((L!=1)|(C[:,1]<1.6))&(L!=2)&(L!=4)&(abs(x0+.05)<.13)&(dx_<np.where(C[:,1]<3.4,30,3.3+np.maximum(0,7.8-C[:,1])*1.5))&(abs(dz_)<4.4)&(dx_>-4.8)); vi=np.unique(F[lf]); bk=np.full(nv,-1); bk[vi]=np.arange(len(vi)); q=B0[vi]; down=np.array([0,-1.,0]); fv=B0[np.unique(F[footR&(C[:,1]<2.5)])][:,[0,2]]; ax=np.linalg.svd(fv-fv.mean(0),full_matrices=False)[2][0]; ax*=np.sign(ax[0]); toe=np.arctan2(ax[1],ax[0]); print('toes',np.degrees(toe).round(),'foot',fv.min(0).round(1),fv.max(0).round(1),'joints',hip.round(1),kn.round(1),an.round(1))
ry=lambda t:np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]]); RY=ry(toe-np.radians(7))
def rot(a,b): a,b=unit(a),unit(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
AN=np.array([0,an[1],HW]); KT=np.array([0,KN,HW]); T1=(q-an)@rot(an-kn,down).T@RY.T+AN; T2=(q-an)@RY.T+AN; f=fade(an[1]+3.5,an[1]-1,q[:,1])[:,None]; g=T1*(1-f)+T2*f
w=np.zeros((len(g),NB+NK_)); y=g[:,1]; ft=1-fade(ANK-2,ANK+3,y); s_=1-fade(KN-4,KN+4,y); w[:,I['foot1']]=ft; w[:,I['shin1']]=(1-ft)*s_; w[:,I['thigh1']]=(1-ft)*(1-s_); ff=bk[F[lf]]
up_=g[(g[:,1]>10)&(g[:,1]<13)]; cu=(up_.min(0)+up_.max(0))/2; ru=(up_.max(0)-up_.min(0))/2*.9; print('shin',cu.round(1),ru.round(1)); ys_=np.array([2.6,4.2,5.4,6.6,8.2,10.,12.]); K_=14; th_=np.arange(K_)/K_*2*np.pi; bulge=np.array([2.9,2.0,1.1,.45,.1,0,0]); core=np.concatenate([np.stack([cu[0]+np.cos(th_)*ru[0]+np.maximum(0,np.cos(th_))*b,np.full(K_,y0_),cu[2]+np.sin(th_)*ru[2]],1) for y0_,b in zip(ys_,bulge)]); cf=np.array([t for i in range(len(ys_)-1) for k in range(K_) for t in ((i*K_+k,(i+1)*K_+k,(i+1)*K_+(k+1)%K_),(i*K_+k,(i+1)*K_+(k+1)%K_,i*K_+(k+1)%K_))]); c0=core[cf]; nn_=np.cross(c0[:,1]-c0[:,0],c0[:,2]-c0[:,0]); cf=cf if (nn_[:,0]*(c0.mean(1)[:,0]-cu[0])).sum()>0 else cf[:,::-1]
from scipy.spatial import cKDTree as _T
skin_=vi[(lab[vi]==3)&(B0[vi][:,1]>9)&(B0[vi][:,1]<16)]; cw=np.zeros((len(core),w.shape[1])); f_=1-fade(ANK-2,ANK+3,core[:,1]); cw[:,I['foot1']]=f_; cw[:,I['shin1']]=1-f_
FV,FF_=blend.foot(g,ff,cu); from mathutils.bvhtree import BVHTree as _B
t_=g[ff]; ok=(t_[...,0].max(1)<np.interp(t_[...,1].mean(1),[0,1.5,2.5,4,6,8,12,99],[11,11,9.8,6.9,4.3,3.3,3.1,3.1]))&(abs(t_[...,2]-cu[2]).max(1)<3.2); fk=ff[ok]; tr_=_B.FromPolygons(g.tolist(),fk.tolist()); sv=[]
for q_ in FV: h_,_,i_,_=tr_.find_nearest(q_.tolist()); t3=g[fk[i_]]; w3=np.linalg.lstsq(np.vstack([t3.T,[1,1,1]]),np.r_[np.array(h_),1],rcond=None)[0].clip(0,1); sv.append((w3/w3.sum())@V0[vi][fk[i_]])
sv=np.array(sv); up5=(g[:,1]>12.4); leg_=ff[(g[ff][...,1].min(1)>12.2)]; fw_=np.zeros((len(FV),w.shape[1])); f_=1-fade(ANK-2,ANK+3,FV[:,1]); fw_[:,I['foot1']]=f_; fw_[:,I['shin1']]=1-f_; ff=np.vstack([leg_,FF_+len(g)]); g=np.vstack([g,FV]); w=np.vstack([w,fw_]); sv=np.vstack([V0[vi],sv]); add(g,ff,w,sv,6)
gm=g*[1,1,-1]; wm=w.copy(); wm[:,[I['foot0'],I['foot1'],I['shin0'],I['shin1'],I['thigh0'],I['thigh1']]]=w[:,[I['foot1'],I['foot0'],I['shin1'],I['shin0'],I['thigh1'],I['thigh0']]]; add(gm,ff[:,::-1],wm,sv,6)
# ---- the rope's two ends, with their tassels
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
tf=F[tass]; lb=connected_components(coo_matrix((np.ones(2*len(tf)),(np.r_[tf[:,0],tf[:,1]],np.r_[tf[:,1],tf[:,2]])),(nv,nv)),directed=False)[1]; ids=[k for k in np.unique(lb[tf[:,0]]) if (lb[tf[:,0]]==k).sum()>40]; sktree=cKDTree(sp[sp[:,0]>0]); fr=sp[sp[:,0]>0]
kn_=np.array([9.6,63.2,-3.2]); print('knot',B0[np.unique(F[belt])].min(0).round(1),B0[np.unique(F[belt])].max(0).round(1))
for n_,k in enumerate(sorted(ids,key=lambda k:B0[tf[lb[tf[:,0]]==k]].mean((0,1))[1])[:2]):
    m=lb[tf[:,0]]==k; vi=np.unique(tf[m]); bk=np.full(nv,-1); bk[vi]=np.arange(len(vi)); g=B0[vi].copy(); top=g[g[:,1]>g[:,1].max()-1].mean(0); print('tassel',m.sum(),g.min(0).round(1),g.max(0).round(1)); 
    out=lambda y,z:fr[np.argsort(abs(fr[:,1]-y)*1.+abs(fr[:,2]-z)*1.5)[:3],0].max(); dx=max(out(yy,top[2]) for yy in np.linspace(g[:,1].min(),g[:,1].max(),5))+1.2-g[:,0].min()*.5-g[:,0].max()*.5; g[:,0]+=dx; top[0]+=dx; wt=sway(g.mean(0)[None]*np.ones((len(g),1))); 
    ln=[kn_+[0,0,.8*n_-.4]]+[np.array([max(out(yy,zz)+.55,0),yy,zz]) for yy,zz in zip(np.linspace(60,top[1]+2,9),np.linspace(kn_[2]+.8*n_-.4,top[2],9))]+[top]; ln=np.array(ln); ln[-1]=[ln[-2][0]+.25,ln[-2][1]-1.6,ln[-2][2]]; ln[1:-1,0]=np.convolve(np.r_[ln[0,0],ln[1:-1,0],ln[-1,0]],[.25,.5,.25],'valid'); sg=7; tb=[]; ln=np.vstack([ln,ln[-1]+np.array([[.1,-.5,0],[.25,-1.2,0],[.3,-1.8,0],[.35,-2.5,0],[.5,-5,0],[.65,-7.4,0],[.6,-7.6,0]])]); rr=np.r_[np.full(len(ln)-7,.6),1.0,1.05,.72,1.0,1.35,1.6,.2]; 
    for i,c in enumerate(ln): t=unit(ln[min(i+1,len(ln)-1)]-ln[max(i-1,0)]) if i<len(ln)-8 else np.array([0,-1.,0]); u1=unit(np.cross(t,[0,0,1])); u2=np.cross(t,u1); tb+=[c+rr[i]*(np.cos(a)*u1+np.sin(a)*u2) for a in np.arange(sg)*2*np.pi/sg]
    tb=np.array(tb); tfc=[]; 
    for i in range(len(ln)-1):
        for j in range(sg): a,b=i*sg+j,i*sg+(j+1)%sg; tfc+=[[a,b,a+sg],[b,b+sg,a+sg]]
    tfc=np.array(tfc); nn=np.cross(tb[tfc[:,1]]-tb[tfc[:,0]],tb[tfc[:,2]]-tb[tfc[:,0]]); mid=np.repeat(ln,sg,0)[tfc].mean(1); tfc=tfc if ((tb[tfc].mean(1)-mid)*nn).sum()>0 else tfc[:,::-1]; add(tb,tfc,sway(tb),np.repeat(V0[vi[np.argmax(B0[vi,1])]][None],len(tb),0),7)
P=np.vstack(P_); FF=np.vstack(F_); W=np.vstack(W_); SRC=np.vstack(S_); LL=np.concatenate(G_); u,ix=np.unique(FF,return_inverse=True); P,W,SRC,FF=P[u],W[u],SRC[u],ix.reshape(-1,3)
# behind her right shoulder her robe is never seen but through the cloak when that arm swings, so it is red there too
C_=P[FF].mean(1); up_=W[:,I['upper1']][FF].mean(1); hid=(LL==1)&(C_[:,1]>59)&(C_[:,1]<77)&(up_>.12)&(((C_[:,0]<.5)&(C_[:,2]>7))|(np.hypot(C_[:,0],C_[:,2]-SH)<3)); print('hidden',hid.sum()); pt=np.unique(FF[hid]); new=np.full(len(P),-1); new[pt]=len(P)+np.arange(len(pt)); FF=FF.copy(); FF[hid]=new[FF[hid]]; LL=LL.copy(); LL[hid]=2; ck_=np.flatnonzero((lab==2)&(Q[:,1]>40)); W=np.vstack([W,W[pt]]); SRC=np.vstack([SRC,V0[ck_[cKDTree(Q[ck_]).query(P[pt])[1]]]]); P=np.vstack([P,P[pt]])
# what is low on the cloak hangs on the cloth alone: a point it shares with the robe is parted from it
loose=np.flatnonzero((P[:,1]<48)&(W[:,NB:].sum(1)<.95)); own=np.isin(FF,loose)&(LL==2)[:,None]; at_=np.unique(FF[own]); new=np.full(len(P),-1); new[at_]=len(P)+np.arange(len(at_)); FF=np.where(own,new[FF],FF); print('parted',len(at_)); W=np.vstack([W,np.hstack([np.zeros((len(at_),NB)),knots(P[at_])])]); P=np.vstack([P,P[at_]]); SRC=np.vstack([SRC,SRC[at_]]); u,ix=np.unique(FF,return_inverse=True); P,W,SRC,FF=P[u],W[u],SRC[u],ix.reshape(-1,3)
o=np.argsort(-W,1)[:,:4]; q=np.take_along_axis(W,o,1); W2=np.zeros_like(W); np.put_along_axis(W2,o,q/q.sum(1,keepdims=True),1); print('all',len(P),len(FF),'bare',(W.sum(1)<.98).sum(),np.bincount(LL))
np.savez(D+'/joined.npz',P=P,F=FF,W=W2,src=SRC,L=LL,net=net,bones=np.array(B_+[f'k{i}' for i in range(NK_)]),frame=np.array([SH,SY,UA,FA]))
r=lambda P:np.stack([-P[:,2],-P[:,0],P[:,1]],1); tr=cKDTree(p['C']); col=p['red'][tr.query(SRC[FF].mean(1))[1]]*255; col[LL==7]=[120,85,45]; col[LL==4]=[34,34,42]
cv2.imwrite(D+'/join.png',np.vstack([np.hstack([draw(r(P),FF,col,a,(0,0,51),106,460,600) for a in (0,90,180,270)]),np.hstack([draw(r(P),FF,col,a,(0,0,51),106,460,600,mask=(LL!=2)&(LL!=4)) for a in (0,90,180,270)])]))
