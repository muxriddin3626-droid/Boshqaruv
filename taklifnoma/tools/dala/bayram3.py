# 40 bayram dizayni rasmlari: nima chizilishi (bayram2.py usulida)
import re
K=", vertical, large calm empty space in the upper half, subject in the lower third, soft cinematic light, no text, no people"
O=", cute 3d render product photo, isolated on plain light grey background, centered, whole object visible, no text"
L={
# tug'ilgan kun
'suvosti':("magical underwater kingdom, coral castle and colorful fishes near the bottom, sun rays through turquoise water, pearls and seashells","smiling orange clownfish"),
'futbol':("huge football stadium at night, bright green pitch, glowing floodlights and confetti in the air, view from the pitch","classic black and white soccer ball"),
'poyga':("race track finish line at golden sunset, checkered pattern on asphalt, grandstands, orange sky","shiny red toy sports race car, side view facing right"),
'dino':("prehistoric jungle valley, friendly long neck dinosaurs far away, volcano, ferns, soft morning mist, pixar style","adorable green baby dinosaur sitting"),
'sirk':("vintage circus arena inside a striped red and cream big top tent, string lights, round stage with stars, spotlight","vintage carousel horse with golden pole and red saddle"),
'yakkashox':("dreamy pastel land above the clouds, big rainbow, sparkling stars, pink and lilac clouds, crystal castle small at the bottom","adorable white baby unicorn with rainbow mane and golden horn"),
'shirin':("candy land landscape, chocolate river, giant lollipops, gingerbread house, cotton candy trees, pink sky","giant round rainbow swirl lollipop with a pink ribbon bow"),
'uchuvchi':("bright blue sky over fluffy white clouds, tiny green hills and rivers far below, paper planes, sunny, airy","cute vintage red and cream toy propeller airplane, side view facing right, flying"),
'gulbogcha':("enchanted fairy garden, giant pink flowers, glowing mushrooms, small wooden door in a tree, golden light","beautiful pink and violet butterfly with open wings, top view"),
'neon':("neon dance club stage, purple and cyan laser beams, glossy reflective floor, light haze, synthwave","shiny silver mirror disco ball"),
# yubiley
'oltinzal':("grand golden royal ballroom, marble floor, tall columns, crystal chandeliers glowing, warm luxury","golden trophy cup with laurel wreath and star"),
'gilam':("elegant red carpet staircase with golden rope barriers, dark burgundy hall, warm spotlights, gold sparkles","shiny five pointed golden star award on a small black pedestal"),
'zumradbog':("luxury emerald green wall with golden art deco arch, lush green leaves and white orchids at the bottom, golden candles","elegant bouquet of white orchids and emerald leaves with golden ribbon"),
'firuza':("Samarkand Registan square at blue night, turquoise domes, starry sky, warm lights at the bottom","ornate glowing golden oriental lantern with turquoise glass"),
'kumush':("elegant white and silver banquet hall, crystal chandeliers, white roses, frosted sparkles, icy light","large sparkling round brilliant cut diamond"),
'bordogul':("dark burgundy background, lush red roses and peonies arrangement at the bottom, golden candles, moody luxury","luxury bouquet of deep red roses tied with golden ribbon"),
'baxmal':("royal blue velvet drapery background, golden ornate table with white flowers and candles at the bottom, luxury","antique royal blue leather book with golden ornaments and golden clasp"),
'pushtioltin':("rose gold and blush pink party decoration, balloon garland, white peonies, sequin wall, elegant","bunch of shiny rose gold and pearl balloons with ribbons"),
'ayvon':("traditional uzbek carved wooden veranda with grape vines at sunset, low table with fruits, bread and teapot, mountains far away","traditional uzbek blue and white porcelain teapot with cotton ornament"),
'kechki':("night city skyline over a calm river, big golden fireworks in the dark blue sky, reflections in water","golden fountain firework sparkler ball burst ornament, metallic"),
# sunnat to'yi
'gumbaz':("blue tiled oriental madrasah courtyard with a big turquoise dome, golden morning light, reflecting pool, roses","embroidered round uzbek skullcap with golden and blue ornaments"),
'karvon':("golden desert dunes at sunset, caravan of camels far away, ancient silk road city silhouette, big sun","decorated camel with colorful woven saddle and tassels, side view facing right, standing"),
'burgut':("majestic snowy mountain peaks at sunrise, golden clouds in the valley, pine trees at the bottom, epic","majestic golden eagle with wings wide open, front view"),
'arslon':("african savanna at golden sunset, rocky cliff at the bottom, acacia trees, big glowing sun","proud young lion sitting with small golden crown"),
'gilamcha':("arabian night city with golden domes and glowing windows, deep blue starry sky, big moon, clouds","flying magic carpet with red and gold oriental pattern and golden tassels, floating, side view"),
'arava':("fairytale road leading to a white and blue royal palace, blooming trees, blue sky, golden gates","royal blue and gold fairytale carriage with big golden wheels, side view facing right"),
'kashta':("beige wall with red and blue uzbek suzani embroidery arch frame, pomegranates and flowers on a table at the bottom","ceramic plate with traditional uzbek red and blue floral ornament"),
'karnay':("festive oriental town square with colorful flags and silk ribbons, old city gates, sunny blue sky, flower petals","traditional round frame drum doira with golden rings and ornaments"),
'qala':("ancient Khiva fortress clay walls and turquoise minaret at golden sunset, calm sky, palm shadows","ornate round golden shield with turquoise stones"),
'kutubxona':("magical ancient oriental library, high shelves, floating golden dust, big window with blue night sky, warm lamps","ornate closed golden and green book with jewels, standing front view"),
# beshik to'yi
'laylak':("soft pastel morning sky, green meadow with small flowers and a cottage at the bottom, gentle clouds","white stork flying and carrying a baby bundle of white cloth in its beak, side view facing right"),
'quyon':("soft pastel spring meadow with tulips and daisies, wooden fence, pale blue sky, dreamy","fluffy white plush bunny toy with pink bow sitting"),
'filcha':("soft grey and mint nursery wall, pastel balloons and clouds, wooden toys on the floor at the bottom, minimal","cute grey plush baby elephant toy sitting with a small balloon"),
'moviy':("light blue sky, fluffy white clouds, small pastel hot air balloons, golden stars, baby boy nursery dream","cute light blue and white hot air balloon with a teddy bear in the basket"),
'pushtigul':("blush pink wall with soft pink roses and peonies at the bottom, white lace, pearls, baby girl nursery","pair of tiny pink knitted baby shoes with satin ribbons"),
'qozi':("sunny green hill with white daisies, pastel sky with little clouds, wooden gate, soft watercolor style","fluffy white baby lamb toy with a small blue bow, standing"),
'yulduzcha':("deep navy night sky with golden stars and soft clouds at the bottom, dreamy lullaby, golden moonlight","cute golden sleeping crescent moon with a nightcap and small stars"),
'ordak':("pastel blue bathroom wall, white bathtub full of foam at the bottom, soap bubbles in the air, soft light","cute yellow rubber duck"),
'ormon':("soft watercolor woodland clearing, baby fox and bunny sleeping near mushrooms at the bottom, birch trees, morning mist","adorable baby deer fawn with white spots sitting"),
'karusel':("pastel pink and cream amusement park with carousel at the bottom, string lights, cotton clouds, dreamy","pastel pink and cream miniature carousel toy with little horses, golden top"),
}
KID=", 3D animated family movie style, cute, vibrant pastel colors, bright soft light, plain empty background in the upper two thirds, everything placed at the bottom, vertical composition, no people, no text"
BIG=", luxury event invitation background, plain empty calm area in the upper half, decoration only at the bottom, soft cinematic light, photorealistic, highly detailed, no people, no text"
W=dict(
suvosti="bright turquoise underwater world, colorful coral reef, starfish and small cute fishes at the bottom, sunbeams from above, bubbles",
dino="sunny prehistoric valley with green ferns and palm trees at the bottom, cute friendly long neck dinosaur and small volcano far away, big bright sky",
ormon="soft forest clearing with cute mushrooms, daisies and a sleeping baby fox at the bottom, pale green misty birch trees",
quyon="spring meadow with pink tulips and daisies at the bottom, small white fence, big pale mint sky")
J=[]
ks=list(L)
for n,k in enumerate(ks):
    b,c=L[k]; b=W.get(k,b); kid=n<10 or n>=30 or k in('arslon','gilamcha','arava','kutubxona','karvon')
    J+=[(k+'_b',b+(KID if kid else BIG)),(k+'_c',c+O)]
