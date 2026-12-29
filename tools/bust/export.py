import bpy,numpy as np,zlib,base64,json; from shot import mesh
bpy.ops.wm.read_factory_settings(use_empty=True)
def slim(o,ratio,keep=None):
    if keep is not None: g=o.vertex_groups.new(name='k'); [g.add([int(i)],float(w),'REPLACE') for i,w in enumerate(keep) if w>0]
    m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio
    if keep is not None: m.vertex_group='k'; m.vertex_group_factor=1.0; m.invert_vertex_group=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v=np.zeros(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',v); f=np.zeros(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('vertices',f); v=v.reshape(-1,3); return np.stack([v[:,0],v[:,2],-v[:,1]],1),f.reshape(-1,3)
def tidy(v,f): u,i=np.unique(f,return_inverse=True); return v[u],i.reshape(-1,3)
d=np.load('head.npz'); v,f=d['v'],d['f']; c=v[f].mean(1); f=f[~((c[:,1]>7.2)|((c[:,0]<-3.6)&(c[:,1]>-3)))]; v,f=tidy(v,f)
az=np.abs(v[:,2]); near=(v[:,0]>3.6)*(np.exp(-((az-3)/1.9)**2-((v[:,1]-.4)/1.2)**2)+.7*np.exp(-(az/2.6)**2-((v[:,1]+5.4)/1.1)**2)+.7*np.exp(-(az/1.9)**2-((v[:,1]+2.8)/1.3)**2)); hv,hf=slim(mesh('h',v,f),9000/len(f),near.clip(0,1)*.9)
p=hv[hf]; hf=hf if np.einsum('ij,ij->',np.cross(p[:,0],p[:,1]),p[:,2])>0 else hf[:,::-1]
t=np.load('top.npz'); cv,cf=slim(mesh('c',t['cv'],t['cf']),5600/len(t['cf']))
from scipy.spatial import cKDTree
ao=d['ao'][cKDTree(d['v']).query(hv)[1]]; az=np.abs(hv[:,2]); ear=(az>6.5)&(hv[:,0]<.4)&(hv[:,1]>-3)&(hv[:,1]<2.7); shade=np.where(ear,np.clip((.8-ao)*255*2.4,0,255),0)
blob=b''; head={}
def add(k,a,ty): global blob; a=np.ascontiguousarray(a.astype(ty)); blob+=b'\0'*(-len(blob)%4); head[k]=[len(blob),a.size,ty]; blob+=a.tobytes()
q=lambda v:np.round(v*2000)
for k,vv,ff in (('face',hv,hf),('hair',t['hv'],t['hf']),('crown',cv,cf),('gem',t['gv'],t['gf'])): add(k+'V',q(vv),'<i2'); add(k+'F',ff,'<u2'); print(k,len(vv),len(ff))
add('faceS',shade,'<i2'); add('hairU',np.round(t['hu']*4000),'<i2')
z=zlib.compress(blob,9); from PIL import Image
im=Image.open('face.png'); im.save('face.webp',quality=86,method=6); Image.open('hair.png').resize((256,256),Image.LANCZOS).save('hair.webp',quality=82,method=6); b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../src/bust.ts'),'w').write("/** Arthur's head, sculpted in Blender by the scripts in `tools/bust` after the owner's picture: the shapes packed small, and two paintings, his face and the strands of his hair. Made by a script; do not edit. */\nexport const PARTS = "+json.dumps(head)+" as unknown as Record<string, [at: number, n: number, kind: string]>;\nexport const SHAPES = '"+base64.b64encode(z).decode()+"';\nexport const FACE = 'data:image/webp;base64,"+b('face.webp')+"', HAIR = 'data:image/webp;base64,"+b('hair.webp')+"';\n"); print(len(z),len(b('face.webp')),len(b('hair.webp')))
