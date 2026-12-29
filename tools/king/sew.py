"""Makes his clothes in Blender from the pieces of cut.py, on a figure that stands straight with its arms down: X is ahead of him, Y up, Z to his right, 1 unit is 1/100 of him.
Cloth is simulated by Blender so that it hangs; leather and bunched linen get their folds from the painted light. Limbs are made for his left side only. Writes sewn.npz and sheet.png."""
import bpy,math,sys,numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as blur,map_coordinates as at; from scipy.interpolate import PchipInterpolator as Pch
C={k:v for k,v in np.load('cut.npz').items()}; PI=math.pi; CAM=math.radians(50); U=9; HIP=44+U; KNEE=HIP-19.5-U/2; SH=(71.5+U,15); EL=SH[0]-18.2; WR=EL-18.2; HW=7
fade=lambda a,b,v:(lambda q:q*q*(3-2*q))(np.clip((np.asarray(v,float)-a)/(b-a),0,1)); mir=lambda s:1-abs(1-np.mod(s,2)); near=lambda a:np.arctan2(np.sin(a),np.cos(a))
# ---- The sheet of paint. Wide pieces are put together first: a cloak as broad as his back, a shawl all the way round.
def up(a,w,h): return np.asarray(Image.fromarray(np.asarray(a).clip(0,255).astype('u1')).resize((w,h),3)).astype(float)
def shawl_():
    f,y=up(C['shawl'],256,224),up(C['yoke'],256,224); W=1024; x=np.arange(W); front=np.concatenate([f,f[:,::-1],f,f[:,::-1]],1); back=np.concatenate([y[:,::-1],y,y[:,::-1],y],1)[:,::-1][:, ::-1]; k=fade(430,640,x)[None,:,None]; y2=np.concatenate([y,y[:,::-1],y,y[:,::-1]],1)[:,::-1]
    tone=(f.mean((0,1))/y.mean((0,1))); y2=y2*(1+(tone-1)*(1-fade(700,1000,x))[None,:,None]*.75); f2=np.concatenate([f,f[::-1,::-1]*.55+f[:,::-1]*.45,f,f],1); return up(f2*(1-k)+y2*k,768,224)
def cloak_():
    r=up(C['rose'],320,512); n=np.random.default_rng(7); X,Y=np.meshgrid(np.linspace(-1,1,640),np.linspace(0,1,512)); wob=blur(n.normal(size=(512,640)),(70,60)); wob/=np.abs(wob).max()
    # one sweep of the painted cloth from his right edge past the middle of his back, folded over where no seam would run straight
    fold=-.34+.16*np.sin(Y*4.2+.6)+.1*wob; su=.17+.83*np.abs(X-fold)/np.where(X>fold,1-fold,1+fold)*np.where(X>fold,1,.8); sv=np.clip(Y**1.1+.05*wob+.05*np.sin(X*2.6),0,1); a=np.stack([at(r[...,c],[sv*511,su*319],order=1) for c in range(3)],-1)
    st=np.cumsum(blur(n.normal(size=(1,640)),(0,1)))*0; k=np.arcsinh(blur(n.normal(size=(60,640)),(18,9))*40)[:1]; k=k-k.mean(); k/=np.abs(k).max(); lean=np.stack([np.interp(X[y]*(1-.12*Y[y,0])+.05*np.sin(Y[y]*3),X[0],k[0]) for y in range(512)]); a*=(1+.2*lean*(.35+.65*Y))[...,None]
    big=blur(n.normal(size=(512,640)),(60,22)); big/=np.abs(big).max(); a*=(1+.2*big)[...,None]; s=C['stain'].astype(float)
    for cx,cy,w,h,fl in ((-.93,.86,150,190,1),(-.42,.93,170,120,-1),(.12,.95,150,110,1),(.55,.9,190,150,-1),(.95,.88,140,200,1)):
        p=up(s[55:150,30:150][:, ::fl],w,h); x0,y0=int((cx+1)/2*640-w/2),int(cy*512-h/2); gx,gy=np.meshgrid(np.linspace(-1,1,w),np.linspace(-1,1,h)); e=1-np.hypot(gx,gy)+blur(n.normal(size=(h,w)),7)*2.6; e=np.clip(e/.05,0,1)*np.clip(.62+.5*gy,.25,.9)
        ys=slice(max(0,y0),min(512,y0+h)); xs=slice(max(0,x0),min(640,x0+w)); py=slice(ys.start-y0,ys.stop-y0); px=slice(xs.start-x0,xs.stop-x0); a[ys,xs]=a[ys,xs]*(1-e[py,px,None])+p[py,px]*e[py,px,None]
    return a
