# Gathers her hair into the two braids and the tail, without loose wisps, on ready_front.webp and ready_back.webp. Run after knees.py.
import cv2, numpy as np
def soft(p,s=.8,big=8):
    m=np.zeros((1024*big//2,)*2,np.uint8); p=[np.array(q,float) for q in p]; o=[]
    for a,b in zip(p,p[1:]+p[:1]): o+=[a*.8+b*.2,a*.2+b*.8]
    cv2.fillPoly(m,[np.round(np.array(o)*big/2).astype(np.int32)],255); return cv2.GaussianBlur(cv2.resize(m,(1024,1024),interpolation=cv2.INTER_AREA),(0,0),s)[...,None]/255.
def wipe(im,ps):
    paper=np.median(im[20:120,20:200].reshape(-1,3),0)
    for p in ps: a=soft(p); im=(im*(1-a)+paper*a).clip(0,255).astype(np.uint8)
    return im
f=cv2.imread('tools/lilith/ready_front.webp'); b=cv2.imread('tools/lilith/ready_back.webp')
f=wipe(f,[[(546,40),(554,55),(561,74),(564,93),(562,111),(556,127),(546,138),(536,143),(533,150),(535,160),(539,172),(547,161),(560,170),(566,173),(610,168),(610,30),(560,30)],[(420,94),(440,92.5),(450,98),(458,104),(462,116),(463,128),(468,141),(469,160),(463,174),(440,178),(420,174)]])
# Behind: nape and collar show on her left as on her right, under the braid and beside the tail.
flip=cv2.warpAffine(b,np.float32([[-1,0,1006],[0,1,0]]),(1024,1024),flags=cv2.INTER_CUBIC)
b=wipe(b,[[(425,92),(441,90.5),(450,97),(458,101),(461,112),(467,122),(474,130),(470,142),(468,161),(458,172),(440,174),(425,172)],[(560,99),(570,94),(584,86),(612,86),(612,170),(585,178),(563,180),(553,167),(540,162),(539.5,141),(546,130),(553,115)]])
a=soft([(461,110),(467,120),(478,130),(489,138),(482,148),(478,162),(477,174),(470,163),(467.5,160),(467.5,141),(463,128)],.7); b=(b*(1-a)+flip*a).clip(0,255).astype(np.uint8)
# The tail hangs a little longer: drawn out from the collar down, to the band under her shoulder blades.
TOP, MORE = 172, 1.47
m=soft([(481,150),(488,141),(500,141),(507,152),(509.5,175),(507,198),(501,218),(493,231),(485,246),(481,262),(478,273),(470,270),(464,259),(461,247),(470,232),(473.5,215),(474,190),(477,165)],.6)
r=(soft([(454,250),(471,226),(484,230),(484,276),(464,272)],.5)[...,0]>.5).astype(np.uint8)*255; bare=cv2.inpaint(b,r,4,cv2.INPAINT_TELEA)
M=np.float32([[1,0,0],[0,MORE,TOP-TOP*MORE]]); below=(np.arange(1024)>=TOP).astype(np.float32)[:,None,None]
long=cv2.warpAffine(b,M,(1024,1024),flags=cv2.INTER_CUBIC); lm=cv2.warpAffine(m.astype(np.float32),M,(1024,1024))[...,None]*below
shade=cv2.GaussianBlur(np.roll(lm[...,0],(3,4),(0,1)),(0,0),3)[...,None]*.28; out=bare*(1-shade*below)+np.array([40,70,105])*shade*below
b=(out*(1-lm)+long*lm).clip(0,255).astype(np.uint8)
# The same without any tail, for braid.py: what lies under it is filled in from beside.
r=(cv2.dilate((np.maximum(lm,m)[...,0]>.03).astype(np.uint8)*255,np.ones((7,7)))); r[:150]=0; cv2.imwrite('dist/checks/bare_hole.png',r); cv2.imwrite('dist/checks/bare_back.png',cv2.inpaint(b,r,5,cv2.INPAINT_TELEA))
cv2.imwrite('tools/lilith/ready_front.webp',f,[cv2.IMWRITE_WEBP_QUALITY,97]); cv2.imwrite('tools/lilith/ready_back.webp',b,[cv2.IMWRITE_WEBP_QUALITY,97])
