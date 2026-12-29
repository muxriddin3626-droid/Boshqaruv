from gen import *
from diffusers import StableDiffusionXLInpaintPipeline as P
from PIL import Image,ImageDraw,ImageFilter
q=load(); N="text, watermark, letters, blurry, deformed, extra fingers"
S="3D animated family movie still, stylized cartoon character, soft cinematic lighting, "
J=[("r1",S+"close up of a man's hand in black suit sleeve holding a small open red velvet box with a sparkling diamond ring inside, dark blue night background with warm bokeh lights",576,1248,21),
("b1",S+"huge round bouquet of red, pink and white roses tied with pink satin ribbon, centered, dark blue night background with bokeh, no people",576,1248,22),
("g2","one white rose with two daisies and green leaves, small floral arrangement, realistic illustration, isolated on pure white background",768,768,23),
("l2","single line art drawing of a peony flower with leaves, thin gold ink outline, minimal, isolated on pure white background",768,768,24)]
for n,p,w,h,s in J:
    t=time.time(); q(p,negative_prompt=N,width=w,height=h,num_inference_steps=6,guidance_scale=1.8,generator=torch.Generator().manual_seed(s)).images[0].save(f'o/mf_{n}.png'); print(n,time.time()-t,flush=True)
i=P(**q.components); i.set_progress_bar_config(disable=True)
def inp(src,out,box,shapes,p,st=.95,seed=1,neg='',sz=768):
    t=time.time(); im=Image.open(f'o/mf_{src}.png').convert('RGB'); c=im.crop(box); W,H=c.size; k=sz/max(W,H); w,h=[round(v*k/8)*8 for v in(W,H)]
    m=Image.new('L',c.size,0); d=ImageDraw.Draw(m); [d.ellipse([s[0]-box[0],s[1]-box[1],s[2]-box[0],s[3]-box[1]],fill=255) for s in shapes]
    g=i(p,negative_prompt=N+neg,image=c.resize((w,h),Image.LANCZOS),mask_image=m.resize((w,h)),width=w,height=h,strength=st,num_inference_steps=9,guidance_scale=2.,generator=torch.Generator().manual_seed(seed)).images[0].resize(c.size,Image.LANCZOS)
    c.paste(g,(0,0),m.filter(ImageFilter.GaussianBlur(5))); im.paste(c,box[:2]); im.save(f'o/mf_{out}.png'); print(out,time.time()-t,flush=True)
if __name__=='__main__':
    M=S+"handsome young man, short black hair, black bow tie, "; F=S+"young woman, long brown hair, "
    inp('m1','m1a',(0,700,576,1248),[(-60,820,150,1040),(420,840,640,1060)],S+"black suit sleeves, dark blue night park grass with warm lights",.99,3,', flowers, roses')
    inp('m1a','m1k',(110,40,510,440),[(190,270,300,360),(315,270,430,360)],M+"eyes closed, closed eyelids, sleeping eyes, calm",.98,4,', open eyes, pupils, iris')
    inp('m1a','m1s',(110,40,510,440),[(215,375,385,460)],M+"big joyful open mouth smile showing white teeth, laughing",.9,5)
    inp('f1','f1k',(150,330,430,610),[(195,440,275,520),(290,440,375,520)],F+"eyes closed, closed eyelids, long eyelashes",.98,6,', open eyes, pupils, iris')
    inp('f1','f1s',(150,330,430,610),[(240,525,330,580)],F+"big joyful open mouth smile showing white teeth, laughing",.9,7)
