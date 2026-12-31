# Tug'ilgan kun (yana 12): rasmlar matni. Kesish - sunnat_kes.py, ranglar - tugilgan_tema.py
B=", highly detailed illustration, beautiful light, calm empty area in the upper half, no people, no text, no letters"
O=", highly detailed, soft light, isolated on plain white background, small in the center with wide empty margins around, full object visible, no text, no letters, no logo"
X=dict(
yunikorn=("Magical pastel fairy land, crystal flowers and sparkling pond at the bottom, pink and lilac sky with rainbow","Cute white baby unicorn toy standing, golden horn, pastel rainbow mane, side view"),
temirbek=("Futuristic toy workshop with glowing blue lights, friendly machines, gears and colorful buttons at the bottom, soft blue background","Cute friendly round toy robot with big glowing blue eyes, orange and white metal, waving hand, front view"),
sehrgar=("Magic theatre stage with purple velvet curtains, floating golden stars and stage lights, wooden stage floor at the bottom","White fluffy rabbit sitting inside a black magician top hat with red ribbon, golden stars"),
gishtcha=("Colorful toy city built from plastic building blocks, toy trees and houses at the bottom, clean light blue sky","Toy castle tower built from colorful plastic building blocks, red, yellow, blue, green"),
muzqaymoq=("Sweet ice cream land, hills of pink and mint ice cream with waffle cones and sprinkles at the bottom, light pink sky","Big ice cream cone with three scoops, strawberry, vanilla and mint, with sprinkles and cherry on top"),
pitsa=("Cozy italian pizzeria interior with brick oven with fire, wooden table with tomatoes and basil at the bottom, warm light","Whole round cheese pizza with tomatoes, olives and basil leaves, seen directly from above, perfect circle, top view"),
gitara=("Concert stage at night with colorful spotlights, speakers and drum set at the bottom, blue and pink light smoke","Acoustic guitar with warm wood body, standing upright, front view"),
fotoaparat=("Cozy photo studio wall with string lights and hanging blank photo cards, plants and books on a wooden table at the bottom, warm light","Vintage retro photo camera in brown leather and silver, front view"),
oyinchi=("Gamer room at night with neon purple and blue lights, big blank glowing monitor and comfortable gaming chair at the bottom","Modern game controller gamepad, purple and blue neon glowing, front view"),
atirgulli=("Elegant luxury hall with round mirror, big rose bouquets, candles and pearls on a marble table at the bottom, soft pink and cream tones","Luxurious round bouquet of pink and cream roses with pearls and satin ribbon"),
basketbol=("Outdoor basketball court at sunset, basketball hoop at the side, city skyline, orange and purple sky, court floor at the bottom","Orange basketball ball, single, front view"),
sayohat=("Beautiful tropical sea beach at golden sunset, palm trees, small wooden boat and turquoise water at the bottom","Vintage brown leather travel suitcase with straw hat on top and small globe beside it, front view"))
J=[]
for i,(k,(b,c)) in enumerate(X.items()): J+=[('sn-'+k+'-c',c+O,576,576,1100+i),('sn-'+k+'-b',b+B,576,1248,1140+i)]

# Qayta chizilganlar (birinchisi o'rniga ishlatildi): basketbol-c, sehrgar-c, oyinchi-c, gishtcha-b, temirbek-b
# ('sn-basketbol-c2',"Plain orange basketball ball with simple black curved lines only, clean smooth 3d render, blank surface"+O,576,576,1201),
# ('sn-sehrgar-c2',"Cute white baby bunny peeking out from inside of an upside down tall black top hat, red ribbon band around the hat, 3d render"+O,576,576,1202),
# ('sn-oyinchi-c2',"Cartoon retro arcade joystick toy, purple base, big red ball stick and round colorful buttons, 3d render"+O,576,576,1203),
# ('sn-gishtcha-b2',"One simple toy castle and two toy trees made of colorful plastic blocks standing on green toy base plate at the bottom, huge empty clean light blue sky above"+B,576,1248,1204),
# ('sn-temirbek-b2',"Clean futuristic hall with round glowing blue portal, big metal gears on the floor sides, soft blue light, smooth empty walls"+B,576,1248,1205)
# pitsa va basketbol doira bo'yicha kesilgan; gitara fonida nog'oradagi yozuv o'chirilgan
