# «Sevgi va tabriklar» rasmlari: o4/<id>_<qism>.png -> public/img/tb-<id>-<qism>.webp
import sys,os,glob,numpy as np
from PIL import Image,ImageFilter
_a=sys.argv; sys.argv=['x','c']; import sehr_kes as sk; sys.argv=_a
S={'shisha_1':700,'qahva_1':800,'shar_1':640,'uzuk_1':720,'uzuk_2':720,'sham_1':420,'lola_1':560,'lola_2':560,'tort_1':800}
def kes(im,s):
    m=np.asarray(sk.mask(im).filter(ImageFilter.MinFilter(3)),np.float32)/255; m=np.clip((m-.08)/.86,0,1); A=Image.fromarray((m*255).astype('uint8')); im=im.convert('RGBA'); im.putalpha(A); im=im.crop(A.point(lambda v:255*(v>20)).getbbox()); im.thumbnail((s,s),Image.LANCZOS); return im
for f in (_a[1:] or sorted(glob.glob('o4/*.png'))):
    n=os.path.basename(f)[:-4]; k,p=n.split('_'); im=Image.open(f).convert('RGB')
    if p=='fon': im.resize((864,1872),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,50,2)).save(f'{sk.OUT}tb-{k}-fon.webp',quality=72,method=6)
    elif n in S: kes(im,S[n]).save(f'{sk.OUT}tb-{k}-{p}.webp',quality=84,method=6)
    print(n,flush=True)
