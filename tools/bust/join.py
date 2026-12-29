"""Puts the ears on, smooths the sides, and lays every painting of the head on one sheet: the face, an ear and the gold."""
import numpy as np,cv2; from scipy.ndimage import gaussian_filter; from scipy.sparse import csr_matrix
cam=np.load('cam.npz')['cam']; d=np.load('skin.npz'); v,f,pu=d['v'].astype(float),d['f'],d['uv']; n=len(v); X0,Y0,CW,CH=90,225,940,920 # the part of the picture that is kept
E_=np.load('ear.npz'); k=float(E_['k']); ev,ef,eu=E_['v'].astype(float),E_['f'],E_['uv']; a=ev[:,0]-108/k; sc=k/2/46.7 # seen nearly flat on in the picture; its own width comes back once it is turned
t=np.array([-.69,0,-.72]); nn=np.array([.72,0,-.69]); root=np.array([-.6,0,0]); root[1]=(cam[1,3]+cam[1,0]*-.6+cam[1,2]*-7-780)/54.4; root[2]=(cam[0,3]+cam[0,0]*root[0]-994)/54.4; bend=.10*np.maximum(a,0)**2*.4
el=root+t*(a*sc)[:,None]+nn*(ev[:,2]*.95-bend)[:,None]; el[:,1]=root[1]-ev[:,1]*(k/2/54.4); print('ear stands off to',el[:,2].min().round(2),'top',el[:,1].max().round(2),'foot',el[:,1].min().round(2),'head side',np.abs(v[(np.abs(v[:,1]-1)<.5)&(np.abs(v[:,0]+.6)<.4),2]).max().round(2))
def out(v,f): c=v-v.mean(0); p=c[f]; return f if np.einsum('ij,ij->',np.cross(p[:,0],p[:,1]),p[:,2])>0 else f[:,::-1]
er=el*[1,1,-1]; SW,FH=688,674; SH=FH+240 # the sheet: the face above, 240 rows below it for the ear and the gold
uvf=np.stack([(pu[:,0].clip(X0+3,X0+CW-3)-X0)/CW,1-(pu[:,1].clip(Y0+3,Y0+CH-3)-Y0)/CH*(FH/SH)],1)
ue=np.stack([(6+eu[:,0]*150)/SW,1-(FH+4+(1-eu[:,1])*232)/SH],1)
np.savez('face.npz',v=np.vstack([v,el,er]).astype('f4'),f=np.vstack([f,out(el,ef)+n,out(er,ef)+n+len(el)]),uv=np.vstack([uvf,ue,ue]).astype('f4'),kind=np.r_[np.zeros(n),np.ones(2*len(el))].astype('u1'))
ref=cv2.imread('ref.png').astype('f4'); poly=np.array([(470,95),(500,132),(560,175),(618,222),(645,300),(655,380),(652,440),(636,500),(575,592),(505,655),(440,705),(330,712),(262,680),(200,606),(152,500),(128,420),(118,330),(114,262),(120,228),(200,222),(250,210),(330,186),(400,142)])*1.32+[0,150]; a_=np.zeros(ref.shape[:2],'f4'); cv2.fillPoly(a_,[poly.astype('i4')],1); a_=cv2.GaussianBlur(cv2.erode(a_,np.ones((13,13))),(0,0),6)
# where hair or cloak lies over the skin, the skin beside it is carried on
def carry(img,m):
    out=np.zeros_like(img); left=np.ones(m.shape,'f4')[...,None]
    for s in (3,8,20,50,130): w=gaussian_filter(m,s); b=np.stack([gaussian_filter(img[...,k]*m,s) for k in range(3)],-1)/(w[...,None]+1e-6); t=np.clip(w*3,0,1)[...,None]*left; out+=b*t; left=left-t
    return out+b*left
