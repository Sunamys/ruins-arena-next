"""Second of three: python tools/lilith/grade.py folder. Lays the baked creases and light over Meshy's paint and brings the colors near the owner's picture."""
import sys,numpy as np,cv2
D=sys.argv[1]; p=cv2.imread(D+'/raw.png')[...,::-1].astype(np.float32)/255; b=np.load(D+'/bake.npz'); ao=b['ao'].astype(np.float32)/255; n=b['nor'].astype(np.float32)/127-1
hsv=cv2.cvtColor(p,cv2.COLOR_RGB2HSV); h,s,v=[hsv[...,i] for i in range(3)]; ramp=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
r,g,bl=p[...,0],p[...,1],p[...,2]
gold=ramp(.18,.36,s)*ramp(24,32,h)*(1-ramp(52,62,h))*ramp(.3,.5,v)*(1-ramp(.88,.97,v)*ramp(.5,.3,s)); hair=ramp(.86,.95,v)*ramp(.12,.2,s)*ramp(28,34,h); gold*=1-hair
face=cv2.imread(D+'/head.png',0)>0 # her face is known by its place, not by its color
yellow=ramp(27,33,h)*ramp(.16,.24,s); skin=(face*(1-yellow)*ramp(.0,.06,r-bl)*1.0).astype(np.float32); skin=np.where(face&(yellow<.5),1.,0.).astype(np.float32); skin=cv2.GaussianBlur(cv2.medianBlur((skin*255).astype(np.uint8),9),(0,0),2)/255.*face; hands=((h>300)|(h<20))*ramp(.5,.65,v)*(1-ramp(.42,.55,s))*(~face); gold*=1-skin
crease=1-ramp(.02,.75,ao); edge=np.clip(cv2.GaussianBlur(ao,(0,0),7)-ao,-1,1); up=n[...,2]*.5+.5; front=np.clip(-n[...,1],0,1)
mean=cv2.GaussianBlur(p,(0,0),24); q=mean+(p-mean)*(1.35-.35*skin[...,None])                      # its own brushwork, stronger
warm=np.array([1.05,.93,.68]); q=q*(1-gold[...,None]*.6)+q*warm*gold[...,None]*.6 # gold as in the picture
q=q*(1-skin[...,None]*.7)+q*np.array([1.06,1.0,.89])*skin[...,None]*.7            # no violet in the skin
shade=np.stack([.46+.54*(1-crease),.36+.64*(1-crease),.30+.70*(1-crease)],-1); k=(1-.97*skin)[...,None]; q*=1-(1-shade)*k*.9
cool=np.array([.86,.92,1.02]); low=(1-ramp(.1,.6,up))[...,None]*(1-np.maximum(skin,hands))[...,None]; q*=1-low*(1-cool*.86)   # shade from below, a little cold
gleam=(ramp(.62,.95,up)*.10+ramp(.05,.22,-edge)*.22)*gold; q+=gleam[...,None]*np.array([1,.92,.62])
cv2.imwrite(D+'/graded.png',(q.clip(0,1)[...,::-1]*255).astype(np.uint8))
