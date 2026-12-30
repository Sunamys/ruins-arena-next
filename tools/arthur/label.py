"""What is what on the light Arthur: 0 tunic, belt and left arm, 1 cloak, 2 its lining, 3 head and neck, 4 legs, 5 what is not used (the right arm, both hands, the sword). In Blender's measure he faces -y, his left is +x."""
import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
D=sys.argv[1]; t=np.load(D+'/thin.npz'); V,F=t['V'].astype(float),t['F']; e=np.load(D+'/tcol.npz'); c,C,N=e['c'],e['C'],e['N']; M=len(F); h=cv2.cvtColor(c[None].astype(np.float32),cv2.COLOR_RGB2HSV)[0]; hue=(h[:,0]+180)%360-180; x,y,z=C.T
E=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); fi=np.tile(np.arange(M),3); o=np.lexsort((E[:,1],E[:,0])); s=(E[o[1:]]==E[o[:-1]]).all(1); A,B=fi[o[1:]][s],fi[o[:-1]][s]
def seg(P,a,b): a,b=np.array(a),np.array(b); d=b-a; k=np.clip((P-a)@d/(d@d),0,1); q=P-a-k[:,None]*d; return np.linalg.norm(q,axis=1),k,unit(q)
def islands(L,least): # small islands join what is round them
    for _ in range(4):
        same=L[A]==L[B]; k=connected_components(coo_matrix((np.ones(same.sum()),(A[same],B[same])),(M,M)),directed=False)[1]; n=np.bincount(k); q=np.zeros((k.max()+1,6)); np.add.at(q,k[A[~same]],np.eye(6)[L[B[~same]]]); np.add.at(q,k[B[~same]],np.eye(6)[L[A[~same]]]); L=np.where((n[k]<least)&(q[k].sum(1)>0),q[k].argmax(1),L)
    return L
red=((hue<22)&(hue>-25)&(h[:,1]>.38)&(z<.72)&(c[:,0]>.45)&(c[:,2]<.62*c[:,0]+.02))|((hue<14)&(hue>-25)&(h[:,1]>.6))
red&=~((z>.63)&(y<.0)&(x>.0)&(x<.2)&(h[:,1]<.55))   # his face
L=np.where(red,1,0); L[(z>.60)&(L==0)]=3
# the lining looks away from the red just behind it
R=np.flatnonzero((L==1)&(z<.47)); d,j=cKDTree(C[R]).query(C,k=40,distance_upper_bound=.06,workers=4); ok=(d<1); jj=R[np.where(ok,j,0)]; op=ok&((N[jj]*N[:,None]).sum(2)<-.6)&(((C[jj]-C[:,None])*N[:,None]).sum(2)<-.004); lin=(op.sum(1)>=3)&(L==0)&(z<.47)&(h[:,0]>190); L[lin]=2
blu=(h[:,0]>205)&(h[:,0]<250)&(h[:,2]>.33)&(h[:,1]<.55); 
# legs
legs=np.zeros(M,bool)
for ax,off in (([(-.02,-.05,-.04),(-.012,-.05,-.2),(-.015,-.04,-.35),(-.015,-.01,-.5),(-.017,0,-.6),(-.03,0,-.75),(-.04,.0,-.9)],-1),([(.17,-.05,-.04),(.19,-.05,-.2),(.23,-.025,-.35),(.245,.02,-.5),(.272,.04,-.6),(.30,.055,-.75),(.32,.05,-.9)],1)):
    for a,b in zip(ax,ax[1:]): r,k,q=seg(C,a,b); legs|=(z<=a[2])&(z>b[2])&(r<(.118 if a[2]<-.3 else .104))&((q*N).sum(1)>.1)&(L!=1)&(L!=2)&~((h[:,0]>190)&(h[:,1]>.35))
