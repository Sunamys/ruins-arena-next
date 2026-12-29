"""Lays a net of COLS by ROWS knots over Arthur's cloak (fitted.npz), for the cloth in src/cloth.ts: prints, row by row from the shoulders down, each knot's x, y, z, how far it hangs free and how far his left arm holds it."""
import numpy as np,json
COLS,ROWS=11,11; TOP,HEM=77,13.5
d=np.load('fitted.npz'); v,w=d['cloak_v'],d['cloak_w']; a=np.degrees(np.arctan2(v[:,2],-(v[:,0]+1.5))); out=[]
for r in range(ROWS):
    y=TOP+(HEM-TOP)*r/(ROWS-1); m=abs(v[:,1]-y)<5; lo,hi=(np.percentile(a[m&(abs(a)<125)],[1,99]) if y<68 else (-104,82)); g=np.linspace(lo,hi,90); P=[]
    for q in g:
        k=np.exp(-((a-q)/6)**2-((v[:,1]-y)/3)**2)*m; k/=k.sum()+1e-12; P.append([*(k@v),*(k@w)])
    P=np.array(P); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,[0,2]],axis=0).T))]; at=np.linspace(0,s[-1],COLS); Q=np.stack([np.interp(at,s,P[:,i]) for i in range(5)],1); Q[:,1]=y; out.append(Q)
out=np.array(out); sm=out.copy()
for _ in range(2): sm[1:-1]=(sm[:-2]+2*sm[1:-1]+sm[2:])/4
sm[:,:,1]=out[:,:,1]
if __name__=='__main__':
    print(json.dumps([[round(float(x),1 if i<3 else 2) for i,x in enumerate(k)] for k in sm.reshape(-1,5)],separators=(',',':')))
    import sys
    for R in sm: print(f'{R[0,1]:5.1f}',' '.join(f'{x:4.0f},{z:3.0f}' for x,z in R[:,[0,2]]),'free',' '.join(f'{q:.1f}' for q in R[:,4]),'arm',' '.join(f'{q:.1f}' for q in R[:,3]),file=sys.stderr)
