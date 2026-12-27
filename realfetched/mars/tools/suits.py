import cv2, numpy as np
P='human/'
def suit(src,out,suitc,legc,size=1536):
    im=cv2.imread(src); im=cv2.resize(im,(size,size),interpolation=cv2.INTER_AREA); s=size/700; R=lambda a:int(a*s)
    # badges and lettering first
    m=np.zeros((size,size),np.uint8)
    for x0,y0,x1,y1 in ((272,196,424,238),(384,340,418,382),(580,358,614,400)): m[R(y0):R(y1),R(x0):R(x1)]=255
    im=cv2.inpaint(im,m,9,cv2.INPAINT_TELEA)
    h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); y,x=np.mgrid[0:size,0:size]/s
    blue=((h[...,0]>95)&(h[...,0]<130)&(h[...,1]>70)); white=(h[...,1]<60)&(h[...,2]>105)&(y<560)
    legs=((x<212)|(x>488))&(y<318); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)
    mask=(blue|white)&(y<632); L=np.where(white,g*0.42,g)/88.0
    # smooth over the old reflective bands so they read as quilt seams
    L=np.clip(L,0,1.9); col=np.where(legs[...,None],np.array(legc,np.float32),np.array(suitc,np.float32)); new=np.clip(col*L[...,None],0,255)
    a=cv2.GaussianBlur(mask.astype(np.float32),(0,0),1.2)[...,None]; o=im*(1-a)+new*a
    # skin -> dark gloves
    skin=(h[...,0]<22)&(h[...,1]>35)&(h[...,2]>90)&(y>540); a=cv2.GaussianBlur(cv2.dilate(skin.astype(np.uint8),np.ones((7,7))).astype(np.float32),(0,0),2)[...,None]; o=o*(1-a)+(g[...,None]*np.array([.20,.19,.19]))*a
    cv2.imwrite(out,o.astype(np.uint8),[1,94])
suit(P+'Medical_Male_02/m154_body_color_blue.jpg',P+'Medical_Male_02/red.jpg',(34,40,196),(46,42,40))
suit(P+'Medical_Female_03/f154_body_color_blue.jpg',P+'Medical_Female_03/amber.jpg',(20,138,232),(46,42,40))
suit(P+'Medical_Male_02/m154_body_color_blue.jpg',P+'Medical_Male_02/blue.jpg',(190,96,24),(46,42,40))
a=[cv2.resize(cv2.imread(P+f),(600,600)) for f in ('Medical_Male_02/red.jpg','Medical_Female_03/amber.jpg','Medical_Male_02/blue.jpg')]; cv2.imwrite('review/tx.jpg',np.hstack(a))
