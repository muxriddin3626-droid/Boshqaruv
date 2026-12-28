from gen import *
q=load(); N="text, watermark, letters, blurry, deformed, low quality, cartoon"
J=[("h1","ornate ivory and gold baroque palace arch portal, tall white marble fountain with flowing water at the bottom center, large empty smooth cream glowing wall inside the arch, dark burgundy velvet curtain draped at the top right, burgundy and blush roses in the top left corner and bottom corners, warm golden light, symmetrical, luxury wedding",640,1384,11),
("e1","flat burgundy red leather surface fully covered with embossed raised roses and leaves pattern, debossed monochrome dark red, soft side light, top view, seamless texture",640,1384,3),
("s1","single round blush pink wax seal with smooth empty flat center, irregular melted edge, top view, centered on plain white background, soft shadow",640,640,4),
("v1","dark burgundy velvet fabric background with soft diagonal folds, elegant drapery, a cluster of blush and burgundy roses with gold leaves at the right edge, studio, dark empty middle",640,1384,5),
("k1","floral corner arrangement of deep burgundy roses and blush cream roses with golden leaves, isolated on pure white background, wedding, highly detailed",768,768,8),
("i1","ivory cream satin silk fabric with soft diagonal folds, golden flowers in the top left corner, elegant bright background, large empty middle",640,1384,6),
("c1","engagement studio portrait of an elegant happy central asian couple, man in black tuxedo, woman in modest long sleeve black velvet evening gown, embracing, dark burgundy red plain backdrop, soft studio light, three quarter body, photorealistic, sharp faces",768,1024,12),
("h2","ornate ivory and gold baroque arch frame filling the picture, white marble three tier fountain at the bottom center, plain empty cream wall background inside the arch, burgundy velvet drapes on both upper sides, burgundy and blush roses in corners, warm golden light, symmetrical, elegant",640,1384,21),
("c2","engagement studio portrait of an elegant happy central asian couple, man in black tuxedo, woman in modest long sleeve black velvet evening gown, embracing, dark burgundy red plain backdrop, soft studio light, three quarter body, photorealistic, sharp faces",768,1024,31)]
for n,P,w,h,s in J:
    t=time.time(); q(P,negative_prompt=N+(", people" if n[0]!='c' else ", bare skin, cleavage, extra fingers"),width=w,height=h,num_inference_steps=6,guidance_scale=1.8,generator=torch.Generator().manual_seed(s)).images[0].save(f'o/f_{n}.png'); print(n,time.time()-t,flush=True)
