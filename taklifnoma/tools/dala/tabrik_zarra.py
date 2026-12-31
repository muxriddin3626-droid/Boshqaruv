# «Zarralar» maktublari (tabrik-zarra.js): fon rasmlari matni -> tb-<id>-fon.webp
B=", dark moody cinematic scene, very soft out of focus, large empty dark center, no people, no text, no letters"
X=dict(
tilsoz="Warm dark amber glow in the center fading to deep navy darkness, faint golden dust, abstract background",
yulduzism="Deep dark blue night sky with faint milky way above black mountain silhouettes and small lake at the bottom",
gulboron="Dark crimson velvet folds in shadow with a few rose petals lying at the bottom, faint red light",
olovyurak="Dark night with glowing embers of a campfire at the very bottom, dark smoke, orange light from below",
kodyomgir="Dark black and magenta abstract digital background, faint glowing grid floor at the bottom",
puls="Dark deep burgundy background with soft pink neon light glow on a wet floor at the bottom",
mozaika="Dark teal room wall with faint warm fairy lights at the edges, soft bokeh",
nurdengiz="Dark night sea with bioluminescent blue glowing waves on the beach at the bottom, starry sky, big moon behind clouds",
oltinuzuk="Dark emerald green silk fabric folds with faint golden sparkles, elegant luxury background",
cheksiz="Deep purple and indigo night sky with soft clouds and faint aurora light",
sayyora="Dark festive blue night with colorful soft bokeh lights at the bottom and faint stars",
qoryurak="Dark blue snowy winter night, snow covered trees at the sides and bottom, soft moonlight")
J=[('tb-'+k+'-fon',v+B,576,1248,1500+i) for i,(k,v) in enumerate(X.items())]
J+=[('tb-mozaika-1',"Two coffee cups and a bouquet of colorful tulips on a wooden table by the window, bright sunset light, vivid colors, simple composition, no people, no text",576,576,1530)]
