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
        if n in('moviy','ordak','yakkashox','yulduzcha','quyon','parij','pion'): im=tozala(im)
        if a=='pion_b': # ism uchun tepada bo'sh joy
            D=430; W,H=im.size; t=im.crop((300,0,W,40)).resize((W,D),Image.LANCZOS).filter(ImageFilter.GaussianBlur(40)); nn=Image.new('RGB',(W,H)); nn.paste(t,(0,0)); nn.paste(im,(0,D)); mk=Image.new('L',(W,H),0); mk.paste(Image.linear_gradient('L').resize((W,60)),(0,D)); mk.paste(255,(0,D+60,W,H)); b=Image.new('RGB',(W,H)); b.paste(t.resize((W,H)),(0,0)); im=Image.composite(nn,b,mk)
        if a=='buxoro_b':
            for x,y,h in((301,470,38),(171,494,40)):
                p=im.crop((x+22,y,x+42,y+h)); mk=Image.new('L',(20,h),0); mk.paste(255,(3,3,17,h-3)); im.paste(p,(x-10,y),mk.filter(ImageFilter.GaussianBlur(2)))
        if a=='minggul_b': 
            from PIL import ImageEnhance; im=ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(1.08)).enhance(1.35)
        if a=='oqkareta_b': # darvozadagi yozuvsimon joy
            bx=(225,408,355,442); p=im.crop(bx).filter(ImageFilter.GaussianBlur(9)); mk=Image.new('L',p.size,0); mk.paste(255,(8,6,122,28)); im.paste(p,bx[:2],mk.filter(ImageFilter.GaussianBlur(3)))
        im.save('o/_q.png'); sk.full('_q',f'{n}-b',78)
    else:
        if a=='pion_c': im=im.crop((0,0,704,395))
        if n in('poyga',): im=ImageOps.mirror(im)
        if n=='laylak' and os.path.exists('laylak.mirror'): im=ImageOps.mirror(im)
        im.save('o/_r.png'); sk.cut('_r',f'{n}-c')
        if n in('futbol','kumush','qala','neon','gumbaz','karnay'): toldir(n)
