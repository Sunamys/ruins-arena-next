"""Puts Lilith's model (lilith.glb) on her bones: python tools/lilith/fit.py lilith.glb folder. Lowers her arms, parts the sword in its sheath and the braid from the rest, takes away the hands (hands.py makes better ones), closes the holes that leaves, and works out which bones hold each point. Writes fitted.npz and paint.png, in the measure of the game (she faces +x, y is up, her right is +z)."""
import bpy,sys,numpy as np,cv2
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
src,D=sys.argv[1:3]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o=[x for x in bpy.data.objects if x.type=='MESH'][0]; d=o.data
V=np.empty(len(d.vertices)*3,np.float32); d.vertices.foreach_get('co',V); V=V.reshape(-1,3).astype(float); L=np.empty(len(d.loops),np.int32); d.loops.foreach_get('vertex_index',L); F=L.reshape(-1,3); U=np.empty(len(L)*2,np.float32); d.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,3,2).astype(float)
img=[i for i in bpy.data.images if i.size[0]>500][0]; N=img.size[0]; P=np.array(img.pixels[:],np.float32).reshape(N,N,4)[::-1,:,:3].copy()
W,ix=np.unique(np.round(V,4),axis=0,return_inverse=True); G=ix.ravel()[F]; n=len(W); C=W[G].mean(1); X,Y,Z=C.T; fade=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---- the color of each face, evened out
c=U.mean(1); col=np.mean([P[np.clip(((1-q[:,1])*N).astype(int),0,N-1),np.clip((q[:,0]*N).astype(int),0,N-1)] for q in (c,*[.55*c+.45*U[:,k] for k in range(3)])],0); hsv=cv2.cvtColor(col[None].astype(np.float32),cv2.COLOR_RGB2HSV)[0]; H,Sa,Va=hsv.T
inc=coo_matrix((np.ones(3*len(F)),(G.ravel(),np.repeat(np.arange(len(F)),3))),(n,len(F))).tocsr(); deg=np.maximum(1,np.asarray(inc.sum(1)).ravel())
def even(m,k=4,own=.35):
    r=m.astype(float)
    for _ in range(k): r=own*m+(1-own)*np.asarray(inc.T@((inc@r)/deg)).ravel()/3
    return r>.5
def biggest(m,k=1):
    q=G[m]; e=np.vstack([q[:,:2],q[:,1:]]); lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),directed=False)[1]; s=np.bincount(lab[q[:,0]],minlength=n); top=np.argsort(-s)[:k]; return m&np.isin(lab[G[:,0]],top)
# ---- the sword in its sheath: what lies along the line from the pommel to the tip
a,b=np.array([-.245,-.02,.37]),np.array([-.045,.175,-.355]); ax=(b-a)/np.linalg.norm(b-a)
for _ in range(6): # the line is found by itself from a first guess
    r=np.linalg.norm(np.cross(W-a,ax),axis=1); t=(W-a)@ax; m=(r<.05)&(t>.0)&(t<.8)&((W[:,2]<-.1)|(W[:,2]>.24)); q=W[m]; mid=q.mean(0); e=np.linalg.svd(q-mid,full_matrices=False)[2][0]; ax=e*np.sign(e@ax); a=mid+ax*((np.array([-.245,-.02,.37])-mid)@ax)
