src=open('n1.py').read(); a=src.index('J=['); b=src.index(']\nif len'); 
J2='''J=[
("anor_a","many ripe pomegranates, some cut open with glowing ruby seeds, dark burgundy background, gold leaves, dutch still life, filling whole frame, macro photo"+R),
("anor_b","dark burgundy velvet wall with pomegranate branches with fruits and golden leaves hanging from the top corners and lying at the bottom, empty dark center, dramatic light"+R),
("anor_c","one pomegranate cut in half with ruby seeds and green leaves, botanical illustration, isolated on pure white background"),
("vitraj_a","tall symmetrical stained glass double window with floral rose pattern, ruby emerald sapphire and amber glass, lead lines, backlit glowing, front view filling the entire frame"+R),
("vitraj_b","sunlit cathedral-like marble hall with colorful light from stained glass falling on white floor and columns, white and pastel, empty center, soft rays, vertical"+R),
("vitraj_c","round stained glass rose window rosette, colorful glass petals, lead lines, isolated on pure white background"),
("galaktika_a","spectacular spiral galaxy with purple blue and gold nebula clouds, countless stars, vertical, cosmic"+R),
("galaktika_b","night desert dunes silhouette at the bottom under huge glowing milky way and violet nebula sky, two shooting stars, vertical photo"+R),
("galaktika_c","two interlocked glowing golden rings made of stardust and light particles, isolated on pure black background"),
("muz_a","ornate frost ice crystals pattern covering a window glass completely, white and pale blue feathers of ice, macro photo, filling the frame"+R),
("muz_b","magnificent ice palace hall with crystal arches and columns, frozen chandeliers, pale blue and white, glowing soft light, long icy floor, symmetrical, vertical"+R),
("muz_c","delicate ice crystal floral wreath, frozen white roses with frost and crystals, isolated on pure black background"),
("qogoz_a","intricate layered paper cut art, deep circular tunnel of flowers and leaves layers in coral, cream, peach and sage green, soft shadows, paper craft, symmetrical"+R),
("qogoz_b","layered paper cut art landscape at the bottom with paper mountains, river, trees and flowers in coral, peach, cream and sage green, big cream paper sun, empty cream sky, soft shadows, vertical"+R),
("qogoz_c","paper cut flowers and leaves bouquet in coral, peach and sage green, layered paper craft with soft shadows, isolated on pure white background"),
("royal_a","close up of white grand piano keyboard with fresh white and blush roses lying on the keys, soft romantic light, top view diagonal"+R),
("royal_b","elegant white grand piano in a bright white hall with tall windows and flowing white curtains, white and blush roses on the floor, piano at the bottom, empty bright wall above, vertical photo"+R),
("royal_c","musical treble clef made of golden wire decorated with blush roses and leaves, isolated on pure white background"),
'''
exec(compile(src[:a]+J2+src[b:],'n2','exec'))
