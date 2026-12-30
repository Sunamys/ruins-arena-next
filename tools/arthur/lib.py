import numpy as np,cv2
unit=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def sample(A,u): H,W=A.shape[:2]; return A[np.clip((u[:,1]*H).astype(int),0,H-1),np.clip((u[:,0]*W).astype(int),0,W-1)]
def splat(P,N,C,view,center,span,w,h,lit=.35,tilt=0,dot=2): # P points, C rgb 0-255, view=degrees to the left of front (front faces -y)
    a=np.radians(view); d=np.array([np.sin(a),-np.cos(a),0]); r=np.array([np.cos(a),np.sin(a),0]); up=np.array([0,0,1.]); t=np.radians(tilt); d,up=d*np.cos(t)+up*np.sin(t),up*np.cos(t)-d*np.sin(t)
    q=P-np.array(center); k=h/span; x=(q@r)*k+w/2; y=h/2-(q@up)*k; z=q@d; m=(x>=0)&(x<w-dot)&(y>=0)&(y<h-dot); f=N@d; m&=f>-.05; I=np.flatnonzero(m); I=I[np.argsort(z[I])]
    im=np.full((h,w,3),235,np.uint8); c=np.clip(C[I]*(1-lit+lit*np.clip(f[I],0,1)[:,None]),0,255).astype(np.uint8); xi,yi=x[I].astype(int),y[I].astype(int)
    zb=np.full((h,w),-1e9); 
    for dx in range(dot):
        for dy in range(dot): np.maximum.at(zb,(yi+dy,xi+dx),z[I])
    for dx in range(dot):
        for dy in range(dot): ok=z[I]>=zb[yi+dy,xi+dx]-span*.004; im[(yi+dy)[ok],(xi+dx)[ok]]=c[ok]
    return im[...,::-1].copy()
def draw(V,F,C,view,center,span,w,h,lit=.5,tilt=0,mask=None,edge=False,zup=2):
    a=np.radians(view); d=np.array([np.sin(a),-np.cos(a),0]); r=np.array([np.cos(a),np.sin(a),0]); up=np.array([0,0,1.]); t=np.radians(tilt); d,up=d*np.cos(t)+up*np.sin(t),up*np.cos(t)-d*np.sin(t)
    if mask is not None: F,C=F[mask],C[mask]
    q=V-np.array(center); k=h/span; p=np.stack([(q@r)*k+w/2,h/2-(q@up)*k],1); z=q@d; n=unit(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])); f=n@d; o=np.argsort(z[F].mean(1)); im=np.full((h,w,3),235,np.uint8); c=np.clip(C*(1-lit+lit*np.abs(f))[:,None],0,255)[:,::-1]
    pp=np.round(p*8).astype(np.int32); vis=(p[F][:,:,0].max(1)>0)&(p[F][:,:,0].min(1)<w)&(p[F][:,:,1].max(1)>0)&(p[F][:,:,1].min(1)<h)
    for i in o[vis[o]]:
        cv2.fillConvexPoly(im,pp[F[i]],c[i].tolist(),cv2.LINE_8,3)
        if edge: cv2.polylines(im,[pp[F[i]]],True,(c[i]*.6).tolist(),1,cv2.LINE_8,3)
    return im
PAL=np.array([[90,220,90],[225,205,150],[200,40,30],[250,140,200],[60,60,90],[240,170,30],[90,160,240]],float)
