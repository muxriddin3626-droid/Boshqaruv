from PIL import Image,ImageOps,ImageFilter,ImageEnhance
import numpy as np
S='/tmp/claude-0/s/129603045325/scratchpad/ai/o/'; O='/home/user/Boshqaruv/taklifnoma/public/img/'
d=Image.open(S+'q_door.png').convert('RGB'); W,H=d.size
h=d.crop((0,0,W//2,H)); d.paste(h,(0,0)); d.paste(ImageOps.mirror(h),(W//2,0))
d=ImageEnhance.Color(d).enhance(.82).resize((1080,2340),Image.LANCZOS); d.save(O+'oqqush-eshik.webp',quality=80,method=6)
b=np.asarray(Image.open(S+'q_b1.png').convert('RGB').crop((0,0,576,300)).resize((720,1560)).filter(ImageFilter.GaussianBlur(30)),float)
n=np.asarray(d.resize((720,1560),Image.LANCZOS).convert('L').filter(ImageFilter.GaussianBlur(1)),float); n=(n-n.mean())/255
w=b*(1+.55*n[...,None]); Image.fromarray(w.clip(0,255).astype('uint8')).save(O+'oqqush-devor.webp',quality=76,method=6)
t=Image.open(S+'q_t1.png').convert('RGB'); a=np.asarray(t,float); y,x=np.mgrid[0:640,0:640]; r=np.hypot(x-320,y-317)
sat=a.max(-1)-a.min(-1); L=a.mean(-1); bg=((sat<26)&(r>228)).astype(float)
al=np.clip((274-r)/2,0,1)*(1-np.asarray(Image.fromarray((bg*255).astype('uint8')).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.2)),float)/255)
Image.fromarray(np.dstack([a,al*255]).astype('uint8')).crop((40,37,600,597)).resize((320,320),Image.LANCZOS).save(O+'oqqush-muhr.webp',quality=84,method=6)
k=Image.open(S+'q_k1.png').convert('L'); k=k.crop((60,20,708,500)); g=np.asarray(k,float); kh,kw=g.shape
yy,xx=np.mgrid[-1:1:kh*1j,-1:1:kw*1j]; A=np.stack([np.ones_like(xx),xx,yy,xx*yy,xx**2,yy**2],-1); e=(np.abs(xx)>.93)|(np.abs(yy)>.9)
c=np.linalg.lstsq(A[e],g[e],rcond=None)[0]; g=g/(A@c); g=np.clip(1-(1-g)*1.25,0,1)          # fon oq bo'ladi
f=np.clip((1-np.maximum(np.abs(xx),np.abs(yy)))/.12,0,1); g=1-(1-g)*f; g=np.clip(g,0,1)[...,None]
col=np.array([112,74,64.]); Image.fromarray((255*g+col*(1-g)).astype('uint8')).resize((480,356),Image.LANCZOS).save(O+'oqqush-tamga.webp',quality=86,method=6)
