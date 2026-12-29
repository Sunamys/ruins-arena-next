"""Sets the owner's picture (king.webp) upright, finds the 468 points of his face in it, and cuts out what the other steps look at."""
import cv2,numpy as np,os; from meet import find
im=cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)),'king.webp')); c=(555,520); R=cv2.getRotationMatrix2D(c,-27.5,2.0); R[:,2]+=np.array([600,640])-c; far=R+np.array([[0,0,100],[0,0,360]]); big=cv2.warpAffine(im,far,(1500,1600),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); cv2.imwrite('big.png',big); cv2.imwrite('ear.png',cv2.resize(big,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)[1560:2380,1880:2400]); im=cv2.warpAffine(im,R,(1200,1200),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
L,b,M=find(im.copy()); print(M.round(2)); print({k:round(s,2) for k,s in b.items() if s>.08}); cv2.imwrite('ref.png',im); np.savez('ref.npz',L=L,M=M)
q=im.copy(); [cv2.circle(q,(int(p[0]),int(p[1])),2,(0,255,0),-1) for p in L]; cv2.imwrite('refl.png',np.hstack([im,q])[150:1100])
