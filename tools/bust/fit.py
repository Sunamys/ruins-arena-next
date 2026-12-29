"""Bends the head until the points of its face lie where they do in the picture, and lays the picture's paint on it."""
import os; import numpy as np,cv2,sys,subprocess; from scipy.interpolate import RBFInterpolator; from scipy.ndimage import gaussian_filter; from meet import find
turns=int(sys.argv[1]) if len(sys.argv)>1 else 3
r=np.load('ref.npz'); LR,MR=r['L'],r['M'][:3,:3]; ref=cv2.imread('ref.png').astype('f4')
d=dict(np.load('head.npz')); v=d['v'].astype(float); f=d['f']
def normals(v):
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]; q=np.cross(b-a,c-a); n=np.zeros_like(v); [np.add.at(n,f[:,k],q) for k in range(3)]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; return n if n[v[:,0].argmax(),0]>0 else -n
def shoot(v,pic): np.savez('t.npz',v=v.astype('f4'),f=f); subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'ortho.py'),'t.npz',pic,'t.png'],capture_output=True); return find(cv2.imread('t.png'))
def onto(v,zy):
    n=normals(v); ok=n[:,0]>.05; V=v[ok]; o=[]
    for z,y in zy:
        q=np.hypot(V[:,2]-z,V[:,1]-y); m=q<max(.22,np.sort(q)[6]); xs=V[m,0]; o.append(xs[xs>xs.max()-.5].mean())
    return np.array(o)
front=lambda L,M:np.stack([L[:,0],-L[:,1],-L[:,2]],1)@M
def paint(v,L):
    """The picture, moved onto the flat map of the face: a place across and up, to a place in the picture."""
    P=np.stack([-(L[:,0]-500)/44,-(L[:,1]-500)/44],1); W,H=688,848; gz,gy=np.meshgrid(np.linspace(-8.6,8.6,W),np.linspace(10.6,-10.6,H)); keep=np.arange(468)
    G=RBFInterpolator(P[keep],LR[keep,:2],kernel='thin_plate_spline',smoothing=2e-3); c=np.stack([gz.ravel(),gy.ravel()],1); m=G(np.clip(c,[-7.4,-10],[7.4,6.5])).reshape(H,W,2).astype('f4')
    poly=np.array([(470,95),(500,132),(560,175),(618,222),(645,300),(655,380),(652,440),(636,500),(575,592),(505,655),(440,695),(345,700),(292,664),(236,590),(186,490),(142,420),(116,330),(112,262),(118,225),(200,218),(250,204),(330,180),(400,135)])*1.32+[0,150]
    mk=np.zeros(ref.shape[:2],'f4'); cv2.fillPoly(mk,[poly.astype('i4')],1); mk=cv2.GaussianBlur(cv2.erode(mk,np.ones((25,25))),(0,0),11)
    img=cv2.remap(ref,m,None,cv2.INTER_AREA if 0 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); a=cv2.remap(mk,m,None,cv2.INTER_LINEAR); return img,a,(gz,gy)
