# «Sevgi va tabriklar» rasmlari: fonlar va buyumlar
F=", cinematic photograph, soft romantic light, rich colors, highly detailed, no people, no text, tall vertical view"
B=", single object, isolated on plain white background, centered, whole object visible, studio photo, no text"
J=[(k+'_fon',p+F,576,1248,300+i) for i,(k,p) in enumerate({
'yulduz':"huge deep blue starry night sky with soft milky way filling most of the picture, very low horizon, dark meadow with small white wildflowers and one distant glowing cottage at the very bottom",
'shisha':"empty sandy beach at pink dawn, gentle turquoise waves with white foam, small seashells, soft peach sky filling the upper half",
'daraxt':"minimal soft peach and cream sunset sky filling almost the whole picture, very low horizon, one smooth green grassy hill at the very bottom, dreamy haze",
'qahva':"cozy cafe by the window on a rainy evening, blurred warm city lights bokeh through the wet glass, empty dark wooden table in the lower third",
'shar':"early morning sky with golden clouds filling most of the picture, seen from above, misty green valley and river far below at the bottom",
'uzuk':"dark emerald green velvet drapery backdrop with warm golden glow and tiny sparkles, empty velvet table at the bottom",
'sham':"garden path at blue dusk covered with red rose petals, leading to a flower arch with warm string lights in the distance",
'lola':"soft spring morning garden background, blurred pink cherry blossoms, light rays, pale green and pink bokeh, empty bright center",
'tort':"cozy dim room with warm golden bokeh lights and pastel balloons at the top, empty white tablecloth table in the lower third",
'yomgir':"fresh sunny garden after rain, bright rainbow in a clear blue sky, wet green grass and white daisies at the bottom"}.items())]
J+=[(n,p+B,576,576,330+i) for i,(n,p) in enumerate([
('shisha_1',"transparent glass bottle with a cork, rolled parchment letter inside, bottle lying diagonally"),
('qahva_1',"two white porcelain coffee cups side by side, heart latte art"),
('shar_1',"one red and gold striped hot air balloon with a small wicker basket"),
('uzuk_1',"closed dark red velvet ring box, small cube, front view"),
('uzuk_2',"open dark red velvet ring box with a sparkling diamond ring inside, front view"),
('sham_1',"one lit ivory pillar candle in a glass holder"),
('lola_1',"one pink tulip flower with long straight green stem and two leaves, vertical"),
('lola_2',"one coral red tulip flower with long straight green stem and two leaves, vertical"),
('tort_1',"round pink birthday cake with cream and strawberries, side view, no candles"),
('yomgir_1',"small bouquet of white daisies wrapped in kraft paper with a blue ribbon")])]

# Qayta chizilganlari:
J+=[('shisha_1',"message in a bottle, one clear glass wine-shaped bottle lying on its side closed with cork, rolled old paper scroll tied with red ribbon inside, isolated on plain white background, whole object visible, product photo, no text",576,576,351),
('uzuk_1',"small closed gift box, dark red velvet cube with closed lid and thin gold rim, front view, isolated on plain white background, centered, product photo, no text",576,576,352),
('uzuk_fon',"close-up of smooth folded dark emerald green silk satin fabric, elegant soft waves, warm golden bokeh sparkles, dark vignette, abstract background, no text, tall vertical view",576,1248,353),
('yomgir_fon',"huge vivid rainbow arc across a bright blue sky with white clouds after rain, green meadow with daisies at the bottom, sun rays, landscape photograph, no buildings, no people, no text, tall vertical view",576,1248,354)]

