"""«Oltin nur» dizayni rasmlarini noldan chizadi: bo'rtma gullar, mum muhr, ravoqli manzara, fonus.
Har shakl balandlik xaritasi sifatida chiziladi, keyin yorug'lik hisoblanadi. Kerak: numpy, pillow.
Ishga tushirish: python3 tools/make_relief.py [flowers seal frame city couple lantern]"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from make_images import blur, light, ramp

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'img')
GOLD = [(0, (96, 58, 14)), (.3, (168, 112, 36)), (.55, (214, 162, 72)), (.8, (246, 212, 134)), (1, (255, 248, 218))]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def gblur(a, s):  # tez xiralashtirish (0..255 oralig'iga keltirilgan maydon uchun)
    lo, hi = a.min(), a.max() + 1e-6
    k = max(1, int(s // 3))
    im = Image.fromarray(((a - lo) / (hi - lo) * 255).astype(np.uint8))
    w, h = im.size
    im = im.resize((max(1, w // k), max(1, h // k)), Image.BOX).filter(ImageFilter.GaussianBlur(s / k)).resize((w, h), Image.BICUBIC)
    return np.asarray(im) / 255 * (hi - lo) + lo

class Relief:
    def __init__(self, w, h, seed=1):
        self.w, self.h = w, h
        self.H, self.M, self.C = np.zeros((h, w)), np.zeros((h, w)), np.zeros((h, w, 3))
        self.z, self.r = 0., np.random.default_rng(seed)
    def blade(self, x, y, ang, L, W, z=0., col=(255, 255, 255), tip=None, kind='petal', bend=0.):
        """(x, y) dan ang tomonga cho'zilgan yaproq yoki gulbarg"""
        R = L * 1.15 + W
        x0, x1, y0, y1 = max(0, int(x - R)), min(self.w, int(x + R)), max(0, int(y - R)), min(self.h, int(y + R))
        if x0 >= x1 or y0 >= y1: return
        Y, X = np.mgrid[y0:y1, x0:x1].astype(float)
        X, Y = X - x, Y - y
        u = (X * np.cos(ang) + Y * np.sin(ang)) / L
        v = (-X * np.sin(ang) + Y * np.cos(ang)) / W - bend * u * u
        uu = np.clip(u, 0, 1)
        if kind == 'leaf':
            wd = np.sin(np.pi * uu ** .8) ** .9 * (1 - .25 * uu)
        else:                                                         # gulbarg: uchi keng, o'rtasi biroz kertik
            wd = np.sin(np.pi * uu ** 1.7 * .93 + .06) ** .62
            u = u + .05 * np.cos(v * 5.5) * (uu > .6)
        q = np.abs(v) / np.maximum(wd, 1e-3)
        m = np.clip((1 - q) * W * wd * .9, 0, 1) * (u > 0) * (u < 1)
        dome = np.sqrt(np.clip(1 - q ** 2, 0, 1))
        if kind == 'leaf':
            h = W * (.55 * dome - .22 * np.exp(-(v / .09) ** 2) - .07 * np.abs(np.sin((uu * 7 - np.abs(v) * 2) * np.pi)) ** 3 * (q < .9))
        else:                                                         # kosachadek botiq, cheti ko'tarilgan
            h = W * (.30 * dome + .55 * uu ** 2 + .16 * q ** 3 - .014 * np.sin(v * 13 + np.sin(uu * 4)) * uu)
        s = np.s_[y0:y1, x0:x1]
        self.H[s] = np.where(m > .02, self.H[s] * (1 - m) + (h + z) * m, self.H[s])
        self.M[s] = np.maximum(self.M[s], m)
        c = np.array(col, float)
        cc = c if tip is None else c + (np.array(tip, float) - c) * (uu ** 1.4)[..., None]
        self.C[s] = self.C[s] * (1 - m[..., None]) + cc * m[..., None]
    def ball(self, x, y, r, z=0., col=(255, 255, 255)):
        x0, x1, y0, y1 = max(0, int(x - r - 1)), min(self.w, int(x + r + 2)), max(0, int(y - r - 1)), min(self.h, int(y + r + 2))
        if x0 >= x1 or y0 >= y1: return
        Y, X = np.mgrid[y0:y1, x0:x1]
        d = np.hypot(X - x, Y - y) / r
        m = np.clip((1 - d) * r, 0, 1)
        s = np.s_[y0:y1, x0:x1]
        self.H[s] = np.where(m > 0, np.maximum(self.H[s], z + r * .9 * np.sqrt(np.clip(1 - d * d, 0, 1))), self.H[s])
        self.M[s] = np.maximum(self.M[s], m)
        self.C[s] = self.C[s] * (1 - m[..., None]) + np.array(col, float) * m[..., None]
    def peony(self, x, y, R, pal):
        a0 = self.r.uniform(0, 6.28)
        for ring, (n, L, W) in enumerate(((10, 1, .36), (9, .82, .33), (7, .62, .27), (6, .43, .21), (5, .27, .15))):
            for i in range(n):
                a = a0 + ring * .41 + i * 2 * np.pi / n + self.r.uniform(-.09, .09)
                k = self.r.uniform(.92, 1.07)
                self.blade(x, y, a, R * L * k, R * W * k, ring * R * .07, pal[0], pal[1])
        for i in range(16):
            a, d = i * 2.4, R * .022 * np.sqrt(i) * 1.5
            self.ball(x + d * np.cos(a), y + d * np.sin(a), R * .035, R * .42, pal[2])
    def bloom(self, x, y, R, pal, n=5):
        a0 = self.r.uniform(0, 6.28)
        for i in range(n):
            self.blade(x, y, a0 + i * 2 * np.pi / n, R, R * .5, R * .08 + i * .3, pal[0], pal[1])
        for i in range(7):
            self.ball(x + R * .13 * np.cos(i * .9), y + R * .13 * np.sin(i * .9), R * .09, R * .3, pal[2])
    def sprig(self, x, y, ang, L, green, pal, curve=.5, leaf=30, buds=True):
        n = int(L / (leaf * .62))
        px, py, a = x, y, ang
        pts = []
        K = 16
        for i in range(n * K):
            a += curve / (n * K)
            px, py = px + np.cos(a) * L / (n * K), py + np.sin(a) * L / (n * K)
            self.ball(px, py, max(1.7, leaf * .075 * (1 - i / (n * K * 1.2))), 0, green[0])
            if i % K == K - 1: pts.append((px, py, a))
        for i, (qx, qy, qa) in enumerate(pts):
            k = leaf * (1.1 - .55 * i / n) * self.r.uniform(.85, 1.12)
            for s in (-1, 1):
                self.blade(qx, qy, qa + s * self.r.uniform(.6, .95), k, k * .27, 1, green[0], green[1], 'leaf', s * .25)
        qx, qy, qa = pts[-1]
        self.blade(qx, qy, qa, leaf * .7, leaf * .19, 1, green[0], green[1], 'leaf')
        if buds:
            for i in range(1, n, 3):
                qx, qy, qa = pts[i]
                s = 1 if i % 2 else -1
                self.bloom(qx + np.cos(qa + s * 1.3) * leaf * .95, qy + np.sin(qa + s * 1.3) * leaf * .95, leaf * .42, pal)
    # ---- chiqarish
    def shade(self, k=.9):
        H = blur(self.H, .8)
        d = light(H, k)
        ao = np.clip((gblur(H, 9) - H) / 9, -1, 1)                    # chuqur joylar qorayadi
        return d([-.55, -.7, .62]), d([-.45, -.6, .8]) ** 18, ao
    def emboss(self, name):
        """Istalgan qog'oz ustiga tushadigan soya va yaltiroq (shaffof fon)"""
        L, sp, ao = self.shade(.62)
        flat = .62 / np.sqrt(.55 ** 2 + .7 ** 2 + .62 ** 2)
        t = (L - flat) * 1.05 + sp * .1 - ao * .30 * (self.M > .1)
        cast = gblur(self.M, 7)                                       # pastga tushgan yengil soya
        cast = np.roll(np.roll(cast, 7, 0), 5, 1) * (1 - self.M) * .30
        dark, lit = np.clip(-t, 0, 1) * .78 * self.M + cast, np.clip(t, 0, 1) * 1.5 * self.M
        a = np.clip(dark + lit, 0, 1)
        w = (lit / np.maximum(dark + lit, 1e-6))[..., None]
        save(np.dstack([w * np.array([255, 252, 247]) + (1 - w) * np.array([146, 98, 70]), a * 255]), name)
    def gold(self, name, q=82):
        L, sp, ao = self.shade(.8)
        save(np.dstack([ramp(np.clip(.08 + .72 * L + .5 * sp - ao * .3, 0, 1), GOLD), self.M * 255]), name, q)
    def color(self):
        L, sp, ao = self.shade(.55)
        t = np.clip(.56 + .52 * L - ao * .34, 0, 1.12)[..., None]
        t = np.clip(t * 1.07, 0, 1.12)
        c = self.C * t ** np.array([.55, .95, 1.35]) + sp[..., None] * 22
        return np.dstack([np.clip(c, 0, 255), self.M * 255])

