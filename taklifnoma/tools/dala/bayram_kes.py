import sys,os,numpy as np
from PIL import Image,ImageFilter,ImageOps
sys.argv=[sys.argv[0]]+sys.argv[1:]
A=sys.argv[1:]; sys.argv=['x']+[('c' if a.endswith('_c') else 'f') for a in A]
import sehr_kes as sk
NOM={'suzani':'kashta'}
def src(n): return f'o2/{n}.png' if os.path.exists(f'o2/{n}.png') else f'o/{n}.png'
def tozala(im): # fondagi mayda dog'lar
    a=np.asarray(im,np.float32); m=np.asarray(im.filter(ImageFilter.MedianFilter(17)),np.float32); d=np.abs(a-m).max(2)
    g=Image.fromarray(np.clip(d*4,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(14)); e=np.asarray(g,np.float32)
    k=np.clip((70-e)/30,0,1)[...,None]; return Image.fromarray((a*(1-k)+m*k).clip(0,255).astype('uint8'))
def toldir(n): # ichidagi teshiklar
    from PIL import ImageDraw
    p=f'{sk.OUT}sz-{n}-c.webp'; im=Image.open(p).convert('RGBA'); A=im.getchannel('A'); w,h=im.size
    m=Image.new('L',(w+2,h+2),0); m.paste(A.point(lambda v:255*(v>128)),(1,1)); ImageDraw.floodfill(m,(0,0),77)
    ic=m.crop((1,1,w+1,h+1)).point(lambda v:0 if v==77 else 255); f=Image.composite(Image.new('L',(w,h),255),A,ic.filter(ImageFilter.MinFilter(5)))
    # rang asl suratdan: webp shaffof joyda rangni yo'qotadi
    sc=Image.open('o/_r.png').convert('RGB'); b=sk.BB; c=sc.crop(b).resize((w,h),Image.LANCZOS).convert('RGBA'); c.putalpha(f); c.save(p,quality=82,method=6)
for a in A:
    n,t=a.rsplit('_',1); im=Image.open(src(a)).convert('RGB')
    if t=='b':
        if a=='qala_b':
            p=im.crop((190,0,250,100)); mk=Image.new('L',(60,100),0); mk.paste(255,(8,0,52,82)); im.paste(p,(105,0),mk.filter(ImageFilter.GaussianBlur(5)))
        if n in('moviy','ordak','yakkashox','yulduzcha','quyon'): im=tozala(im)
        im.save('o/_q.png'); sk.full('_q',f'{n}-b',78)
    else:
        if n in('poyga',): im=ImageOps.mirror(im)
        if n=='laylak' and os.path.exists('laylak.mirror'): im=ImageOps.mirror(im)
        im.save('o/_r.png'); sk.cut('_r',f'{n}-c')
        if n in('futbol','kumush','qala','neon','gumbaz','karnay'): toldir(n)
