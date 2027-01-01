"""O'yin rasmlari: python3 tools/dala/tabrik_oyin_kes.py <rasmlar papkasi> <fonni ajratuvchi sk.py papkasi>"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as N
O = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'img')) + '/'
src, sk = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
sys.path.insert(0, sk); os.chdir(sk); sys.argv = ['x', 'c']
import sk as K
for n in ('bilasan', 'yurakov', 'juftini', 'sirli', 'gildirak', 'ikkimiz', 'shashka', 'shaxmat', 'yurak4', 'soz', 'rasm'):
    i = Image.open(f'{src}/tb-{n}-fon.png').convert('RGB').resize((864, 1872), Image.LANCZOS)
    (i.filter(ImageFilter.GaussianBlur(7)) if n == 'gildirak' else i).save(f'{O}tb-{n}-fon.webp', quality=78, method=6)
def kes(n, w):
    i = Image.open(f'{src}/{n}.png').convert('RGB')
    a = np.clip((np.asarray(K.mask(i).filter(ImageFilter.MinFilter(3)), np.float32) / 255 - .12) / .8, 0, 1)
    l, c = N.label(a > .3); a *= N.binary_dilation(l == 1 + int(np.argmax(N.sum(a > .3, l, range(1, c + 1)))), iterations=4)  # mayda parchalar tashlanadi
    A = Image.fromarray((a * 255).astype('uint8')); i = i.convert('RGBA'); i.putalpha(A)
    i = i.crop(A.point(lambda v: 255 * (v > 20)).getbbox()); i.thumbnail((w, w), Image.LANCZOS); i.save(f'{O}{n}.webp', quality=86, method=6); return i
kes('ox-savat', 420); kes('ox-ayiq', 300)
y = kes('ox-yurak', 200); x = np.asarray(y, np.float32) / 255; l = x[..., :3].max(2); ich = x[..., :3].min(2)[..., None]
def rang(f, n):
    c = np.stack([np.interp(l, [0, .35, .8, 1], [p[k] for p in f]) for k in range(3)], 2); c = c * (1 - ich) + ich
    im = Image.fromarray((np.dstack([c, x[..., 3]]) * 255).clip(0, 255).astype('uint8')); return im
rang([(.3, .14, 0), (.66, .4, .05), (.98, .74, .2), (1, .86, .42)], 0).save(O + 'ox-yurak-oltin.webp', quality=86)
s = rang([(.1, .08, .14), (.24, .2, .3), (.46, .42, .55), (.62, .58, .7)], 0)           # siniq yurak: o'rtasidan zigzag yoriq
a = np.asarray(s).copy(); h, w = a.shape[:2]; yy = np.arange(h); zz = w / 2 + np.abs((yy / (h / 7)) % 2 - 1) * w * .16 - w * .08
d = np.abs(np.arange(w)[None] - zz[:, None]); a[..., 3] = (a[..., 3] * np.clip((d - w * .018) / 1.5, 0, 1)).astype('uint8'); Image.fromarray(a).save(O + 'ox-yurak-siniq.webp', quality=86)