def save(a, name, q=84):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA' if a.shape[2] == 4 else 'RGB').save(f'{OUT}/{name}.webp', quality=q, alpha_quality=60, method=6)

W3 = [(255, 255, 255)] * 3
W2 = W3[:2]
def bouquet(w=760, h=620):
    r = Relief(w, h, 4)
    cx, cy = w / 2, h * .42
    for a, L in ((.12, 330), (-.18, 320), (-.55, 250), (.5, 270), (.95, 250)):
        r.sprig(cx, cy, a, L, W2, W3, .35, 44)
        r.sprig(cx, cy, np.pi - a, L, W2, W3, -.35, 44)
    r.sprig(cx, cy, np.pi / 2, 330, W2, W3, .5, 44)
    for x, y, R in ((-150, 26, 72), (150, 26, 72), (-78, 92, 50), (82, 96, 50), (-84, -62, 48), (90, -64, 48)): r.peony(cx + x, cy + y, R, W3)
    r.peony(cx, cy, 118, W3)
    return r
def spray(w=300, h=1000):
    r = Relief(w, h, 9)
    r.sprig(150, 985, -1.75, 930, W2, W3, .36, 54)
    r.sprig(128, 700, -1.0, 240, W2, W3, -.5, 40)
    r.sprig(118, 520, -2.1, 210, W2, W3, .5, 38)
    for x, y, R in ((128, 640, 62), (182, 560, 40), (92, 420, 46), (160, 330, 34), (170, 800, 40)): r.peony(x, y, R, W3)
    return r
