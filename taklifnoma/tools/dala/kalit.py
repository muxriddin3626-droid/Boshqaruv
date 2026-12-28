from gen import *
q=load(); N="text, watermark, letters, signature, blurry, deformed, low quality"
W=", delicate vintage watercolor and ink illustration, beige sepia and soft gold, isolated on pure white background"
J=[("l1","ornate antique gold escutcheon plate, symmetrical vertical oval, baroque filigree scrollwork, centered, front view, isolated on pure white background, product photo",640,896,1,", keyhole, people"),
("k1","single antique ornate gold skeleton key lying horizontally, long straight shaft, heart shaped filigree bow on the left, bit on the right, side view, isolated on pure white background, product photo",1024,512,2,", people, two keys"),
("k2","one vintage golden skeleton key, horizontal, full view, decorative bow, plain white background, top view, jewelry catalog photo",1024,512,5,", people, two keys"),
("c1","grand crystal chandelier with candles, symmetrical, hanging crystal drops and beads, front view"+W,832,1024,3,", people, colorful, dark"),
("a1","elegant classical palace arch with columns on both sides, large empty white middle, faint pale beige wash"+W,640,1216,4,", people, colorful, dark, chandelier"),
("g1","two swags of crystal bead garland hanging from the top, teardrop crystals, symmetrical horizontal border"+W,1024,512,6,", people, colorful, flowers"),
("v1","elegant european villa with garden, flowers and fountain, vignette, light watercolor illustration, white background, soft edges",896,640,7,", people, dark"),
("o1","four elegant wedding guests standing in a row, two couples, men in beige and light blue suits, women in long gold and sage green modest long sleeve gowns, full body, fashion watercolor illustration, white background",1024,768,8,", extra limbs, cropped feet, cleavage"),
("o2","four elegant wedding guests standing in a row, two couples, men in beige and light blue suits, women in long gold and sage green modest long sleeve gowns, full body, fashion watercolor illustration, white background",1024,768,9,", extra limbs, cropped feet, cleavage")]
for n,P,w,h,s,X in J:
    t=time.time(); q(P,negative_prompt=N+X,width=w,height=h,num_inference_steps=6,guidance_scale=1.8,generator=torch.Generator().manual_seed(s)).images[0].save(f'o/k_{n}.png'); print(n,time.time()-t,flush=True)
