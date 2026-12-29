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
bpy.context.tool_settings.mesh_select_mode=(True,False,False); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.uv.smart_project(angle_limit=np.radians(62),island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT'); d=o.data; W=np.array([v.co for v in d.vertices]); fa=np.array([p.vertices[:] for p in d.polygons]); uv=np.array([l.uv for l in d.uv_layers[0].data]).reshape(-1,3,2)
top=W[:,1].max(); keep=~(W[fa][:,:,1]>top-.02).all(1); fa,uv=fa[keep],uv[keep]   # open at the wrist, inside the cuff
if np.einsum('ij,ij->i',np.cross(W[fa[:,1]]-W[fa[:,0]],W[fa[:,2]]-W[fa[:,0]]),W[fa].mean(1)-v3(0,-4,0)).sum()<0: fa,uv=fa[:,::-1],uv[:,::-1]
# ---- bending: real finger bones in Blender. It weighs the skin on them by heat, bends it keeping its thickness, and relaxes the creases
from mathutils import Matrix,Vector
S=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1)); BN=['palm']+[f'f{k}{j}' for k in range(5) for j in range(3)]
arm=bpy.data.armatures.new('a'); rig=bpy.data.objects.new('a',arm); bpy.context.scene.collection.objects.link(rig); bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
def eb(n,a,b): e=arm.edit_bones.new(n); e.head,e.tail=Vector(a),Vector(b); return e
root=eb('palm',v3(0,2,0),v3(0,-3.4,0))
for k in range(5):
    pr=root
    for j in range(3): e=eb(f'f{k}{j}',CH[k][j],CH[k][j+1]); e.parent=pr; pr=e
for k in range(4): e=eb(f'm{k}',v3((1.72,.55,-.62,-1.66)[k]*.4,-1.4,0),CH[k][0]*.93+v3(0,0,-.05)); e.parent=root
bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(True); bpy.context.view_layer.objects.active=rig; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); mod=o.modifiers[-1]; mod.use_deform_preserve_volume=True; c_=o.modifiers.new('c','CORRECTIVE_SMOOTH'); c_.factor=.5; c_.iterations=5; c_.use_only_smooth=False
held=np.array([sum(g.weight for g in v.groups) for v in d.vertices]); print('held by bones',held.min().round(2),(held<.5).sum()); own=np.zeros((len(W),5)); nm_={g.index:g.name for g in o.vertex_groups}
for v in d.vertices:
    for g in v.groups:
        n=nm_[g.group]
        if n[0]=='f': own[v.index,int(n[1])]+=g.weight