def flowers():
    for n, r in (('relief-bouquet', bouquet()), ('relief-spray', spray())):
        r.emboss(n); r.gold(n + '-gold', 70)

def seal(s=560):
    y, x = np.mgrid[0:s, 0:s] / s * 2 - 1
    r, a = np.hypot(x, y), np.arctan2(y, x)
    edge = .87 + .034 * np.sin(5 * a + 1.6) + .026 * np.sin(7 * a + .4) + .012 * np.sin(12 * a)
    q = r / edge
    z = np.where(q < 1, np.sqrt(np.clip(1 - np.clip((q - .82) / .18, 0, 1) ** 2, 0, 1)), 0) * 34
    z -= 15 / (1 + np.exp((r - .66) / .017))
    z += 5 * np.exp(-((r - .59) / .013) ** 2) + 1.3 * np.sin(6 * x + 4 * np.sin(3 * y)) * np.cos(5 * y)
    d = light(blur(z, 2), .55)
    t = np.clip(.18 + .62 * d([-.5, -.65, .6]) + .4 * d([-.35, -.5, .8]) ** 24, 0, 1)
    wax = [(0, (142, 96, 66)), (.4, (206, 164, 130)), (.68, (237, 209, 182)), (.88, (250, 234, 216)), (1, (255, 252, 245))]
    out = np.dstack([ramp(t, wax), np.clip((1 - q) * 130, 0, 1) * 255])
    Image.fromarray(out.astype(np.uint8), 'RGBA').resize((320, 320), Image.LANCZOS).save(f'{OUT}/seal-nur.webp', quality=88, method=6)

# ---------- ravoq (900 x 1800)
W, HH = 900, 1800
def arch(x0=118, spring=640, apex=176, lobes=5, amp=26):
    """Uchli, qirrali ravoqning o'ng va chap yarmi: nuqtalar ro'yxati"""
    cx = W / 2
    half = cx - x0
    t = np.linspace(0, 1, 500)
    p = np.stack([half * np.cos(t * np.pi / 2) ** .86, (spring - apex) * np.sin(t * np.pi / 2) ** 1.0], 1)
    p[:, 1] += 46 * t ** 9                                            # o'tkir uchi
    g = np.gradient(p, axis=0)
    n = np.stack([g[:, 1], -g[:, 0]], 1) / np.linalg.norm(g, axis=1, keepdims=True)
    p = p + n * (amp * (np.abs(np.sin(np.pi * lobes * t ** 1.05)) - .55) * (1 - t ** 14))[:, None]
    p[-1, 0] = 0
    right = [(cx + a, spring - b) for a, b in p]
    left = [(cx - a, spring - b) for a, b in p[::-1]]
    return [(right[0][0], HH + 60), *right, *left, (left[-1][0], HH + 60)]
def dist(pts, far=130, s=1):
    im = Image.new('L', (W, HH), 0)
    g = ImageDraw.Draw(im)
    for w in range(far, 0, -1):
        g.line(pts, fill=int(255 * (1 - w / far)), width=2 * w, joint='curve')
    return (1 - np.asarray(im) / 255.) * far
