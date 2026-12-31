"""Stands the T-pose on the game's bones, arms lowered: python stand.py folder. Takes thin.npz and p0.npz; writes joined.npz: rest points, faces, bones, and where on the full model each point takes its paint. x ahead, y up, z to her right."""
import bpy,sys,os,numpy as np,cv2; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from lib import *; import blend; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
D=sys.argv[1]; t=np.load(D+'/thin.npz'); p=np.load(D+'/p0.npz'); V0,F,L=t['V'].astype(float),t['F'],p['L']; fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
SC=53.6; HW,SH,SY,UA,FA=4.4,8.7,82.73,16.5,16.15; KN,ANK=26.,5. # her frame in src/body.ts, which stays as it was: no movement of hers changes
B_=['pelvis','spine','chest','head','hair0','hair1','upper0','upper1','fore0','fore1','thigh0','thigh1','shin0','shin1','foot0','foot1']; NB=len(B_); I={k:i for i,k in enumerate(B_)}; NK=121
# ---- cloak, hair and body are parted where they were grown together
C=V0[F].mean(1); hand=abs(C[:,0])>.688; F,L,C=F[~hand],L[~hand],C[~hand]
# her hair is that of the model before, as the owner asked (hair.npz); of this model's only a close cap stays beneath it, so that no gap shows at her face
far=(L==4)&((C[:,2]<.70)|((C[:,0]/.155)**2+((C[:,1]-.02)/.19)**2+((C[:,2]-.80)/.19)**2>1)); F,L,C=F[~far],L[~far],C[~far]
kind=np.where(L==4,2,np.where(L==2,1,0)); key=F*3+np.where(L==5,0,kind)[:,None]
# the part on her chest goes over into the cloak without a gap
sash=np.zeros(len(V0),bool); sash[F[L==5]]=True; j=(L==2)[:,None]&sash[F]; key=np.where(j,F*3,key); u,ix=np.unique(key,return_inverse=True); F=ix.reshape(-1,3); S=V0[u//3]; grp=u%3; nv=len(S)
lab=np.zeros((nv,6)); [np.add.at(lab,(F[:,k],L),1) for k in range(3)]; lab=lab.argmax(1); hair,cloak=grp==2,(grp==1)|(lab==2); red=cloak|(lab==5); robe=~hair&~cloak
def lift(y): return np.interp(y,[0,56,66,77,80,88,95,102],[0,0,1.6,4.1,4.1,1.6,1.4,.2]) # Meshy's shoulders are a little low
x,y,z=S.T; ax=abs(x); s=np.sign(x); B=np.stack([-(y+.045)*SC,(z+.951)*SC,-x*SC],1); B[:,1]+=lift(B[:,1]); J0=np.array([.165,-.03,.505]); JY=(J0[2]+.951)*SC; JY+=lift(JY)
# ---- the arms: how much of a point is arm, along it, then lowered
a=fade(.115,.255,ax)*fade(.20,.33,z+fade(.17,.27,ax)*.3); a=np.where((ax>.27)&(z>.15),1,a); a[hair]=0; a[cloak]*=fade(.36,.50,z[cloak])*fade(.10,.03,y[cloak])
K=(UA+FA)/((.68-J0[0])*SC); al=np.maximum(0,ax-J0[0])*SC*K; q=np.stack([-(y-J0[1])*SC,(z-J0[2])*SC],1) # ahead, up
el=fade(UA-3.2,UA+3.2,al); worn=robe&(ax>.255)&(z>.15); low=np.maximum(0,-q[:,1]-4.5); q[:,1]+=np.where(worn,low*.5,0)
tw=np.radians(38)*fade(3,15,al)*(~red)*(low>0)*fade(0,3,low); c_,s_=np.cos(tw),np.sin(tw); q=np.stack([q[:,0]*c_+q[:,1]*s_,q[:,1]*c_-q[:,0]*s_],1) # what hangs from her sleeve turns back a little, so that it hangs down when she holds her staff before her
T_=np.stack([q[:,0]+.8*0,q[:,1]+SY,-s*(SH+(ax-J0[0])*SC*np.where(ax>J0[0],K,1))],1); T_=np.where((robe|red)[:,None]&(a>0)[:,None],T_,B); Bt=B*(1-a)[:,None]+T_*a[:,None]
th=np.pi/2*a; dy,dz=Bt[:,1]-SY,(np.abs(Bt[:,2])-SH); c_,s_=np.cos(th),np.sin(th); Q=np.stack([Bt[:,0],SY+dy*c_-dz*s_,-s*(SH+dz*c_+dy*s_)],1); Q=np.where((a>1e-3)[:,None],Q,B)
# ---- the cloak hung over a T-pose is wide: here it falls from her shoulders, and her long hair with it
out=np.maximum(0,ax-.19); m=(cloak|(hair&(y>-.03)&(z<.56))); f=(1-a)*m*np.where(hair,fade(.60,.46,z),1); wide=(np.minimum(ax,.19)+out*.46)*SC; dr=8.*(out/.22).clip(0,1.3)**1.5*fade(-.55,.35,z)
W1=np.stack([B[:,0]-out*SC*.10-1.6*fade(.42,.2,z)-2.6*fade(.0,-.75,z)-np.where(hair,2.2*fade(.02,.12,out),0),B[:,1]-dr,-s*wide],1); Q=Q*(1-f)[:,None]+W1*f[:,None]*1. if True else Q
# ---- room for her legs to walk in
t_=fade(57,10,Q[:,1])*(robe&(z<.12)&(z>-.95)); foot=robe&(z<-.70)&(ax<.17)&(y<.10)&np.isin(lab,(0,3)); w_=t_*~foot; Q[:,0]=Q[:,0]*(1+.20*w_); Q[:,2]=Q[:,2]*(1+.24*w_)
Q0=Q.copy(); e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); e=np.unique(e,axis=0); g=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nv,nv)).tocsr(); deg=np.maximum(1,np.asarray(g.sum(1)).ravel())
near=((a>.02)&(a<.98))*1.; [near:=np.maximum(near*.92,(g@near)/deg) for _ in range(8)]; Q=blend.relax(B,Q,F,near.clip(0,1)*~hair,.5,10); print('relaxed',np.linalg.norm(Q-Q0,axis=1).max().round(2))
r=lambda P:np.stack([-P[:,2],-P[:,0],P[:,1]],1)
# ---- the net of the cloak, laid through its middle: ten times x, y and z, and how much of what holds the knot is an arm
COLS,ROWS=11,11; TOP,HEM=75.,9.; cv=np.unique(F[L==2]); v=Q[cv]; av=a[cv]; an=np.degrees(np.arctan2(v[:,2],-(v[:,0]+1.5))); net=[]; lo,hi=None,None
for r_ in range(ROWS):
    h=TOP+(HEM-TOP)*r_/(ROWS-1); m=abs(v[:,1]-h)<4; back=m&(abs(an)<150)&(v[:,0]<3); l_,h_=np.percentile(an[back],[2,98]); lo,hi=(l_,h_) if lo is None else (min(l_,lo+3),max(h_,hi-3)); G_=np.linspace(lo,hi,90); P=[]; last=net[-1] if net else None
    for i_,q_ in enumerate(G_): k=np.exp(-((an-q_)/6)**2-((v[:,1]-h)/3)**2)*back; m_=k.sum(); k/=m_+1e-12; at_=np.array([*(k@v),k@av]); P.append(at_ if m_>2 or last is None else np.array([np.interp(i_/89*(COLS-1),np.arange(COLS),last[:,j_]) for j_ in range(4)])*[1.02,1,1.02,0]) # where the hem is higher it would hang straight on
    P=np.array(P); s_=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,[0,2]],axis=0).T))]; at=np.linspace(0,s_[-1],COLS); n_=np.stack([np.interp(at,s_,P[:,i]) for i in range(4)],1); n_[:,1]=h; net.append(n_)
