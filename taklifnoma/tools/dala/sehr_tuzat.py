# Sehrli dizaynlar: ortiqcha shar va yozuvni o'chiradi, tovus patini ajratadi
import numpy as np
from PIL import Image, ImageFilter
OUT='/home/user/Boshqaruv/taklifnoma/public/img/'
def fill(a,x0,y0,x1,y1,f=14):                      # qatorma-qator chapdan o'ngga silliq to'ldirish
    b=a.copy(); w=x1-x0; t=np.linspace(0,1,w)[None,:,None]
    soft=np.asarray(Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(7)),np.float32)
    L=soft[y0:y1,max(0,x0-6):x0-1].mean(1)[:,None] if x0>6 else soft[y0:y1,x1+1:x1+6].mean(1)[:,None]
    R=soft[y0:y1,x1+1:x1+6].mean(1)[:,None] if x1<a.shape[1]-6 else L
    p=L*(1-t)+R*t+np.random.default_rng(1).normal(0,2.2,(y1-y0,w,1))
    m=np.zeros(a.shape[:2],'uint8'); m[y0+f:y1-f,x0+f if x0>6 else 0:x1-f if x1<a.shape[1]-6 else a.shape[1]]=255
    m=np.asarray(Image.fromarray(m).filter(ImageFilter.GaussianBlur(f*.45)),np.float32)[y0:y1,x0:x1,None]/255
    b[y0:y1,x0:x1]=a[y0:y1,x0:x1]*(1-m)+p*m; return b
def rd(n): return np.asarray(Image.open(f'o/{n}.png').convert('RGB'),np.float32)
def sv(a,n):
    im=Image.fromarray(a.clip(0,255).astype('uint8')); im.resize((864,1872),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,60,2)).save(f'{OUT}sz-{n}.webp',quality=80,method=6)
a=rd('shar_d')
for b in ((195,75,520,460),(120,165,195,245)): a=fill(a,*b)
sv(a,'shar-b')
a=rd('anor_b')
# yozuv o'rniga pastdagi toza devor bo'lagi qo'yiladi
src=a[855:1055,185:425].copy(); y0,x0=570,185
hi=src-np.asarray(Image.fromarray(src.astype('uint8')).filter(ImageFilter.GaussianBlur(20)),np.float32)
c=fill(a,195,560,425,850,10); a=c; a[575:775,185:425]+=hi*.0
sv(a,'anor-b')
# pat: oq fon shaffof bo'ladi, qorong'i tolalar zumrad-oltin tusga kiradi
a=rd('tovus_e'); g=a.min(2); al=np.clip((226-g)/120,0,1)**.8
h,w=g.shape; lum=a.mean(2,keepdims=True)/255; sat=((a.max(2)-a.min(2))/255)[...,None]
yy=np.linspace(0,1,h)[:,None,None]; xx=np.abs(np.arange(w)-w*.5)[None,:,None]/(w*.36)
tint=np.array([214,170,84.])*np.clip(xx,0,1)+np.array([22,150,118.])*(1-np.clip(xx,0,1)); tint=tint*(.75+.5*lum)
k=np.clip(1-sat*3.2,0,1)*np.clip((yy-.02)*30,0,1); col=a*1.25*(1-k)+tint*k
im=Image.fromarray(np.dstack([col.clip(0,255),al*255]).astype('uint8'),'RGBA'); im=im.crop(im.getchannel('A').point(lambda v:255*(v>60)).getbbox())
im.thumbnail((520,1000),Image.LANCZOS); im.save(OUT+'sz-tovus-a.webp',quality=84,method=6); print(im.size)
# royal: devorning tekis joyi cho'ziladi, ismlarga joy ochiladi
im=Image.open('o/royal_b.png').convert('RGB'); add=236
n=Image.new('RGB',(576,1248)); n.paste(im.crop((0,0,576,95)),(0,0)); n.paste(im.crop((0,95,576,185)).resize((576,90+add),Image.BICUBIC),(0,95)); n.paste(im.crop((0,185,576,1248-add)),(0,185+add))
sv(np.asarray(n,np.float32),'royal-b')
# vitraj: polga rangli oyna nuri tushadi
a=rd('vitraj_b'); g=Image.open('o/vitraj_a.png').convert('RGB').resize((250,560),Image.LANCZOS).filter(ImageFilter.GaussianBlur(9))
L=Image.new('RGB',(576,1248)); M=Image.new('L',(576,1248))
for x,s in ((30,-.32),(300,.32)):
    t=Image.new('RGB',(576,1248)); t.paste(g,(163,690)); k=Image.new('L',(576,1248)); k.paste(150,(175,700,401,1240))
    o=(1,-s,s*760+(163-x),0,1,0); t=t.transform(t.size,Image.AFFINE,o,Image.BICUBIC); k=k.transform(k.size,Image.AFFINE,o,Image.BICUBIC).filter(ImageFilter.GaussianBlur(16)); L.paste(t,(0,0),k.point(lambda v:255*(v>2))); M.paste(k,(0,0),k.point(lambda v:255*(v>2)))
