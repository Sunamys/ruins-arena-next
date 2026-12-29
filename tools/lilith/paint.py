"""First of three (paint, grade, light) that make lilith.glb from what Meshy sent: python tools/lilith/paint.py model.glb folder. Bakes the creases and the light of the full shape (1.2 million faces)."""
import bpy,sys,os,numpy as np,cv2
src,out=sys.argv[1:3]; N=2048; os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True)
t=o.data.materials[0].node_tree; tex=[n for n in t.nodes if n.type=='TEX_IMAGE'][0]; img=tex.image; rgb=np.array(img.pixels[:],np.float32).reshape(img.size[1],img.size[0],4)[::-1,:,:3]
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=10; s.world=bpy.data.worlds.new('w'); s.world.light_settings.distance=.07; s.render.bake.margin=6
def bake(kind,**k):
    i=bpy.data.images.new(kind,N//2,N//2,float_buffer=True); n=t.nodes.new('ShaderNodeTexImage'); n.image=i; t.nodes.active=n; bpy.ops.object.bake(type=kind,**k); a=np.array(i.pixels[:],np.float32).reshape(N//2,N//2,4)[::-1,:,:3].copy(); t.nodes.remove(n); return cv2.resize(a,(N,N),interpolation=cv2.INTER_CUBIC)
ao=cv2.GaussianBlur(bake('AO')[...,0],(0,0),1.2); nor=bake('NORMAL',normal_space='OBJECT')*2-1
np.savez_compressed(out+'/bake.npz',ao=(ao.clip(0,1)*255).astype(np.uint8),nor=((nor.clip(-1,1)+1)*127).astype(np.uint8)); cv2.imwrite(out+'/raw.png',(rgb[...,::-1]*255).clip(0,255).astype(np.uint8))
# which spots of the paint are on her head and neck
d=o.data; V=np.empty(len(d.vertices)*3,np.float32); d.vertices.foreach_get('co',V); V=V.reshape(-1,3); L=np.empty(len(d.loops),np.int32); d.loops.foreach_get('vertex_index',L); U=np.empty(len(d.loops)*2,np.float32); d.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,3,2); U[...,1]=1-U[...,1]; C=V[L.reshape(-1,3)].mean(1)
head=(C[:,2]>.655)&(np.hypot(C[:,0],C[:,1]*.8)<.27); m=np.zeros((N,N),np.uint8); [cv2.fillConvexPoly(m,t,255) for t in np.round(U[head]*N).astype(np.int32)]; cv2.imwrite(out+'/head.png',cv2.dilate(m,np.ones((3,3))))
