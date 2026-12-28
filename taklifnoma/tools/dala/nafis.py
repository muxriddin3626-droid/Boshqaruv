from gen import *
from diffusers import StableDiffusionXLImg2ImgPipeline as I
from PIL import Image,ImageOps
q=load(); a=Image.open('o/n_d1.png').convert('RGB'); c=331; h=a.crop((c-320,0,c,1384)); im=Image.new('RGB',(640,1384)); im.paste(h,(0,0)); im.paste(ImageOps.mirror(h),(320,0)); im.save('o/n_mir.png')
i=I(**q.components); i.set_progress_bar_config(disable=True); t=time.time()
i("symmetrical giant butterfly of dusty pink satin ribbon and white lace embroidery with tiny pearls on dusty rose satin fabric, haute couture, intricate sharp detail, soft studio light, photograph",negative_prompt="text, watermark, people, blurry, cartoon",image=im.resize((960,2080),Image.LANCZOS),strength=.32,num_inference_steps=9,guidance_scale=1.5,generator=torch.Generator().manual_seed(1)).images[0].save('o/n_door.png'); print('door',time.time()-t)