def whole_():
    """The cloak as one cloth, laid flat: across, from the brooch by his right side, round behind him and over his left shoulder back to the brooch; down, from his neck to the hem."""
    W,H=1024,600; a=up(cloak_(),760,600); g_=up(np.rot90(cloak_()).copy(),760,600); wide_=lambda q:np.stack([blur(q[...,i],(46,30)) for i in range(3)],-1); a=wide_(a)*np.clip(g_/np.maximum(wide_(g_),.02),.45,1.8); b=np.zeros((H,W,3)); x0=250; b[:,x0:x0+760]=a; b[:,:x0]=a[:,:x0][:,::-1]; b[:,x0+760:]=a[:,-(W-x0-760):][:,::-1]; f=up(shawl_(),W,300); X,Y=np.meshgrid(np.linspace(0,1,W),np.linspace(0,2,H)); n=blur(np.random.default_rng(5).normal(size=(H,W)),(16,30)); n/=np.abs(n).max(); big=np.concatenate([f,f[::-1]]); big*=1+(b[60:260].mean((0,1))/f[:,420:820].mean((0,1))-1)*(fade(.3,.42,X)*(1-.35*fade(.86,.97,X)))[...,None]*.8
    lowk=fade(.55,1.05,Y+.35*n+.45*fade(.36,.46,X)*(1-fade(.82,.92,X))); k=np.where(X<.36,fade(1.02,1.3,Y+.1*n),lowk)[...,None]; A=near(.72-X*2*PI); hollow=np.cos(A*8+.7*np.sin(A*3+.5)+.5)*.6+np.sin(A*8+.7*np.sin(A*3+.5))*.75; b=b*(1+.3*hollow*fade(.35,1.0,Y))[...,None]; return big*(1-k)+b*k
C['cloak']=whole_(); C['foot']=C['foot'][:,::-1][:, ::-1]
SKIP=('shawl','yoke','rose','stain'); names=sorted([k for k in C if k not in SKIP],key=lambda k:-C[k].shape[0]); W=1280; PAD=3; box={}; x=y=row=0
for k in names:
    h,w=C[k].shape[:2]
    if x+w+2*PAD>W: x=0; y+=row; row=0
    box[k]=(x+PAD,y+PAD,w,h); x+=w+2*PAD; row=max(row,h+2*PAD)
HT=int(math.ceil((y+row)/4)*4); sheet=np.zeros((HT,W,3))
for k,(x,y,w,h) in box.items(): sheet[y-PAD:y+h+PAD,x-PAD:x+w+PAD]=np.pad(C[k],((PAD,PAD),(PAD,PAD),(0,0)),'edge')
Image.fromarray(sheet.clip(0,255).astype('u1')).save('sheet.png'); print('sheet',W,HT)
def place(k,u,v): x,y,w,h=box[k]; return np.stack([(x+.5+np.clip(u,0,1)*(w-1))/W,1-(y+.5+np.clip(v,0,1)*(h-1))/HT],-1)
def light(k,u,v,s=3):
    """How light the paint is there, blurred: folds that face the light stand out."""
    l=blur(C[k].astype(float).mean(2),s); l=(l-l.mean())/max(1,l.std()); return at(l,[np.clip(v,0,1)*(l.shape[0]-1),np.clip(u,0,1)*(l.shape[1]-1)],order=1).clip(-2,2)
# ---- Shapes
def grid(nu,nv,skip=None):
    i=np.arange((nu+1)*(nv+1)).reshape(nv+1,nu+1); a,b,c,d=i[:-1,:-1],i[:-1,1:],i[1:,:-1],i[1:,1:]; q=np.stack([a,c,d,b],-1); return q[~skip(*np.meshgrid(np.arange(nu),np.arange(nv)))] if skip else q.reshape(-1,4)
def uvs(nu,nv): u,v=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); return u.ravel(),v.ravel()
def rings(R,y): R=np.array([(*r,0,0)[:5] if len(r)<5 else r for r in R],float)[::-1]; return [Pch(R[:,0],R[:,i])(np.clip(y,R[0,0],R[-1,0])) for i in (1,2,3,4)]
def normals(v,q):
    n=np.zeros_like(v); t=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]) if q.shape[1]==4 else q; c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    for i in range(3): np.add.at(n,t[:,i],c)
    key=np.round(v,3); _,w=np.unique(key,axis=0,return_inverse=True); w=w.ravel(); s=np.zeros((w.max()+1,3)); np.add.at(s,w,n); n=s[w]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
