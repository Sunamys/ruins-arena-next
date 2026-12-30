"""Arthur's own hands and his own sword, cut out of the owner's model: python own.py folder scripts. (Needs new.glb, and heavy.npz from base.py.) x ahead (the thumb), y up from the fingers, z out of the back of a right hand, the wrist at nothing.
The hand that holds is his right one, taken off the hilt; the hand at rest is his left one, turned over. The sword is whole but for the piece of grip inside his hand, which is made from the grip that shows on either side. Writes h/hands.npz and h/hands.png, sword.npz and sword.png."""
import bpy,sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import unit; import blend
from mathutils.bvhtree import BVHTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
D=sys.argv[1]; d=np.load(D+'/heavy.npz'); V,F,U,A,C,N=d['V'],d['F'],d['U'].astype(float),d['A'],d['C'],d['N'].astype(float); SC=55.5; fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1)); h,s_,v_=cv2.cvtColor(d['col'][None],cv2.COLOR_RGB2HSV)[0].T
def biggest(m,least=None):
    """Of the faces marked, those that hang together with most of the others."""
    i=np.flatnonzero(m); f=F[i]; k=connected_components(coo_matrix((np.ones(2*len(f)),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(len(V),)*2),directed=False)[1][f[:,0]]; n=np.bincount(k); o=np.zeros(len(F),bool); o[i[n[k]>=(least or n.max())]]=True; return o
def even(m,near,times): # specks go with what is round them
    i=np.flatnonzero(near); f=F[i]; g=coo_matrix((np.ones(f.size),(np.repeat(np.arange(len(f)),3),f.ravel())),(len(f),len(V))).tocsr(); n=np.maximum(1,np.asarray(g.sum(0)).ravel()); x=m[i].astype(float)
    for _ in range(times): x=g@((g.T@x)/n)/3
    o=np.zeros(len(F),bool); o[i]=x>.5; return o
def closed(P,f,least=60):
    """Every hole but the one at the wrist (the highest) closed: where his hand had grown into his skirt there was nothing."""
    e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); have={(a,b) for a,b in e.tolist()}; to={}
    for a_,b_ in e.tolist():
        if (b_,a_) not in have: to.setdefault(b_,[]).append(a_)
    loops=[]
    while to:
        k=next(iter(to)); l=[k]
        while l[-1] in to:
            n=to[l[-1]].pop(); to[l[-1]] or to.pop(l[-1])
            if n==l[0]: break
            l.append(n)
        loops.append(l)
    loops=[l for l in loops if len(l)>2]; loops.sort(key=lambda l:P[l][:,1].mean()); print('holes',[len(l) for l in loops if len(l)>30]); add=[]
    for l in loops[:-1]:
        if P[l][:,1].mean()>0: continue
        P=np.vstack([P,P[l].mean(0)]); add+=[(l[i],l[(i+1)%len(l)],len(P)-1) for i in range(len(l))]
    return P,np.vstack([f,add]) if add else f
