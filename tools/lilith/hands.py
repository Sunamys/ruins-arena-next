"""Makes Lilith's hands anew: python tools/lilith/hands.py folder. (Meshy's are mittens: fingers grown together, and a thumb like the little finger.) A right hand of soft shapes laid on its bones, in fingerless gloves, once at rest (palm) and once closed round a grip (fist); the left is its mirror image. Writes hands.npz: points, faces, layout, and its own small painting hands.png. x ahead (the thumb), y down the fingers, z out of the back of the hand, the wrist at nothing."""
import sys,numpy as np,cv2,bpy
from skimage.measure import marching_cubes
D=sys.argv[1]; FACES=int(sys.argv[2]) if len(sys.argv)>2 else 1100; SIZE=512; v3=lambda *q:np.array(q,float); unit=lambda q:q/np.linalg.norm(q)
# ---- the bones, held straight: where each finger starts, how it leans, the lengths and the thickness of its joints
F=[(v3(1.72,-5.75,.12),.075,(2.55,1.55,1.2),(.66,.58,.5,.4)),(v3(.55,-6.0,.22),.015,(2.8,1.75,1.25),(.68,.6,.51,.41)),(v3(-.62,-5.75,.14),-.05,(2.6,1.65,1.2),(.65,.56,.48,.39)),(v3(-1.66,-5.3,-.08),-.12,(2.2,1.35,1.1),(.56,.48,.42,.34))]
T=[v3(1.15,-1.2,-.45),v3(2.75,-3.55,-.85),v3(3.45,-5.25,-1.0),v3(3.85,-6.6,-1.1)]; TR=(.98,.74,.62,.46)
def chain(f): b,l,n,_=f; d=v3(np.sin(l),-np.cos(l),0); return [b,b+d*n[0],b+d*(n[0]+n[1]),b+d*sum(n)]
CH=[chain(f) for f in F]+[T]; RR=[f[3] for f in F]+[TR]
def cap(p,a,b,ra,rb,flat=1.):
    q=p-a; ab=b-a; t=np.clip(q@ab/(ab@ab),0,1); e=q-t[...,None]*ab
    if flat!=1: e=e*np.array([1,1,1/flat])
    return np.linalg.norm(e,axis=-1)-(ra+(rb-ra)*t)
soft=lambda a,b,k:-np.logaddexp(-a/k,-b/k)*k
def digit(p,k): c,r=CH[k],RR[k]; return np.minimum.reduce([cap(p,c[i],c[i+1],r[i],r[i+1]) for i in range(3)])-.03*np.exp(-((np.linalg.norm(p-c[1],axis=-1)/.5)**2))
def palm(p):
    d=cap(p,v3(0,2.2,0),v3(0,-.4,0),1.5,1.5,.78)
    for k in range(4): d=soft(d,cap(p,v3((1.72,.55,-.62,-1.66)[k]*.55,-.6,0),CH[k][0]+v3(0,.3,-.12),1.0,.8,.95),.22)
    d=soft(d,cap(p,v3(-1.15,-1.2,-.35),v3(-1.7,-4.2,-.35),.85,.72),.2); return soft(d,cap(p,T[0]+v3(0,.4,0),T[1]+v3(-.35,.3,.1),1.0,.72),.25)
def body(p):
    d=palm(p)
    for k in range(5): d=soft(d,digit(p,k),.13 if k<4 else .2)
    return d
