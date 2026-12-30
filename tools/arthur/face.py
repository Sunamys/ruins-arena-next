"""Puts his previous face (from the owner's first picture, `tools/bust`), with its ears and neck, into the new head, under the new hair and crown: python face.py folder bust.npz FACE.png out.npz. Lined up by eyes and chin."""
import sys,numpy as np,cv2; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
D=sys.argv[1]; b=np.load(sys.argv[2]); j=np.load(D+'/joined.npz'); P,F,L=j['P'].astype(float),j['F'].astype(int),j['L']; U=np.load(D+'/lay.npz')['U']; im=cv2.imread(D+'/paint.png')[...,::-1].astype(np.float32)/255; N=im.shape[0]
fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); K=.69; EYE=np.array([0,.25,0]); 
c=U.mean(1); px=np.median(np.stack([im[np.clip(((1-(c[:,1]*w+U[:,k,1]*(1-w)))*N).astype(int),0,N-1),np.clip(((c[:,0]*w+U[:,k,0]*(1-w))*N).astype(int),0,N-1)] for w in (.4,1.) for k in range(3)]),0); h=cv2.cvtColor(px[None],cv2.COLOR_RGB2HSV)[0]; C=P[F].mean(1); hd=L==3
skin=hd&((h[:,0]<31.5)|(h[:,0]>320)|(h[:,1]<.13))&(C[:,1]<100.5); front=hd&(C[:,0]>2.6)&(C[:,1]<97.7)&(abs(C[:,2])<4.4); skin|=front&~((h[:,0]>33)&(h[:,2]>.5)&(h[:,1]>.25)&(C[:,1]>97.9)); skin|=hd&(abs(C[:,2])>4.3)&(C[:,1]>92.6)&(C[:,1]<97.6)&(C[:,0]>-1.3)&(C[:,0]<2.)&((h[:,0]<37)|(h[:,0]>320))
# smoothed over the neighbors, so that no specks stay
e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); t=np.tile(np.arange(len(F)),3); o=np.lexsort((e[:,1],e[:,0])); q=(e[o[1:]]==e[o[:-1]]).all(1); a_,b_=t[o[1:]][q],t[o[:-1]][q]; q=hd[a_]&hd[b_]; a_,b_=a_[q],b_[q]; G=coo_matrix((np.ones(2*len(a_)),(np.r_[a_,b_],np.r_[b_,a_])),(len(F),)*2).tocsr(); dg=np.maximum(1,np.asarray(G.sum(1)).ravel()); s=skin.astype(float)
for _ in range(4): s=np.where(hd,.4*s+.6*(G@s)/dg,0)
skin=hd&(s>.5); 
for want in (True,False): # islands under 60 faces go with what is round them
    m=np.flatnonzero(hd&(skin==want)); g=G[m][:,m]; n,l=connected_components(g,directed=False); small=np.bincount(l)[l]<60; skin[m[small]]=not want
m=np.flatnonzero(L==6); w=np.concatenate([F[m]]); n,l=connected_components(coo_matrix((np.ones(len(m)*2),(np.r_[w[:,0],w[:,1]],np.r_[w[:,1],w[:,2]])),(len(P),)*2),directed=False); l=l[w[:,0]]; big=np.bincount(l).argmax(); cnt=np.bincount(l); mean=lambda a:np.bincount(l,weights=a[m])/np.maximum(cnt,1); my,mz,mx_=mean(C[:,1]),mean(C[:,2]),mean(C[:,0]); print([(int(cnt[k]),round(mx_[k],1),round(my[k],1),round(mz[k],1)) for k in np.argsort(-cnt)[:8] if cnt[k]]); go=(cnt<200)&(my>86.6)&(abs(mz)<4.2)&(np.arange(len(cnt))!=big); skin[m[go[l]]]=True
print('skin away',int(skin.sum()),'hair and crown kept',int((hd&~skin).sum()))
# where the new face was, to lay the old one in its place
fr=P[F[skin&front]].reshape(-1,3); nose=fr[abs(fr[:,2])<1.2][:,0].max(); Vf=b['faceV']; onose=Vf[(abs(Vf[:,2])<1.8)&(Vf[:,1]<2)][:,0].max(); at=np.array([nose-onose*K,96.62-.25*K,.0]); print('nose',nose,onose*K,'put at',at,'chin',(Vf[:,1].min()*K+at[1]),fr[:,1].min())
parts=[]; hair=P[F[hd&~skin]]; hc=hair.mean(1); hn=np.cross(hair[:,1]-hair[:,0],hair[:,2]-hair[:,0]); hn/=np.linalg.norm(hn,axis=1)[:,None]+1e-9; T=cKDTree(hc)
for k in ('face','neck'):
    v=b[k+'V']*K+at; f=b[k+'F']
    if k=='face': # whatever of the forehead and temples would stand out through the hair is drawn in under it; the ears stay out
        ear=(abs(b['faceV'][:,2])>7.0)&(b['faceV'][:,1]<2.8)&(b['faceV'][:,1]>-4.5); fy,fz=b['faceV'][:,1],abs(b['faceV'][:,2]); up=np.maximum(fade(2.4,4.2,fy),fade(5.6,6.6,fz)*fade(-1.5,.5,fy)); mid=np.array([-1.5,95.5,0]); vis=np.zeros(len(v))
        for _ in range(14):
            d,i=T.query(v,k=6); sd=((v[:,None]-hc[i])*hn[i]).sum(2).mean(1); out=(sd>-.1)&(d[:,0]<1.6)&(up>0)&~ear; w=mid-v; w/=np.linalg.norm(w,axis=1)[:,None]; mv=np.where(out,np.minimum(.16,sd+.14),0)*up; e2=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); s2=np.zeros(len(v)); n2=np.zeros(len(v)); np.add.at(s2,e2[:,0],mv[e2[:,1]]); np.add.at(n2,e2[:,0],1); mv=.5*mv+.5*s2/np.maximum(n2,1); v=v+w*mv[:,None]
        print('drawn in up to',round(float(np.linalg.norm(v-(b['faceV']*K+at),axis=1).max()),2))
    parts.append((v,f,b[k+'U'][f]))
np.savez(sys.argv[4],faceV=parts[0][0],faceF=parts[0][1],faceU=parts[0][2],neckV=parts[1][0],neckF=parts[1][1],neckU=parts[1][2],skin=skin)
