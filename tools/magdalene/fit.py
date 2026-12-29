"""Stands Magdalene straight on the game's bones: python fit.py folder scripts"""
import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from scipy.sparse import coo_matrix,diags; from scipy.sparse.linalg import cg; from scipy.spatial import cKDTree
D=sys.argv[1]; t=np.load(D+'/thin.npz'); p=np.load(D+'/p0.npz'); V0,F,L=t['V'].astype(float),t['F'],p['L']; nv=len(V0)
SC,UP=53.6,7.; fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
YAW=np.radians(16); left=np.array([np.cos(YAW),-np.sin(YAW),0]); fwd=np.array([-np.sin(YAW),-np.cos(YAW),0])
zs=[-.95,-.85,-.5,0,.2,.45,.58,.70,.96]; cx=[-.04,-.04,-.03,-.025,-.022,.0,.008,-.0,.0]; cy=[-.03,-.035,-.04,-.045,-.035,-.01,0,-.0,-.0]
def body(P): P=np.asarray(P,float); q=P-np.stack([np.interp(P[...,2],zs,cx),np.interp(P[...,2],zs,cy),0*P[...,2]],-1); return np.stack([q@fwd,(P[...,2]+.951)*SC/1.,-(q@left)],-1)*np.array([SC,1,SC])
def lin(P): return body(P) # nearly rigid
B0=body(V0)
J={'sh':[(.165,-.045,.60),(-.145,.045,.585)],'el':[(.205,-.09,.30),(-.235,.05,.285)],'wr':[(.232,-.182,.02),(-.335,-.035,-.005)]}; J={k:np.array([body(q) for q in v]) for k,v in J.items()}
for k,v in J.items(): print(k,v.round(1).tolist())
SH=round(float(abs(J['sh'][:,2]).mean()),2); SY=round(float(J['sh'][:,1].mean()),2); UA=round(float(np.linalg.norm(J['el']-J['sh'],axis=1).mean()),2); FA=round(float(np.linalg.norm(J['wr']-J['el'],axis=1).mean()),2); print('frame sh',SH,'sy',SY-UP,'ua',UA,'fa',FA)
# ---- which arm holds each point: a smooth field over her surface, between what surely is arm and what surely is not
inc=coo_matrix((np.ones(3*len(F)),(F.ravel(),np.repeat(np.arange(len(F)),3))),(nv,len(F))).tocsr(); deg=np.maximum(1,np.asarray(inc.sum(1)).ravel()); vl=np.stack([np.asarray(inc@(L==k).astype(float)).ravel()/deg for k in range(5)],1); lab=vl.argmax(1)
e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); G=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nv,nv)).tocsr(); G.data[:]=1; dg=np.asarray(G.sum(1)).ravel()
def field(lo,hi,soft=2e-4): h=np.where(lo|hi,1.,soft); return cg(diags(dg+h)-G,h*np.where(hi,1.,np.where(lo,0.,.0)),rtol=1e-6,maxiter=3000)[0].clip(0,1)
def seg(P,a,b): d=b-a; k=np.clip((P-a)@d/(d@d),0,1); return np.linalg.norm(P-a-k[:,None]*d,axis=1),k
X,Y,Z=B0.T; x0,y0,z0=V0.T; arm=np.zeros((nv,2)); hair=lab==4; cloak=lab==2
for i in (0,1):
    d=-1 if i==0 else 1; s,l,w=J['sh'][i],J['el'][i],J['wr'][i]; du,ku=seg(B0,s,l); df,kf=seg(B0,l,w+(w-l)*.6); out=Z*d
    hi=(~hair)&(((df<3.6)&(kf>.12)&(lab==3))|((df<8)&(lab==1)&(Y<l[1]+4)&(Y>w[1]+3)&(out>10.5))|((du<6.5)&(out>abs(s[2])+1.5)&(Y<s[1]-5)&(lab!=3)&(X<8)))
    if i: hi|=cloak&(out>13)&(Y<s[1]-6)&(Y>w[1]+14)&(X>-6)
    lo=(~hair)&((out<4.5)|((lab==1)&(Y<54)&(np.hypot(X,Z)<11))|((lab==1)&(out<6.5)&(Y<72))|((Y>s[1]+5)&(out<8))|((lab==3)&(Y>84)))|(hair&(Y>84))|(cloak&(Y<40)&(out<9))
    lo&=~hi; arm[:,i]=field(lo,hi,1e-6); print('arm',i,hi.sum(),lo.sum())
arm[hair]*=0; arm[cloak,0]*=fade(76,84,Y[cloak]); arm[cloak,1]*=fade(44,58,Y[cloak])
# ---- standing straight
def rot(a,b): a,b=unit(a),unit(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
Q=B0.copy(); ap=[]
for i in (0,1):
    d=-1 if i==0 else 1; s,l,w=J['sh'][i],J['el'][i],J['wr'][i]; S=np.array([0,SY,d*SH]); down=np.array([0,-1.,0]); R1=rot(l-s,down); R2=rot(w-l,down); E=S+down*UA
    f=fade(-3.2,3.2,(B0-l)@unit(unit(l-s)+unit(w-l))); k1=UA/np.linalg.norm(l-s); k2=FA/np.linalg.norm(w-l); T1=(B0-s)@R1.T; T1[:,1]*=k1; T1+=S; T2=(B0-l)@R2.T; T2[:,1]*=k2; T2+=E; P=T1*(1-f)[:,None]+T2*f[:,None]; Q+=(P-B0)*arm[:,i:i+1]; ap.append(f)
# ---- her head upright, turned to the front

np.savez(D+'/fit0.npz',Q=Q,B0=B0,arm=arm,lab=lab,f0=ap[0],f1=ap[1]); r=lambda P:np.stack([-P[:,2],-P[:,0],P[:,1]],1)
col=p['red']*255; keep=~((L==1)&(V0[F][:,:,2].max(1)<-2)); ims=[]
for P,c in ((B0,col),(Q,col),(Q,np.stack([60+190*arm[F].mean(1)[:,0],60+190*arm[F].mean(1)[:,1],np.full(len(F),70.)],1))): ims.append(np.hstack([draw(r(P),F,c,a,(0,0,51),106,460,600,mask=(L!=4)) for a in (0,90,180,270)]))
cv2.imwrite(D+'/fit.png',np.vstack(ims))
