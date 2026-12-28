from gen import *
q=load(); N="text, watermark, letters, blurry, deformed, low quality, cartoon"
J=[("w1","single white marble three tier garden fountain with water streams flowing down, front view, centered, isolated on plain pure white background",640,896,2),
("a1","ornate white and gold baroque arch frame border, carved gold molding with a crown ornament on top, tall columns on both sides, completely empty plain smooth cream wall inside, front view, flat, symmetrical, soft golden light",640,1384,7),
("r1","one compact bouquet cluster of burgundy roses, blush roses and small golden leaves, isolated on plain pure white background, centered, studio photo",768,640,9),
("c3","engagement studio portrait of an elegant happy central asian couple, man in black tuxedo with bow tie, woman with long wavy dark hair in black velvet gown with high closed neckline and long sleeves, standing embracing, dark burgundy red plain backdrop, soft studio light, three quarter body, photorealistic",768,1024,33),
("a2","tall ivory baroque arch niche with golden carved ornament border, plain empty glowing cream interior, burgundy velvet curtains swagged at the top corners, symmetrical front view, soft light",640,1384,15)]
for n,P,w,h,s in J:
    t=time.time(); q(P,negative_prompt=N+(", people" if n[0]!='c' else ", bare skin, cleavage, extra fingers"),width=w,height=h,num_inference_steps=6,guidance_scale=1.8,generator=torch.Generator().manual_seed(s)).images[0].save(f'o/f_{n}.png'); print(n,time.time()-t,flush=True)
