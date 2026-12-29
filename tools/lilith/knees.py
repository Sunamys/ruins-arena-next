# Gives both her knees the same fitted cup, takes off the loose fins, and writes ready_front.webp and ready_back.webp, the pictures her model is made from.
import cv2, numpy as np
S='dist/checks/'
def poly(p):
    m=np.zeros((4096,4096),np.uint8); cv2.fillPoly(m,[np.round(np.array(p,float)*4).astype(np.int32)],255); return cv2.resize(m,(1024,1024),interpolation=cv2.INTER_AREA)
def smooth(p,n=2):
    p=[np.array(q,float) for q in p]
    for _ in range(n):
        o=[p[0]]
        for a,b in zip(p,p[1:]): o+= [a*.75+b*.25, a*.25+b*.75]
        p=o+[p[-1]]
    return [tuple(q) for q in p]
def trim(im,box,left,right):
    """Clean paper outside a leg's outline, her own color wherever paper shows inside it."""
    paper=np.median(im[20:120,20:200].reshape(-1,3),0); leg=poly(smooth(left)+smooth(right)[::-1]); x0,y0,x1,y1=box; B=np.zeros((1024,1024),np.uint8); B[y0:y1,x0:x1]=255
    plain=(np.abs(im.astype(float)-paper).max(2)<22).astype(np.uint8)*255; hole=cv2.bitwise_and(cv2.bitwise_and(plain,(leg>250).astype(np.uint8)*255),B); hole=cv2.dilate(cv2.morphologyEx(hole,cv2.MORPH_OPEN,np.ones((3,3))),np.ones((5,5))); out_=cv2.bitwise_and(cv2.bitwise_not((leg>200).astype(np.uint8)*255),cv2.dilate(B,np.ones((9,9))))
    f=cv2.inpaint(im,cv2.bitwise_or(hole,out_),4,cv2.INPAINT_TELEA); h=cv2.GaussianBlur(hole,(0,0),1)[...,None]/255.; im=im*(1-h)+f*h
    a=(cv2.GaussianBlur(cv2.bitwise_not(leg),(0,0),.7)/255.*(B/255.))[...,None]; return (im*(1-a)+paper*a).clip(0,255).astype(np.uint8)
f=cv2.imread(S+'front.png')
f=trim(f,(396,622,512,862),[(424,615),(430,640),(436,664),(437,690),(446,732),(451,765),(456,800),(465,835),(478,872)],[(493,615),(496,660),(499,700),(502,740),(507,770),(512,800),(516,830),(517,872)])
f=trim(f,(541,640,690,800),[(529,620),(541,645),(558,682),(570,710),(584,742),(596,778),(606,810)],[(604,620),(606,645),(612,668),(621,692),(632,716),(644,745),(660,780),(674,815)])
cup=poly(smooth([(456,627),(443,648),(437,664),(436,690),(441,718),(448,738),(452,752),(462,769),(473,779),(486,768),(503,748),(501,718),(499,690),(496,668),(484,656),(470,642),(456,627)],1))
M=cv2.getRotationMatrix2D((469,703),11,1.0); M[0,2]+=597-469; M[1,2]+=704-703
src=cv2.warpAffine(f,M,(1024,1024),flags=cv2.INTER_CUBIC); c=cv2.GaussianBlur(cv2.warpAffine(cup,M,(1024,1024)),(0,0),1.0)[...,None]/255.
f=(f*(1-c)+src*c).clip(0,255).astype(np.uint8)
b=cv2.imread(S+'back.png')
b=trim(b,(340,622,500,806),[(413,600),(407,650),(403,676),(398,700),(390,722),(381,742),(368,770),(352,802),(346,820)],[(501,612),(484,642),(468,667),(453,690),(448,715),(441,735),(434,750),(430,770),(425,790),(416,808),(406,825)])
b=trim(b,(500,632,630,866),[(530,615),(525,680),(521,715),(517,750),(511,775),(508,800),(506,870)],[(602,605),(592,640),(586,662),(583,686),(579,710),(576,735),(573,755),(570,778),(565,800),(560,820),(553,842),(544,872)])
cv2.imwrite(S+'lilith_front.png',f); cv2.imwrite(S+'lilith_back.png',b)
cv2.imwrite(S+'both.png',np.hstack([f[:,240:790],b[:,230:710]])); cv2.imwrite(S+'zoom.png',cv2.resize(np.hstack([f[600:870,395:680],b[600:870,340:625]]),None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC))
def wipe(im,ps):
    paper=np.median(im[20:120,20:200].reshape(-1,3),0)
    for p in ps: a=cv2.GaussianBlur(poly(p),(0,0),.8)[...,None]/255.; im=(im*(1-a)+paper*a).clip(0,255).astype(np.uint8)
    return im
f=wipe(f,[[(614,620),(665,615),(665,645),(614,645)],[(640,462),(660,462),(660,512),(648,514),(642,490)]]); b=wipe(b,[[(355,190),(388,190),(390,235),(384,262),(355,262)]])
cv2.imwrite('tools/lilith/ready_front.webp',f,[cv2.IMWRITE_WEBP_QUALITY,96]); cv2.imwrite('tools/lilith/ready_back.webp',b,[cv2.IMWRITE_WEBP_QUALITY,96]); cv2.imwrite(S+'both.png',np.hstack([f[:,240:790],b[:,230:710]]))
