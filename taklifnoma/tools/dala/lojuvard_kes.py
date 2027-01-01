"""«Lojuvard konvert» rasmlari. Bo'rtma gul, muhr va marvarid noldan chiziladi, akvarellar lojuvard.py chiqarganidan qirqiladi.
python3 tools/dala/lojuvard_kes.py <akvarel papkasi> <fonni ajratuvchi sk.py papkasi>"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..'))
import make_relief as R
from make_images import blur, light, ramp
OUT = os.path.join(H, '..', '..', 'public', 'img', 'lj-')
W3, W2 = R.W3, R.W2
def sv(im, n, q=84): im.save(f'{OUT}{n}.webp', quality=q, alpha_quality=80, method=6); print(n, im.size, flush=True)
def bortma(r, n, size):
    L, sp, ao = r.shade(.62)
    t = (L - .62 / np.sqrt(.55 ** 2 + .7 ** 2 + .62 ** 2)) * 1.1 + sp * .12 - ao * .34 * (r.M > .1)
    c = np.roll(np.roll(R.gblur(r.M, 8), 9, 0), 6, 1) * (1 - r.M) * .6
    d, l = np.clip(-t, 0, 1) * 1.5 * r.M + c, np.clip(t, 0, 1) * 1.9 * r.M
    a = np.clip(d + l, 0, 1); w = (l / np.maximum(d + l, 1e-6))[..., None]
    im = np.dstack([w * np.array([176, 200, 255]) + (1 - w) * np.array([2, 8, 62]), a * 255])
    sv(Image.fromarray(im.clip(0, 255).astype('uint8'), 'RGBA').resize(size, Image.LANCZOS), n, 74)
def gul(past=False):
    w, h = 1200, 860; r = R.Relief(w, h, 12 if past else 7); cx, cy = w / 2, h * .42
    for a, L in ((-.42, 560), (-.12, 430), (.2, 380), (.62, 330), (-.78, 300)):
        r.sprig(cx, cy, a, L, W2, W3, .22, 60); r.sprig(cx, cy, np.pi - a, L, W2, W3, -.22, 60)
    for a, L in ((1.12, 380), (1.57, 430)):
        r.sprig(cx, cy, a, L, W2, W3, .12, 56); a != 1.57 and r.sprig(cx, cy, np.pi - a, L, W2, W3, -.12, 56)
    for s in (-1, 1):
        for x, y, q in ((150, 52, 74), (118, -52, 50), (236, 6, 42), (92, 118, 46), (214, 108, 32), (300, 52, 26)): r.bloom(cx + s * x, cy + y, q, W3, 6)
    r.peony(cx, cy, 128, W3)
    return r
def yon():
    r = R.Relief(420, 1300, 9)
    r.sprig(150, 1285, -1.72, 1230, W2, W3, .34, 50)
    for x, y, a, L, c in ((140, 1010, -.95, 260, -.4), (118, 820, -2.15, 220, .4), (122, 640, -.9, 260, -.5), (150, 430, -2.1, 200, .5), (180, 330, -.8, 190, -.5)): r.sprig(x, y, a, L, W2, W3, c, 38)
    for x, y, q in ((124, 860, 62), (190, 910, 36), (126, 560, 54), (190, 610, 32), (172, 340, 38), (170, 1080, 34)): r.bloom(x, y, q, W3, 6)
    r.peony(124, 708, 58, W3)
    return r
def muhr(n, wax, s=640):
    y, x = np.mgrid[0:s, 0:s] / s * 2 - 1; r, a = np.hypot(x, y), np.arctan2(y, x)
    q = r / (.9 + .038 * np.cos(8 * a + .3) + .01 * np.sin(3 * a + 1))
    z = np.where(q < 1, np.sqrt(np.clip(1 - np.clip((q - .76) / .24, 0, 1) ** 2, 0, 1)), 0) * 44
    z -= 20 / (1 + np.exp((r - .635) / .014)); z += 5 * np.exp(-((r - .575) / .012) ** 2)
    d = light(blur(z, 2.4), .55)
    t = np.clip(.1 + .6 * d([-.5, -.65, .6]) + .5 * d([-.35, -.5, .8]) ** 26, 0, 1)
    im = np.dstack([ramp(t, wax), np.clip((1 - q) * 150, 0, 1) * 255])
    sv(Image.fromarray(im.astype('uint8'), 'RGBA').resize((380, 380), Image.LANCZOS), n, 88)
def marvarid(s=320):
    y, x = np.mgrid[0:s, 0:s] / s * 2 - 1; r = np.hypot(x, y) / .96; z = np.sqrt(np.clip(1 - r * r, 0, 1))
    l = np.clip(-.45 * x - .6 * y + .66 * z, 0, 1)
    c = ramp(np.clip(.16 + .72 * l + .16 * np.clip(.5 * x + .6 * y, 0, 1), 0, 1), [(0, (120, 112, 122)), (.4, (206, 198, 196)), (.75, (246, 242, 236)), (1, (255, 255, 255))])
    c += (np.exp(-(((x + .36) ** 2 + (y + .42) ** 2) / .018)) * 90)[..., None]
    sv(Image.fromarray(np.dstack([c, np.clip((1 - r) * 60, 0, 1) * 255]).clip(0, 255).astype('uint8'), 'RGBA').resize((120, 120), Image.LANCZOS), 'marvarid', 90)
def akvarel(src, sk):
    sys.path.insert(0, sk); os.chdir(sk); v, sys.argv = sys.argv, ['x', 'c']; import sk as K; sys.argv = v
    op = lambda n: Image.open(f'{src}/lj-{n}.png').convert('RGB')
    for n, size in (('guldasta', 760), ('kalla', 560)):
        i = op(n); a = np.asarray(K.mask(i).filter(ImageFilter.MinFilter(3)), np.float32) / 255; a = np.clip((a - .12) / .8, 0, 1)
        x = np.asarray(i, np.float32) / 255; g = np.clip((np.minimum(x[..., 1] - x[..., 0], x[..., 1] - x[..., 2] + .12)) * 9, 0, 1) if n == 'kalla' else np.clip((x[..., 1] - x[..., 0] + .02) * 9, 0, 1) * np.clip((.62 - x.mean(2)) * 5, 0, 1)
        g = np.asarray(Image.fromarray((g * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.5)), np.float32)[..., None] / 255   # yashil barglar ham ko'karadi
        x = x * (1 - g) + np.clip(x.mean(2, keepdims=True) * np.array([.5, .78, 1.9]), 0, 1) * g; i = Image.fromarray((x * 255).astype('uint8'))
        i = i.convert('RGBA'); A = Image.fromarray((a * 255).astype('uint8')); i.putalpha(A); i = i.crop(A.point(lambda v: 255 * (v > 20)).getbbox()); i.thumbnail((size, size), Image.LANCZOS); sv(i, n)
    for n, size in (('shoxcha', 640), ('novda', 760)):                 # oq fon shaffoflikka aylanadi, ranglar to'q ko'kka suriladi
        x = np.asarray(op(n), np.float32); bg = np.array([np.percentile(x[..., k], 90 if n == 'novda' else 75) for k in range(3)]); x = np.clip(x / bg, 0, 1)
        a = np.clip((1 - x.min(2) - .035) * 1.9, 0, 1); c = np.clip((x - 1 + a[..., None]) / np.maximum(a[..., None], .02), 0, 1)
        blue = np.clip((c[..., 2] - c[..., 0]) * 5, 0, 1)[..., None]; lum = c.mean(2, keepdims=True)
        c = c * (1 - blue * .7) + np.clip(lum * np.array([.42, .72, 2.1]) + np.array([0, .01, .1]), 0, 1) * blue * .7
        i = Image.fromarray((np.dstack([c, a]) * 255).astype('uint8'), 'RGBA'); i.thumbnail((size, size), Image.LANCZOS); sv(i, n)
    i = op('bog'); sv(i.resize((1000, 1000), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 50, 2)), 'bog', 78)
    i = op('saroy2'); sv(i.resize((900, 750), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 50, 2)), 'saroy', 78)
if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[-1] != 'suv':
      bortma(gul(), 'gul', (900, 645)); bortma(gul(True), 'gul2', (900, 645)); bortma(yon(), 'yon', (290, 898))
      muhr('muhr', [(0, (3, 12, 74)), (.4, (14, 44, 176)), (.66, (32, 76, 232)), (.88, (128, 164, 255)), (1, (236, 242, 255))])
      muhr('tilla', R.GOLD); marvarid()
    if len(sys.argv) > 2: akvarel(os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]))
