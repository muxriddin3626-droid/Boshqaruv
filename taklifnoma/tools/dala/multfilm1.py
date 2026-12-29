from gen import *
q=load(); N="text, watermark, letters, photo, realistic skin, blurry, deformed, extra fingers, extra limbs, cleavage, bare shoulders, weapon"
C="3D animated family movie still, stylized cartoon characters with big expressive eyes, soft cinematic lighting, "
M="handsome young Uzbek man, short black hair, clean shaven, thick eyebrows, black suit, white shirt, bow tie"
F="beautiful young Uzbek woman, long wavy dark brown hair, modest long sleeve royal blue dress with high neck"
B=", night park with warm string lights and stars, deep blue background, vertical composition"
J=[("m1",C+M+", nervous hopeful smile, holding a big bouquet of red and pink roses, waist up, centered"+B,576,1248,11),
("f1",C+F+", surprised happy face, hands near her cheeks, waist up, centered"+B,576,1248,12),
("t1",C+M+" and "+F+", facing each other in profile, looking into each other's eyes, smiling, close up"+B,576,1248,13),
("p1",C+M+" kneeling on one knee holding a small open ring box, "+F+" standing in front of him amazed, full body, side view"+B,576,1248,14),
("h1","giant fluffy red heart shaped cloud, 3D animated movie style, soft glowing, floating in dark blue starry night sky, centered, vertical composition",576,1248,15),
("w1",C+"full body wedding couple standing side by side holding hands, "+M+" and beautiful young Uzbek bride with dark hair, modest long sleeve white lace wedding dress with high neck and veil, holding white bouquet, isolated on plain white background",832,1024,16),
("g1","bouquet corner of white roses, daisies and green leaves, elegant realistic illustration, bottom left corner composition, isolated on pure white background",768,768,17)]
for n,P,w,h,s in J:
    t=time.time(); q(P,negative_prompt=N+(", people" if n in("h1","g1") else ""),width=w,height=h,num_inference_steps=6,guidance_scale=1.8,generator=torch.Generator().manual_seed(s)).images[0].save(f'o/mf_{n}.png'); print(n,time.time()-t,flush=True)
