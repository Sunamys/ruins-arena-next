"""What Blender shapes on Magdalene: stretched places relaxed, feet closed into one clean piece."""
import bpy,numpy as np
def _new(V,F):
    bpy.ops.wm.read_factory_settings(use_empty=True); m=bpy.data.meshes.new('m'); m.from_pydata(np.asarray(V).tolist(),[],np.asarray(F).tolist()); o=bpy.data.objects.new('m',m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); return o
def _out(o): e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.array([v.co for v in e.vertices]); e.calc_loop_triangles(); return V,np.array([t.vertices[:] for t in e.loop_triangles])
def relax(V0,V1,F,w,factor=.5,times=12):
    """Corrective smoothing: the shape she was modeled in (V0) is kept as she is bent into another (V1)."""
    o=_new(V0,F); assert len(o.data.vertices)==len(V0); o.shape_key_add(name='Basis'); k=o.shape_key_add(name='bent'); k.data.foreach_set('co',np.asarray(V1,np.float32).ravel()); k.value=1; g=o.vertex_groups.new(name='w')
    for q in range(1,11): i=np.flatnonzero(np.round(w*10)==q); len(i) and g.add(i.tolist(),q/10,'REPLACE')
    m=o.modifiers.new('c','CORRECTIVE_SMOOTH'); m.factor=factor; m.iterations=times; m.smooth_type='SIMPLE'; m.rest_source='ORCO'; m.vertex_group='w'; m.use_only_smooth=False; return _out(o)[0]
def foot(V,F,c,faces=900):
    """A closed foot and ankle, laid over the pieces of hers: rows of rings from the sole up, drawn onto it and smoothed."""
    rng=np.random.RandomState(1); t=V[F]; a=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1); i=rng.choice(len(F),40000,p=a/a.sum()); b=rng.dirichlet([1,1,1],40000); p=(t[i]*b[...,None]).sum(1)
    most=np.interp(p[:,1],[0,1.5,2.5,4,6,8,12],[11,11,9.8,6.9,4.3,3.3,3.1]); p=p[(p[:,0]<most)&(abs(p[:,2]-c[2])<3.)&(p[:,1]<14)]; ys=np.r_[p[:,1].min(),.35,np.arange(.8,7.,.42),7.6,8.4,9.4,10.6,12.,13.2]; K=40; th=np.arange(K)/K*2*np.pi; R=np.zeros((len(ys),K)); mid=np.stack([np.interp(ys,[0,3,7,13],[2.,1.4,c[0],c[0]]),np.full(len(ys),c[2])],1)
    for r,y in enumerate(ys):
        q=p[abs(p[:,1]-y)<.4]; q=q[:,[0,2]]-mid[r]; an=np.arctan2(q[:,1],q[:,0]); d=np.hypot(*q.T)
        for k,x in enumerate(th): m=abs((an-x+np.pi)%(2*np.pi)-np.pi)<.16; R[r,k]=np.percentile(d[m],85) if m.sum()>3 else np.nan
    for r in range(len(ys)): ok=~np.isnan(R[r]); R[r]=np.interp(th,np.r_[th[ok]-2*np.pi,th[ok],th[ok]+2*np.pi],np.tile(R[r][ok],3))
    from scipy.ndimage import median_filter,gaussian_filter1d; R=median_filter(np.hstack([R]*3),size=(3,5),mode='nearest')[:,K:2*K]
    P=np.stack([mid[:,:1]+np.cos(th)*R,np.repeat(ys[:,None],K,1),mid[:,1:]+np.sin(th)*R],-1); n=len(ys); P=np.vstack([P.reshape(-1,3),[[mid[0,0],ys[0],mid[0,1]]]]); f=[(r*K+k,(r+1)*K+k,(r+1)*K+(k+1)%K,r*K+(k+1)%K) for r in range(n-1) for k in range(K)]+[(n*K,k,(k+1)%K) for k in range(K)]
    o=_new(P,F=f) if 0 else _new(P,f if 0 else [t for q in f for t in ((q,) if len(q)==3 else ((q[0],q[1],q[2]),(q[0],q[2],q[3])))])
    s=o.modifiers.new('s','LAPLACIANSMOOTH'); s.iterations=3; s.lambda_factor=.25; s.use_volume_preserve=True; d=o.modifiers.new('d','DECIMATE'); d.ratio=faces/len(o.data.polygons); V2,F2=_out(o); V2[:,1]=np.maximum(V2[:,1],0.02); q=V2[F2]; nn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); 
    if (nn*(q.mean(1)-[1.5,5,c[2]])).sum()<0: F2=F2[:,::-1]
    return V2,F2
def smooth(P,F,times=4):
    """A tube smoothed without growing thinner."""
    o=_new(P,F); s=o.modifiers.new('s','LAPLACIANSMOOTH'); s.iterations=times; s.lambda_factor=.4; s.use_volume_preserve=True; return _out(o)
def rings(R): # triangles between rows of rings, given as rows x around x 3, facing out
    n,K=R.shape[:2]; f=np.array([t for r in range(n-1) for k in range(K) for t in ((r*K+k,(r+1)*K+k,(r+1)*K+(k+1)%K),(r*K+k,(r+1)*K+(k+1)%K,r*K+(k+1)%K))]); P=R.reshape(-1,3); q=P[f]; c=R.mean(1)[np.minimum(f[:,0]//K,n-1)]; return f if (np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])*(q.mean(1)-c)).sum()>0 else f[:,::-1]
