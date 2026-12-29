import numpy as np
from PIL import Image,ImageFilter
H='/home/claude/ma/human/'; rg=np.random.default_rng(4)
def load(p): return np.asarray(Image.open(H+p).convert('RGB')).astype(np.float32)/255
def save(p,a): Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).save(H+p,quality=93)
Y,X=np.mgrid[0:2048,0:2048]; u=X/2048*336; v=Y/2048*336
weave=(1+.10*np.sin(X*.9+Y*.9)*np.sin(X*.9-Y*.9)+rg.normal(0,.05,X.shape))
def lum(a): return a@np.array([.3,.59,.11],np.float32)
def cloth(a,m,col,k=.75,w=1):
    L=lum(a); q=L[m]; md=np.median(q); s=np.clip(1+k*(L/md-1),.35,1.7)*(weave if w else 1); a[m]=(np.array(col)/255)*s[m][:,None]
def skin(a): r,g,b=a[...,0],a[...,1],a[...,2]; return (r>g*1.10)&(g>b*1.02)&(r>.45)&(r-b>.12)
box=lambda x0,y0,x1,y1:(u>=x0)&(u<x1)&(v>=y0)&(v<y1)
blk=lambda a: lum(a)<.012
# May
a=load('Female_Child_01/cf001_body_color.jpg'); nb=~blk(a); hands=(box(0,0,78,92)|box(259,0,336,92))
torso=box(108,0,226,300)&nb; sl=(box(0,90,112,180)|box(222,90,336,180))&nb; lg=(box(0,190,100,336)|box(230,190,336,336))&nb; sh=(box(40,0,112,96)|box(224,0,298,96))&nb&~skin(a)
b=a.copy(); r=[168,34,38]; cloth(b,torso,r,.5); cloth(b,sl,r,.6); cloth(b,lg,[62,54,58],.4); cloth(b,sh,[74,42,26],.35,0); save('Female_Child_01/cf001_body_color.jpg',b)
# boy
a=load('Male_Child_01/cm001_body_color.jpg'); b=a.copy(); nb=~blk(a); t=box(105,0,232,290)&nb; s=(box(0,142,104,290)|box(230,142,336,290))&nb; l=(box(0,0,106,142)|box(230,0,336,142))&nb; sh=(box(70,232,140,336)|box(196,232,266,336))&nb&~skin(a)&((a.max(-1)-a.min(-1))<.12)&~box(108,0,230,288)
f=np.asarray(Image.fromarray((lum(a)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(28))).astype(np.float32)/255; jm=np.zeros_like(nb); a2=a.copy(); a2[jm]=np.repeat(np.minimum(f,np.median(lum(a)[t]))[...,None],3,2)[jm]
a=a2; b=a.copy(); cloth(b,t,[150,104,58],.5); q=box(143,178,190,234); ring=box(136,172,197,240)&~q; mc=b[ring].mean(0); b[q]=(mc[None]*(weave[q]/weave[ring].mean())[:,None]); cloth(b,s,[150,104,58],.5); cloth(b,l,[86,80,74],.5); cloth(b,sh,[60,38,26],.3,0); save('Male_Child_01/cm001_body_color.jpg',b)
# Mother: blue wool dress
a=load('Female_Adult_11/f011_body_color.jpg'); nb=~blk(a); b=a.copy(); m=nb&~skin(a)&~box(40,0,115,95)&~box(222,0,298,95)&~box(0,84,115,125)&~box(222,84,336,125)&~box(0,280,110,336)&~box(230,280,336,336); cloth(b,m,[62,86,122],.8); save('Female_Adult_11/f011_body_color.jpg',b)
# Grandma: plum blouse with long sleeves, silver hair
a=load('Female_Adult_01/f001_body_color.jpg'); nb=~blk(a); b=a.copy(); m=nb&box(75,8,262,336); cloth(b,m&~skin(a)|(nb&box(105,8,230,140)),[120,92,132],.8); m2=nb&(box(0,90,76,184)|box(260,90,336,184)); cloth(b,m2,[120,92,132],.6); m3=nb&(box(0,190,108,336)|box(228,190,336,336)); cloth(b,m3,[50,46,60],.6); save('Female_Adult_01/f001_body_color.jpg',b)
def grey(p,out=None,face=True):
    im=Image.open(H+p); al=im.getchannel('A') if im.mode in('RGBA','LA') else None; a=np.asarray(im.convert('RGB')).astype(np.float32)/255; n=a.shape[0]; uu=np.arange(n)/n*336; U,V=np.meshgrid(uu,uu); L=lum(a)
    if face:
        e=((U-168)/62)**2+((V-108)/62)**2; w=np.clip((e-.92)/.35,0,1); hair=(V<150)|((V>200)&(U>160)&(np.abs(U-168)>(292-V)*1.15)); neck=(V>135)&(V<215)&~((V>200)&(U>160)); w=w*hair*(~neck|((U<52)|(U>284))&(V<150)); w=np.where((U<120)&(V>195),0,w); ear=(((abs(U-84)<14)|(abs(U-253)<14))&(V>98)&(V<145)); w=np.where(ear,0,w)
        w=np.asarray(Image.fromarray((w*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(n/250))).astype(np.float32)/255
    else: w=np.ones_like(L)
    g=np.clip((L*1.15+.10),0,1)[...,None]*np.array([.93,.94,.97]); a=a*(1-w[...,None])+g*w[...,None]; o=Image.fromarray((a.clip(0,1)*255).astype(np.uint8))
    if al: o.putalpha(al)
    o.save(H+p,**({} if p.endswith('png') else dict(quality=93)))
grey('Female_Adult_01/f001_head_color.jpg')
def wr():
    p=H+'Female_Adult_01/f001_head_color.jpg'; a=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255; o=Image.open('/tmp/human_orig/Business_Male_07/m018_head_color.jpg').convert('RGB'); L=lum(np.asarray(o).astype(np.float32)/255); bl=np.asarray(o.filter(ImageFilter.GaussianBlur(16))).astype(np.float32)/255; d=np.clip(L/(lum(bl)+.02),.6,1.35); e=((u-168)/66)**2+((v-112)/74)**2; w=np.clip((1.05-e)/.3,0,1); eye=np.minimum(((u-141)/15)**2+((v-95)/8)**2,((u-196)/15)**2+((v-95)/8)**2); w*=np.clip((eye-1)/.6,0,1); mo=((u-168)/20)**2+((v-133)/9)**2; w*=np.clip((mo-1)/.6,0,1); a*=(1+(d-1)*w*1.5)[...,None]; Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).save(p,quality=93)
wr(); grey('Female_Adult_01/f001_opacity_color.png',face=False)
# customer
a=load('Female_Adult_13/f019_body_color.jpg'); nb=~blk(a); b=a.copy(); m=nb&(box(75,0,262,280)&~skin(a)|box(0,92,105,175)|box(231,92,336,175)|(box(105,120,230,220))); cloth(b,m,[126,98,62],.6); cloth(b,nb&(box(0,184,110,336)|box(228,184,336,336)),[40,34,30],.5); save('Female_Adult_13/f019_body_color.jpg',b)
# Father: dark boots, brown leather gloves
a=load('Gardener_Male_01/m106_body_color.jpg'); nb=~blk(a); r_,g_,b_=a[...,0],a[...,1],a[...,2]; yel=nb&(r_>.45)&(b_<r_*.55)&(g_>r_*.6); b=a.copy(); cloth(b,yel,[52,36,26],.6,0); gl=nb&(box(0,270,82,336)|box(254,270,336,336)); cloth(b,gl,[112,74,44],.8,0); bl=nb&(b_>r_*1.25)&(b_>.2)&~gl; b[bl]=np.array([.24,.17,.11]); save('Gardener_Male_01/m106_body_color.jpg',b)
# Mail clerk: plain navy uniform without airline badges
a=load('Pilot_Male_01/m150_body_color.jpg'); nb=~blk(a); b=a.copy(); gd=(a[...,0]>.35)&(a[...,2]<a[...,0]*.65); kill=(box(196,140,235,160)&gd)|box(110,290,170,336)|(box(0,248,110,270)&gd)|(box(228,248,336,270)&gd); L=lum(a); dk=nb&(L<.22)&~kill&~skin(a); b[kill]=[.075,.10,.165]; s=np.clip(L/np.median(L[dk]),.4,2.4)*weave; b[dk]=(np.array([30,40,66])/255*s[dk][:,None]); save('Pilot_Male_01/m150_body_color.jpg',b)
a=load('Pilot_Male_01/m150_head_color.jpg'); gd=(v>265)&(v<296)&(u>255); L=lum(a); m=(v>240)&(u>155)&(L<.3); a[m]=(np.array([30,40,66])/255)*np.clip(L[m]/np.median(L[m]),.4,2.2)[:,None]; w=(v>302)&(u>210)&(L>.2); a[w]=[.08,.105,.17]; save('Pilot_Male_01/m150_head_color.jpg',a)
# postmaster: waistcoat over white shirt; official: black waistcoat
def vest(p,tb,trs,col,tr,sl=None,shirt=None):
    a=load(p); nb=~blk(a); b=a.copy(); cloth(b,nb&tb&~skin(a),col,.7)
    for x in trs: cloth(b,nb&x,tr,.6)
    if sl is not None: cloth(b,nb&sl&~skin(a),shirt,.6)
    save(p,b)
vest('Business_Male_07/m018_body_color.jpg',box(108,30,229,272)&~(((u-166)/20)**2+((v-157)/20)**2<1),[box(0,0,106,148),box(230,0,336,148)],[74,52,40],[48,46,50])
vest('Male_Adult_14/m012_body_color.jpg',box(100,54,236,300)&~(((u-168)/20)**2+((v-184)/16)**2<1),[box(0,8,102,154),box(234,8,336,154)],[34,36,46],[38,38,46],box(0,146,100,280)|box(236,146,336,280),[226,222,212])
f=[H+x for x in ('Female_Child_01/cf001_body_color.jpg','Male_Child_01/cm001_body_color.jpg','Female_Adult_11/f011_body_color.jpg','Female_Adult_01/f001_body_color.jpg','Female_Adult_01/f001_head_color.jpg','Female_Adult_13/f019_body_color.jpg','Gardener_Male_01/m106_body_color.jpg','Pilot_Male_01/m150_body_color.jpg','Pilot_Male_01/m150_head_color.jpg','Business_Male_07/m018_body_color.jpg','Male_Adult_14/m012_body_color.jpg')]
S=Image.new('RGB',(6*340,680))
for i,x in enumerate(f): S.paste(Image.open(x).resize((336,336)),((i%6)*340,i//6*340))
S.save('/home/claude/ma/review/tx.jpg')
