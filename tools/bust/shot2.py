import bpy,numpy as np,sys; from shot import *
bpy.ops.wm.read_factory_settings(use_empty=True); sc,l=setup()
def tex(o,uv,img):
    m=o.data; L=m.uv_layers.new(); i=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',i); L.data.foreach_set('uv',uv[i].astype('f4').ravel()); nt=o.data.materials[0].node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); nt.links.new(t.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
import os
d=np.load('head.npz'); v=d['v']; tex(mesh('h',v,d['f'],(1,1,1)),np.stack([(np.where(v[:,0]<1,np.sign(v[:,2])*np.maximum(np.abs(v[:,2]),6.3),v[:,2])+8.6)/17.2,(v[:,1]+10.6)/21.2],1),os.path.abspath('face.png'))
if os.path.exists('top.npz') and 'bald' not in sys.argv:
    d=np.load('top.npz'); tex(mesh('hair',d['hv'],d['hf'],(1,1,1)),d['hu'],os.path.abspath('hair.png')); mesh('crown',d['cv'],d['cf'],(.62,.40,.12)); mesh('gem',d['gv'],d['gf'],(.03,.08,.35))
views(sc,l,'h',c=(-.8,0,1.0),s=28)
