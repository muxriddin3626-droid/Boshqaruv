W=", isolated, centered, front view, plain white background, no text"
F=", horizontal ornamental frieze border, seamless repeating pattern, front view, evenly lit, no text"
D=", flat wall texture seen straight from the front, evenly lit, full frame, no text"
V=", tall vertical view, wide pale empty path in the center, large empty sky at the top, dreamy, no people, no text"
M={ # material
'chinni':("white glazed porcelain with hand painted cobalt blue flowers and thin gold rim",
  "blue and white porcelain painting of a riverside garden palace with blue trees and flowers, white sky, delicate cobalt brush strokes",
  "porcelain vase with cobalt blue painted flowers, full of white and blue peonies","glossy white porcelain tiles with small cobalt blue floral painting"),
'zargar':("gold filigree jewelry with emeralds and small pearls",
  "emerald green palace hall with golden columns and golden filigree, green velvet, warm glow, polished floor path",
  "bouquet of flowers made of gold filigree, emeralds and pearls, jewelry brooch","dark emerald green velvet with fine embossed golden damask ornament"),
'qirqma':("white layered paper cut art with intricate lace cutouts and soft shadows",
  "layered paper cut diorama of a flower forest and a small castle, white and peach paper layers, soft light from inside, depth",
  "bouquet of paper flowers, layered paper cut art, white, peach and coral","white paper with intricate lace paper cut floral ornament, soft shadows"),
'xiva':("carved walnut wood with deep arabesque floral carving",
  "courtyard of an old Khiva madrasa with carved wooden columns and turquoise tiles, warm golden evening light, stone path",
  "carved walnut wood bouquet of flowers and pomegranates, deep relief","carved walnut wood door panel with deep islamic arabesque floral carving"),
'muzsaroy':("clear ice crystal and frost, sparkling, pale blue",
  "magical ice palace with crystal towers, snowy garden with frozen white trees, pale blue and lilac dawn, snow path",
  "bouquet of flowers made of clear ice and frost crystals, pale blue","pale blue frosted ice surface with delicate frost fern patterns"),
'sadaf':("iridescent mother of pearl shells and white pearls",
  "underwater palace made of shells and coral, turquoise water, rays of light from above, sandy path, soft bubbles",
  "bouquet of white coral, seashells and pearls, iridescent","iridescent mother of pearl inlay mosaic with floral ornament, soft pink and aqua"),
'ipakip':("silk thread hand embroidery, satin stitch roses and leaves, visible threads",
  "silk thread embroidery picture of a rose garden with a small palace, visible stitches, dusty rose, cream and olive colors",
  "embroidered bouquet of roses, silk satin stitch, visible threads, dusty rose and olive","dusty rose silk fabric with fine tone on tone floral embroidery"),
'oltinsoat':("polished brass clockwork gears and ornate golden scrolls",
  "interior of a giant ornate clock tower, golden gears and big round glass window with sunset light, walkway in the center",
  "bouquet of flowers made of brass gears and golden metal petals","dark navy blue enamel with fine golden engraved clockwork ornament"),
'gulxona':("white wrought iron with climbing green vines and white jasmine flowers",
  "inside of a victorian glass greenhouse, lush green tropical plants and white orchids, sunlight through the glass roof, stone path",
  "lush bouquet of white orchids, jasmine and monstera leaves","pale green glass with soft blurred leaves behind it, dew drops"),
'ulugbek':("golden astrolabe rings with engraved stars on deep lapis blue",
  "ancient observatory on a hill in Samarkand with turquoise dome, giant starry night sky with golden constellations, path with lanterns",
  "bouquet of golden stars, moon flowers and lapis blue petals","deep lapis lazuli stone with golden constellation lines and small stars"),
}
J=[]
for i,(k,(m,s,g,d)) in enumerate(M.items()):
    J+=[(f'h_{k}_sahna',s+V,576,1248,100+i),(f'h_{k}_ramka',"empty round ring frame made of "+m+", nothing inside"+W,704,704,200+i),
        (f'h_{k}_ark',"empty arch gate with two columns made of "+m+", empty opening"+W,640,768,300+i),(f'h_{k}_gul',g+W,640,640,400+i),
        (f'h_{k}_friz',m+F,1088,384,500+i),(f'h_{k}_devor',d+D,512,1088,600+i)]
J+=[('h_juft1',"uzbek groom in long golden embroidered velvet robe and bride in white dress with long embroidered veil, walking hand in hand away from the viewer, seen from behind, full body, delicate watercolor illustration, plain white background",704,960,701),
('h_juft2',"bride in white ball gown with long veil and groom in white tuxedo, walking hand in hand away from the viewer, seen from behind, full body, delicate watercolor illustration, plain white background",704,960,702),
('h_juft3',"bride in elegant silk dress with long train and groom in dark green suit, walking arm in arm away from the viewer, seen from behind, full body, delicate watercolor illustration, plain white background",704,960,703)]

# Qayta chizilganlari (o'sha nomlar, boshqa tavsif):
# W=", single small object in the middle, wide empty white margins on all sides, plain white background, front view, no text"
# V=", tall vertical view, wide pale empty path in the center, large empty sky at the top, dreamy, no people, no text"
# J=[('h_chinni_sahna',"blue and white painting on porcelain, Samarkand palace garden with turquoise dome and tall arch, cypress trees, blue roses, delicate cobalt brush strokes"+V,576,1248,151),
# ('h_zargar_gul',"small brooch bouquet of golden filigree flowers with emeralds and pearls"+W,640,640,152),
# ('h_qirqma_gul',"small bouquet of layered paper cut flowers and leaves, white, peach and coral paper craft"+W,640,640,153),
# ]
# W=", single small object in the middle, wide empty white margins on all sides, plain white background, front view, no text"
# J=[('h_oltinsoat_gul',"round ornate rosette made of golden brass gears and golden leaves, steampunk brooch"+W,640,640,161),
# ('h_ulugbek_gul',"golden armillary sphere on a small stand, lapis blue enamel details"+W,640,640,162),
# ('h_xiva_gul',"small carved walnut wood flower rosette with leaves, deep relief"+W,640,640,163),
# ('h_gulxona_ark',"free standing slim garden arch covered with white jasmine and green vines, empty inside, isolated, centered, plain white background, front view, no text",640,768,164),
# ('h_ulugbek_sahna',"starry night sky with golden constellations and milky way over a Samarkand palace with turquoise dome in the center, long stone garden path with lanterns leading to it, cypress trees, tall vertical view, no people, no text",576,1248,165)]
