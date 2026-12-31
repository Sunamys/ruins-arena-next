"""python tools/arthur/pack.py tools/arthur/parts: packs Arthur (joined.npz, lay.npz, paint.webp), his hands (h/hands.npz, h/hands.webp) and Excalibur (sword.npz, sword.webp), all of them from the owner's one model, small into src/pendragon.ts, the way tools/magdalene/pack.py does, and lays the net of his cloak in src/cloth.ts."""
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
def add(k,v,f,u,w=None,scale=250,s=None):
    key,j=np.unique(np.column_stack([f.ravel(),np.round(u.reshape(-1,2)*32000)]),axis=0,return_inverse=True); at=key[:,0].astype(int); v,u,f=v[at],key[:,1:],j.reshape(-1,3); c,keep=order(f); assert len(keep)<65536; put(k+'F',planes(c),len(c)); put(k+'V',steps(np.round(v[keep]*scale)),len(keep)); put(k+'U',steps(u[keep]),len(keep)); print(k,len(keep),'points',len(f),'faces')
    if s is not None: put(k+'S',steps(np.round(s[at][keep]*250)),len(keep))
    if w is not None: w=w[at][keep]; o=np.argsort(-w,1)[:,:4]; q=np.take_along_axis(w,o,1); q=np.round(q/q.sum(1)[:,None]*255); q[:,0]+=255-q.sum(1); o=np.where(q>0,o,0); put(k+'B',b''.join(o[:,i].astype(np.uint8).tobytes() for i in range(4)),len(keep)); put(k+'W',b''.join(q[:,i].astype(np.uint8).tobytes() for i in range(4)),len(keep))
d=np.load(D+'/joined.npz'); U=np.load(D+'/lay.npz')['U']; P,F,W,L=d['P'],d['F'],d['W'],d['L']; I=Image.open(D+'/paint.webp').convert('RGB'); N=I.width
# How loose each lock of his hair is (`src/breeze.ts`): nothing on the skin and beneath the crown, most at the tips that stand off his head.
import colorsys; A=np.asarray(I,float)/255; c=U.mean(1); q=A[np.clip(((1-c[:,1])*N).astype(int),0,N-1),np.clip((c[:,0]*N).astype(int),0,N-1)]; mx,mn=q.max(1),q.min(1); hue=np.array([colorsys.rgb_to_hsv(*t)[0]*360 for t in q]); y=P[F].mean(1)[:,1]; mane=(L==3)&(hue>31)&(hue<58)&(mx>.38)&((mx-mn)/mx>.14)&(y<99.4)&(y>84)
e=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); n=len(P); G=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr(); dg=np.maximum(1,np.asarray(G.sum(1)).ravel()); sm=lambda v,k:[v:=(G@v)/(dg[:,None] if v.ndim>1 else dg) for _ in range(k)][-1]
h=np.zeros(n); np.add.at(h,F.ravel(),np.repeat(mane,3)); ct=np.bincount(F.ravel(),minlength=n); h=(h/np.maximum(ct,1)>.99).astype(float); mid=np.array([-.8,92.,0]); r=np.linalg.norm((P-mid)*[1,.8,1],axis=1); out=ease(.1,1.5,r-np.linalg.norm((sm(P*1.,30)-mid)*[1,.8,1],axis=1)); loose=np.minimum(sm(h*out,2),h)*.75; an=np.arctan2(P[:,2],P[:,0]); own=.5+.5*np.sin(an*4+P[:,1]*.35); print('loose hair',int((loose>.2).sum()))
# The skirt of his tunic is cloth (`src/skirt.ts`): a net of 6 rings of 16 knots through its middle, from his belt to below his knees. The cuffs of his boots, which are of the same stuff, go with the shins.
RINGS,ROUND,BELT,LOW=6,16,54.,21.; arm=W[:,4:8].sum(1)>.05; tu=np.zeros(n,bool); tu[F[L==0].ravel()]=True; tu&=~arm; k=connected_components(coo_matrix((np.ones(2*(L==0).sum()),(np.r_[F[L==0,0],F[L==0,1]],np.r_[F[L==0,1],F[L==0,2]])),(n,n)),directed=False)[1]; sk=np.zeros(n,bool)
for q in np.unique(k[tu]):
    m=tu&(k==q); 
    if P[m,1].max()>40: sk|=m
    else: W[m]=0; W[np.flatnonzero(m),np.where(P[m,2]<0,10,11)]=1
