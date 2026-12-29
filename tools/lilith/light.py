"""Third of three: python tools/lilith/light.py model.glb folder [faces]. A light mesh with a fresh layout for its paint, denser in the face, onto which the paint of the full one is carried over. Writes lilith.glb. (Thinning the mesh with its old layout tore the paint along the seams.)"""
import bpy,sys,numpy as np
src,D=sys.argv[1:3]; want=int(sys.argv[3]) if len(sys.argv)>3 else 60000; N=3072
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); hi=[x for x in bpy.data.objects if x.type=='MESH'][0]; view=bpy.context.view_layer
lo=hi.copy(); lo.data=hi.data.copy(); bpy.context.collection.objects.link(lo); bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); view.objects.active=lo
while lo.data.uv_layers: lo.data.uv_layers.remove(lo.data.uv_layers[0])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
V=np.empty(len(lo.data.vertices)*3,np.float32); lo.data.vertices.foreach_get('co',V); V=V.reshape(-1,3); g=lo.vertex_groups.new(name='thin'); face=(V[:,2]>.67)&(V[:,1]<.0)&(abs(V[:,0])<.12); g.add(np.flatnonzero(~face).tolist(),1,'REPLACE'); g.add(np.flatnonzero(face).tolist(),.25,'REPLACE')
m=lo.modifiers.new('thin','DECIMATE'); m.ratio=want/len(lo.data.polygons); m.vertex_group='thin'; m.vertex_group_factor=1; bpy.ops.object.modifier_apply(modifier='thin'); lo.vertex_groups.clear(); print('faces',len(lo.data.polygons))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25,island_margin=.0012,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT'); lo.data.shade_smooth()
def mat(o,name,image):
    k=bpy.data.materials.new(name); k.use_nodes=True; t=k.node_tree; t.nodes.clear(); i=t.nodes.new('ShaderNodeTexImage'); i.image=image; O=t.nodes.new('ShaderNodeOutputMaterial'); o.data.materials.clear(); o.data.materials.append(k); return k,t,i,O
k,t,i,O=mat(hi,'full',bpy.data.images.load(D+'/graded.png')); e=t.nodes.new('ShaderNodeEmission'); t.links.new(i.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],O.inputs[0])
new=bpy.data.images.new('paint',N,N); k,t,i,O=mat(lo,'lilith',new); t.nodes.active=i
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=4; s.render.bake.margin=8; hi.select_set(True); lo.select_set(True); view.objects.active=lo; bpy.ops.object.bake(type='EMIT',use_selected_to_active=True,cage_extrusion=.006,max_ray_distance=.02)
b=t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value=1; t.links.new(i.outputs[0],b.inputs['Base Color']); t.links.new(b.outputs[0],O.inputs[0]); new.pack()
bpy.data.objects.remove(hi); lo.name='Lilith'; lo.select_set(True); bpy.ops.export_scene.gltf(filepath=D+'/lilith.glb',export_format='GLB',export_image_format='WEBP',export_image_quality=88,use_selection=True)
