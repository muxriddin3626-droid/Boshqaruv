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
