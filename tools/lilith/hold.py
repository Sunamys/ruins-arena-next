"""The four hands of Lilith's two pictures. python hold.py sheet out.webp: enlarged on one sheet, for an image AI to paint anew. python hold.py back sheet_new.png: only the hands go back into model_front.webp and model_back.webp, as hands_front.webp and hands_back.webp."""
import sys,cv2,numpy as np
AT=[('model_front.webp',614,950),('model_front.webp',1100,925),('model_back.webp',630,925),('model_back.webp',1126,950)]; K=320; B=512
if sys.argv[1]=='sheet':
    q=[cv2.resize(cv2.imread(f)[y:y+K,x:x+K],(B,B),interpolation=cv2.INTER_LANCZOS4) for f,x,y in AT]; cv2.imwrite(sys.argv[2],np.vstack([np.hstack(q[:2]),np.hstack(q[2:])]),[cv2.IMWRITE_WEBP_QUALITY,96])
if sys.argv[1]=='back':
    new=cv2.imread(sys.argv[2]).astype(np.float32); pic={f:cv2.imread(f).astype(np.float32) for f in ('model_front.webp','model_back.webp')}; W=[(140,222,335,470),(135,185,352,470),(140,40,338,400),(132,165,350,460)] # where the hand is in each square
    for i,(f,x,y) in enumerate(AT):
        c=new[(i//2)*B:(i//2+1)*B,(i%2)*B:(i%2+1)*B]; old=cv2.resize(pic[f][y:y+K,x:x+K],(B,B),interpolation=cv2.INTER_LANCZOS4); a,b,d,e=W[i]; m=np.zeros((B,B),np.float32); m[b:e,a:d]=1; m=cv2.GaussianBlur(m,(0,0),5); bare=(old.min(2)>215)&(c.min(2)>215); c=c*(np.median(old[bare],0)/np.median(c[bare],0)); q=old+(c-old)*m[...,None]
        s=cv2.resize(q,(K,K),interpolation=cv2.INTER_AREA); k=cv2.resize(m,(K,K),interpolation=cv2.INTER_AREA)[...,None]; pic[f][y:y+K,x:x+K]=pic[f][y:y+K,x:x+K]*(1-np.minimum(1,k*8))+s*np.minimum(1,k*8)
    for f,p in pic.items(): cv2.imwrite(f.replace('model','hands'),p.clip(0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,95])
