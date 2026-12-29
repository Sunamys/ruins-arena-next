import bpy,sys,math,mathutils,numpy as np
a=sys.argv[sys.argv.index('--')+1:]; src,out=a[:2]; shots=[s.split(',') for s in a[2:]]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o=[x for x in bpy.data.objects if x.type=='MESH']
for x in o:
    m=x.data; print(x.name,len(m.vertices),len(m.polygons),[i.name for i in m.uv_layers],[(i.name,tuple(i.size)) for i in bpy.data.images]); c=np.array([x.matrix_world@v.co for v in m.vertices]); print('box',c.min(0).round(3),c.max(0).round(3))
    for mat in m.materials: # her paint alone, without any light
        t=mat.node_tree; img=[n for n in t.nodes if n.type=='TEX_IMAGE'][0]; e=t.nodes.new('ShaderNodeEmission'); t.links.new(img.outputs[0],e.inputs[0]); O=[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0]; t.links.new(e.outputs[0],O.inputs[0])
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.74,.68,1)
s.render.engine='CYCLES'; s.cycles.samples=6; s.cycles.device='CPU'; s.view_settings.view_transform='Standard'
cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cam=bpy.data.objects.new('c',cd); s.collection.objects.link(cam); s.camera=cam
for i,(yaw,z,span,W,H) in enumerate(shots):
    y=math.radians(float(yaw)); cd.ortho_scale=float(span); s.render.resolution_x=int(W); s.render.resolution_y=int(H); d=mathutils.Vector((math.sin(y),-math.cos(y),0)); cam.location=mathutils.Vector((0,0,float(z)))+d*5; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); s.render.filepath=f'{out}{i}.png'; bpy.ops.render.render(write_still=True)
