"""Packs his clothes and Excalibur small into src/robes.ts."""
import numpy as np,zlib,base64,json,os,io; from PIL import Image,ImageDraw,ImageFilter
H=os.path.dirname(os.path.abspath(__file__)); d=dict(np.load('fitted.npz')); q=np.load('sword.npz'); d.update(sword_v=q['v'],sword_f=q['f'],sword_u=q['uv']); K=sorted({k[:-2] for k in d}); blob=b''; head={}
def add(k,a,ty): global blob; a=np.ascontiguousarray(np.asarray(a).astype(ty)); blob+=b'\0'*(-len(blob)%4); head[k]=[len(blob),a.size,ty]; blob+=a.tobytes()
for k in K: v,f,u=d[k+'_v'],d[k+'_f'],d[k+'_u']; assert len(v)<65536 and abs(v).max()<105,k; add(k+'V',np.round(v*300),'<i2'); add(k+'F',f,'<u2'); add(k+'U',np.round(u*30000),'<i2'); (k in ('robe','cloak')) and add(k+'W',np.round(d[k+'_w']*30000),'<i2')
def pic(p,q): b=io.BytesIO(); i=Image.open(p); i.save(b,'webp',quality=q,method=6); return base64.b64encode(b.getvalue()).decode()
z=base64.b64encode(zlib.compress(blob,9)).decode(); 
# only the parts of the painting that he wears; the rest is left plain, which packs smaller
P=Image.open(H+'/paint.webp').convert('RGB'); N=P.width; M=Image.new('L',(N,N)); D=ImageDraw.Draw(M)
for k in K:
    if k!='sword':
        for t in d[k+'_u'][d[k+'_f']]: D.polygon([(x*N,(1-y)*N) for x,y in t],fill=255)
# the pale splash on his left sleeve, toned down to the blue about it
S=Image.new('L',(N,N)); D=ImageDraw.Draw(S); k='robe'; w=d['robe_w'][:,0]; v=d['robe_v']
for t in d['robe_f']:
    if w[t].min()>.3 and v[t][:,2].max()<0 and v[t][:,1].min()>62: D.polygon([(x*N,(1-y)*N) for x,y in d['robe_u'][t]],fill=255)
S=np.asarray(S.filter(ImageFilter.GaussianBlur(3)))/255.; A=np.asarray(P)/255.; lum=A.mean(2); pale=np.clip((lum-.36)/.1,0,1)*(A[:,:,2]>1.1*A[:,:,0])*S; blue=np.array([.16,.27,.45])*(.75+.5*lum[:,:,None]); g=.85*pale[:,:,None]; P=Image.fromarray(((A*(1-g)+blue*g)*255).round().astype('u1'))
# and the mark of the sword's point on the cloak
S=Image.new('L',(N,N)); D=ImageDraw.Draw(S); v=d['cloak_v']
for t in d['cloak_f']:
    c=v[t].mean(0)
    if c[2]<-16 and np.hypot(c[0]-3.5,c[1]-29)<5.5: D.polygon([(x*N,(1-y)*N) for x,y in d['cloak_u'][t]],fill=255)
P=Image.composite(P.filter(ImageFilter.GaussianBlur(26)),P,S.filter(ImageFilter.GaussianBlur(7)))
M=M.filter(ImageFilter.MaxFilter(13)); Image.composite(P,Image.new('RGB',(N,N),(90,60,50)),M).resize((1536,1536),Image.LANCZOS).save('sheet.png'); a=pic('sheet.png',82); im=Image.open('sword.png'); im.resize((im.width//4*2,im.height//4*2),Image.LANCZOS).save('sword-small.png'); s=pic('sword-small.png',88)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/robes.ts'),'w').write("/** Arthur's clothes and Excalibur, from the owner's picture, made by Meshy and Blender with the scripts in `tools/king`: the shapes packed small, and two paintings, one of cloth and leather, one of the sword. Made by a script; do not edit. */\nexport const PIECES = "+json.dumps(head)+" as unknown as Record<string, [at: number, n: number, kind: string]>;\nexport const SEWN = '"+z+"';\nexport const CLOTH = 'data:image/webp;base64,"+a+"', SWORD = 'data:image/webp;base64,"+s+"';\n"); print('packed',len(z),len(a),len(s),'faces',sum(len(d[k+'_f']) for k in K))
