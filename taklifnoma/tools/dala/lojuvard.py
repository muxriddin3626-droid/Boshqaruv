# «Lojuvard konvert» (lojuvard.js) rasmlari
N=", no people, no text, no letters"
W=", isolated on plain pure white background, elegant wedding stationery watercolor illustration, crisp, highly detailed"+N
R="white plaster bas relief, embossed on perfectly flat smooth plain white paper background, soft side lighting from upper left, delicate fine crisp carving, monochrome white, top view, highly detailed"+N
J=[
('lj-tepa',"symmetrical hanging floral spray ornament, large peony rose in the center with smaller roses, thin leafy branches with tiny blossoms spreading wide to the left and right and tapering down to a point, "+R,768,576,2101),
('lj-past',"symmetrical upright floral bouquet ornament, large open peony at the bottom center with roses, thin leafy branches with tiny blossoms spreading wide and rising up to a point, "+R,768,576,2102),
('lj-yon',"one single tall slender vertical climbing floral branch ornament with small blossoms, buds and thin leaves from bottom to top, "+R,448,1088,2103),
('lj-muhr',"one single round royal blue wax seal stamp with irregular melted wavy edge and a smooth empty flat circular recess in the center, glossy wax, isolated on plain white background, top view, centered, macro studio photo"+N,576,576,2104),
('lj-bog',"white wooden garden gazebo pavilion with draped white fabric and string lights, straight white aisle path leading to it lined with navy blue and white rose bouquets on both sides, tall pine trees and soft green trees behind, white sky fading to white at the top"+W,768,768,2105),
('lj-saroy2',"front view of a whole small elegant white classical palace building with a central balcony, tall arched windows and columns, royal blue watercolor sky splash behind the roof, navy blue and white flower bushes in front of it, vignette with empty white paper edges"+W,768,640,2116),
('lj-shoxcha',"one corner floral branch with navy blue leaves, small white blossoms and thin gold twigs, curving from the top right corner down to the left"+W,640,640,2107),
('lj-guldasta',"lush bouquet of white roses and white calla lilies with royal navy blue leaves and gold twigs, long hanging navy blue delphinium tails drooping downward"+W,576,896,2108),
('lj-novda',"tall vertical branch of navy blue leaves with thin gold outlines and small gold twigs"+W,448,896,2109),
('lj-kalla',"white calla lilies cluster with navy blue and gold leaves, leaning to the left"+W,640,768,2110),
]
if __name__=='__main__':
    import torch,time,os
    from gen import load
    q=load();os.makedirs('o5',exist_ok=True)
    for n,p,w,h,s in J:
        if os.path.exists(f'o5/{n}.png'): continue
        t=time.time();q(prompt=p,width=w,height=h,num_inference_steps=STEPS,guidance_scale=GS,generator=torch.Generator().manual_seed(s)).images[0].save(f'o5/{n}.png');print(n,round(time.time()-t),flush=True)
