from gen import *
q=load(); N="text, watermark, letters, blurry, deformed, low quality, cartoon"
J=[("t1","empty round theater stage platform with glowing white light edge at the bottom, dark crimson misty background with stars and smoke clouds, one diagonal beam of spotlight from the top right, deep red and black tones, cinematic, no people, dramatic",640,1384,3),
("c1","full body photo of an elegant couple dancing first wedding dance, bride in huge white ball gown with long lace sleeves and high neckline, groom in black tuxedo holding her hand, seen from the side, plain light grey studio background, full length including the dress hem",832,1088,5),
("p1","closed deep red velvet theater curtain with long vertical folds, dark wooden stage floor at the bottom, dramatic dim light, front view, symmetrical",640,1384,7),
("c2","full body photo of an elegant couple waltz dancing, bride in long flowing white wedding ball gown with sleeves, groom in black tuxedo, holding each other, plain light grey studio background, full length, whole dress visible",832,1088,14),
("b1","black satin silk fabric with soft flowing folds and subtle dark red rim light reflections, elegant dark background, abstract",640,1384,9),
("t2","round glowing podium platform on a dark theater stage at the bottom of the frame, crimson fog, starry dark red night sky with nebula clouds, thin diagonal light beam, cinematic deep red monochrome, empty scene",640,1384,22)]
for n,P,w,h,s in J:
    t=time.time(); q(P,negative_prompt=N+(", people" if n[0]!='c' else ", bare skin, cleavage, extra fingers"),width=w,height=h,num_inference_steps=6,guidance_scale=1.8,generator=torch.Generator().manual_seed(s)).images[0].save(f'o/r_{n}.png'); print(n,time.time()-t,flush=True)
