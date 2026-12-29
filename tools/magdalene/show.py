import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; D=sys.argv[1]; e=np.load(D+'/cols.npz'); hsv=lambda c:cv2.cvtColor(c[None].astype(np.float32),cv2.COLOR_RGB2HSV)[0]
C,N=e['C'],e['N']; r,b,w=e['red'],e['blue'],e['white']; hr,hb,hw=hsv(r),hsv(b),hsv(w)
blue=(hb[:,0]>195)&(hb[:,0]<260)&(hb[:,1]>.3); hair=~blue&(hb[:,2]<.55)&(hr[:,2]<.42)&~((hb[:,0]<40)&(hb[:,1]>.45)); skin=~blue&((hb[:,0]<32)|(hb[:,0]>330))&(hb[:,2]>.55)&(hb[:,1]>.1); red=blue&((hr[:,0]<17)|(hr[:,0]>345))&(hr[:,1]>.62)
L=np.zeros(len(C),int); L[blue]=1; L[red]=2; L[skin]=3; L[hair]=4; np.save(D+'/lab0.npy',L); P=np.array([[90,220,90],[225,205,150],[200,40,30],[250,140,200],[40,40,60]],float)[L]
cv2.imwrite(D+'/lab.png',np.vstack([np.hstack([splat(C,N,q,v,(0,0,0),2,520,860,dot=1) for v in (0,90,180,270)]) for q in (r*255,P)])[::1])
