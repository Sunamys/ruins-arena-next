# names each face of the light mesh: 0 other(rope, jar, sandals, bracelets) 1 robe 2 cloak 3 skin 4 hair
import sys,numpy as np,cv2; sys.path.insert(0,sys.argv[2]); from lib import *; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix,diags; from scipy.sparse.linalg import cg; from scipy.sparse.csgraph import connected_components
D=sys.argv[1]; t=np.load(D+'/thin.npz'); V,F=t['V'].astype(float),t['F']; e=np.load(D+'/cols.npz'); L0=np.load(D+'/lab0.npy'); C=V[F].mean(1); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=unit(n)
j=cKDTree(np.hstack([e['C'],e['N']*.01])).query(np.hstack([C,N*.01]),k=24,workers=4)[1]; vote=np.stack([(L0[j]==k).mean(1) for k in range(5)],1); med=lambda k:np.median(e[k][j],1); r,b,w=med('red'),med('blue'),med('white')
E=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); fi=np.tile(np.arange(len(F)),3); o=np.lexsort((E[:,1],E[:,0])); s=(E[o[1:]]==E[o[:-1]]).all(1); A,B=fi[o[1:]][s],fi[o[:-1]][s]; M=len(F)
hsv=lambda c:cv2.cvtColor(c[None].astype(np.float32),cv2.COLOR_RGB2HSV)[0]; hr,hb,hw=hsv(r),hsv(b),hsv(w); x,y,z=C.T; hue=(hr[:,0]+180)%360-180; blue=vote[:,1]+vote[:,2]
seed=np.full(M,-1); side=(x>.2)&(z<.2)&(y>-.1); lone=((x<-.24)&(z<.1)&(y>-.02))|((x>.15)&(z<.12)&(z>-.36)&(y>-.02))|((x<-.2)&(z<-.3))
seed[(blue>.7)&(hr[:,2]>.5)&(hue>21)&(z<.62)&~lone]=1; seed[(blue>.7)&(hr[:,1]>.7)&(hr[:,2]>.33)&(hue<14)&(z<.72)&~((z<-.72)&((abs(x)<.11)&(y<.03)|(x>.2)))]=2
seed[(vote[:,4]>.75)&(hr[:,2]<.35)&~((z<.1)&(z>-.45)&(x<.36)&(y<.05))&~((z<.05)&(x<.2))]=4; seed[side&(x>.375)]=4; seed[(z<-.45)&(x>.27)&(z>-.7)]=4
face=(z>.66)&(vote[:,3]>.6); arm=(z<.2)&(z>-.2)&(vote[:,3]>.6); seed[face|arm]=3
seed[(x>.2)&(x<.36)&(y>-.09)&(y<.045)&(z<.0)&(z>-.33)]=2; leg=np.zeros(M,bool)
for top,bot,r0,r1 in (((-.115,-.05,-.25),(-.10,-.006,-.5),.085,.075),((-.10,-.006,-.5),(-.066,-.006,-.7),.075,.055),((-.066,-.006,-.7),(-.046,-.02,-.86),.055,.05)):
    p,q=np.array(top),np.array(bot); k=np.clip(((C-p)@(q-p))/((q-p)@(q-p)),0,1); v=C-p-k[:,None]*(q-p); leg|=(z<=top[2])&(z>bot[2])&(np.linalg.norm(v,axis=1)<r0+(r1-r0)*k)&((unit(v)*N).sum(1)>.3)
seed[leg]=3
# feet and what is worn at the belt
foot=(z<-.8)&(((abs(x+.05)<.075)&(y<.09)&(z<-.84))|((x>.2)&(y>-.02))); seed[foot]=0; seed[(vote[:,0]>.6)&(z<.3)&(y<-.1)&(x<.17)]=0; seed[(z<-.05)&(z>-.26)&(y<-.1)&(x>.17)&(x<.24)&(vote[:,0]>.4)]=0
con=((C[B]-C[A])*N[A]).sum(1)/(np.linalg.norm(C[B]-C[A],axis=1)+1e-9); ang=1-(N[A]*N[B]).sum(1); el=np.exp(-(3.*(con>.02)+.4)*ang)+1e-3
G=coo_matrix((np.r_[el,el],(np.r_[A,B],np.r_[B,A])),(M,M)).tocsr(); dg=np.asarray(G.sum(1)).ravel(); hold=(seed>=0)*.6+1e-5; S=diags(dg+hold)-G; P=np.stack([cg(S,hold*(seed==k),rtol=1e-5,maxiter=600)[0] for k in range(5)],1); L=P.argmax(1)
for _ in range(3): # small islands join what is round them
    same=L[A]==L[B]; c=connected_components(coo_matrix((np.ones(same.sum()),(A[same],B[same])),(M,M)),directed=False)[1]; n_=np.bincount(c); sm=n_[c]<60; q=np.zeros((M,5)); np.add.at(q,A[~same],np.eye(5)[L[B[~same]]]); np.add.at(q,B[~same],np.eye(5)[L[A[~same]]]); cq=np.zeros((c.max()+1,5)); np.add.at(cq,c,q); L=np.where(sm&(cq[c].sum(1)>0),cq[c].argmax(1),L)
L[(L==4)&(x>.18)&(x<.352)&(y>-.1)&(y<.045)&(z<.03)&(z>-.4)]=2; L[(L==4)&(x>.18)&(x<np.where(z<-.24,.27,.32))&(y>-.1)&(y<.1)&(z<-.04)&(z>-.35)]=2; print('faces',M,np.bincount(L)); np.savez(D+'/p0.npz',L=L,red=r,blue=b,white=w,a=A,b=B,C=C,N=N)
