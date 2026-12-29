"""Fits Meshy's Arthur (king.npz and paint.webp: the owner's picture made into a model with his arms held out) onto his bones: takes away the head and the sword, lowers the arms, lets the cloak hang free and over his left arm, and closes one pair of hands. Writes fitted.npz: for each piece its points (_v), faces (_f), places in the painting (_u) and what holds them (_w: how far the arm does, how far the loose cloth), in the measure of the game (he faces +x, y is up, his right is +z)."""
import numpy as np,os; from PIL import Image; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
H=os.path.dirname(os.path.abspath(__file__)); d=np.load(H+'/king.npz'); V,F,U=d['v'].astype(float)/30000,d['f'].astype(int),d['u'].astype(float)/60000; P=np.asarray(Image.open(H+'/paint.webp').convert('RGB'))/255.; N=len(P); PI=np.pi
fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); SH,SY,UA,FA=15,80.5,18.2,18.2
# points that are the same but for the paint
W,ix=np.unique(np.round(V,4),axis=0,return_inverse=True); ix=ix.ravel(); G=ix[F]; n=len(W)
def parts(m): q=G[m]; e=np.vstack([q[:,:2],q[:,1:]]); return connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),directed=False)[1]
C=W[G].mean(1); sword=np.zeros(len(F),bool); k=parts(np.ones(len(F),bool)); s=np.bincount(k[G[:,0]]); sword=k[G[:,0]]!=s.argmax()
# ---- which faces are cloak: by their color, evened out over their neighbors; below the shoulders, what hangs together with the hem
c=U[F].mean(1); col=np.mean([P[np.clip((q[:,1]*N).astype(int),0,N-1),np.clip((q[:,0]*N).astype(int),0,N-1)] for q in (c,.6*c+.4*U[F[:,0]],.6*c+.4*U[F[:,1]],.6*c+.4*U[F[:,2]])],0); red=(col[:,0]>1.75*col[:,1])&(col[:,0]>1.5*col[:,2]); r=red.astype(float)
inc=coo_matrix((np.ones(3*len(F)),(G.ravel(),np.repeat(np.arange(len(F)),3))),(n,len(F))).tocsr(); deg=np.maximum(1,np.asarray(inc.sum(1)).ravel())
for _ in range(6): r=.35*red+.65*np.asarray(inc.T@((inc@r)/deg)).ravel()/3
R=(r>.5)&~sword; k=parts(R); s=np.bincount(k[G[R][:,0]],minlength=n); cloak=R&(k[G[:,0]]==s.argmax()); print('cloak',cloak.sum(),'of',(~sword).sum(),'other red',(R&~cloak).sum())
rest=~cloak&~sword; k=parts(rest); s=np.bincount(k[G[rest][:,0]],minlength=n); print('rest in parts',np.sort(s[s>0])[::-1][:8]); crumbs=rest&(s[k[G[:,0]]]<60)&(C[:,1]<.45); cloak|=crumbs; rest&=~crumbs
# ---- his head is our own
head=(C[:,1]>.745)|((C[:,1]>.655)&(np.hypot(C[:,0],(C[:,2]-.045)*.9)<.078)&(col[:,2]<.8*col[:,0])&~cloak); skin=(C[:,1]>.6)&(abs(C[:,0])<.09)&(col[:,0]>1.18*col[:,1])&(col[:,0]>1.3*col[:,2])&~cloak; near=np.asarray(inc.T@((inc@skin.astype(float))/deg)).ravel()/3; skin|=(near>.3)&~cloak&(C[:,1]>.6)&(col.min(1)>.25)&(abs(C[:,0])<.09)&(col[:,0]>1.05*col[:,2]); head|=skin; rest&=~head
# ---- into the measure of the game
def up(y): return np.interp(y,[-.9515,-.86,-.45,0,.57,.72],[0,5,29,53,SY,92.3])
def body(p):
    X,Y,Z=p.T; a=abs(X); arm=fade(.2,.3,a)*(Y>.38); wide=np.interp(Y,[-.9,-.5,-.2,.2],[70,68,66,64]); z=np.interp(a,[0,.235,.43,.647,.9],[0,SH,SH+UA,SH+UA+FA,SH+UA+FA+15]); z=np.where(arm>0,arm*z+(1-arm)*a*wide,a*wide)
    toe=fade(-.72,-.84,Y); Z=np.where(Z>.05,.05+(Z-.05)*(1-.3*toe),Z); y=(1-arm)*up(Y)+arm*(SY+(Y-np.interp(a,[.2,.4,.65],[.56,.535,.545]))*68); x=(1-arm)*(Z*wide-2*fade(-.3,.2,Y))+arm*(Z-.022)*68; return np.stack([x,y,-np.sign(X)*z],1)