worn=ref; H,W=a_.shape
mm=a_; lo=gaussian_filter(worn.mean(2)*mm,60)/(gaussian_filter(mm,60)+1e-3); to=(worn.mean(2)*mm).sum()/mm.sum(); worn=worn*(np.clip(to/np.maximum(lo,30),.6,1.8)**.7)[...,None]   # lit alike on both sides
L_=worn.mean(2); top=np.percentile(L_[a_>.9],80); k_=np.where(L_>top,top+(L_-top)*.35,L_)/np.maximum(L_,1); m0=(worn*a_[...,None]).sum((0,1))/a_.sum(); worn=worn*k_[...,None]; t_=np.clip((worn.mean(2)-m0.mean()*.9)/(top-m0.mean()*.9),0,1)[...,None]*.55; worn=worn*(1-t_)+t_*m0*(worn.mean(2)/m0.mean())[...,None]   # sunlit places keep the color of skin
def lift(img,m,k=1.22): # the dusk of the picture up to the daylight of the game: dark things stay dark, light ones do not burn out
    q=255*(img.clip(1,255)/255)**.52*np.array([.99,1.0,1.07]); mean=(q*m[...,None]).sum((0,1))/m.sum(); q=mean+(q-mean)*k; hi=np.array([196,222,244]); return np.where(q>hi*.88,hi*.88+(q-hi*.88)*.35,q).clip(0,255),mean
worn,fair=lift(worn,a_); fair=fair.astype('f4'); print('skin',fair.round()[::-1])
L_=np.load('ref.npz')['L']; em=np.zeros_like(a_)   # his eyes must still be read from across the field: the whites and the iris a little lighter
for lp in ([33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]): cv2.fillPoly(em,[L_[lp,:2].astype('i4')],1)
em=cv2.GaussianBlur(em,(0,0),2.5)[...,None]; worn=worn*(1-em)+em*(255*(worn.clip(1,255)/255)**.6*np.array([1.14,1.03,.95])).clip(0,255)
low=np.zeros_like(a_); low[800:]=1; jaw_=low*(a_>.95); fair=np.median(worn[jaw_>0],axis=0).astype('f4'); print('tone of cheek and jaw, for ears, neck and all other skin',fair.round()[::-1])
# washes: a softer hand on the skin, the marks of the brush kept where the features are
soft=worn.clip(0,255).astype('u1'); 
for _ in range(2): soft=cv2.bilateralFilter(soft,9,26,5)
soft=soft.astype('f4'); worn=soft*.7+worn*.3
under=carry(worn,np.clip(a_,0,1)*(a_>.6)); rim=np.clip(cv2.GaussianBlur(a_,(0,0),40)*2,0,1)[...,None]; under=under*rim+(fair*.6+under*.4)*(1-rim); no=np.random.default_rng(2).standard_normal((H,W)); g=gaussian_filter(no,12); g/=g.std(); g2=gaussian_filter(no,2); g2/=g2.std(); q1=gaussian_filter(no,(12,3)); q1/=q1.std(); q2=gaussian_filter(no,(2.4,.7)); q2/=q2.std(); under=under*(1+.02*q1+.008*q2)[...,None]; a3=np.clip(a_,0,1)[...,None]; face=worn*a3+under*(1-a3); face=cv2.resize(face[Y0:Y0+CH,X0:X0+CW],(SW,FH),interpolation=cv2.INTER_AREA)
sheet=np.zeros((SH,SW,3),'f4')+fair.astype('f4'); sheet[:FH]=face; ear=cv2.resize(cv2.imread('earskin.png').astype('f4'),(150,232),interpolation=cv2.INTER_AREA); ear,m=lift(ear,np.ones(ear.shape[:2]),1.1); ear=ear*(1+(fair*np.array([.86,.89,.97])/m-1)*.9); sheet[FH+4:FH+236,6:156]=ear; sheet[FH+4:FH+236,:6]=ear[:,:1]; sheet[FH+4:FH+236,156:164]=ear[:,-1:]
sheet[FH+4:FH+236,368:684]=cv2.imread('neckskin.png').astype('f4')*(fair.astype('f4')/128)
gold=cv2.imread('gold.png'); sheet[FH+4:FH+236,180:360]=cv2.resize(gold,(180,232),interpolation=cv2.INTER_AREA); cv2.imwrite('sheet.png',sheet.clip(0,255).astype('u1')); print('face',len(v),'ear',len(el))