IVORY = ((255, 246, 234), (255, 250, 243), (226, 172, 98))
BLUSH = ((244, 205, 180), (255, 238, 224), (222, 164, 86))
LEAF = ((176, 146, 100), (226, 202, 158))
GLEAF = ((196, 140, 62), (244, 212, 146))
def frame():
    pts = arch()
    D = dist(pts)
    im = Image.new('L', (W * 2, HH * 2), 0)
    ImageDraw.Draw(im).polygon([(x * 2, y * 2) for x, y in pts], fill=255)
    hole = np.asarray(im.resize((W, HH), Image.LANCZOS)) / 255.
    y, x = np.mgrid[0:HH, 0:W].astype(float)
    rr = lambda c, w: np.sqrt(np.clip(1 - ((D - c) / w) ** 2, 0, 1)) * w
    z = rr(9, 9) + rr(31, 8) * .8 + rr(52, 10)                        # uch qator hoshiya
    # devor: sakkiz qirrali yulduz panjarasi, yengil o'yilgan
    c = 62.
    u, v = (x + c / 2) % c - c / 2, (y + c / 2) % c - c / 2
    st = np.minimum(np.maximum(np.abs(u), np.abs(v)), (np.abs(u) + np.abs(v)) / 1.4142) - 19
    line = np.exp(-(st / 2.0) ** 2) + np.exp(-((np.minimum(np.abs(u), np.abs(v))) / 1.8) ** 2) * (st > 0)
    wall = D > 66
    z += wall * (4 + 3.2 * np.clip(line, 0, 1))
    z = blur(z, 1.0)
    d = light(z, .55)
    t = np.clip(.2 + .62 * d([-.55, -.65, .62]) + .3 * d([-.4, -.55, .8]) ** 20, 0, 1)
    stone = [(0, (150, 100, 66)), (.4, (212, 168, 126)), (.7, (240, 211, 178)), (1, (255, 246, 230))]
    rgb = ramp(t, stone)
    g = ramp(np.clip(t * 1.05, 0, 1), GOLD)
    gm = np.clip(sm(0, 2, D) * (1 - sm(17, 20, D)) + sm(42, 45, D) * (1 - sm(60, 63, D)) + wall * np.clip(line, 0, 1) * .5, 0, 1)[..., None]
    rgb = rgb * (1 - gm) + g * gm
    glow = np.exp(-((y - 1050) / 520) ** 2) * np.exp(-D / 60)          # ichkaridan tushgan quyosh nuri
    rgb = rgb + glow[..., None] * np.array([40, 24, 4]) - (sm(0, 1, np.abs(x - W / 2) / (W / 2)) * 22)[..., None]
    al = (1 - hole)
    # ---- gullar
    r = Relief(W, HH, 21)
    P, B, L, G = IVORY, BLUSH, LEAF, GLEAF
    def corner(cx, cy, sx, sy, k=1.):
        A = lambda a: np.arctan2(np.sin(a) * sy, np.cos(a) * sx)
        cv = .45 * sx * sy
        for a, l, g in ((.05, 330, L), (.32, 260, G), (.75, 210, L), (1.12, 280, G), (1.42, 380, L)):
            r.sprig(cx, cy, A(a), l * k, g, P, cv if a < .8 else -cv, 46 * k)
        for a, l, R, p in ((.1, 215, 52, P), (1.46, 250, 54, B), (.62, 175, 58, B), (1.15, 165, 48, P), (.22, 118, 74, B), (1.3, 128, 72, P), (.7, 62, 100, P)):
            r.peony(cx + np.cos(a) * l * sx * k, cy + np.sin(a) * l * sy * k, R * k, p)
    corner(18, 22, 1, 1, 1.0); corner(W - 18, 22, -1, 1, 1.0)
    corner(6, HH - 70, 1, -1, 1.12); corner(W - 6, HH - 70, -1, -1, 1.12)
    for sx, x0 in ((1, 20), (-1, W - 20)):
        r.sprig(x0, 1420, -np.pi / 2, 330, L, P, .15 * sx, 44)
    F = r.color()
    a = F[..., 3:] / 255
    sh = np.roll(np.roll(gblur(r.M, 10), 10, 0), 5, 1)[..., None] * .34 * (1 - a)
    rgb = rgb * (1 - sh) + np.array([120, 66, 34]) * sh
    al2 = np.maximum(al[..., None], np.maximum(a, sh * .8 * (1 - al[..., None])))
    rgb = rgb * (1 - a) + F[..., :3] * a
    fade = 1 - sm(HH - 110, HH - 4, y)[..., None]                     # pasti qog'oz rangiga singadi
    save(np.dstack([rgb, al2 * fade * 255]), 'nur-frame', 82)

