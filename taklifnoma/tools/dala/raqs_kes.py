# «Raqs» qatlamlari: sahna (yorug' halqa va yulduzlar qo'shiladi), parda, qora atlas, raqsdagi juftlik
from PIL import Image,ImageFilter,ImageDraw,ImageEnhance
import numpy as np, sys
S=sys.argv[1]+'/'; O=sys.argv[2]+'/'; W,H=640,1384; UP=78
im=Image.open(S+'r_t1.png').convert('RGB'); a=np.asarray(im,float)/255; a=np.vstack([a[UP:],np.repeat(a[-1:],UP,0)*np.linspace(1,0,UP)[:,None,None]])
yy,xx=np.mgrid[0:H,0:W]; L=a.mean(-1,keepdims=True); a=.45*a+.55*L*np.array([1.55,.62,.66])   # hammasi to'q qizil yorug'likda
a*=(1-.55*np.clip(1-yy/520,0,1))[...,None]; a*=(1-.45*np.clip(np.abs(xx-320)/320,0,1)**3)[...,None]
g=np.zeros((H,W)); r=np.random.default_rng(4)
for _ in range(420):
    x,y=r.integers(0,W),int(r.random()**1.3*900); g[y,x]=r.random()**2
st=np.asarray(Image.fromarray((g*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)),float)/255*2.6; a+=st[...,None]*np.array([1,.82,.8])
d=Image.new('L',(W*2,H*2)); cx,cy=323,1206-UP; ImageDraw.Draw(d).ellipse(((cx-238)*2,(cy-28)*2,(cx+238)*2,(cy+30)*2),outline=255,width=5); d=d.resize((W,H),Image.LANCZOS)
f=lambda s:np.asarray(d.filter(ImageFilter.GaussianBlur(s)),float)/255
a+=(f(.7)*1.0+f(6)*2.2+f(22)*2.6)[...,None]*np.array([1,.74,.68]); a+=(np.exp(-(((xx-cx)/210)**2+((yy-cy)/30)**2))*.34)[...,None]*np.array([1,.7,.66])
Image.fromarray((a.clip(0,1)*255).astype('uint8')).resize((900,1946),Image.LANCZOS).save(O+'raqs-sahna.webp',quality=80,method=6)
p=np.asarray(Image.open(S+'r_p1.png').convert('RGB'),float)/255; l=p.mean(-1,keepdims=True); p=p*np.array([.95,.5,.52])*(.62+.9*l); p*=(1-.35*np.clip(1-yy/300,0,1))[...,None]
Image.fromarray((p.clip(0,1)*255).astype('uint8')).resize((900,1946),Image.LANCZOS).save(O+'raqs-parda.webp',quality=78,method=6)
b=np.asarray(Image.open(S+'r_b1.png').convert('RGB'),float)/255; l=b.mean(-1,keepdims=True); b=(.5*b+.5*l*np.array([1.5,.5,.55]))*.62; b=Image.fromarray((b.clip(0,1)*255).astype('uint8')).resize((600,1298),Image.LANCZOS); b=np.asarray(b); Image.fromarray(np.vstack([b,b[::-1]])).save(O+'raqs-atlas.webp',quality=74,method=6)
k=Image.open(S+'r_kes.webp').convert('RGBA'); k=k.crop(k.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox()); q=np.asarray(k,float); c=q[...,:3]/255; h=np.linspace(0,1,k.height)[:,None,None]
l=c.mean(-1,keepdims=True); c=.62*c+.38*l*np.array([1.2,.86,.84]); c*=(.8+.24*h); q[...,:3]=c.clip(0,1)*255; k=Image.fromarray(q.astype('uint8')); k.save(O+'raqs-juft.webp',quality=84,method=6); print(k.size)