net=np.array(net)
for _ in range(2): net[1:-1]=(net[:-2]+2*net[1:-1]+net[2:])/4
net[:,:,1]=np.linspace(TOP,HEM,ROWS)[:,None]
for R_ in net: print(f'{R_[0,1]:5.1f}',' '.join(f'{x_:4.0f},{z_:3.0f}' for x_,z_ in R_[:,[0,2]]),'arm',' '.join(f'{q_:.1f}' for q_ in R_[:,3]))
def knots(P):
    n=len(P); w=np.zeros((n,NK)); vv=np.clip((TOP-P[:,1])/(TOP-HEM)*(ROWS-1),0,ROWS-1.0001); r=vv.astype(int); q=vv-r; turn=np.maximum.accumulate(np.arctan2(net[:,:,2],-(net[:,:,0]+1.5)),1); rd=turn[r]*(1-q)[:,None]+turn[r+1]*q[:,None]; b=np.arctan2(P[:,2],-(P[:,0]+1.5)); c=np.clip((b[:,None]>rd).sum(1)-1,0,COLS-2); i=np.arange(n); pp=np.clip((b-rd[i,c])/(rd[i,c+1]-rd[i,c]+1e-9),0,1)
    for dr_,dc,k in ((0,0,(1-pp)*(1-q)),(0,1,pp*(1-q)),(1,0,(1-pp)*q),(1,1,pp*q)): np.add.at(w,(i,(r+dr_)*COLS+c+dc),k)
    return w
