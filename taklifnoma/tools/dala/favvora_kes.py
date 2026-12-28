# «Favvora» qatlamlari: ravoq + favvora + parda + gullar, konvert teri va uning tilla naqshi
from PIL import Image,ImageOps,ImageFilter,ImageDraw,ImageEnhance
import numpy as np, sys
S=sys.argv[1]+'/'; O=sys.argv[2]+'/'
op=lambda n:Image.open(S+f'f_{n}.png').convert('RGB'); G=ImageFilter.GaussianBlur
def al(rgb,a): return Image.fromarray(np.dstack([np.asarray(rgb,float),np.asarray(a,float).clip(0,255)]).astype('uint8'))
# --- gullar
def white(n):
    a=np.asarray(op(n),float); m=a.min(-1); s=a.max(-1)-m
    return a,np.clip(np.maximum((236-m)/26,(s-14)/20),0,1)*255
r,ra=white('r1'); k,ka=white('k1')
def rose(a,m,x,y,R,full=False):
    yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]; t=np.arctan2(yy-y,xx-x); d=np.hypot(xx-x,yy-y)
    e=np.clip((R*(1+.035*np.sin(5*t+x)+.02*np.sin(9*t))-d)/2.2,0,1)
    q=al(a,e*(255 if full else m)); c=int(R*1.15); return q.crop((int(x)-c,int(y)-c,int(x)+c,int(y)+c))
R=dict(p1=rose(r,ra,250,197,76),b1=rose(r,ra,568,252,86),b2=rose(r,ra,158,326,82),bl=rose(r,ra,408,398,60),p2=rose(r,ra,300,490,84),b3=rose(r,ra,532,475,80),B=rose(k,ka,259,470,143),C=rose(k,ka,607,466,126,True))
def leaf(a,m,box,hole):
    q=al(a,m); h=Image.new('L',q.size,255); d=ImageDraw.Draw(h)
    for x,y,s in hole: d.ellipse((x-s,y-s,x+s,y+s),fill=0)
    q.putalpha(Image.fromarray(np.minimum(np.asarray(q.getchannel('A')),np.asarray(h.filter(G(1)))))); return q.crop(box)
L1=leaf(r,ra,(430,540,620,615),[(532,475,80)]); L2=leaf(r,ra,(110,80,210,230),[(250,197,76)]); L3=leaf(k,ka,(395,430,520,560),[(607,466,140),(259,470,148)]); L4=leaf(k,ka,(70,540,205,650),[(259,470,146),(100,690,100)]); L5=leaf(r,ra,(640,60,768,200),[(735,55,72),(750,245,78)])
def put(c,s,x,y,w,rot=0):
    q=s.resize((int(w),int(w*s.height/s.width)),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True); x-=q.width//2; y-=q.height//2
    z=Image.new('RGBA',c.size); z.paste(q,(int(x),int(y))); sh=z.getchannel('A').filter(G(9)).point(lambda v:int(v*.5)); b=Image.new('RGBA',c.size,(40,6,14,0)); b.putalpha(sh)
    b2=Image.new('RGBA',c.size,(40,6,14,0)); b2.paste(b,(3,7)); c.alpha_composite(b2); c.alpha_composite(z)
c=Image.new('RGBA',(760,700))
for s,x,y,w,t in ((L1,520,110,240,8),(L1,600,210,190,60),(L2,120,520,150,180),(L2,200,560,150,140),(L3,420,330,170,-20),(L4,560,90,170,200),(L4,90,580,170,60),(L5,330,440,170,120),(L5,480,260,150,-60),(L3,280,470,150,-90)): put(c,s,x,y,w,t)
for n,x,y,w in (('p1',545,120,150),('b2',110,480,170),('bl',610,75,110),('p2',215,455,150),('b1',430,215,180),('bl',330,390,120),('C',150,290,250),('b3',330,285,170),('C',395,90,215),('B',175,115,300)): put(c,R[n],x,y,w)
c=c.crop(c.getbbox())
import os
if not os.path.exists(S+'f_g2.png'): # favvora3.py shu qoralamani tabiiy guldastaga aylantiradi, keyin skript qayta yuritiladi
    c.save(O+'favvora-gul.webp'); sys.exit()