def lighter(P,f,faces):
    """Fewer faces, and a layout for the paint."""
    u,i=np.unique(f,return_inverse=True); o=blend._new(P[u],i.reshape(-1,3)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.object.mode_set(mode='OBJECT'); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,faces/len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT')
    e=o.data; f=np.array([p.vertices[:] for p in e.polygons]); return np.array([v.co for v in e.vertices]),f,np.array([l.uv for l in e.uv_layers[0].data]).reshape(-1,3,2)
def paint(im,got,P,f,uv,src,back=None):
    """Meshy's painting, spot by spot, from the nearest place on `src` (faces of the model). `back` says where a spot lay on the model."""
    S=im.shape[0]; tree=BVHTree.FromPolygons(V[np.unique(F[src])].tolist(),np.searchsorted(np.unique(F[src]),F[src]).tolist()); q8=np.round(np.stack([uv[...,0]*S,(1-uv[...,1])*S],-1)*16-8).astype(np.int32); ix=np.full((S,S),-1,np.int32)
    for i in range(len(f)): cv2.fillConvexPoly(ix,q8[i],i,cv2.LINE_8,4)
    y,x=np.nonzero(ix>=0); k=ix[y,x]; t=np.stack([uv[k][...,0]*S,(1-uv[k][...,1])*S],-1); p=np.stack([x+.5,y+.5],1); cr=lambda a,b:a[:,0]*b[:,1]-a[:,1]*b[:,0]; a,b,c=t[:,0],t[:,1],t[:,2]; q=cr(b-a,c-a); q=np.where(abs(q)<1e-9,1e-9,q); w1,w2=cr(p-a,c-a)/q,cr(b-a,p-a)/q; w=np.clip(np.stack([1-w1-w2,w1,w2],1),0,1); w/=w.sum(1)[:,None]; at=(P[f[k]]*w[...,None]).sum(1); at=at if back is None else back(at); H=A.shape[0]
    for j in range(len(at)):
        o,_,g,_=tree.find_nearest(at[j]); g=src[g]; T=V[F[g]]; e1,e2,r=T[1]-T[0],T[2]-T[0],np.array(o)-T[0]; a11,a12,a22,b1,b2=e1@e1,e1@e2,e2@e2,r@e1,r@e2; z=a11*a22-a12*a12 or 1e-30; m1,m2=(a22*b1-a12*b2)/z,(a11*b2-a12*b1)/z; tu=U[g,0]*(1-m1-m2)+U[g,1]*m1+U[g,2]*m2; im[y[j],x[j]]=A[min(H-1,max(0,int(tu[1]*H))),min(H-1,max(0,int(tu[0]*H)))]
    got[y,x]=True
def spread(im,got):
    im,got=im.astype(np.float32),got.copy()
    for _ in range(12): b=cv2.blur(im*got[...,None],(3,3)); c=cv2.blur(got.astype(np.float32),(3,3)); new=(c>0)&~got; im[new]=(b/np.maximum(c,1e-6)[...,None])[new]; got|=new
    im[~got]=im[got].mean(0); return im
# ---- the sword's own measure: s from its point to its pommel, w across the guard, t through the flat of it
a,u,w,t=np.array([-.91315787,-.54099645,-.81164494]),unit(np.array([.60284698,.45270577,.65698783])),unit(np.array([.51411485,.40928566,-.7537713])),unit(np.array([-.61013231,.79217595,.01399387])); q=C-a; s=q@u; X,Z=q@w,q@t; rr=np.hypot(X,Z); IN,OUT=1.078,1.224 # his hand hides the grip between these
blue=(h>185)&(h<260)&(v_<.42)
front=biggest((s<IN)&(((s<.88)&(rr<.075))|((s>=.88)&(abs(X)<.27)&(abs(Z)<np.where(abs(X)<.1,.06,.045))))&~((s>1.05)&(rr>.05))&~(abs(X)>.27)); end=biggest((s>OUT)&(s<1.46)&(rr<.062)&~blue&~((X<-.024)&(s<1.30))&~((X<-.034)&(s<1.318))&~((rr>.0365)&(s<1.24)))
# the pommel had been bent a little: it is brought back into line
sl=np.linspace(OUT,1.42,14); cen=np.array([[(np.percentile(K[end&(abs(s-k)<.012)],2)+np.percentile(K[end&(abs(s-k)<.012)],98))/2 for K in (X,Z)] for k in sl]); cen=np.array([np.convolve(np.pad(c,2,mode='edge'),np.ones(5)/5,'valid') for c in cen.T]).T; mid0=np.array([(np.percentile(K[front&(s>1.055)&(s<1.075)],1)+np.percentile(K[front&(s>1.055)&(s<1.075)],99))/2 for K in (X,Z)]); print('pommel off its line by',np.abs(cen).max(0).round(3),'grip',mid0.round(4))
K_=SC*1.014; S0=1.144; f=F[front|end]; q=V-a; sv=q@u; P=np.stack([q@w,sv,q@t],1); e_=np.zeros(len(V),bool); e_[F[end].ravel()]=True; P[e_,0]-=np.interp(sv[e_],sl,cen[:,0]); P[e_,2]-=np.interp(sv[e_],sl,cen[:,1]); f_=~e_; g=fade(1.03,1.07,sv[f_]); P[f_,0]-=g*mid0[0]; P[f_,2]-=g*mid0[1]
# the grip in his hand: as thick, all round, as it is where it comes out
th=np.arange(28)/28*2*np.pi; ring=lambda m,lo,hi:np.array([np.median(np.hypot(P[m][:,0],P[m][:,2])[abs((np.arctan2(P[m][:,2],P[m][:,0])-x+np.pi)%(2*np.pi)-np.pi)<.22]) for x in th]); r0=ring(f_&(sv>1.066)&(sv<IN)&np.isin(np.arange(len(V)),F[front])&(np.hypot(P[:,0],P[:,2])<.05),0,0); r1=ring(e_&(sv>OUT)&(sv<OUT+.008),0,0); ys=np.linspace(IN-.006,OUT+.006,9); k=np.linspace(0,1,9)[:,None]; R=r0*(1-k)+r1*k; tube=np.stack([np.cos(th)*R,np.repeat(ys[:,None],28,1),np.sin(th)*R],-1); tf=blend.rings(tube)
place=lambda p:np.stack([p[:,0]*K_,(S0-p[:,1])*K_,p[:,2]*K_],1); flip=np.linalg.det(np.stack([w,-u,t]))<0; print('turned over',flip,'grip thick',(r0.mean()*K_).round(2),(r1.mean()*K_).round(2))
v1,f1,u1=lighter(P,f,5200); v2=tube.reshape(-1,3)
# paint: the sword on the left four fifths, the grip on the rest
M=1024; uvs=np.concatenate([u1*[.86,1]]); o=blend._new(v2,tf); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.object.mode_set(mode='OBJECT'); ang=np.tile(np.arange(28)/28,9); row=np.repeat(np.linspace(0,1,9),28); u2=np.stack([ang[tf],row[tf]],-1); wrap=u2[...,0].max(1)-u2[...,0].min(1)>.5; u2[wrap,:,0]=np.where(u2[wrap,:,0]<.5,u2[wrap,:,0]+1,u2[wrap,:,0]); u2=u2*[.13,.3]+[.868,.01]
im=np.zeros((M,M,3),np.uint8); got=np.zeros((M,M),bool); sword=np.flatnonzero(front|end)
def bent(p): m=p[:,1]>1.2; x=p[:,0]+np.where(m,np.interp(p[:,1],sl,cen[:,0]),fade(1.03,1.07,p[:,1])*mid0[0]); z=p[:,2]+np.where(m,np.interp(p[:,1],sl,cen[:,1]),fade(1.03,1.07,p[:,1])*mid0[1]); return a+p[:,1:2]*u+x[:,None]*w+z[:,None]*t
def told(p): z=np.abs((p[:,1]-IN)%.044-.022); k=(p[:,1]-IN)*24; return bent(np.stack([p[:,0]*np.cos(k)-p[:,2]*np.sin(k),IN-.004-z,p[:,0]*np.sin(k)+p[:,2]*np.cos(k)],1)) # the leather that shows, over and over
paint(im,got,v1,f1,uvs,sword,bent); paint(im,got,v2,tf,u2,np.flatnonzero(front&(s>1.05)),told)
cv2.imwrite(D+'/sword.png',spread(im,got)[...,::-1].clip(0,255).round().astype(np.uint8)); sv_=np.vstack([place(v1),place(v2)]); sf=np.vstack([f1,tf+len(v1)]); su=np.vstack([uvs,u2]).astype(np.float32); vol=lambda v,f:np.einsum('ij,ij->',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]]))
for lo,hi,vv in ((0,len(f1),None),(len(f1),len(sf),None)):
    if vol(sv_-sv_[sf[lo:hi].ravel()].mean(0),sf[lo:hi])<0: sf[lo:hi]=sf[lo:hi,::-1]; su[lo:hi]=su[lo:hi,::-1]