def turn(o_,ax,a): return Matrix.Translation(Vector(o_))@Matrix.Rotation(np.radians(a),4,Vector(ax))@Matrix.Translation(-Vector(o_))
def pose(bend,thumb):
    M={'palm':Matrix()}
    for k in range(4):
        c=CH[k]; ax_=unit(np.cross(unit(c[1]-c[0]),v3(0,0,-1))); m=Matrix(); M[f'm{k}']=Matrix()
        for j in range(3): m=m@turn(c[j],ax_,bend[k][j]); M[f'f{k}{j}']=m
    a,b=T,[thumb[0],None,None,None]
    for i in range(3): b[i+1]=b[i]+unit(thumb[i+1]-thumb[i])*np.linalg.norm(a[i+1]-a[i])
    def frame(q,r,side): y=unit(r-q); x=unit(np.cross(y,side)); return np.stack([x,y,np.cross(x,y)],1)
    for i in range(3): R=frame(b[i],b[i+1],v3(.2,0,1))@frame(a[i],a[i+1],v3(.2,0,1)).T; m=np.eye(4); m[:3,:3]=R; m[:3,3]=b[i]-R@a[i]; M[f'f4{i}']=Matrix(m.tolist())
    for n in ['palm']+[f'm{k}' for k in range(4)]+BN[1:]: rig.pose.bones[n].matrix=M[n]@arm.bones[n].matrix_local; bpy.context.view_layer.update()
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; return np.array([v.co for v in e.vertices])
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
open_=np.clip(np.mean([body(p+n*t)/t for t in (.35,.8,1.4)],0),0,1); col=np.tile(v3(.90,.70,.545),(len(p),1)); tip=S((along-.55)/.45); col+=tip[:,None]*v3(.035,-.05,-.045); joint=sum(np.exp(-((np.linalg.norm(p-CH[k][j],axis=1)/.55)**2)) for k in range(5) for j in (1,2))*np.clip(back+.2,0,1); col+=joint[:,None]*v3(.015,-.045,-.045)
crease=sum(np.exp(-((((p-CH[k][j])@unit(CH[k][3]-CH[k][0]))/.07)**2))*(np.linalg.norm(p-CH[k][j],axis=1)<1) for k in range(5) for j in (1,2)); col*=1-.13*np.minimum(1,crease)[:,None]
for k in range(5): # the nails
    e=unit(CH[k][3]-CH[k][2]); up=v3(0,0,1) if k<4 else unit(v3(.75,.2,.65)); up=unit(up-e*(up@e)); c=CH[k][3]+e*.05+up*RR[k][3]*.9; q=p-c; sd=np.cross(e,up); r=np.sqrt(((q@e)/.42)**2+((q@sd)/.3)**2); on=S((1.12-r)/.2)*(q@up>-.35)*(n@up>.1); rim=np.exp(-((r-1.05)/.12)**2)*(q@up>-.35)*(n@up>.1); col=col*(1-on[:,None]*.75)+v3(.95,.79,.66)*on[:,None]*.75; col*=1-.14*rim[:,None]
col*=(.62+.38*open_**.8)[:,None]; col*=(1+.045*grain(1.6)+.03*grain(5.)+.02*rng.normal(size=len(p)))[:,None]; col=col*(1+(.05*back))[:,None]; img=np.zeros((N,N,3),np.float32); img[got]=col; mask=got.copy()
while not mask.all(): # its edges run on, so that no bare paper shows at a seam
    b=cv2.blur(img*mask[...,None],(5,5)); c=cv2.blur(mask.astype(np.float32),(5,5)); new=(c>0)&~mask
    if not new.any(): break
    img[new]=(b/np.maximum(c,1e-6)[...,None])[new]; mask|=new
cv2.imwrite(D+'/hands.png',(img[...,::-1].clip(0,1)*255).round().astype(np.uint8)); 
def light(Q,name): # bent first, thinned after, so that the thinning follows the bent shape
    d.vertices.foreach_set('co',Q.astype(np.float32).ravel()); o.modifiers.clear(); q=o.copy(); q.data=o.data.copy(); q.parent=None; bpy.context.scene.collection.objects.link(q); bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active=q; q.matrix_world=Matrix(); m=q.modifiers.new('d','DECIMATE'); m.ratio=FACES/len(q.data.polygons); bpy.ops.object.modifier_apply(modifier='d'); e=q.data; e.calc_loop_triangles(); v=np.array([p.co for p in e.vertices]); f=np.array([t.vertices[:] for t in e.loop_triangles]); lp=np.array([t.loops[:] for t in e.loop_triangles]); u=np.array([l.uv for l in e.uv_layers[0].data])[lp]; ok=~(v[f][:,:,1]>Q[:,1].max()-.02).all(1); f,u=f[ok],u[ok]
    from scipy.spatial import cKDTree; n1=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); n2=np.cross(Q[fa[:,1]]-Q[fa[:,0]],Q[fa[:,2]]-Q[fa[:,0]]); near=cKDTree(Q[fa].mean(1)).query(v[f].mean(1))[1]
    if (n1*n2[near]).sum()<0: f,u=f[:,::-1],u[:,::-1]
    print(name,len(v),len(f)); return v*.94,f,u
A,B=light(REST,'open'),light(GRIP,'shut'); np.savez(D+'/hands.npz',palm=A[0],f=A[1],uv=A[2],fist=B[0],f2=B[1],uv2=B[2])
