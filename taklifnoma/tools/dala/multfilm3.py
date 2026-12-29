import re
src=open('multfilm2.py').read(); a=src.index('J=['); b=src.index(']\nfor n,p'); 
src=src[:a]+'''J=[("r2","macro product photo of an open dark red velvet ring box with a gold diamond engagement ring inside, sparkling, dark blue night background with warm golden bokeh",576,1248,31),
("b2","macro photo of dense bouquet of fresh red, pink and white roses filling the frame, dark blue night background, studio flower photography",576,1248,32),
("r3","open red velvet jewelry box with one shining diamond ring standing in the slot, front view, centered, dark blue background, golden bokeh lights, 3D render",576,1248,33)'''+src[b:]
exec(compile(src.replace("if __name__=='__main__':","if 0:"),'m2','exec'))
inp('w1','w1s',(470,50,680,260),[(538,165,606,200)],S+"handsome groom, short black hair, happy big smile showing white teeth",.92,5)