l=np.asarray(L,np.float32); l=l/np.maximum(l.max(2,keepdims=True),40); m=np.asarray(M,np.float32)[...,None]/255; y=np.arange(1248)[:,None,None]; m=m*np.clip((y-690)/90,0,1)*.62
sv(a*(1-m+m*(l*.75+.32)),'vitraj-b')
# galaktika: ikki oltin uzuk yulduz changidan
R=np.random.default_rng(4); N=640; Y,X=np.mgrid[0:N,0:N]; acc=np.zeros((N,N,3))
for cx,cy,r,tilt in ((245,350,170,.25),(395,300,170,-.3)):
    dx,dy=X-cx,Y-cy; u=dx*np.cos(tilt)+dy*np.sin(tilt); v=-dx*np.sin(tilt)+dy*np.cos(tilt); d=np.hypot(u,v*1.08)-r; an=np.arctan2(v,u)
    sh=.55+.45*np.cos(an*2-1.1)**2
    acc+=(np.exp(-(d/6.5)**2)*sh)[...,None]*[255,205,110]+(np.exp(-((d+3)/2.)**2)*sh)[...,None]*[190,190,170]+(np.exp(-np.abs(d)/20)*.3)[...,None]*[240,170,70]
    dots=np.zeros((N,N)); A=R.uniform(0,6.28,1500); q=r+R.normal(0,13,1500)
    px=(cx+np.cos(A+tilt)*q).astype(int); py=(cy+np.sin(A+tilt)*q/1.08).astype(int); ok=(px>1)&(px<N-2)&(py>1)&(py<N-2); dots[py[ok],px[ok]]=R.uniform(.2,1,ok.sum())
    dots=np.asarray(Image.fromarray((dots*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)),np.float32)/255*3.4; acc+=dots[...,None]*[255,232,180]
al=np.clip(acc.max(2),0,255); col=acc/np.maximum(acc.max(2),1)[...,None]*255
Image.fromarray(np.dstack([col.clip(0,255),al]).astype('uint8'),'RGBA').save(OUT+'sz-galaktika-c.webp',quality=86,method=6)
# kesilgan bezaklarni tozalash
from scipy import ndimage as nd
def op(n): return Image.open(f'{OUT}sz-{n}-c.webp').convert('RGBA')
def one(im):                                        # faqat eng katta yaxlit bo'lak qoladi
    a=np.array(im); lb,_=nd.label(a[...,3]>40); c=np.bincount(lb.ravel()); c[0]=0; keep=nd.binary_dilation(lb==c.argmax(),iterations=2); a[...,3]=a[...,3]*keep; im=Image.fromarray(a); return im.crop(im.getchannel('A').getbbox())
def ell(im,cx,cy,rx,ry):
    h,w=im.size[1],im.size[0]; Y,X=np.mgrid[0:h,0:w]; d=np.hypot((X-cx)/rx,(Y-cy)/ry); a=np.array(im); a[...,3]=a[...,3]*np.clip((1-d)*rx*.8,0,1); im=Image.fromarray(a); return im.crop(im.getchannel('A').getbbox())
def put(im,n): im.save(f'{OUT}sz-{n}-c.webp',quality=84,method=6); print(n,im.size)
if op('lavanda').width>540: put(one(op('lavanda')),'lavanda')
q=Image.open('o/vitraj_c.png').convert('RGBA'); put(ell(q,383,387,372,372).resize((560,560),Image.LANCZOS),'vitraj')
q=Image.open('o/qor_c.png').convert('RGB'); a=np.asarray(q,np.float32); bg=nd.gaussian_filter(a.min(2),2); al=np.clip((a.max(2)-46)/46,0,1); al=nd.grey_closing(al,5); q=q.convert('RGBA'); q.putalpha(Image.fromarray((al*255).astype('uint8'))); q=one(q); q.thumbnail((560,560)); put(q,'qorshar')
q=Image.open(OUT+'sz-anor-c.webp').convert('RGBA')
if q.size==(560,560):
    Y,X=np.mgrid[0:560,0:560]; e=np.clip((1-np.hypot((X-250)/135,(Y-207)/131))*110,0,1); t=((np.abs(X-250)<56)&(Y<120)&(Y>20)); a=np.array(q); a[...,3]=a[...,3]*np.maximum(e,t); put(one(Image.fromarray(a)),'anor')
