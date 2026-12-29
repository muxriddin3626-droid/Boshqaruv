# multfilm1-4.py chizgan kadrlardan qatlamlar: fon, qahramon (MODNet bilan kesiladi), kulgan og'iz, yumilgan ko'z
from PIL import Image,ImageOps,ImageFilter,ImageEnhance,ImageDraw
import numpy as np, onnxruntime as ort
S='/tmp/claude-0/s/129603045325/scratchpad/ai/o/mf_'; P='/home/user/Boshqaruv/taklifnoma/public/'; O=P+'img/'
op=lambda n:Image.open(S+n+'.png').convert('RGB'); arr=lambda im:np.asarray(im,float)
net=ort.InferenceSession(P+'ai/modnet.onnx')
def matte(im):
    W,H=im.size; k=512/min(W,H); w,h=[max(32,round(v*k/32)*32) for v in(W,H)]
    x=(arr(im.resize((w,h),Image.LANCZOS))/127.5-1).transpose(2,0,1)[None].astype('float32'); m=net.run(None,{'input':x})[0][0,0]
    return arr(Image.fromarray((m*255).astype('uint8')).resize((W,H),Image.LANCZOS))/255
def save(a,al,n,size,box=None,q=84):
    im=Image.fromarray(np.dstack([a,al*255]).clip(0,255).astype('uint8')); im=im.crop(box) if box else im
    im.resize(size,Image.LANCZOS).save(O+n,quality=q,method=6,alpha_quality=60 if 'chizma' in n else 82); print(n,size,box)
# fondagi odam o'rni atrofdagi ranglar bilan to'ldiriladi
def fill(a,m):
    w=np.clip(1-m*1.3,0,1); w=arr(Image.fromarray((w*255).astype('uint8')).filter(ImageFilter.MinFilter(15)))/255; out=a*w[...,None]; acc=w.copy()
    for r in (6,14,32,70,140,260):
        b=np.dstack([arr(Image.fromarray((out[...,i]).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))) for i in range(3)]); bw=arr(Image.fromarray((acc*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)))/255
        k=((acc<.98)&(bw>.03))[...,None]; est=b/np.maximum(bw,.03)[...,None]; out=np.where(k,out+est*(1-acc[...,None]),out); acc=np.where(k[...,0],1,acc)
    return out
EYES={'yigit':[(241,316,40,30),(379,316,39,30)],'qiz':[(232,481,29,23),(334,481,28,23)]}
MOUTH={'yigit':(186,350,414,484),'qiz':(230,515,340,590)}
for q,base,smile in (('yigit','mr21','ml31'),('qiz','f1','f1s')):
    im=op(base); a=arr(im); m=matte(im); W,H=im.size
    m=np.clip((m-.06)/.9,0,1); Image.fromarray(fill(a,m).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)).resize((720,1560),Image.LANCZOS).save(O+f'mf-{q}-fon.webp',quality=72,method=6)
    save(a,m,f'mf-{q}.webp',(1000,2167))
    x0,y0,x1,y1=MOUTH[q]; yy,xx=np.mgrid[y0:y1,x0:x1]; r=np.maximum(np.abs(xx-(x0+x1)/2)/((x1-x0)/2),np.abs(yy-(y0+y1)/2)/((y1-y0)/2)); al=np.clip((1-r)/.18,0,1)
    save(arr(op(smile))[y0:y1,x0:x1],al,f'mf-{q}-kul.webp',((x1-x0)*2,(y1-y0)*2)); print('  kul %',[round(100*v,3) for v in(x0/W,y0/H,(x1-x0)/W,(y1-y0)/H)])
    E=EYES[q]; bx=(E[0][0]-E[0][2]-12,E[0][1]-E[0][3]-14,E[1][0]+E[1][2]+12,E[1][1]+E[1][3]+14); K=3; w,h=[(bx[i+2]-bx[i]) for i in(0,1)]
    c=np.zeros((h*K,w*K,3)); al=np.zeros((h*K,w*K)); yy,xx=np.mgrid[0:h*K,0:w*K]/K; yy=yy+bx[1]; xx=xx+bx[0]
    for ex,ey,rx,ry in E:
        up=a[int(ey-ry-5):int(ey-ry-1),int(ex-8):int(ex+8)].reshape(-1,3).mean(0); dn=a[int(ey+ry+4):int(ey+ry+8),int(ex-8):int(ex+8)].reshape(-1,3).mean(0)
        u,v=(xx-ex)/rx,(yy-ey)/ry; rr=np.hypot(u,v); t=np.clip((v+1)/2,0,1)[...,None]; col=(up*(1-t)+dn*t)*(1-.10*np.clip(v,0,1)[...,None]-.05*(np.abs(u)[...,None]))
        k=np.clip((1.12-rr)*rx/5,0,1); c=np.where(k[...,None]>0,col,c); al=np.maximum(al,k)
        ly=ey+ry*.42+ry*.42*np.sqrt(np.clip(1-u*u*.92,0,1))-ry*.1; th=1.9*(1-.45*np.abs(u)); ln=np.clip((th-np.abs(yy-ly))/.7,0,1)*(np.abs(u)<1.02)
        c=c*(1-ln[...,None])+np.array([34,18,16])*ln[...,None]; al=np.maximum(al,ln)
    save(c,al,f'mf-{q}-yum.webp',(w*2,h*2)); print('  yum %',[round(100*v,3) for v in(bx[0]/W,bx[1]/H,w/W,h/H)])
op('r3').resize((864,1872),Image.LANCZOS).save(O+'mf-uzuk.webp',quality=76,method=6)
op('b2').resize((864,1872),Image.LANCZOS).save(O+'mf-dasta.webp',quality=76,method=6)
h=ImageEnhance.Color(ImageEnhance.Brightness(op('h1')).enhance(1.32)).enhance(1.25); h.resize((864,1872),Image.LANCZOS).save(O+'mf-yurak.webp',quality=74,method=6)
w=op('w1s'); m=matte(w); m=np.clip((m-.08)/.86,0,1); ys,xs=np.where(m>.3); bx=(xs.min()-2,ys.min()-2,xs.max()+3,ys.max()+3); s=(1000/(bx[3]-bx[1])); save(ImageOps.autocontrast(w,cutoff=.2) and arr(ImageEnhance.Brightness(w).enhance(1.05)),m,'mf-juft.webp',(round((bx[2]-bx[0])*s),1000),bx)
# burchakdagi gullar
g=op('g2'); a=arr(g); bg=np.median(a[:40].reshape(-1,3),0); d=np.abs(a-bg).max(-1); f=Image.fromarray(((d<9)*255).astype('uint8')).filter(ImageFilter.MedianFilter(3))
for p in ((2,2),(765,2),(2,765),(765,765)):
    if f.getpixel(p)==255: ImageDraw.floodfill(f,p,128)
al=1-arr(Image.fromarray(((arr(f)==128)*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1)))/255; ys,xs=np.where(al>.4); save(a,al,'mf-gul.webp',(620,round(620*(ys.max()-ys.min())/(xs.max()-xs.min()))),(xs.min(),ys.min(),xs.max(),ys.max()))
l=arr(op('l2')).min(-1)/250; k=np.clip((1-l-.05)*1.5,0,1); y,x=np.mgrid[0:768,0:768]; k*=np.clip((1-np.hypot((x-384)/384,(y-384)/384))/.5,0,1); save(np.ones((768,768,3))*[176,142,72],k,'mf-chizma.webp',(460,460),q=30)
