"""«Bantik» dizaynidagi namuna polaroid rasmi: chizilgan kelin-kuyov dengiz bo'yida, oq-qora.
Kerak: pip install numpy pillow. Ishga tushirish: python tools/make_polaroid.py"""
import os
import numpy as np
from PIL import Image, ImageFilter

img = os.path.join(os.path.dirname(__file__), '../public/img/')
W, H = 520, 552
rnd = np.random.default_rng(4)
y, x = np.mgrid[0:H, 0:W] / H
def noise(sx, sy):
    a = Image.fromarray((rnd.random((max(2, int(H / sy)), max(2, int(W / sx)))) * 255).astype('uint8'))
    return np.asarray(a.resize((W, H), Image.BICUBIC), float) / 255 - .5
hor = .50
sky = .60 + .30 * (y / hor) + .22 * noise(150, 46) + .12 * noise(60, 18)
sun = np.exp(-((x - .74) ** 2 + (y - .40) ** 2) / .03)
sea = .50 + .25 * (y - hor) + .30 * noise(70, 5) * (y - hor + .15) * 2 + .10 * noise(24, 3)
sea += .55 * np.exp(-((x - .74) / (.05 + .25 * (y - hor).clip(0))) ** 2) * (noise(26, 4) + .55).clip(0, 1) * .8
sand = .80 + .05 * noise(6, 5) + .08 * noise(90, 30)
shore = .80 + .015 * np.sin(x * 9) + .01 * np.sin(x * 23)
a = np.where(y < hor, sky + .4 * sun, np.where(y < shore, sea, sand))
a = np.where(abs(y - shore) < .008, .97, a)
bg = Image.fromarray((a.clip(0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.2))
c = Image.open(img + 'nur-couple.webp').convert('RGBA')
c = c.crop(c.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox())
w = int(W * .98)
c = c.resize((w, int(c.height * w / c.width)), Image.LANCZOS)
g = np.asarray(c.convert('L'), float) / 255
half = np.arange(w)[None] / w
k = ((half - .385) / .04).clip(0, 1)
g = g * (.44 + .58 * k)                                          # kuyov to'q, kelin oq
yy, xx = np.mgrid[0:c.height, 0:w]
hair = np.exp(-(((xx - .515 * w) / (.066 * w)) ** 2 + ((yy - .175 * w) / (.085 * w)) ** 2) ** 3)
g = g * (1 - .62 * hair * (g < .97))                             # ro'mol ostidagi sochlar
al = c.getchannel('A').filter(ImageFilter.GaussianBlur(.6))
bg.paste(Image.fromarray((g.clip(0, 1) * 255).astype('uint8')), (int(W * .02), int(H * .12)), al)
o = np.asarray(bg, float) / 255
o = .5 + (o - .5) * 1.12 + .035 * rnd.normal(size=o.shape)
o *= 1 - .55 * ((x - .47) ** 2 + (y - .5) ** 2)                   # chetlari sal qorong'i
o = o.clip(.03, 1)
Image.fromarray((np.stack([o, o * .985, o * .965], -1) * 255).astype('uint8')).save(img + 'bantik-juft.webp', quality=80, method=6)
