"""Cuts his clothes out of the owner's picture: every piece is taken from inside its painted outline and laid flat, as a tailor would, and what lies over it (belts, a fist) is painted away along the cloth. Writes cut.npz (one flat picture for each piece) and cut.png to look at."""
import os,numpy as np,cv2; from PIL import Image,ImageDraw; from scipy.ndimage import map_coordinates as at,gaussian_filter as blur
D=os.path.dirname(os.path.abspath(__file__)); im=np.asarray(Image.open(D+'/king.webp').convert('RGB')).astype(float); H,W=im.shape[:2]
def line(p,n):
    """A smooth line through the given points, at even steps."""
    p=np.array(p,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,d[-1],n)
    if len(p)<3: return np.stack([np.interp(t,d,p[:,i]) for i in (0,1)],1)
    from scipy.interpolate import PchipInterpolator as P; return np.stack([P(d,p[:,i])(t) for i in (0,1)],1)
def flat(L,R,T,B,w,h,hide=()):
    l,r,t,b=line(L,h),line(R,h),line(T,w),line(B,w); u=np.linspace(0,1,w)[None,:,None]; v=np.linspace(0,1,h)[:,None,None]
    c=(1-u)*l[:,None]+u*r[:,None]+(1-v)*t[None]+v*b[None]-((1-u)*(1-v)*l[0]+u*(1-v)*r[0]+(1-u)*v*l[-1]+u*v*r[-1])   # a sheet stretched between four curved edges
    s=np.stack([at(im[...,i],[c[...,1],c[...,0]],order=1,mode='nearest') for i in range(3)],-1); m=np.zeros((H,W),'u1')
    for p in hide: cv2.fillPoly(m,[np.array(p,'i4')],1)
    if hide:
        k=at(m.astype(float),[c[...,1],c[...,0]],order=0)>0; x=np.arange(w)
        for y in range(h):   # along the row from one side to the other, and what has no other side goes on as it was
            ok=~k[y]
            if k[y].any() and ok.sum()>3:
                e=np.where(ok)[0]; row=np.stack([np.interp(x,e,blur(s[y,:,i]*0+s[y,:,i],0)[e]) for i in range(3)],-1); s[y][k[y]]=row[k[y]]
            elif not ok.any() and y: s[y]=s[y-1]
        g=np.random.default_rng(1).normal(size=(h,w)); g=blur(g,1.2)*14+blur(g,5)*40; soft=np.stack([blur(s[...,i],2.5) for i in range(3)],-1); e=blur(k.astype(float),2)[...,None]; s=s*(1-e)+(soft+g[...,None])*e
    return s.clip(0,255)
def clean(s,bad,grow=2):
    """Paints over what does not belong (the paper beside him, the blue behind a strap) from what is round it."""
    s=s.astype('u1'); m=cv2.dilate((blur(bad(s.astype(float)).astype(float),.8)>.35).astype('u1'),np.ones((2*grow+1,)*2)); m[:,0]&=1
    if m.all() or not m.any(): return s
    o=cv2.inpaint(s,m,7,cv2.INPAINT_TELEA).astype(float); g=np.random.default_rng(2).normal(size=m.shape); g=blur(g,1.1)*12+blur(g,4)*28; return (o+(g*blur(m.astype(float),1.5))[...,None]).clip(0,255)
