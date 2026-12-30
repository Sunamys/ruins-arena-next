"""Which piece of clothing every face of the heavy model is, for one solid color a piece: 0 blue tunic, 1 gold trim, 2 belt, 3 cream (sleeves, trousers), 4 gloves, 5 boots, 6 boot tops, 7 the rest (as Meshy painted it)."""
import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from scipy.spatial import cKDTree
D=sys.argv[1]; h=np.load(D+'/heavy.npz'); C,N,col=h['C'],h['N'],h['col']; t=np.load(D+'/thin.npz'); V,F=t['V'].astype(float),t['F']; e=np.load(D+'/tcol.npz'); L=np.load(D+'/lab.npz')['L']; HL=L[cKDTree(np.hstack([e['C'],e['N']*.03])).query(np.hstack([C,N*.03]),workers=4)[1]]; x,y,z=C.T
hsv=lambda c:cv2.cvtColor(np.asarray(c,np.float32)[None],cv2.COLOR_RGB2HSV)[0]
b=np.flatnonzero((HL==0)|(HL==6)); T=cKDTree(C[b]); q=T.query(C[b],k=20,workers=4)[1]; a=hsv(col[b]); hue,s,v=a.T; gold=((hue>27)&(hue<56)&(s>.36)&(v<.70)); vote=gold[q].mean(1); X,Y,Z=C[b].T; G=vote>.5
arm=(X>.243)&(Z<.33)&(Z>.0)&(Y<.1)&~((Z<.2)&(X<.27)); p=np.zeros(len(b),int); p[G]=1; p[G&(((Z>.155)&(Z<.24))|((Z>-.17)&(Z<=.155)))&~arm]=2
cream=(np.median(v[q],1)>.5)&(np.median(s[q],1)<.45); ax=np.linalg.norm(np.cross(C[b]-[.362,-.012,.25],unit(np.array([.354,-.072,.045])-np.array([.362,-.012,.25]))),axis=1)
A=arm; p[A]=np.where(Z[A]>.262,0,np.where((Z[A]>.205)&(ax[A]>.066),1,np.where(Z[A]>.122,3,np.where(Z[A]>.094,1,4)))); p[A&(Z>.2)&(Z<.262)&(ax<.066)]=3; p[(X>.262)&(Z>.262)&(Z<.5)]=0; p[(X>.255)&(Z>-.13)&(Z<.036)&(p!=0)]=0
c6=HL[b]==6; p[c6]=np.where((N[b][c6][:,0]*(X[c6]-.108)+N[b][c6][:,1]*(Y[c6]+.028)>.0),1,0); p[(Z>.47)&(X<.27)&(Y<-.13)]=1; p[Z<-.61]=6; P=np.full(len(C),7); P[b]=p; l=HL==4; zz=z; P[l]=np.where(zz[l]>-.535,3,np.where(zz[l]>-.655,6,5))
i=np.flatnonzero(l&(z<-.50)&(z>-.72)); br=hsv(col[i]); 
np.savez_compressed(D+'/piece.npz',P=P.astype(np.uint8),HL=HL.astype(np.uint8)); pal=np.array([[40,70,150],[215,170,60],[120,80,45],[235,220,185],[80,55,35],[200,160,110],[150,110,70],[190,60,60]],float); j=cKDTree(np.hstack([C,N*.03])).query(np.hstack([e['C'],e['N']*.03]),workers=4)[1]
m=(L!=1)&(L!=2)&(L!=5)&(L!=3); cv2.imwrite(D+'/piece.png',np.vstack([np.hstack([draw(V,F,k[j],a,(.1,0,-.15),1.6,640,900,mask=m,lit=.3) for a in (0,90,180,270)]) for k in (pal[P],col*255.)])); print(np.bincount(P))