B=body(W); a=abs(B[:,2]); isc=np.zeros(n,bool); isc[G[cloak].ravel()]=True; onbody=np.zeros(n,bool); onbody[G[rest].ravel()]=True; free=np.where(isc&~onbody,1-fade(.47,.53,W[:,1]),0.)
# ---- his arms come down, each point turned about the shoulder as far as it belongs to the arm
t=fade(8.5,20,a)*(W[:,1]>.36)*(1-free)*PI/2; dy,dz=B[:,1]-SY,a-SH; Q=B.copy(); Q[:,1]=SY+np.cos(t)*dy-np.sin(t)*dz; Q[:,2]=np.sign(B[:,2])*(SH+np.cos(t)*dz+np.sin(t)*dy)
# ---- the cloak keeps behind his right arm and comes round over his left
fn=np.cross(B[G[:,1]]-B[G[:,0]],B[G[:,2]]-B[G[:,0]]); nr=np.zeros((n,3)); [np.add.at(nr,G[cloak][:,q],fn[cloak]) for q in range(3)]; nr/=np.linalg.norm(nr,axis=1)[:,None]+1e-9
for _ in range(14):   # a dent where the point of the sword had touched the cloth
    m=isc&(W[:,0]>.28)&(W[:,1]<-.3)&(W[:,1]>-.62); q=np.asarray(inc[:,np.flatnonzero(cloak)]@B[G[cloak]].mean(1))/np.maximum(1,np.asarray(inc[:,np.flatnonzero(cloak)].sum(1)).ravel())[:,None]; B[m]+=.6*(q-B)[m]
def hang(p):
    x,y,z=p.T.copy(); left=z<0; s=abs(z); g=free*fade(8,17,s); x=x+g*np.where(left,15*fade(80,54,y)*fade(-11,-3,x),-1.5); s=s+g*np.where(left,2,1)
    dx,ds=x,s-SH; r=np.hypot(dx,ds)+1e-6; side=(nr[:,0]*dx+nr[:,2]*np.sign(z)*ds)/r; to=np.maximum(r,np.where(left,6.8+2.2*fade(52,60,y),6.2)+.12*r+np.clip(side*3,-1,1)*.75); k=1+(to/r-1)*np.where(ds>-3,1,fade(-7,-3,ds))*free*fade(30,40,y); return np.stack([dx*k,y,np.sign(z)*(SH+ds*k)],1)
hung=hang(B)-B; D=np.where((free>.5)[:,None],hung,Q-B)
# between the shoulders and the middle of his back it goes evenly from the one to the other, as whole cloth does
from scipy.sparse import diags; from scipy.sparse.linalg import spsolve
E_=np.vstack([G[cloak][:,q] for q in ([0,1],[1,2],[2,0])]); E_=np.unique(np.sort(E_,1),axis=0); wt=1/np.maximum(.004,np.linalg.norm(W[E_[:,0]]-W[E_[:,1]],axis=1)); A=coo_matrix((np.r_[wt,wt],(np.r_[E_[:,0],E_[:,1]],np.r_[E_[:,1],E_[:,0]])),(n,n)).tocsr(); L=(diags(np.asarray(A.sum(1)).ravel())-A).tocsr()
loose=isc&~onbody&(W[:,1]<.55)&(W[:,1]>np.where(W[:,0]>0,.3,.12)); I=np.flatnonzero(loose); K=np.flatnonzero(isc&~loose); D[I]=np.stack([spsolve(L[I][:,I].tocsc(),-L[I][:,K]@D[K][:,c]) for c in range(3)],1); Q=np.where(isc[:,None],B+D,Q)
# how far each point of the cloak hangs loose, and how far each point goes with the arm
loose=isc&~onbody&(W[:,1]<.56)&(W[:,1]>.2); I=np.flatnonzero(loose); K=np.flatnonzero(isc&~loose); down=np.where(isc&(W[:,1]<=.2),1.,0.); down[I]=spsolve(L[I][:,I].tocsc(),-L[I][:,K]@down[K]); share=t/(PI/2)
# over his left arm the cloth lies on the arm, and lifts with it
# (it is carried by the elbow and falls straight down from there: the lower a point, the less it turns with the arm, so that it moves just as far as the elbow does)
lat=isc*fade(-26,-7,Q[:,0])*fade(-12,-17,Q[:,2])*(down>0); arm=.92*lat*np.minimum(1,17/np.maximum(6,SY-Q[:,1])); share=np.where(lat>0,np.maximum(share*(1-lat),arm),share); S=down*(1-arm)*(1-.3*lat); down=np.where(lat>0,S,down); share=np.where(lat>0,np.minimum(1,share/np.maximum(.05,1-S)),share)
# and its weight takes most of the flare out of the hem on that side
Q[:,2]+=isc*lat*fade(48,14,Q[:,1])*np.maximum(0,-26-Q[:,2])*.6
# and the sleeve at the back of that shoulder is drawn in, so that none of it shows through the cloth
q=~isc&(Q[:,2]<-9)&(Q[:,1]>52)&(Q[:,1]<78); tuck=q*fade(1,-3,Q[:,0])*fade(-9,-12,Q[:,2])*.45; Q[:,0]*=1-tuck; Q[:,2]+=tuck*(-SH-Q[:,2])*.6
# small holes in the cloth, where scraps of the neck were taken out, are closed
g=G[cloak]; e=np.vstack([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]); have=set(map(tuple,e.tolist())); nxt={b:a for a,b in have if (b,a) not in have}; first=dict(zip(g.ravel()[::-1].tolist(),F[cloak].ravel()[::-1].tolist())); more=[]
while nxt:
    a,b=nxt.popitem(); ring=[a]
    while b in nxt: ring.append(b); b=nxt.pop(b)
    if b==a and 3<=len(ring)<=40 and np.ptp(Q[ring],0).max()<4: more+=[[first[ring[0]],first[ring[i]],first[ring[i+1]]] for i in range(1,len(ring)-1)]
