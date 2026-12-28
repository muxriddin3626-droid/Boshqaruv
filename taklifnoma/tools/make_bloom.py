"""«Qirmizi gul» dizayni rasmlarini noldan chizadi: yirik gulbarglar va och ipak. Kerak: numpy, pillow.
Ishga tushirish: python3 tools/make_bloom.py [mid top bottom silk grain]"""
import os
import sys
import numpy as np
from PIL import Image
from make_images import OUT, blur, light, ramp, shade
from make_relief import gblur, sm

WINE = [(0, (9, 1, 5)), (.22, (42, 4, 16)), (.45, (92, 9, 33)), (.65, (142, 18, 52)), (.84, (186, 40, 78)), (1, (232, 120, 142))]

class Bloom:
    def __init__(self, w, h, seed):
        self.w, self.h = w, h
        self.C, self.A = np.zeros((h, w, 3)), np.zeros((h, w))
        self.r = np.random.default_rng(seed)
    def petal(self, x, y, ang, L, W, bend=0., dark=0., tip=.75):
        r = self.r
        R = L * 1.08 + W + 60
        ex, ey = x + np.cos(ang) * L, y + np.sin(ang) * L
        pad = W * 1.5 + abs(bend) * W + 60
        x0, x1 = int(max(0, min(x, ex) - pad)), int(min(self.w, max(x, ex) + pad))
        y0, y1 = int(max(0, min(y, ey) - pad)), int(min(self.h, max(y, ey) + pad))
        if x1 - x0 < 8 or y1 - y0 < 8: return
        Y, X = np.mgrid[y0:y1, x0:x1].astype(float)
        X, Y = X - x, Y - y
        u = (X * np.cos(ang) + Y * np.sin(ang)) / L
        v = (-X * np.sin(ang) + Y * np.cos(ang)) / W - bend * u ** 2
        p1, p2, p3 = r.uniform(0, 6.28, 3)
        uu = np.clip(u, 0, 1)
        wd = np.sin(np.pi * uu ** (tip + .42)) ** .60 * (.55 + .45 * sm(0, .5, uu)) * (1 + .035 * np.sin(uu * 11 + p1 + (v > 0) * 2) + .022 * np.sin(uu * 25 + p2 + (v > 0)))
        wd = np.maximum(wd, 1e-3)
        q = v / wd
        aq = np.abs(q)
        m = np.clip((1 - aq) * W * wd * .8, 0, 1) * (u > 0) * (u < 1)
        # ko'ndalang kesim: o'rtasi botiq, cheti qayrilgan; bo'ylama burmalar
        h = W * (.42 * np.cos(np.clip(aq, 0, 1) * 1.5) - .05 * np.exp(-(v / .10) ** 2) * (1 - uu) + .30 * sm(.72, 1., aq) * (.5 + .5 * np.sin(uu * 7 + p3 + (q > 0) * 2)))
        h += W * (.045 * np.sin(v * 5.5 + p1 + 2.6 * uu) + .016 * np.sin(v * 13 + p2 - 3 * uu)) * sm(1, .7, aq)
        h += .13 * np.sin(v * 46 + p3 + np.sin(uu * 7) * 2)
        h += W * .5 * np.sin(uu * 2.6)
        h = blur(h, 1.1)
        d = light(h, 1.25)
        t = .03 + .56 * d([-.45, -.62, .64]) ** 1.5 + .34 * d([-.3, -.5, .81]) ** 16
        t += .10 * np.exp(-((aq - .97) / .035) ** 2) * sm(.2, .7, uu)      # yupqa yorug' chet
        t *= .30 + .70 * sm(.02, .62, uu)
        t *= 1 - dark
        s = np.s_[y0:y1, x0:x1]
        sh = np.roll(gblur(m, 20), 12, 0) * .8                              # ostidagi bargga soya
        self.C[s] *= (1 - np.clip(sh, 0, 1) * (1 - m))[..., None]
        mm = m[..., None]
        self.C[s] = self.C[s] * (1 - mm) + ramp(np.clip(t, 0, 1), WINE) * mm
        self.A[s] = np.maximum(self.A[s], m)
    def flower(self, cx, cy, R, rings=7, dark=0.):
        a0 = self.r.uniform(0, 6.28)
        for k in range(rings):
            f = (1 - k / rings) ** .92
            n = max(5, int(13 - k * 1.1))
            for i in self.r.permutation(n):
                a = a0 + k * 2.4 + i * 2 * np.pi / n + self.r.uniform(-.13, .13)
                L = R * f * self.r.uniform(.9, 1.1)
                self.petal(cx + np.cos(a) * R * .012, cy + np.sin(a) * R * .012, a, L, L * self.r.uniform(.27, .36), self.r.uniform(-.55, .55), dark + .25 * (k / rings) ** 2)

