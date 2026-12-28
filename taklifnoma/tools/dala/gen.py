import torch,sys,time
from diffusers import StableDiffusionXLPipeline, DPMSolverSinglestepScheduler
torch.set_num_threads(4)
from diffusers import AutoencoderKL,UNet2DConditionModel
from transformers import CLIPTextModel,CLIPTextModelWithProjection
bf=torch.bfloat16
def load(cls=StableDiffusionXLPipeline):
    q=cls.from_pretrained('m',vae=AutoencoderKL.from_pretrained('m/vae',torch_dtype=bf),
      unet=UNet2DConditionModel.from_pretrained('m/unet',variant='fp16',torch_dtype=bf,low_cpu_mem_usage=True),
      text_encoder=CLIPTextModel.from_pretrained('m/text_encoder',variant='fp16',torch_dtype=bf),
      text_encoder_2=CLIPTextModelWithProjection.from_pretrained('m/text_encoder_2',variant='fp16',torch_dtype=bf))
    q.scheduler=DPMSolverSinglestepScheduler.from_config(q.scheduler.config,use_karras_sigmas=True,lower_order_final=True)
    q.unet.to(memory_format=torch.channels_last); q.set_progress_bar_config(disable=True)
    return q