# ---------- shahar manzarasi
def noise(w, h, cell, seed, sx=1.):
    r = np.random.default_rng(seed)
    out = np.zeros((h, w))
    for o in range(5):
        c = cell / 2 ** o
        g = r.random((int(h / c) + 3, int(w / c / sx) + 3)) * 255
        out += np.asarray(Image.fromarray(g.astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255. / 2 ** o
    return (out - out.min()) / (out.max() - out.min())
def city():
    y, x = np.mgrid[0:HH, 0:W].astype(float)
    hz = 1180
    sky = ramp(np.clip(y / hz, 0, 1), [(0, (244, 214, 190)), (.4, (252, 226, 198)), (.72, (255, 221, 166)), (1, (255, 205, 128))])
    sun = np.hypot(x - 452, (y - 1010) * 1.05)
    sky += np.exp(-(sun / 360) ** 1.2)[..., None] * np.array([30, 40, 84]) - (np.exp(-((y - 820) / 260) ** 2) * sm(120, 460, np.abs(x - 452)))[..., None] * np.array([4, 34, 40])
    cl = sm(.46, .74, noise(W, HH, 230, 3, 2.6)) * np.exp(-((y - 800) / 330) ** 2)
    cd = np.roll(cl, -14, 0)
    sky = sky * (1 - .62 * cl[..., None]) + (np.array([255, 246, 226]) - 60 * np.clip(cl - cd + .4, 0, 1)[..., None] * np.array([.5, 1, 1.5])) * .62 * cl[..., None]
    img = sky
    S = 3
    def layer(draw, haze, tint):
        """draw(add) shakllarni qo'shadi: har shaklning o'z yorug'ligi bor (chapdan soya, o'rtadan nur)"""
        nonlocal img
        cv, m = Image.new('RGB', (W * S, hz * S)), Image.new('L', (W * S, hz * S), 0)
        draw(ImageDraw.Draw(cv), ImageDraw.Draw(m))
        c = np.asarray(cv.resize((W, hz), Image.LANCZOS), float)
        a = np.asarray(m.resize((W, hz), Image.LANCZOS), float)[..., None] / 255
        c = c / np.maximum(a, .02)
        c = np.clip(c, 0, 255) * (1 - haze) + np.array(tint) * haze
        up = sm(hz - 260, hz, y[:hz])[..., None] * .34                 # pastda tuman
        c = c * (1 - up) + np.array([255, 224, 172]) * up
        img = img.copy(); img[:hz] = img[:hz] * (1 - a) + c * a
    def strips(g, m, x0, x1, top, bot, col, n=26):                   # silindr: ustunma-ustun yoritiladi
        for i in range(n):
            t = (i + .5) / n
            l = .74 + .34 * np.sin(np.pi * (t * .8 + .2 * (450 > (x0 + x1) / 2)))
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            yt = top(t) if callable(top) else top
            box = [a * S, yt * S, b * S + 1, bot * S]
            g.rectangle(box, fill=tuple(int(min(255, k * l)) for k in col)); m.rectangle(box, fill=255)
    def dome(g, m, cx, base, R, h, col, ribs=0):
        n = 260
        for i in range(n):
            t = (i + .5) / n * 2 - 1
            prof = lambda s: np.interp(s, [0, .18, .45, .7, .88, .97, 1], [.92, 1.02, 1.0, .80, .47, .19, 0])
            ss = np.linspace(0, 1, 500)
            ok = ss[prof(ss) >= abs(t) * 1.04]
            if not len(ok): continue
            l = .70 + .40 * np.cos(np.arcsin(min(1, abs(t))) - (.5 if (t < 0) == (cx > 450) else -.3))
            if ribs: l *= .90 + .13 * np.sin(np.arcsin(t) * ribs)
            box = [(cx + t * R * 1.04 - R / n * 1.1) * S, (base - h * ok[-1]) * S, (cx + t * R * 1.04 + R / n * 1.1) * S + 1, (base - h * ok[0]) * S]
            g.rectangle(box, fill=tuple(int(min(255, k * l)) for k in col)); m.rectangle(box, fill=255)
        for g2, f in ((g, (232, 176, 84)), (m, 255)):
            g2.rectangle([(cx - 1.2) * S, (base - h - 26) * S, (cx + 1.2) * S, (base - h + 3) * S], fill=f)
            g2.ellipse([(cx - 3.6) * S, (base - h - 14) * S, (cx + 3.6) * S, (base - h - 7) * S], fill=f)
    TEAL, SAND, LSAND = (142, 186, 180), (234, 190, 140), (246, 212, 168)
    def niche(g, x0, x1, top, bot, col):
        c, w = (x0 + x1) / 2, (x1 - x0) / 2
        ps = [(x0, bot)] + [(c - w * np.cos(a) , top + w * 1.0 - w * 1.0 * np.sin(a) ** .8 * (1 + .12 * np.sin(a) ** 9)) for a in np.linspace(0, np.pi, 40)] + [(x1, bot)]
        g.polygon([(a * S, b * S) for a, b in ps], fill=col)
    def minaret(g, m, cx, top, w, bot, col=SAND):
        strips(g, m, cx - w / 2, cx + w / 2, top, bot, col, 14)
        for yy in (top, top + 74, top + 190):
            strips(g, m, cx - w * .78, cx + w * .78, yy, yy + 10, LSAND, 10)
        for k in range(6): g.rectangle([(cx - w / 2) * S, (top + 30 + k * 26) * S, (cx + w / 2) * S, (top + 34 + k * 26) * S], fill=(120, 168, 164))
        dome(g, m, cx, top, w * .62, w * 1.35, TEAL, 10)
    def far(g, m):
        for cx, R, b in ((190, 46, 1090), (300, 34, 1110), (610, 34, 1110), (712, 46, 1090)):
            strips(g, m, cx - R, cx + R, b - 6, hz, SAND); dome(g, m, cx, b, R, R * 1.5, TEAL, 14)
        for cx, t in ((130, 900), (246, 960), (656, 960), (772, 900)): minaret(g, m, cx, t, 17, hz)
        strips(g, m, 100, 800, 1128, hz, SAND, 40)
    def near(g, m):
        strips(g, m, 210, 692, 1074, hz, LSAND, 60)
        strips(g, m, 372, 530, 926, 1010, SAND)                       # gumbaz bo'yni
        for k in range(11): niche(g, 378 + k * 14, 387 + k * 14, 940, 992, (176, 128, 92))
        dome(g, m, 451, 930, 88, 184, TEAL, 26)
        strips(g, m, 344, 558, 988, hz, LSAND, 40)                    # peshtoq
        for f, b in (((120, 172, 170), 7), (LSAND, 13), ((224, 172, 96), 17)): niche(g, 372 + b, 530 - b, 1006 + b, hz, f)
        niche(g, 396, 506, 1030, hz, (214, 150, 96)); niche(g, 424, 478, 1092, hz, (255, 226, 164))
        for i in range(4):
            for x0 in (222 + i * 30, 566 + i * 30): niche(g, x0, x0 + 20, 1096, hz - 14, (206, 150, 104)); niche(g, x0 + 4, x0 + 16, 1108, hz - 14, (255, 220, 156))
        for cx in (246, 656): strips(g, m, cx - 32, cx + 32, 1050, 1078, SAND); dome(g, m, cx, 1052, 35, 58, TEAL, 16)
        for cx in (330, 572): minaret(g, m, cx, 852, 22, hz)
    layer(far, .62, (255, 224, 178)); layer(near, .30, (255, 222, 172))
    # suv: aks va mayin to'lqin
    n = HH - hz
    yy = np.arange(n)
    rng = noise(W, n, 40, 8, 6)
    src = np.clip(hz - 2 - yy * 1.0 - (rng.mean(1) * 0), 0, hz - 1).astype(int)
    amp = 1 + yy / 60
    dx = (np.sin(yy[:, None] * 26 / (yy[:, None] + 60) * 3 + rng * 16) * amp[:, None]).astype(int)
    xs = np.clip(np.arange(W)[None] + dx, 0, W - 1)
    ref = img[src[:, None], xs]
    k = np.clip(.26 + yy / 900, 0, .8)[:, None, None]
    water = ref * (1 - k) + np.array([255, 226, 186]) * k
    gl = np.exp(-((np.arange(W) - 452) / (36 + yy[:, None] * .22)) ** 2) * sm(.52, .72, rng) * np.exp(-yy[:, None] / 300)
    water += gl[..., None] * np.array([46, 46, 60])
    img[hz:] = water
    # marmar yo'lak
    yk = (y - 1420) / (HH - 1420)
    half = 150 + 420 * np.clip(yk, 0, 1)
    pm = (sm(-.004, .004, yk) * np.clip((half - np.abs(x - 450)) / 1.5, 0, 1))[..., None]
    mb = 1 - .05 * np.exp(-((noise(W, HH, 200, 5, 1.6) - .5) / .02) ** 2)
    pv = 1 / (np.clip(yk, 0, 1) + .22)
    grid = np.minimum(np.abs(((x - 450) * pv / 130) % 1 - .5), np.abs((pv * 3.2) % 1 - .5) * 1.6)
    mb = mb * (1 - .14 * (1 - sm(0, .03, grid)))
    path = np.array([255, 238, 214]) * mb[..., None]
    img = img * (1 - pm) + path * pm
    edge = np.exp(-((np.abs(x - 450) - half) / 4) ** 2) * (yk > 0)
    img = img * (1 - edge[..., None] * .5) + np.array([214, 160, 88]) * edge[..., None] * .5
    f = sm(1560, 1790, y)[..., None]
    img = img * (1 - f) + np.array([253, 243, 232]) * f
    save(np.clip(img, 0, 255), 'nur-city', 80)

def spline(p, n=24):
    p = np.array(p, float); q = np.vstack([p[-1:], p, p[:2]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    return np.vstack([.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)
                      for a, b, c, d in zip(q[:-3], q[1:-2], q[2:-1], q[3:])])
def couple(w=640, h=900):
    """Kelin-kuyov orqadan: kuyov zar hoshiyali oq chaponda, kelin uzun harir ro'molda"""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    out, A = np.zeros((h, w, 3)), np.zeros((h, w))
    def shape(pts, stops, puff=14, fold=None, op=1., smooth=True, soft=0):
        nonlocal out, A
        im = Image.new('L', (w * 2, h * 2), 0)
        P = spline(pts) if smooth else pts
        ImageDraw.Draw(im).polygon([(a * 2, b * 2) for a, b in P], fill=255)
        m = np.asarray(im.resize((w, h), Image.LANCZOS)) / 255.
        z = np.sqrt(np.clip(gblur(m, puff) * 2 - .92, 0, 1)) * puff * 1.5
        if fold is not None: z = z + fold
        z = blur(z, 1.2)
        d = light(z, .8)
        t = np.clip(.12 + .68 * d([-.5, -.45, .72]) + .26 * d([-.2, -.4, .9]) ** 14, 0, 1)
        if soft: m = gblur(m, soft)
        a = (m * op)[..., None]
        out = out * (1 - a) + ramp(t, stops) * a
        A = A * (1 - a[..., 0]) + a[..., 0]
        return m
    SUIT = [(0, (120, 82, 54)), (.4, (190, 150, 112)), (.72, (238, 212, 178)), (1, (255, 246, 228))]
    DRESS = [(0, (150, 104, 72)), (.4, (218, 180, 142)), (.72, (250, 230, 204)), (1, (255, 252, 243))]
    VEIL = [(0, (190, 146, 108)), (.4, (236, 206, 172)), (.72, (255, 240, 220)), (1, (255, 254, 250))]
    HAIR = [(0, (20, 11, 7)), (.6, (52, 31, 21)), (1, (128, 86, 58))]
    SKIN = [(0, (130, 78, 50)), (.6, (206, 150, 112)), (1, (246, 206, 170))]
    TR = [(0, (110, 74, 48)), (.6, (206, 170, 132)), (1, (246, 224, 194))]
    f = lambda cx, k, a, ph=0: a * np.sin((x - cx) * k / (1 + np.clip(y - 260, 0, 700) / 260) + ph)
    # kuyov
    for s in (-1, 1): shape([(206 + s * 24 - 17, 640), (206 + s * 24 + 17, 640), (206 + s * 25 + 15, 838), (206 + s * 25 - 14, 838)], TR, 9, None, 1, False)
    for s in (-1, 1): shape([(206 + s * 27 - 16, 834), (206 + s * 27 + 15, 834), (206 + s * 30 + 17, 858), (206 + s * 30 - 17, 858)], HAIR, 7)
    shape([(188, 128), (224, 128), (230, 176), (182, 176)], SKIN, 9, None, 1, False)
    body = shape([(180, 160), (206, 166), (232, 160), (274, 180), (292, 226), (280, 330), (274, 400), (290, 540), (300, 690), (206, 704), (112, 690), (122, 540), (138, 400), (132, 330), (120, 226), (138, 180)], SUIT, 20,
                 f(206, .10, 2.2) * sm(330, 460, y) - 5 * np.exp(-((x - 206) / 2.2) ** 2) * sm(300, 420, y) + 2.2 * np.sin((y - 380) * .2 + np.abs(x - 206) * .05) * np.exp(-((y - 380) / 46) ** 2))
    shape([(134, 184), (112, 236), (100, 330), (98, 420), (106, 468), (132, 466), (138, 400), (146, 300), (156, 210)], SUIT, 11, 1.4 * np.sin(y * .16 + x * .1))
    shape([(278, 184), (300, 236), (310, 320), (318, 396), (330, 452), (308, 462), (288, 400), (268, 300), (258, 210)], SUIT, 11, 1.4 * np.sin(y * .16 - x * .1))
    shape([(100, 462), (130, 462), (128, 498), (112, 506), (100, 492)], SKIN, 7)
    zar = np.array([206, 150, 70.])                                    # zar hoshiya
    hem = body * np.clip(1 - np.abs(y - (694 - ((x - 206) / 95) ** 2 * 13)) / 9, 0, 1) * (.65 + .35 * np.sin(x * .5) * np.sin(y * .6))
    belt = body * np.clip(1 - np.abs(y - (372 + ((x - 206) / 80) ** 2 * 4)) / 10, 0, 1) ** .4 * (.75 + .25 * np.sin(x * .45))
    k = np.clip(hem + belt, 0, 1)[..., None] * .85
    out = out * (1 - k) + zar * k * (.75 + .4 * np.clip(1 - np.abs(x - 190) / 90, 0, 1))[..., None]
    for s in (-1, 1): shape([(206 + s * 36, 94), (206 + s * 44, 98), (206 + s * 41, 118), (206 + s * 34, 118)], SKIN, 4)
    shape([(206, 44), (238, 58), (245, 96), (236, 132), (206, 146), (176, 132), (167, 96), (174, 58)], HAIR, 14, .8 * np.sin(x * .7 + np.sin(y * .05) * 3))
    # do'ppi
    cap = shape([(168, 86), (172, 52), (206, 34), (240, 52), (244, 86), (206, 93)], [(0, (10, 14, 12)), (.6, (24, 52, 46)), (1, (90, 130, 116))], 9)
    pat = cap * (np.clip(1 - np.abs(y - 72 + 7 * np.abs(np.sin((x - 206) * .19))) / 1.6, 0, 1) * .8 + np.clip(1 - np.abs(y - 82 - ((x - 206) / 40) ** 2 * -4) / 2, 0, 1))
    out = out * (1 - np.clip(pat, 0, 1)[..., None]) + np.array([244, 230, 200]) * np.clip(pat, 0, 1)[..., None]
    # kelin
    shape([(352, 150), (394, 150), (398, 200), (348, 200)], SKIN, 9, None, 1, False)
    shape([(336, 196), (373, 190), (410, 196), (422, 250), (408, 330), (404, 372), (440, 480), (490, 640), (548, 800), (600, 866), (440, 884), (300, 876), (268, 850), (300, 660), (328, 480), (342, 372), (338, 330), (324, 250)], DRESS, 24, f(373, .16, 3.4) * sm(370, 520, y))
    shape([(336, 204), (322, 260), (318, 340), (320, 410), (326, 456), (344, 454), (342, 400), (344, 320), (352, 240)], SKIN, 8)
    shape([(412, 204), (432, 262), (440, 340), (430, 420), (410, 440), (404, 420), (418, 340), (402, 240)], SKIN, 8)
    shape([(308, 448), (330, 446), (346, 452), (344, 478), (326, 492), (308, 482)], SKIN, 8)         # qo'l ushlashgan
    shape([(373, 72), (402, 84), (411, 118), (402, 152), (373, 164), (344, 152), (335, 118), (344, 84)], HAIR, 14)
    shape([(373, 126), (398, 138), (400, 166), (373, 182), (346, 166), (348, 138)], HAIR, 11, .9 * np.sin(np.hypot(x - 373, y - 152) * .7))
    vf = f(373, .20, 3.2) + f(380, .43, 1.1, 1)
    shape([(373, 92), (404, 108), (420, 170), (452, 270), (476, 400), (516, 560), (572, 730), (628, 850), (520, 888), (400, 884), (326, 868), (336, 700), (346, 520), (338, 400), (326, 280), (330, 180), (344, 108)], VEIL, 16, vf, .66, True, 2)
    for i in range(13):                                                # boshidagi gulchambar
        t = -1 + i / 6
        cx, cy = 373 + t * 34, 106 - 14 * (1 - t * t)
        for rr, col in ((7.5, (255, 250, 240)), (2.6, (222, 166, 88))):
            m = np.clip(rr - np.hypot(x - cx, y - cy), 0, 1)[..., None]
            out = out * (1 - m) + np.array(col) * m
            A = np.maximum(A, m[..., 0])
    lace = np.clip(1 - np.abs(np.hypot((x + y * .4) % 22 - 11, (y - x * .1) % 22 - 11) - 6) / 1.6, 0, 1) * sm(700, 860, y) * sm(300, 340, x) * .35
    out = out * (1 - lace[..., None]) + np.array([214, 164, 100]) * lace[..., None]
    out = out / np.maximum(A, .02)[..., None]
    rim = np.clip(gblur(A, 5) * 2 - 1, 0, 1)                           # quyosh qarshidan: chetlari yorug'
    e = np.clip(A - rim, 0, 1)[..., None] * .75
    out = out * (1 - e) + np.array([255, 226, 160]) * e
    save(np.dstack([out, A * 255]), 'nur-couple', 84)

def lantern(w=150, h=430):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    ys = [0, 168, 170, 184, 200, 214, 216, 236, 330, 350, 352, 366, 392, 410, 428]
    rs = [1.5, 1.5, 7, 9, 16, 40, 46, 50, 44, 34, 38, 34, 10, 4, .5]
    R = np.interp(y, ys, rs)
    t = (x - w / 2) / np.maximum(R, .5)
    m = np.clip((1 - np.abs(t)) * R, 0, 1)
    nz = np.sqrt(np.clip(1 - t * t, 0, 1))
    sh = np.clip(.18 + .6 * (nz * .7 - t * .5) + .5 * np.clip(nz * .8 - t * .6, 0, 1) ** 16, 0, 1)
    rgb = ramp(sh, GOLD)
    body = (y > 220) & (y < 346)
    an = np.arcsin(np.clip(t, -1, 1)) / np.pi * 6
    fx, fy = np.abs((an + .5) % 1 - .5), (y - 283) / 63
    win = body & (fx < .40 * np.sqrt(np.clip(1 - np.clip(-fy, 0, 1) ** 2.2, 0, 1))) & (np.abs(fy) < .93)
    lat = np.abs(np.sin((an * 3 + fy * 4) * np.pi)) * np.abs(np.sin((an * 3 - fy * 4) * np.pi)) > .16
    g = np.exp(-np.hypot(x - w / 2, y - 292) / 44)[..., None]
    lit = np.array([255, 206, 116]) + g * np.array([0, 48, 128])
    wm = blur((win & lat).astype(float), .7)[..., None]
    rgb = rgb * (1 - wm) + lit * wm
    link = (y < 168) & (np.abs(np.sin(y * .33)) < .28)
    a = m * np.where(link, .55, 1)
    halo = np.exp(-(np.hypot(x - w / 2, y - 286) / 58) ** 2) * .5
    out = a[..., None] * rgb + (1 - a[..., None]) * np.array([255, 214, 130])
    e = np.minimum(1, np.minimum(x, w - 1 - x) / 22)
    save(np.dstack([out, np.maximum(a, halo * e) * 255]), 'nur-lantern', 88)

if __name__ == '__main__':
    for n in sys.argv[1:] or ['flowers', 'seal', 'frame', 'city', 'couple', 'lantern']:
        globals()[n]()
