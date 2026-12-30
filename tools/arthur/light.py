"""A light Arthur: python light.py folder faces. The face, the crown and the brooch keep more of theirs."""
import bpy,sys,numpy as np
D,want=sys.argv[-2],int(sys.argv[-1]); d=np.load(D+'/heavy.npz'); V,F,C,col=d['V'],d['F'],d['C'],d['col']; bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new('lo'); m.vertices.add(len(V)); m.vertices.foreach_set('co',V.astype(np.float32).ravel()); m.loops.add(len(F)*3); m.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(0,len(F)*3,3,dtype=np.int32)); m.update(calc_edges=True); o=bpy.data.objects.new('lo',m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
x,y,z=V.T; red=np.zeros(len(V),bool); red[F[(col[:,0]>1.6*col[:,1])&(col[:,0]>1.6*col[:,2])].ravel()]=True
keep=np.full(len(V),.85); head=(z>.6)&~red; keep[head]=.8; keep[head&(z>.77)]=.72; keep[head&(y<-.13)&(z<.80)&(z>.62)]=.45; keep[(x<-.24)&(y<.12)&(z<.13)]=.97; keep[(x<-.2)&(z<.08)&(y<.1)]=.97
g=o.vertex_groups.new(name='thin'); [g.add(np.flatnonzero(keep==k).tolist(),float(k),'REPLACE') for k in np.unique(keep)]
k=o.modifiers.new('thin','DECIMATE'); k.ratio=want/len(F); k.vertex_group='thin'; k.vertex_group_factor=1; bpy.ops.object.modifier_apply(modifier='thin'); d=o.data
v=np.empty(len(d.vertices)*3,np.float32); d.vertices.foreach_get('co',v); f=np.empty(len(d.loops),np.int32); d.loops.foreach_get('vertex_index',f); np.savez(D+'/thin.npz',V=v.reshape(-1,3),F=f.reshape(-1,3)); print(len(d.vertices),len(d.polygons))
