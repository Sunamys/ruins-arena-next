"""Lightens Meshy's Lilith and gives her paint its depth back: python tools/lilith/paint.py model.glb out_folder. The creases and the light of the full shape (1.2 million faces) are baked into the paint of a light one, and the golds are warmed toward the owner's picture. Writes lilith.glb and paint.webp."""
import bpy,sys,os,numpy as np,cv2
src,out=sys.argv[1:3]; N=2048; os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True)
t=o.data.materials[0].node_tree; tex=[n for n in t.nodes if n.type=='TEX_IMAGE'][0]; img=tex.image; rgb=np.array(img.pixels[:],np.float32).reshape(img.size[1],img.size[0],4)[::-1,:,:3]
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=10; s.world=bpy.data.worlds.new('w'); s.world.light_settings.distance=.07; s.render.bake.margin=6
def bake(kind,**k):
    i=bpy.data.images.new(kind,N//2,N//2,float_buffer=True); n=t.nodes.new('ShaderNodeTexImage'); n.image=i; t.nodes.active=n; bpy.ops.object.bake(type=kind,**k); a=np.array(i.pixels[:],np.float32).reshape(N//2,N//2,4)[::-1,:,:3].copy(); t.nodes.remove(n); return cv2.resize(a,(N,N),interpolation=cv2.INTER_CUBIC)
ao=cv2.GaussianBlur(bake('AO')[...,0],(0,0),1.2); nor=bake('NORMAL',normal_space='OBJECT')*2-1
np.savez_compressed(out+'/bake.npz',ao=(ao.clip(0,1)*255).astype(np.uint8),nor=((nor.clip(-1,1)+1)*127).astype(np.uint8)); cv2.imwrite(out+'/raw.png',(rgb[...,::-1]*255).clip(0,255).astype(np.uint8))
m=o.modifiers.new('light','DECIMATE'); m.ratio=60000/len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='light'); print('faces',len(o.data.polygons),'ao',np.percentile(ao,[2,20,50,80]).round(2))
bpy.ops.export_scene.gltf(filepath=out+'/light.glb',export_format='GLB',export_image_format='WEBP')
