"""Names each face of the light T-pose: python parts.py folder. 0 worn things (rope, jar, sandals, bracelets) 1 robe 2 cloak 3 skin 4 hair 5 the part of the cloak that lies on her chest and shoulder."""
import bpy,sys,os,numpy as np,cv2; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from lib import *; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix,diags; from scipy.sparse.linalg import cg; from scipy.sparse.csgraph import connected_components; from mathutils.bvhtree import BVHTree; from mathutils import Vector
D=sys.argv[1]; t=np.load(D+'/thin.npz'); V,F=t['V'].astype(float),t['F']; e=np.load(D+'/heavy.npz'); C=V[F].mean(1); N=unit(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])); M=len(F); hsv=lambda c:cv2.cvtColor(c[None].astype(np.float32),cv2.COLOR_RGB2HSV)[0]
j=cKDTree(np.hstack([e['C'],e['N']*.01])).query(np.hstack([C,N*.01]),k=16,workers=4)[1]; c=np.median(e['col'][j],1); h=hsv(c); hue=(h[:,0]+180)%360-180; x,y,z=C.T; ax=abs(x)
# what is seen from the middle of her body, or of an arm, without anything between is robe or skin; what lies behind something is cloak or hair
tree=BVHTree.FromPolygons(V.tolist(),F.tolist()); inner=np.zeros(M,bool)
def clear(i,to): p=Vector(C[i]-N[i]*.002); d=Vector(to)-p; l=d.length; return (N[i]@np.array(d)<0) and tree.ray_cast(p,d.normalized(),l)[0] is None
for i in range(M):
    if z[i]>.62: continue
    s=np.sign(x[i]); body=(0,-.045,min(z[i],.5)); inner[i]=clear(i,body) or (z[i]>.15 and ax[i]>.14 and clear(i,(s*max(ax[i],.17),-.02,.49)))
red=((hue<17)&(h[:,1]>.62)&(h[:,2]>.18)); dark=h[:,2]<.27; blood=(hue<8)&(h[:,1]>.85)&(ax>.55)
seed=np.full(M,-1); seed[~inner&(z<.5)&(y>.0)&~dark]=2; seed[~inner&red&(z<.6)&(y>.03)]=2; seed[inner&~red&~dark&(hue>21)&(z<.56)&(ax<.58)]=1; seed[inner&red&(z<.62)&(z>.2)&(ax<.45)]=5; seed[red&(z>.40)&(z<.66)&(y<.02)&(ax<.45)]=5
seed[(h[:,2]<.17)&(h[:,1]<.95)&((z>.0)&~inner|(z>.62))]=4; seed[dark&(x>.40)&(y>.02)&(z<.4)]=4; seed[dark&(z>.66)]=4; seed[(x>.42)&(z<.36)&(z>-.9)&(y>.03)&(h[:,2]<.35)]=4
face=(ax<.075)&(y<-.05)&(z>.68)&(z<.84)&(h[:,2]>.33); neck=(z>.58)&(z<.70)&(ax<.07)&(y<-.02)&(h[:,2]>.35)&(hue>14)&(h[:,1]<.7); seed[face|neck]=3; seed[(ax>.60)&~blood&(h[:,2]>.35)]=3; seed[(ax>.60)&(blood)]=0; seed[(x<-.655)&(x>-.70)&(h[:,1]<.3)]=0
feet=(z<-.78)&(ax<.13)&(y<.055); seed[feet&(h[:,2]>.45)]=3; seed[feet&(h[:,2]<.35)]=0
seed[(z<-.02)&(z>-.13)&(x>.06)&(x<.17)&(y<-.17)]=0 # the jar
seed[(y<-.16)&(z<.15)&(z>-.58)&(ax<.12)&(h[:,1]>.72)&(hue>18)&~inner]=0
front=~inner&(h[:,2]>.12); seed[front&(z<.03)&(z>-.15)&(x>.05)&(x<.18)&(y<-.15)]=0; seed[front&(y<-.10)&(z<.06)&(z>-.62)&(ax<.12)]=0; seed[(h[:,1]>.70)&(hue>17)&(z>.02)&(z<.24)&(y<.02)&(ax<.21)&(h[:,2]>.2)&(h[:,2]<.62)&~inner]=0
seed[(ax>.44)&(ax<.585)&~dark&(y<.05)&(z>.2)&~((h[:,2]>.5)&(z>.44)&(ax>.5))]=1 # the sleeves, inside and out
seed[~inner&(hue>20)&(h[:,2]>.27)&~feet&(((z<-.62)&(ax<.30))|((z<.0)&(x>.13)&(x<.20)&(y<.05)))]=1; seed[(x>.33)&(z<-.62)&(y>.03)]=4
E_=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); fi=np.tile(np.arange(M),3); o=np.lexsort((E_[:,1],E_[:,0])); s=(E_[o[1:]]==E_[o[:-1]]).all(1); A,B=fi[o[1:]][s],fi[o[:-1]][s]
con=((C[B]-C[A])*N[A]).sum(1)/(np.linalg.norm(C[B]-C[A],axis=1)+1e-9); ang=1-(N[A]*N[B]).sum(1); dc=np.linalg.norm(c[A]-c[B],axis=1); el=np.exp(-(3.*(con>.02)+.4)*ang-9*dc)+1e-3; K=6
G=coo_matrix((np.r_[el,el],(np.r_[A,B],np.r_[B,A])),(M,M)).tocsr(); dg=np.asarray(G.sum(1)).ravel(); hold=(seed>=0)*.5+1e-5; S=diags(dg+hold)-G; P=np.stack([cg(S,hold*(seed==k),rtol=1e-5,maxiter=600)[0] for k in range(K)],1); L=P.argmax(1)
for _ in range(3): # small islands join what is round them
    same=L[A]==L[B]; g=connected_components(coo_matrix((np.ones(same.sum()),(A[same],B[same])),(M,M)),directed=False)[1]; sm=np.bincount(g)[g]<45; q=np.zeros((M,K)); np.add.at(q,A[~same],np.eye(K)[L[B[~same]]]); np.add.at(q,B[~same],np.eye(K)[L[A[~same]]]); cq=np.zeros((g.max()+1,K)); np.add.at(cq,g,q); L=np.where(sm&(cq[g].sum(1)>0),cq[g].argmax(1),L)
L[(ax<.12)&(y<-.12)&(z<.05)&(z>-.62)&front&(h[:,1]>.6)&(hue>16)]=0; L[(((x-.115)/.062)**2+((z+.065)/.095)**2<1)&(y<-.175)&(front|(h[:,1]<.42))]=0; L[(ax<.12)&(z>-.62)&(z<-.47)&(y<-.17)&front]=0
np.savez(D+'/p0.npz',L=L,col=c,C=C,N=N,inner=inner); print('faces',M,np.bincount(L)); PAL=np.array([[60,120,230],[225,205,150],[200,40,30],[250,140,200],[60,60,90],[240,170,30]],float)
cv2.imwrite(D+'/parts.png',np.vstack([np.hstack([draw(V,F,q,a,(0,0,0),2.0,760,760) for a in (0,90,180,270)]) for q in (c*255,PAL[L])]))
