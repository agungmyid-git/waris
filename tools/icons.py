"""Buat ulang semua ikon logo "÷ pecahan" (butuh Pillow). Jalankan dari root repo: python tools/icons.py"""
from PIL import Image, ImageDraw

S = 4                       # supersampling; koordinat memakai kanvas 512
N = 512 * S
A, B, C = (255, 179, 202), (255, 157, 187), (242, 122, 161)   # gradasi pink
INK, BAR, PIE = (35, 25, 66, 255), (181, 48, 95, 255), (255, 255, 255, 255)

def gradient(x0, x1):
    """Gradasi diagonal A -> B (55%) -> C di kotak x0..x1."""
    n = 256
    im = Image.new("RGB", (n, n))
    px = im.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * (n - 1))
            p, q, u = (A, B, t / .55) if t < .55 else (B, C, (t - .55) / .45)
            px[x, y] = tuple(round(a + (b - a) * u) for a, b in zip(p, q))
    out = Image.new("RGB", (N, N))
    w = round((x1 - x0) * S)
    out.paste(im.resize((w, w), Image.BICUBIC), (round(x0 * S), round(x0 * S)))
    return out

def symbol(im, k=1.0, r=46, sw=26, dy=94, bw=208, bh=28):
    d = ImageDraw.Draw(im)
    m = lambda v: (256 + v * k) * S
    box = lambda cy, rad: [m(-rad), m(cy - rad), m(rad), m(cy + rad)]
    for cy, start in ((-dy, -90), (dy, -90)):
        d.ellipse(box(cy, r + sw / 2), fill=INK)
        hole = r - sw / 2
        d.ellipse(box(cy, hole), fill=B + (255,))
        d.pieslice(box(cy, hole), start, 90 if cy < 0 else 0, fill=PIE)
    d.rounded_rectangle([m(-bw / 2), m(-bh / 2), m(bw / 2), m(bh / 2)], bh / 2 * k * S, fill=BAR)

def tile(x0, radius, **kw):
    x1 = 512 - x0
    mask = Image.new("L", (N, N), 0)
    ImageDraw.Draw(mask).rounded_rectangle([x0 * S, x0 * S, x1 * S - 1, x1 * S - 1], radius * S, fill=255)
    im = gradient(x0, x1).convert("RGBA")
    symbol(im, **kw)
    im.putalpha(mask)
    return im

def full(k):
    im = gradient(0, 512).convert("RGBA")
    symbol(im, k)
    return im

def save(im, path, size):
    # premultiply lewat mode RGBa agar tepi transparan tidak bergaris gelap
    im.convert("RGBa").resize((size, size), Image.LANCZOS).convert("RGBA").save("public/" + path, optimize=True)

app = tile(64, 112)
fav = tile(28, 100, r=50, sw=35, dy=100, bw=224, bh=34)
save(app, "icons/icon-192.png", 192)
save(app, "icons/icon-512.png", 512)
save(tile(40, 118, k=1.13), "icons/logo-64.png", 64)
save(fav, "icons/favicon-32.png", 32)
save(full(.88), "icons/maskable-512.png", 512)
save(full(.95), "icons/apple-touch-icon.png", 180)
fav.convert("RGBa").resize((256, 256), Image.LANCZOS).convert("RGBA").save("public/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
full(1.37).convert("RGB").resize((600, 600), Image.LANCZOS).save("public/og-logo.png", optimize=True)
