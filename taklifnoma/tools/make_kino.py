"""«Kino» dizayni uchun oq-qora manzaralar: dengiz bo'yi, tumanli tog'lar, kelin-kuyov. Kerak: numpy, pillow.
Avval make_relief.py couple ishlagan bo'lishi kerak. Ishga tushirish: python3 tools/make_kino.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from make_images import OUT, blur
from make_relief import gblur, noise, sm

W, H = 900, 1700
y, x = np.mgrid[0:H, 0:W].astype(float)

def film(a, seed, v=.55):
    """Plyonka donasi va chetlarning qorayishi"""
    a = a * (1 - v * np.clip(np.hypot((x - W / 2) / W, (y - H / 2) / H) * 1.25, 0, 1) ** 2.2)
    g = np.random.default_rng(seed).normal(0, 1, a.shape)
    return np.clip(a + blur(g, .7) * 9, 0, 255)
def save(a, name, q=62):
    Image.fromarray(a.astype(np.uint8)).convert('RGB').save(f'{OUT}/{name}.webp', quality=q, method=6)

def sea():
    hz = 800
    cl = noise(W, H, 420, 4, 2.8)
    a = 58 + 92 * sm(0, hz, y) + 46 * (cl - .5) * sm(hz, hz - 500, y) + 60 * np.exp(-((y - hz) / 90) ** 2 - ((x - 560) / 330) ** 2)
    n = noise(W, H, 60, 9, 9.)
    d = np.clip((y - hz) / 330, 0, 1)
    wav = np.sin(np.maximum(y - hz, 0) ** .74 * .62 + 2.2 * n + .8 * np.sin(x / 190)) * .5 + .5
    water = 84 + 44 * wav * (.35 + d) + 52 * sm(.62, .8, n) * np.exp(-((x - 560) / (120 + 260 * d)) ** 2)
    a = np.where(y > hz, water, a)
    a = np.where(np.abs(y - hz) < 2, a * .8, a)
    # qirg'oq: ko'pik va nam qum
    sh = 1090 + 34 * np.sin(x / 170 + .6) + 16 * np.sin(x / 61) + 26 * (noise(W, H, 200, 21, 1.)[900] - .5)
    s = sm(-6, 10, y - sh)
    grain = noise(W, H, 26, 14, 1.8)
    sand = 92 - 26 * sm(0, 600, y - sh) + 26 * (grain - .5) + 30 * np.exp(-(y - sh) / 80)
    a = a * (1 - s) + sand * s
    for off, wd, am in ((0, 9, 105), (-34, 6, 60), (46, 5, 34)):
        a += am * np.exp(-((y - sh - off - 9 * np.sin(x / 47 + off)) / wd) ** 2) * (.45 + .75 * noise(W, H, 40, 80 + off, 1.4))
    for i in range(9):                                                 # qadam izlari
        for sd in (-1, 1):
            fy, fx = 1440 + i * 34, 450 + sd * (34 + i * 3) + 12 * np.sin(i)
            a -= 26 * np.exp(-(((x - fx) / 11) ** 2 + ((y - fy) / 7) ** 2))
    save(film(blur(a, .8), 1), 'kino-sea')

def hills():
    a = 70 + 90 * sm(0, 900, y) + 40 * (noise(W, H, 380, 12, 2.2) - .5)
    m = np.hypot(x - 610, y - 330)
    a += 110 * sm(74, 70, m) + 70 * np.exp(-np.maximum(m - 70, 0) / 90)
    r = np.random.default_rng(6)
    for k in range(6):
        base = 760 + k * 118
        ph = r.uniform(0, 6.28, 5)
        rg = base - sum((92 - k * 6) / (j + 1) * np.sin(x[0] / (250 / (j + 1.2)) + ph[j]) for j in range(5)) * .62
        m = sm(-1.5, 1.5, y - rg)
        tone = 142 - k * 23 + 48 * np.exp(-(y - rg) / 40) * .25 + 44 * sm(0, 170, y - rg) * (1 - k / 6)
        a = a * (1 - m) + tone * m
    im = Image.new('L', (W * 2, H * 2), 0)                             # old tomonda o'tlar
    g = ImageDraw.Draw(im)
    for i in range(420):
        bx, L, ln = r.uniform(-60, W + 60), r.uniform(150, 470), r.uniform(-.32, .32)
        p = [(2 * (bx + ln * L * t * t), 2 * (H + 10 - L * t)) for t in np.linspace(0, 1, 14)]
        for j in range(13): g.line(p[j:j + 2], fill=255, width=max(1, int(6 * (1 - j / 13))))
        if i % 3 == 0:
            for j in range(16):
                t = .74 + j * .017
                cx, cy = 2 * (bx + ln * L * t * t), 2 * (H + 10 - L * t)
                for s in (-1, 1): g.line([(cx, cy), (cx + s * 5, cy - 15)], fill=255, width=2)
    m = np.asarray(im.resize((W, H), Image.LANCZOS)) / 255.
    a = a * (1 - m) + 16 * m
    save(film(blur(a, .7), 2), 'kino-hills')

def couple():
    im = np.asarray(Image.open(f'{OUT}/nur-couple.webp').convert('RGBA'), float)
    h, w = im.shape[:2]
    X = np.mgrid[0:h, 0:w][1]
    L = im[..., :3] @ [.3, .59, .11] / 255
    bride = sm(300, 332, X)                                           # chapda kuyov (qora), o'ngda kelin (och)
    t = (8 + 26 * L ** 2) * (1 - bride) + (14 + 165 * L ** 2) * bride
    Al = im[..., 3] / 255
    rim = np.clip(Al - gblur(Al, 5) , 0, 1) * 2.
    t = t + 60 * rim * np.exp(-((X - 320) / 330) ** 2)
    t = blur(t, .9) + blur(np.random.default_rng(3).normal(0, 1, t.shape), .7) * 7
    Image.fromarray(np.dstack([np.clip(t, 0, 255)] * 3 + [im[..., 3]]).astype(np.uint8), 'RGBA').save(f'{OUT}/kino-couple.webp', quality=72, alpha_quality=85, method=6)

if __name__ == '__main__':
    import sys
    for n in sys.argv[1:] or ['sea', 'hills', 'couple']: globals()[n]()
