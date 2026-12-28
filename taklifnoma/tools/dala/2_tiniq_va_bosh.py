from gen import *
from diffusers import StableDiffusionXLImg2ImgPipeline as I, StableDiffusionXLInpaintPipeline as X
from PIL import Image,ImageFilter,ImageDraw
q=load(I); W,H=1088,2368; g=lambda s:torch.Generator().manual_seed(s)
P="photo of a groom in black suit and a bride in white high back satin dress with long veil, seen from behind, holding hands in a tall golden wheat field, distant snowy mountains, clear mauve pink dusk sky, sharp detailed photograph"
N="moon, sun, clouds, cartoon, 3d render, doll, painting, bare back, text"
t=time.time(); a=Image.open('o/b.6_1.png').crop((0,0,640,1368)).resize((W,H),Image.LANCZOS)
im=q(P,negative_prompt=N,image=a,strength=.34,num_inference_steps=9,guidance_scale=1.5,generator=g(1)).images[0]; im.save('o/juft.png'); print('tiniq',time.time()-t,flush=True)
t=time.time(); x=X(**q.components)
box=(150,1100,918,1868); c=im.crop(box); m=Image.new('L',(768,768)); ImageDraw.Draw(m).rectangle((165,60,650,560),fill=255); m=m.filter(ImageFilter.GaussianBlur(14))
for s in (1,2):
    e=x("empty golden wheat field at dusk, distant dark mountains and hills on the horizon, nobody, landscape photograph",negative_prompt="people, person, bride, groom, dress, tree, animal, path",image=c,mask_image=m,width=768,height=768,strength=.99,num_inference_steps=7,guidance_scale=2,generator=g(s)).images[0]
    o=im.copy(); o.paste(e,box[:2],m); o.save(f'o/bosh{s}.png'); print('bosh',time.time()-t,flush=True)
from diffusers import StableDiffusionXLPipeline as T
t=time.time(); x=T(**{k:v for k,v in q.components.items()})
x("full body wedding photo of a smiling Central Asian bride and groom facing the camera, standing side by side holding hands, white long sleeve closed neck wedding dress with veil, dark navy suit, in front of a building in a park, natural light, candid phone photo",negative_prompt=N+", deformed hands",width=832,height=1216,num_inference_steps=6,guidance_scale=1.6,generator=g(3)).images[0].save('o/mijoz.png'); print('mijoz',time.time()-t)
