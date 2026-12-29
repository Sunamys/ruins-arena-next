"""The crown of the picture: a plain leaf on a knot and a tall leaf between two scrolls, by turns, four of each, on a band with a jewel under every leaf. One half of the pattern is drawn flat, given relief, and bent round his head."""
import numpy as np,cv2; from where import C,RX,RZ,base; from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates
q=np.linspace(0,2*np.pi,2001); s=np.r_[0,np.cumsum(np.hypot(np.diff((RX+.3)*np.cos(q)),np.diff((RZ+.3)*np.sin(q))))]; Lp=s[-1]/8; print('one leaf to the next',Lp.round(2))
K=60; k=355/Lp; X0,Y0=.0,-.35; W,H=int(Lp*K)+1,int(9.8*K) # K pixels to a unit; traced in the picture from the plain leaf (615) to the tall one (970)
def P(p): p=np.array(p,float); x=(p[:,0]-615)/k; return np.stack([x*K,(( 541+(p[:,0]-615)*.0592)-p[:,1])/54.4*K-Y0*K],1)
def smooth(p,close=False,n=10):
    m=len(p); o=[]
    for i in range(m if close else m-1):
        a,b,c,d=(p[(i-1)%m],p[i],p[(i+1)%m],p[(i+2)%m]) if close else (p[max(i-1,0)],p[i],p[i+1],p[min(i+2,m-1)])
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o+([] if close else [p[-1]]))
yy,xx=np.mgrid[0:H,0:W]
def roll(p,r): # a rolled bar: how high it stands at each place, with its thickness changing along it
    p=smooth(P(p)); r=np.interp(np.linspace(0,1,len(p)),np.linspace(0,1,len(r)),r)*K; o=np.zeros((H,W)); 
    for (x,y),e in zip(p,r): o=np.maximum(o,np.sqrt(np.maximum(e*e-(xx-x)**2-(yy-y)**2,0)))
    return o/K
def roof(p): # a leaf: flat faces that meet in a ridge
    m=np.zeros((H+400,W+800),'u1'); cv2.fillPoly(m,[(P(p)+[400,200]).astype('i4')],1); return distance_transform_edt(m)[200:-200,400:-400]/K
def plate(p): m=np.zeros((H+400,W+800),'u1'); cv2.fillPoly(m,[(P(p)+[400,200]).astype('i4')],1); return m[200:-200,400:-400].astype(float)
rim=[(628,372),(668,408),(720,440),(785,455),(855,452),(912,432),(948,396),(964,350),(954,304),(925,276),(885,268),(851,287),(835,322),(843,357),(868,378),(894,372)]
band=plate([(560,562),(560,365),(640,365),(668,408),(720,440),(785,455),(855,452),(912,432),(948,396),(966,340),(970,300),(1030,300),(1030,600)]); band*=((yy/K+Y0)>0)
h=band*.16
h=np.maximum(h,roll(rim,[.17,.2,.22,.23,.22,.22,.24,.26,.3,.36,.38,.33,.27,.22,.17,.08])*1.0)
h=np.maximum(h,(roll([(540,538),(700,547),(850,556),(1040,566)],[.27])>0)*np.sqrt(np.maximum(.27**2-(yy/K+Y0-.13)**2,0))*1.35)              # the lower edge
for a in (1,):
    g=roof([(615,140),(640,182),(668,222),(682,262),(664,300),(648,334),(582,334),(566,300),(548,262),(562,222),(590,182)]); r=roof([(615,140),(682,262),(648,334),(582,334),(548,262)]); h=np.maximum(h,np.minimum(g*1.1,1)*.52+(g>0)*.1)
    h=np.maximum(h,(g>0)*(.1+.62*np.clip(1-np.abs(xx/K)/(.25+1.0*np.clip(((yy/K+Y0)-3.6)/1.6,0,1)),0,1)*np.minimum(g*4,1)))                    # its ridge
h=np.maximum(h,np.where(np.abs(xx/K)<.98,np.sqrt(np.maximum(.24**2-((yy/K+Y0)-3.62+.09*(xx/K)**2)**2,0))*1.9*np.clip((1-(xx/K/1.0)**2),0,1)**.4,0))    # the knot under it
l=roof([(970,78),(988,112),(1016,160),(1034,205),(1026,246),(1004,300),(1000,360),(940,360),(936,300),(914,246),(906,205),(924,160),(952,112)]); xb=np.abs(xx/K-Lp); h=np.maximum(h,(l>0)*(.12+.6*np.clip(1-xb/(.3+.95*np.clip(((yy/K+Y0)-4.2)/2.2,0,1)),0,1)*np.minimum(l*4,1)))
h=np.maximum(h,np.minimum(roof([(958,345),(938,318),(917,270),(905,222),(921,240),(942,268),(966,300)])*2,.3)+0)                                  # the little leaf at its side
def oval(cx,cy,a,b): return np.hypot((xx/K-cx)/a,((yy/K+Y0)-cy)/b)
for cx,cy,a,b in ((0,1.42,.56,.68),(Lp,1.42,.58,.72)):
    o=oval(cx,cy,a+.2,b+.2); ang=np.arctan2((yy/K+Y0)-cy,xx/K-cx); h=np.maximum(h,np.sqrt(np.maximum(1-((o-1)/.27)**2,0))*(.33+.03*np.cos(ang*16)))