r=np.linalg.norm(np.cross(C-a,ax),axis=1); t=(C-a)@ax; dark=(Va<.5)&(H<45); wide=np.interp(t,[-.05,.11,.13,.2,.23,.8],[.05,.05,.085,.085,.05,.045]); sword=even((r<wide)&(t>-.06)&(t<.82)&(dark|(t<.2)|(r<.03)),3); sword=biggest(sword); print('sword',sword.sum(),'axis',a.round(3),ax.round(3),'t',t[sword].min().round(3),t[sword].max().round(3))
# ---- the braid
pale=(Va>.68)&(Sa<.34)&(H>18)&(H<62); braid=biggest(even((abs(X)<.062)&(Y>.093)&(Z<.7)&(Z>.18)&((Y>.118)|pale),3)); print('braid',braid.sum(),Z[braid].min().round(3),Z[braid].max().round(3))
skin=((H<27)|(H>320))&(Sa>.08)&((Va>.45)|(H<16)|(H>330))&(Va>.2); near=(abs(X)<.15)&(Z>.655); hair=even(pale&near&(Z>.66),4); lock=(X>-.095)&(Y<-.022)&(Y>-.09)&(((Z>.684)&(Z<.735)&(X<-.0672))|((Z>=.735)&(Z<.768)&(X<-.0692))); hair|=lock; print('lock',lock.sum())   # the loose lock at her cheek
neck=even(skin&near&(np.hypot(X,(Y+.01)*.9)<.09),4); head=near&(neck|((hair|(Z>.75))&biggest((Z>.75)|(near&(hair|neck)))))&~braid; print('head',head.sum())
# ---- into the measure of the game
# (one scale for all of her, so that every length stays as it is in the model; FRAME.elf in src/body.ts has the same joints)
SC=61.5; up=lambda z:(z+.9515)*SC; SHX,EL,WR=.165,.46,.672; SH,UA,FA,SY,HIPY,KNEE,HEEL,HW=SHX*SC,(EL-SHX)*SC,(WR-EL)*SC,up(.605),62,37.9,10.5,5.5; DROP=4.8   # arms held out lift the shoulders by that much
x,y,z=W.T; s=abs(x); sg=np.sign(x); low=fade(.02,-.16,z); mid=np.interp(z,[-.95,-.8,-.7,-.6,-.4,-.2,0],[.073,.057,.064,.077,.073,.08,.09]); wide=s*SC; leg=HW+(s-mid)*SC; wide=wide*(1-low)+leg*low; swordv=np.zeros(n,bool); swordv[np.unique(G[sword])]=True
only=swordv.copy(); only[np.unique(G[~sword])]=False; wide=np.where(only,s*SC,wide)
crown=np.zeros(n,bool); crown[np.unique(G[head|biggest(Z>.755)])]=True; arm=(z>.42)&(s>.05)&~crown; B=np.stack([-y*SC,up(z),wide],1)
# The shoulder folds along a slanted line, from the armpit up through the joint to the top of the shoulder: the side of the ribs stays, and what lies beyond the line comes down with the arm. The collarbone sinks as it does.
hi=np.maximum(0,np.minimum(z,.68)-.605); u=(s-SHX)+np.where(z<.605,z-.605,.4*hi); half=.034+.34*hi; k=np.clip((u+half)/(2*half),0,1); t=np.where(arm,.4*k+.6*k*k*(3-2*k),0.)*np.pi/2; SJ=SY-DROP
sink=DROP*fade(.03,SHX+.01,s)*fade(.45,.6,z)*(z>.42)*~crown; dy,dz=B[:,1]-sink-SJ,B[:,2]-SH; Q=B.copy(); Q[:,1]=np.where(arm,SJ+np.cos(t)*dy-np.sin(t)*dz,B[:,1]-sink); Q[:,2]=np.where(arm,SH+np.cos(t)*dz+np.sin(t)*dy,B[:,2]); 
# Her shoulders as wide as in the picture (Meshy made them a quarter wider): the arms come in a little, and the plates lie closer round them.
IN=.95; Q[:,2]-=np.where(crown|(z<.3),0,IN*fade(.05,SHX,s)); SH-=IN; sy=np.clip(Q[:,1],SJ-UA,SJ); dv=np.stack([Q[:,0]*1.,Q[:,1]-sy,Q[:,2]-SH],1); ds=np.linalg.norm(dv,axis=1)+1e-9; less=np.where(ds>2.7,(2.7+(ds-2.7)*.5)/ds,1); on=np.where(arm&~crown,fade(-6.5,-1.5,Q[:,2]-SH)*fade(SJ-UA+3.5,SJ-UA+7.5,Q[:,1]),0); Q+=dv*np.array([1,.35,1])*((less-1)*on)[:,None]
Q[:,2]*=-sg; share=t/(np.pi/2); right=(sg<0).astype(int)
# ---- which bones hold each point
B_=['pelvis','spine','chest','head','hair0','hair1','upper0','upper1','fore0','fore1','thigh0','thigh1','shin0','shin1','foot0','foot1','sheath']; I={k:i for i,k in enumerate(B_)}; w=np.zeros((n,len(B_))); yy=Q[:,1]; by=B[:,1]
def flag(m): q=np.asarray(inc@m.astype(float)).ravel()/deg; return q
c=fade(70.5,82,by); p=1-fade(63.5,71.5,by); lg=1-fade(52.5,65.5,by); kn=1-fade(KNEE-4,KNEE+4,by); ft=1-fade(HEEL-3,HEEL+2.5,by); R=np.where(by<58.5,right,fade(-2.5,2.5,Q[:,2]))
strap=(x>.03)&(x<.115)&(y<-.128)&(z<.1)&(z>-.36); kn=np.where(strap,0,kn); ft=np.where(strap,0,ft); lg=np.where(strap,lg*.9,lg)
pouch=(flag(dark)>.4)&(x>.125)&(z<.14)&(z>-.13); lg=np.where(pouch,np.minimum(lg,.45),lg)
w[:,2]=c; w[:,1]=np.maximum(0,1-c-p); w[:,0]=p*(1-lg)
for i in (0,1): m=p*lg*(R if i else 1-R); w[:,I[f'thigh{i}']]=m*(1-kn); w[:,I[f'shin{i}']]=m*kn*(1-ft); w[:,I[f'foot{i}']]=m*kn*ft
f=1-fade(SJ-UA-3.6,SJ-UA+3.6,yy)
for i in (0,1): m=share*(right==i); w[:,I[f'upper{i}']]+=m*(1-f); w[:,I[f'fore{i}']]+=m*f
w[:,:6]*=(1-share)[:,None]; w[:,10:]*=(1-share)[:,None]
hd=np.where((z>.745)|((z>.728)&(y<-.05)&(s<.08)),1.,np.where(flag(head)>.5,np.where(flag(hair)>.5,1.,fade(98.5,104.5,by)),0.)); hd=np.where((z>.655)&(s<.15),hd,0); w*=(1-hd)[:,None]; w[:,3]+=hd
bw=w*0; top=fade(98,104.5,by); lo=1-fade(83,94,by); bw[:,3]=top; bw[:,4]=(1-top)*(1-lo); bw[:,5]=(1-top)*lo
sw=w*0; sw[:,I['sheath']]=1
# ---- the pieces
hand=(abs(X)>WR)&(Z>.4); xs=W[G][:,:,0]; bridge=(xs.min(1)<.004)&(xs.max(1)>-.004)&(Z<-.03)&~sword; print('bridges',bridge.sum()); 
# What lies hidden under the shoulder plates goes, or it would come through them as the arm turns.
from mathutils.bvhtree import BVHTree; from mathutils import Vector
tree=BVHTree.FromPolygons(W.tolist(),G.tolist()); i_=np.arange(160)+.5; ph=np.arccos(1-2*i_/160); th=np.pi*(1+5**.5)*i_; rays=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1); nf=np.cross(W[G[:,1]]-W[G[:,0]],W[G[:,2]]-W[G[:,0]]); nf/=np.linalg.norm(nf,axis=1)[:,None]+1e-12; hidden=np.zeros(len(G),bool)
for f in np.flatnonzero((abs(X)>.1)&(abs(X)<.36)&(Z>.56)&~head): o_=Vector(C[f]+nf[f]*.0015); see=[tree.ray_cast(o_,Vector(r_),3)[0] is None for r_ in rays if r_@nf[f]>.1]; near_=tree.ray_cast(o_,Vector(nf[f]),.035); hidden[f]=np.mean(see)<(.22 if near_[0] is not None and nf[near_[2]]@nf[f]<-.4 else .04)
hidden=hidden&even(hidden,2,.5); print('hidden',hidden.sum()); rest=~sword&~braid&~hand&~bridge&~hidden; OUT={}
def close(m,name): # the holes that a part leaves behind, and the open ends of the part itself
    g=G[m]; e=np.vstack([g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]]); have=set(map(tuple,e.tolist())); nxt={}
    for i,j in have:
        if (j,i) not in have: nxt.setdefault(j,[]).append(i)
    uv={}; fl=np.flatnonzero(m)
    for k in fl: 
        for q in range(3): uv[G[k,q]]=(k,q)
    more=[]; big=[]
    while nxt:
        s0=next(iter(nxt)); ring=[s0]; at=nxt[s0].pop(); 
        if not nxt[s0]: del nxt[s0]
        while at!=s0 and at in nxt: ring.append(at); v=nxt[at].pop(); (not nxt[at]) and nxt.pop(at); at=v
        if at!=s0 or len(ring)<3: continue
        big.append((len(ring),W[ring].mean(0).round(2).tolist())); more.append(ring)
    print(name,'faces',len(fl),'holes',sorted(big,key=lambda q:-q[0])[:6]); return more,uv
