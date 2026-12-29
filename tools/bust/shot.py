import bpy,sys,math,numpy as np
from mathutils import Vector
def setup(size=(560,640)):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=10; sc.cycles.use_denoising=False; sc.render.resolution_x,sc.render.resolution_y=size; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.46,.55,1)
    l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=2.6; l.data.angle=.1; l.rotation_euler=(.75,.1,-.0); sc.collection.objects.link(l); return sc,l
def views(sc,l,name,yaws=(0,38,90),c=(0,0,0),s=25,pitch=0):
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); cam.data.lens=85; sc.collection.objects.link(cam); sc.camera=cam
    for i,a in enumerate(yaws):
        a=math.radians(a); p=math.radians(pitch); d=Vector((math.cos(a)*math.cos(p),math.sin(a)*math.cos(p),math.sin(p))); cam.location=Vector(c)+d*s*2.6; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
        sun=Vector((math.cos(a+.8),math.sin(a+.8),.9)); l.rotation_euler=(-sun).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{name}{i}.png'; bpy.ops.render.render(write_still=True)
def mesh(name,v,f,col=None):
    m=bpy.data.meshes.new(name); m.from_pydata([(a,-c,b) for a,b,c in v.tolist()],[],f.tolist()); m.update(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o)
    if col: 
        q=bpy.data.materials.new(name); q.use_nodes=True; b=q.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=.75; m.materials.append(q)
    return o
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); sc,l=setup(); d=np.load('head.npz'); mesh('h',d['v'],d['f'],(.72,.6,.52)); views(sc,l,'h')
