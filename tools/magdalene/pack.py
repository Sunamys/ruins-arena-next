"""python tools/magdalene/pack.py tools/magdalene/parts: packs Mary (joined.npz, lay.npz, paint.webp), her hands (h/hands.npz, h/hands.webp) and her staff (staff.npz, staff.webp) small into src/oracle.ts, the way tools/lilith/pack.py does."""
import numpy as np,zlib,base64,json,os,io,sys; from PIL import Image,ImageDraw,ImageFilter
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import breadth_first_order,connected_components
D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); blob=b''; head={}; ease=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def put(k,b,n): global blob; head[k]=[len(blob),n]; blob+=b
def planes(a): a=np.asarray(a).astype(np.uint16); return (a&255).astype(np.uint8).tobytes()+(a>>8).astype(np.uint8).tobytes()
def steps(a): a=np.asarray(a).astype(np.int64); a=np.diff(a,axis=0,prepend=np.zeros((1,a.shape[1]),np.int64)); z=np.where(a<0,-2*a-1,2*a); assert z.max()<65536; return b''.join(planes(z[:,i]) for i in range(a.shape[1]))
def order(f): # neighbors after neighbors
    e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1); t=np.tile(np.arange(len(f)),3); o=np.lexsort((e[:,1],e[:,0])); same=(e[o[1:]]==e[o[:-1]]).all(1); a,b=t[o[1:]][same],t[o[:-1]][same]; g=coo_matrix((np.ones(len(a)),(a,b)),(len(f),)*2).tocsr(); lab=connected_components(g,directed=False)[1]; F=[]
    for c in np.unique(lab): F+=breadth_first_order(g,np.flatnonzero(lab==c)[0],directed=False,return_predecessors=False).tolist()
    f=f[F]; seen={}; new=np.array([seen.setdefault(int(v),len(seen)) for v in f.ravel()]); high=np.maximum.accumulate(np.r_[-1,new[:-1]])+1; return high-new,np.array(list(seen))
def add(k,v,f,u,w=None,scale=250):
    key,j=np.unique(np.column_stack([f.ravel(),np.round(u.reshape(-1,2)*32000)]),axis=0,return_inverse=True); at=key[:,0].astype(int); v,u,f=v[at],key[:,1:],j.reshape(-1,3); c,keep=order(f); assert len(keep)<65536; put(k+'F',planes(c),len(c)); put(k+'V',steps(np.round(v[keep]*scale)),len(keep)); put(k+'U',steps(u[keep]),len(keep)); print(k,len(keep),'points',len(f),'faces')
    if w is not None: w=w[at][keep]; o=np.argsort(-w,1)[:,:4]; q=np.take_along_axis(w,o,1); q=np.round(q/q.sum(1)[:,None]*255); q[:,0]+=255-q.sum(1); o=np.where(q>0,o,0); put(k+'B',b''.join(o[:,i].astype(np.uint8).tobytes() for i in range(4)),len(keep)); put(k+'W',b''.join(q[:,i].astype(np.uint8).tobytes() for i in range(4)),len(keep))
d=np.load(D+'/joined.npz'); U=np.load(D+'/lay.npz')['U']; W=d['W'].astype(float)
# Her robe is cloth from the rope down (`src/skirt.ts`): a net of 6 rings of 16 knots through its middle, down to the hem. The rope's two ends hang on it too.
RINGS,ROUND,BELT,LOW=6,16,58.,5.4; P_,F_,L_=d['P'],d['F'],d['L']; i=np.unique(F_[(L_==5)|(L_==7)]); v=P_[np.unique(F_[L_==5])]; an=np.arctan2(v[:,2],v[:,0]); far=np.hypot(v[:,0],v[:,2]); go=(np.arange(ROUND)+.5)/ROUND*2*np.pi-np.pi; robe=np.zeros((RINGS,ROUND,3))
for a_,y in enumerate(np.linspace(BELT,LOW,RINGS)):
    for c_,a in enumerate(go): da=(an-a+np.pi)%(2*np.pi)-np.pi; g=np.exp(-(da/.16)**2-((v[:,1]-y)/3.5)**2)+1e-9*np.exp(-(da/.4)**2-((v[:,1]-y)/12)**2)+1e-30; r_=(g@far)/g.sum(); robe[a_,c_]=[np.cos(a)*r_,y,np.sin(a)*r_]
