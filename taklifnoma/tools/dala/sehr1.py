from gen import *
import time,sys
q=load(); N="text, watermark, letters, signature, people, person, blurry, deformed, low quality, frame border"
R=", masterpiece, highly detailed, elegant luxury wedding invitation art"
J=[
("tovus_a","dense fan of real peacock feathers filling the entire frame symmetrically, emerald teal and gold iridescent eyes, macro photo, dark moody"+R),
("tovus_b","majestic white and emerald peacock standing at the bottom of a dark green velvet palace garden, long tail with gold details, empty dark green space in upper half, soft golden light"+R),
("tovus_c","symmetrical ornament of two peacock feathers crossed with small golden flowers, isolated on pure black background"),
("lavanda_a","endless lavender field rows leading to the horizon at sunset, single oak tree far away, purple and pink sky, dreamy, vertical photo"+R),
("lavanda_b","lavender field at golden hour, soft pastel pink sky filling the upper two thirds, butterflies far away, misty hills, vertical photo"+R),
("lavanda_c","bouquet of lavender sprigs tied with cream silk ribbon, watercolor illustration, isolated on pure white background"),
("shar_a","one ornate cream and gold hot air balloon decorated with rose garlands floating above soft clouds, centered, pastel sunrise sky, 3D render"+R),
("shar_b","dreamy pastel sunrise sky above sea of clouds with several tiny hot air balloons in the distance, cappadocia rocks at the bottom, empty sky in the middle, vertical"+R),
("shar_c","one ornate cream and gold hot air balloon with basket decorated with flowers, full object centered, isolated on pure white background, 3D render"),
("qor_a","magical crystal snow globe on ornate golden stand with a tiny illuminated castle and pine trees inside, falling snow, deep blue night background with bokeh, centered, product photo"+R),
("qor_b","fairytale snowy castle with glowing golden windows among snowy pine trees at the bottom, huge dark blue starry night sky with falling snow filling upper two thirds, vertical"+R),
("qor_c","christmas pine branches with silver snowflakes and small golden bells, garland ornament, isolated on pure black background"),
]
if len(sys.argv)>1: J=[j for j in J if j[0] in sys.argv[1:]]
for k,(n,p) in enumerate(J):
    t=time.time(); w,h=(768,768) if n.endswith('_c') else (576,1248)
    q(p,negative_prompt=N,width=w,height=h,num_inference_steps=6,guidance_scale=1.8,generator=torch.Generator().manual_seed(40+k)).images[0].save(f'o/{n}.png'); print(n,time.time()-t,flush=True)
