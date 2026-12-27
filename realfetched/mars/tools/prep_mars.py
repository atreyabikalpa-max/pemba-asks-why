import cv2,numpy as np
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
O='/home/claude/mr/assets/'
def stl(f):
    d=np.fromfile(f,np.uint8); n=int(d[80:84].view(np.uint32)[0]); r=d[84:84+50*n].reshape(n,50); return r[:,12:48].copy().view(np.float32).reshape(-1,3)
for f,N in(('gale',512),('vm',512),('vic',512),('pah',512)):
    v=stl(f'/home/claude/nasa/{f}.stl'); mn,mx=v.min(0),v.max(0); up=2; s=mx-mn
    m=(v[:,0]>mn[0]+1)&(v[:,0]<mx[0]-1)&(v[:,1]>mn[1]+1)&(v[:,1]<mx[1]-1); v=v[m]
    x=((v[:,0]-mn[0])/s[0]*(N-1)).round().astype(int); y=((v[:,1]-mn[1])/s[1]*(N-1)).round().astype(int)
    H=np.full((N,N),-1e9,np.float32); np.maximum.at(H,(y,x),v[:,2]); hole=(H<-1e8)
    # flat underside vertices
    base=mn[2]+0.02*s[2]; hole|=H<base
    h=H.copy(); h[hole]=0; w=(~hole).astype(np.float32)
    for _ in range(40):
        if w.min()>0: break
        a=cv2.blur(h*w,(5,5)); b=cv2.blur(w,(5,5)); q=(w==0)&(b>0); h[q]=a[q]/b[q]; w[q]=1
    lo,hi=np.percentile(h,[0.05,99.95]); g=np.clip((h-lo)/(hi-lo),0,1); g=cv2.GaussianBlur(g.astype(np.float32),(0,0),0.8)
    if f=='vm': pass
    (g*65535).astype('<u2').tofile(O+f'h_{f}.bin'); print(f,(hi-lo)/s[0],hole.mean())
    cv2.imwrite(f'/home/claude/nasa/h_{f}.jpg',(g*255).astype(np.uint8))
im=np.array(Image.open('/home/claude/nasa/tx/mars.tif').convert('RGB')); print(im.shape)
b=cv2.resize(im[:,:,::-1],(4096,2048),interpolation=cv2.INTER_CUBIC); us=cv2.GaussianBlur(b,(0,0),2.2); b=cv2.addWeighted(b,1.7,us,-0.7,0); cv2.imwrite(O+'mars_map.jpg',b,[1,93])
l=cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32); hp=l-cv2.GaussianBlur(l,(0,0),22); cv2.imwrite(O+'mars_map_h.jpg',np.clip(128+hp*2.0,0,255).astype(np.uint8),[1,92])
