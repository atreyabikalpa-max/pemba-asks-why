#!/usr/bin/env python3
"""python story.py <frame.jpg 1080x1920> "Why does the Moon follow me?" out.jpg     Instagram / Facebook Story card for parents (1080x1920)"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, q, out = sys.argv[1:4]; R = os.path.dirname(os.path.abspath(__file__)); W, H = 1080, 1920
F = lambda s, w='Black': ImageFont.truetype(f'{R}/fonts/Inter-{w}.otf', s)
im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
sh = Image.new('L', (1, H)); sh.putdata([int(max(0, 1 - y / 900) * 215 + max(0, (y - 1450) / 470) * 190) for y in range(H)])
im.paste(Image.new('RGB', (W, H), '#0E1A2B'), (0, 0), sh.resize((W, H))); d = ImageDraw.Draw(im)
def wrap(t, f, w):
    L = ['']
    for x in t.split():
        if d.textlength((L[-1] + ' ' + x).strip(), f) <= w: L[-1] = (L[-1] + ' ' + x).strip()
        else: L.append(x)
    return L
def pill(cy, t, f, bg, fg):
    w = d.textlength(t, f) + 72; h = f.size + 44; d.rounded_rectangle((W/2 - w/2, cy - h/2, W/2 + w/2, cy + h/2), h/2, fill=bg); d.text((W/2, cy), t, font=f, fill=fg, anchor='mm')
pill(300, 'CAN YOUR CHILD ANSWER THIS?', F(42, 'ExtraBold'), '#4FD1E8', '#0E1A2B')          # top 250 px and bottom 300 px stay clear for the app's own buttons
s = 112
while len(wrap(q, F(s), 920)) > 3: s -= 6
for i, l in enumerate(wrap(q, F(s), 920)): d.text((W/2, 440 + i * s * 1.08), l, font=F(s), fill='#FFD43B' if i % 2 else '#FFFFFF', anchor='mm', stroke_width=9, stroke_fill='#111111')
pill(1540, 'The answer is in our newest reel', F(44, 'ExtraBold'), '#FFD43B', '#0E1A2B')
im.save(out, quality=93); print(out)
