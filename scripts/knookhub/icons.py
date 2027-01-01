import cairosvg, re, sys, base64
out=sys.argv[1]
nook=open(f'{out}/img/nook.svg').read()
inner=re.sub(r'^<svg[^>]*>','',nook.strip()); inner=re.sub(r'</svg>\s*$','',inner)
def tile(pad, bg=True, rx=0):
    s=240+2*pad
    b=f'<rect width="{s}" height="{s}" rx="{rx}" fill="#FBF6EE"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}">{b}<g transform="translate({pad},{pad})">{inner}</g></svg>'
open(f'{out}/favicon.svg','w').write(tile(0,bg=False))
cairosvg.svg2png(bytestring=tile(0,bg=False).encode(),write_to=f'{out}/favicon-48.png',output_width=48,output_height=48)
for n,sz,pad in [('icon-192',192,36),('icon-512',512,36),('apple-touch-icon',180,24)]:
    cairosvg.svg2png(bytestring=tile(pad).encode(),write_to=f'{out}/{n}.png',output_width=sz,output_height=sz)
def emb(name):
    return 'data:image/svg+xml;base64,'+base64.b64encode(open(f'{out}/img/{name}.svg','rb').read()).decode()
og=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#FBF6EE"/>
<circle cx="900" cy="315" r="250" fill="#FFF3CF"/>
<image href="{emb('nook')}" x="700" y="95" width="420" height="420"/>
<image href="{emb('flit')}" x="640" y="40" width="170" height="170"/>
<image href="{emb('pip-hello')}" x="1000" y="400" width="170" height="170"/>
<text x="80" y="220" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="84" fill="#2B2A33">Knook Hub</text>
<text x="80" y="300" font-family="DejaVu Sans, sans-serif" font-size="38" fill="#55535F">Look after what you own.</text>
<text x="80" y="350" font-family="DejaVu Sans, sans-serif" font-size="38" fill="#55535F">Part of Home Passport.</text>
<rect x="80" y="410" width="470" height="80" rx="40" fill="#B8432B"/>
<text x="315" y="462" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="30" fill="#FFFFFF">Open Home Passport</text>
</svg>'''
cairosvg.svg2png(bytestring=og.encode(),write_to=f'{out}/og-image.png',output_width=1200,output_height=630)
