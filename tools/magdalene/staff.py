"""Her staff made light, along +x with the crook ahead: python staff.py model.glb folder faces"""
import bpy,sys,numpy as np
src,D,want=sys.argv[-3],sys.argv[-2],int(sys.argv[-1]); N=1024
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); hi=[o for o in bpy.data.objects if o.type=='MESH'][0]; view=bpy.context.view_layer; view.objects.active=hi; hi.select_set(True); bpy.ops.object.transform_apply(); img=[i for i in bpy.data.images if i.size[0]>0][0]
lo=hi.copy(); lo.data=hi.data.copy(); bpy.context.collection.objects.link(lo); bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); view.objects.active=lo
while lo.data.uv_layers: lo.data.uv_layers.remove(lo.data.uv_layers[0])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
V=np.array([v.co for v in lo.data.vertices]); g=lo.vertex_groups.new(name='t'); a=np.flatnonzero(V[:,2]<.2); b=np.flatnonzero(V[:,2]>=.2); c=np.flatnonzero((V[:,2]>.62)&(abs(V[:,0]+.03)<.05)&(V[:,2]<.86)); g.add(a.tolist(),1.,'REPLACE'); g.add(b.tolist(),.5,'REPLACE'); g.add(c.tolist(),.3,'REPLACE')
m=lo.modifiers.new('t','DECIMATE'); m.ratio=want/len(lo.data.polygons); m.vertex_group='t'; bpy.ops.object.modifier_apply(modifier='t'); lo.vertex_groups.clear()
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.003,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT')
def mat(o,image,emit):
    k=bpy.data.materials.new('m'); k.use_nodes=True; t=k.node_tree; t.nodes.clear(); i=t.nodes.new('ShaderNodeTexImage'); i.image=image; O=t.nodes.new('ShaderNodeOutputMaterial'); o.data.materials.clear(); o.data.materials.append(k)
    if emit: e=t.nodes.new('ShaderNodeEmission'); t.links.new(i.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],O.inputs[0])
    else: t.nodes.active=i
mat(hi,img,True); new=bpy.data.images.new('paint',N,N); mat(lo,new,False); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=4; s.render.bake.margin=8; s.view_settings.view_transform='Standard'; hi.select_set(True); lo.select_set(True); view.objects.active=lo; bpy.ops.object.bake(type='EMIT',use_selected_to_active=True,cage_extrusion=.004,max_ray_distance=.012)
d=lo.data; V=np.array([v.co for v in d.vertices]); F=np.array([list(p.vertices) for p in d.polygons]); U=np.empty(len(d.loops)*2,np.float32); d.uv_layers[0].data.foreach_get('uv',U); new.filepath_raw=D+'/staff.png'; new.file_format='PNG'; new.save(); np.savez(D+'/staff.npz',V=V,F=F,U=U.reshape(-1,3,2)); print('staff',len(V),len(F),V.min(0).round(3),V.max(0).round(3))
