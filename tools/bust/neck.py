"""His neck, from under the jaw and behind the ears down into the collar: carried on from what the picture shows of it, over the muscles that are really there."""
import numpy as np,cv2; from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter,map_coordinates
H=.16; A0=np.array([-11.5,-20.,-13.6]); X,Y,Z=np.meshgrid(np.arange(A0[0],7.5,H),np.arange(A0[1],0,H),np.arange(A0[2],13.7,H),indexing='ij'); Q=np.stack([X,Y,Z],-1); az=np.abs(Z)
def sm(a,b,k): q=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-q*q*k*.25
def cut(a,b,k): return -sm(-a,b,k)
def tube(p,r):  # through points on his right side, mirrored on the left
    o=None
    for a,b,ra,rb in zip(p,p[1:],r,r[1:]):
        a,b=np.array(a,float),np.array(b,float); d=b-a; t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(az-a[2])*d[2])/(d@d),0,1); e=np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(az-a[2]-t*d[2])**2)-(ra+(rb-ra)*t); o=e if o is None else sm(o,e,.4)
    return o
def col(y,k): return np.interp(Y,y,k)
ys=[-20,-16.5,-14,-11,-7.5,-4,-2]; cx=col(ys,[-4.4,-4.1,-3.8,-3.3,-2.75,-2.5,-2.5]); rx=col(ys,[5.9,5.35,4.95,4.6,4.5,4.6,4.6]); rz=col(ys,[7.0,5.7,5.0,4.65,4.65,4.8,4.8]); q=np.hypot((X-cx)/rx,Z/rz); s=(q-1)*np.minimum(rx,rz)*.95   # narrower than the jaw, and leaning forward toward the head
s=sm(s,tube([(-2.9,-2.2,5.0),(-1.7,-7,4.15),(.1,-12,2.35),(1.05,-15.7,.95)],[.95,1.0,.85,.45]),1.0)               # from behind the ear to the notch between the collarbones
s=sm(s,tube([(-5.9,-3,1.9),(-6.5,-8,2.9),(-6.3,-11.5,5.0),(-5.6,-14.2,8.6),(-4.9,-16.2,13.5)],[1.3,1.6,1.8,1.9,1.9]),2.4)   # the shoulder muscle, rising in a curve to the back of the skull
s=sm(s,tube([(1.45,-8.2,0),(1.35,-11.5,0),(.35,-16.2,0)],[.95,1.05,.85]),1.3); s=sm(s,tube([(2.0,-10.7,.2),(1.8,-11.8,.15)],[.5,.4]),.9)   # the windpipe, and the Adam's apple on it
s=sm(s,tube([(-2.0,-2.4,4.9),(-1.5,-5.0,4.55),(.3,-6.9,3.6),(3.2,-7.9,1.7),(4.2,-8.0,0)],[1.1,1.25,1.15,.95,.9]),2.6)   # the soft skin beneath the jaw, which carries its line over into the neck
s=sm(s,tube([(1.0,-16.3,1.25),(-.1,-15.9,6),(-2.6,-15.7,12)],[.62,.58,.55]),1.1)                                     # collarbones
s=cut(s,tube([(1.45,-16.0,0),(2.2,-15.8,0)],[.4,.5]),.8)
s=np.maximum(np.maximum(s,Y+2.2),-19.2-Y)
v,f,_,_=marching_cubes(np.ascontiguousarray(s).astype('f4'),0,spacing=(H,H,H)); v=v+A0; S=np.asarray(s); idx=((v-A0)/H).T
n=np.stack([map_coordinates(g,idx,order=1) for g in np.gradient(S,H)],1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-6; hol=np.zeros(len(v))
for d,w in ((.5,.5),(1.2,.5)): hol+=w*np.clip(1-map_coordinates(S,((v+n*d-A0)/H).T,order=1,mode='nearest')/d,0,1)
import bpy; from shot import mesh
bpy.ops.wm.read_factory_settings(use_empty=True); o=mesh('n',v,f); m=o.modifiers.new('s','SMOOTH'); m.iterations=4; m.factor=.5; m=o.modifiers.new('d','DECIMATE'); m.ratio=3400/len(f); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); w=np.zeros(len(e.vertices)*3,'f4'); e.vertices.foreach_get('co',w); g=np.zeros(len(e.loop_triangles)*3,'i4'); e.loop_triangles.foreach_get('vertices',g); w=w.reshape(-1,3); w=np.stack([w[:,0],w[:,2],-w[:,1]],1); g=g.reshape(-1,3); c=w[g].mean(1); g=g[(c[:,1]<-2.5)&(c[:,1]>-19)]; u_,i=np.unique(g,return_inverse=True); w,g=w[u_],i.reshape(-1,3); p=w[g]-w.mean(0); g=g if np.einsum('ij,ij->',np.cross(p[:,0],p[:,1]),p[:,2])>0 else g[:,::-1]
# its paint: laid on like a sleeve, both sides alike, darker under the jaw and in the hollows
a=np.abs(np.arctan2(w[:,2],w[:,0]+2.6))/np.pi; b=(w[:,1]+19.2)/17.2; W,HH=316,232; uv=np.stack([(368+3+a*(W-6))/688,1-(674+4+3+(1-b)*(HH-6))/914],1)
av=np.abs(np.arctan2(v[:,2],v[:,0]+2.6))/np.pi*(W-1); bv=(1-(v[:,1]+19.2)/17.2)*(HH-1); acc=np.zeros((HH,W)); cn=np.zeros((HH,W)); ii=(bv.clip(0,HH-1).astype(int),av.clip(0,W-1).astype(int)); np.add.at(acc,ii,hol); np.add.at(cn,ii,1); hm=gaussian_filter(acc,4)/(gaussian_filter(cn,4)+1e-4)
r=np.random.default_rng(4).standard_normal((HH,W)); g1=gaussian_filter(r,9); g1/=g1.std(); g2=gaussian_filter(r,(1.2,3)); g2/=g2.std(); y=np.linspace(-2,-19.2,HH)[:,None]*np.ones((1,W)); jaw=np.clip((y+13)/6,0,1)*np.clip((-2.5-y)/3,0,1); val=1.05-.12*jaw-.30*np.clip(hm-.02,0,.5)+.02*g1+.016*g2; rose=.22*np.clip(hm,0,.5)+.03*jaw+.02*g1
im=np.stack([128*val*(1-.55*rose),128*val*(1-.42*rose),128*val*(1-.02*rose)],-1); cv2.imwrite('neckskin.png',im.clip(0,255).astype('u1')); np.savez('neck.npz',v=w,f=g,uv=uv.astype('f4')); print('neck',len(w),len(g))
