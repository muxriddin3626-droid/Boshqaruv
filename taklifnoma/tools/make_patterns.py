"""Milliy va gulli naqshlarni noldan chizadi: atlas (webp), koshin, so'zana, gulbog' (svg).
Ishga tushirish: python3 tools/make_patterns.py (numpy, pillow kerak)"""
import math
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'img')

def save(name, w, h, body, box=None):
    with open(f'{OUT}/{name}.svg', 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{box or f"0 0 {w} {h}"}">{body}</svg>')

def pts(ps):
    return ' '.join(f'{x:.1f},{y:.1f}' for x, y in ps)

def star(cx, cy, r, n=8, k=None):
    k = k or math.cos(math.pi / 4) / math.cos(math.pi / 8)  # ikki kvadratdan hosil bo'lgan yulduz
    return pts([(cx + (r if i % 2 == 0 else r * k) * math.cos(i * math.pi / n), cy + (r if i % 2 == 0 else r * k) * math.sin(i * math.pi / n)) for i in range(2 * n)])

# ---------- atlas: tanda iplari siljigani uchun chetlari "abr" bo'lib yoyiladi
def atlas(w=480, h=640):
    r = np.random.default_rng(5)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    m = np.abs(((x + w / 4) % (w / 2)) - w / 4) / (w / 4)          # ustun ichida simmetrik 0..1
    jit = r.normal(0, 7, w) + 9 * np.sin(np.arange(w) * .9) * r.random(w)
    col = np.floor(x / (w / 2) + .5) % 2
    yy = ((y + jit[None, :] + col * h / 4) % (h / 2)) / (h / 2)     # 0..1
    v = np.abs(yy - .5) * 2
    d = (m * 1.02) ** 1.25 + v ** 1.5                               # cho'zinchoq romb/anor
    img = np.zeros((h, w, 3))
    def put(mask, c): img[mask] = c
    MAG, YEL, GRN, NAV, CRM = (196, 22, 84), (246, 188, 40), (14, 128, 104), (32, 24, 74), (250, 240, 222)
    put(d >= 0, NAV)
    for lim, c in ((1.12, CRM), (1.02, MAG), (.74, YEL), (.6, GRN), (.4, CRM), (.32, MAG), (.12, YEL)):
        put(d < lim, c)
    e = (1 - m) ** 1.2 * 1.3 + (1 - v) ** 1.4                       # romblar orasidagi kichik gul
    for lim, c in ((.46, CRM), (.38, YEL), (.24, MAG), (.09, CRM)):
        put(e < lim, c)
    teeth = (np.abs(d - 1.2) < .045) & (np.sin(yy * 2 * np.pi * 14) > 0)
    put(teeth, YEL)
    img *= (1 + r.normal(0, .05, w))[None, :, None]                 # ip tolalari
    img *= 1 + .035 * np.sin(y * 2 * np.pi / 4)[..., None]
    sheen = 1 + .1 * np.sin(x * 2 * np.pi / w * 2 + 1)
    Image.fromarray(np.clip(img * sheen[..., None], 0, 255).astype(np.uint8)).save(f'{OUT}/silk-atlas.webp', quality=82, method=6)
    p = lambda s, c: f'<path d="M60 {60-s}C{60+s*.35} {60-s*.35} {60+s*.55} {60-s*.2} {60+s*.7} 60C{60+s*.55} {60+s*.2} {60+s*.35} {60+s*.35} 60 {60+s}C{60-s*.35} {60+s*.35} {60-s*.55} {60+s*.2} {60-s*.7} 60C{60-s*.55} {60-s*.2} {60-s*.35} {60-s*.35} 60 {60-s}z" fill="{c}"/>'
    save('seal-atlas', 120, 120, p(58, '#20184a') + p(50, '#c41654') + p(37, '#f6bc28') + p(28, '#0e8068') + p(17, '#faf0de') + p(9, '#c41654'))

# ---------- koshin: sakkiz qirrali yulduz va xoch (girih)
def koshin(p=120):
    r = p / 2
    b = f'<rect width="{p}" height="{p}" fill="#123f86"/>'
    def one(cx, cy):
        s = f'<polygon points="{star(cx, cy, r)}" fill="#1aa3a6" stroke="#f3e6c4" stroke-width="2.6"/>'
        s += f'<polygon points="{star(cx, cy, r*.7)}" fill="#0d2f6b" stroke="#f3e6c4" stroke-width="1.2"/>'
        for i in range(8):
            s += f'<path transform="translate({cx} {cy}) rotate({i*45})" d="M0-7C8-16 6-26 0-33C-6-26-8-16 0-7z" fill="{"#f3e6c4" if i%2 else "#4cc7c4"}"/>'
        return s + f'<circle cx="{cx}" cy="{cy}" r="6" fill="#d9a441"/>'
    b += one(r, r)
    for cx, cy in ((0, 0), (p, 0), (0, p), (p, p)):                  # xoch markazi
        b += f'<polygon points="{star(cx, cy, r*.42)}" fill="#0d2f6b" stroke="#f3e6c4" stroke-width="1.2"/><circle cx="{cx}" cy="{cy}" r="8" fill="#4cc7c4"/><circle cx="{cx}" cy="{cy}" r="3.5" fill="#d9a441"/>'
    save('silk-koshin', p, p, b)
    save('seal-koshin', 120, 120, f'<g transform="translate(3 3) scale(.95)">{one(60, 60)}</g>')

# ---------- so'zana: kashta gullar, novda va anor
RED, DRED, BLU, OCH, GRN = '#b3202c', '#7c1220', '#274a72', '#d8963a', '#55753f'
def petals(n, r0, r1, wd, c, rot=0):
    return ''.join(f'<path transform="rotate({rot+i*360/n:.1f})" d="M0 {-r0}C{wd} {-(r0+(r1-r0)*.4):.1f} {wd} {-(r1-2):.1f} 0 {-r1}C{-wd} {-(r1-2):.1f} {-wd} {-(r0+(r1-r0)*.4):.1f} 0 {-r0}z" fill="{c}"/><path transform="rotate({rot+i*360/n:.1f})" d="M0 {-r0-3}V{-r1+4}" stroke="#fff" stroke-opacity=".28" stroke-dasharray="3 2"/>' for i in range(n))
def rosette(x, y, s=1.0):
    ring = lambda r, c, w: f'<circle r="{r}" fill="none" stroke="{c}" stroke-width="{w}"/><circle r="{r}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="{w}" stroke-dasharray="1.5 2.5"/>'
    return f'<g transform="translate({x} {y}) scale({s})">{petals(16, 44, 66, 8, RED)}{ring(43, BLU, 5)}{petals(12, 20, 39, 7, OCH)}{ring(20, DRED, 4)}<circle r="17" fill="{RED}"/>{petals(8, 2, 15, 4, "#f6ead2")}<circle r="4" fill="{BLU}"/></g>'
def leaf(x, y, a, c=GRN, s=1.0):
    return f'<path transform="translate({x} {y}) rotate({a}) scale({s})" d="M0 0C11-6 13-22 0-34C-13-22-11-6 0 0zM0-2V-30" fill="{c}" stroke="#fff" stroke-opacity=".3" stroke-width="1" stroke-dasharray="2 2"/>'
def anor(x, y, a, s=1.0):
    return f'<g transform="translate({x} {y}) rotate({a}) scale({s})"><path d="M0 0C-22-2-24-32-6-36L-9-46L-3-42L0-48L3-42L9-46L6-36C24-32 22-2 0 0z" fill="{RED}"/><path d="M0-5C-11-8-11-26 0-30C11-26 11-8 0-5z" fill="{OCH}"/><circle cy="-13" r="2.5" fill="{DRED}"/><circle cy="-19" r="2.5" fill="{DRED}"/></g>'
def suzani():
    p = 300
    vine = f'<g fill="none" stroke="{GRN}" stroke-width="3.5"><path d="M150 0C190 30 190 55 150 75M150 300C110 270 110 245 150 225M0 150C30 110 55 110 75 150M300 150C270 190 245 190 225 150"/></g>'
    b = f'<rect width="{p}" height="{p}" fill="#f7eedd"/>' + vine
    for a in range(4):
        b += f'<g transform="rotate({a*90} 150 150)">{leaf(176, 36, 60)}{leaf(172, 52, 125, BLU, .8)}{anor(80, 80, -45, .95)}{leaf(68, 98, -80, GRN, .7)}{leaf(98, 68, -10, GRN, .7)}</g>'
    b += rosette(150, 150, 1.05)
    for cx, cy in ((0, 0), (p, 0), (0, p), (p, p)):
        b += rosette(cx, cy, .72)
    save('silk-suzani', p, p, b)
    save('seal-suzani', 140, 140, rosette(70, 70))
    ring = ''.join(f'<g transform="rotate({i*30} 170 170)">{anor(170, 48, 0, .85) if i%2 else leaf(170, 44, -25)+leaf(170, 44, 25, BLU)}</g>' for i in range(12))
    save('ring-suzani', 340, 340, f'<circle cx="170" cy="170" r="131" fill="none" stroke="{GRN}" stroke-width="4"/><circle cx="170" cy="170" r="125" fill="none" stroke="{RED}" stroke-width="3" stroke-dasharray="7 5"/>{ring}')
    save('drape-suzani', 160, 60, f'<path d="M0 30C27 4 53 4 80 30S133 56 160 30" fill="none" stroke="{GRN}" stroke-width="3"/><g transform="translate(40 34) scale(.32)">{petals(12, 14, 60, 13, RED)}<circle r="18" fill="{OCH}"/></g><g transform="translate(120 26) scale(.32)">{petals(12, 14, 60, 13, BLU)}<circle r="18" fill="{OCH}"/></g>{leaf(80, 30, -20, GRN, .6)}{leaf(80, 30, 160, GRN, .6)}{leaf(3, 30, 20, GRN, .6)}{leaf(3, 30, 200, GRN, .6)}')

# ---------- gulbog': qo'lda chizilgandek barglar
def sprig(n=9, L=230, seed=2):
    r = np.random.default_rng(seed)
    b = f'<path d="M0 0C10 {-L*.35:.0f} -14 {-L*.7:.0f} 6 {-L}" fill="none" stroke="#7d9478" stroke-width="2"/>'
    for i in range(n):
        t = (i + 1) / (n + 1)
        y, x, s = -L * t, 8 * math.sin(t * 4), 1.25 - t * .6
        for sd in (-1, 1):
            a, c = sd * (52 + r.uniform(-9, 9)), ('#9db396', '#86a07f', '#b9c9b1')[int(r.integers(3))]
            b += f'<g transform="translate({x:.1f} {y:.1f}) rotate({a:.0f}) scale({s:.2f})"><path d="M0 0C15-9 17-31 0-50C-15-34-13-10 0 0z" fill="{c}" fill-opacity=".85"/><path d="M0 0C2-16 1-32 0-46" fill="none" stroke="#647d60" stroke-opacity=".6"/></g>'
    return b
def gul(x, y, s, c='#e9c3bb', d='#d49c93'):
    return f'<g transform="translate({x} {y}) scale({s})">' + ''.join(f'<path transform="rotate({i*72})" d="M0-3C20-12 24-38 6-42C2-43 0-39 0-37C0-39-2-43-6-42C-24-38-20-12 0-3z" fill="{c}" stroke="{d}" stroke-width="1"/>' for i in range(5)) + ''.join(f'<path transform="rotate({i*36})" d="M0 0V-13" stroke="#b9873f"/><circle transform="rotate({i*36})" cy="-14" r="1.8" fill="#d9a441"/>' for i in range(10)) + '</g>'
def gulbog():
    bunch = f'<g transform="translate(150 150)"><g transform="rotate(112) scale(.62)">{sprig()}</g><g transform="rotate(158) scale(.62)">{sprig(seed=3)}</g><g transform="rotate(135) scale(.78)">{sprig(seed=4)}</g></g>'
    corner = f'<g transform="translate(-118 -118)">{bunch}{gul(168, 172, 1.05)}{gul(212, 150, .7, "#f5e4d6", "#d9b59a")}{gul(148, 216, .72, "#f5e4d6", "#d9b59a")}</g>'
    save('corner-gulbog', 220, 220, corner)
    ring = ''.join(f'<g transform="translate(70 70) rotate({i*30}) translate(0 -50) rotate(72) scale(.9)"><path d="M0 0C9-5 10-18 0-28C-10-18-9-5 0 0z" fill="{("#9db396","#86a07f")[i%2]}"/></g>' for i in range(12))
    save('seal-gulbog', 140, 140, f'<circle cx="70" cy="70" r="50" fill="none" stroke="#7d9478" stroke-width="1.5"/>{ring}{gul(70, 70, .62)}')
    save('drape-gulbog', 240, 70, f'<g transform="translate(0 38) rotate(90) scale(.42)">{sprig(8, 280)}</g><g transform="translate(240 38) rotate(-90) scale(.42)">{sprig(8, 280, 6)}</g>{gul(120, 38, .55)}')

if __name__ == '__main__':
    atlas(); koshin(); suzani(); gulbog()
