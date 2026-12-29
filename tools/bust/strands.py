"""Reads his hair off the picture: where it is, which way it runs, and lines along it from the crown to the tips."""
import numpy as np,cv2; from scipy.ndimage import gaussian_filter,map_coordinates
big=cv2.imread('big.png'); H,W=big.shape[:2]; lab=cv2.cvtColor(cv2.GaussianBlur(big,(0,0),2.2),cv2.COLOR_BGR2LAB).astype('f4'); a=lab[...,1]-128
poly=np.array([(98,520),(150,512),(350,522),(600,543),(800,552),(1000,565),(1205,592),(1260,610),(1262,690),(1330,680),(1310,740),(1260,770),(1230,800),(1150,815),(1080,812),(1040,850),(1020,900),(1003,985),(985,1075),(970,1010),(950,900),(905,800),(850,720),(790,660),(740,600),(735,700),(700,620),(690,570),(640,650),(570,710),(500,775),(420,765),(300,760),(245,740),(240,860),(222,880),(200,830),(150,790),(100,760)])
m=np.zeros((H,W),'u1'); cv2.fillPoly(m,[poly],1)
m2=((a<13.5)&(m>0)).astype('u1'); m2=cv2.morphologyEx(m2,cv2.MORPH_OPEN,np.ones((5,5))); m2=cv2.morphologyEx(m2,cv2.MORPH_CLOSE,np.ones((9,9)))
n,l,st,_=cv2.connectedComponentsWithStats(m2); keep=np.isin(l,[i for i in range(1,n) if st[i,4]>1500]); m2=keep.astype('u1')
g=cv2.cvtColor(big,cv2.COLOR_BGR2GRAY).astype('f4'); g=gaussian_filter(g,1.6); gx,gy=cv2.Sobel(g,5,1,0),cv2.Sobel(g,5,0,1); s=7; xx,yy,xy=[gaussian_filter(q*m2,s) for q in (gx*gx,gy*gy,gx*gy)]
th=.5*np.arctan2(2*xy,xx-yy)+np.pi/2; dx,dy=np.cos(th),np.sin(th); np.savez('strands_field.npz',m=m2,dx=dx,dy=dy)
o=big.copy(); o[m2==0]=(o[m2==0]*.35).astype('u1')
for y in range(500,1100,16):
    for x in range(0,1400,16):
        if m2[y,x]: cv2.line(o,(int(x-dx[y,x]*8),int(y-dy[y,x]*8)),(int(x+dx[y,x]*8),int(y+dy[y,x]*8)),(0,255,0),1)
cv2.imwrite('strands.png',cv2.resize(o[480:1100,0:1400],None,fx=1.4,fy=1.4))
