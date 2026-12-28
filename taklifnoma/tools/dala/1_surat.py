from gen import *
from diffusers import StableDiffusionXLImg2ImgPipeline as I
from PIL import Image
q=load(I); init=Image.open('../h/tolinoy/001.png').convert('RGB').resize((640,1384),Image.LANCZOS)
P="photo of a groom in black suit and a bride in white long sleeve high back satin dress with long veil, seen from behind, holding hands in a tall golden wheat field, distant snowy mountains, clear mauve pink dusk sky, soft evening light, wedding photography, 35mm film"
N="moon, sun, clouds, cartoon, 3d render, doll, painting, bare back, deformed hands, extra limbs, text, other people"
for a in sys.argv[1:]:
    st,s=a.split(':'); t=time.time()
    im=q(P,negative_prompt=N,image=init,strength=float(st),num_inference_steps=round(6/float(st)),guidance_scale=1.7,generator=torch.Generator().manual_seed(int(s))).images[0]
    im.save(f'o/b{st}_{s}.png'); print(a,time.time()-t,flush=True)
