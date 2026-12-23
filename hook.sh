#!/bin/bash
# bash hook.sh in.mp4 out.mp4 "Your kid WILL ask you this"    TikTok / Instagram / Facebook version: a line for parents over the first 2.4 seconds
set -euo pipefail; R="$(cd "$(dirname "$0")" && pwd)"; T=$(mktemp -d)
python3 - "$R" "$3" "$T/h.png" <<'P'
import sys; from PIL import Image, ImageDraw, ImageFont
R,t,o=sys.argv[1:]; f=ImageFont.truetype(f'{R}/fonts/Inter-Black.otf',68); im=Image.new('RGBA',(1080,1920)); d=ImageDraw.Draw(im); L=['']
for x in t.split():
    if d.textlength((L[-1]+' '+x).strip(),f)<=820: L[-1]=(L[-1]+' '+x).strip()
    else: L.append(x)
w=max(d.textlength(l,f) for l in L)+80; h=len(L)*82+50; d.rounded_rectangle((540-w/2,270,540+w/2,270+h),34,fill=(255,255,255,245))
for i,l in enumerate(L): d.text((540,270+25+41+i*82),l,font=f,fill='#0E1A2B',anchor='mm')
im.save(o)
P
ffmpeg -v error -y -i "$1" -loop 1 -t 2.6 -i "$T/h.png" -filter_complex "[1:v]format=rgba,fade=t=out:st=2.2:d=0.3:alpha=1[h];[0:v][h]overlay=eof_action=pass,format=yuv420p[v]" -map '[v]' -map 0:a -c:v libx264 -preset medium -crf 20 -maxrate 14M -bufsize 28M -c:a copy -movflags +faststart "$2"; ls -la "$2"