np.savez(D+'/sword.npz',V=sv_.astype(np.float32),F=sf,U=su); print('sword',len(sv_),len(sf),sv_.min(0).round(1),sv_.max(0).round(1))
# ---- his hands
brown=(h>22)&(h<62)&(s_>.25)&(v_<.62); out={}
def hand(m,to,faces,holes=0): P,f=to(V),F[m]; P,f=closed(P,f) if holes else (P,f); return lighter(P,f,faces)
def tuck(v): k=1-.13*fade(-.5,.9,v[:,1]); return v*np.stack([k,np.ones(len(v)),k],1) # what goes up into the cuff is a little narrower
# the right one, seen from the hilt: x along it to the point, y toward the wrist
G=a+u*1.15; W=np.array([-.2075,-.0075,.04]); ax=-u; ay=unit(np.array([-.135,.04,.24])-W); ay=unit(ay-ax*(ay@ax)); az=np.cross(ax,ay); near=np.linalg.norm(C-(G+W)/2,axis=1)<.15; grip=(s>IN-.03)&(s<1.46)&(np.hypot(X-np.interp(s,np.r_[IN,sl],np.r_[mid0[0],cen[:,0]]),Z-np.interp(s,np.r_[IN,sl],np.r_[mid0[1],cen[:,1]]))<np.where(s>OUT,.0,.0375)); arm=(C-W)@unit(np.array([-.135,.04,.24])-W)
r=biggest(even(near&brown&~grip&~front&~end&(arm<.02)&(s>IN-.03),near,6)); L=lambda p:np.stack([(p-G)@ax,(p-G)@ay,(p-G)@az],1)*SC; wr=L(W[None])[0]; print('right hand',r.sum(),'wrist from hilt',wr.round(1),'turn',np.degrees(np.arctan2(wr[0],wr[1])).round())
TURN=float(sys.argv[3]) if len(sys.argv)>3 else .85
def right(p): # the wrist, bent hard along the hilt, is brought halfway back over the fist
    q=L(p); k=fade(.3,4.4,q[:,1])*np.arctan2(-wr[0],wr[1])*TURN; c,s1=np.cos(k),np.sin(k); return np.stack([q[:,0]*c+q[:,1]*s1,-q[:,0]*s1+q[:,1]*c,q[:,2]],1)
