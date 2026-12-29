# n4 ro'yxati, lekin fp32 va CFG siz: AMX yo'q protsessor uchun
import re,sys,time,gc,os,torch
from diffusers import StableDiffusionXLPipeline as P, DPMSolverSinglestepScheduler as S, AutoencoderKL, UNet2DConditionModel as U
from transformers import CLIPTextModel, CLIPTextModelWithProjection, CLIPTokenizer
torch.set_num_threads(4); bf=torch.bfloat16
R=", masterpiece, highly detailed, elegant luxury wedding invitation art"
s=open('bayram1.py').read(); a=s.index("J2='''")+6; K=re.search(r'^K="(.*)"$',s,re.M).group(1); ns=dict(K=K,R=R.replace(' wedding','')); exec(s[a:s.index("'''",a)]+']',ns); J=ns['J']
if len(sys.argv)>1: J=[j for j in J if j[0] in sys.argv[1:]]
J=[(k,)+j for k,j in enumerate(J) if not os.path.exists(f'o/{j[0]}.png')]
torch.set_grad_enabled(False)
f='o/emb.pt'
q=P.from_pretrained('m',vae=None,unet=None,text_encoder=CLIPTextModel.from_pretrained('m/text_encoder',variant='fp16',torch_dtype=torch.float32),text_encoder_2=CLIPTextModelWithProjection.from_pretrained('m/text_encoder_2',variant='fp16',torch_dtype=torch.float32))
E=[q.encode_prompt(p,device='cpu',num_images_per_prompt=1,do_classifier_free_guidance=False) for _,n,p in J]
E=[(e[0],e[2]) for e in E]; del q; gc.collect(); print('matn',flush=True)
q=P.from_pretrained('m',text_encoder=None,text_encoder_2=None,vae=AutoencoderKL.from_pretrained('m/vae',torch_dtype=torch.float32),unet=U.from_pretrained('m/unet',variant='fp16',torch_dtype=torch.float32,low_cpu_mem_usage=True))
q.scheduler=S.from_config(q.scheduler.config,use_karras_sigmas=True,lower_order_final=True); q.unet.to(memory_format=torch.channels_last); q.set_progress_bar_config(disable=True)
for (k,n,p),(e,pe) in zip(J,E):
    t=time.time(); w,h=(576,1248) if n[-1] in 'ab' else (704,704)
    q(prompt_embeds=e,pooled_prompt_embeds=pe,width=w,height=h,num_inference_steps=5,guidance_scale=1.0,generator=torch.Generator().manual_seed(60+k)).images[0].save(f'o/{n}.png'); print(n,round(time.time()-t),flush=True)