OUT={}
def keep(name,v,q,uv,thick=0,inner='lining',far=None):
    """Takes a piece as it is, or gives it a thickness, with a lining inside."""
    t=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]) if q.shape[1]==4 else q
    if thick:
        n=normals(v,q); N=len(v); e={}
        for a,b in np.concatenate([q[:,[i,(i+1)%q.shape[1]]] for i in range(q.shape[1])]): e.pop((b,a),None) if (b,a) in e else e.__setitem__((a,b),1)
        key={}; pos=np.round(v,3); seam={tuple(sorted((tuple(pos[a]),tuple(pos[b])))) for a,b in e}; cnt={}
        for a,b in e: k=tuple(sorted((tuple(pos[a]),tuple(pos[b])))); cnt[k]=cnt.get(k,0)+1
        rim=[(a,b) for a,b in e if cnt[tuple(sorted((tuple(pos[a]),tuple(pos[b]))))]==1]; v=np.vstack([v+n*thick/2,v-n*thick/2]); t=np.vstack([t,t[:,::-1]+N]+[[(b,a,a+N),(b,a+N,b+N)] for a,b in rim]); uv=np.vstack([uv,uv if inner is None else place(inner,*(np.random.default_rng(0).random((2,N))*0+np.stack([mir(v[N:,0]*.09+v[N:,2]*.09),mir(v[N:,1]*.04)])))])
    p=v[t]; good=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)>1e-5; OUT[name]=(v,t[good],uv)
def tube(name,k,R,y0,y1,nv,nu=26,cz=0,rep=1,bump=0,wild=None,v0=0,v1=1,thick=0,s=3,cam=math.radians(78),side=-1,inner='lining'):
    """A limb of cloth: the painted half towards us, and its mirror image behind."""
    u,v=uvs(nu,nv); a=u*2*PI+cam+PI; y=y0+(y1-y0)*v; rx,rz,cx,_=rings(R,y); d=near(a-cam)/(PI*1.24); S=np.where(abs(d)<=.5,.5+d,.5+np.sign(d)*(.5-(abs(d)-.5)/(1/1.24-.5)*.5)); V=v0+(v1-v0)*v; r=1+0*u
    if bump: r=r+bump*light(k,S,V,s)
    if wild is not None: r=r+wild(a,v)
    X=np.cos(a)*rx*r+cx; Z=side*np.sin(a)*rz*r+side*cz; q=grid(nu,nv); q=q[:,::-1] if side>0 else q; q=q if y1<y0 else q[:,::-1]; keep(name,np.stack([X,y,Z],1),q,place(k,S,V),thick,inner)