def patch(ring,at,u,own): # paint for a filled hole: laid flat on a clean piece of the brushwork beside it, as large as in the rest of the picture
    q=W[ring]; m0=q.mean(0); a_=np.linalg.svd(q-m0,full_matrices=False)[2][:2]; flat=np.vstack([(q-m0)@a_.T,[0,0]]); size=np.linalg.norm(flat,axis=1).max(); near=np.linalg.norm(C-m0,axis=1); reach=max(.07,size*1.6); f_=(near<reach)&own&(Va>.42)&(Sa<.5); M_=np.zeros((N,N),np.uint8)
    for t_ in U[f_]: cv2.fillConvexPoly(M_,np.round(np.stack([t_[:,0],1-t_[:,1]],1)*N).astype(np.int32),255)
    T_=cv2.distanceTransform(cv2.morphologyEx(M_,cv2.MORPH_CLOSE,np.ones((3,3))),cv2.DIST_L2,5); y_,x_=np.unravel_index(T_.argmax(),T_.shape); area=lambda t:abs(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])).sum() if t.shape[2]<3 else np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1).sum()
    two=np.concatenate([U[f_],np.zeros((f_.sum(),3,1))],2); dense=np.sqrt(area(two)/area(W[G[f_]])); k_=min(dense,.92*T_.max()/N/size); return [tuple(v) for v in np.array([x_/N,1-y_/N])+flat*k_]