# ---- which bones hold a point
def trunk(P): Y=P[:,1]; w=np.zeros((len(P),NB+NK)); c=fade(63,74,Y); q=1-fade(51,63,Y); w[:,2]=c; w[:,1]=np.maximum(0,1-c-q); w[:,0]=q; return w
def sway(P): # the skirt goes with thighs and shins alike
    Y=P[:,1]; w=np.zeros((len(P),NB+NK)); leg=fade(52,34,Y); low=fade(29,10,Y)*.62; R=fade(-9,9,P[:,2]); w[:,0]=1-leg
    for i,k in ((0,1-R),(1,R)): w[:,I[f'thigh{i}']]=leg*(1-low)*k; w[:,I[f'shin{i}']]=leg*low*k
    return np.where((Y>58)[:,None],trunk(P),w)
hold=Q.copy(); worn_=(lab==0)&robe&(z<.25)&(z>-.7) # rope and jar go with the cloth under them, each piece of jar as one
jar=worn_&(x>.058)&(z<.035)&(z>-.16); hold[jar]=Q[jar].mean(0)
W=np.where((robe|red)[:,None],sway(hold),trunk(Q)); chest=np.zeros_like(W); chest[:,2]=1; W[cloak]=chest[cloak]
hv=np.where(hair,fade(80,90,Q[:,1]),np.where((lab==3)&(ax<.2),fade(84.5,91,Q[:,1]),0)); front=hair&(Q[:,0]>1.5)&(Q[:,1]>46)
free=np.where(cloak,1-fade(62,75,Q[:,1]),np.where(hair&~front,1-fade(70,84,Q[:,1]),0)); W[hair&~front]=chest[hair&~front]
W=W*(1-a)[:,None]
for i in (0,1): on=(Q[:,2]<0)==(i==0); W[:,I[f'upper{i}']]+=a*on*(1-el*~cloak); W[:,I[f'fore{i}']]+=a*on*el*~cloak
W=W*(1-free)[:,None]+np.hstack([np.zeros((nv,NB)),knots(Q)])*free[:,None]; hd=np.zeros_like(W); hd[:,3]=1; W=W*(1-hv)[:,None]+hd*hv[:,None]
face_=cKDTree(Q[(lab==3)&(Q[:,1]>84)]); in_=hair&(Q[:,1]>70); dn=face_.query(Q[in_])[0]; mid=np.array([-1.5,92,0.]); Q[in_]=Q[in_]+(mid-Q[in_])*.13*fade(.5,4,dn)[:,None]; W[in_]=hd[in_]
# ---- her own two feet, set under her hips, and shins that run on up into the skirt, which is open beneath
for i in (0,1):
    d=-1 if i==0 else 1; m=foot&((x>0)==(i==0)); top=m&(Q[:,1]>9)&(abs(ax-.055)<.045); mid=np.array([(Q[top].min(0)+Q[top].max(0))/2])[0]; print('ankle',mid.round(1)); Q[m]+=[-mid[0],0,d*HW-mid[2]]; w=np.zeros((m.sum(),NB+NK)); f_=1-fade(ANK-2,ANK+3,Q[m][:,1]); w[:,I[f'foot{i}']]=f_; w[:,I[f'shin{i}']]=1-f_; W[m]=w
CQ=Q[F].mean(1); nn=unit(np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]])); fz=S[F].mean(1); cap=(L==1)&~foot[F].any(1)&(((nn[:,1]<-.5)&(fz[:,2]<-.6)&(((CQ[:,0]+.5)/8.2)**2+(CQ[:,2]/9.6)**2<1))); keep=~cap; print('open beneath',cap.sum())
g_=connected_components(coo_matrix((np.ones(3*keep.sum()),(np.r_[F[keep][:,0],F[keep][:,1],F[keep][:,2]],np.r_[F[keep][:,1],F[keep][:,2],F[keep][:,0]])),(nv,nv)),directed=False)[1]; sz=np.bincount(g_[F[keep][:,0]],minlength=g_.max()+1); keep&=sz[g_[F[:,0]]]>30
# slivers between sleeve and body that would be drawn out into a web, and the holes left where cloak and robe were grown together
E_=lambda q:np.linalg.norm(q[F]-q[F][:,[1,2,0]],axis=2).max(1); up=Q.copy()
for i in (0,1): d=-1 if i==0 else 1; R_=cv2.Rodrigues(np.array([-d*np.radians(75),0,0]))[0]; c_=np.array([0,SY,d*SH]); w=(W[:,I[f'upper{i}']]+W[:,I[f'fore{i}']])[:,None]; up+=w*((Q-c_)@R_.T+c_-Q)
web=(E_(up)/(E_(Q)+.3)>2.6)&(L==1); keep&=~web; print('web',web.sum())
import bmesh; bf=F[keep&(np.isin(L,(0,1,3,5)))]; bm=bmesh.new(); vs=[bm.verts.new(q_) for q_ in Q]; bm.verts.ensure_lookup_table(); bm.verts.index_update()
for t_ in bf:
    try: bm.faces.new([vs[k] for k in t_])
    except ValueError: pass
