import sys,numpy as np
from PIL import Image,ImageFilter,ImageDraw
_a=sys.argv; sys.argv=['x','c']; import sk; sys.argv=_a
from scipy import ndimage as N
O='/home/user/Boshqaruv/taklifnoma/public/img/tb-'
def sv(i,n,q=80): i.save(f'{O}{n}.webp',quality=q,method=6)
op=lambda n:Image.open(f'o4/{n}.png').convert('RGB')
i=op('tb-sakurakol-c'); w,h=i.size; sv(i.crop((0,0,w,int(h*.765))).resize((1000,int(1000*h*.765/w)),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4,50,2)),'sakurakol-1')
i=op('tb-fonar-c'); sv(i.resize((900,int(900*h/w)),Image.LANCZOS),'fonar-1')
sv(op('tb-atirgul3d-fon').filter(ImageFilter.GaussianBlur(70)).resize((864,1872)),'atirgul3d-fon')
i=op('tb-nurgul-fon'); W,H=i.size; m=Image.new('L',i.size,0); ImageDraw.Draw(m).ellipse((W*.36,H*.84,W*.7,H*1.0),fill=255); i=Image.composite(i.filter(ImageFilter.GaussianBlur(16)),i,m.filter(ImageFilter.GaussianBlur(14))); sv(i.resize((864,1872),Image.LANCZOS),'nurgul-fon',74)
for n in('vinil','guldasta'): sv(op(f'tb-{n}-fon').resize((864,1872),Image.LANCZOS),n+'-fon',76)
for k in range(1,5): sv(op(f'gx-{k}').resize((420,420),Image.LANCZOS),f'galaktika-{k}')
for n in('pion','oq','qizil','shaftoli','moy','kok','barg'):
    i=op('g-'+n); a=np.asarray(sk.mask(i).filter(ImageFilter.MinFilter(3)),np.float32)/255; a=np.clip((a-.1)/.8,0,1)
    l,c=N.label(a>.3)
    if c>1: s=N.sum(np.ones_like(a),l,range(1,c+1)); a=a*N.binary_dilation(l==1+int(np.argmax(s)),iterations=3)
    if n=='qizil':
        x=np.asarray(i,np.float32)/255; g=x.max(2); gr=(x[...,1]>x[...,0]).astype(np.float32); gr=N.gaussian_filter(gr,1)[...,None]
        r=np.stack([np.clip(g*1.75,0,1),g**2*.35,g**1.7*.3],2); i=Image.fromarray(((r*(1-gr)+x*gr).clip(0,1)*255).astype('uint8'))
    i=i.convert('RGBA'); A=Image.fromarray((a*255).astype('uint8')); i.putalpha(A); i=i.crop(A.point(lambda v:255*(v>20)).getbbox()); i.thumbnail((360,360),Image.LANCZOS); sv(i,'guldasta-'+n,84)
i=op('g-fonar'); x=np.asarray(i,np.float32); s=576/250; b=np.zeros(x.shape[:2],bool); b[int(46*s):int(192*s),int(59*s):int(174*s)]=1
l,c=N.label((x.max(2)>60)&b); q=N.sum(np.ones(l.shape),l,range(1,c+1)); a=N.binary_fill_holes(N.binary_opening(l==1+int(np.argmax(q)),iterations=5)); a=N.gaussian_filter(a.astype(np.float32),1.4)
i=i.convert('RGBA'); A=Image.fromarray((np.clip((a-.35)/.6,0,1)*255).astype('uint8')); i.putalpha(A); i=i.crop(A.getbbox()); sv(i,'fonar-2',86); print(i.size)
