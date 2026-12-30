exec(open('bayram3.py').read())
W=", luxury wedding scene background, calm plain area in the upper half for text, soft romantic light, photorealistic, highly detailed, no people, no text"
X=dict(
minggul=("romantic hall wall fully covered with deep red roses at the bottom and both sides, plain dark red velvet wall in the middle, many small candles on the floor, warm glow"+W,"big heart shape made of fresh red roses"+O),
pion=("soft blush cream background, huge lush pink and peach peonies arrangement at the bottom, few petals falling, airy morning light"+W,"single huge open blush pink peony flower, front view"+O),
harir=("bright white airy room with flowing sheer white tulle curtains, big window with morning sun, white roses and candles on the floor at the bottom"+W,"round bridal bouquet of white roses and pearls with long white satin ribbon"+O),
kabutar=("heavenly white marble balcony with columns and white flowers at the bottom, big soft blue sky with golden sunrise clouds"+W,"two white doves facing each other with a golden heart between them, white ribbon"+O),
oqkareta=("fairytale white palace at the end of a park alley, blooming white trees, fountains, pastel pink sunset sky"+W,"white and gold fairytale princess carriage decorated with pink roses, big golden wheels, side view"+O),
parij=("Paris at night, glowing golden Eiffel tower far away, balcony railing with pink roses at the bottom, deep blue evening sky, warm city lights"+W,"golden heart shaped love padlock with small golden key and engraved ornaments"+O),
billur=("magical blue ballroom, grand crystal staircase at the bottom, sparkling chandeliers, soft blue and silver light, fairy sparkles"+W,"sparkling crystal glass high heel slipper on a small blue velvet pillow, side view"+O),
qoraoltin=("black marble wall with thin golden veins, black and gold roses and golden candles at the bottom, dramatic luxury light"+W,"two shiny golden wedding rings interlocked with small diamonds"+O),
chiroq=("garden party at night, hundreds of warm string lights between big trees, white flowers aisle and lanterns at the bottom, dark blue sky"+W,"white metal lantern with burning candle decorated with white roses and green leaves"+O),
buxoro=("Bukhara old city at golden sunset, big turquoise domes and blue tiled arches at the bottom, warm peach sky, blooming roses in front"+W,"ornate golden oriental jug and tray with pomegranates and flowers"+O))
J=[]
for k,(b,c) in X.items(): J+=[(k+'_b',b),(k+'_c',c)]
