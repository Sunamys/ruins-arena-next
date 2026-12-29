"""His ear, traced from the picture (places in ear.png): its outline, and how high each part stands. The other one is its mirror."""
import numpy as np,cv2; from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates
cam=np.load('cam.npz')['cam']; k=2*np.linalg.norm(cam[1,:3]) # pixels of ear.png to a unit
W,H=520,820
def smooth(p,close=True,n=12):
    p=np.array(p,float); m=len(p); o=[]
    for i in range(m if close else m-1):
        a,b,c,d=(p[(i-1)%m],p[i],p[(i+1)%m],p[(i+2)%m]) if close else (p[max(i-1,0)],p[i],p[i+1],p[min(i+2,m-1)])
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o)
def area(p): m=np.zeros((H,W),'u1'); cv2.fillPoly(m,[smooth(p).astype('i4')],1); return m.astype('f4')
def stroke(p,w): m=np.zeros((H,W),'u1'); cv2.polylines(m,[smooth(p,False).astype('i4')],False,1,int(w)); return m.astype('f4')
line=[(158,290),(170,225),(205,155),(262,98),(325,64),(382,76),(414,118),(428,185),(425,255),(410,330),(384,405),(348,478),(302,545),(252,602),(204,645),(158,662),(108,655),(74,628),(70,570),(88,500),(108,430),(122,360),(140,318)]
full=area(line); d2=(distance_transform_edt(1-full)-distance_transform_edt(full))/k
g=lambda m,s:gaussian_filter(m,s)
h=.10+0*full
h+=1.0*g(stroke([(165,285),(190,215),(235,150),(300,102),(360,98),(394,140),(404,200),(398,275),(380,345),(352,415),(312,480),(270,535)],34),8)*.42   # the rolled rim
h+=g(stroke([(296,160),(318,225),(338,300),(334,370),(302,432),(252,468)],52),13)*.42                                                   # the inner fold
h+=g(stroke([(252,468),(205,492),(160,520)],40),14)*.34
h-=g(area([(172,262),(245,270),(292,318),(290,380),(258,430),(200,462),(142,492),(160,430),(176,370),(166,310)]),12)*.95                 # the bowl
h-=g(area([(232,170),(285,150),(292,215),(240,235)]),10)*.30; h-=g(stroke([(345,150),(368,215),(370,290),(350,370),(318,440)],24),8)*.26  # two hollows
h+=g(area([(108,330),(140,322),(170,350),(172,398),(140,440),(108,430)]),10)*.42                                                        # the little flap in front
h+=g(area([(95,540),(170,525),(235,560),(200,625),(140,645),(90,620)]),26)*.42                                                          # the lobe
S=.075; a=np.arange(-.3,W/k+.3,S); b=np.arange(-.3,H/k+.3,S); c=np.arange(-1.3,1.3,S); A,B,Cc=np.meshgrid(a,b,c,indexing='ij'); at=[B[:,:,0]*k,A[:,:,0]*k]
D=map_coordinates(d2,at,order=1,mode='nearest')[...,None]; Hh=map_coordinates(h,at,order=1,mode='nearest')[...,None]
top,low=Cc-Hh,(Hh-.42)-Cc; r=.2; q=np.stack(np.broadcast_arrays(D+r,np.maximum(top,low)+r),0); s=np.linalg.norm(np.maximum(q,0),axis=0)+np.minimum(q.max(0),0)-r
v,f,_,_=marching_cubes(np.ascontiguousarray(s).astype('f4'),0,spacing=(S,S,S)); v+=[-.3,-.3,-1.3]; uv=np.stack([v[:,0]*k/W,1-v[:,1]*k/H],1)
np.savez('ear.npz',v=v.astype('f4'),f=f,uv=uv.astype('f4'),k=k)
im=cv2.imread('ear.png').astype('f4'); m=cv2.erode(full,np.ones((9,9))); lo=cv2.GaussianBlur(im*m[...,None],(0,0),25)/(cv2.GaussianBlur(m,(0,0),25)[...,None]+1e-3); m=cv2.GaussianBlur(m,(0,0),3)[...,None]; mean=(im*full[...,None]).sum((0,1))/full.sum(); far=np.clip(gaussian_filter(full,30)*3,0,1)[...,None]; lo=lo*far+mean*(1-far); cv2.imwrite('earskin.png',(im*m+lo*(1-m)).clip(0,255).astype('u1')); print(len(v),len(f),'px/unit',k)
