# sn-<id>-<b|c|d>.png -> public/img/sz-<id>-<b|c|d>.webp
import sys,os,glob,numpy as np
from PIL import Image,ImageFilter
_a=sys.argv; sys.argv=['x','c']; import sk; sys.argv=_a
for f in (_a[1:] or sorted(glob.glob('o4/sn-*.png'))):
    _,k,p=os.path.basename(f)[:-4].split('-'); im=Image.open(f).convert('RGB'); o=f'{sk.OUT}sz-{k}-{p}.webp'
    if p=='b': im.resize((864,1872),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,60,2)).save(o,quality=74,method=6)
    elif p=='d': im.resize((700,1517),Image.LANCZOS).save(o,quality=74,method=6)
    else:
        m=np.asarray(sk.mask(im).filter(ImageFilter.MinFilter(3)),np.float32)/255; m=np.clip((m-.08)/.86,0,1); A=Image.fromarray((m*255).astype('uint8')); im=im.convert('RGBA'); im.putalpha(A)
        im=im.crop(A.point(lambda v:255*(v>20)).getbbox()); im=im.resize([round(v*700/max(im.size)) for v in im.size],Image.LANCZOS); im.save(o,quality=82,method=6)
    print(o[-28:],im.size,flush=True)
