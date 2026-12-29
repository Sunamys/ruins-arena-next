"""python tools/lilith/ivory.py plain.png graded.png fitted.npz out.png [picture]: her armor in Meshy's own paint, ivory and light gold, which the owner picked, with only a breath of shade in the creases; her skin and hair keep the warmer colors."""
import sys,numpy as np,cv2
rd=lambda f:cv2.imread(f)[...,::-1].astype(np.float32)/255; p,g=rd(sys.argv[1]),rd(sys.argv[2]); d=np.load(sys.argv[3]); N=len(p); ramp=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def spots(f,u): m=np.zeros((N,N),np.uint8); [cv2.fillConvexPoly(m,t,255) for t in np.round(np.stack([u[f][...,0],1-u[f][...,1]],-1)*N).astype(np.int32)]; return cv2.GaussianBlur(cv2.dilate(m,np.ones((5,5))),(0,0),1).astype(np.float32)/255
f,c=d['body_f'],d['body_v'][d['body_f']].mean(1); own=np.maximum(spots(f[c[:,1]>100.5],d['body_u']),spots(d['braid_f'],d['braid_u']))[...,None]
w=np.array([.3,.59,.11],np.float32); lp,lg=p@w,g@w; crease=np.clip(lg/np.maximum(lp,.02),.45,1)**.36; hsv=cv2.cvtColor(p,cv2.COLOR_RGB2HSV); leather=(1-ramp(.40,.55,hsv[...,2]))[...,None]
a=p*crease[...,None]; m=cv2.GaussianBlur(a,(0,0),14); a=m+(a-m)*1.0; s=cv2.cvtColor(a.clip(0,1),cv2.COLOR_RGB2HSV); gold=(ramp(.24,.42,s[...,1])*ramp(24,32,s[...,0]))[...,None]*(1-leather)
warm=np.array([1.15,1.10,1.03],np.float32); a=a*warm; a=a*(1-gold*.25)+a*np.array([1.03,.98,.84],np.float32)*gold*.25; a=a*(1-leather)+(p*np.array([1.12,.98,.86],np.float32))*leather
r=a*(1-own)+g*own; cv2.imwrite(sys.argv[4],(r[...,::-1].clip(0,1)*255).round().astype(np.uint8))
on=(own[...,0]<.1)&(lp>.45); print('ivory',np.median(r[on],0).round(2))