pic='face.png'; L,b,M=shoot(v,pic)
back=v[(v[:,0]<-3.5)|(v[:,1]<-10)|(v[:,1]>8.6)]; back=np.vstack([back,back*[1,1,-1]]); back=back[np.random.default_rng(0).choice(len(back),160,replace=False)]; mirr=None
mir=None
for k in range(turns):
    own=np.stack([-(L[:,0]-500)/44,-(L[:,1]-500)/44],1); X=onto(v,own); A=np.stack([X,own[:,1],own[:,0]],1)
    if mir is None: mir=np.array([np.argmin(np.hypot(own[:,0]+p[0],own[:,1]-p[1])) for p in own])
    # The head in the picture is turned. On a face that looks straight ahead every pair of points, left and right, has its middle on one line. Turned, the middles of the pairs that stand further out (the nose) slide to the side, and by how much tells how far he is turned.
    core=np.arange(468); U=np.stack([-LR[:,0],-LR[:,1]],1)
    if k==0: dep0=X.copy()
    dep=(X+X[mir])/2; dep=.5*dep+.5*(dep0+dep0[mir])/2
    mid,dy=(U+U[mir])/2,U-U[mir]; ok=core[(np.abs(own[core,0])>.4)]; roll=np.arctan(np.polyfit(dy[ok,0],dy[ok,1],1)[0]) if 0 else np.arctan((dy[ok,0]*dy[ok,1]).sum()/(dy[ok,0]**2).sum()); c_,s_=np.cos(-roll),np.sin(-roll); U=U@np.array([[c_,s_],[-s_,c_]]); mid=(U+U[mir])/2
    G=np.stack([dep,own[:,1],np.ones(len(dep))],1)[core]; w=1/(1+(np.linalg.lstsq(G,mid[core,0],rcond=None)[0]@G.T-mid[core,0])**2/60); q=np.linalg.lstsq(G*w[:,None],mid[core,0]*w,rcond=None)[0]
    wide=np.abs(U[core,0]-U[mir][core,0]).sum()/np.abs(own[core,0]-own[mir][core,0]).sum(); yaw=np.arctan2(q[0],wide); print('turned by %.1f degrees, tilted by %.1f'%(np.degrees(yaw),np.degrees(roll)))
    Z=U[:,0]-q[0]*dep-q[1]*own[:,1]-q[2]; Y=U[:,1]; s=wide if k==0 else s; Z=Z/s
    if k==0: a_=np.polyfit(Y[core],own[core,1],1); ys=.5*(1/s)+.5*a_[0]; yc=own[core,1].mean()-ys*Y[core].mean(); print('height to width kept at',round(ys*s,3))
    Y=Y*ys+yc; Zs=(Z-Z[mir])/2; Ys=(Y+Y[mir])/2; keep=.22; Z=Zs+(Z-Zs)*keep; Y=Ys+(Y-Ys)*.45
    T=np.stack([X*0,Y,Z],1); D=np.zeros_like(A); D[:,1:]=T[:,1:]-A[:,1:]
    if k==0: P3=front(LR,MR@M[:3,:3].T); O3=front(L,np.eye(3)); td,od=P3[:,2]*ys,O3[:,2]/44; t_=(td-np.median(td))-(od-np.median(od)); t_=(t_+t_[mir])/2; D[:,0]=.5*np.clip(t_,-1,1); print('depth moves up to',np.abs(D[:,0]).max().round(2))
    e=np.hypot(D[:,1],D[:,2]); print(k,'off by, in units (head is 19 high): mean %.3f worst twentieth %.3f'%(e.mean(),np.percentile(e,95)))
    pts=np.vstack([A[core],back]); mov=np.vstack([D[core],np.zeros_like(back)]); u,i=np.unique(pts.round(3),axis=0,return_index=True)
    F=RBFInterpolator(pts[i],mov[i],kernel='linear',smoothing=.02,neighbors=60); near=(v[:,0]>-4.5)&(v[:,1]>-10.2); dv=np.zeros_like(v); w=np.clip((v[near,0]+4.5)/4,0,1)[:,None]; dv[near]=F(v[near])*w; v=v+dv
    # after the first bend it wears the picture itself, which the tool reads as the same face
    L2=np.array(L); g=A+RBFInterpolator(pts[i],mov[i],kernel='linear',smoothing=.03,neighbors=80)(A); L2[:,0]=500-g[:,2]*44; L2[:,1]=500-g[:,1]*44
    img,a,(gz,gy)=paint(v,L2); fill=np.array([0x92,0xb4,0xdc],'f4'); lo=cv2.GaussianBlur(img*a[...,None],(0,0),40)/(cv2.GaussianBlur(a,(0,0),40)[...,None]+1e-3); t=np.clip(cv2.GaussianBlur(a,(0,0),40)*3,0,1)[...,None]; base=lo*t+fill*(1-t); out=img*a[...,None]+base*(1-a[...,None]); cv2.imwrite('worn.png',out.clip(0,255)); pic='worn.png'
    L,b,M=shoot(v,pic)
own=np.stack([-(L[:,0]-500)/44,-(L[:,1]-500)/44],1); e=np.hypot(own[:468,1]-T[:468,1],own[:468,0]-T[:468,2]); print('eyes from the nose, left and right:',np.abs(own[468,0]-own[1,0]).round(2),np.abs(own[473,0]-own[1,0]).round(2)); print('end: mean %.3f worst twentieth %.3f'%(e.mean(),np.percentile(e,95)),{q:round(b[q],2) for q in ('browDownLeft','browDownRight','eyeSquintLeft','eyeSquintRight','mouthPucker','browOuterUpLeft','eyeWideLeft')})
# how a place on him, in three dimensions, lies in the picture: for tracing the ears, the crown and the hair
X=onto(v,own); A=np.stack([X,own[:,1],own[:,0],np.ones(len(X))],1)[:468]; cam=np.linalg.lstsq(A,LR[:468,:2]+[100,360],rcond=None)[0].T; print('camera',cam.round(2).tolist(),'px to a unit',np.linalg.norm(cam[:,:3],axis=1).round(1),'left over',np.abs(A@cam.T-LR[:468,:2]-[100,360]).mean().round(1)); np.savez('cam.npz',cam=cam)
np.savez('fitted.npz',v=v.astype('f4'),f=f,n=normals(v).astype('f4'),ao=d['ao'],L=L); np.savez('worn.npz',a=a)
im=cv2.imread('t.png'); cv2.imwrite('fit.png',np.hstack([cv2.resize(cv2.imread('ref.png')[150:1100],None,fx=1,fy=1),im[25:975]]))
