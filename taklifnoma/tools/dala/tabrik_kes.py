# «Sevgi va tabriklar» rasmlari: o4/<id>_<qism>.png -> public/img/tb-<id>-<qism>.webp
import sys,os,glob,numpy as np
from PIL import Image,ImageFilter
_a=sys.argv; sys.argv=['x','c']; import sehr_kes as sk; sys.argv=_a
S={'shisha_1':700,'qahva_1':800,'shar_1':640,'uzuk_1':720,'uzuk_2':720,'sham_1':420,'lola_1':560,'lola_2':560,'tort_1':800,'chiroq_1':600,'kapalak_1':260,'kino_1':560,'qayiq_1':720,'muzqaymoq_1':420,'muzqaymoq_2':420,'muzqaymoq_3':420,'muzqaymoq_4':420,'oqqush_1':620,'sovga_1':800,'pufak_1':420,'qorshar_1':800,'choy_1':720,'choy_2':460,'quyosh_1':900,'ayiq_1':800}
def kes(im,s):
    m=np.asarray(sk.mask(im).filter(ImageFilter.MinFilter(3)),np.float32)/255; m=np.clip((m-.08)/.86,0,1); A=Image.fromarray((m*255).astype('uint8')); im=im.convert('RGBA'); im.putalpha(A); im=im.crop(A.point(lambda v:255*(v>20)).getbbox()); im.thumbnail((s,s),Image.LANCZOS); return im
for f in (_a[1:] or sorted(glob.glob('o4/*.png'))):
    n=os.path.basename(f)[:-4]; k,p=n.split('_'); im=Image.open(f).convert('RGB')
    if p=='fon' or n=='eshik_1': im.resize((864,1872),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,50,2)).save(f'{sk.OUT}tb-{k}-{p}.webp',quality=72,method=6)
    elif n in S: kes(im,S[n]).save(f'{sk.OUT}tb-{k}-{p}.webp',quality=84,method=6)
    print(n,flush=True)
# Yakuniy tuzatishlar: yurak uchun baland osmon, yorug'roq vodiy, quticha qopqog'idagi yozuvni silliqlash
from PIL import ImageEnhance
def fon(k): return Image.open(f'o4/{k}_fon.png').convert('RGB').resize((864,1872),Image.LANCZOS)
def yoz(im,k): im.filter(ImageFilter.UnsharpMask(1.6,50,2)).save(f'{sk.OUT}tb-{k}-fon.webp',quality=74,method=6)
a=fon('yulduz'); h=720; n=Image.new('RGB',a.size); n.paste(a.crop((0,0,864,h)).resize((864,1210),Image.LANCZOS),(0,0)); n.paste(a.crop((0,h,864,h+662)),(0,1210)); r,g,b=n.split(); yoz(Image.merge('RGB',(r,g.point(lambda v:int(v*.96)),b.point(lambda v:min(255,int(v*1.22+6))))),'yulduz')
yoz(ImageEnhance.Color(ImageEnhance.Brightness(fon('shar')).enhance(1.28)).enhance(1.15),'shar')
q=Image.open('o4/uzuk_2.png').convert('RGB'); x,y,X,Y=[round(v*q.width/576) for v in(238,172,340,206)]
A=np.asarray(q,np.float32).copy(); t=np.linspace(0,1,Y-y)[:,None,None]; A[y:Y,x:X]=A[y-3:y].mean(0)[None,x:X]*(1-t)+A[Y:Y+3].mean(0)[None,x:X]*t
kes(Image.fromarray(A.astype('uint8')),720).save(f'{sk.OUT}tb-uzuk-2.webp',quality=84,method=6)