W=np.hstack([W,np.zeros((len(P_),RINGS*ROUND))]); at0=W.shape[1]-RINGS*ROUND; q=P_[i]; hang=ease(BELT+1,BELT-5,q[:,1]); W[i]*=(1-hang)[:,None]; r=np.clip((BELT-q[:,1])/(BELT-LOW)*(RINGS-1),0,RINGS-1.0001); r0=r.astype(int); r-=r0; c=(np.arctan2(q[:,2],q[:,0])+np.pi)/(2*np.pi)*ROUND-.5; c0=np.floor(c).astype(int); c-=c0
for dr,dc,g in ((0,0,(1-r)*(1-c)),(0,1,(1-r)*c),(1,0,r*(1-c)),(1,1,r*c)): np.add.at(W,(i,at0+(r0+dr)*ROUND+(c0+dc)%ROUND),g*hang)
grid=np.hypot(robe[...,0],robe[...,2]); at_=(1-r)*(1-c)*grid[r0,c0%ROUND]+(1-r)*c*grid[r0,(c0+1)%ROUND]+r*(1-c)*grid[r0+1,c0%ROUND]+r*c*grid[r0+1,(c0+1)%ROUND]; fold=np.zeros((RINGS,ROUND)); np.maximum.at(fold,(r0+(r>.5),(c0+(c>.5))%ROUND),at_-np.hypot(q[:,0],q[:,2])); fold=np.clip(fold,0,5); print('folds',fold.round(1).tolist()); names=[str(q) for q in d['bones']]+[f's{q}' for q in range(RINGS*ROUND)]; assert len(names)<256
add('body',d['P'],d['F'],U,W)
h=np.load(D+'/h/hands.npz'); SMALL=.87; add('open',h['palm']*SMALL,h['f'],h['uv'],scale=1500); add('shut',h['fist']*SMALL,h['f2'],h['uv2'],scale=1500)
# Shepherd's staff lies along x with its crook ahead, turned so that the crucifix is seen from behind and in front when it stands upright.
s=np.load(D+'/staff.npz'); V=s['V']; k=58.; P=np.stack([(V[:,2]+.951)*k-45,V[:,1]*k,-V[:,0]*k],1); add('staff',P,s['F'],s['U'])
def pic(i,q): b=io.BytesIO(); i.save(b,'webp',quality=q,method=6); return base64.b64encode(b.getvalue()).decode()
# The sun over the henge turns cream into skin, so her robe is painted cooler here than it is meant to look.
P=Image.open(D+'/paint.webp').convert('RGB'); N=P.width; M=Image.new('L',(N,N)); G=ImageDraw.Draw(M); L=d['L']
for t in U[(L==1)|(L==5)]: G.polygon([(x*N,(1-y)*N) for x,y in t],fill=255)
S=np.asarray(M.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.5)),np.float32)[...,None]/255; S=S*(np.arange(N)<.86*N)[None,:,None]; A=np.asarray(P,np.float32)/255; lum=A@np.array([.3,.59,.11],np.float32)[:,None]; C=lum+(A-lum)*.80; C=C*np.array([1.0,1.0,.985]); P=Image.fromarray(((A*(1-S)+C.clip(0,1)*S)*255).round().astype('u1'))
a,b,c=pic(P,72),pic(Image.open(D+'/h/hands.webp').convert('RGB'),84),pic(Image.open(D+'/staff.webp').convert('RGB'),78); z=base64.b64encode(zlib.compress(blob,9)).decode(); net=np.round(d['net'].reshape(-1,4)*[10,10,10,100]).astype(int).ravel().tolist()
open(H+'/../../src/oracle.ts','w').write("/** Mary and her staff, made by the owner on Meshy and fitted with Blender by the scripts in `tools/magdalene`: their shapes packed small, and paintings of her, her hands and the staff. Made by a script; do not edit. */\nexport const BONES = "+json.dumps(names)+";\nexport const CUT = "+json.dumps(head)+" as unknown as Record<string, [at: number, n: number]>;\nexport const SEWN = '"+z+"';\nexport const PAINT = 'data:image/webp;base64,"+a+"', HANDS = 'data:image/webp;base64,"+b+"', STAFF = 'data:image/webp;base64,"+c+"';\n")
import re; p=H+'/../../src/cloth.ts'; t=open(p).read(); t=re.sub(r"const SHAWL = \[[^\]]*\]","const SHAWL = ["+','.join(map(str,net))+"]",t); open(p,'w').write(t); p=H+'/../../src/skirt.ts'; t=open(p).read(); nums=lambda a:','.join(map(str,np.round(a*10).astype(int).ravel().tolist())); t=re.sub(r"const ROBE = \[[^\]]*\]","const ROBE = ["+nums(robe)+"]",t); t=re.sub(r"const PLEATS = \[[^\]]*\]","const PLEATS = ["+nums(fold)+"]",t); open(p,'w').write(t); print('packed',len(z),len(a),len(b),len(c))
