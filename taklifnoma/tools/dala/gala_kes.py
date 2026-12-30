# Gala dizaynlari: bo'laklarni kesish. python qoy_h.py id[:qism,qism] ...
import sys,os,numpy as np
from PIL import Image,ImageFilter,ImageDraw
_a=sys.argv; sys.argv=['x','c']; import sehr_kes as sk; sys.argv=_a
import json
H=json.load(open('gala_teshik.json')) if os.path.exists('gala_teshik.json') else {}
def kes(k,p,size):
    im=Image.open(f'o2/h_{k}_{p}.png').convert('RGB'); m=np.asarray(sk.mask(im).filter(ImageFilter.MinFilter(3)),np.float32)/255; m=np.clip((m-.08)/.86,0,1)
    w,h=im.size
    q=H.get(f'{k}_{p}')
    if f'{k}_{p}'=='ulugbek_ramka': # tashqi halqa chetga chiqib ketgan, ichkisi olinadi
        t=Image.new('L',(w*2,h*2),0); ImageDraw.Draw(t).ellipse([.128*w*2,.17*h*2,.852*w*2,.89*h*2],fill=255); m=np.asarray(t.resize((w,h),Image.LANCZOS),np.float32)/255
    if q=='yoq': # yaxlit: likobcha, kashta gardishi
        t=Image.new('L',(w*2,h*2),0); e=(.09,.095,.91,.9) if k=='chinni' else (.08,.105,.93,.935); ImageDraw.Draw(t).ellipse([e[0]*w*2,e[1]*h*2,e[2]*w*2,e[3]*h*2],fill=255); m=np.maximum(m,np.asarray(t.resize((w,h),Image.LANCZOS),np.float32)/255)
    if f'{k}_{p}'=='xiva_gul':
        t=Image.new('L',(w*2,h*2),0); ImageDraw.Draw(t).ellipse([.092*w*2,.085*h*2,.93*w*2,.915*h*2],fill=255); m=np.asarray(t.resize((w,h),Image.LANCZOS),np.float32)/255
    if p in('ramka','ark') and q!='yoq':
        if q and q[0]=='e': # ellips: x0,y0,x1,y1 (0..1)
            t=Image.new('L',(w*2,h*2),0); ImageDraw.Draw(t).ellipse([q[1]*w*2,q[2]*h*2,q[3]*w*2,q[4]*h*2],fill=255); t=t.resize((w,h),Image.LANCZOS)
        elif q and q[0]=='a': # ark: x0,ytop,x1,ybottom
            x0,y0,x1,y1=q[1]*w*2,q[2]*h*2,q[3]*w*2,q[4]*h*2; r=(x1-x0)/2; t=Image.new('L',(w*2,h*2),0); d=ImageDraw.Draw(t); d.ellipse([x0,y0,x1,y0+2*r],fill=255); d.rectangle([x0,y0+r,x1,y1],fill=255); t=t.resize((w,h),Image.LANCZOS)
        else: # o'rtadagi bir tekis fon
            z=im.filter(ImageFilter.MedianFilter(5)); c=(w//2,h//2 if p=='ramka' else int(h*.6)); ImageDraw.floodfill(z,c,(255,0,255),thresh=(q or 26)); a=np.asarray(z).astype(int)
            t=Image.fromarray((((a[...,0]==255)&(a[...,1]==0)&(a[...,2]==255))*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.2))
            print('  teshik',k,p,round(np.asarray(t).mean()/255,3))
        m=np.minimum(m,1-np.asarray(t,np.float32)/255)
    A=Image.fromarray((m*255).astype('uint8')); im=im.convert('RGBA'); im.putalpha(A); b=A.point(lambda v:255*(v>20)).getbbox(); im=im.crop(b); im.thumbnail((size,size),Image.LANCZOS)
    im.save(f'{sk.OUT}gl-{k}-{p}.webp',quality=82,method=6); print(k,p,im.size,flush=True)
    if p=='ark': # suratning ark ichidagi o'rni (foizda)
        g=np.asarray(t); g=g*(m*0+1); x0,y0,x1,y1=b; o=g[y0:y1,x0:x1]>128; c=o[:, (x1-x0)//2]; ys=np.where(c)[0]; r=o[(ys[0]+ys[-1])//2]; xs=np.where(r)[0]
        I=json.load(open('gala_ich.json')) if os.path.exists('gala_ich.json') else {}; I[k]=[round(100*v,1) for v in(ys[0]/(y1-y0),1-xs[-1]/(x1-x0),1-ys[-1]/(y1-y0),xs[0]/(x1-x0),(x1-x0)/(y1-y0)/100)]; json.dump(I,open('gala_ich.json','w')); print('  ich',I[k])
def tekis(k,p):
    im=Image.open(f'o2/h_{k}_{p}.png').convert('RGB')
    if p=='sahna': im=im.resize((864,1872),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,60,2)); q=76
    elif p=='devor': im=im.resize((640,1360),Image.LANCZOS); q=70
    else: # friz: yuqori-pastdagi bo'sh joy kesiladi, ko'zgu bilan takrorlanadi
        a=np.asarray(im.convert('L'),np.float32); f=a.std(1); ok=np.where(f>f.max()*.42)[0]; y0,y1=ok[0],ok[-1]+1; im=im.crop((0,y0,im.width,y1)); h=130; w=round(im.width*h/im.height); im=im.resize((w,h),Image.LANCZOS); n=Image.new('RGB',(w*2,h)); n.paste(im,(0,0)); n.paste(im.transpose(Image.FLIP_LEFT_RIGHT),(w,0)); im=n; q=76; print(k,'friz',y0,y1)
    im.save(f'{sk.OUT}gl-{k}-{p}.webp',quality=q,method=6)
for a in _a[1:]:
    k,_,ps=a.partition(':')
    if k.startswith('juft'):
        im=Image.open(f'o2/h_{k}.png').convert('RGB'); m=np.asarray(sk.mask(im).filter(ImageFilter.MinFilter(3)),np.float32)/255; m=np.clip((m-.08)/.86,0,1); A=Image.fromarray((m*255).astype('uint8')); im=im.convert('RGBA'); im.putalpha(A); im=im.crop(A.point(lambda v:255*(v>20)).getbbox()); im.thumbnail((760,760),Image.LANCZOS); im.save(f'{sk.OUT}gl-{k}.webp',quality=84,method=6); print(k,im.size); continue
    for p in (ps.split(',') if ps else ['sahna','devor','friz','ramka','ark','gul']): (tekis(k,p) if p in('sahna','devor','friz') else kes(k,p,{'ramka':640,'ark':640,'gul':460}[p]))
