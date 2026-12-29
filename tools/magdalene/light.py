import bpy,sys,numpy as np
D,want,N=sys.argv[-3],int(sys.argv[-2]),int(sys.argv[-1]); d=np.load(D+'/red.npz'); V,F,U,A=d['V'],d['F'],d['U'],d['A']; lab=np.load(D+'/lab0.npy')
bpy.ops.wm.read_factory_settings(use_empty=True); view=bpy.context.view_layer
def mesh(name,V,F,U=None):
    m=bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co',V.astype(np.float32).ravel()); m.loops.add(len(F)*3); m.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(0,len(F)*3,3,dtype=np.int32)); m.update(calc_edges=True); 
    if U is not None: m.uv_layers.new(name='uv'); m.uv_layers[0].data.foreach_set('uv',U.astype(np.float32).ravel())
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); m.shade_smooth(); return o
hi=mesh('hi',V,F,U); lo=mesh('lo',V,F); bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); view.objects.active=lo
x,y,z=V.T; keep=np.full(len(V),.85); hv=np.zeros(len(V),bool); hv[F[lab==4].ravel()]=True; sv=np.zeros(len(V),bool); sv[F[lab==3].ravel()]=True
keep[hv]=.7; keep[(z<.13)&(z>-.12)&(((x<-.25)&(y<.05))|((x>.17)&(y<-.12)))]=.4; keep[sv&(z>.68)&(x<0.05)&(y<0)]=.14
g=lo.vertex_groups.new(name='thin'); [g.add(np.flatnonzero(keep==k).tolist(),float(k),'REPLACE') for k in np.unique(keep)]
m=lo.modifiers.new('thin','DECIMATE'); m.ratio=want/len(F); m.vertex_group='thin'; m.vertex_group_factor=1; bpy.ops.object.modifier_apply(modifier='thin'); lo.vertex_groups.clear(); d=lo.data; print('faces',len(d.polygons),flush=True)
v=np.empty(len(d.vertices)*3,np.float32); d.vertices.foreach_get('co',v); f=np.empty(len(d.loops),np.int32); d.loops.foreach_get('vertex_index',f); np.savez(D+'/thin.npz',V=v.reshape(-1,3),F=f.reshape(-1,3))
