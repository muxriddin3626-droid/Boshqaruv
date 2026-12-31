# Muzqaymoq sharlarini idishidan ajratish va shisha idishni shaffof qilish
import sys,numpy as np
from PIL import Image,ImageFilter,ImageDraw
O='/home/user/Boshqaruv/taklifnoma/public/img/'
def shar(n,box):  # box: nisbiy chap, tep, o'ng, past
    a=Image.open(f'{O}tb-muzqaymoq-{n}.webp').convert('RGBA'); w,h=a.size; a=a.crop([round(v*(w if i%2==0 else h)) for i,v in enumerate(box)]); w,h=a.size
    m=Image.new('L',(w*2,h*2)); d=ImageDraw.Draw(m); r=np.random.default_rng(n); t=np.linspace(0,6.283,60,endpoint=False)
    d.polygon([(w+w*.985*np.cos(x)*(1+(r.uniform(-.012,.02) if np.sin(x)>.2 else 0)),h+h*.985*np.sin(x)*(1+(r.uniform(-.03,.02) if np.sin(x)>.4 else 0))) for x in t],fill=255); m=m.resize((w,h),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))
    A=np.asarray(a,np.float32).copy(); y=np.linspace(0,1,h)[:,None]; A[...,:3]*=(1-.28*np.clip((y-.6)/.4,0,1))[...,None]; A[...,3]=np.minimum(A[...,3],np.asarray(m)); Image.fromarray(A.astype('uint8')).save(f'{O}tb-muzqaymoq-{n}.webp',quality=86,method=6)
shar(2,(.075,0,.86,.485)); shar(3,(.05,0,.95,.565)); shar(4,(.08,.07,.90,.90))
j=Image.open(O+'tb-chiroq-1.webp').convert('RGBA'); A=np.asarray(j,np.float32).copy(); h,w=A.shape[:2]
g=A[...,:3].mean(-1); s=np.asarray(Image.fromarray(g.astype('uint8')).filter(ImageFilter.GaussianBlur(12)),np.float32); k=np.clip(np.abs(g-s)/26+np.clip((g-205)/40,0,1),0,1)
A[...,3]*=np.clip(.32+.68*k,0,1); Image.fromarray(A.astype('uint8')).save(O+'tb-chiroq-1.webp',quality=86,method=6)
from PIL import Image,ImageFilter,ImageDraw,ImageOps
sys.argv=['x','c']; import sehr_kes as sk
O='/home/user/Boshqaruv/taklifnoma/public/img/'
def alfa(im): 
    m=np.asarray(sk.mask(im).filter(ImageFilter.MinFilter(3)),np.float32)/255; return np.clip((m-.08)/.86,0,1)*255
def saq(im,A,n,s):
    im=im.convert('RGBA'); im.putalpha(Image.fromarray(A.astype('uint8'))); im=im.crop(im.getchannel('A').point(lambda v:255*(v>20)).getbbox()); im.thumbnail((s,s),Image.LANCZOS); im.save(f'{O}tb-{n}.webp',quality=85,method=6); return im
o=Image.open('o4/oqqush_8.png').convert('RGB'); A=alfa(o); h=A.shape[0]; y=int(h*.838); A[y:]=0; A[y-6:y]*=np.linspace(1,0,6)[:,None]; saq(ImageOps.mirror(o),A[:,::-1],'oqqush-1',620)
q=Image.open('o4/quyosh_7.png').convert('RGB'); saq(q,alfa(q),'quyosh-1',900)
b=Image.open('o4/qayiq_7.png').convert('RGB'); A=alfa(b); k=b.width/300
P=Image.new('L',(b.width*2,b.height*2)); ImageDraw.Draw(P).polygon([(x*k*2,y*k*2) for x,y in [(0,0),(300,0),(300,68),(285,131),(262,129),(200,121),(140,112),(95,101),(60,90),(36,81),(28,74),(8,40)]],fill=255); A=np.minimum(A,np.asarray(P.resize(b.size,Image.LANCZOS),np.float32)); B=b.convert('RGBA'); B.putalpha(Image.fromarray(A.astype('uint8')))
# atirgul va fonus birinchi rasmdan
f=Image.open('o4/qayiq_1.png').convert('RGB'); Fa=alfa(f); F=f.convert('RGBA'); F.putalpha(Image.fromarray(Fa.astype('uint8'))); F=F.crop(F.getbbox()); F.save('f.png'); B.save('bt.png'); print(F.size,B.size)
k=768/420; T=lambda P:[((x-436)*k,(y-92)*k) for x,y in P]
H=Image.new('L',B.size); ImageDraw.Draw(H).polygon(T([(445,152),(480,166),(520,176),(570,184),(640,188),(720,190),(790,190),(856,187),(856,290),(445,290)]),fill=255)
N=B.copy(); N.putalpha(Image.fromarray(np.minimum(np.asarray(H),np.asarray(B.getchannel('A')))))
D=ImageDraw; M=Image.new('L',F.size); s=F.width/424; ImageDraw.Draw(M).polygon([(x*s,(y-56)*s) for x,y in [(25,50),(210,50),(424,50),(410,235),(424,360),(130,365),(85,300),(42,296),(38,150),(28,140)]],fill=255); F.putalpha(Image.fromarray(np.minimum(np.asarray(M),np.asarray(F.getchannel('A')))))
f2=F.resize((int(F.width*.60),int(F.height*.60)),Image.LANCZOS); C=Image.new('RGBA',(768,640)); C.alpha_composite(B,(0,190)); C.alpha_composite(f2,(215,148)); C.alpha_composite(N,(0,190))
C=C.rotate(6.5,Image.BICUBIC,expand=True); C=C.crop(C.getchannel('A').point(lambda v:255*(v>20)).getbbox()); C.thumbnail((720,720),Image.LANCZOS); C.save(O+'tb-qayiq-1.webp',quality=86,method=6); C.save('g1.png'); print(C.size)
# Oqqush fonidagi mayda qora dog'ni yopish
f=Image.open(O+'tb-oqqush-fon.webp').convert('RGB'); w,h=f.size; r=(int(w*.17),int(h*.712),int(w*.37),int(h*.782)); p=f.crop((r[0]+int(w*.25),r[1],r[2]+int(w*.25),r[3])); m=Image.new('L',p.size); ImageDraw.Draw(m).ellipse((12,12,p.width-12,p.height-12),fill=255); f.paste(p,r[:2],m.filter(ImageFilter.GaussianBlur(9))); f.save(O+'tb-oqqush-fon.webp',quality=76,method=6)
