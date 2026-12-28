from PIL import Image,ImageOps,ImageFilter,ImageEnhance,ImageDraw
import numpy as np
S='/tmp/claude-0/s/129603045325/scratchpad/ai/o/'; O='/home/user/Boshqaruv/taklifnoma/public/img/'
bl=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float)/255
# muqova
d=Image.open(S+'n_door.png').convert('RGB'); W,H=d.size; h=d.crop((0,0,W//2,H)); d.paste(ImageOps.mirror(h),(W//2,0))
d=Image.fromarray((np.asarray(d,float)*[1.05,.985,1.]).clip(0,255).astype('uint8')); ImageEnhance.Contrast(ImageEnhance.Color(d).enhance(1.15)).enhance(1.06).resize((1080,2340),Image.LANCZOS).save(O+'nafis-muqova.webp',quality=80,method=6)
# atlas fon
Image.open(S+'n_s1.png').convert('RGB').filter(ImageFilter.GaussianBlur(1.5)).resize((720,1557)).save(O+'nafis-atlas.webp',quality=70,method=6)
# kapalak: kulrang fon chetdan "suv quyib" olib tashlanadi
k=Image.open(S+'n_k1.png').convert('RGB'); a=np.asarray(k,float); L=a.mean(-1); sat=(a[...,0]-a[...,2])/np.maximum(L,1)*200
free=Image.fromarray(((sat<27)*255).astype('uint8')).filter(ImageFilter.MinFilter(3)); ImageDraw.floodfill(free,(3,3),128)
bg=np.asarray(free.convert('L'))==128
for p in ((764,3),(3,636),(764,636),(384,100),(384,600)):
    if np.asarray(free)[p[1],p[0]]==255: ImageDraw.floodfill(free,p,128)
bg=np.asarray(free)==128
for i in range(34):                                                          # soya: to'q va rangsiz joylar chetdan yeyiladi
    g=np.asarray(Image.fromarray((bg*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)))>0; bg=bg|(g&(sat<52)&(L<178))
bg=np.asarray(Image.fromarray((bg*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)))>0
a=255*(a/255)**.86*np.array([1.03,.985,.99]); al=1-np.asarray(Image.fromarray((bg*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)),float)/255
al=bl(al,.8); c=384; a[:,c:c+380]=a[:,c-380:c][:,::-1]; al[:,c:c+380]=al[:,c-380:c][:,::-1]; al[:,764:]=0; ys,xs=np.where(al>.5); box=(xs.min()-2,ys.min()-2,xs.max()+3,ys.max()+3); print('kapalak',box)
Image.fromarray(np.dstack([a,al*255]).clip(0,255).astype('uint8')).crop(box).resize((520,round(520*(box[3]-box[1])/(box[2]-box[0]))),Image.LANCZOS).save(O+'nafis-kapalak.webp',quality=84,method=6)
# to'r: oq ip shaffof fonda, ko'zguda aks (ulanishi bilinmaydi)
l=np.asarray(Image.open(S+'n_l1.png').convert('RGB'),float)[372:548]; t=l[...,1]
g=np.clip((t-np.percentile(t,18)-14)/62,0,1); f=np.ones(g.shape[0]); f[:14]=np.linspace(0,1,14); f[-6:]=np.linspace(1,0,6); g=g*f[:,None]
g=np.hstack([g,g[:,::-1]]); w=np.ones(g.shape+(3,))*[255,247,244]; w=w*(.86+.14*g[...,None])
Image.fromarray(np.dstack([w,g*255]).astype('uint8')).resize((900,103),Image.LANCZOS).save(O+'nafis-tor.webp',quality=80,method=6)
# sadaf to'g'nog'ich: noldan hisoblanadi
Wd,Hd=440,560; y,x=np.mgrid[0:Hd,0:Wd].astype(float); im=np.zeros((Hd,Wd,3)); A=np.zeros((Hd,Wd))
def put(c,m):
    global im,A; m=m[...,None]; im=im*(1-m)+c*m; A=np.maximum(A,m[...,0])
def dome(cx,cy,rx,ry,base,sh=1.,pw=26):
    u,v=(x-cx)/rx,(y-cy)/ry; r=np.hypot(u,v); z=np.sqrt(np.clip(1-r*r,0,1)); n=(-.45*u-.6*v+.66*z)
    c=np.array(base)*(.52+.52*np.clip(n,0,1))[...,None]; c=c+np.array([255,244,240])*(np.clip(n,0,1)**pw*.9*sh)[...,None]+np.array([60,34,38])*((np.clip(r,0,1)**3)*np.clip(u*.5+v*.7,0,1))[...,None]
    put(np.clip(c,0,255),np.clip((1-r)*min(rx,ry)/1.3,0,1))
cx,cy=Wd/2,Hd/2
def ring(rx,ry,w):
    r=np.hypot((x-cx)/rx,(y-cy)/ry); q=np.arctan2(y-cy,x-cx); c=np.array([205,146,126])*(.78+.34*np.cos(2*(q+2.2))+.14*np.cos(5*q))[...,None]
    put(np.clip(c,40,255),np.clip((1-r)*rx/1.3,0,1))
ring(205,265,0)
th=np.linspace(0,2*np.pi,2000); px,py=183*np.cos(th),243*np.sin(th); s=np.r_[0,np.cumsum(np.hypot(np.diff(px),np.diff(py)))]
n=38
for i in range(n):
    j=np.interp(i*s[-1]/n,s,th); dome(cx+183*np.cos(j),cy+243*np.sin(j),17.2,17.2,[250,226,222])
ring(163,222,0); dome(cx,cy,150,209,[244,212,212],.75,70)
u,v=(x-cx)/150,(y-cy)/209; m=np.clip(1-np.hypot(u,v),0,1)**.5
tint=np.stack([np.sin(3*u+2*v)*9,np.sin(2.4*v-1.7*u+2)*8,np.sin(3.1*u-2*v+4)*12],-1)*m[...,None]; inn=np.hypot(u,v)<1; im=np.where(inn[...,None],im+tint,im)
Image.fromarray(np.dstack([im.clip(0,255),A*255]).astype('uint8')).resize((220,280),Image.LANCZOS).save(O+'nafis-sadaf.webp',quality=88,method=6)
