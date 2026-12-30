"""Pictures any part from chosen sides, with its paint: python see.py out.png part.npz picture.png [yaw ...]"""
import bpy,sys,math,numpy as np; from mathutils import Vector
from PIL import Image
def render(items,out,yaws=(0,),pitch=5,size=(700,1000),centre=None,span=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; allv=np.concatenate([i[0] for i in items]); lo,hi=allv.min(0),allv.max(0); mid=(lo+hi)/2 if centre is None else np.array(centre); span=span or max(hi-lo)*1.06
    for v,f,uv,pic in items:
        me=bpy.data.meshes.new('m'); me.from_pydata([(x,-z,y) for x,y,z in v.tolist()],[],f.tolist()); o=bpy.data.objects.new('m',me); sc.collection.objects.link(o); me.shade_smooth(); __import__("bmesh"); bm=__import__("bmesh").new(); bm.from_mesh(me); 0; m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=.9; b.inputs['Specular IOR Level'].default_value=.1
        if pic: l=me.uv_layers.new(); l.data.foreach_set('uv',uv[f.ravel()].ravel().astype('f4')); t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(pic,check_existing=True); m.node_tree.links.new(t.outputs[0],b.inputs[0])
        me.materials.append(m)
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
    s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=2; s.rotation_euler=(.7,.3,.6); sc.collection.objects.link(s); c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c; c.data.type='ORTHO'; c.data.ortho_scale=span; c.data.clip_end=9999
    sc.render.engine='CYCLES'; sc.cycles.samples=12; sc.cycles.use_denoising=False; sc.view_settings.view_transform='Standard'; sc.render.resolution_x,sc.render.resolution_y=size; ims=[]
    for y in yaws:
        # yaw 0 looks at his face; 90 at his left side
        a=math.radians(y); p=math.radians(pitch); d=Vector((math.cos(a)*math.cos(p),math.sin(a)*math.cos(p),math.sin(p))); at=Vector((mid[0],-mid[2],mid[1])); c.location=at+d*500; c.rotation_euler=d.to_track_quat('Z','Y').to_euler(); sc.render.filepath=__import__('os').getcwd()+'/'+str(__import__('os').getpid())+'_see.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open(str(__import__('os').getpid())+'_see.png').convert('RGB'))
    W=Image.new('RGB',(sum(i.width for i in ims),ims[0].height)); x=0
    for i in ims: W.paste(i,(x,0)); x+=i.width
    W.save(out)
if __name__=='__main__': d=np.load(sys.argv[2]); render([(d['v'],d['f'],d['uv'],sys.argv[3])],sys.argv[1],[float(q) for q in sys.argv[4:]] or [90])
