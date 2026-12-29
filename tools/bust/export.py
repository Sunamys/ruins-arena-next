"""Slims every part in Blender and packs the head into src/bust.ts."""
import bpy,numpy as np,zlib,base64,json,os,sys; from shot import mesh; from scipy.spatial import cKDTree; from where import C,RX,RZ,base; from PIL import Image
bpy.ops.wm.read_factory_settings(use_empty=True)
def slim(v,f,ratio,keep=None):
    o=mesh('o',v,f); m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio
    if keep is not None: g=o.vertex_groups.new(name='k'); [g.add([int(i)],float(w),'REPLACE') for i,w in enumerate(keep) if w>0]; m.vertex_group='k'; m.vertex_group_factor=1.0; m.invert_vertex_group=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v=np.zeros(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',v); f=np.zeros(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('vertices',f); v=v.reshape(-1,3); return np.stack([v[:,0],v[:,2],-v[:,1]],1),f.reshape(-1,3)
def tidy(v,f): u,i=np.unique(f,return_inverse=True); return v[u],i.reshape(-1,3)
def outside(v,f): p=(v-v.mean(0))[f]; return f if np.einsum('ij,ij->',np.cross(p[:,0],p[:,1]),p[:,2])>0 else f[:,::-1]
d=np.load('face.npz'); V,Fa,UV,kind=d['v'],d['f'],d['uv'],d['kind']; n0=int((kind==0).sum()); ne=(len(V)-n0)//2
# the skull itself: what the crown and the hair hide is left out
f=Fa[(Fa<n0).all(1)]; c=V[:n0][f].mean(1); f=f[~((c[:,1]>7.4)|((c[:,0]<-4.2)&(c[:,1]>-2.6)))]; u,i=np.unique(f,return_inverse=True); hv,hf,hu=V[u],i.reshape(-1,3),UV[u]
f=Fa[((Fa>=n0)&(Fa<n0+ne)).all(1)]-n0; e0=V[n0:n0+ne]; ev,ef=slim(e0,f,1500/len(f)); ef=outside(ev,ef); eu=UV[n0:n0+ne][cKDTree(e0).query(ev)[1]]
from hidden import trim
MID=-2.3; nk=dict(np.load('neck.npz')); nv,nf,nu=nk['v'].astype(float),outside(nk['v'],nk['f']),nk['uv']; skull=(hv,outside(hv,hf)); full=(nv.copy(),nf)
c=nv[nf].mean(1); nf=nf[(np.hypot(c[:,0]-MID,c[:,2])<9.5)|(c[:,1]>-10)]
up=np.clip((nv[:,1]+16.3)/8.04,-.5,1.1); r=np.hypot((nv[:,0]-MID)/(5.95+.95*up),nv[:,2]/(6.7+.95*up)); low=np.clip((-6-nv[:,1])/2,0,1); s=1+(np.minimum(1,1/np.maximum(r,1e-6))-1)*low; nv[:,0]=MID+(nv[:,0]-MID)*s; nv[:,2]*=s   # the shoulders are under his clothes: the skin follows the inside of the collar
nv,nf,nu=trim(nv,nf,nu,skull,.12); hv,hf,hu=trim(hv,hf,hu,full,.08); print('neck and face where they show',len(nf),len(hf)); nk=dict(v=nv,f=nf,uv=nu)
fv=np.vstack([hv,ev,ev*[1,1,-1]]); ff=np.vstack([hf,ef+len(hv),ef[:,::-1]+len(hv)+len(ev)]); fu=np.vstack([hu,eu,eu])
t=np.load('crown.npz'); cv,cf=slim(t['cv'],t['cf'],8800/len(t['cf'])); cf=cf if np.einsum('ij,ij->',np.cross(cv[cf][:,0],cv[cf][:,1]),cv[cf][:,2])>0 else cf[:,::-1]; cu=t['cu'][cKDTree(t['cv']).query(cv)[1]]; cu=np.stack([(181+cu[:,0]*178)/688,1-(674+4+(1-cu[:,1])*232)/914],1)
h=np.load('hair.npz'); blob=b''; head={}
def add(k,a,ty): global blob; a=np.ascontiguousarray(np.asarray(a).astype(ty)); blob+=b'\0'*(-len(blob)%4); head[k]=[len(blob),a.size,ty]; blob+=a.tobytes()
q=lambda v:np.round(np.asarray(v)*1500)
for k,vv,g,u in (('face',fv,ff,fu),('hair',h['hv'],h['hf'],h['hu']),('crown',cv,cf,cu),('gem',t['gv'],t['gf'],None),('neck',nk['v'],nk['f'],nk['uv'])):
    assert len(vv)<65536; assert np.abs(vv).max()<21.8; add(k+'V',q(vv),'<i2'); add(k+'F',g,'<u2'); u is not None and add(k+'U',np.round(u*8000),'<i2'); print(k,len(vv),len(g))
add('hairW',np.round(h['hw']*8000),'<i2'); z=zlib.compress(blob,9)
Image.open('sheet.png').save('sheet.webp',quality=86,method=6); Image.open('hair.png').save('hair.webp',quality=80,method=6); b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
to=os.environ.get('BUST') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/bust.ts')
open(to,'w').write("/** Arthur's head, sculpted in Blender by the scripts in `tools/bust` after the owner's picture: the shapes packed small, and two paintings, one with his face, an ear and the gold of his crown, one with his hair. Made by a script; do not edit. */\nexport const PARTS = "+json.dumps(head)+" as unknown as Record<string, [at: number, n: number, kind: string]>;\nexport const SHAPES = '"+base64.b64encode(z).decode()+"';\nexport const FACE = 'data:image/webp;base64,"+b('sheet.webp')+"', HAIR = 'data:image/webp;base64,"+b('hair.webp')+"';\n"); print('packed',len(z),len(b('sheet.webp')),len(b('hair.webp')))
