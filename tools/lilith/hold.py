"""The four hands of Lilith's two pictures. python hold.py sheet out.webp: enlarged on one sheet, for an image AI to paint anew. python hold.py back sheet_new.png: only the hands go back into model_front.webp and model_back.webp, as hands_front.webp and hands_back.webp."""
import sys,cv2,numpy as np
AT=[('model_front.webp',614,950),('model_front.webp',1100,925),('model_back.webp',630,925),('model_back.webp',1126,950)]; K=320; B=512
if sys.argv[1]=='sheet':
    q=[cv2.resize(cv2.imread(f)[y:y+K,x:x+K],(B,B),interpolation=cv2.INTER_LANCZOS4) for f,x,y in AT]; cv2.imwrite(sys.argv[2],np.vstack([np.hstack(q[:2]),np.hstack(q[2:])]),[cv2.IMWRITE_WEBP_QUALITY,96])
