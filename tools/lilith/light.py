"""Third of three: python tools/lilith/light.py model.glb folder [faces]. A light mesh with a fresh layout for its paint, denser in the face and hands, onto which the paint of the full one is carried over. Writes lilith.glb. (Thinning the mesh with its old layout tore the paint along the seams.)"""
import bpy,sys,numpy as np
src,D=sys.argv[1:3]; want=int(sys.argv[3]) if len(sys.argv)>3 else 60000; N=3072
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); hi=[x for x in bpy.data.objects if x.type=='MESH'][0]; view=bpy.context.view_layer
lo=hi.copy(); lo.data=hi.data.copy(); bpy.context.collection.objects.link(lo); bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); view.objects.active=lo
while lo.data.uv_layers: lo.data.uv_layers.remove(lo.data.uv_layers[0])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
V=np.empty(len(lo.data.vertices)*3,np.float32); lo.data.vertices.foreach_get('co',V); V=V.reshape(-1,3); g=lo.vertex_groups.new(name='thin'); keep=np.ones(len(V)); x,y,z=abs(V[:,0]),V[:,1],V[:,2]; keep[(x<.07)&(y>.09)&(z>.15)&(z<.7)]=.5; keep[(x>.68) if x.max()>.6 else (((V[:,0]<-.27)|((V[:,0]>.09)&(y<-.1)))&(z>-.18)&(z<-.02))]=.8; keep[(z>.67)&(y<0)&(x<.12)]=.25   # braid, hands, face: the smaller, the more of it stays
[g.add(np.flatnonzero(keep==k).tolist(),float(k),'REPLACE') for k in np.unique(keep)]
m=lo.modifiers.new('thin','DECIMATE'); m.ratio=want/len(lo.data.polygons); m.vertex_group='thin'; m.vertex_group_factor=1; bpy.ops.object.modifier_apply(modifier='thin'); lo.vertex_groups.clear(); print('faces',len(lo.data.polygons))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.0012,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT'); lo.data.shade_smooth()
# Where one layer lies over another in the layout (a lock over her cheek, a plate over the next), each gets a place of its own, or their paint would mix.
from collections import deque,defaultdict
d=lo.data; L=np.empty(len(d.loops),np.int32); d.loops.foreach_get('vertex_index',L); F=L.reshape(-1,3); U=np.empty(len(L)*2,np.float32); d.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,3,2).astype(float); R=512; edges=defaultdict(list); K=np.round(U*2e5).astype(np.int64)
for f in range(len(F)):
    for q in range(3): a_,b_=(F[f,q],*K[f,q]),(F[f,(q+1)%3],*K[f,(q+1)%3]); edges[min(a_,b_)+max(a_,b_)].append(f)
near=[[] for _ in F]; [(near[e[0]].append(e[1]),near[e[1]].append(e[0])) for e in edges.values() if len(e)==2]; bar=np.array([[1/3]*3,[.8,.1,.1],[.1,.8,.1],[.1,.1,.8],[.45,.45,.1],[.1,.45,.45],[.45,.1,.45]]); lay=np.full(len(F),-1); verts=[set(f) for f in F.tolist()]; cells=np.floor(np.concatenate([U.min(1),U.max(1)],1)*R).astype(int)
def inside(p,t): e1,e2=t[1]-t[0],t[2]-t[0]; D_=e1[0]*e2[1]-e1[1]*e2[0]; r=p-t[0]; u=(r[:,0]*e2[1]-r[:,1]*e2[0]); v=(e1[0]*r[:,1]-e1[1]*r[:,0]); u,v=(u/D_,v/D_) if abs(D_)>1e-14 else (u*0-1,v); return ((u>.02)&(v>.02)&(u+v<.98)).any()
todo=list(range(len(F))); k=0
while todo and k<12: # one layer after another: each takes what it can without covering itself
    grid=defaultdict(list); left=[]
    for s0 in todo:
        if lay[s0]>=0: continue
        lay[s0]=k; line=deque([s0])
        while line:
            f=line.popleft(); x0,y0,x1,y1=cells[f]; seen={g for x in range(x0,x1+1) for y in range(y0,y1+1) for g in grid[x,y]}
            if any(not verts[f]&verts[g] and (inside(bar@U[f],U[g]) or inside(bar@U[g],U[f])) for g in seen): lay[f]=-2; left.append(f); continue
            [grid[x,y].append(f) for x in range(x0,x1+1) for y in range(y0,y1+1)]
            for g in near[f]:
                if lay[g]==-1: lay[g]=k; line.append(g)
    print('layer',k,(lay==k).sum()); lay[left]=-1; todo=left; k+=1
U[...,0]+=np.maximum(lay,0)[:,None]*1.5; d.uv_layers[0].data.foreach_set('uv',U.astype(np.float32).ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,margin=.0012); bpy.ops.object.mode_set(mode='OBJECT'); d.uv_layers[0].data.foreach_get('uv',(q:=np.empty(len(L)*2,np.float32))); print('layout',q.min().round(3),q.max().round(3))
def mat(o,name,image):
    k=bpy.data.materials.new(name); k.use_nodes=True; t=k.node_tree; t.nodes.clear(); i=t.nodes.new('ShaderNodeTexImage'); i.image=image; O=t.nodes.new('ShaderNodeOutputMaterial'); o.data.materials.clear(); o.data.materials.append(k); return k,t,i,O
k,t,i,O=mat(hi,'full',bpy.data.images.load(D+'/graded.png')); e=t.nodes.new('ShaderNodeEmission'); t.links.new(i.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],O.inputs[0])
new=bpy.data.images.new('paint',N,N); k,t,i,O=mat(lo,'lilith',new); t.nodes.active=i
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=4; s.render.bake.margin=8; hi.select_set(True); lo.select_set(True); view.objects.active=lo; bpy.ops.object.bake(type='EMIT',use_selected_to_active=True,cage_extrusion=.006,max_ray_distance=.02)
b=t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value=1; t.links.new(i.outputs[0],b.inputs['Base Color']); t.links.new(b.outputs[0],O.inputs[0]); new.pack()
bpy.data.objects.remove(hi); lo.name='Lilith'; lo.select_set(True); bpy.ops.export_scene.gltf(filepath=D+'/lilith.glb',export_format='GLB',export_image_format='WEBP',export_image_quality=88,use_selection=True)