o=oval(Lp*.52,1.0,.17,.17); h=np.maximum(h,np.where(o<1,.17+.17*np.sqrt(np.maximum(1-o*o,0)),0))                                                  # a rivet
full=(h>.02).astype('u1'); full=cv2.morphologyEx(full,cv2.MORPH_CLOSE,np.ones((5,5))); ext=np.hstack([full[:,::-1],full,full[:,::-1]]); d2=((distance_transform_edt(1-ext)-distance_transform_edt(ext))/K)[:,W:2*W]
fl=lambda a,s:gaussian_filter(np.hstack([a[:,::-1],a,a[:,::-1]]),s)[:,W:2*W]
hs=fl(h,2.0); S=.1; a=np.arange(0,Lp+S*.5,Lp/round(Lp/S)); b=np.arange(-.6,9.6,S); c=np.arange(-.6,1.2,S); A,B,Cc=np.meshgrid(a,b,c,indexing='ij'); at_=[(B[:,:,0]-Y0)*K,A[:,:,0]*K]
D=map_coordinates(d2,at_,order=1,mode='nearest')[...,None]; Hh=map_coordinates(hs,at_,order=1,mode='nearest')[...,None]; D=np.where((B-Y0)*K<0,np.maximum(D,-(B-Y0)),D); r=.07
top,low=Cc-Hh,-(.12+.55*np.maximum(Hh-.16,0))-Cc; Q=np.stack(np.broadcast_arrays(D+r,np.maximum(top,low)+r),0); sd=np.linalg.norm(np.maximum(Q,0),axis=0)+np.minimum(Q.max(0),0)-r
v,f,_,_=marching_cubes(np.ascontiguousarray(sd).astype('f4'),0,spacing=(a[1],S,S)); v+=[0,-.6,-.6]; uv=np.stack([v[:,0]/Lp,(v[:,1]-Y0)/9.8],1)
def bend(v): # round the head, leaning out a little toward the points
    t=np.interp(v[:,0]%s[-1],s,q); o=v[:,2]+.3+np.maximum(v[:,1],0)*.055+.007*np.maximum(v[:,1]-3,0)**2; x=C[0]+(RX+o)*np.cos(t); z=C[1]+(RZ+o)*np.sin(t); return np.stack([x,base(x,z)+v[:,1],z],1)
start=-np.interp(np.radians(8),q,s)  # the plain leaf stands a little to his left of the middle, as in the picture
VV=[];FF=[];UU=[];n=0
for i in range(8):
    m=i%2; w=v.copy(); w[:,0]=start+(i*Lp+(Lp-v[:,0] if m else v[:,0])); VV.append(bend(w)); FF.append((f[:,::-1] if m else f)+n); UU.append(uv); n+=len(v)
cv,cf,cu=map(np.concatenate,(VV,FF,UU)); key=np.round(cv*400).astype(int); _,i,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); cv,cu,cf=cv[i],cu[i],inv[cf]; cf=cf[(cf[:,0]!=cf[:,1])&(cf[:,1]!=cf[:,2])&(cf[:,0]!=cf[:,2])]
p=cv[cf]; cf=cf if np.einsum('ij,ij->',np.cross(p[:,0]-C[[0,0,0]]*0,p[:,1]),p[:,2])>0 else cf[:,::-1]
u,w_=np.mgrid[0:np.pi:7j,0:2*np.pi:13j]; e=np.stack([.60*np.sin(u)*np.cos(w_),1.42+.74*np.cos(u),.22+.3*np.sin(u)*np.sin(w_)],-1).reshape(-1,3); ff=np.array([t for i in range(6) for j in range(12) for t in ((i*13+j,i*13+j+1,(i+1)*13+j),(i*13+j+1,(i+1)*13+j+1,(i+1)*13+j))]); gv=[];gf=[]
for i in range(8): w=e.copy(); w[:,0]+=start+i*Lp; gv.append(bend(w)); gf.append(ff+i*len(e))
gv,gf=map(np.concatenate,(gv,gf)); p=gv[gf[:len(ff)]]-gv[:len(e)].mean(0); gf=gf if np.einsum('ij,ij->',np.cross(p[:,0],p[:,1]),p[:,2])>0 else gf[:,::-1]
np.savez('crown.npz',cv=cv.astype('f4'),cf=cf,cu=cu.astype('f4'),gv=gv.astype('f4'),gf=gf); print('crown',len(cv),len(cf))
# its paint: gold in the washes of the picture, dark in the hollows, with the light from above
gy,gx=np.gradient(hs*K); nz=1/np.sqrt(1+gx**2+gy**2); lit=(-gx*-.35+-gy*.75)*nz*.9+nz*.45; occ=np.clip((hs-fl(hs,14))*2.6,-.45,.3); rng=np.random.default_rng(5); no=rng.standard_normal((H,W)); br=fl(no,(5,9)); br/=br.std(); bl=fl(no,22); bl/=bl.std()
val=np.clip(.34+.42*lit+occ+.045*br+.05*bl,0,1); stops=[(0,(46,30,14)),(.22,(92,62,26)),(.45,(150,106,44)),(.68,(198,152,72)),(.86,(232,196,118)),(1,(250,230,172))]
rgb=np.stack([np.interp(val,[a for a,_ in stops],[c[i] for _,c in stops]) for i in range(3)],-1); cv2.imwrite('gold.png',rgb[::-1,:,::-1].astype('u1'))
