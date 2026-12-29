src=open('multfilm2.py').read(); a=src.index('J=['); b=src.index(']\nfor n,p'); src=src[:a]+'J=['+src[b:]
exec(compile(src.replace("if __name__=='__main__':","if 0:"),'m2','exec'))
import sys
M=S+"handsome young prince, short black hair, black bow tie, "; B=(130,210,480,560); NG=', crooked, asymmetric, smirk, big lips, lipstick, beard, tongue, deformed'
for s in (21,22,23): inp('m1a',f'mr{s}',B,[(195,362,405,468)],M+"gentle closed mouth smile, lips closed, symmetrical warm sweet smile, small mouth",.97,s,NG+', teeth, open mouth')
for s in (31,32,33): inp('m1a',f'ml{s}',B,[(195,362,405,472)],M+"happy charming symmetrical smile, neat white upper teeth, dimples",.95,s,NG+', wide open mouth, scream, dark mouth')
