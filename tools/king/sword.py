"""Excalibur from the owner's picture: stood upright, its hidden half made from the half that shows, then raised into a solid in Blender. Writes sword.npz (v, f, uv) and sword.png."""
import bpy,math,os,sys,numpy as np; from PIL import Image; from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as blur,label,binary_fill_holes as fill; from skimage.measure import marching_cubes
D=os.path.dirname(os.path.abspath(__file__)); K=.112*1.1   # units to a pixel of the picture; he holds it a little toward us, so it is a little longer than it looks
im=Image.open(D+'/king.webp').convert('RGB'); T,P=(57.,908.),(446.6,549.5); a=math.degrees(math.atan2(T[1]-P[1],P[0]-T[0])); c=((T[0]+P[0])/2*3,(T[1]+P[1])/2*3); L=math.hypot(P[0]-T[0],P[1]-T[1])*3
r=im.resize((3072,3072),Image.LANCZOS).rotate(90-a,center=c,resample=Image.BICUBIC,fillcolor='white'); W=840; s=np.asarray(r.crop((int(c[0]-420),int(c[1]-L/2-90),int(c[0]+420),int(c[1]+L/2+40)))).astype(float); H=len(s)
paper=np.array([246,245,241.]); far=np.abs(s-paper).max(2); sat=s.max(2)-s.min(2)
ys,xs=np.mgrid[0:H,0:W]; dark=(blur(far,1.2)>34)|(blur(sat,1.5)>26)
def mid(y0,y1): m=dark[y0:y1,270:560]; n=m.sum(1)>40; return np.array([[y0+i,270+np.where(m[i])[0].mean()] for i in np.where(n)[0]])
q=mid(560,1500); k,b=np.polyfit(q[:,0],q[:,1],1); axis=lambda y:k*y+b; print('axis',round(k,4),round(axis(260),1),round(axis(1600),1),'size',H)
# straight up and down about its own middle
from scipy.ndimage import map_coordinates as at
half=370; X=np.arange(-half,half+1); Y=np.arange(H); gx=axis(Y)[:,None]+X[None]; gy=np.repeat(Y[:,None],len(X),1)-k*X[None]
s=np.stack([at(s[...,i],[gy,gx],order=1,mode='nearest') for i in range(3)],-1); far=np.abs(s-paper).max(2); sat=s.max(2)-s.min(2); dark=(blur(far,1.2)>30)|(blur(sat,1.5)>24)
G0,G1=196,425   # the guard: its left arm is whole, the right one ends behind his clothes
flip=s[:,::-1]; fd=dark[:,::-1]; w=np.clip((X-60)/20,0,1)[None,:,None]; g=slice(G0,G1); s[g]=s[g]*(1-w)+flip[g]*w; dark[g]=np.where(X>70,fd[g],dark[g])
m=dark.copy(); m[:G0]=False; m[G1:]&=np.abs(X)<84; n,_=label(m); big=np.bincount(n.ravel())[1:].argmax()+1; m=fill(n==big); m=edt(m)>2.2
Y0=H; tipy=np.where(m.any(1))[0].max()
# the grip goes on under his hand: its own wrapping again, and one of the lilies of the guard for a pommel
up=230; top=np.full((up,len(X),3),paper); tm=np.zeros((up,len(X)),bool); wrap=s[118:196,half-36:half+36]; 
S=np.concatenate([top,s]); M=np.concatenate([tm,m]); O=up
edge=np.arange(-36,36)
for y in range(70,O+G0+10):
    j=(y-60)%150; j=j if j<75 else 149-j; hw=30+3.5*math.sin((y-70)/(O+G0-60)*math.pi); x=np.abs(X)<=hw; line=wrap[min(77,j)]; ok=np.abs(edge)<24; S[y,x]=np.stack([np.interp(X[x]/hw*23,edge[ok],line[ok,i]) for i in range(3)],-1); M[y]|=x
