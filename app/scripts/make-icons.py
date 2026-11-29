"""Kök dizindeki tescilli logolardan PWA ikonlarını ve şeffaf nar işaretini üretir.
Kullanım: npm run icons  (app/ içinden)"""
from PIL import Image, ImageDraw, ImageFilter

SQ, WIDE = '../gbn_kare_logo.png', '../gbn_dikdortgen_logo.png'

def transparent(img, thresh=28):
    m = img.copy(); W, H = m.size; MAGIC = (255, 0, 255)
    for pt in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]:
        ImageDraw.floodfill(m, pt, MAGIC, thresh=thresh)
    mask = Image.new('L', m.size, 255); px = m.load(); mk = mask.load()
    for y in range(H):
        for x in range(W):
            if px[x, y] == MAGIC: mk[x, y] = 0
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    out = img.convert('RGBA'); out.putalpha(mask)
    return out.crop(mask.point(lambda v: 255 if v > 10 else 0).getbbox())

def icon(img, size, path, pad, bg):
    c = Image.new('RGB', (size, size), bg); inner = int(size * (1 - 2 * pad))
    im = img.copy(); im.thumbnail((inner, inner), Image.LANCZOS)
    c.paste(im, ((size - im.width) // 2, (size - im.height) // 2)); c.save(path, optimize=True)

src = Image.open(SQ).convert('RGB'); W, H = src.size; bg = src.getpixel((5, 5))
mark = src.crop((int(W * .2), int(H * .025), int(W * .8), int(H * .795)))
icon(mark, 192, 'public/icon-192.png', .06, bg)
icon(mark, 512, 'public/icon-512.png', .06, bg)
icon(mark, 512, 'public/icon-maskable-512.png', .16, bg)
icon(mark, 180, 'public/apple-touch-icon.png', .08, bg)
fruit = src.crop((int(W * .22), int(H * .03), int(W * .78), int(H * .625)))
p = transparent(fruit); p.thumbnail((400, 400), Image.LANCZOS); p.save('public/pomegranate.webp', quality=90)
icon(fruit, 64, '/tmp/gbn-fav.png', .02, bg); Image.open('/tmp/gbn-fav.png').save('public/favicon.ico', sizes=[(32, 32), (48, 48), (64, 64)])
w = transparent(Image.open(WIDE).convert('RGB')); w.thumbnail((900, 400), Image.LANCZOS); w.save('public/logo-wide.webp', quality=90)
sq = src.copy(); sq.thumbnail((600, 600), Image.LANCZOS); sq.save('public/logo.webp', quality=88)
print('ikonlar üretildi')
