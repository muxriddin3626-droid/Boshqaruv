from PIL import Image,ImageFilter
import numpy as np
J=np.asarray(Image.open('o/juft.png').convert('RGB'),float); B=np.asarray(Image.open('o/bosh1.png').convert('RGB'),float)
H,W=J.shape[:2]
def soft(box,r):
    m=Image.new('L',(W,H)); m.paste(255,box); return np.asarray(m.filter(ImageFilter.GaussianBlur(r)),float)[...,None]/255
out=J*(1-soft((270,1285,760,1720),16))+B*soft((270,1285,760,1720),16)
for x0,x1,y0,y1,dx in ((400,505,1195,1300,-125),(590,680,1235,1300,95)):
    m=soft((x0,y0,x1,y1),7); out=out*(1-m)+np.roll(J,-dx,1)*m
Image.fromarray(out.clip(0,255).astype('uint8')).save('o/bosh.png')