legs|=(z<-.72)&(y<.13)&(L!=1); L[legs]=4
# the right arm, the sword and the hands
arm=np.zeros(M,bool)
for a,b,r0 in (((-.115,.045,.34),(-.135,.04,.24),.098),((-.135,.04,.24),(-.195,.01,.06),.082),((-.195,.01,.06),(-.225,-.01,-.06),.085)): r,k,q=seg(C,a,b); arm|=(r<r0)&(z<.31)&((q*N).sum(1)>-.2)&(L==0)
r,k,q=seg(C,(-.07,.10,.12),(-.9,-.35,-.86)); sw=(r<.05)&(x<-.07); r,k,q=seg(C,(-.45,-.33,.10),(-.17,.0,-.27)); sw|=(r<.05)&(x<-.13); print('sword',sw.sum()); arm|=(sw|(x<-.24)&(y<.07)&(z<.16))&(L!=1)&(L!=2)
arm|=(x<-.095)&(z<.2)&(z>-.02)&(L==0)&(N[:,2]>-2)&(y>.03)&(y<.12)&(x>-.3)&~lin
r,k,q=seg(C,(.355,-.07,.06),(.325,-.1,-.08)); hand=(x>.27)&(z<.036)&(z>-.12)&(y<.0)&(L==0)&(r<.068)&((q*N).sum(1)>.05)&(x>.283+.2*np.maximum(0,-z)); L[arm|hand]=5
L=islands(L,40)
# below the chest the cloak hangs clear of him: whatever hangs together with it is cloak, its hem and lining too
low=(C[:,2]<.21)&(L!=4)&(L!=5); s=low[A]&low[B]; k=connected_components(coo_matrix((np.ones(s.sum()),(A[s],B[s])),(M,M)),directed=False)[1]; n=np.bincount(k[low],minlength=k.max()+1); r=np.bincount(k[low],weights=((L==1)|(L==2))[low],minlength=k.max()+1); print('hang together',[(int(n[i]),round(float(r[i]/n[i]),2)) for i in np.argsort(-n)[:8]]); hang=low&(r[k]>.4*n[k]); L[hang&(L==0)]=np.where(h[hang&(L==0),0]>150,2,1); L[low&~hang&((L==1)|(L==2))]=0
mid=(z>=.21)&(z<.47)&(L!=5)&(L!=3); behind=(y>.105-.16*x)|(x<-.1); front=(y<.06)&(x<-.055+(z-.23)*1.04)&~((x>-.085)&(z<.30)&(h[:,0]>190)); ck=mid&(behind|front); L[ck&(L==0)]=np.where(h[ck&(L==0),0]>150,2,1); L[mid&~ck&(z<.40)]=0; L[mid&~ck&(L==2)]=0
top=(z>=.47)&(L==0)&(y<0)&(x<-.055+(z-.23)*1.04-.02)&(x<.1); L[top]=1; L=islands(L,40)
# the collar, apart from the neck inside it: 6
rn=np.hypot(x-.108,y+.028); skin=(hue<30)&(hue>-20)&(h[:,2]>.42)&(h[:,1]<.6); rim=.665+.048*np.clip((y+.137)/.2,0,1); g=(L==3)&(((rn>.066)&(z<rim)&(~skin|((y>.0)&(rn>.082))))|((z<.60)&(rn>.085))|((z<rim)&(h[:,2]<.3)&(h[:,0]>50)&(h[:,0]<300)&(rn>.05)))&~((N[:,2]<-.35)&(y<.02)&(z>.60)&(rn<.2)&(h[:,0]<60)); L[g]=6; L[(L==3)&(z<rim+.014)&(rn>.075)&(hue>29)&(h[:,1]>.42)&(N[:,2]>-.4)]=6; L[(L==3)&(z<rim+.014)&(rn>.055)&(h[:,2]<.5)&(h[:,0]>33)&(h[:,0]<120)&(y<.05)]=6
for _ in range(3):
    q=np.zeros((M,7)); np.add.at(q,A,np.eye(7)[L[B]]); np.add.at(q,B,np.eye(7)[L[A]]); sw_=((L==3)|(L==6))&(z<.72); L=np.where(sw_&(q[:,6]>=2),6,np.where(sw_&(q[:,3]>=2)&(q[:,6]<1),3,L))
print('faces',M,np.bincount(L,minlength=7)); np.savez(D+'/lab.npz',L=L,A=A,B=B)
pal=np.array([[60,90,200],[210,50,40],[150,150,230],[250,200,150],[230,200,90],[60,220,90],[255,0,200]],float); cv2.imwrite(D+'/lab.png',np.vstack([np.hstack([draw(V,F,pal[L],a,(0,0,0),2,640,680) for a in (0,90,180,270)]),np.hstack([draw(V,F,pal[L],a,(.1,0,.65),.5,640,680,mask=(L!=1)&(L!=2)&(L!=5)) for a in (0,90,180,270)])]))
