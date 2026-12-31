"""python tools/lilith/pack.py folder: packs Lilith (fitted.npz, paint.webp, wrist.npz, wrist.webp) small into src/lady.ts. Points and triangles are put in an order in which each lies near the last, and only the differences are kept, which halves them."""
import numpy as np,zlib,base64,json,os,io,sys; from PIL import Image,ImageDraw,ImageFilter
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import breadth_first_order,connected_components
COOL=(.34,.5,.55,(.95,.985,1.03),(.98,.97,.94)); D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); d=np.load(D+'/fitted.npz'); h=np.load(D+'/wrist.npz'); blob=b''; head={}
def put(k,b,n): global blob; head[k]=[len(blob),n]; blob+=b
def planes(a): a=np.asarray(a).astype(np.uint16); return (a&255).astype(np.uint8).tobytes()+(a>>8).astype(np.uint8).tobytes()
def steps(a): a=np.asarray(a).astype(np.int64); a=np.diff(a,axis=0,prepend=np.zeros((1,a.shape[1]),np.int64)); z=np.where(a<0,-2*a-1,2*a); assert z.max()<65536; return b''.join(planes(z[:,i]) for i in range(a.shape[1]))
def order(f,n): # neighbors after neighbors
    e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1); t=np.tile(np.arange(len(f)),3); o=np.lexsort((e[:,1],e[:,0])); same=(e[o[1:]]==e[o[:-1]]).all(1); a,b=t[o[1:]][same],t[o[:-1]][same]; g=coo_matrix((np.ones(len(a)),(a,b)),(len(f),)*2).tocsr(); lab=connected_components(g,directed=False)[1]; F=[]
    for c in np.unique(lab): F+=breadth_first_order(g,np.flatnonzero(lab==c)[0],directed=False,return_predecessors=False).tolist()
    f=f[F]; seen={}; new=np.array([seen.setdefault(int(v),len(seen)) for v in f.ravel()]); high=np.maximum.accumulate(np.r_[-1,new[:-1]])+1; return high-new,np.array(list(seen))
def add(k,v,f,u,w=None,scale=250,more=()):
    c,keep=order(f,len(v)); put(k+'F',planes(c),len(c)); put(k+'V',steps(np.round(v[keep]*scale)),len(keep)); put(k+'U',steps(np.round(u[keep]*32000)),len(keep)); print(k,len(keep),'points',len(f),'faces')
    for n,m in more: put(k+n,steps(np.round(m[keep]*scale)),len(keep))
    if w is not None:
        w=w[keep]; o=np.argsort(-w,1)[:,:4]; q=np.take_along_axis(w,o,1); q=np.round(q/q.sum(1)[:,None]*255); q[:,0]+=255-q.sum(1); o=np.where(q>0,o,0); put(k+'B',b''.join(o[:,i].astype(np.uint8).tobytes() for i in range(4)),len(keep)); put(k+'W',b''.join(q[:,i].astype(np.uint8).tobytes() for i in range(4)),len(keep))