h=.13; lo,hi=v3(-3.4,-13.4,-2.6),v3(5.2,2.2,2.2); ax=[np.arange(a,b,h) for a,b in zip(lo,hi)]; grid=np.stack(np.meshgrid(*ax,indexing='ij'),-1); vol=body(grid); vol[:,-2:]=1; V,G,_,_=marching_cubes(vol,0,spacing=(h,)*3); V=V+lo
bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('h'); me.from_pydata(V.tolist(),[],G.tolist()); o=bpy.data.objects.new('h',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
m=o.modifiers.new('d','DECIMATE'); m.ratio=FACES/len(G); bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.uv.smart_project(angle_limit=np.radians(62),island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT'); d=o.data; W=np.array([v.co for v in d.vertices]); fa=np.array([p.vertices[:] for p in d.polygons]); uv=np.array([l.uv for l in d.uv_layers[0].data]).reshape(-1,3,2)
top=W[:,1].max(); keep=~(W[fa][:,:,1]>top-.02).all(1); fa,uv=fa[keep],uv[keep]   # open at the wrist, inside the cuff
if np.einsum('ij,ij->i',np.cross(W[fa[:,1]]-W[fa[:,0]],W[fa[:,2]]-W[fa[:,0]]),W[fa].mean(1)-v3(0,-4,0)).sum()<0: fa,uv=fa[:,::-1],uv[:,::-1]
# ---- bending: every point goes with the bones nearest to it
S=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1)); dist=np.stack([digit(W,k) for k in range(5)],1); pd=palm(W); own=np.exp(-dist/.16); own/=own.sum(1)[:,None]+1e-9
def pose(bend,thumb,fan=1.): # each finger: how far each joint bends; the thumb: where its joints lie
    out=np.zeros_like(W); at=[W.copy()]; wt=[np.zeros(len(W))]
    for k in range(4):
        c=CH[k]; ax_=unit(np.cross(unit(c[1]-c[0]),v3(0,0,-1))); p=W.copy(); turn=lambda q,o,a:(lambda r:o+r*np.cos(a)[:,None]+np.cross(ax_,r)*np.sin(a)[:,None]+ax_*(r@ax_)[:,None]*(1-np.cos(a))[:,None])(q-o); dr=unit(c[1]-c[0])
        s=(W-c[0])@dr; L=np.cumsum([0,*F[k][2]]); piv=[c[0]+v3(0,0,-.1),c[1]+v3(0,0,-.05),c[2]]
        for j in (2,1,0): r=RR[k][j]*(.75 if j else .95); p=turn(p,piv[j],np.radians(bend[k][j])*S((s-L[j]+r)/(2*r)))
        at.append(p); wt.append(own[:,k]*S((s+.9)/1.1))
    a,b=T,thumb; s=np.stack([(W-a[i])@unit(a[i+1]-a[i]) for i in range(3)],1); L=[np.linalg.norm(a[i+1]-a[i]) for i in range(3)]; b=[b[0]]+[None]*3
    for i in range(3): b[i+1]=b[i]+unit(thumb[i+1]-thumb[i])*L[i]
    def frame(q,r,side): y=unit(r-q); x=unit(np.cross(y,side)); return np.stack([x,y,np.cross(x,y)],1)
    parts=[b[i]+(W-a[i])@(frame(b[i],b[i+1],v3(.2,0,1))@frame(a[i],a[i+1],v3(.2,0,1)).T).T for i in range(3)]; q=parts[0]; q=q+(parts[1]-q)*S((s[:,1]+.55)/1.1)[:,None]; q=q+(parts[2]-q)*S((s[:,2]+.45)/.9)[:,None]; at.append(q); wt.append(own[:,4]*S((s[:,0]-.2)/1.6))
    wt=np.stack(wt,1); wt[:,0]=np.maximum(0,1-wt[:,1:].sum(1)); wt/=wt.sum(1)[:,None]; return sum(w[:,None]*p for w,p in zip(wt.T,at))
REST=pose([(16,22,12),(25,28,15),(32,32,18),(38,34,20)],[T[0],v3(2.45,-3.65,-1.2),v3(2.75,-5.4,-1.75),v3(2.6,-6.8,-2.1)]); GRIP=pose([(64,82,46),(70,86,48),(74,86,48),(78,84,46)],[T[0],v3(2.35,-3.4,-1.75),v3(1.75,-4.75,-3.0),v3(.7,-5.4,-3.55)])
# ---- its painting: warm skin, rosier at the tips and knuckles; a pale glove with a gold hem, wet edges and a grain of paper
N=SIZE; pos=np.zeros((N,N,3),np.float32); nor=np.zeros((N,N,3),np.float32); got=np.zeros((N,N),bool); vn=np.zeros_like(W); n_=np.cross(W[fa[:,1]]-W[fa[:,0]],W[fa[:,2]]-W[fa[:,0]]); [np.add.at(vn,fa[:,k],n_) for k in range(3)]; vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-9
for f,t in zip(fa,uv):
    q=np.stack([t[:,0]*N,(1-t[:,1])*N],1); x0,y0=np.floor(q.min(0)-1).astype(int).clip(0); x1,y1=np.ceil(q.max(0)+1).astype(int).clip(0,N-1); X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); A=np.linalg.det(np.stack([q[1]-q[0],q[2]-q[0]])); 
    if abs(A)<1e-9: continue
    b1=((X-q[0,0])*(q[2,1]-q[0,1])-(Y-q[0,1])*(q[2,0]-q[0,0]))/A; b2=((q[1,0]-q[0,0])*(Y-q[0,1])-(q[1,1]-q[0,1])*(X-q[0,0]))/A; b0=1-b1-b2; i=(b0>-.03)&(b1>-.03)&(b2>-.03); ys,xs=np.nonzero(i); w=np.stack([b0[i],b1[i],b2[i]],1); pos[ys+y0,xs+x0]=w@W[f]; nor[ys+y0,xs+x0]=w@vn[f]; got[ys+y0,xs+x0]=True