t=Image.open(S+'f_g2.png').convert('RGB'); a=np.asarray(t,float); mn=a.min(-1); st=a.max(-1)-mn
m=np.clip(np.maximum((238-mn)/16*(1-np.clip((mn-190)/30,0,1)*(st<9)),(st-9)/7),0,1)*255
m=Image.fromarray(m.astype('uint8')).filter(ImageFilter.MaxFilter(5)); h=ImageOps.expand(m.point(lambda v:255 if v>110 else 0),1,0); ImageDraw.floodfill(h,(0,0),128); h=h.point(lambda v:0 if v==128 else 255).crop((1,1,t.width+1,t.height+1)) # gul ichidagi teshiklar yopiladi
m=h.filter(ImageFilter.MinFilter(9)).filter(G(1)); c=al(t,m); c=c.crop(m.point(lambda v:255 if v>90 else 0).getbbox())
c.resize((520,int(520*c.height/c.width)),Image.LANCZOS).save(O+'favvora-gul.webp',quality=84,method=6)
# --- bosh manzara
a=np.asarray(op('a1'),float)/255; H,W=1384,640; yy,xx=np.mgrid[0:H,0:W]
g=np.exp(-(((xx-320)/230)**2+((yy-620)/470)**2)); w=a*np.array([1.09,1.0,.86])*(.93+.34*g[...,None]); w=1-(1-w.clip(0,1))**1.12
P=[(60,6),(80,18),(110,20),(128,12),(132,48),(152,50),(158,38),(185,24),(205,20),(232,24),(237,108),(255,110),(275,90),(300,55),(308,30),(330,33),(360,28),(405,38),(424,40),(428,176),(436,183),(450,180),(465,160),(500,130),(522,62),(526,42),(560,38),(600,42),(652,48),(657,130),(668,200),(690,250),(720,258),(760,255),(790,272),(815,262),(832,190),(839,60)]
m=Image.new('L',(640,896)); ImageDraw.Draw(m).polygon([(318+h,y) for y,h in P]+[(318-h,y) for y,h in P[::-1]],fill=255); m=m.filter(G(1.4))
f=np.asarray(op('w1'),float)/255; f=(f*np.array([1.2,1.06,.86])*1.04).clip(0,1); k_=.62; f=al(f*255,m).resize((int(640*k_),int(896*k_)),Image.LANCZOS)
im=Image.fromarray((w.clip(0,1)*255).astype('uint8')).convert('RGBA'); d=np.zeros((H,W)); fx,fy=320-int(318*k_),1290-int(838*k_)
fl=np.clip((yy-1215)/60,0,1)*.5+np.exp(-(((xx-320)/200)**2+((yy-1282)/26)**2))*.45; sh=Image.fromarray(np.dstack([np.full((H,W),v,float) for v in (120,72,40)]+[fl.clip(0,.75)*255]).astype('uint8')); im.alpha_composite(sh); im.alpha_composite(f,(fx,fy))
v=op('v1'); pm=Image.new('L',v.size); ImageDraw.Draw(pm).polygon([(0,0),(138,0),(212,112),(284,232),(306,330),(308,430),(296,500),(250,540),(205,560),(120,640),(0,720)],fill=255)
v=ImageEnhance.Brightness(v).enhance(1.25); v=ImageEnhance.Color(v).enhance(1.25); cu=al(np.asarray(v,float)*np.array([1.05,.8,.8]),pm.filter(G(1.5))).crop((0,0,340,730)); cu=ImageOps.mirror(cu).resize((300,560),Image.LANCZOS)
z=Image.new('RGBA',im.size); z.paste(cu,(W-250,0)); s=Image.new('RGBA',im.size,(50,12,10,0)); s.putalpha(z.getchannel('A').filter(G(14)).point(lambda v:int(v*.55))); im.alpha_composite(s); im.alpha_composite(z)
def cl(w,x,y,fl): 
    q=c.resize((w,int(w*c.height/c.width)),Image.LANCZOS)
    if 'v' in fl:q=ImageOps.flip(q)
    if 'h' in fl:q=ImageOps.mirror(q)
    im.alpha_composite(q.crop((max(0,-x),max(0,-y),min(q.width,W-x),min(q.height,H-y))),(max(0,x),max(0,y)))
cl(300,-34,-34,''); q=c.resize((250,int(250*c.height/c.width))); cl(250,-46,H-90-q.height+30,'v'); cl(250,W-204,H-90-q.height+30,'vh')
im.convert('RGB').resize((900,1946),Image.LANCZOS).save(O+'favvora-saroy.webp',quality=82,method=6)
# --- konvert terisi va bo'rtma naqsh niqobi
e=op('e1'); q=np.asarray(e,float); L=np.asarray(e.convert('L'),float); lo=np.asarray(e.convert('L').filter(G(26)),float)
n=(L-lo); q=np.stack([92+n*1.15,14+n*.42,22+n*.45],-1); e2=Image.fromarray(q.clip(0,255).astype('uint8')); e2.resize((900,1946),Image.LANCZOS).save(O+'favvora-teri.webp',quality=74,method=6)
u=np.asarray(e.convert('L').filter(G(1.2)),float)-np.asarray(e.convert('L').filter(G(9)),float); u=np.clip((np.abs(u)-5)/12,0,1)*255; u=np.asarray(Image.fromarray(u.astype('uint8')).filter(ImageFilter.MedianFilter(5)),float)
z=np.zeros((H,W,4)); z[...,:3]=[255,196,104]; z[...,3]=u; Image.fromarray(z.astype('uint8')).resize((480,1038),Image.LANCZOS).save(O+'favvora-naqsh.webp',quality=50,alpha_quality=45,method=6)
# --- muhr
s=op('s1'); a=np.asarray(s,float); st=a.max(-1)-a.min(-1); m=Image.fromarray((np.clip((st-34)/16,0,1)*255).astype('uint8')).filter(ImageFilter.MedianFilter(9)); t=m.point(lambda v:255 if v>110 else 0); ImageDraw.floodfill(t,(0,0),128); m=t.point(lambda v:0 if v==128 else 255).filter(ImageFilter.MinFilter(3)).filter(G(1)); s=al((a*np.array([1.05,1.12,1.1])).clip(0,255),m); s.crop(s.getchannel('A').point(lambda v:255 if v>128 else 0).getbbox()).resize((300,300),Image.LANCZOS).save(O+'favvora-muhr.webp',quality=84,method=6)
# --- baxmal, ipak, juftlik
v=op('v1'); t=np.asarray(v,float)*np.array([1.15,.72,.82]); Image.fromarray(t.clip(0,255).astype('uint8')).resize((720,1557),Image.LANCZOS).save(O+'favvora-baxmal.webp',quality=76,method=6)
i=np.asarray(op('i1'),float)/255; i=(1-(1-i)*.62)*np.array([1.0,.985,.965]); Image.fromarray((i.clip(0,1)*255).astype('uint8')).resize((720,1557),Image.LANCZOS).save(O+'favvora-ipak.webp',quality=76,method=6)
op('c2').save(O+'favvora-juft.webp',quality=82,method=6)