def keep(name,m,at,hold,cap=None):
    fs=[[(G[k,q],*U[k,q]) for q in range(3)] for k in np.flatnonzero(m)]; pts=at.copy(); extra=[]; ws=hold.copy()
    if cap is not None:
        rings,uv=close(m,name)
        for ring in rings:
            if cap(ring): 
                j=len(pts)+len(extra); extra.append((at[ring].mean(0),hold[ring].mean(0))); u=[tuple(U[uv[v]]) for v in ring]; swatch=patch(ring,at,u,m); fs+=[[(ring[i],*swatch[i]),(ring[(i+1)%len(ring)],*swatch[(i+1)%len(ring)]),(j,*swatch[-1])] for i in range(len(ring))]
    if extra: pts=np.vstack([pts,[e[0] for e in extra]]); ws=np.vstack([ws,[e[1] for e in extra]])
    a=np.array([[(v,round(x_,6),round(y_,6)) for v,x_,y_ in f] for f in fs]).reshape(-1,3); u,j=np.unique(a,axis=0,return_inverse=True); v=u[:,0].astype(int); OUT[name]=(pts[v],j.reshape(-1,3),u[:,1:],ws[v])
wrist=lambda ring:not (abs(abs(W[ring,0].mean())-WR)<.03 and W[ring,2].mean()>.4)
keep('body',rest,Q,w,wrist); keep('sheath',sword,Q,sw,lambda r:True); keep('braid',braid,Q,bw,lambda r:True)
for k,(v,f,u,ww) in OUT.items(): print(k,len(v),len(f),v.min(0).round(1),v.max(0).round(1),'bare',int((ww.sum(1)<.99).sum()))
cv2.imwrite(D+'/paint.png',(P[...,::-1].clip(0,1)*255).round().astype(np.uint8)); np.savez(D+'/fitted.npz',bones=B_,**{k+'_'+q:a for k,t in OUT.items() for q,a in zip('vfuw',t)},axis=np.stack([a,ax]),joints=[SH,SJ,UA,FA])
