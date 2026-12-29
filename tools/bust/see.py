"""Pictures of the whole head from any side: see.py name yaw yaw ... (add `bald` or `game`)."""
import bpy,numpy as np,sys,os; from shot import *
arg=sys.argv[1:]; bpy.ops.wm.read_factory_settings(use_empty=True); sc,l=setup((620,720)); W,H=688,1088
def tex(o,uv,img):
    m=o.data; L=m.uv_layers.new(); i=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',i); L.data.foreach_set('uv',uv[i].astype('f4').ravel()); nt=m.materials[0].node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(os.path.abspath(img)); nt.links.new(t.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
a=np.load('face.npz'); tex(mesh('face',a['v'],a['f'],(1,1,1)),a['uv'],'sheet.png')
k=np.load('neck.npz'); tex(mesh('neck',k['v'],k['f'],(1,1,1)),k['uv'],'sheet.png')
if 'bald' not in arg:
    h=np.load('hair.npz'); tex(mesh('hair',h['hv'],h['hf'],(1,1,1)),h['hu'],'hair.png'); c=np.load('crown.npz'); cu=c['cu']; tex(mesh('crown',c['cv'],c['cf'],(1,1,1)),np.stack([(181+cu[:,0]*178)/W,1-(674+4+(1-cu[:,1])*232)/914],1),'sheet.png'); mesh('gem',c['gv'],c['gf'],(.02,.05,.3))
views(sc,l,arg[0],[float(x) for x in arg[1:] if x.lstrip('-').isdigit()],c=(-.8,0,2.0),s=31)
