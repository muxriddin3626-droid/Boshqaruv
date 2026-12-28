from gen import *
from diffusers import StableDiffusionXLImg2ImgPipeline as I
from PIL import Image,ImageOps,ImageFilter
import numpy as np
q=load(); N="text, watermark, people, colorful, dark, blurry"
G=lambda s:torch.Generator().manual_seed(s)
# chap yarmi ko'zguda aks ettiriladi; tumshuqlar tilla-pushti
a=Image.open('o/q_d2.png').convert('RGB'); W,H=640,1384; cx=322
h=a.crop((cx-320,0,cx,H)); v=np.asarray(h,float)/255
y,x=np.mgrid[0:H,0:320]; m=np.clip(1.6-np.hypot((x-292)/48,(y-505)/92)*1.35,0,1)
L=v.mean(-1); r=v[...,0]-v[...,2]; k=np.clip(np.maximum((.52-L)/.2,(r-.25)/.15),0,1)*m
k=np.asarray(Image.fromarray((k*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)),float)[...,None]/255
g=np.stack([.80+.0*L,.60+.0*L,.50+.0*L],-1)*(.72+.55*L[...,None]); v=v*(1-k)+g*k
h=Image.fromarray((v.clip(0,1)*255).astype('uint8')); im=Image.new('RGB',(W,H)); im.paste(h,(0,0)); im.paste(ImageOps.mirror(h),(320,0)); im.save('o/q_mir.png')
for n,P,w,hh,s in (("t1","top view of a round ornate brooch medallion with a ring of pearls and a carved rose in the middle, pale rose gold and blush, centered on plain white background, macro",640,640,5),
("k1","small embossed white paper emblem of two swans facing each other with necks forming a heart, wings, on plain white paper, centered, soft shadows, minimal",768,512,7),
("b1","pale taupe pink plaster wall with subtle low bas-relief feathers and leaves in the corners, large empty smooth middle, soft light, minimal",576,1248,6)):
    t=time.time(); q(P,negative_prompt=N,width=w,height=hh,num_inference_steps=6,guidance_scale=1.8,generator=G(s)).images[0].save(f'o/q_{n}.png'); print(n,time.time()-t,flush=True)
t=time.time(); i=I(**q.components); i.set_progress_bar_config(disable=True)
i("symmetrical bas-relief sculpture of two white swans, necks forming a heart, ornate feathered wings, rose gold beaks, blush pink plaster, intricate carved detail, sharp photograph",negative_prompt=N,image=im.resize((960,2080),Image.LANCZOS),strength=.32,num_inference_steps=9,guidance_scale=1.5,generator=G(1)).images[0].save('o/q_door.png'); print('door',time.time()-t)
