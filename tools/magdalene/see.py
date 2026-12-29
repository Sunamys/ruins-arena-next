import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; D=sys.argv[1]; j=np.load(D+'/joined.npz'); U=np.load(D+'/lay.npz')['U'].astype(float); A=cv2.imread(D+'/paint.png')[...,::-1]; P,F=j['P'],j['F']; r=lambda P:np.stack([-P[:,2],-P[:,0],P[:,1]],1)
def raster(yaw,c,span,w,h): # with its paint
    a=np.radians(yaw); V=r(P); d=np.array([np.sin(a),-np.cos(a),0]); R=np.array([np.cos(a),np.sin(a),0]); q=V-np.array(c); k=h/span; X=(q@R)*k+w/2; Y=h/2-q[:,2]*k; Z=q@d; n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); n=unit(n)@d; im=np.full((h,w,3),[255.,0,255.]); zb=np.full((h,w),-1e9)
    for i in np.flatnonzero(n>0):
        x,y,z=X[F[i]],Y[F[i]],Z[F[i]]; x0,x1,y0,y1=max(0,int(x.min())),min(w-1,int(x.max())+1),max(0,int(y.min())),min(h-1,int(y.max())+1)
        if x0>x1 or y0>y1: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); D_=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if abs(D_)<1e-9: continue
        b=((gx-x[0])*(y[2]-y[0])-(x[2]-x[0])*(gy-y[0]))/D_; c_=((x[1]-x[0])*(gy-y[0])-(gx-x[0])*(y[1]-y[0]))/D_; a_=1-b-c_; ok=(a_>=-1e-6)&(b>=-1e-6)&(c_>=-1e-6); zz=a_*z[0]+b*z[1]+c_*z[2]; s=zb[y0:y1+1,x0:x1+1]; ok&=zz>s
        if not ok.any(): continue
        s[ok]=zz[ok]; u=a_[ok][:,None]*U[i,0]+b[ok][:,None]*U[i,1]+c_[ok][:,None]*U[i,2]; im[y0:y1+1,x0:x1+1][ok]=A[np.clip(((1-u[:,1])*len(A)).astype(int),0,len(A)-1),np.clip((u[:,0]*len(A)).astype(int),0,len(A)-1)]*(.62+.38*n[i])
    return im[...,::-1].astype(np.uint8)
s=[eval(q) for q in sys.argv[4:]]; cv2.imwrite(sys.argv[3],np.hstack([raster(*q) for q in s]))
