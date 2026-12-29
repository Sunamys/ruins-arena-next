"""A layout for her paint, no part of it over another."""
import bpy,sys,numpy as np; from collections import deque,defaultdict
D=sys.argv[1]; j=np.load(D+'/joined.npz'); P,F0,L0=j['P'],j['F'],j['L']; H=L0==4; F,L=F0[~H],L0[~H]; bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new('m'); m.from_pydata(j['P'].tolist(),[],F.tolist()); o=bpy.data.objects.new('m',m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); assert len(m.polygons)==len(F)
# a sharp edge between two kinds of stuff keeps their paint apart
m.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.35,island_margin=.001,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT')
d=m; U=np.empty(len(F)*6,np.float32); d.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,3,2).astype(float); FF=np.empty(len(F)*3,np.int32); d.loops.foreach_get('vertex_index',FF); assert (FF.reshape(-1,3)==F).all()
face=(j['src'][F].mean(1)[:,2]>.70)&(L==3); big=np.where(face,2.6,np.where(L==4,.72,1.))[:,None,None]
R=512; edges=defaultdict(list); K=np.round(U*2e5).astype(np.int64)
for f in range(len(F)):
    for q in range(3): a,b=(F[f,q],*K[f,q]),(F[f,(q+1)%3],*K[f,(q+1)%3]); edges[min(a,b)+max(a,b)].append(f)
near=[[] for _ in F]
for e in edges.values():
    if len(e)==2 and (L[e[0]]==4)==(L[e[1]]==4) and face[e[0]]==face[e[1]]: near[e[0]].append(e[1]); near[e[1]].append(e[0])
bar=np.array([[1/3]*3,[.8,.1,.1],[.1,.8,.1],[.1,.1,.8],[.45,.45,.1],[.1,.45,.45],[.45,.1,.45]]); lay=np.full(len(F),-1); vs=[set(f) for f in F.tolist()]; cells=np.floor(np.concatenate([U.min(1),U.max(1)],1)*R).astype(int)
def inside(p,t): e1,e2=t[1]-t[0],t[2]-t[0]; D_=e1[0]*e2[1]-e1[1]*e2[0]; r=p-t[0]; u=(r[:,0]*e2[1]-r[:,1]*e2[0]); v=(e1[0]*r[:,1]-e1[1]*r[:,0]); u,v=(u/D_,v/D_) if abs(D_)>1e-14 else (u*0-1,v); return ((u>.02)&(v>.02)&(u+v<.98)).any()
todo=list(range(len(F))); k=0; isl=np.zeros(len(F),int); ni=0
while todo and k<12:
    grid=defaultdict(list); left=[]
    for s0 in todo:
        if lay[s0]!=-1: continue
        lay[s0]=k; isl[s0]=ni; line=deque([s0])
        while line:
            f=line.popleft(); x0,y0,x1,y1=cells[f]; seen={g for x in range(x0,x1+1) for y in range(y0,y1+1) for g in grid[x,y]}
            if any(not vs[f]&vs[g] and (inside(bar@U[f],U[g]) or inside(bar@U[g],U[f])) for g in seen): lay[f]=-2; left.append(f); continue
            [grid[x,y].append(f) for x in range(x0,x1+1) for y in range(y0,y1+1)]
            for g in near[f]:
                if lay[g]==-1: lay[g]=k; isl[g]=ni; line.append(g)
        ni+=1
    lay[left]=-1; todo=left; k+=1
print('layers',k,'islands',ni,'left',len(todo))
# each island apart from the rest, so that no two are taken for one, and the face larger
c=np.zeros((ni,2)); np.add.at(c,isl,U.mean(1)); c/=np.maximum(1,np.bincount(isl,minlength=ni))[:,None]; U=(U-c[isl][:,None])*big+c[isl][:,None]+np.stack([isl%40,isl//40],1)[:,None]*3.
d.uv_layers[0].data.foreach_set('uv',U.astype(np.float32).ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,margin=.0011); bpy.ops.object.mode_set(mode='OBJECT'); q=np.empty(len(F)*6,np.float32); d.uv_layers[0].data.foreach_get('uv',q); U=q.reshape(-1,3,2); a=0
print('islands really',len(np.unique(isl))); A=np.zeros((len(F0),3,2)); A[~H]=U*[.86,1]; q=P[F0[H]]; A[H]=np.stack([.875+.115*((q[...,0]*.75+q[...,2]-(-45))/75).clip(0,1),.01+.98*(q[...,1]/104).clip(0,1)],-1); np.savez(D+'/lay.npz',U=A)