lo=lambda s:s.min(-1); hi=lambda s:s.max(-1); sheet=lambda s:(lo(s)>196)&(hi(s)-lo(s)<34); blue=lambda s:s[...,2]>s[...,0]+4; notred=lambda s:sheet(s)|blue(s)|(s[...,0]<s[...,2]*1.12)&(lo(s)>90)
strap=[(533,404),(561,404),(586,545),(572,560),(552,552)]; sling=[(486,410),(540,412),(600,433),(640,456),(632,478),(590,458),(540,436),(486,424)]; fist=[(606,462),(700,462),(690,535),(612,535)]
C=dict(
 skirt=flat([(490,412),(489,440),(491,500),(505,580),(533,664),(561,728),(584,773)],[(607,418),(603,470),(615,528),(638,574),(671,630),(707,686),(738,742)],[(490,412),(607,418)],[(584,773),(620,760),(664,742),(700,739),(738,742)],256,384,[strap,sling,fist]),
 lining=flat([(668,594),(700,650),(742,708)],[(684,596),(740,640),(800,700)],[(668,594),(684,596)],[(742,708),(772,716),(800,700)],96,128),
 sleeve=flat([(630,240),(625,280),(625,320),(628,377)],[(672,232),(689,285),(704,330),(712,360)],[(630,240),(650,232),(672,232)],[(628,377),(642,364),(665,355),(690,353),(712,360)],192,224),
 linen=flat([(645,366),(651,385),(643,407)],[(693,357),(690,376),(692,392),(690,408)],[(645,366),(668,357),(693,357)],[(643,407),(666,405),(690,408)],160,128),
 glove=flat([(634,421),(638,440),(636,462),(638,474)],[(695,426),(688,438),(680,458),(675,484)],[(634,421),(646,413),(670,411),(695,426)],[(638,474),(655,478),(675,484)],192,192),
 belt=flat([(572,389),(572,411)],[(617,391),(616,413)],[(572,389),(617,391)],[(572,411),(616,413)],160,80),
 buckle=flat([(499,385),(499,415)],[(573,383),(573,416)],[(499,385),(530,381),(573,384)],[(499,415),(530,418),(573,414)],256,112),
 strap=flat([(538,414),(544,460),(558,520),(565,550)],[(556,412),(563,455),(577,518),(579,546)],[(538,414),(556,412)],[(565,550),(573,551),(579,546)],64,320),
 sling=flat([(559,421),(561,437)],[(634,460),(628,469)],[(559,421),(600,439),(634,460)],[(561,437),(595,453),(628,469)],240,64),
 hose=flat([(487,560),(485,640),(485,700),(488,773)],[(500,560),(521,640),(547,700),(574,772)],[(487,560),(500,560)],[(488,773),(520,782),(574,778)],192,320),
 cuff=flat([(502,788),(498,824)],[(571,787),(571,823)],[(502,788),(535,789),(571,787)],[(498,824),(532,820),(571,823)],160,96),
 boot=flat([(505,830),(504,872),(501,903)],[(557,829),(554,856),(551,896)],[(505,830),(557,829)],[(501,903),(526,900),(551,896)],160,192),
 foot=flat([(428,945),(428,954)],[(550,900),(551,953)],[(428,945),(462,930),(494,908),(520,900),(550,900)],[(428,954),(490,956),(551,953)],256,112),
 shawl=flat([(566,214),(588,240)],[(521,235),(494,258),(485,288),(492,312),(487,345)],[(566,214),(545,218),(521,235)],[(588,240),(576,253),(546,290),(514,320),(487,345)],256,256),
 yoke=flat([(594,193),(609,215)],[(640,160),(655,182),(674,213),(674,240)],[(594,193),(614,166),(632,154),(640,160)],[(609,215),(635,214),(658,221),(674,240)],192,192),
 collar=flat([(571,184),(576,202)],[(602,175),(592,192)],[(571,184),(602,175)],[(576,202),(592,192)],160,96),
 mail=flat([(611,296),(602,330),(594,360)],[(617,292),(621,322),(605,370)],[(611,296),(617,292)],[(594,360),(605,370)],96,192),
 trim=flat([(628,358),(629,376)],[(708,349),(710,359)],[(628,358),(652,345),(677,341),(708,349)],[(629,376),(642,364),(665,355),(690,353),(710,359)],256,48),
 rose=flat([(700,392),(694,440),(684,500),(678,584),(741,637),(805,690),(834,730),(800,762),(757,800)],[(742,384),(764,444),(780,512),(800,556),(828,604),(866,628),(922,674),(926,694)],[(700,392),(742,384)],[(757,800),(800,800),(838,775),(860,744),(896,710),(926,694)],256,384),
 stain=flat([(812,556),(850,590),(884,640),(924,690)],[(934,564),(972,612),(978,650),(975,672)],[(812,556),(866,570),(900,562),(934,564)],[(924,690),(950,660),(975,672)],160,160),
 brooch=flat([(575,199),(575,229)],[(605,199),(605,229)],[(575,199),(605,199)],[(575,229),(605,229)],96,96),
 fist=flat([(612,470),(612,530)],[(678,470),(678,530)],[(612,470),(678,470)],[(612,530),(678,530)],192,176),
 leaf=flat([(551,288),(563,300)],[(568,266),(573,290)],[(551,288),(568,266)],[(563,300),(573,290)],64,64))
