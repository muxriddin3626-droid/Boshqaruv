# "Oq naqsh": kesilgan bo'laklarni yakunlash, manzara, friz va yon naqsh
import os,numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/img/')
S=lambda n: Image.open(f'o2/g_{n}.png').convert('RGB')
def gray(im,lo,hi):
    v=np.clip((np.asarray(im.convert('L'),np.float32)-lo)/(hi-lo),0,1); q=np.array([112,104,98],np.float32); o=np.array([255,253,248],np.float32)
    return Image.fromarray((q+(o-q)*v[...,None]).astype('uint8'))
sv=lambda im,n,q=84: (im.save(f'{O}gips-{n}.webp',quality=q,method=6),print(n,im.size,os.path.getsize(f'{O}gips-{n}.webp')//1024,'KB'))
r=Image.open(O+'gips-ramka.webp').convert('RGBA'); w,h=r.size; k=Image.new('L',(w*4,h*4),255); ImageDraw.Draw(k).ellipse((106*4,104*4,524*4,528*4),fill=0)
A=np.minimum(np.asarray(r.getchannel('A')),np.asarray(k.resize((w,h),Image.LANCZOS))); r.putalpha(Image.fromarray(A)); sv(r,'ramka')
r=Image.open(O+'gips-rom.webp').convert('RGBA'); sv(r.crop((0,0,r.width,750)),'rom')
g=Image.open(O+'gips-gul.webp').convert('RGBA').crop((0,0,419,690)); f=Image.new('L',g.size,255); f.paste(Image.linear_gradient('L').rotate(180).resize((419,90)),(0,600)); g.putalpha(Image.fromarray((np.asarray(g.getchannel('A'),np.float32)*np.asarray(f)/255).astype('uint8'))); sv(g,'gul')
z=S('friz'); a=np.asarray(z.convert('L'),np.float32); print('friz',z.size)
z=gray(z,60,215); m=Image.new('RGB',(z.width*2,z.height)); m.paste(z,(0,0)); m.paste(z.transpose(Image.FLIP_LEFT_RIGHT),(z.width,0)); sv(m.resize((1100,round(1100*z.height/z.width/2)),Image.LANCZOS),'friz',80)
y=gray(S('yon').crop((22,20,424,1200)),60,225); sv(y.resize((300,880),Image.LANCZOS),'yon',74)
s=S('sahna'); s=ImageEnhance.Color(s).enhance(.72); W,H=s.size; D=250 # osmonga joy
sky=np.asarray(s.crop((190,0,390,50)).resize((1,1),Image.BOX)).reshape(3).astype(float); print('osmon',sky)
a=np.asarray(s,np.float32); a=255-(255-a)*.80; a=a*np.array([1.0,.985,.955]); s=Image.fromarray(a.clip(0,255).astype('uint8'))
# daraxt uchlari tekis kesilmasligi uchun yuqori chet ko'zgu bilan davom etib, osmonga singiydi
n=Image.new('RGB',(W,H+D),(243,240,231)); n.paste(s,(0,D)); top=s.crop((0,0,W,D)).transpose(Image.FLIP_TOP_BOTTOM); n.paste(top,(0,0))
b=np.asarray(n,np.float32); yy=np.arange(H+D)[:,None,None]; t=np.clip((yy-D*.55)/(D*1.0),0,1); t=t*t*(3-2*t); osm=np.array([244,241,233],np.float32)
b=osm+(b-osm)*t; n=Image.fromarray(b.astype('uint8')).crop((0,0,W,H)); n.save('o/_g.png')
sv(n.resize((900,1950),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.5,60,2)),'sahna',76)