# --- Ikkinchi to'plam: yana 20 ta dizayn (tabrik-och.js) ---
W=", isolated on plain white background, centered, whole object visible, product photo, no text"
V=", no people, no text, tall vertical view"
o=lambda n,p,sd,w=576,h=576:(n,p+W,w,h,sd)
f=lambda n,p,sd:(n+'_fon',p+V,576,1248,sd)
J=[
f('chiroq',"magical summer night meadow with tall grass and wildflowers, dark blue forest behind, soft golden bokeh glow, starry sky",401),
f('kitob',"cozy evening room corner, blurred warm bookshelves, dark wooden table surface in the foreground, soft lamp light, bokeh",402),
f('moychechak',"sunny green meadow full of white daisies, blurred soft background, bright blue sky at the top, spring morning light",403),
f('qulf',"old stone garden wall covered with climbing pink roses and green ivy, warm sunset light, dreamy romantic",404),
f('kapalak',"endless lavender field at golden sunset, purple rows, soft pink sky, dreamy light",405),
f('kino',"empty dark cinema hall, rows of red velvet seats, warm projector light beam and dust in the air, red curtains, cinematic",406),
f('qayiq',"calm lake at night with huge full moon low over the water, silver moon reflection path on the water, dark blue mountains, stars",407),
f('xarita',"romantic old european city park at dusk seen from above, street lamps, golden lights bokeh, purple blue sky, blurred",408),
f('muzqaymoq',"pastel summer seaside, turquoise sea and pale pink sky, sandy beach, soft blurred, bright cheerful colors",409),
f('eshik',"magical white rose garden with a flower arch and stone path leading to golden sunrise light, dreamy, blooming",410),
f('salyut',"night city skyline across a wide river, colorful lights reflections on the water, large empty dark blue sky, cinematic",411),
f('oqqush',"misty calm lake at dawn, pink and peach sky, water lilies in the foreground, soft reflections, dreamy",412),
f('sovga',"soft pink party background, blurred golden bokeh lights, pastel pink wall, white table at the bottom, festive elegant",413),
f('pufak',"bright blue sky with fluffy white clouds, sun light, cheerful, soft",414),
f('qorshar',"cozy winter window at night, snow falling outside, warm golden string lights, wooden windowsill in the foreground, blurred snowy fir trees",415),
f('choy',"traditional uzbek courtyard terrace in the morning, grape vines above, carved wooden column, blue suzani tablecloth on the low table in the foreground, warm sun light",416),
f('quyosh',"sunrise over green hills and fields, low mist, golden orange sky, wide landscape photograph",417),
f('ayiq',"soft cozy bedroom corner, blurred pastel beige wall, warm fairy lights, knitted cream blanket in the foreground",418),
f('yara',"soft folded pink linen fabric with dried flowers and rose petals around the edges, top view, gentle light, empty center",419),
f('samolyot',"dreamy pastel sky above the clouds, pink and light blue sunset clouds, soft light, peaceful",420),
('eshik_1',"huge closed double door of a palace, two symmetrical ivory white wooden door leaves with golden carved ornaments, golden handles in the middle, front view, symmetrical, fills the whole frame, no text, tall vertical view",576,1248,421),
o('chiroq_1',"one empty clear glass mason jar without lid, transparent, front view",422),
o('kapalak_1',"one beautiful blue morpho butterfly with open wings, top view, symmetrical",423),
o('kino_1',"one red and white vertically striped popcorn bucket full of popcorn, front view, plain stripes only",424),
o('qayiq_1',"one small wooden rowing boat with a glowing lantern and a bouquet of white roses inside, side view",425),
o('muzqaymoq_1',"one empty crispy waffle ice cream cone standing upright, front view, pointed bottom",426),
o('muzqaymoq_2',"one single round scoop ball of pink strawberry ice cream, front view",427),
o('muzqaymoq_3',"one single round scoop ball of pale green pistachio ice cream, front view",428),
o('muzqaymoq_4',"one single round scoop ball of chocolate ice cream, front view",429),
o('oqqush_1',"one white swan swimming, side view facing right, elegant curved neck, head bent down",430),
o('sovga_1',"one square gift box with white paper and a big pink satin ribbon bow on the lid, front view",431),
o('pufak_1',"one glossy red round balloon with short string, front view",432),
o('qorshar_1',"one snow globe with a tiny cozy house with lit windows and snowy fir trees inside, round glass ball on a dark wooden base, front view",433),
o('choy_1',"one traditional uzbek porcelain teapot with blue and white cotton flower ornament, spout to the left, side view",434),
o('choy_2',"one traditional uzbek porcelain tea bowl piala with blue and white ornament, no handle, front view, filled with green tea",435),
o('quyosh_1',"one tall sunflower with green stem and leaves, front view, large yellow bloom",436,448,832),
o('ayiq_1',"one cute fluffy beige teddy bear sitting, front view, shy sad eyes, arms down",437),
]

# Qayta chizilganlari (_7, _8: tabrik_maxsus.py qirqadi)
W=", isolated on plain white background, centered, small in the frame with wide empty margins, no text"
J+=[
('qayiq_7',"full length wooden rowing boat, complete hull from bow to stern, exact side profile view, empty, brown planks, product illustration"+W,768,448,501),
('qayiq_8',"long narrow wooden gondola style boat, whole boat visible, side profile, bouquet of white roses and a small lantern on board"+W,768,448,502),
('oqqush_7',"full body white mute swan floating, entire bird visible with tail feathers and folded wings, side profile view facing right, curved S neck, wildlife photo"+W,640,576,503),
('oqqush_8',"whole white swan sitting on water, side view, complete body, elegant neck"+W,640,576,504),
('quyosh_7',"one big sunflower bloom head close-up, facing the viewer, short green stem with two leaves, isolated on plain white background, no text",512,640,505),
('muzqaymoq_fon',"sunny pastel beach, turquoise sea, pink umbrella and palm leaves on the sides, light blue sky, blurred background, summer photo, no people, no text, tall vertical view",576,1248,506)]
