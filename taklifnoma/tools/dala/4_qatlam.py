from PIL import Image,ImageFilter
import numpy as np
S='/tmp/claude-0/s/129603045325/scratchpad/'; O='/home/user/Boshqaruv/taklifnoma/public/img/'
cr=lambda n:Image.open(S+f'ai/o/{n}.png').convert('RGB').crop((4,14,1084,2354))
J,B=cr('juft'),cr('bosh'); H,W=2340,1080
# osmon/tog' chegarasi: har ustunda birinchi keskin o'zgarish
g=np.asarray(B.filter(ImageFilter.GaussianBlur(1.6)),float); d=np.abs(g[6:]-g[:-6]).sum(-1); 
top=np.array([900+np.argmax(d[900:1300,x]>20) for x in range(W)])
from collections import deque
top=np.array([np.median(top[max(0,x-4):x+5]) for x in range(W)])+3
print(top[::60])
y=np.arange(H)[:,None]; al=np.clip((y-top[None])/2.5+.5,0,1)
def rgba(im,a): return Image.fromarray(np.dstack([np.asarray(im),(a*255).astype('uint8')]))
# oldingi boshoqlar: qirrasi boshoq shaklida
L=np.asarray(B.convert('L'),float); lo=np.asarray(B.convert('L').filter(ImageFilter.GaussianBlur(26)),float)
hp=np.asarray(Image.fromarray(((L-lo)*2+128).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)),float)/128-1
ol=np.clip(((y-1770)/150+hp*1.1)*2.2,0,1)*np.clip((y-1640)/60,0,1)
J.save(O+'wow-tolinoy-1.webp',quality=74,method=6); B.save(O+'tolinoy-bosh.webp',quality=74,method=6)
rgba(J,al).save(O+'oy-old.webp',quality=74,method=6); rgba(B,al).save(O+'oy-old-bosh.webp',quality=74,method=6)
rgba(B.crop((0,1600,W,H)),ol[1600:]).save(O+'boshoq-old.webp',quality=74,method=6)
import os
for k,im in (('tc',J),('tb',B)):
    os.makedirs(S+'f/'+k,exist_ok=True); bg=im.resize((540,1170),Image.LANCZOS); lut=[int(255*(i/255)**.8193+.5) for i in range(256)]
    for i in range(60):
        f=Image.open(f'{S}f/konvertoy/{i:03d}.png').convert('RGBA'); b=bg.copy(); b.paste(f.convert('RGB').point(lut*3),(0,0),f.getchannel('A')); b.save(f'{S}f/{k}/{i:03d}.png')
