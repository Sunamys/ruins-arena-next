"""The face, painted flat from the front (z across, y up) and laid straight onto the head."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from scipy.interpolate import griddata
K=80; Z=8.6; Y0,Y1=-10.6,10.6; W,Hh=int(2*Z*K),int((Y1-Y0)*K); rng=np.random.default_rng(4)
px=lambda p:[((a+Z)*K,(Y1-b)*K) for a,b in p]
def spline(p,close=False,n=24):
    p=np.array(p,float); m=len(p); out=[]; R=range(m if close else m-1)
    for i in R:
        a,b,c,d=(p[(i-1)%m],p[i],p[(i+1)%m],p[(i+2)%m]) if close else (p[max(i-1,0)],p[i],p[i+1],p[min(i+2,m-1)])
        for t in np.linspace(0,1,n,endpoint=False): out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not close: out.append(p[-1])
    return out
img=np.zeros((Hh,W,3)); yy,zz=np.mgrid[Y1:Y0:Hh*1j,-Z:Z:W*1j]; az=np.abs(zz)
def noise(sig,seed): q=gaussian_filter(np.random.default_rng(seed).standard_normal((Hh//4+1,W//4+1)),sig/4*K/10); q/=q.std(); return np.asarray(Image.fromarray(q.astype('f4')).resize((W,Hh),Image.BICUBIC))
C=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
def wash(mask,col,a): global img; m=np.clip(mask,0,1)[...,None]*a; img=img*(1-m)+C(col)*m
def shape(pts,blur=0,close=True,width=0,sm_=True):
    m=Image.new('L',(W,Hh)); d=ImageDraw.Draw(m); q=px(spline(pts,close) if sm_ else pts)
    d.polygon(q,fill=255) if not width else d.line(q,fill=255,width=int(width*K),joint='curve')
    r=np.asarray(m.filter(ImageFilter.GaussianBlur(blur*K)) if blur else m)/255.; return r
def two(pts,**k): return np.maximum(shape(pts,**k),shape([(-a,b) for a,b in pts],**k))
blob=lambda z,y,rz,ry:np.exp(-(((az-z)/rz)**2+((yy-y)/ry)**2))
img[:]=C('#ecc9a9'); wash(.5+.5*np.tanh(noise(9,1)),'#f6dcc0',.45); wash(.5+.5*np.tanh(noise(5,2)),'#dfae8c',.22)
# the slow colors of a face: pale brow, warm middle, cooler jaw
wash(blob(3.9,-2.1,2.0,1.6),'#d98a6e',.38); wash(blob(0,-2.7,1.3,1.3),'#d98468',.34); wash(np.clip((az-4.6)/3,0,1)*np.clip((3.4-yy)/2.4,0,1),'#c78f72',.3); wash(np.clip((az-6.75)/.35,0,1),'#d98c70',.5)
wash(blob(2.6,-7.0,3.2,1.6),'#c79a80',.32); wash(blob(0,-8.4,1.4,.9),'#e0a288',.25); wash(np.clip((yy-3.0)/3.5,0,1),'#c08f6b',.42)
# the hollows, from the solid itself
d=np.load('head.npz'); v,n,ao=d['v'],d['n'],d['ao']; ok=(n[:,0]>.05)|(np.abs(v[:,2])>4.5); gz,gy=np.meshgrid(np.linspace(-Z,Z,W//8),np.linspace(Y1,Y0,Hh//8))
A=griddata((v[ok,2],v[ok,1]),ao[ok],(gz,gy),method='linear',fill_value=.9); A=np.asarray(Image.fromarray(A.astype('f4')).resize((W,Hh),Image.BICUBIC)); A=gaussian_filter(A,K*.09); wash(np.clip((.9-A)*1.5,0,1)*np.clip((5.6-az)/2.6,0,1),'#945a46',.62)
# eyes
inn,out_=1.42,4.5
def lid(up,o=0,a=inn,b=out_,n=22): t=np.linspace(0,1,n); l=-.12+.5*t; q=np.sin(np.pi*t**(.86 if up else 1.15)).clip(0)**(.72 if up else .8); return list(zip(a+(b-a)*t,l+(.74 if up else -.5)*q+o))
wash(two([(1.2,1.5),(3,2.0),(5.4,1.6),(5.2,.2),(3.2,-.2),(1.3,.2)],blur=.28),'#8e5843',.6)
wash(two([(1.6,-.9),(3.2,-1.15),(4.8,-.6),(4.6,-.1),(3.2,-.5),(1.7,-.35)],blur=.18),'#b87762',.35)
eye=two(lid(1)+lid(0)[::-1],sm_=False); open_=eye.copy()
def inside(m): return m*open_
wash(eye,'#d9cdbf',1); g=lambda z,y,r,ry=None:((((az-z)/r)**2+((yy-y)/(ry or r))**2)); disc=lambda z,y,r,ry=None,s=.12:np.clip((1-np.sqrt(g(z,y,r,ry)))/s+.5,0,1)
iz,iy=2.9,.26; wash(inside(disc(iz,iy,.70)),'#22323c',1); wash(inside(disc(iz,iy,.58,s=.4)),'#54758a',1); wash(inside(disc(iz,iy-.2,.42,.3,.7)),'#92b2bc',.8); wash(inside(disc(iz,iy,.29)),'#10161c',1)
hood=two([(1.2,3),(5,3)]+[(a,b-.3) for a,b in lid(1)][::-1],blur=.09,sm_=False); wash(inside(hood),'#3a2a2c',.72)
for sgn in (1,-1): m=np.clip(1.5-np.hypot(zz-sgn*iz-.2,yy-iy-.2)/.085,0,1); wash(m*open_,'#fffaf0',.95)
u=lid(1); wash(two(u+[(4.95,.62)]+[(a,b+.05+.24*np.sin(np.pi*min(1,.25+.75*i/21))) for i,(a,b) in enumerate(u)][::-1],blur=.02,sm_=False),'#2b1b17',.95)
wash(two(lid(0,-.03),close=False,width=.07,blur=.03),'#8a4d40',.75); wash(two([(1.6,.7),(2.4,1.12),(3.4,1.25),(4.5,1.0)],close=False,width=.08,blur=.05),'#6f3f30',.6)
# brows: strong and straight, low over the eyes and drawn down to the nose
B=[(1.0,1.18),(1.25,1.72),(2.9,2.16),(4.6,2.5),(5.9,2.12),(4.6,2.1),(3.0,1.64),(1.5,1.12)]
wash(two(B,blur=.07),'#5d4129',.9)
for i in range(46):
    t=rng.random(); a=1.15+4.6*t; b=1.4+.88*t**.8+rng.normal(0,.1); s=.28+.22*rng.random(); wash(two([(a,b),(a+s*.55,b+s*.55*(1-t)),(a+s*1.2,b+s*.55*(1-1.6*t))],close=False,width=.055,blur=.02),['#3a2615','#7c5a38','#4a3019'][i%3],.6)
# lips and the shade under them
both=lambda p:[(-a,b) for a,b in p][::-1]+[q for q in p if q[0]>0]
wash(shape(both([(0,-5.02),(.5,-4.88),(1.2,-5.1),(2.0,-5.5),(1.2,-5.42),(0,-5.46)]),blur=.08),'#b36e5e',.6); wash(shape(both([(0,-5.42),(1.2,-5.42),(1.9,-5.52),(1.2,-5.98),(0,-6.18)]),blur=.12),'#cc8876',.45)
wash(shape(both([(0,-5.75),(.8,-5.8),(.7,-6.0),(0,-6.05)]),blur=.12),'#f0b9a4',.5); wash(shape(both([(0,-5.45),(.6,-5.38),(1.4,-5.45),(2.15,-5.62)]),close=False,width=.09,blur=.03),'#5a2c25',.9); wash(shape(both([(0,-6.75),(1,-6.7),(.8,-7.05),(0,-7.1)]),blur=.18),'#a8705a',.4)
# nose: nostrils, and a stroke of light down the bridge
wash(two([(.3,-3.35),(.8,-3.2),(1.0,-3.42),(.5,-3.55)],blur=.05),'#5d2f28',.8); wash(shape([(-.22,1.0),(.22,1.0),(.3,-2.2),(-.3,-2.2)],blur=.16),'#fbe6cd',.55); wash(blob(0,-2.35,.42,.32),'#fff0dc',.55)
g_=noise(1.1,7); wash(np.clip(g_*.5,0,1),'#b98063',.07)
ramp=np.linspace(0,1,W)[None,:,None]; img[-22:]=C('#e2a88a')*(1-ramp)+C('#7a3f30')*ramp
im=Image.fromarray(img.clip(0,255).astype('u1')).resize((W//2,Hh//2),Image.LANCZOS); im.save('face.png'); print(im.size)
