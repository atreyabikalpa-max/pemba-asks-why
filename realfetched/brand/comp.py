import cairosvg, io, base64, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0,'.'); import final
F='/home/claude/sv1/fonts/Inter-Black.otf'; F8='/home/claude/sv1/fonts/Inter-ExtraBold.otf'
Y,W,K='#FFD02E','#FFFFFF','#121316'
def mk(h):
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="205 215 700 610">{final.mark(W,Y,"#000001")}</svg>'
    # punch the gap out to transparency
    im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_height=h*2,output_width=int(h*2*700/610)))).convert('RGBA'); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]; m=max(r,g,b); 
            if m<255 and a: px[x,y]=((255 if r>b+20 or m<8 else 255),(208 if r>b+20 else 255),(46 if r>b+20 else 255),int(a*m/255))
    return im.resize((im.width//2,im.height//2),Image.LANCZOS)
def text(im,x,y,size,gap=1.0):
    lay=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(lay); f=ImageFont.truetype(F,size); t=-int(size*.035)
    def run(s,x,col):
        for c in s: d.text((x,y),c,font=f,fill=col,anchor='ls'); x+=d.textlength(c,font=f)+t
        return x
    e=run('fetched',run('Real',x,Y),W); f2=ImageFont.truetype(F8,int(size*.292)); d.text((x+size*.04,y+size*.47),'Sounds far-fetched. It’s real.',font=f2,fill=W,anchor='ls')
    return lay,e
def comp(bg,x,y,size,out,q=95):
    im=bg.convert('RGBA'); lay,e=text(im,x,y,size); sh=Image.new('RGBA',im.size,(8,24,54,0)); sh.putalpha(lay.split()[3].filter(ImageFilter.GaussianBlur(size*.11)).point(lambda v:int(v*.55))); im=Image.alpha_composite(Image.alpha_composite(im,sh),lay); im.convert('RGB').save(out,quality=q); print(out,im.size,e)
b=Image.open('/home/claude/sv1/review/banner/t0.00.jpg')
comp(b,525,735,196,'Realfetched banner.png')
c=b.resize((1640,int(1440*1640/2560)),Image.LANCZOS).crop((0,190,1640,814)); comp(c,215,290,138,'Realfetched Facebook cover.png')