def save(rgb, a, name, q=78):
    if a is None: im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    else: im = Image.fromarray(np.clip(np.dstack([rgb, a * 255]), 0, 255).astype(np.uint8), 'RGBA')
    im.save(f'{OUT}/{name}.webp', quality=q, alpha_quality=95, method=6)

def mid():
    b = Bloom(900, 1800, 5)
    b.C[:] = (12, 1, 6)
    b.flower(60, 80, 900, 6, .25)
    b.flower(930, 1760, 900, 6, .2)
    b.flower(70, 1650, 640, 6, .15)
    b.flower(520, 800, 1010, 9)
    save(b.C, None, 'bloom-mid')
def edge(name, sy, seed):
    """Gulbarg uchlari ipak ustiga chiqib turadi; ichki tomoni asosiy rasmga singadi"""
    h = 620
    b = Bloom(900, h, seed)
    r = b.r
    for row, (n, L0, W, dk) in enumerate(((7, 500, 105, .32), (6, 430, 118, .12), (5, 340, 122, 0))):
        for i in r.permutation(n):
            x = 900 * (i + .5 + r.uniform(-.2, .2)) / n
            a = (x - 450) / 900 * 1.0 + r.uniform(-.26, .26)
            b.petal(x - np.sin(a) * 60, h - 20 if sy > 0 else 20, -sy * np.pi / 2 + a * sy, L0 * r.uniform(.84, 1.12), W * r.uniform(.9, 1.15), r.uniform(-.5, .5) + a * .4 * sy, dk, .82)
    y = np.arange(h)[:, None] / h
    fade = 1 - sm(.72, .97, y) if sy > 0 else sm(.03, .28, y)
    cast = np.roll(gblur(b.A, 26), 16, 0) * .62 * (1 - b.A)
    cast[:40] *= np.linspace(0, 1, 40)[:, None] * (sy > 0)               # ipakka tushgan soya
    a = np.clip(b.A + cast, 0, 1)
    rgb = b.C * (b.A / np.maximum(a, 1e-3))[..., None] + np.array([70, 30, 32]) * (cast / np.maximum(a, 1e-3))[..., None]
    save(rgb, a * fade, name, 76)
top = lambda: edge('bloom-top', 1, 11)
bottom = lambda: edge('bloom-bottom', -1, 17)
def silk():
    y, x = np.mgrid[0:1800, 0:900].astype(float)                       # y bo'yicha davriy: choksiz takrorlanadi
    x, Y = x / 900, y / 1800 * 2 * np.pi
    wx = x + .16 * np.sin(Y + 1) + .07 * np.sin(2 * Y + 3 * x)
    e = lambda t: 1 - np.abs(np.sin(t)) ** 1.35
    z = e(Y + 2.5 * wx + .9 * np.sin(Y + 2.2 * x + .6)) + .5 * e(2 * Y - 1.7 * wx + 1.3 * np.sin(Y + 2) + 1)
    pad = 60
    z = blur(np.vstack([z[-pad:], z, z[:pad]]), 7)
    t = shade(z, 900)[pad:-pad]
    stops = [(0, (150, 122, 116)), (.3, (198, 172, 164)), (.6, (226, 206, 198)), (.85, (242, 229, 222)), (1, (255, 250, 246))]
    c = ramp(np.clip(t * .72 + .26, 0, 1), stops)
    save(c, None, 'silk-qirmizi', 80)

def grain():
    """Konvert qog'ozining mayda donasi (choksiz)"""
    k = np.hypot(*np.meshgrid(np.fft.fftfreq(256), np.fft.fftfreq(256)))
    g = np.real(np.fft.ifft2(np.fft.fft2(np.random.default_rng(2).normal(0, 1, (256, 256))) * np.exp(-(k / .22) ** 2)))
    g /= np.abs(g).max()
    save(np.dstack([np.where(g > 0, 255, 0)] * 3), np.abs(g) * .18, 'grain-qirmizi', 60)

if __name__ == '__main__':
    for n in sys.argv[1:] or ['mid', 'top', 'bottom', 'silk', 'grain']: globals()[n]()
