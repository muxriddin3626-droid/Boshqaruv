from gen import *
from diffusers import StableDiffusionXLImg2ImgPipeline as I
from PIL import Image
P='/home/user/Boshqaruv/taklifnoma/public/img/'
q=load(I); G=lambda s:torch.Generator().manual_seed(s); N="text, watermark, blurry, people, cutout edges, collage"
c=Image.open(P+'favvora-gul.webp').convert('RGBA'); b=Image.new('RGBA',(896,896),(255,255,255,255)); c=c.resize((800,int(800*c.height/c.width)),Image.LANCZOS); b.alpha_composite(c,(40,40)); b=b.convert('RGB')
for s,st in ((1,.55),(2,.68)):
    t=time.time(); q("lush corner bouquet of burgundy roses, cream roses and blush roses with dense green and golden leaves, isolated on plain pure white background, professional photo",negative_prompt=N,image=b,strength=st,num_inference_steps=9,guidance_scale=1.8,generator=G(s)).images[0].save(f'o/f_g{s}.png'); print('g',time.time()-t,flush=True)
h=Image.open(P+'favvora-saroy.webp').convert('RGB').resize((768,1664),Image.LANCZOS)
t=time.time(); q("grand ivory and gold baroque arch, white marble fountain with clear flowing water, burgundy velvet curtain draped at top right, lush burgundy cream and blush roses in the corners, marble floor, plain empty glowing cream wall, warm golden light, photorealistic, luxury wedding",negative_prompt=N,image=h,strength=.42,num_inference_steps=9,guidance_scale=1.8,generator=G(3)).images[0].save('o/f_H.png'); print('H',time.time()-t,flush=True)
