import cv2,sys,numpy as np
c=cv2.VideoCapture(sys.argv[1]); n=0; B=[]; D=[]; p=None
while True:
    ok,f=c.read()
    if not ok: break
    g=cv2.resize(f,(108,192),interpolation=cv2.INTER_AREA).astype(np.float32); B.append(g.mean()); D.append(0 if p is None else np.abs(g-p).mean()); p=g; n+=1
B=np.array(B); D=np.array(D); print('frames',n)
print('flicker', [(round(i/60,2),round(B[i-1]),round(B[i]),round(B[i+1])) for i in range(1,n-1) if abs(B[i]-B[i-1])>4 and abs(B[i]-B[i+1])>4 and (B[i]-B[i-1])*(B[i]-B[i+1])>0])
print('jumps', [round(i/60,2) for i in range(1,n) if D[i]>14])
print('frozen',[round(i/60,2) for i in range(1,n) if D[i]<0.02])
print('dark', [round(i/60,2) for i in range(n) if B[i]<6][:20])
