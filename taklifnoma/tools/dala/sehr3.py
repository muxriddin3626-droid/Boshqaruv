src=open('n1.py').read(); a=src.index('J=['); b=src.index(']\nif len')
J2='''J=[
("tovus_d","one single complete peacock feather standing vertically, full length from quill to round eye at the top, fluffy symmetrical barbs, emerald and gold iridescent, isolated on pure white background, studio photo"),
("tovus_e","one single complete vertical peacock tail feather, eye at the top, thin stem at the bottom, centered, isolated on plain white background, realistic illustration"),
("shar_d","vast clean empty pastel peach and pink sunrise sky, only soft fluffy sea of clouds at the bottom quarter with three very tiny hot air balloons near the horizon, minimal, vertical photo"+R),
("shar_e","pastel sunrise sky, empty upper half, cappadocia valley rocks at the bottom with several small cream colored hot air balloons low above the valley, misty, vertical photo"+R),
'''
exec(compile(src[:a]+J2+src[b:],'n3','exec'))
