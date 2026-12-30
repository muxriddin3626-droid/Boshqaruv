# O'nta manzarali konvert rasmlari. python qoy_t.py id ...   (o3/<eski nom>_<qism>.png -> so-<id>-<qism>.webp)
import sys,colorsys,numpy as np
from PIL import Image,ImageFilter,ImageDraw,ImageEnhance
_a=sys.argv; sys.argv=['x','c']; import sehr_kes as sk; sys.argv=_a
O=sk.OUT; NOM={'gilos':'sakura','shahar':'registon','qizgaldoq':'lolazor','osmon':'yulduzli'}
KOYLAK={'toskana':(.08,.75,.95),'bugenvil':(.91,.8,1),'gilos':(.95,.35,1.35),'alp':(.57,.45,1.25),'venetsiya':(.96,.85,.75),'shahar':(.5,.9,.95),'qizgaldoq':(.01,.85,1),'xazon':(.06,.8,.95),'tropik':(.02,.6,1.25),'osmon':(.64,.85,.85)}
QOG={'venetsiya':(26,56,67),'osmon':(22,39,95)}; BANT={'gilos':(247,185,205),'qizgaldoq':(211,48,31)}
def och(k,p): return Image.open(f'o3/{NOM.get(k,k)}_{p}.png').convert('RGB')
def yoz(im,k,p,q=78): im.save(f'{O}so-{k}-{p}.webp',quality=q,method=6)
def kes(im,s):
    m=np.asarray(sk.mask(im).filter(ImageFilter.MinFilter(3)),np.float32)/255; m=np.clip((m-.08)/.86,0,1); A=Image.fromarray((m*255).astype('uint8')); im=im.convert('RGBA'); im.putalpha(A); im=im.crop(A.point(lambda v:255*(v>20)).getbbox()); im.thumbnail((s,s),Image.LANCZOS); return im
def hosh(im): # hoshiyaning o'zi: yuqori-pastdagi bo'sh joysiz
    a=np.asarray(im.convert('L'),np.float32); f=a.std(1); ok=np.where(f>f.max()*.35)[0]; return im.crop((0,ok[0],im.width,ok[-1]+1))
for k in _a[1:]:
    for p in('zarf','fon'): yoz(och(k,p).resize((864,1872),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,60,2)),k,p,74)
    yoz(och(k,'bog'),k,'bog'); z=och(k,'zarf'); yoz(z.crop((0,int(z.height*.5),z.width,int(z.height*.5)+300)).resize((1100,573),Image.LANCZOS),k,'qishloq',76)
    h=och(k,'koshin'); h=h.crop((0,round(h.height*.14),h.width,h.height)) if k=='gilos' else h; h=hosh(h); H=170; h=h.resize((round(h.width*H/h.height),H),Image.LANCZOS); n=Image.new('RGB',(h.width*2,H)); n.paste(h,(0,0)); n.paste(h.transpose(Image.FLIP_LEFT_RIGHT),(h.width,0)); yoz(n,k,'koshin',74)
    nv=kes(och(k,'novda'),520); yoz(nv,k,'novda',82); yoz(kes(och(k,'buyum'),380),k,'buyum',82)
    # ramka: to'rt tomonga hoshiya, burchaklari qiya kesilgan, ikki burchagida novda
    w,hh,t=620,761,78; s=n.resize((round(n.width*t/H),t),Image.LANCZOS)
    def tas(L): 
        e=Image.new('RGB',(L,t)); x=(L//2)-(s.width//2); 
        while x>0: x-=s.width
        while x<L: e.paste(s,(x,0)); x+=s.width
        return e
    r=Image.new('RGB',(w,hh),QOG.get(k,(253,251,245)))
    def qoy(e,x,y,pl):
        m=Image.new('L',(w,hh),0); ImageDraw.Draw(m).polygon(pl,fill=255); f=Image.new('RGB',(w,hh)); f.paste(e,(x,y)); r.paste(f,(0,0),m)
    A=tas(w); B=tas(hh); qoy(A,0,0,[(0,0),(w,0),(w-t,t),(t,t)]); qoy(A.rotate(180),0,hh-t,[(0,hh),(w,hh),(w-t,hh-t),(t,hh-t)]); qoy(B.rotate(90,expand=True),0,0,[(0,0),(t,t),(t,hh-t),(0,hh)]); qoy(B.rotate(270,expand=True),w-t,0,[(w,0),(w-t,t),(w-t,hh-t),(w,hh)])
    d=ImageDraw.Draw(r); d.rectangle((t,t,w-t-1,hh-t-1),outline=(214,178,110),width=4); d.rectangle((0,0,w-1,hh-1),outline=(120,90,50),width=2)
    r=r.convert('RGBA'); g=nv.copy(); g.thumbnail((230,230),Image.LANCZOS); r.alpha_composite(g,(0,hh-g.height)); g2=g.transpose(Image.ROTATE_180).copy(); g2.thumbnail((170,170),Image.LANCZOS); r.alpha_composite(g2,(w-g2.width,0)); yoz(r.convert('RGB'),k,'ramka',80)
    # kiyim: ko'k matolar dizayn rangiga bo'yaladi
    K=Image.open(O+'so-kiyim.webp').convert('RGBA'); a=np.asarray(K).copy(); v=np.asarray(K.convert('RGB').convert('HSV')).astype(np.float32); bl=(v[...,0]>140)&(v[...,0]<185)&(v[...,1]>90); hu,sa,br=KOYLAK[k]; v[...,0]=np.where(bl,hu*255,v[...,0]); v[...,1]=np.where(bl,v[...,1]*sa,v[...,1]); v[...,2]=np.where(bl,np.clip(v[...,2]*br*1.15,0,255),v[...,2]); a[...,:3]=np.asarray(Image.fromarray(v.astype('uint8'),'HSV').convert('RGB')); yoz(Image.fromarray(a),k,'kiyim',82)
    if k in BANT:
        b=Image.open(O+'gips-bant.webp').convert('RGBA'); a=np.asarray(b).astype(np.float32); a[...,:3]*=np.array(BANT[k])/245; yoz(Image.fromarray(np.clip(a,0,255).astype('uint8')),k,'bant',84)
    print(k,'tayyor',flush=True)
