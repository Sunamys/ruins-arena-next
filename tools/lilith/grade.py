"""The second half of paint.py: python tools/lilith/grade.py folder. Lays the baked creases and light over Meshy's paint and brings the colors near the owner's picture. Writes paint.webp and lilith.glb."""
import sys,json,struct,numpy as np,cv2
D=sys.argv[1]; p=cv2.imread(D+'/raw.png')[...,::-1].astype(np.float32)/255; b=np.load(D+'/bake.npz'); ao=b['ao'].astype(np.float32)/255; n=b['nor'].astype(np.float32)/127-1
hsv=cv2.cvtColor(p,cv2.COLOR_RGB2HSV); h,s,v=[hsv[...,i] for i in range(3)]; ramp=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
r,g,bl=p[...,0],p[...,1],p[...,2]
gold=ramp(.18,.36,s)*ramp(24,32,h)*(1-ramp(52,62,h))*ramp(.3,.5,v)*(1-ramp(.88,.97,v)*ramp(.5,.3,s)); hair=ramp(.86,.95,v)*ramp(.12,.2,s)*ramp(28,34,h); gold*=1-hair
# where on her each spot of the paint lies: her face is known by its place, not by its color
f=open(D+'/light.glb','rb').read(); jl=struct.unpack('<I',f[12:16])[0]; J=json.loads(f[20:20+jl]); B=f[28+jl:]
def acc(i): a=J['accessors'][i]; w=J['bufferViews'][a['bufferView']]; t={5126:np.float32,5125:np.uint32,5123:np.uint16}[a['componentType']]; c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; return np.frombuffer(B,t,a['count']*c,w.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
P_=J['meshes'][0]['primitives'][0]; X=acc(P_['attributes']['POSITION']); U=acc(P_['attributes']['TEXCOORD_0'])*len(p); F=acc(P_['indices']).reshape(-1,3); C=X[F].mean(1); Q=C[:,1]; head=(Q>.655)&(np.hypot(C[:,0],C[:,2]*.8)<.27)&(Q>.655+.0*Q)
face=np.zeros(p.shape[:2],np.uint8); [cv2.fillConvexPoly(face,np.round(U[t]).astype(np.int32),255) for t in F[head]]; face=cv2.dilate(face,np.ones((5,5)))>0
yellow=ramp(27,33,h)*ramp(.16,.24,s); skin=(face*(1-yellow)*ramp(.0,.06,r-bl)*1.0).astype(np.float32); skin=np.where(face&(yellow<.5),1.,0.).astype(np.float32); skin=cv2.GaussianBlur(cv2.medianBlur((skin*255).astype(np.uint8),9),(0,0),2)/255.*face; hands=((h>300)|(h<20))*ramp(.5,.65,v)*(1-ramp(.42,.55,s))*(~face); gold*=1-skin
crease=1-ramp(.02,.75,ao); edge=np.clip(cv2.GaussianBlur(ao,(0,0),7)-ao,-1,1); up=n[...,2]*.5+.5; front=np.clip(-n[...,1],0,1)
mean=cv2.GaussianBlur(p,(0,0),24); q=mean+(p-mean)*(1.35-.35*skin[...,None])                      # its own brushwork, stronger
warm=np.array([1.05,.93,.68]); q=q*(1-gold[...,None]*.6)+q*warm*gold[...,None]*.6 # gold as in the picture
q=q*(1-skin[...,None]*.7)+q*np.array([1.06,1.0,.89])*skin[...,None]*.7            # no violet in the skin
shade=np.stack([.46+.54*(1-crease),.36+.64*(1-crease),.30+.70*(1-crease)],-1); k=(1-.97*skin)[...,None]; q*=1-(1-shade)*k*.9
cool=np.array([.86,.92,1.02]); low=(1-ramp(.1,.6,up))[...,None]*(1-np.maximum(skin,hands))[...,None]; q*=1-low*(1-cool*.86)   # shade from below, a little cold
gleam=(ramp(.62,.95,up)*.10+ramp(.05,.22,-edge)*.22)*gold; q+=gleam[...,None]*np.array([1,.92,.62])
# no bare spots along the seams of the paint: what no face covers takes the color of the nearest spot that one does
cov=np.zeros(p.shape[:2],np.uint8); [cv2.fillConvexPoly(cov,np.round(t).astype(np.int32),1) for t in U[F]]; cov=cv2.erode(cov,np.ones((5,5))); lab=cv2.distanceTransformWithLabels(1-cov,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)[1]; own=np.zeros((lab.max()+1,3),np.float32); own[lab[cov>0]]=q[cov>0]; q=np.where(cov[...,None]>0,q,own[lab])
q=q.clip(0,1); cv2.imwrite(D+'/paint.webp',(q[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
# the same light model with this paint in it
f=open(D+'/light.glb','rb').read(); jl=struct.unpack('<I',f[12:16])[0]; j=json.loads(f[20:20+jl]); bin_=f[28+jl:]; i=[x for x in j['images']][0]['bufferView']; new=open(D+'/paint.webp','rb').read(); out=b''
for k_,vw in enumerate(j['bufferViews']):
    d=new if k_==i else bin_[vw.get('byteOffset',0):vw.get('byteOffset',0)+vw['byteLength']]; out+=b'\0'*(-len(out)%4); vw['byteOffset']=len(out); vw['byteLength']=len(d); out+=d
out+=b'\0'*(-len(out)%4); j['buffers'][0]['byteLength']=len(out); js=json.dumps(j).encode(); js+=b' '*(-len(js)%4)
open(D+'/lilith.glb','wb').write(struct.pack('<4sIIII',b'glTF',2,28+len(js)+len(out),len(js),0x4E4F534A)+js+struct.pack('<II',len(out),0x004E4942)+out)