print('closed',len(more)); F=np.vstack([F,np.array(more,F.dtype).reshape(-1,3)])
OUT={}; HOLD={}
def keep(name,m,at): g=F[np.r_[m,np.full(len(F)-len(m),name=='cloak')]]; u,j=np.unique(g,return_inverse=True); HOLD[name]=np.stack([share[ix[u]],down[ix[u]]],1); OUT[name]=(at[ix[u]],j.reshape(-1,3),U[u]*[1,-1]+[0,1])
# ---- hands: as they are, and closed round a hilt that runs 4 below the wrist
X=abs(W[:,0]); hand=rest&(C[:,0]>.64)&(C[:,1]>.4); h=np.stack([(W[:,2]-.028)*56,-(X-.647)*54,(W[:,1]-.545)*56],1); h[:,[0,2]]*=(.68+.32*fade(-.4,-2.6,h[:,1]))[:,None]   # x ahead (the thumb), y down the fingers, z out of the back of the hand
thumb=np.clip(fade(.533,.523,W[:,1])*fade(.685,.715,X)+fade(.079,.086,W[:,2])*fade(.68,.7,X),0,1)
def shut(p):
    q=p.copy(); y0=-4.6; R0=1.95; s=np.maximum(0,y0-p[:,1]); th=s/R0; hgt=p[:,2]; near=np.array([0,-4.05]); lift=2.15*fade(0,-4,p[:,1])
    y=np.where(s>0,y0-np.sin(th)*(R0+hgt),p[:,1]); z=np.where(s>0,lift-R0+np.cos(th)*(R0+hgt),hgt+lift); q[:,1]=y; q[:,2]=z
    # the thumb turns in at its root and lies over the fingers
    o=np.array([2.6,-2.2,.2]); a=np.array([4.1,-6.9,-2.])-o; b=np.array([1.6,-5.2,-4.6])-o; a/=np.linalg.norm(a); b/=np.linalg.norm(b); ax=np.cross(a,b); an=np.arcsin(np.linalg.norm(ax)); ax/=np.linalg.norm(ax); r=p-o; w=thumb*fade(-1.6,-3.4,p[:,1]); c,s=np.cos(an*w)[:,None],np.sin(an*w)[:,None]; m=r*c+np.cross(ax,r)*s+ax*(r@ax)[:,None]*(1-c)+o; m[:,2]+=1.1*fade(0,-3,p[:,1]); t=np.minimum(1,thumb*3)[:,None]; return q*(1-t)+m*t
flat=h.copy(); L=np.maximum(0,-5.4-h[:,1]); flat[:,2]-=L**1.35*.16
side=lambda q:np.stack([q[:,0],q[:,1],-q[:,2]],1)   # his left hand: the back of it looks out, to -z
keep('fist',hand,side(shut(h))); keep('palm',hand,side(flat))
arms=(abs(C[:,0])>.655)&(C[:,1]>.4); legs=rest&(C[:,1]<-.06)&(np.minimum(np.hypot(C[:,0]-.1,C[:,2]-.01),np.hypot(C[:,0]+.1,C[:,2]-.01))<.118)&~((col[:,2]>col[:,0]*1.05)); legs|=rest&(C[:,1]<-.66)
keep('legs',legs&~arms,Q); keep('robe',rest&~legs&~arms,Q); keep('cloak',cloak,Q)
for k,(v,f,u) in OUT.items(): print(k,len(v),len(f),v.min(0).round(1),v.max(0).round(1))
np.savez('fitted.npz',**{k+'_'+q:a for k,t in OUT.items() for q,a in zip('vfuw',(*t,HOLD[k]))})
