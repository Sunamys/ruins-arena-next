# Takes the bow out of the owner's two pictures of Lilith (new_front, new_back): python tools/lilith/clean.py, then knees.py. Needs opencv-python; writes to dist/checks.
import cv2, numpy as np
S='dist/checks/'
def curve(m, pts, w):
    for (a,b,wa),(c,d,wb) in zip([(*p,q) for p,q in zip(pts,w)],[(*p,q) for p,q in zip(pts[1:],w[1:])]):
        n=60
        for i in range(n+1):
            t=i/n; cv2.circle(m,(int(round(a+(c-a)*t)),int(round(b+(d-b)*t))),int(round((wa+(wb-wa)*t)/2)),255,-1)
def run(name, limbs, strings, keep, wipe, body, clones):
    im=cv2.imread(f'tools/lilith/new_{name}.webp'); m=np.zeros(im.shape[:2],np.uint8)
    for p,w in limbs: curve(m,p,w)
    for p in strings: curve(m,p,[3]*len(p))
    k=np.zeros_like(m)
    for poly in keep: cv2.fillPoly(k,[np.array(poly)],255)
    m[k>0]=0
    m=cv2.dilate(m,np.ones((7,7)))*(k==0)
    B=np.zeros_like(m)
    for poly in body: cv2.fillPoly(B,[np.array(poly)],255)
    out=im.copy(); soft=cv2.GaussianBlur(cv2.bitwise_and(m,B),(0,0),1.0)[...,None]/255.
    # On her: her own paint from right beside, moved over; what no piece reaches is filled in.
    paper=np.median(im[20:120,20:200].reshape(-1,3),0); plain=(np.abs(im.astype(float)-paper).max(2)<26).astype(np.uint8)*255; plain=cv2.dilate(cv2.morphologyEx(plain,cv2.MORPH_OPEN,np.ones((5,5))),np.ones((5,5))); near=cv2.dilate(cv2.bitwise_and(m,B),np.ones((41,41)))
    fill=cv2.inpaint(im,cv2.bitwise_or(m,cv2.bitwise_and(plain,near)),4,cv2.INPAINT_TELEA).astype(float)
    for poly,dx,dy in clones:
        c=np.zeros_like(m); cv2.fillPoly(c,[np.array(poly)],255); M=np.float32([[1,0,-dx],[0,1,-dy]]); src=cv2.warpAffine(im,M,(1024,1024),borderMode=cv2.BORDER_REPLICATE); bad=cv2.warpAffine(m,M,(1024,1024)); c[bad>0]=0; c[cv2.warpAffine(plain,M,(1024,1024))>0]=0; c=cv2.erode(c,np.ones((5,5)))
        g=cv2.GaussianBlur(c,(0,0),3)[...,None]/255.; fill=fill*(1-g)+src*g
    out=out*(1-soft)+fill*soft
    # Off her: clean paper.
    paper=np.median(im[20:120,20:200].reshape(-1,3),0); a=cv2.GaussianBlur(cv2.bitwise_and(m,cv2.bitwise_not(B)),(0,0),1)[...,None]/255.; out=(out*(1-a)+paper*a).clip(0,255).astype(np.uint8)
    cv2.imwrite(S+name+'.png',out); x=300 if name=='front' else 260; cv2.imwrite(S+name+'_see.png',np.hstack([im[:,x:x+400],out[:,x:x+400]]))
run('front',
 [([(658,166),(668,240),(672,310),(667,390),(655,450),(646,486)],[20,24,26,30,32,24]),
  ([(617,552),(607,600),(590,645),(572,685),(552,720),(520,757),(480,795),(440,832),(412,868),(402,905)],[32,32,34,32,28,24,20,18,18,22])],
 [[(655,180),(630,252)],[(586,392),(566,436)],[(522,565),(488,660)],[(452,765),(410,880)]],
 [[(560,440),(596,470),(636,470),(655,520),(652,545),(626,545),(600,545),(560,470)],[(600,440),(632,440),(640,488),(600,490)],[(540,455),(562,430),(570,470)]],
 [],
 [[(520,540),(598,535),(604,560),(607,600),(604,640),(610,650),(608,712),(562,712),(560,686),(545,655),(527,612)],[(449,745),(505,760),(511,790),(514,850),(464,855),(453,805)],[(440,540),(490,540),(493,620),(491,645),(497,665),(498,690),(440,690)],[(506,530),(530,530),(530,600),(521,596)]],
 [([(536,540),(612,540),(612,632),(536,632)],-34,20),([(548,632),(612,632),(612,710),(560,720)],34,14),([(440,760),(515,745),(515,850),(445,850)],4,44)])
run('back',
 [([(363,168),(355,240),(352,310),(357,380),(368,440),(380,478)],[20,24,28,32,34,34]),
  ([(400,562),(405,590),(413,628)],[28,28,24]),
  ([(462,712),(490,745),(512,770)],[26,24,24]),([(562,820),(590,850),(615,900)],[20,20,26])],
 [[(364,178),(393,247)],[(430,380),(455,445)],[(503,570),(532,660)],[(570,760),(620,900)]],
 [[(390,474),(430,474),(430,560),(395,562),(366,560),(366,522),(380,508)],[(503,690),(560,690),(562,860),(503,860)],[(440,430),(470,430),(470,470),(440,470)]],
 [],
 [[(424,540),(450,540),(450,655),(410,655),(417,600)],[(528,640),(545,640),(545,680),(524,680)],[(440,690),(463,690),(464,790),(440,790)],[(440,540),(512,560),(503,590),(490,630),(440,640)],[(520,760),(574,770),(572,810),(566,850),(520,850)],[(400,150),(440,150),(440,300),(393,300),(389,240)],[(400,370),(438,372),(431,385),(431,470),(400,470)],[(447,440),(500,420),(500,520),(440,520)]],
 [([(405,550),(440,550),(440,650),(405,650)],16,4)])