p,n=pos[got].astype(float),nor[got].astype(float); n/=np.linalg.norm(n,axis=1)[:,None]+1e-9; rng=np.random.RandomState(7)
def grain(s,k=3): # soft noise in space, so that no seam shows
    q=np.zeros(len(p))
    for _ in range(k*6): d_=unit(rng.normal(size=3)); q+=np.sin(p@d_*rng.uniform(.6,1.6)*s+rng.uniform(0,6.28))
    return q/np.sqrt(k*3)
dd=np.stack([digit(p,k) for k in range(5)],1); k_=dd.argmin(1); along=np.stack([(p-CH[k][0])@unit(CH[k][3]-CH[k][0])/np.linalg.norm(CH[k][3]-CH[k][0]) for k in range(5)],1)[np.arange(len(p)),k_]; back=n[:,2]
open_=np.clip(np.mean([body(p+n*t)/t for t in (.35,.8,1.4)],0),0,1); col=np.tile(v3(.80,.645,.555),(len(p),1)); tip=S((along-.55)/.45); col+=tip[:,None]*v3(.035,-.05,-.045); joint=sum(np.exp(-((np.linalg.norm(p-CH[k][j],axis=1)/.55)**2)) for k in range(5) for j in (1,2))*np.clip(back+.2,0,1); col+=joint[:,None]*v3(.015,-.045,-.045)
crease=sum(np.exp(-((((p-CH[k][j])@unit(CH[k][3]-CH[k][0]))/.07)**2))*(np.linalg.norm(p-CH[k][j],axis=1)<1) for k in range(5) for j in (1,2)); col*=1-.13*np.minimum(1,crease)[:,None]
for k in range(5): # the nails
    e=unit(CH[k][3]-CH[k][2]); up=v3(0,0,1) if k<4 else unit(v3(.75,.2,.65)); up=unit(up-e*(up@e)); c=CH[k][3]+e*.05+up*RR[k][3]*.9; q=p-c; sd=np.cross(e,up); r=np.sqrt(((q@e)/.42)**2+((q@sd)/.3)**2); on=S((1.12-r)/.2)*(q@up>-.35)*(n@up>.1); rim=np.exp(-((r-1.05)/.12)**2)*(q@up>-.35)*(n@up>.1); col=col*(1-on[:,None]*.75)+v3(.90,.76,.69)*on[:,None]*.75; col*=1-.14*rim[:,None]
hem=np.where(k_==4,(p-T[1])@unit(T[2]-T[1])-.75,-(p[:,1]+7.0)+.0); point=np.where(k_==4,0,-.0); hem=hem+.10*grain(1.3); glove=S(-hem/.08+.5); gold=np.exp(-((hem+.16)/.17)**2); vee=np.exp(-((abs(p[:,0]-.1)*1.5+p[:,1]+5.1)/.16)**2)*(back>.1)*(p[:,1]<-1.6); vee=np.maximum(vee,.8*np.exp(-((abs(p[:,0]-.1)*1.5+p[:,1]+4.3)/.1)**2)*(back>.1)*(p[:,1]<-1.6)); g=v3(.86,.79,.66)+grain(1.1)[:,None]*v3(.022,.02,.022)+grain(4.)[:,None]*.02; g=g*(1-np.clip(-back,0,1)[:,None]*.12); g=g*(1-np.maximum(gold,vee)[:,None])+v3(.80,.60,.27)*(1+.12*grain(3.5))[:,None]*np.maximum(gold,vee)[:,None]; col=col*(1-glove[:,None])+g*glove[:,None]; col*=1-.35*(np.exp(-((hem-.03)/.07)**2))[:,None]
col*=(.62+.38*open_**.8)[:,None]; col*=(1+.045*grain(1.6)+.03*grain(5.)+.02*rng.normal(size=len(p)))[:,None]; col=col*(1+(.05*back))[:,None]; img=np.zeros((N,N,3),np.float32); img[got]=col; mask=got.copy()
while not mask.all(): # its edges run on, so that no bare paper shows at a seam
    b=cv2.blur(img*mask[...,None],(5,5)); c=cv2.blur(mask.astype(np.float32),(5,5)); new=(c>0)&~mask
    if not new.any(): break
    img[new]=(b/np.maximum(c,1e-6)[...,None])[new]; mask|=new
cv2.imwrite(D+'/hands.png',(img[...,::-1].clip(0,1)*255).round().astype(np.uint8)); np.savez(D+'/hands.npz',palm=REST*.94,fist=GRIP*.94,flat=W*.94,f=fa,uv=uv); print('hands',len(W),'points',len(fa),'faces; grip about',(GRIP*.94)[(own[:,:4].sum(1)>.8)&(W[:,1]<-7.5)].mean(0).round(2),'length',W[:,1].min().round(2))