for k,bad,g in (('sleeve',lambda s:(lo(s)>205)&(np.arange(s.shape[1])[None]>165)|(s[...,0]>s[...,2]+12)&(np.arange(s.shape[0])[:,None]<150),3),('linen',lambda s:s[...,0]>s[...,1]*1.32,1),('glove',lambda s:(s[...,0]>150)&(s[...,0]>s[...,1]*1.35),2),('belt',blue,1),('strap',blue,2),('sling',blue,1),('hose',lambda s:blue(s)|sheet(s),2),('cuff',sheet,1),('boot',sheet,2),('foot',lambda s:sheet(s)|((lo(s)>170)&(np.arange(s.shape[0])[:,None]<60)&(np.arange(s.shape[1])[None]<215)),4),('shawl',notred,3),('yoke',lambda s:sheet(s)|(lo(s)>186)|(np.arange(s.shape[1])[None]<10),3),('rose',lambda s:(s[...,0]<s[...,2]*1.22)|sheet(s)|(hi(s)<45),6),('mail',lambda s:s[...,2]>s[...,0]+12,2),('trim',lambda s:s[...,2]>s[...,0]-14,3),('fist',lambda s:(s[...,2]>s[...,0]+4)|((s[...,0]>s[...,1]*1.45)&(s[...,0]>110))|sheet(s),3),('lining',lambda s:s[...,2]>s[...,0]+6,2),('stain',sheet,1)): C[k]=clean(C[k],bad,g)
# his breast as it is in the picture, without what lies over it
X0,Y0,X1,Y1=452,214,652,424; m=np.zeros((H,W),'u1')
for p in ([(604,232),(618,222),(640,214),(638,240),(628,262),(620,300),(622,340),(627,378),(624,392),(560,384),(520,378),(496,388),(478,394),(500,360),(535,325),(572,280)],[(458,398),(468,372),(486,350),(504,344),(486,372),(470,398)]): cv2.fillPoly(m,[np.array(p,'i4')],1)
for p in ([(592,318),(612,276),(623,284),(624,342),(608,380),(588,364)],[(516,346),(520,318),(548,300),(556,266),(578,252),(584,272),(566,304),(546,318),(532,342)]): cv2.fillPoly(m,[np.array(p,'i4')],0)
m=cv2.erode(m,np.ones((3,3))); a=im[Y0:Y1,X0:X1]; k=m[Y0:Y1,X0:X1]>0; k&=blue(a)|(hi(a)<60); f=np.zeros_like(a); done=np.zeros(k.shape)
for q in (2,4,8,16,32,64): w=blur(k.astype(float),q); e=np.stack([blur(a[...,i]*k,q) for i in range(3)],-1)/np.maximum(w,1e-6)[...,None]; t=np.clip((w-.04)/.2,0,1)*(1-done); f+=e*t[...,None]; done+=t
f+=e*(1-done)[...,None]; g=np.random.default_rng(4).normal(size=k.shape); f+=(blur(g,1.1)*12+blur(g,5)*60)[...,None]; w=blur(k.astype(float),1.2)[...,None]; w=np.where(k[...,None],np.clip(w*2-1,0,1),0); C['torso']=np.asarray(Image.fromarray((a*w+f*(1-w)).clip(0,255).astype('u1')).resize((400,420),3))
np.savez('cut.npz',**{k:v.astype('u1') for k,v in C.items()}); T=Image.new('RGB',(1840,1000),'white'); d=ImageDraw.Draw(T); x=y=row=0
for k,v in C.items():
    i=Image.fromarray(v.astype('u1'))
    if x+i.width>1840: x=0; y+=row+18; row=0
    T.paste(i,(x,y+14)); d.text((x+2,y),k,fill='black'); x+=i.width+8; row=max(row,i.height)
T.save('cut.png'); print('cut',len(C),'pieces')
