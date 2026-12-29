"""Head upright, a new skirt from the good half of hers, two straight legs, and which bones hold each point."""
import bpy,sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from mathutils.bvhtree import BVHTree; from mathutils import Vector; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
src=open(sys.argv[2]+'/fit.py').read().split('# ---- which arm')[0]; exec(src)
z_=np.load(D+'/fit0.npz'); Q=z_['Q'].copy(); arm=z_['arm']; lab=z_['lab'].copy(); f01=[z_['f0'],z_['f1']]; r=lambda P:np.stack([-P[:,2],-P[:,0],P[:,1]],1); X,Y,Z=B0.T; hair=lab==4; cloak=lab==2
HIPY,KNEE,ANK,HW=51.,25.8,5.,4.4; KN=26.0
# ---- the head
skinv=np.flatnonzero((lab==3)&(V0[:,2]>.69)&(V0[:,1]<-.0)); 
def front(x,z): d=np.hypot(V0[skinv,0]-x,V0[skinv,2]-z); i=skinv[np.argsort(d)[:12]]; i=i[V0[i,1]<V0[i,1].min()+.01]; return body(np.array([x,V0[i,1].mean(),z]))
er,el,chin,lip=front(-.026,.837),front(.043,.806),front(-.0195,.722),front(-.018,.77); mid=(er+el)/2; lf=unit(el-er); up_=mid-chin; up_=unit(up_-lf*(up_@lf)); fw=np.cross(lf,up_); fw=fw if fw[0]>0 else -fw; print('face looks',fw.round(2),'up',up_.round(2),'left',lf.round(2),'eyes',mid.round(1))
PITCH=np.radians(6); fw2,up2=fw*np.cos(PITCH)-up_*np.sin(PITCH)*1,up_*np.cos(PITCH)+fw*np.sin(PITCH); RH=np.stack([fw2,up2,-lf],0) # rows: new x,y,z of old
NK=np.array([-.8,88.5,1.0]); HD=np.array([-.8,89.,0.]); hv=np.where(hair,fade(80,90,Y),np.where(cloak|(lab==1),0,fade(84.5,91.5,Y))); 
P=(B0-NK)@RH.T+HD; Q=Q*(1-hv)[:,None]+(P*hv[:,None]); 
low=hair&(Y<90); side=np.where(low,(1-hv),0); eyes=(np.array([er,el])-NK)@RH.T+HD; print('eyes at',eyes.round(2).tolist(),'chin',((chin-NK)@RH.T+HD).round(2),'top',Q[:,1].max().round(1))
# ---- the skirt: seen from all round. Her right half falls straight; it is used for both sides, and only at the waist is the left her own
R1=(L==1)&(arm[F].max((1,2))<.25)&(B0[F].mean(1)[:,1]<70); FI=np.flatnonzero(R1); tree=BVHTree.FromPolygons(B0.tolist(),F[R1].tolist()); NA=96; ys=np.r_[61.,59.5,58,np.linspace(55.5,6.2,20)]; th=np.linspace(-np.pi,np.pi,NA,endpoint=False)
rad=np.full((len(ys),NA),np.nan); at=np.zeros((len(ys),NA,3))
for i,y in enumerate(ys):
    for j,a in enumerate(th):
        d=np.array([np.cos(a),0,np.sin(a)]); h=tree.ray_cast(Vector(d*40+[0,y,0]),Vector(-d),40)
        if h[0] is None: continue
        f=F[FI[h[2]]]; T_=B0[f]; w=np.linalg.lstsq(np.vstack([T_.T,[1,1,1]]),np.r_[np.array(h[0]),1],rcond=None)[0].clip(0,1); rad[i,j]=np.hypot(h[0][0],h[0][2]); at[i,j]=(w/w.sum())@V0[f]
print('no skirt at',np.isnan(rad).sum(),'of',rad.size); bad=np.isnan(rad)
from scipy.ndimage import median_filter,gaussian_filter
fill=np.where(bad,np.nanmedian(rad),rad); md=median_filter(np.hstack([fill]*3),size=(5,7),mode='nearest')[:,NA:2*NA]; bad|=abs(fill-md)>2.6
good=np.argwhere(~bad); tr=cKDTree(good*[1.6,1.]); bi=np.argwhere(bad); k=good[tr.query(bi*[1.6,1.])[1]]; rad[bi[:,0],bi[:,1]]=md[bi[:,0],bi[:,1]]; at[bi[:,0],bi[:,1]]=at[k[:,0],k[:,1]]
mir=(-np.arange(NA))%NA; lh=(th<0)[None,:]; own=np.where(lh,fade(44,56,ys)[:,None],1.); r0=rad*own+rad[:,mir]*(1-own); r0=gaussian_filter(r0,(.5,.5),mode=('nearest','wrap'))
t_=((61-ys)/55)[:,None]; want=np.hypot(np.cos(th)*(8.2+5.6*t_),np.sin(th)*(8.8+5.4*t_)); base=gaussian_filter(r0,(2,9),mode=('nearest','wrap')); R_=r0+(np.maximum(base,want)-base)*fade(0,.35,t_)*.9 # room for her legs to walk in
R_[0]-=.9; R_[1]-=.35
sk=np.stack([np.cos(th)*R_,np.repeat(ys[:,None],NA,1),np.sin(th)*R_],-1); sk[-1,:,1]+=.5*np.sin(3*th)+.3*np.sin(7*th+1)
np.savez(D+'/skirt.npz',sk=sk,own=own,at=at,at2=at[:,mir],ys=ys,th=th)
np.savez(D+'/fit1.npz',Q=Q,hv=hv,RH=RH,NK=NK,HD=HD)
