import sys,glob,re
from PIL import Image
d,o,c,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); fs=sorted(glob.glob(d+'/*.jpg'),key=lambda f:float(re.findall(r't([\d.]+)\.jpg',f)[0])); i0=Image.open(fs[0]); h=w*i0.height//i0.width; S=Image.new('RGB',(c*w,((len(fs)+c-1)//c)*h))
for i,f in enumerate(fs): S.paste(Image.open(f).resize((w,h),Image.LANCZOS),((i%c)*w,(i//c)*h))
S.save(o,quality=92)
