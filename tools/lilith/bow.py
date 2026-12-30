"""Lilith's bow, from the owner's picture (bow.webp; bow_nostring.webp is what Meshy was given, since the game draws the string): Meshy made it (task 01a2c62a-f9d3-7569-932b-b032147cc927, 20 credits), and this fits and packs it into src/bow.ts.
  python tools/lilith/bow.py model.glb     makes parts/bow.npz and parts/bow.webp from the model, with Blender: the good side on both sides, and lighter
  python tools/lilith/bow.py               packs those (numpy, scipy, pillow)
Its tips stand where the loosed string is (x = 9), its grip where her fist is (x = 20): TALL sets how big it is."""
import sys,os,io,json,zlib,base64,numpy as np; from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/parts'; TALL,FAT=70.,1.2; WANT=2600
if len(sys.argv)>1:
    import bpy,bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1]); o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply()
    img=[i for i in bpy.data.images if i.size[0]>0][0]; img.filepath_raw='/tmp/bow_paint.png'; img.file_format='PNG'; img.save()
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(0,0,0),plane_no=(0,1,0),clear_outer=True); b.to_mesh(o.data); b.free()
    m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,WANT/2/sum(len(p.vertices)-2 for p in o.data.polygons)); bpy.ops.object.modifier_apply(modifier='d'); t=o.modifiers.new('t','TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t'); d=o.data
    V=np.array([v.co for v in d.vertices]); F=np.array([list(p.vertices) for p in d.polygons]); U=np.empty(len(d.loops)*2,np.float32); d.uv_layers[0].data.foreach_get('uv',U); V[abs(V[:,1])<2e-4,1]=0; np.savez_compressed(D+'/bow.npz',V=V,F=F,U=U.reshape(-1,3,2)); Image.open('/tmp/bow_paint.png').convert('RGB').resize((1024,1024),Image.LANCZOS).save(D+'/bow.webp',quality=94); print('half',len(V),len(F))
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import breadth_first_order,connected_components
s=np.load(D+'/bow.npz'); V,F,U=s['V'],s['F'],s['U']; key,j=np.unique(np.column_stack([F.ravel(),np.round(U.reshape(-1,2)*32000)]),axis=0,return_inverse=True); P=V[key[:,0].astype(int)]; u=key[:,1:]/32000; f=j.reshape(-1,3)
grip=abs(P[:,2])<.02; at=(P[grip,0].min()+P[grip,0].max())/2; tip=P[abs(P[:,2])>.47,0].mean(); deep=11/(at-tip); print('grip',at.round(4),'tip',tip.round(4),'across',round(deep,1),'tall',TALL)
Q=np.stack([20+(P[:,0]-at)*deep,P[:,2]*TALL,-1.5+P[:,1]*TALL*FAT],1); n=len(Q); R=Q.copy(); R[:,2]=-3-Q[:,2]; Q=np.vstack([Q,R]); u=np.vstack([u,u]); f=np.vstack([f,f[:,::-1]+n]); a,b,c=Q[f[:,0]],Q[f[:,1]],Q[f[:,2]]
if np.einsum('ij,ij->i',a,np.cross(b,c)).sum()<0: f=f[:,::-1]
blob=b''; head={}
def put(k,b,n): global blob; head[k]=[len(blob),n]; blob+=b
def planes(a): a=np.asarray(a).astype(np.uint16); return (a&255).astype(np.uint8).tobytes()+(a>>8).astype(np.uint8).tobytes()
def steps(a): a=np.asarray(a).astype(np.int64); a=np.diff(a,axis=0,prepend=np.zeros((1,a.shape[1]),np.int64)); z=np.where(a<0,-2*a-1,2*a); assert z.max()<65536; return b''.join(planes(z[:,i]) for i in range(a.shape[1]))
def order(f): # neighbors after neighbors, as in pack.py
    e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1); t=np.tile(np.arange(len(f)),3); o=np.lexsort((e[:,1],e[:,0])); same=(e[o[1:]]==e[o[:-1]]).all(1); a,b=t[o[1:]][same],t[o[:-1]][same]; g=coo_matrix((np.ones(len(a)),(a,b)),(len(f),)*2).tocsr(); lab=connected_components(g,directed=False)[1]; F=[]
    for c in np.unique(lab): F+=breadth_first_order(g,np.flatnonzero(lab==c)[0],directed=False,return_predecessors=False).tolist()
    f=f[F]; seen={}; new=np.array([seen.setdefault(int(v),len(seen)) for v in f.ravel()]); high=np.maximum.accumulate(np.r_[-1,new[:-1]])+1; return high-new,np.array(list(seen))
c,keep=order(f); put('bowF',planes(c),len(c)); put('bowV',steps(np.round(Q[keep]*250)),len(keep)); put('bowU',steps(np.round(u[keep]*32000)),len(keep)); print('bow',len(keep),'points',len(f),'faces',Q.min(0).round(1),Q.max(0).round(1))
# Its ivory is cooled like her armor's (COOL in pack.py), for the sun over the henge is golden; the moons, the wood and the leather, which have more color, stay.
A=np.asarray(Image.open(D+'/bow.webp').convert('RGB'),np.float32)/255; top=A.max(2,keepdims=True); sat=1-A.min(2,keepdims=True)/(top+1e-6); t=np.clip((sat-.36)/.24,0,1); pale=(1-t*t*(3-2*t))*np.clip((top-.45)/.25,0,1); lum=A@np.array([.3,.59,.11],np.float32)[:,None]; C=lum+(A-lum)*(1-.15*pale); C*=1+pale*(np.array([1.07,1.06,1.05])-1)
i=io.BytesIO(); Image.fromarray((C.clip(0,1)*255).round().astype('u1')).save(i,'webp',quality=80,method=6); a=base64.b64encode(i.getvalue()).decode(); z=base64.b64encode(zlib.compress(blob,9)).decode()
open(H+'/../../src/bow.ts','w').write("/** Lilith's bow, from the owner's picture, made by Meshy and fitted by `tools/lilith/bow.py`. Made by a script; do not edit. */\nexport const CUT = "+json.dumps(head)+" as unknown as Record<string, [at: number, n: number]>;\nexport const SEWN = '"+z+"';\nexport const PAINT = 'data:image/webp;base64,"+a+"';\n"); print('packed',len(z),len(a))
