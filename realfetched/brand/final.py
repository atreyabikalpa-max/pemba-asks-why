import cairosvg
Y,K,W='#FFD02E','#121316','#FFFFFF'
def mark(ink,tick,bg):
    return f'''<path fill="{ink}" fill-rule="evenodd" d="M205 215 H505 A178 178 0 0 1 505 571 H345 V785 H205 Z M345 341 V445 H498 A52 52 0 0 0 498 341 Z"/>
    <path fill="none" stroke="{bg}" stroke-width="190" stroke-miterlimit="6" d="M423 541 L566 712 L842 342"/>
    <path fill="none" stroke="{tick}" stroke-width="136" stroke-miterlimit="6" d="M440 562 L566 712 L842 342"/>'''
logo=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="{K}"/><g transform="translate(-26 5) translate(500 500) scale(.9) translate(-500 -500)">{mark(W,Y,K)}</g></svg>'
open('logo.svg','w').write(logo); cairosvg.svg2png(bytestring=logo.encode(),write_to='Realfetched logo.png',output_width=1000)
