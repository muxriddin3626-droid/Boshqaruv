# Sehrli dizaynlar rasmlarini kesadi: o/*.png -> public/img/sz-*.webp
import sys, numpy as np, onnxruntime as ort
from PIL import Image, ImageFilter
OUT='/home/user/Boshqaruv/taklifnoma/public/img/'
_o=ort.SessionOptions(); _o.enable_cpu_mem_arena=False; _o.enable_mem_pattern=False; _o.log_severity_level=3
s=ort.InferenceSession("bir/m.onnx",_o,providers=["CPUExecutionProvider"]) if any(a[0]=="c" for a in sys.argv[1:]) else None
def mask(im):
    x=np.asarray(im.convert('RGB').resize((1024,1024),Image.LANCZOS),np.float32)/255
    x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None]
    i=s.get_inputs()[0]; x=x.astype(np.float16 if 'float16' in i.type else np.float32)
    y=s.run(None,{i.name:x})[-1][0,0].astype(np.float32); y=1/(1+np.exp(-y)) if y.min()<0 or y.max()>1 else y
    return Image.fromarray((y*255).clip(0,255).astype('uint8')).resize(im.size,Image.LANCZOS)
def cut(src,out,size=560,box=None):
    im=Image.open(f'o/{src}.png').convert('RGB')
    if box: im=im.crop(box)
    m=mask(im).filter(ImageFilter.MinFilter(3)); a=np.asarray(m,np.float32)/255; a=np.clip((a-.08)/.86,0,1)
    im=im.convert('RGBA'); im.putalpha(Image.fromarray((a*255).astype('uint8')))
    im=im.crop(im.getchannel('A').point(lambda v:255*(v>20)).getbbox()); im.thumbnail((size,size),Image.LANCZOS)
    im.save(f'{OUT}sz-{out}.webp',quality=82,method=6); print(out,im.size,flush=True)
def full(src,out,q=80):
    Image.open(f'o/{src}.png').convert('RGB').resize((864,1872),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,60,2)).save(f'{OUT}sz-{out}.webp',quality=q,method=6)
if __name__=='__main__':
    for a in sys.argv[1:]:
        k,*r=a.split(':')
        (cut if k=='c' else full)(*r[:2])
