# Yubiley (yana 12): rasmlar matni. Kesish - sunnat_kes.py, ranglar - yubiley_tema.py
B=", highly detailed realistic painting, elegant beautiful light, calm empty area in the upper half, no people, no text, no letters"
O=", highly detailed, soft light, isolated on plain white background, small in the center with wide empty margins around, full object visible, no text, no letters, no logo"
X=dict(
antiqsoat=("Luxury classic study room, dark blue walls, tall antique grandfather clock at the side, leather armchair and warm lamp at the bottom","Antique golden pocket watch open with chain, ornate engraving, front view"),
samovar=("Traditional uzbek garden terrace, low table with blue and white tea bowls, teapot, fruits and flat bread at the bottom, grape vines, warm evening light","Traditional shining golden brass samovar with small blue and white teapot on top, front view"),
rubob=("Traditional oriental courtyard with carved wooden columns and blue tiled fountain at the bottom, sunset sky, blooming trees","Traditional uzbek long neck string instrument dutar with ornate wood inlay, standing upright, front view"),
chinor=("Majestic old plane tree with golden autumn leaves by a mountain stream, wooden bench at the bottom, warm sunlight rays","Big beautiful tree with golden and green leaves and strong roots, round crown"),
qolyozma=("Ancient oriental library with wooden shelves of old books, candles and carpet at the bottom, arched window with evening light","Antique golden inkwell with white feather quill, standing on rolled parchment scroll"),
grammofon=("Retro living room of the 1970s, wooden cabinet with vintage radio and flowers, armchair at the bottom, warm light, plain wall","Vintage gramophone with big shiny golden brass horn and wooden box"),
xumo=("Golden clouds and sunrise sky with majestic blue tiled domes at the bottom, warm rays of light","Majestic golden phoenix bird with long ornate tail feathers and spread wings, front view"),
anorzor=("Pomegranate garden with ripe red fruits, clay jug and ceramic plate with pomegranates on a stone table at the bottom, soft golden light","Three ripe red pomegranates, one cut open with ruby seeds, green leaves"),
choqqi=("Majestic snowy mountain peaks at golden sunrise, calm lake and pine trees at the bottom, clear big sky","Antique golden brass compass open with lid, front view"),
ipak=("Elegant boudoir with round mirror table, white orchids, soft silk curtains and candles at the bottom, blush and cream tones","Luxury crystal perfume bottle with golden cap and white orchid flower beside it"),
kubok=("Grand marble hall with red carpet stairs, golden columns and white flower arrangements at the bottom, bright light","Big shiny golden trophy cup with two handles and laurel wreath"),
retroavto=("Scenic seaside road at sunset with cypress trees and stone wall at the bottom, big warm sky","Classic vintage 1960s convertible car, dark green, chrome details, plain, side front view"))
J=[]
for i,(k,(b,c)) in enumerate(X.items()): J+=[('sn-'+k+'-c',c+O,576,576,1300+i),('sn-'+k+'-b',b+B,576,1248,1340+i)]

# Qayta chizilganlar (birinchisi o'rniga ishlatildi): xumo-b, rubob-c, kubok-b, retroavto-c (pastki mashina kesib olingan), antiqsoat-c
# ('sn-xumo-b2',"Golden sunrise clouds over endless blooming garden valley with river at the bottom, warm rays of light, no buildings"+B,576,1248,1401),
# ('sn-rubob-c2',"Oriental oud lute, round pear shaped wooden body with carved rosette and strings, bent neck, standing upright, front view"+O,576,576,1403),
# ('sn-retroavto-c2',"Small toy model of vintage 1960s green convertible car, whole car visible, side view, far away"+O,576,576,1404),
# ('sn-kubok-b2',"Bright marble palace hall with tall windows, red carpet and white flower vases at the bottom, plain walls, golden light"+B,576,1248,1405),
# ('sn-oltinsoat-c2',"Golden pocket watch with clean white dial, roman numerals and black hands, golden chain, front view, 3d render"+O,576,576,1406),
