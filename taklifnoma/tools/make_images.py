"""Bezak rasmlarini noldan chizadi (ipak, parda lentasi, mum muhr). Kerak: numpy, pillow.
Ishga tushirish: python3 tools/make_images.py"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'img')

def blur(a, sigma):
    n = int(sigma * 3) + 1
    k = np.exp(-(np.arange(-n, n + 1) ** 2) / (2 * sigma ** 2)); k /= k.sum()
    for ax in (0, 1):
        pad = [(n, n) if i == ax else (0, 0) for i in (0, 1)]
        a = np.apply_along_axis(np.convolve, ax, np.pad(a, pad, mode='edge'), k, 'valid')
    return a

def light(h, scale):
    gy, gx = np.gradient(h)
    n = np.stack([-gx * scale, -gy * scale, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    def d(v):
        v = np.array(v, float); v /= np.linalg.norm(v)
        return np.clip(n @ v, 0, 1)
    return d

def ramp(t, stops):
    xs = [s[0] for s in stops]
    return np.stack([np.interp(t, xs, [s[1][i] for s in stops]) for i in range(3)], -1)

def folds(w, h, seed, freq=1.0):
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w] / w
    wx, wy = x.copy(), y.copy()
    for k in range(1, 5):
        a, b, c, d = r.uniform(0, 6.28, 4)
        amp = .16 / k
        wx, wy = (wx + amp * np.sin(2.1 * k * wy + a + .6 * np.sin(1.7 * k * wx + b)),
                  wy + amp * np.sin(1.8 * k * wx + c + .5 * np.sin(2.3 * k * wy + d)))
    u = wx * .82 + wy * .57
    v = -wx * .57 + wy * .82
    e = lambda t: 1 - np.abs(np.sin(t)) ** 1.35
    z = e(5.2 * freq * u + 1.2 * np.sin(2 * v)) + .55 * e(8.7 * freq * u + 2.2 * np.sin(1.6 * v + 1) + 1)
    z += .22 * np.sin(15 * freq * u + 3 * np.sin(2.4 * v))
    return blur(z, w / 170)

WINE = [(0, (18, 3, 8)), (.35, (66, 11, 27)), (.65, (108, 20, 40)), (.88, (140, 32, 54)), (1, (176, 62, 80))]
EMERALD = [(0, (2, 14, 11)), (.35, (6, 44, 35)), (.65, (12, 82, 65)), (.88, (28, 112, 90)), (1, (74, 156, 130))]
NAVY = [(0, (4, 7, 20)), (.35, (14, 25, 58)), (.65, (28, 48, 98)), (.88, (48, 74, 134)), (1, (98, 126, 182))]
CHAMPAGNE = [(0, (150, 118, 88)), (.35, (196, 166, 134)), (.65, (224, 201, 174)), (.88, (240, 224, 204)), (1, (253, 246, 236))]
THEMES = {'bordo': WINE, 'zumrad': EMERALD, 'tun': NAVY, 'shampan': CHAMPAGNE}
IVORY = [(0, (14, 13, 14)), (.4, (82, 79, 80)), (.75, (176, 172, 170)), (1, (250, 248, 245))]

def shade(z, w):
    d = light(z, w / 9)
    t = .10 + .55 * d([-.7, -.5, .65]) ** 1.6 + .5 * d([-.45, -.55, .72]) ** 14
    return np.clip(t, 0, 1)

def silk(name, w, h, seed, stops, freq=1.0):
    t = shade(folds(w, h, seed, freq), w)
    t = np.clip(t + np.random.default_rng(1).normal(0, .008, t.shape), 0, 1)
    Image.fromarray(ramp(t, stops).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=80, method=6)

def drape(name, stops, w=1040, h=240):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    X = x / w * 2 * np.pi
    top = 52 + 26 * np.sin(X + .5) + 12 * np.sin(2 * X + 2)
    bot = 186 + 20 * np.sin(X + 2.3) + 11 * np.sin(3 * X)
    v = (y - top) / (bot - top)
    twist = v * 3.1 + .55 * np.sin(X * 1 + 1 + v * 2) + .3 * np.sin(2 * X + v * 3)
    z = 34 * (1 - np.abs(np.sin(twist * np.pi / 1.15)) ** 1.3) + 9 * np.sin(twist * 7 + X)
    z = blur(z, 3)
    d = light(z, .8)
    t = np.clip(.08 + .55 * d([-.2, -.75, .62]) ** 1.6 + .5 * d([-.1, -.6, .78]) ** 14, 0, 1)
    t *= np.clip(np.minimum(v, 1 - v) * 9, .25, 1)
    a = np.clip(np.minimum(y - top, bot - y) / 1.5, 0, 1) * 255
    rgba = np.dstack([ramp(t, stops), a]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(f'{OUT}/{name}.webp', quality=84, method=6)

def seal(s=720):
    y, x = np.mgrid[0:s, 0:s] / s * 2 - 1
    r, a = np.hypot(x, y), np.arctan2(y, x)
    edge = .87 + .035 * np.sin(5 * a + .6) + .028 * np.sin(8 * a + 2) + .014 * np.sin(13 * a)
    q = r / edge
    z = np.where(q < 1, np.sqrt(np.clip(1 - np.clip((q - .84) / .16, 0, 1) ** 2, 0, 1)), 0) * 40
    z -= 17 / (1 + np.exp((r - .64) / .018))
    z += 7 * np.exp(-((r - .565) / .014) ** 2)
    m = Image.new('L', (s, s), 0); g = ImageDraw.Draw(m)
    c, R, wd = s / 2, s * .135, int(s * .026)
    for dx in (-.078, .078):
        g.ellipse([c + dx * s - R, c - R + s * .03, c + dx * s + R, c + R + s * .03], outline=255, width=wd)
    gx, gy = c + .078 * s, c - R + s * .005          # uzuk ko'zi
    g.polygon([(gx - 26, gy - 20), (gx + 26, gy - 20), (gx + 38, gy - 2), (gx, gy + 32), (gx - 38, gy - 2)], fill=255)
    z += np.asarray(m.filter(ImageFilter.GaussianBlur(4))) / 255 * 15
    z += 1.6 * np.sin(6 * x + 4 * np.sin(3 * y)) * np.cos(5 * y)
    z = blur(z, 2.2)
    d = light(z, .5)
    t = np.clip(.16 + .5 * d([-.5, -.65, .6]) + .6 * d([-.35, -.5, .8]) ** 22, 0, 1)
    gold = [(0, (52, 28, 6)), (.35, (132, 84, 26)), (.62, (190, 136, 56)), (.85, (232, 190, 110)), (1, (255, 240, 196))]
    al = np.clip((1 - q) * 160, 0, 1) * 255
    Image.fromarray(np.dstack([ramp(t, gold), al]).astype(np.uint8), 'RGBA').resize((360, 360), Image.LANCZOS).save(f'{OUT}/seal.webp', quality=88, method=6)

if __name__ == '__main__':
    for theme, stops in THEMES.items():
        silk(f'silk-{theme}', 900, 1500, 7, stops, 1.5)
        drape(f'drape-{theme}', stops)
    silk('hero', 900, 1500, 23, IVORY, .8)
    seal()
