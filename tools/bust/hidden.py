"""What nobody can see is taken away where the head and the neck run into each other: otherwise the line of ink shows through along his jaw."""
import bpy, numpy as np
from mathutils.bvhtree import BVHTree
def deep(v,f,w):
    """How far each point lies beneath another closed skin."""
    t=BVHTree.FromPolygons([tuple(map(float,p)) for p in w[0]],[tuple(map(int,q)) for q in w[1]]); o=[]
    for p in v: q,n,_,far=t.find_nearest(tuple(map(float,p))); o.append(-(p-np.array(q))@np.array(n) if far<8 else -9)
    return np.array(o)
def trim(v,f,uv,w,least): d=deep(v,f,w); f=f[~(d[f]>least).all(1)]; u,i=np.unique(f,return_inverse=True); return v[u],i.reshape(-1,3),uv[u]
