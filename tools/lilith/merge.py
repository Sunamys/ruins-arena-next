# Puts the hair from the AI's edit (hair_new.webp, made from hair_sheet.webp) into her two pictures, at twice their size: model_front.webp and model_back.webp, which go to Meshy. Her face and armor stay the owner's own.
import cv2, numpy as np
new=cv2.imread('tools/lilith/hair_new.webp')
def area(p,s):
    m=np.zeros((1024,768),np.uint8); q=[np.array(a,float) for a in p]; o=[]
    for a,b in zip(q,q[1:]+q[:1]): o+=[a*.8+b*.2,a*.2+b*.8]
    cv2.fillPoly(m,[np.round(np.array(o)).astype(np.int32)],255,cv2.LINE_AA); return cv2.GaussianBlur(m,(0,0),s).astype(float)/255
def merge(name,part,x,take,leave):
    im=cv2.resize(cv2.imread(f'tools/lilith/ready_{name}.webp'),(2048,2048),interpolation=cv2.INTER_LANCZOS4).astype(float); a=np.zeros((1024,768))
    for p,s in take: a=np.maximum(a,area(p,s))
    for p,s in leave: a=a*(1-area(p,s))
    part=part.astype(float); old=cv2.resize(cv2.imread(f'tools/lilith/ready_{name}.webp')[20:380,x:x+270],(768,1024),interpolation=cv2.INTER_LANCZOS4).astype(float)
    part=(part+(np.median(old[:40].reshape(-1,3),0)-np.median(part[:40].reshape(-1,3),0))).clip(0,255) # the paper in the same shade
    P=cv2.resize(part,(540,720),interpolation=cv2.INTER_AREA); A=cv2.resize(a,(540,720),interpolation=cv2.INTER_AREA)[...,None]
    r=im[40:760,x*2:x*2+540]; r[:]=r*(1-A)+P*A; im=im.clip(0,255).astype(np.uint8); cv2.imwrite(f'tools/lilith/model_{name}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,95]); return im
face=[(368,92),(396,84),(440,88),(474,108),(486,150),(488,200),(484,250),(470,290),(452,322),(420,330),(380,312),(345,285),(322,262),(318,225),(330,180),(345,130)]
f=merge('front',new[:,:768],375,[([(130,5),(640,5),(660,300),(640,425),(570,436),(515,428),(495,404),(462,430),(440,400),(300,400),(262,430),(236,462),(140,430),(120,200)],5)],[(face,7)])
b=merge('back',new[:,768:],368,[([(130,5),(640,5),(668,330),(668,418),(600,432),(560,470),(490,520),(470,700),(460,900),(425,955),(385,955),(350,900),(300,740),(240,700),(230,560),(250,470),(180,420),(130,300)],7)],[])