V=d['body_v'].copy(); at=(V[:,1]>93)&(V[:,1]<99.5)&(abs(V[:,2])<1.9); V[at,0]=np.maximum(V[at,0],-6.1)   # what closed the hole under the braid stays under it
BF=d['braid_f']; many=np.argmax(np.bincount(BF.ravel())); BF=BF[~(BF==many).any(1)]   # and the great fan that closed the braid against her neck, where nobody sees it, drew black flaps
n=len(V)
# What hangs from her belt goes with its own links (HANGS in src/strap.ts) and not with her thigh: the long end of the belt (a piece that stands free of her) and the two pouches, by where they are and, for the pouches, by their brown paint.
BONES=[str(b) for b in d['bones']]+['strap%d'%i for i in range(7)]; W=np.hstack([d['body_w'],np.zeros((n,7),d['body_w'].dtype)]); ramp=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); arm=d['body_w'][:,4:10].sum(1)>.1; x,y,z=d['body_v'].T
def hang(v,w,to): W[v]*=(1-w)[:,None]; W[v]+=to*w[:,None]
s=np.flatnonzero(~arm&(z<-2.9)&(z>-6.6)&(y>41.5)&(y<66)&(x>8.55)); tops=np.array([65.5,60.8,56.2,51.6,47]); to=np.zeros((len(s),W.shape[1])); k=np.clip((65.5-y[s])/4.62-.5,0,4); a=np.minimum(k.astype(int),3); to[np.arange(len(s)),17+a]=1-(k-a); to[np.arange(len(s)),18+a]=k-a; hang(s,ramp(66,63.5,y[s]),to)
Q=np.asarray(Image.open(D+'/paint.webp').convert('RGB'),np.float32)/255; N=len(Q); cu=d['body_u'][d['body_f']].mean(1); c=Q[np.clip(((1-cu[:,1])*N).astype(int),0,N-1),np.clip((cu[:,0]*N).astype(int),0,N-1)]; mid=d['body_v'][d['body_f']].mean(1); far=d['body_w'][d['body_f']][:,:,4:10].sum(2).max(1)>.1
p=~far&(mid[:,1]>50)&(mid[:,1]<67.5)&(mid[:,2]<-8)&(mid[:,0]<8)&(c.max(1)<.62)&((c.max(1)-c.min(1))/(c.max(1)+1e-6)>.42); same=np.unique(np.round(d['body_v'],2),axis=0,return_inverse=True)[1].ravel(); p=np.flatnonzero(np.isin(same,same[d['body_f'][p]])); to=np.zeros((len(p),W.shape[1])); to[:,22]=ramp(-1,1,x[p]); to[:,23]=1-to[:,22]; hang(p,ramp(65.5,61.5,y[p]),to); print('strap',len(s),'pouches',len(p))
add('body',np.vstack([V,d['braid_v']]),np.vstack([d['body_f'],BF+n]),np.vstack([d['body_u'],d['braid_u']]),np.vstack([W,np.hstack([d['braid_w'],np.zeros((len(d['braid_w']),7))])]))
# The sword is a piece of its own in the game (src/saber.ts), so that she can draw it: here the hilt comes off, and what closed the sheath against her hip is laid flat.
sv=d['sheath_v'].astype(float); c=sv.mean(0); up,wide,thin=np.array([.242,.938,.247]),np.array([-.732,.344,-.588]),np.array([.637,.039,-.77]); t=(sv-c)@up; b=(sv-c)@thin; sv-=np.maximum(b-1.4,0)[:,None]*thin; over=np.maximum(t-7.2,0); sf=d['sheath_f']; sf=sf[~(t[sf].max(1)>7.6)]; sv-=over[:,None]*up
add('sheath',sv,sf,d['sheath_u'])
# her right hand with its guard, open and closed: the same points in two places. The left is its mirror image.
F,U=h['f'],h['u'].reshape(-1,2); key,j=np.unique(np.column_stack([F.ravel(),np.round(U*32000)]),axis=0,return_inverse=True); at=key[:,0].astype(int); add('hand',h['v'][at],j.reshape(-1,3),key[:,1:]/32000,scale=1500,more=[('S',h['fist'][at])])
def pic(i,q): b=io.BytesIO(); i.save(b,'webp',quality=q,method=6); return base64.b64encode(b.getvalue()).decode()
# only what she wears of the painting; the rest is one color, which packs smaller
P=Image.open(D+'/paint.webp').convert('RGB'); N=P.width; M=Image.new('L',(N,N)); G=ImageDraw.Draw(M)
for k in ('body','braid','sheath'):
    for t in d[k+'_u'][d[k+'_f']]: G.polygon([(x*N,(1-y)*N) for x,y in t],fill=255)
M=M.filter(ImageFilter.MaxFilter(11))
# The sun over the henge is so golden that ivory turns to skin in it. So her armor and hose are painted cooler here than they are meant to look, the pale parts most, and their light and shade are drawn a little further apart. Her face and hair are right as they are.
S=Image.new('L',(N,N)); G=ImageDraw.Draw(S); w=d['body_w'][:,3]
for t in d['body_f']:
    if w[t].max()<.02: G.polygon([(x*N,(1-y)*N) for x,y in d['body_u'][t]],fill=255)
S=np.asarray(S.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2)),np.float32)[...,None]/255; A=np.asarray(P,np.float32)/255; top=A.max(2,keepdims=True); sat=1-A.min(2,keepdims=True)/(top+1e-6); ease=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); pale=1-ease(COOL[0],COOL[1],sat); lum=A@np.array([.3,.59,.11],np.float32)[:,None]
C=lum+(A-lum)*(1-COOL[2]*pale)*np.array([1,1,1]); C=C*(np.array(COOL[3])*pale+np.array(COOL[4])*(1-pale)); mid=np.asarray(Image.fromarray((lum[...,0]*255).astype('u1')).filter(ImageFilter.GaussianBlur(24)),np.float32)[...,None]/255; C=C*np.clip(1+.55*(lum-mid)/(mid+.1),.6,1.35); P=Image.fromarray(((A*(1-S)+C.clip(0,1)*S)*255).round().astype('u1'))
 
a=pic(Image.composite(P,Image.new('RGB',(N,N),(200,165,120)),M).resize((2048,2048),Image.LANCZOS),66); s=pic(Image.open(D+'/wrist.webp').convert('RGB'),86); z=base64.b64encode(zlib.compress(blob,9)).decode()
open(H+'/../../src/lady.ts','w').write("/** Lilith, from the owner's pictures, made by Meshy and Blender with the scripts in `tools/lilith`: her shape packed small, and two paintings, of all of her and of her hands. Made by a script; do not edit. */\nexport const BONES = "+json.dumps(BONES)+";\nexport const JOINTS = "+json.dumps([round(float(v),3) for v in d['joints']])+";\nexport const CUT = "+json.dumps(head)+" as unknown as Record<string, [at: number, n: number]>;\nexport const SEWN = '"+z+"';\nexport const PAINT = 'data:image/webp;base64,"+a+"', GLOVE = 'data:image/webp;base64,"+s+"';\n"); print('packed',len(z),len(a),len(s))
