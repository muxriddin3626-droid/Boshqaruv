# "Oq naqsh" bezaklari: gips bo'laklari kesiladi, kulrangga o'tkazilib biroz iliq qilinadi
import sys,os,numpy as np
from PIL import Image,ImageFilter,ImageDraw,ImageEnhance
_a=sys.argv; sys.argv=['x','c']; import sehr_kes as sk; sys.argv=_a
S=lambda n: Image.open(f'o2/g_{n}.png').convert('RGB')
def gips(im,lo=70,hi=236): # rangli dog'larsiz, iliq oq
    a=np.asarray(im.convert('L'),np.float32); v=np.clip((a-lo)/(hi-lo),0,1)**.9
    q=np.array([112,104,98],np.float32); o=np.array([255,253,248],np.float32); return Image.fromarray((q+(o-q)*v[...,None]).astype('uint8'))
def kes(n,out,size,teshik=None,rang=False,lo=70,hi=236):
    im=S(n); m=np.asarray(sk.mask(im).filter(ImageFilter.MinFilter(3)),np.float32)/255; m=np.clip((m-.08)/.86,0,1); A=Image.fromarray((m*255).astype('uint8'))
    if teshik:
        k=Image.new('L',(im.width*2,im.height*2),0); d=ImageDraw.Draw(k); teshik(d,im.width*2,im.height*2); k=k.resize(im.size,Image.LANCZOS)
        A=Image.fromarray(np.minimum(np.asarray(A),255-np.asarray(k)))
    im=(im if rang else gips(im,lo,hi)).convert('RGBA'); im.putalpha(A); b=A.point(lambda v:255*(v>20)).getbbox(); im=im.crop(b); im.thumbnail((size,size),Image.LANCZOS)
    im.save(f'{sk.OUT}gips-{out}.webp',quality=84,method=6); print(out,im.size,'bbox',b,flush=True)
if __name__=='__main__':
    kes('muhr','muhr',260,rang=True)
    for n in('juft','juft2'): kes(n,n,760,rang=True)
    kes('burchak','gul',760); kes('bant','bant',420); kes('gulcham','halqa',640); kes('oval','ramka',760); kes('deraza','rom',820); kes('ark','ark',760); kes('guldon','guldon',420)