bd=[e for e in bm.edges if e.is_boundary]; g=coo_matrix((np.ones(len(bd)),([e.verts[0].index for e in bd],[e.verts[1].index for e in bd])),(nv,nv)); gl=connected_components(g,directed=False)[1]; by={}
for e in bd: by.setdefault(gl[e.verts[0].index],[]).append(e)
new=[]
for es in by.values():
    c_=np.mean([list(v_.co) for e in es for v_ in e.verts],0); hem=c_[1]<11; neck=c_[1]>80
    if len(es)<3 or hem or (neck and abs(c_[2])<4): continue
    r_=bmesh.ops.holes_fill(bm,edges=es,sides=0)['faces']; r_=bmesh.ops.triangulate(bm,faces=r_)['faces']; new+=[[v_.index for v_ in f_.verts] for f_ in r_]; print('hole',len(es),c_.round(0),len(r_))
F=np.vstack([F,np.array(new).reshape(-1,3).astype(int)]); L=np.r_[L,np.ones(len(new),int)]; keep=np.r_[keep,np.ones(len(new),bool)]
P_,F_,W_,S_,L_=[Q],[F[keep]],[W],[S],[np.where(foot[F].all(1)&(L==3),6,np.where(L==5,2,L))[keep]]; n=nv
def add(P,f,w,s,l): global n; P_.append(P); F_.append(f+n); W_.append(w); S_.append(s); L_.append(np.full(len(f),l)); n+=len(P)
K_=14; th_=np.arange(K_)/K_*2*np.pi; ys=np.array([9.,12,15,19,23,26,29,33,38]); rx=np.array([1.9,2.1,2.6,3.0,3.0,3.1,3.3,3.9,4.4]); skin=np.array([.06,-.03,-.83])
for i in (0,1):
    d=-1 if i==0 else 1; R_=np.stack([np.cos(th_)*rx[:,None]-np.interp(ys,[9,18,26],[0,.7,0])[:,None],np.repeat(ys[:,None],K_,1),d*HW+np.sin(th_)*rx[:,None]],-1); f=blend.rings(R_); q_=R_.reshape(-1,3); w=np.zeros((len(q_),NB+NK)); k=1-fade(KN-4,KN+4,q_[:,1]); w[:,I[f'shin{i}']]=k; w[:,I[f'thigh{i}']]=1-k; add(q_,f,w,np.repeat(skin[None]*[-d,1,1],len(q_),0),6)
h_=np.load(os.path.dirname(os.path.abspath(__file__))+'/hair.npz'); H,HF,old=h_['P'].astype(float),h_['F'],h_['net']; fr=(H[:,0]>1.5)&(H[:,1]>46)&(H[:,1]<86); H[:,0]-=1.8*fade(66,84,H[:,1])*~fr+1.8*fade(82,90,H[:,1])*fr
def girth(N_,P): # how far out a cloak hangs, at that height and that way round
    vv=np.clip((TOP-P[:,1])/(TOP-HEM)*(ROWS-1),0,ROWS-1.001); k=vv.astype(int); q=vv-k; b=np.arctan2(P[:,2],-(P[:,0]+1.5)); an_=np.maximum.accumulate(np.arctan2(N_[:,:,2],-(N_[:,:,0]+1.5)),1); ra=np.hypot(N_[:,:,2],N_[:,:,0]+1.5); at=np.stack([np.interp(b,an_[m],ra[m]) for m in range(ROWS)],1); i=np.arange(len(P)); return at[i,k]*(1-q)+at[i,k+1]*q