sk&=P[:,1]<BELT+4; v=P[sk]; an=np.arctan2(v[:,2],v[:,0]); far_=np.hypot(v[:,0],v[:,2]); go=(np.arange(ROUND)+.5)/ROUND*2*np.pi-np.pi; ty=np.linspace(BELT,LOW,RINGS); skirt=np.zeros((RINGS,ROUND,3)); open_=[]
for i,y in enumerate(ty):
    for c_,a in enumerate(go): da=(an-a+np.pi)%(2*np.pi)-np.pi; g=np.exp(-(da/.16)**2-((v[:,1]-y)/3.5)**2)+1e-9*np.exp(-(da/.4)**2-((v[:,1]-y)/12)**2)+1e-30; R_=(g@far_)/g.sum(); skirt[i,c_]=[np.cos(a)*R_,y,np.sin(a)*R_]; mid=a+np.pi/ROUND; da=(an-mid+np.pi)%(2*np.pi)-np.pi; i and (((abs(da)<.09)&(abs(v[:,1]-y)<3.5)).any() or open_.append(i*ROUND+c_))
print('open after',[(q//ROUND,q%ROUND) for q in open_]); W=np.hstack([W,np.zeros((n,RINGS*ROUND))]); at0=W.shape[1]-RINGS*ROUND; i=np.flatnonzero(sk); hang=ease(BELT+1,BELT-5,P[i,1]); W[i]*=(1-hang)[:,None]; r=np.clip((BELT-P[i,1])/(BELT-LOW)*(RINGS-1),0,RINGS-1.0001); r0=r.astype(int); r-=r0; c=(an+np.pi)/(2*np.pi)*ROUND-.5; c0=np.floor(c).astype(int); c-=c0
for dr,dc,g in ((0,0,(1-r)*(1-c)),(0,1,(1-r)*c),(1,0,r*(1-c)),(1,1,r*c)): np.add.at(W,(i,at0+(r0+dr)*ROUND+(c0+dc)%ROUND),g*hang)
on=np.stack([r0+(r>.5),(c0+(c>.5))%ROUND],1); rn=np.hypot(P[i,0],P[i,2]); grid=np.hypot(skirt[...,0],skirt[...,2]); at_=(1-r)*(1-c)*grid[r0,c0%ROUND]+(1-r)*c*grid[r0,(c0+1)%ROUND]+r*(1-c)*grid[r0+1,c0%ROUND]+r*c*grid[r0+1,(c0+1)%ROUND]; fold=np.zeros((RINGS,ROUND)); np.maximum.at(fold,(on[:,0],on[:,1]),at_-rn); fold=np.clip(fold,0,5); print('folds',fold.round(1).tolist())
names=[str(q) for q in d['bones']]+[f's{q}' for q in range(RINGS*ROUND)]; assert len(names)<256
# A scrap of his collar that hung loose before his throat goes.
i=np.flatnonzero(L==6); k=connected_components(coo_matrix((np.ones(2*len(i)),(np.r_[F[i,0],F[i,1]],np.r_[F[i,1],F[i,2]])),(n,n)),directed=False)[1][F[i,0]]; mid=P[F[i]].mean(1); loose_=np.zeros(len(F),bool)
for q in np.unique(k): m=k==q; loose_[i[m]]=m.sum()<200 and mid[m][:,1].mean()>87.5 and abs(mid[m][:,2].mean())<4.2
# Where his left sleeve touched his belt in the model it had grown to it, and these faces were pulled out into blades whenever he moved that arm.
bn=[str(q) for q in d['bones']]; fore_=np.maximum(d['W'][:,bn.index('fore0')],d['W'][:,bn.index('fore1')]); arm_=fore_+np.maximum(d['W'][:,bn.index('upper0')],d['W'][:,bn.index('upper1')]); grown=(fore_[F].max(1)>.5)&(arm_[F].min(1)<.5)&(P[F].mean(1)[:,1]<62); loose_|=grown; print('sleeve cut from the belt',grown.sum())
print('scraps',loose_.sum()); f=L==3; b=~f&~loose_; add('body',P,F[b],U[b],W); add('head',P,F[f],U[f],W,s=np.stack([loose,own],1))
h=np.load(D+'/h/hands.npz'); add('open',h['palm'],h['f'],h['uv'],scale=1500); add('shut',h['fist'],h['f2'],h['uv2'],scale=1500); s=np.load(D+'/sword.npz'); add('sword',s['V'].astype(float),s['F'].astype(int),s['U'].astype(float),scale=300)
def pic(i,q): b=io.BytesIO(); i.save(b,'webp',quality=q,method=6); return base64.b64encode(b.getvalue()).decode()
# The sun over the henge turns cream into skin, so what is cream on him is painted cooler here than it is meant to look.
G_=np.asarray(I,np.float32)/255; M=Image.new('L',(N,N)); g=ImageDraw.Draw(M)
for t in U[(L==0)|(L==4)]: g.polygon([(x*N,(1-y)*N) for x,y in t],fill=255)
m=np.asarray(M.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.5)),np.float32)[...,None]/255; lum=G_@np.array([.3,.59,.11],np.float32); mx,mn=G_.max(2),G_.min(2); cream=(ease(.42,.30,(mx-mn)/np.maximum(mx,.01))*ease(.35,.5,mx))[...,None]*m; C=(lum[...,None]+(G_-lum[...,None])*.72)*np.array([1.,1.,1.02],np.float32); I=Image.fromarray(((G_*(1-cream)+C.clip(0,1)*cream)*255).round().astype('u1'))
a,b,c=pic(I,76),pic(Image.open(D+'/h/hands.webp').convert('RGB'),84),base64.b64encode(open(D+'/sword.webp','rb').read()).decode(); z=base64.b64encode(zlib.compress(blob,9)).decode(); net=np.round(d['net'].reshape(-1,4)*[10,10,10,100]).astype(int).ravel().tolist()
open(H+'/../../src/pendragon.ts','w').write("/** Arthur, made by the owner on Meshy and fitted with Blender by the scripts in `tools/arthur`, and Excalibur: their shapes packed small, and paintings of him, his gloves and the sword. Made by a script; do not edit. */\nexport const BONES = "+json.dumps(names)+";\nexport const CUT = "+json.dumps(head)+" as unknown as Record<string, [at: number, n: number]>;\nexport const SEWN = '"+z+"';\nexport const PAINT = 'data:image/webp;base64,"+a+"', GLOVES = 'data:image/webp;base64,"+b+"', SWORD = 'data:image/webp;base64,"+c+"';\n")
import re; p=H+'/../../src/cloth.ts'; t=open(p).read(); t=re.sub(r"const KING = \[[^\]]*\]","const KING = ["+','.join(map(str,net))+"]",t); open(p,'w').write(t); p=H+'/../../src/skirt.ts'; t=open(p).read(); t=re.sub(r"const TUNIC = \[[^\]]*\]","const TUNIC = ["+','.join(map(str,np.round(skirt*10).astype(int).ravel().tolist()))+"]",t); t=re.sub(r"const OPEN = \[[^\]]*\]","const OPEN = ["+','.join(map(str,open_))+"]",t); t=re.sub(r"const FOLD = \[[^\]]*\]","const FOLD = ["+','.join(map(str,np.round(fold*10).astype(int).ravel().tolist()))+"]",t); open(p,'w').write(t); print('packed',len(z),len(a),len(b),len(c))