# ---- Blender: cloth that hangs
G=.018
to=lambda v:[(x,-z,y) for x,y,z in np.asarray(v,float).tolist()]; back=lambda w:np.stack([w[:,0],w[:,2],-w[:,1]],1)
def hang(v,q,pin,solids,frames=45,stiff=8,heavy=.4,wind=0,pull=1.0,self_=False,hold=.4):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; me=bpy.data.meshes.new('c'); pos=np.round(v,3); un,ix=np.unique(pos,axis=0,return_inverse=True); ix=ix.ravel(); me.from_pydata(to(un*G),[],[f for f in ix[q].tolist() if len(set(f))>2]); o=bpy.data.objects.new('c',me); sc.collection.objects.link(o); g=o.vertex_groups.new(name='p'); pp=np.zeros(len(un)); pp[ix]=pin
    for i,w in enumerate(pp): w>0 and g.add([i],float(w),'REPLACE')
    for sv,sq in solids:
        m=bpy.data.meshes.new('s'); m.from_pydata(to(sv*G),[],outward(sv,sq).tolist()); s=bpy.data.objects.new('s',m); sc.collection.objects.link(s); s.modifiers.new('c','COLLISION'); s.collision.thickness_outer=.006; s.collision.cloth_friction=8
    c=o.modifiers.new('cloth','CLOTH'); t=c.settings; t.quality=8; t.mass=heavy; t.tension_stiffness=t.compression_stiffness=40; t.shear_stiffness=8; t.bending_stiffness=stiff; t.vertex_group_mass='p'; t.pin_stiffness=hold; t.air_damping=2; t.effector_weights.gravity=pull; c.collision_settings.collision_quality=3; c.collision_settings.distance_min=.006; c.collision_settings.use_self_collision=self_; c.point_cache.frame_end=frames
    for f in range(1,frames+1): sc.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); w=np.zeros(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',w); return back(w.reshape(-1,3))[ix].astype(float)/G
def outward(v,q): c=v[q].mean(1); n=np.cross(v[q[:,1]]-v[q[:,0]],v[q[:,3]]-v[q[:,0]]); return q if (n*(c-v.mean(0))).sum()>0 else q[:,::-1]
def solid(R,y0,y1,cz=0,nu=24,nv=24): u,v=uvs(nu,nv); a=u*2*PI; y=y0+(y1-y0)*v; rx,rz,cx,_=rings(R,y); return np.stack([np.cos(a)*rx+cx,y,np.sin(a)*rz+cz],1),grid(nu,nv)
BODY=[[88.6,4.4,5],[86,6.8,9.8,-.6],[82,9.4,13.8,-.4],[76,10.6,14.2,.6],[69.5,9.6,12,.7],[64,8.7,10.4,.4],[58,9.4,11.4],[52,10.4,12.4],[48,9.4,11]]; THIGH=[[HIP+3,4.4,4.2],[HIP-4,5.6,5],[HIP-14,5.4,4.8,.2],[KNEE+2,5.4,5,.8],[21,6,5.7,-.2],[15,5.6,5.4,-.3],[0,4.4,4.4]]
legs=[solid(THIGH,55,1,z) for z in (-HW,HW)]
# the breast: painted as the picture shows it from his front left, and the same behind
X0,Y0=452,214; PX=.115; u,v=uvs(56,30); a=u*2*PI-PI+CAM; y=88.6-(88.6-49)*v; rx,rz,cx,_=rings(BODY,y); d=near(a-CAM); d=np.where(abs(d)>PI/2,np.sign(d)*PI-d,d); wide=np.sqrt((rx*np.sin(CAM))**2+(rz*np.cos(CAM))**2); sx=np.interp(955-y/PX,[230,300,395],[560,556,545])+np.sin(d)*wide/PX; S,V=(sx-X0)/200,(955-y/PX-Y0)/210
r=1+.012*light('torso',S,V,4)+.035*fade(72,65,y)*fade(60,64,y)*(np.sin(a*9+np.sin(a*2)*1.5)+.6*np.sin(a*15+1)); keep('body',np.stack([np.cos(a)*rx*r+cx,y,-np.sin(a)*rz*r],1),grid(56,30),place('torso',S,V))
# the skirt: a quarter to each side of the slits before him and at his sides, hung by Blender over his legs
def skirt():
    nq,nv=22,30; vs,qs,us,pin=[],[],[],[]; n=0
    for i,(a0,a1,f) in enumerate(((.05,PI/2,0),(PI/2-.12,PI,1),(PI,1.5*PI+.12,1),(1.5*PI,2*PI-.05,0))):   # from his front round by the left; the hinder ones lie under the fore ones
        u,t=uvs(nq,nv); q=a0+u*(a1-a0); gap=.16*np.where(i==0,1-u,np.where(i==3,u,0))*t; q=q+np.where(i==0,gap,-gap)*1.6; out=-.55*f; k=1+t*(.075*np.sin(q*7+.8*np.sin(q*2))+.035*np.sin(q*13+1)); X=np.cos(q)*((9.6+6.4*t**.9)*k+out)-1*t*f; Z=-np.sin(q)*((11.4+6*t**.9)*k+out); w=u if i in (0,2) else 1-u
        w=u if i==0 else 1-u if i==1 else u if i==2 else 1-u; vs.append(np.stack([X,63-38.6*t-.8*f*t,Z],1)); qs.append(grid(nq,nv)+n); us.append(place('skirt',w,.03+.97*t)); pin.append(np.where(t<.11,1,.16*(1-t)+.03)); n+=len(u)
    v,q,uv,pin=map(np.concatenate,(vs,qs,us,pin)); v[(nq+1)*(nv+1):2*(nq+1)*(nv+1)][nq::nq+1,2]=0; v[2*(nq+1)*(nv+1):3*(nq+1)*(nv+1)][0::nq+1]=v[(nq+1)*(nv+1):2*(nq+1)*(nv+1)][nq::nq+1]; w=hang(v,q,pin,legs,50,3); return w,q,uv
sv,sq,su=skirt(); keep('skirt',sv,sq,su,.55)
# belts
def belt(name,k,y,dip,h,out,n=8,turn=0,flat_=None):
    vs,qs,us=[],[],[]; N=0
    for i in range(n):
        u,v=uvs(8,2); q=(i+u)/n*2*PI+turn; yy=y+dip*np.sin(q+.3)*-1+(.5-v)*h; rx,rz,cx,_=rings(BODY,yy); lo=np.clip(62-yy,0,20); rx=np.where(yy>60,rx,9.6+lo*.24); rz=np.where(yy>60,rz,11.3+lo*.26); bow=.25*np.sin(v*PI); vs.append(np.stack([np.cos(q)*(rx+out+bow)+cx*(yy>60),yy,-np.sin(q)*(rz+out+bow)],1)); qs.append(grid(8,2)+N); us.append(place(k,(u if i%2 else 1-u)*(1 if k=='belt' or i==1 else .42),.04+.92*v)); N+=len(u)
    keep(name,np.concatenate(vs),np.concatenate(qs),np.concatenate(us),.9,k if False else None)
belt('belt','belt',64,0,3.6,1.1,10,.25); belt('sling','sling',58.6,4.2,3.2,1.5,8,.5)
def on(q,y,out): rx,rz,cx,_=rings(BODY,y); return np.stack([np.cos(q)*(rx+out)+cx,y+0*q,-np.sin(q)*(rz+out)],-1)
# the end of the belt through its buckle, out to a point, and the ring and tongue, each on its own bit of the painting
Q0=.05; per=1/10.2; u,v=uvs(20,8); X=u*5.6; h=1.75*np.where(u>.8,1-(u-.8)/.2*.93,1); keep('tongue',on(Q0+X*per,64.1-(2*v-1)*h-.1*X,2.1+.55*np.sin(u*PI)),grid(20,8),place('buckle',.36+.61*u,.5-(.5-v)*h/1.75*.74),.5,None)
u,v=uvs(28,10); a=u*2*PI; f=v*2*PI; r=.44*(1+.12*np.sin(a*3)); X=np.cos(a)*(1.75+r*np.cos(f)); Y=np.sin(a)*(2.3+r*np.cos(f)); keep('buckle',on(Q0-X*per*-1-.03,64+Y,2.5+r*np.sin(f)),grid(28,10)[:,::-1],place('buckle',.235+X/2.3*.225,.47-Y/2.8*.45))
u,v=uvs(8,4); keep('prong',on(Q0+(.1-1.9*u)*-1*per*-1,64+.1+(.5-v)*.7,3+.3*np.sin(v*PI)),grid(8,4)[:,::-1],place('buckle',.1+.3*u,.42+.14*v),.4,None)
# the long end that hangs down over the skirt, tipped with gold
from scipy.spatial import cKDTree
u,v=uvs(4,22); ext=np.where(v>.93,np.sqrt(np.maximum(0,1-((v-.93)/.07)**2))*.75+.25,1); q=.34+(u-.5)*.2*ext*(1-.35*v)+.05*v; y=65.4-17.5*v; tr=cKDTree(sv[:, [1]]); far=[]
for qq,yy in zip(q,y): m=(abs(sv[:,1]-yy)<2.2)&(abs(near(np.arctan2(-sv[:,2],sv[:,0])-qq))<.3); far.append(np.hypot(sv[m,0],sv[m,2]).max() if m.any() else 10.5)
far=np.maximum(blur(np.array(far).reshape(23,5),(3,1)).ravel()+1.1,np.interp(y,[50,60,66],[0,11.9,12.4])); keep('strap',np.stack([np.cos(q)*far,y,-np.sin(q)*far],1),grid(4,22),place('strap',u,v),.7,None)
# sleeves, linen, gloves; loose hose in wrapped boots
S=SH[0]; tube('sleeve','sleeve',[[S+3,1.7,1.7],[S+1.8,3.9,3.7],[S-2.5,4.8,4.5],[S-9,5,4.7,.2],[EL+3,5.6,5.2],[EL+.6,6,5.6]],S+3,EL+.6,16,30,SH[1],bump=.02,thick=.5,s=5,wild=lambda a,v:.035*v*np.sin(a*4+1))
tube('linen','linen',[[EL+5,3.2,3],[EL+2,3.7,3.5],[EL-2,3.9,3.7],[EL-5,3.7,3.5],[EL-8,3,2.8]],EL+5,EL-8,16,26,SH[1],bump=.05,s=3,wild=lambda a,v:.03*np.sin(v*17+a*1.6+np.sin(a*2)),v0=0,v1=1)
tube('glove','glove',[[EL-4.6,4.9,4.6],[EL-6,4.7,4.4],[EL-9,4,3.8],[EL-12,3.5,3.3],[WR+1,3,2.8],[WR-1.8,3,2.8]],EL-4.6,WR-1.8,18,26,SH[1],bump=.045,s=3,thick=.35,inner='lining')
tube('hose','hose',[[HIP+3,3.8,3.6],[HIP-4,5.2,4.5],[HIP-14,5,4.4,.2],[KNEE+2,5,4.7,.7],[KNEE-4,5.3,5],[21,5.8,5.5,-.2],[17.8,5.4,5.1,-.3],[16.4,3.8,3.8]],HIP+3,16.4,30,28,HW,bump=.035,s=5,wild=lambda a,v:.03*fade(.55,.9,v)*np.sin(v*38+a*1.4+np.sin(a*2)))
tube('cuff','cuff',[[20,4.2,4,-.3],[19.6,4.8,4.6,-.3],[17,5.1,4.9,-.3],[14.4,5.4,5.1,-.4]],20,14.4,6,26,HW,bump=.012,thick=.5,inner='cuff')
tube('boot','boot',[[17,4.1,3.9,-.3],[12,4.1,3.8,-.3],[8,3.6,3.4,-.2],[5,3.7,3.4,0],[2.4,4.1,3.7,.2]],17,2.4,18,26,HW,bump=.045,s=4,wild=lambda a,v:.028*np.sin(v*20+a*2+np.sin(a*2)))
def foot():
    n,m=34,20; u,v=uvs(n,m); t=u; X=-4.4+17.4*t; hi=np.interp(t,[0,.02,.07,.25,.45,.75,.94,.985,1],[0,3,5.2,7.2,5.4,3.5,2.3,1.2,0]); wd=np.interp(t,[0,.02,.08,.3,.62,.82,.95,.985,1],[0,1.7,2.9,3.4,3.9,3.6,2.1,1,0]); a=v*2*PI; c,s=np.cos(a),np.sin(a); Y=np.where(s>0,hi*np.abs(s)**.85,-.05)+0; Y=np.maximum(Y,0); w=wd*np.sign(c)*np.abs(c)**.6; b=light('foot',1-t,1-Y/8.4,3)*.16*fade(.5,2,Y); Z=-(w*(1+b*.3)+t*t*.8); keep('foot',np.stack([X,Y+b,Z-HW],1),grid(n,m),place('foot',.93-.93*t,1-np.clip(Y/8.6,0,1)*.98))
foot()
# the fist: a palm, four fingers and a thumb grown into one skin, the hole of it running ahead of him where a hilt goes
def fist(name='fist',loose=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); n=[72,88 if loose else 64,64]; lo=np.array([-5.2,-13.2 if loose else -9.4,-4.8]); st=.155; X,Y,Z=[lo[i]+st*np.arange(n[i]) for i in range(3)]; X,Y,Z=np.meshgrid(X,Y,Z,indexing='ij'); f=np.full(X.shape,9.)
    def blob(c,r,rot=0,p=2.6,k=.45):
        nonlocal f; x,y=X-c[0],Y-c[1]; z=Z-c[2]; ca,sa=math.cos(rot),math.sin(rot); y,z=ca*y+sa*z,ca*z-sa*y; d=((abs(x/r[0])**p+abs(y/r[1])**p+abs(z/r[2])**p)**(1/p)-1)*min(r); h=np.clip(.5+.5*(f-d)/k,0,1); f=f*(1-h)+d*h-k*h*(1-h)
    d=-1; blob((0,.4,0),(3.3,2,2.9)); reach_=[-.55,.1,0,-.75]
    if loose:   # hanging open: the fingers curl a little toward his leg by their own weight, the last ones most
        blob((.1,-3.0,d*.5),(3.5,3.3,1.75))
        for i in range(4):
            x=2.6-i*1.75; L=reach_[i]; c=.24+.1*i; y,z=-6.0,d*.55
            for n,(l,r) in enumerate(((1.75,.98),(1.45,.9),(1.15,.8))): a=c*(1+.75*n); blob((x-.05*n*(i-1.5),y-math.cos(a)*l*.8+L*.4,z+math.sin(a)*l*.8),(r,l,r),a,2.3,.35); y-=math.cos(a)*l*1.55; z+=math.sin(a)*l*1.55
        blob((3.2,-2.7,d*-.5),(1.2,2.2,1.2),-.3,2.3,.6); blob((3.7,-5.4,d*-1.2),(.98,1.9,.95),-.2,2.3,.4)
    else: blob((.1,-2.4,d*.9),(3.7,3.1,2.3))
    for i in range(0 if loose else 4): x=-2.85+i*1.9; L=.16*abs(i-1.4); blob((x,-5.2+L,d*1.5),(1.02,1.7,1.25),0,2.4,.3); blob((x,-7+L*1.2,d*-.2),(1.02,1.05,1.9),0,2.4,.3); blob((x,-5.3+L,d*-2.1),(1.0,1.6,.95),.12*d,2.4,.28)
    if not loose: blob((3.2,-2.6,d*-1.4),(1.25,2.3,1.35),.35*d,2.3,.5); blob((3.0,-5,d*-2.9),(1.15,1.6,1.05),-.25*d,2.3,.3)
    hole=np.maximum(np.hypot(Y+4.6,Z+.2)-1.25,2.3-abs(X)); f=f if loose else np.maximum(f,-hole); from skimage.measure import marching_cubes as mc; v,t,_,_=mc(f,0); v=v*st+lo
    me=bpy.data.meshes.new('f'); me.from_pydata(v.tolist(),[],t[:,::-1].tolist()); o=bpy.data.objects.new('f',me); bpy.context.collection.objects.link(o); s=o.modifiers.new('s','SMOOTH'); s.iterations=3; s.factor=.4; m=o.modifiers.new('d','DECIMATE'); m.ratio=1500/len(t); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); w=np.zeros(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',w); g=np.zeros(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('vertices',g); w=w.reshape(-1,3).astype(float); g=g.reshape(-1,3)
    w=w*.88; p=w-w.mean(0); g=g if np.einsum('ij,ij->',np.cross(p[g[:,0]],p[g[:,1]]),p[g[:,2]])>0 else g[:,::-1]
    # seen from outside, thumb ahead, as in the picture; the palm side has the same paint
    S=np.clip(.5-w[:,0]/7*.72+(w[:,2])*.035,.07,.8); V=np.clip((1.4-w[:,1])/(12 if loose else 8.8),.03,.93); OUT[name]=(w,g,place('fist',S,V))
fist(); fist('palm',True)
# ---- About his neck: a high collar of mail with a gold rim, the cloak thrown round his shoulders and gathered to the brooch
def collar():
    u,v=uvs(40,4); q=.4+u*(2*PI-.8); e=1-v; op=np.exp(-((np.minimum(u,1-u)/.1)**2)); f=lambda e,o:np.stack([np.cos(q)*(5.7+.7*e+.6*op+o)-.3+.5*e,86.6+6.4*e-1.4*op*e,-np.sin(q)*(6.1+.7*e+o)],1); keep('collar',f(e,0),grid(40,4),place('collar',mir(u*6),.05+.8*v),.7,'collar')
    f2=f(1.07-.14*v,.12); keep('rim',f2,grid(40,4),place('brooch',.35+.3*mir(u*8),.3+.4*v),.9,'brooch')
    n=1; u,v=uvs(3,10)
    for i,x in enumerate((.02,.98)):   # and down its two open edges
        w=np.clip(x+(u-.5)*.03,0,1); q=.4+w*(2*PI-.8); e=1-v; op=np.exp(-((np.minimum(w,1-w)/.1)**2)); keep('rim%d'%i,np.stack([np.cos(q)*(5.7+.7*e+.6*op+.1)-.3+.5*e,86.6+6.4*e-1.4*op*e,-np.sin(q)*(6.1+.7*e+.1)],1),grid(3,10),place('brooch',.4+.2*u,.3+.4*v),1,'brooch')
collar(); PIN=.72; OVER=np.array([[0,7.2,7.8,89.8],[.12,8.8,10.2,90],[.24,9.8,13.4,88.4],[.42,10.9,17,85.8],[.6,11.9,19.4,81.6],[.8,12.4,20.6,75.6],[1,12.8,21.4,69.4],[1.3,13.8,22.8,51.6],[1.65,15.4,24.8,31],[2,17.2,27.2,10]])
def cloak():
    """One cloth from the brooch to the hem. It crosses his breast to the right and ends there at the elbow; behind him, and over his left arm, it goes on down to his heels, torn by the road."""
    nu,nv=150,64; u,t=uvs(nu,nv); w=u*2*PI; a=PIN-w; r=2*PI-w; n=np.random.default_rng(11); left=fade(.1,1.0,r)*(w>PI)
    def deep(w): r=2*PI-w; return np.where(w<PI,.36+.62*fade(0,1.0,w)-.12*fade(1.5,2.1,w)+1.14*fade(2.15,2.95,w),.36+1.64*fade(.18,1.02,r))
    x=np.linspace(0,1,nu+1); tear=.02*np.sin(x*31+1)+.016*np.sin(x*77)+blur(n.normal(size=nu+1),.7)*.02
    for c,b,d in ((.47,.006,.12),(.53,.009,.07),(.585,.007,.15),(.64,.006,.08),(.70,.010,.13),(.755,.006,.07),(.81,.007,.12)): tear=tear-d*np.exp(-((x-c)/b)**2)
    D=deep(x*2*PI); D=D+np.where(D>1.7,tear-.03,0); p=t*np.tile(D,nv+1); m=[Pch(OVER[:,0],OVER[:,i])(p) for i in (1,2,3)]; far=fade(.05,.6,np.minimum(w,r)); low=fade(.3,1.1,p); front=1-fade(1.7,2.5,w); back_=.5-.5*np.cos(a)
    swag=(np.sin(np.minimum(p,1)*8.5-np.minimum(w,r)*2.6+.6)*1.0+.5*np.sin(np.minimum(w,r)*7-p*4))*fade(.05,.3,p)*far*(1-low*(1-front)); roll=1.6*np.sin(np.clip(p/.3,0,1)*PI)*(.5+.5*far); paint=light('cloak',u,p/2,7)*.55*far*front
    hang_=(np.sin(a*8+.7*np.sin(a*3+.5))*2.3+np.sin(a*4.3+1)*1.2)*low*(.45+.55*fade(.9,2,p))*(1-front); arm=2.9*np.exp(-((near(a)-PI/2)/.65)**2)*fade(.4,.75,p); o=swag+roll+paint+hang_+arm
    X=np.cos(a)*(m[0]+o+back_*3.2*fade(.55,1.1,p)); Z=-np.sin(a)*(m[1]+o); Y=m[2]+.7*swag+roll*.8+1.6*back_*(1-fade(0,.9,p)); rx,rz,cx,_=rings(BODY,np.clip(Y,49,86)); q=np.hypot((X-cx)/(rx+1.3),Z/(rz+1.3)); k=np.where((q<1)&(Y<87)&(p>.2),1/np.maximum(q,.5),1); X=cx+(X-cx)*k; Z=Z*k
    v=np.stack([X,Y,Z],1); v=hang(v,grid(nu,nv),np.where(p<.95,1,np.clip(1.5-.55*p,.5,1)),[],24,6,.5); v[:,1]=np.maximum(v[:,1],1.2); keep('cloak',v,grid(nu,nv)[:,::-1],place('cloak',u,p/2),.8,None)
cloak()
def brooch():
    u,v=uvs(28,8); a=u*2*PI; r=np.sin(v*PI/2)*2.4; d=1.2*np.cos(v*PI/2)**.8+.35*(abs(v-.86)<.1); y,z=np.sin(a)*r,np.cos(a)*r; up_=np.array([math.sin(.5)*-math.cos(PIN),math.cos(.5),math.sin(.5)*math.sin(PIN)]); n=np.array([math.cos(.5)*math.cos(PIN),math.sin(.5),-math.cos(.5)*math.sin(PIN)]); s=np.cross(up_,n); g=OUT['cloak'][0]; far=g[abs(g[:,1]-83.4)<2.8]; far=(far@n)[(abs(np.cross(far-[0,83.4,0],n))[:,1]<3)].max(); c=np.array([0,83.4,0]); c=c+n*(far-c@n+.2); keep('brooch',c+d[:,None]*n+y[:,None]*up_+z[:,None]*s,grid(28,8),place('brooch',.5+z/2.4*.44,.5-y/2.4*.44)); 
brooch()
# mail under his arms where the tunic is open, leaves of gold on his breast, and the gold edge that crosses it
u,v=uvs(8,14); yy=79.5-14.5*v; q=PI/2-.12+(u-.5)*(.62*np.sin(np.clip(.06+.9*v**.8,0,1)*PI)+.05); keep('mail',on(q,yy,.38),grid(8,14),place('mail',u,v)); u,v=uvs(4,40)
s=v; q=1.02-1.75*s; y=86.2-20.6*s**1.05; yo=(u-.5)*1.3; keep('edge',on(q+yo*.02,y+yo*.8,.55+.25*np.sin(u*PI)),grid(4,40),place('trim',.2+.5*mir(v*7),.2+.6*u),.3,None)
LEAF=[[0,4.6],[.8,2.4],[2.6,3],[2,1.2],[4,.6],[2.2,-.6],[2.6,-2.6],[.8,-1.8],[0,-4.8],[-.9,-1.8],[-2.7,-2.2],[-2,-.4],[-3.8,1],[-1.9,1.4],[-2.2,3.2],[-.8,2.4]]
for i,(q0,y0,k,r) in enumerate(((.56,78.2,.72,.5),(.24,72.4,.66,-.3))):
    p=np.vstack([[0,0],np.array(LEAF)*k]); c,s_=math.cos(r),math.sin(r); p=p@np.array([[c,-s_],[s_,c]]); n=len(LEAF); keep('leaf%d'%i,on(q0+p[:,0]/12.5*-1,y0+p[:,1],np.r_[1.0,np.full(n,.55)]),np.array([[0,1+j,1+(j+1)%n] for j in range(n)])[:, ::-1],place('leaf',.45+p[:,0]/9*.5,.5-p[:,1]/9*.5),.3,None)
d=dict(np.load('sword.npz')); OUT['sword']=(d['v'],d['f'],d['uv'])
def slim(v,t,uv,ratio):
    bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('s'); me.from_pydata(v.tolist(),[],t.tolist()); l=me.uv_layers.new(); l.data.foreach_set('uv',uv[t.ravel()].ravel().astype('f4')); o=bpy.data.objects.new('s',me); bpy.context.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    w=np.zeros(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',w); g=np.zeros(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('vertices',g); lp=np.zeros(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('loops',lp); q=np.zeros(len(e.loops)*2,'f4'); e.uv_layers[0].data.foreach_get('uv',q); q=np.round(q.reshape(-1,2)[lp],4); w=w.reshape(-1,3)[g]
    un,ix=np.unique(np.round(np.concatenate([w,q],1),4),axis=0,return_inverse=True); return un[:,:3],ix.ravel().reshape(-1,3),un[:,3:]
for k,n in dict(skirt=5600,cloak=11500,body=2000,sleeve=900,glove=1000,hose=900,foot=560,fist=1100,palm=1100,brooch=300).items(): v,t,uv=OUT[k]; OUT[k]=slim(v,t,uv,min(1,n/len(t)))
np.savez('sewn.npz',**{f'{k}_{n}':x for k,o in OUT.items() for n,x in zip('vfu',o)}); print({k:(len(o[0]),len(o[1])) for k,o in OUT.items()},'faces',sum(len(o[1]) for o in OUT.values()))