bk=~fr&(H[:,1]<84); more=np.clip(girth(net,H[bk])-girth(old,H[bk])+.8,0,6)*fade(84,72,H[bk][:,1]); d_=np.stack([H[bk][:,0]+1.5,H[bk][:,2]],1); d_=unit(d_)*more[:,None]; H[bk,0]+=d_[:,0]; H[bk,2]+=d_[:,1]; print('hair out by',more.max().round(1))
from mathutils.bvhtree import BVHTree; from mathutils import Vector
tr_=BVHTree.FromPolygons(Q.tolist(),F[keep&(L!=4)].tolist()); need=np.zeros(len(H)) # the locks before her lie on her chest
for k in np.flatnonzero(fr): g=tr_.ray_cast(Vector((40,H[k,1],H[k,2])),Vector((-1,0,0)),40)[0]; need[k]=max(0,g[0]+.5-H[k,0]) if g else 0
ft=np.flatnonzero(fr); nb=cKDTree(H[ft]).query_ball_point(H[ft],3.2); H[ft,0]+=np.array([need[ft[q_]].max() for q_ in nb]); print('locks out by',need.max().round(1))
w=np.zeros((len(H),NB+NK)); w[:,2]=1; free=np.where(fr,0,1-fade(70,84,H[:,1])); w=w*(1-free)[:,None]+np.hstack([np.zeros((len(H),NB)),knots(H)])*free[:,None]; k=fade(80,90,H[:,1])[:,None]; w=w*(1-k); w[:,3]+=k[:,0]; add(H,HF,w,np.zeros((len(H),3)),4)
# ---- what she wears beneath, seen only where a cloak or a sleeve is lifted off a place they were grown together
ck=np.flatnonzero(cloak&(Q[:,1]>40)); rb=np.flatnonzero((lab==1)&(z>.2)); yr=np.linspace(66,84.5,9); K_=24; tr=np.arange(K_)/K_*2*np.pi; U_=np.stack([-.6+np.cos(tr)*np.interp(yr,[66,78,82,84.5],[5.6,5.4,4.2,2.6])[:,None],np.repeat(yr[:,None],K_,1),np.sin(tr)*np.interp(yr,[66,78,82,84.5],[6.6,8.,7.6,5])[:,None]],-1); q_=U_.reshape(-1,3); add(q_,blend.rings(U_),trunk(q_),S[rb[cKDTree(Q[rb]).query(q_)[1]]],1)
P=np.vstack(P_); FF=np.vstack(F_); W=np.vstack(W_); SRC=np.vstack(S_); LL=np.concatenate(L_); u,ix=np.unique(FF,return_inverse=True); P,W,SRC,FF=P[u],W[u],SRC[u],ix.reshape(-1,3)
o=np.argsort(-W,1)[:,:4]; q=np.take_along_axis(W,o,1); W2=np.zeros_like(W); np.put_along_axis(W2,o,q/q.sum(1,keepdims=True),1); print('all',len(P),len(FF),'bare',(W.sum(1)<.98).sum(),np.bincount(LL))
np.savez_compressed(D+'/joined.npz',P=P.astype(np.float32),F=FF.astype(np.int32),W=W2.astype(np.float32),src=SRC.astype(np.float32),L=LL,net=net,bones=np.array(B_+[f'k{i}' for i in range(NK)]))
PAL=np.array([[60,120,230],[225,205,150],[200,40,30],[250,140,200],[60,60,90],[240,170,30],[220,120,160]],float)
def lifted(ax_,ang): # as if she raised both arms
    R=cv2.Rodrigues(np.array(ax_,float)*np.radians(ang))[0]; o=np.zeros_like(P); hd=net[:,:,3].ravel()*np.repeat([1,.5,.15]+[0]*(ROWS-3),COLS)
    for i in (0,1): d=-1 if i==0 else 1; R_=cv2.Rodrigues(np.array(ax_,float)*np.radians(ang)*np.array([-d if ax_[0] else 1,1,1]))[0]; c=np.array([0,SY,d*SH]); w=W2[:,I[f'upper{i}']]+W2[:,I[f'fore{i}']]+(W2[:,NB:]@hd)*((P[:,2]<0)==(i==0)); o+=w[:,None]*((P-c)@R_.T+c-P)
    return P+o
im=[np.hstack([draw(r(A_),FF,PAL[LL],v_,(0,0,51),106,520,660,mask=k_) for v_ in (0,60,180,300)]) for A_,k_ in ((P,None),(lifted((0,0,1),80),None),(lifted((1,0,0),75),None),(lifted((0,0,1),80),(LL!=4)&(LL!=2)))]; cv2.imwrite(D+'/stand.png',np.vstack(im))