v,f_r,u_r=hand(r,right,2400); top=right(W[None])[0]; print('wrist now',top.round(1)); fist=v-[0,4.2,0]
# the left one, as fit.py hangs his arm, turned over into a right one
l,w_=np.array([.362,-.012,.25]),np.array([.354,-.072,.045]); dn=unit(w_-l); nearl=(np.linalg.norm(C-[.35,-.08,-.01],axis=1)<.15)&(C[:,0]>.24); la=(C-w_)@dn; m=biggest(even(nearl&brown&(la>-.018)&(la<.17)&(np.linalg.norm(np.cross(C-w_,dn),axis=1)<.085)&(C[:,0]>.262+.2*np.maximum(0,-C[:,2])),nearl,6)); print('left hand',m.sum())
B=lambda p:np.stack([-p[:,1],p[:,2],-p[:,0]],1)*SC; dd=unit(B(dn[None])[0]); y_=-dd; x_=unit(np.array([1.,0,0])-y_*y_[0]); z_=np.cross(x_,y_); left=lambda p:(lambda q:np.stack([q@x_,q@y_,-(q@z_)],1))(B(p)-B(w_[None]))
v,f_l,u_l=hand(m,left,2400,1); palm=v
M=1024; im=np.zeros((M,M,3),np.uint8); got=np.zeros((M,M),bool)
def undo(P,to,src): # where on the model a spot of a bent hand lay: its neighbors tell
    from scipy.spatial import cKDTree; j=np.unique(F[src]); T=cKDTree(to(V[j])); return lambda p:(lambda dk:(V[j][dk[1]]*(1/(dk[0]+1e-4)**2)[...,None]).sum(1)/(1/(dk[0]+1e-4)**2).sum(1)[:,None])(T.query(p,k=4))
for (P,ff,uu,to,src,x0) in ((palm,f_l,u_l,left,np.flatnonzero(m),0),(fist+[0,4.2,0],f_r,u_r,right,np.flatnonzero(r),.5)): uu[...,0]=uu[...,0]*.49+x0+.003; paint(im,got,P,ff,uu,src,undo(P,to,src))
# one solid brown, as the owner asked for his clothes, with Meshy's folds in it
im=im.astype(np.float32)/255; lum=im@np.array([.3,.59,.11],np.float32); k=np.clip(lum/np.median(lum[got]),.45,1.6)[...,None]**.75; im=np.where(got[...,None],np.array([84,54,35],np.float32)*k*1.05,0)
cv2.imwrite(D+'/h/hands.png',spread(im,got)[...,::-1].clip(0,255).round().astype(np.uint8))
palm,fist=tuck(palm),tuck(fist); face=lambda v,f,u:(f,u) if vol(v-v.mean(0),f)>0 else (f[:,::-1],u[:,::-1])
f_l,u_l=face(palm,f_l,u_l); f_r,u_r=face(fist,f_r,u_r); np.savez(D+'/h/hands.npz',palm=palm,f=f_l,uv=u_l,fist=fist,f2=f_r,uv2=u_r); print('open',palm.min(0).round(1),palm.max(0).round(1),'shut',fist.min(0).round(1),fist.max(0).round(1),len(f_l),len(f_r))
