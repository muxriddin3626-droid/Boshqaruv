# Beshik to'yi (yana 12): rasmlar matni. Kesish - sunnat_kes.py, ranglar - beshik_tema.py
B=", soft pastel storybook illustration, dreamy gentle light, highly detailed, calm empty area in the upper half, no people, no text, no letters"
O=", highly detailed, soft light, isolated on plain white background, small in the center with wide empty margins around, full object visible, no text, no letters"
X=dict(
gahvora=("Cozy traditional Uzbek room with carved wooden columns, colorful silk cushions and red patterned carpet at the bottom, big window with morning sun and blooming apricot branches","Traditional oriental wooden baby cradle painted with colorful flowers, with arched carrying handle bar and colorful silk blanket, side view"),
jirafa=("Pastel savanna at golden morning, round acacia trees, soft yellow grass and small flowers at the bottom, light peach sky","Cute baby giraffe plush character standing, big eyes with long lashes, small flower wreath on head"),
kit=("Calm pastel blue ocean with gentle waves and small white sailing boats at the bottom, soft pink clouds and big pale sun","Cute smiling baby blue whale toy, side view, small water fountain on top"),
asalari=("Sunny meadow with daisies and sunflowers at the bottom, small wooden beehive house, soft yellow light, light sky","Cute chubby smiling baby bee character with small transparent wings, holding tiny honey pot"),
mobil=("Elegant baby nursery with white cradle, soft beige curtains, fluffy rug and toys at the bottom, plain light wall, warm light","Baby crib mobile toy with wooden ring, hanging felt stars, moon and fluffy clouds on strings"),
boyqush=("Magical night forest with mushrooms and glowing fireflies at the bottom, soft purple and blue sky with stars","Cute fluffy baby owl sitting on a branch, big round eyes, front view"),
panda=("Misty green bamboo forest, small wooden bridge over a stream and pink blossoms at the bottom, soft light sky","Cute fluffy baby panda sitting and hugging a green bamboo stick, front view"),
kamalak=("Pastel sky kingdom above fluffy clouds, white clouds at the bottom, soft pink and blue sky, tiny golden stars","Cute plush rainbow toy with two fluffy white clouds with smiling faces at the ends"),
mushukcha=("Cozy room corner by big window, wicker basket with colorful yarn balls and knitted blankets at the bottom, warm morning light","Cute fluffy white and ginger kitten playing with a pink yarn ball, front view"),
pinetka=("Soft beige nursery shelf with folded baby blankets, teddy bear and cotton flowers at the bottom, plain cream wall, warm light","Pair of tiny knitted cream baby booties with satin ribbon bows"),
poyezd=("Toy land hills with small colorful houses, railway track and round trees at the bottom, light blue sky with small clouds","Cute colorful wooden toy steam train locomotive with one wagon with teddy bear, side view, facing right"),
pingvin=("Snowy pastel winter landscape, small igloo and snowy fir trees at the bottom, soft pink and blue sky, gentle snowfall","Cute baby penguin with red knitted scarf and hat, front view, wings open"))
J=[]
for i,(k,(b,c)) in enumerate(X.items()): J+=[('sn-'+k+'-c',c+O,576,576,900+i),('sn-'+k+'-b',b+B,576,1248,940+i)]
J+=[('sn-gahvora-d',"Seamless flat uzbek atlas ikat silk fabric, vertical colorful pattern, pink, turquoise, yellow and white, soft colors, flat front view texture, no text",576,1248,960)]

# Qayta chizilganlar (birinchisi o'rniga ishlatildi)
# ('sn-boyqush-c2',"Cute fluffy baby owl plush character sitting, big round golden eyes, soft purple and cream feathers, front view"+O,576,576,981)
# ('sn-kamalak-c2',"Cute fluffy white smiling cloud plush toy with pink cheeks, wearing tiny golden crown"+O,576,576,991)
# ('sn-mobil-c4',"Cute cream felt crescent moon toy with closed sleeping eyes and pink cheeks, hanging on a string"+O,576,576,1011
# panda: bambugi niqobga qo'lda qaytarilgan; poyezd: ko'zguda o'ngga burilgan
