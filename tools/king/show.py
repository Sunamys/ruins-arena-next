"""The whole of him as he is fitted, standing straight, with his own head: python show.py out.png yaw ... (90 is from his left; HANDS=1 pictures the two hands from near)"""
import sys,os,re,json,zlib,base64,numpy as np; from see import render
H=os.path.dirname(os.path.abspath(__file__)); d=np.load('fitted.npz'); P=H+'/paint.webp'; I=[]; g=lambda k:(d[k+'_v'].astype(float),d[k+'_f'].astype(int),d[k+'_u'].astype(float)); Y=[float(a) for a in sys.argv[2:]] or [50,0,180]
if os.environ.get('HANDS'):
    for i,k in enumerate(('fist','palm')): v,f,u=g(k); I.append((v+[i*12,0,0],f,u,P))
    render(I,sys.argv[1],Y,pitch=4,size=(600,500),centre=(6,-5,0),span=24); sys.exit()
for k in ('legs','robe','cloak'): I.append((*g(k),P))
v,f,u=g('palm'); v=v+[0,44.1,-15]; I+=[(v,f,u,P),(v*[1,1,-1],f[:,::-1],u,P)]
s=open(H+'/../../src/bust.ts').read(); h=json.loads(re.search(r'PARTS = (\{.*?\}) as',s).group(1)); b=zlib.decompress(base64.b64decode(re.search(r"SHAPES = '([^']*)'",s).group(1))); a=lambda k:np.frombuffer(b,h[k][2],h[k][1],h[k][0])
for k,n in (('face','FACE'),('crown','FACE'),('neck','FACE'),('hair','HAIR')): q='_'+n+'.webp'; open(q,'wb').write(base64.b64decode(re.search(n+r" = 'data:image/webp;base64,([^']*)'",s).group(1))); I.append((a(k+'V').reshape(-1,3)/1500*.82+[2,99.4,0],a(k+'F').reshape(-1,3).astype(int),a(k+'U').reshape(-1,2)/8000,os.path.abspath(q)))
near=os.environ.get('NEAR'); render(I,sys.argv[1],Y,pitch=4,size=(700,700) if near else (700,1000),centre=(0,90,0) if near else (0,56,0),span=36 if near else 118)
