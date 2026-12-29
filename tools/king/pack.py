"""Packs his clothes and Excalibur small into src/robes.ts."""
import numpy as np,zlib,base64,json,os,io; from PIL import Image
d=np.load('sewn.npz'); K=sorted({k[:-2] for k in d}); blob=b''; head={}
def add(k,a,ty): global blob; a=np.ascontiguousarray(np.asarray(a).astype(ty)); blob+=b'\0'*(-len(blob)%4); head[k]=[len(blob),a.size,ty]; blob+=a.tobytes()
for k in K: v,f,u=d[k+'_v'],d[k+'_f'],d[k+'_u']; assert len(v)<65536 and abs(v).max()<105,k; add(k+'V',np.round(v*300),'<i2'); add(k+'F',f,'<u2'); add(k+'U',np.round(u*30000),'<i2')
def pic(p,q): b=io.BytesIO(); i=Image.open(p); i.save(b,'webp',quality=q,method=6); return base64.b64encode(b.getvalue()).decode()
z=base64.b64encode(zlib.compress(blob,9)).decode(); a=pic('sheet.png',84); im=Image.open('sword.png'); im.resize((im.width//4*2,im.height//4*2),Image.LANCZOS).save('sword-small.png'); s=pic('sword-small.png',88)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/robes.ts'),'w').write("/** Arthur's clothes and Excalibur, made in Blender by the scripts in `tools/king` from the owner's picture: the shapes packed small, and two paintings, one of cloth and leather, one of the sword. Made by a script; do not edit. */\nexport const PIECES = "+json.dumps(head)+" as unknown as Record<string, [at: number, n: number, kind: string]>;\nexport const SEWN = '"+z+"';\nexport const CLOTH = 'data:image/webp;base64,"+a+"', SWORD = 'data:image/webp;base64,"+s+"';\n"); print('packed',len(z),len(a),len(s),'faces',sum(len(d[k+'_f']) for k in K))