# the pommel: a lily of the guard turned a quarter, its tip down, whole on both sides
end=np.where(M[O+205:O+305].any(0))[0].min(); arm=slice(O+190,O+320); n=104; lil,lm=S[arm,end:end+n].transpose(1,0,2),M[arm,end:end+n].T; mid_=int(round((np.where(lm.any(0))[0][[0,-1]]).mean())); r=min(mid_,lm.shape[1]-1-mid_)
part,pm=lil[:,mid_-r:mid_+1],lm[:,mid_-r:mid_+1]; lil=np.concatenate([part,part[:,-2::-1]],1); lm=np.concatenate([pm,pm[:,-2::-1]],1); y0=70-n+6; pad=max(0,8-y0); S=np.concatenate([np.full((pad,len(X),3),paper),S]); M=np.concatenate([np.zeros((pad,len(X)),bool),M]); O+=pad; y0+=pad; b=(slice(y0,y0+n),slice(half-r,half+r+1)); S[b]=np.where(lm[...,None],lil,S[b]); M[b]|=lm
ring=S[O+225:O+275,half-250:half-120].reshape(-1,3); ring=ring[(ring.sum(1)>250)&(ring[:,0]>ring[:,2]+40)]; tone=np.median(ring,0)
for y,hw in ((y0+n+2,40),(O+G0-12,42)): z=slice(y-9,y+9); q=np.abs(X)<hw; yy_=np.cos(np.arange(-9,9)/9*1.2)[:,None,None]; S[z]=np.where(q[None,:,None],tone*(.55+.75*yy_*np.cos((X/hw).clip(-1,1)*1.2)[None,:,None]),S[z]); M[z]|=q[None]
# the blade's edges run true
from scipy.ndimage import gaussian_filter1d as soft
rows=np.arange(O+400,np.where(M.any(1))[0].max()+1); ex=np.array([[X[M[y]].min(),X[M[y]].max()] if M[y].any() else [0,0] for y in rows]).astype(float); keep=np.clip((rows-rows[0]-70)/30,0,1)*np.clip((rows[-1]-rows-4)/20,0,1)
for i in (0,1):
    from scipy.ndimage import median_filter; ex[:,i]=ex[:,i]*(1-keep)+soft(median_filter(ex[:,i],41,mode='nearest'),9,mode='nearest')*keep
for y,(l,r_) in zip(rows,ex): M[y]=(X>=l)&(X<=r_)&(M[y]|(y>O+470))
# paint spread past the edge, so that no paper shows
inner=edt(M)>np.where(np.arange(len(M))[:,None]<O+430,4.5,3); i=edt(~inner,return_distances=False,return_indices=True); S=S[i[0],i[1]]
tip=np.where(M.any(1))[0].max(); hilt=O+300   # where the blade comes out of the gold
d=edt(M); lum=blur(S.mean(2),2.2)/255; Yy=np.arange(len(S))[:,None]; gold=np.clip((O+520-Yy)/8,0,1)
hollow=np.clip((np.abs(X)[None]-20)/9,0,1); blade=np.minimum(9,.8+d*.42)*(.62+.38*hollow); round_=np.sqrt(np.minimum(d,30)*36.)*.8+16*(lum-.35)
yy=len(S); boss=((np.abs(X)[None]<74)&(Yy>O+205)&(Yy<O+520)); isgold=(Yy<O+425)|((np.abs(X)[None]<(O+520-Yy)*.42+4)&(Yy<O+520)); h=np.where(isgold,np.maximum(round_,blade+3),blade); h=blur(np.where(M,h,0),1.6)*M
stone=np.hypot(X[None]+0,(Yy-(O+262))*.9)<17; h=np.where(stone,h+5,h)
step=3; hs=h[::step,::step]; Z=np.arange(-15,16); vol=(np.pad(hs,2)[...,None]/step-np.abs(Z)[None,None]); v,f,_,_=marching_cubes(vol,0); v=v-[2,2,15]; v*=step
bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('sword'); me.from_pydata(v.tolist(),[],f.tolist()); o=bpy.data.objects.new('sword',me); bpy.context.collection.objects.link(o)
mo=o.modifiers.new('s','SMOOTH'); mo.factor=.4; mo.iterations=2; mo=o.modifiers.new('d','DECIMATE'); mo.ratio=float(sys.argv[1] if len(sys.argv)>1 else 5200)/len(f); mo.use_symmetry=True; mo.symmetry_axis='Z'
e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v=np.zeros(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',v); v=v.reshape(-1,3); f=np.zeros(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('vertices',f); f=f.reshape(-1,3)
uv=np.stack([v[:,1]/S.shape[1],1-v[:,0]/S.shape[0]],1); zero=O+118   # the middle of his right hand
V=np.stack([(v[:,1]-half)/3*K,(v[:,0]-zero)/3*K,v[:,2]/3*K],1); p=V-V.mean(0); f=f if np.einsum('ij,ij->',np.cross(p[f[:,0]],p[f[:,1]]),p[f[:,2]])>0 else f[:,::-1]
Image.fromarray(S.clip(0,255).astype('u1')).save('sword.png'); np.savez('sword.npz',v=V,f=f,uv=uv); print('points',len(V),'faces',len(f),'from',V[:,1].min().round(1),'to',V[:,1].max().round(1),'broad',np.abs(V[V[:,1]>30][:,0]).max().round(2),'guard',np.abs(V[:,0]).max().round(1),'deep',np.abs(V[:,2]).max().round(2))
