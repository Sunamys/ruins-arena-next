# reads the models, joins doubled points, samples the paints at each corner
import bpy,sys,numpy as np
D,O=sys.argv[-2:]
def get(f):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); o=[o for o in bpy.data.objects if o.type=='MESH'][0]; m=o.data
    V=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',V); V=V.reshape(-1,3); R=np.array(o.matrix_world); V=V@R[:3,:3].T+R[:3,3]
    F=np.empty(len(m.loops),np.int32); m.loops.foreach_get('vertex_index',F); U=np.empty(len(m.loops)*2,np.float32); m.uv_layers[0].data.foreach_get('uv',U)
    i=[i for i in bpy.data.images if i.size[0]>0][0]; a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a); print(f,i.name,i.size[:],i.colorspace_settings.name)
    return V.astype(float),F.reshape(-1,3),U.reshape(-1,3,2).astype(float),a.reshape(i.size[1],i.size[0],4)[...,:3]
r=get(D+'/red.glb'); out={}
q,ix,inv=np.unique(np.round(r[0]*2e5).astype(int),axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); V=r[0][ix]; F=inv[r[1]]
np.savez(O+'/red.npz',V=V,F=F,U=r[2],A=(r[3]*255).round().astype(np.uint8)); print(len(V),len(F))
for n in ('white','blue'):
    w=get(f'{D}/{n}.glb'); print(n,'same points',w[0].shape==r[0].shape and abs(w[0]-r[0]).max(),'same faces',w[1].shape==r[1].shape and (w[1]==r[1]).all()); np.savez(f'{O}/{n}.npz',V=w[0],F=w[1],U=w[2],A=(w[3]*255).round().astype(np.uint8))
