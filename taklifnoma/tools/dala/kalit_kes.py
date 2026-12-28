from PIL import Image,ImageOps,ImageFilter,ImageEnhance,ImageDraw
import numpy as np
S='/tmp/claude-0/s/129603045325/scratchpad/ai/o/'; O='/home/user/Boshqaruv/taklifnoma/public/img/'
op=lambda n:Image.open(S+f'k_{n}.png').convert('RGB')
arr=lambda im:np.asarray(im,float)
def out(a,al,n,w,q=84,box=None):
    im=Image.fromarray(np.dstack([a,al*255]).clip(0,255).astype('uint8'))
    if box is None: ys,xs=np.where(al>.06); box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    im=im.crop(tuple(int(v) for v in box)); im=im.resize((w,round(w*im.height/im.width)),Image.LANCZOS); im.save(O+n,quality=q,method=6,alpha_quality=60); print(n,im.size,box)
# kulrang fondan tilla: rangiga qarab ajratiladi (ichki teshiklar ham ochiladi)
def gold(im,lo=16,hi=40):
    a=arr(im); L=a.mean(-1); s=(a[...,0]-a[...,2])
    al=np.clip((s-lo)/(hi-lo),0,1); dark=np.clip((112-L)/40,0,1); al=np.maximum(al,dark)
    al=arr(Image.fromarray((al*255).astype('uint8')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.6)))/255
    return a,al
# qulf lavhasi: chap yarmi ko'zguda, o'rtasi silliq oval
a,al=gold(op('l1')); c=322; w=c
a=np.concatenate([a[:,:c],a[:,:c][:,::-1]],1); al=np.concatenate([al[:,:c],al[:,:c][:,::-1]],1)
y,x=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(float); cy=430
al[np.hypot((x-c)/150,(y-cy)/300)<1]=1
r=np.hypot((x-c)/86,(y-cy)/178); g=np.array([214,168,92.])*(.92+.16*np.sin((x-c)/60+.6)*np.cos((y-cy)/170)-.18*((y-cy)/178)*.5)[...,None]
g+=np.random.default_rng(1).normal(0,1,(a.shape[0],1))[...,None]*3                    # silliqlangan metall chiziqlari
ang=np.arctan2(y-cy,x-c); rim=np.array([205,158,84.])*(1+.42*np.cos(ang+2.2))[...,None]
m=np.clip((1.0-r)*60,0,1)[...,None]; m2=np.clip((.90-r)*60,0,1)[...,None]; a=a*(1-m)+rim*m; a=a*(1-m2)+g*m2
a=255*(np.clip(a,0,255)/255)**.8*np.array([1.05,1.,.9])
ys,xs=np.where(al>.06); b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1); print('teshik y',(cy-b[1])/(b[3]-b[1])); out(a,al,'kalit-qulf.webp',420,86,b)
# kalit: uchi chapga qaraydi
a,al=gold(ImageOps.mirror(op('k1')),20,44); a=255*(a/255)**.8*np.array([1.06,1.,.88]); ys,xs=np.where(al>.3); b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1); 
sh=al[:, (b[0]+b[2])//2]; print("o'q y",(np.where(sh>.5)[0].mean()-b[1])/(b[3]-b[1])); out(a,al,'kalit-kalit.webp',640,86,b)
# akvarellar: oq rang shaffofga aylanadi
def wash(im,wh,k=1.,mir=0,lift=0.):
    a=arr(im)/np.array(wh); a=np.clip(a,0,1)
    if mir: a=np.concatenate([a[:,:mir],a[:,:mir][:,::-1]],1)
    a=1-(1-a)*k; al=1-a.min(-1); al=np.clip((al-.035)/.965,0,1)*(1-lift); col=np.where(al[...,None]>.004,1-(1-a)/np.maximum(1-a.min(-1),1e-3)[...,None],1)
    return col*255,al
c1=op('c1'); w=np.median(arr(c1)[60:300,20:200].reshape(-1,3),0); a,al=wash(c1,w,1.0,418); out(a,al,'kalit-qandil.webp',760,82)
g1=op('g1'); w=np.median(arr(g1)[400:500].reshape(-1,3),0); a,al=wash(g1,w,1.0,524); al[np.mgrid[0:512,0:1048][0]>470]=0; ys,xs=np.where(al>.06); out(a,al,'kalit-marjon.webp',900,80,(0,ys.min(),1048,ys.max()+1))
ar=ImageEnhance.Color(op('a1')).enhance(.9); a=np.clip(arr(ar)/250,0,1); y=np.mgrid[0:1216,0:640][0]; k=.62*np.clip((1216-y)/150,0,1)[...,None]
Image.fromarray(((1-(1-a)*k)*[251,248,243]).clip(0,255).astype('uint8')).resize((900,1710),Image.LANCZOS).save(O+'kalit-ravoq.webp',quality=76,method=6)
v=op('v1'); a=arr(ImageEnhance.Color(v).enhance(.62)); a=255-(255-a)*.86; y,x=np.mgrid[0:640,0:896]; m=np.clip((1-np.hypot((x-448)/440,(y-330)/312))/.2,0,1); out(a,m*m*(3-2*m),'kalit-uy.webp',720,80,(0,0,896,640))
o=op('o2'); a,al=wash(ImageEnhance.Color(o).enhance(.86),[250,250,249],1.); out(a,al,'kalit-liboslar.webp',860,84)
