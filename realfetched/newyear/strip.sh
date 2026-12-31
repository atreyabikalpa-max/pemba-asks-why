# strip.sh from to: one row per piece, 8 frames each
cd /home/claude/ny; rm -f /tmp/st*.jpg; for i in $(seq $1 $2); do ffmpeg -v error -y -i renders/pieces/$i.mp4 -vf "select='not(mod(n,16))',scale=190:-1,tile=8x1" -frames:v 1 -vsync 0 /tmp/st$(printf %02d $i).jpg; done; python3 - <<'P'
import glob
from PIL import Image
f=sorted(glob.glob('/tmp/st*.jpg')); I=[Image.open(x) for x in f]; w,h=I[0].size; c=2 if len(I)>6 else 1; r=(len(I)+c-1)//c; S=Image.new('RGB',(w*c+10,h*r))
for k,i in enumerate(I): S.paste(i,((k%c)*(w+10),(k//c)*h))
S.save('/home/claude/ny/review/st.jpg',quality=88)
P
