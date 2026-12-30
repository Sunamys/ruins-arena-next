"""Reads the owner's Arthur, joins doubled points and takes the color of every face."""
import bpy,sys,numpy as np
D=sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=D+'/new.glb'); o=[o for o in bpy.data.objects if o.type=='MESH'][0]; m=o.data
V=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',V); V=V.reshape(-1,3); R=np.array(o.matrix_world); V=V@R[:3,:3].T+R[:3,3]
F=np.empty(len(m.loops),np.int32); m.loops.foreach_get('vertex_index',F); U=np.empty(len(m.loops)*2,np.float32); m.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,3,2)
i=[i for i in bpy.data.images if i.size[0]>0][0]; a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a); A=a.reshape(i.size[1],i.size[0],4)[...,:3]
_,ix,inv=np.unique(np.round(V*2e5).astype(int),axis=0,return_index=True,return_inverse=True); V=V[ix].astype(float); F=inv.ravel()[F].reshape(-1,3); N=A.shape[0]
def at(u): return A[np.clip((u[:,1]*N).astype(int),0,N-1),np.clip((u[:,0]*N).astype(int),0,N-1)]
c=U.mean(1); col=np.mean([at(c)]+[at(.6*c+.4*U[:,k]) for k in range(3)],0); C=V[F].mean(1); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-15
np.savez(D+'/heavy.npz',V=V,F=F,U=U,A=(A*255).round().astype(np.uint8),C=C,N=n.astype(np.float32),col=col.astype(np.float32)); print(len(V),len(F),C.min(0),C.max(0))
