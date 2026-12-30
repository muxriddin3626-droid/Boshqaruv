# 40 dizayn: themes.js yozuvlari va designs.css ranglari (kontrast hisoblab tanlanadi)
import re,sys,os,colorsys
from PIL import Image
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/')
F={'C':('Comfortaa:wght@500;700','Comfortaa,var(--sans)','--sw:700;--ss:1.55rem;--nk:.74;--ck:.64'),
'P':('Pacifico','Pacifico,cursive','--sw:400;--ss:1.75rem;--nk:.6;--ck:.56'),
'M':('Marck+Script',"'Marck Script',cursive",'--ss:2.3rem;--nk:.52'),
'Y':('Playfair+Display:wght@500;700',"'Playfair Display',var(--serif)",'--sw:500;--nk:.6;--ck:.54'),
'F':('Forum','Forum,var(--serif)','--nk:.62;--ck:.52'),
'I':('Philosopher:ital,wght@0,700;1,700','Philosopher,var(--serif)','--sw:700;--nk:.64;--ck:.56'),
'L':('Lobster','Lobster,cursive','--sw:400;--ss:2rem;--nk:.56;--ck:.52'),
'R':('Russo+One',"'Russo One',var(--sans)",'--sw:400;--ss:1.5rem;--nk:.76;--ck:.66')}
# id: nom, shrift, liboslar, k1,k2,k3,k4 (ochilish), sahifa(L/D), asosiy rang, fon, musiqa, zarra, zarra ranglari, ochilish, namuna, burchak
T={
'tugilgan':{
'suvosti':('Suv osti olami','C',"Feruza, moviy va marjon",'#3fc6d8 #0b5f94 #ffd27a #ff8a5c','L','#0b6c8f','#effbfd','tolqin','bubble','#bff1f7 #ffd27a #ff9b7a','pufak',('Samira',5),28),
'futbol':('Futbol','R',"Yashil, oq va qora",'#2fa84f #0c4a26 #ffffff #ffd23d','D','#7be08f','#0a2616','zarb','dot','#ffffff #7be08f #ffd23d','zoom',('Jasur',10),14),
'poyga':('Poyga','R',"Qizil, qora va oq",'#ff9a3d #c22a1e #2c2a33 #ffd23d','D','#ffb23d','#1c1a22','parvoz','dot','#ff5a3d #ffd23d #ffffff','haydash',('Temur',6),8),
'dino':('Dinozavr','C',"Yashil, sariq va jigarrang",'#9ed28a #3c7a4c #7cc05e #f2b33d','L','#336b3a','#f7fbec','jungli','green','#7cc05e #a9d86e #f2b33d','tuxum',('Muhammad',4),28),
'sirk':('Sirk','L',"Qizil, sariq va oq",'#d8303a #861520 #f3c14b #fff3dc','L','#a81e2b','#fff8ea','bayram','star','#ffd45e #fff3dc #ff7a6b','parda',('Imron',7),20),
'yakkashox':('Yakkashox','P',"Och pushti, och binafsha va oq",'#f7bfe0 #a98be6 #ffd98a #9fd9ff','L','#9a3fa0','#fdf4ff','ertak','star','#ffffff #ffc2ea #ffe39a','bulut',('Madina',6),28),
'shirin':('Shirinliklar olami','P',"Pushti, sariq va och yashil",'#ffb3d1 #ff7fae #fff0b3 #7fd8c9','L','#c2357a','#fff5fa','qogoz','dot','#ff7fae #7fd8c9 #ffd76b','pop',('Omina',3),28),
'uchuvchi':('Kichik uchuvchi','C',"Havorang, qizil va sutrang",'#8fd0f5 #2f7fc4 #e2453c #ffe3a8','L','#1f5f99','#f2f9ff','parvoz','bird','#ffffff #dff1ff','uchish',('Ibrohim',2),26),
'gulbogcha':("Kapalaklar bog'i",'M',"Pushti, binafsha va och yashil",'#ffc4dc #c564ac #ffe08a #a98be6','L','#a23a86','#fff6fb','bahor','butterfly','#ff8fc0 #b98bea #ffd05e','boron:kapalak',('Soliha',8),28),
'neon':('Neon disko','R',"Qora, binafsha va moviy",'#5a1fa0 #150733 #ff4fd0 #3be3ff','D','#ff8be0','#140a2b','zarb','dot','#ff4fd0 #3be3ff #ffe45e','disko',('Diyor',16),14)},
'yubiley':{
'oltinzal':('Oltin zal','Y',"Oltin, qora va sutrang",'#e3bd6a #7a5420 #fff0c4 #ffffff','L','#7a5216','#fdf8ec','vals','dust','#f3dc9c #d9b362 #fff3cf','yorish',('Karim Rahimov',60),4),
'gilam':('Qizil gilam','Y',"Qizil, qora va oltin",'#8c1622 #1c0508 #e9c46a #ffffff','D','#f0c978','#1b070b','sahna','dust','#f3dc9c #ff9d8a #fff3cf','projektor',('Dilbar Azizova',50),4),
'zumradbog':('Zumrad va orxideya','F',"Zumrad, oq va oltin",'#0f6a50 #06382b #e2c078 #ffffff','D','#ecd094','#07291f','arfa','petal','#ffffff #f3e9ff #e2c078','konvert',('Nodira Saidova',55),6),
'firuza':('Firuza oqshom','F',"Feruza, to'q ko'k va oltin",'#12617a #071a3a #ffc861 #3fc6d8','D','#ffd98a','#081b36','visol','lantern','#ffb84a #ffd98a #ef8a3e','fonar',('Rustam Olimov',70),8),
'kumush':('Olmos','Y',"Oq, kumush va havorang",'#dbe7f3 #8ea6c2 #ffffff #b9d4ee','L','#35557a','#f7fafd','olmos','star','#ffffff #cfe4ff #b9d4ee','zoom:tik',('Zuhra Karimova',60),6),
'bordogul':('Qizil atirgullar','M',"Bordo, qizil va oltin",'#7d1230 #2e0412 #e2b866 #e5486a','D','#f3c987','#24060f','ishq','petal','#c4173c #e5486a #8c1230','boron:gul',('Gulnora Yusupova',45),10),
'baxmal':("Ko'k baxmal",'Y',"Ko'k, oltin va oq",'#1d3c9a #0a1644 #e6c06a #ffffff','D','#f0d693','#0b1540','baxmal','dust','#f3dc9c #c9d8ff #fff3cf','kitob',('Shavkat Aliyev',65),4),
'pushtioltin':('Pushti oltin','M',"Och pushti, oltin va oq",'#f6d0cb #c98579 #ffe9c9 #e8a598','L','#99483f','#fff7f4','bal','dot','#e8a598 #f3dc9c #ffffff','pop',('Malohat Tosheva',50),26),
'ayvon':("Bog' ayvoni",'I',"Yashil, jigarrang va sutrang",'#c9b66f #6b6a2c #ffd98a #8fb04e','L','#5b5a1f','#fbf8ea','dutor','green','#8fb04e #c9b04a #6f9a3e','boron:barg',('Abdulla ota',80),12),
'kechki':('Mushaklar kechasi','F',"To'q ko'k, oltin va kumush",'#1c3270 #060b24 #ffcf5c #ff7a9a','D','#ffd98a','#080f2c','tun','star','#ffcf5c #ff7a9a #8fd0ff','mushak',('Sardor Qodirov',40),10)},
'sunnat':{
'gumbaz':('Moviy gumbaz','F',"Moviy, oltin va oq",'#18a0b4 #0d4f8c #f3d48a #ffffff','L','#0c5a80','#f3fafc','samarqand','romb','#18a0b4 #f3d48a #2f6fc4','koshin',('Abdulloh',''),8),
'karvon':("Ipak yo'li karvoni",'I',"Sariq, jigarrang va qizil",'#f0b45e #a0551f #ffe6a8 #c2402a','L','#8a4313','#fdf6e8','nay','dust','#ffe6a8 #f0b45e #e09040','boron:qum',('Humoyun',''),10),
'burgut':('Burgut','F',"Havorang, oq va oltin",'#9cc6ea #3d6ea8 #f6cf7c #ffffff','L','#274f80','#f3f8fd','parvoz','bird','#ffffff #dcebfa','bulut',('Shohjahon',''),6),
'arslon':('Arslon','I',"To'q sariq, oltin va jigarrang",'#f7a440 #a83e16 #ffe08a #ffffff','L','#8f3b10','#fff7ea','zarb','dust','#ffe08a #ffb95e #fff3cf','yorish',('Arslon',''),14),
'gilamcha':('Uchar gilam','F',"To'q ko'k, qizil va oltin",'#4a5bc0 #10174a #ffd36b #d8484a','D','#ffd98a','#0e1440','kecha','star','#ffe9a8 #ffffff #ffc861','uchish',('Zayniddin',''),18),
'arava':('Shohona arava','F',"Ko'k, oltin va oq",'#8ec2f0 #2350a8 #dcc08a #ffffff','L','#1f489a','#f4f8ff','vals','petal','#ffffff #ffd6e4 #cfe2ff','haydash',('Hasan va Husan',''),16),
'kashta':('Kashta','I',"Qizil, ko'k va oq",'#c4283a #7c1424 #f7e6c8 #20569a','L','#a31c30','#fdf7ea','dutor','romb','#c4283a #20569a #eab54a','parda',('Bobur',''),4),
'karnay':('Karnay-surnay','I',"Atlas, adras va yorqin rangli",'#ffc03d #e2562a #14a39a #d92f6c','L','#b23418','#fff8ea','bayram','romb','#d92f6c #14a39a #ffb52e','zarba',('Firdavs',''),18),
'qala':("Qadimiy qal'a",'F',"Qum rang, feruza va jigarrang",'#a8713c #5a3416 #e9bd76 #1f9aa8','L','#7a4718','#fbf4e6','dutor','dust','#f3d9a0 #e9bd76 #fff3cf','darvoza',('Jaloliddin',''),4),
'kutubxona':('Sehrli kitob','Y',"Zumrad, oltin va jigarrang",'#1c6a4c #0a2c22 #e9c46a #ffffff','D','#f0d38a','#0c241c','ertak','dust','#ffe39a #e9c46a #bff1d2','kitob',('Alisher',''),6)},
'beshik':{
'laylak':('Laylak','M',"Havorang, oq va och pushti",'#bfe0f7 #7fb2e2 #ffe3b0 #ffc2d0','L','#2f6596','#f5fafe','alla','green','#ffffff #cfe6c0 #ffe3b0','haydash:parvoz',('Yusuf',''),28),
'quyon':('Quyoncha','P',"Och yashil, oq va pushti",'#d5ecc2 #8fc49a #ffd1dc #ffffff','L','#3f7a4e','#f8fcf3','bahor','petal','#ffc2d3 #ffffff #ffe39a','boron:gul',('Hadicha',''),30),
'filcha':('Filcha','C',"Kulrang, oq va sariq",'#cfe5df #93b5b0 #ffe08a #ffc9b8','L','#42635f','#f7fbfa','quticha','bubble','#cfe5df #ffe08a #ffc9b8','pop',('Umar',''),30),
'moviy':('Moviy osmon','C',"Havorang, oq va oltin",'#a9d8f7 #5c9fdc #ffffff #ffd98a','L','#2b659c','#f3f9ff','oydin','bird','#ffffff #e3f2ff','uchish',('Ali',''),30),
'pushtigul':('Pushti atirgul','M',"Och pushti, oq va marvarid",'#fbd9e0 #e8a3b4 #fff3dc #f4b8c6','L','#a8435f','#fff8f9','alla','petal','#f8b9c8 #ffffff #fbd9e0','quti',('Muslima',''),28),
'qozi':("Qo'zichoq",'P',"Och yashil, havorang va oq",'#c9e6f6 #8ec2dd #cfe8a8 #ffffff','L','#2d6b84','#f6fcfd','nay','bubble','#ffffff #cfe8a8 #ffe39a','bulut',('Ismoil',''),30),
'yulduzcha':('Oy allasi','M',"To'q ko'k, oltin va oq",'#2c3f8a #101a4a #ffe08a #ffffff','D','#ffe3a0','#111a47','oydin','star','#ffe9a8 #ffffff #c9d8ff','yorish',('Oysha',''),28),
'ordak':("O'rdakcha",'C',"Sariq, havorang va oq",'#b5e3f2 #5fb4d6 #ffd23d #ffffff','L','#1f6684','#f4fbfe','quticha','bubble','#d5f2fb #ffe88a #ffffff','pufak',('Zakariyo',''),30),
'ormon':("Bug'ucha",'I',"Jigarrang, yashil va sutrang",'#dfe0b8 #92a56b #e9b98a #ffffff','L','#5b5427','#faf9ee','dala','leaf','#c9a45e #92a56b #e9b98a','boron:barg',('Imona',''),24),
'karusel':('Karusel','P',"Och pushti, sutrang va oltin",'#f7c5cf #d98a9e #fbe3a8 #ffffff','L','#a5405d','#fff8f5','quticha','dot','#f7c5cf #fbe3a8 #ffffff','parda',('Asal',''),26)},
'nikoh':{
'minggul':('Ming bir atirgul','M',"Qizil, bordo va oltin",'#8f0f26 #35040e #f0c376 #e0304c','D','#f6cf90','#23050c','ishq','petal','#d81f3e #f0506a #f0c376','yurak',('Jahongir','Robiya'),14),
'pion':('Pion guli','M',"Och pushti, shaftoli va oq",'#f6b9bd #d9808f #fff0dc #ffffff','L','#a34459','#fff8f5','bahor','petal','#f8bfc6 #ffffff #fbd9b8','gulochil',('Bekzod','Dilnoza'),28),
'harir':('Kelin hariri','F',"Oq, marvarid va oltin",'#f3ebe2 #cdbba6 #e3bd78 #ffffff','L','#75583a','#fdfaf6','arfa','petal','#ffffff #f7eee2 #ecd9ba','harir',('Azizbek','Shahnoza'),20),
'kabutar':('Oq kabutarlar','F',"Oq, havorang va oltin",'#c4def5 #7fa9d6 #f3cf86 #ffffff','L','#2c5a8a','#f6faff','oydin','bird','#ffffff #e6f1fc','bulut',('Otabek','Nigora'),16),
'oqkareta':('Oq kareta','M',"Och pushti, oq va oltin",'#f7d3dc #dc9fb4 #ecca8c #ffffff','L','#93476a','#fff8fa','vals','petal','#ffffff #fbd0dc #f6e2ba','haydash',('Sanjar','Malika'),22),
'parij':('Parij oqshomi','Y',"To'q ko'k, pushti va oltin",'#24397c #0a1238 #ffd27a #ff9fb8','D','#ffdc9a','#0c1438','visol','dust','#ffd27a #ffe9b8 #ffb3c6','mushak',('Doniyor','Kamola'),6),
'billur':('Billur tufli','F',"Havorang, kumush va oq",'#5f95dc #1c3f8a #d9ecff #ffffff','D','#cfe6ff','#122a5e','ertak','star','#ffffff #cfe8ff #a9cdfb','zoom:tik',('Ulugbek','Sevara'),18),
'qoraoltin':('Qora oltin','Y',"Qora, oltin va oq",'#1d1a16 #060505 #e8c067 #ffffff','D','#f1d28c','#0f0d0a','sahna','dust','#f3dc9c #d9b362 #fff3cf','ikki',('Shohruh','Laylo'),2),
'chiroq':("Chiroqlar bog'i",'M',"Yashil, oq va oltin",'#1f4a45 #08201f #ffce7a #ffffff','D','#ffdf9f','#0a2422','kecha','dust','#ffd98a #ffb84a #fff3cf','fonar',('Farrux','Zarina'),16),
'buxoro':('Buxoro oqshomi','F',"Feruza, oltin va shaftoli",'#148a96 #0c4a66 #f4cb82 #ffffff','L','#0c5c6c','#fdf7ee','samarqand','romb','#f4cb82 #2aa5b0 #f1a583','koshin',('Sirojiddin','Madina'),6)},
}
G={'nikoh':'Yangi','tugilgan':"Tug'ilgan kun",'yubiley':'Yubiley','sunnat':"Sunnat to'yi",'beshik':"Beshik to'yi"}
h=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5)); x=lambda t:'#%02x%02x%02x'%tuple(max(0,min(255,round(v))) for v in t)
mix=lambda a,b,k:x([u*(1-k)+v*k for u,v in zip(h(a),h(b))])
def lum(c):
    v=[u/255 for u in h(c)]; v=[u/12.92 if u<=.04045 else((u+.055)/1.055)**2.4 for u in v]; return .2126*v[0]+.7152*v[1]+.0722*v[2]
def cr(a,b): a,b=sorted((lum(a),lum(b))); return (b+.05)/(a+.05)
def upto(c,bg,r):
    t='#000000' if lum(bg)>.3 else '#ffffff'; k=0
    while cr(mix(c,t,k),bg)<r and k<1: k+=.04
    return mix(c,t,k)
rgba=lambda c,a:'rgba(%d,%d,%d,%s)'%(*h(c),a)
def rang(i,t):
    nom,f,_,ks,m,a,bg,*_,och,dem,ro=t; k1,k2,k3,k4=ks.split(); L=m=='L'
    dark=mix(bg,k1,.12) if L else mix(bg,'#000000',.3); page=mix(bg,k1,.45) if L else mix(bg,'#000000',.6)
    base='#3d3a42' if L else '#f4f0ea'; W=dark
    head=upto(a,W,5.5); txt=upto(mix(base,a,.22),W,7); mut=upto(mix(base,a,.4) if L else mix(base,bg,.3),W,4.9)
    gold=k3 if not L and lum(k3)>.3 else ('#d2a04a' if L else '#d9b362'); g2=upto('#8c5f14' if L else gold,W,4.8)
    cream=a if L else gold; w='#ffffff' if L else mix(bg,'#000000',.3)
    cream=upto(cream,'#ffffff' if L else w,4.8)
    p=f'{P}img/sz-{i}-b.webp'; dk=not L
    if os.path.exists(p):
        im=Image.open(p).convert('L').resize((36,78)); v=im.crop((3,8,33,38)).tobytes(); dk=sum(v)/len(v)<152
    if dk: hc,hg,so,tq='#ffffff',mix(k3,'#ffffff',.45),f"0 2px 12px {rgba(mix(k2,'#000000',.7),.95)},0 0 4px {rgba(mix(k2,'#000000',.7),.85)}",rgba(mix(k2,'#000000',.55),.55)
    else:
        hl=mix(bg,'#ffffff',.5) if L else '#ffffff'; hc=upto(a if L else k2,hl,8); hg=upto('#8c5f14',hl,5.6); so=f'0 0 14px {hl},0 0 5px {hl}'; tq=rgba(hl,.68)
    fam=F[f][1]
    return (f"[data-theme={i}]{{--sfon:url(/img/sz-{i}-b.webp);--gul:url(/img/sz-{i}-c.webp);--k1:{k1};--k2:{k2};--k3:{k3};--k4:{k4};--w:{w};--bg1:{bg};--w2:{bg};--dark:{dark};--page:{page};--head:{head};--ink2:{mut};--txt:{txt};--muted:{mut};"
     f"--line:{rgba(a if L else gold,.32)};--gold:{gold};--gold2:{g2};--cream:{cream};--paper:{'#fff' if L else 'rgba(255,255,255,.06)'};--sh:{fam};--nom:{fam};{F[f][2]};--ro:{ro}px;--hc:{hc};--hg:{hg};--soya:{so};--tq:{tq};--ct:{rgba(upto(a,'#ffffff',6.5),.8) if L else rgba(mix(k2,'#000000',.6),.74)}}}")
if __name__=='__main__':
    q=lambda s:"'"+s.replace("'","\\'")+"'" if "'" not in s else '"'+s+'"'
    ent={'nikoh':[],0:[]};css=['/* Yana 40 ta bayram va 10 ta nikoh dizayni: ranglari */'];ids=[]
    for ev,d in T.items():
        for i,t in d.items():
            nom,f,lib,ks,m,a,bg,mu,fx,fc,och,dem,ro=t; ids.append(i)
            col=', '.join(f"'{c}'" for c in ks.split()); fc=', '.join(f"'{c}'" for c in fc.split())
            nk=ev=='nikoh'; ent['nikoh' if nk else 0].append(f"    {i}: {{ name: {q(nom)}, group: {q(G[ev])}, "+('' if nk else f"event: '{ev}', ")+f"sehr: true, och: '{och}', seal: '', font: '{F[f][0]}', dress: suits({q(lib)}), colors: [{col}], music: '{mu}', fx: {{ kind: '{fx}', colors: [{fc}] }}, demo: [{q(dem[0])}, {q(dem[1]) if nk else repr('')}, {repr('') if nk else dem[1] or repr('')}] }},")
            css.append(rang(i,t))
    p=P+'themes.js'; s=open(p).read(); s=re.sub(r"(?m)^    // (?:40 bayram|10 nikoh).*\n(?:    \w+: .*och: .*\n)+",'',s)
    s=s.replace("    shampan: {","    // 40 bayram dizayni: ochilishi `och` dan (bayram.js)\n"+'\n'.join(ent[0])+"\n    shampan: {",1)
    s=s.replace("    tovus: {","    // 10 nikoh dizayni (bayram.js)\n"+'\n'.join(ent['nikoh'])+"\n    tovus: {",1)
    s=re.sub(r"beshik ayiqcha (.*?)multfilm raqs",lambda m:'beshik ayiqcha '+' '.join(ids)+' multfilm raqs',s); open(p,'w').write(s)
    p=P+'designs.css'; s=open(p).read(); s=re.sub(r"/\* Yana 40 ta.*\n(?:\[data-theme=.*\n)+",'',s); s=s.replace("\n/* Bayram ochilishlari",'\n'+'\n'.join(css)+"\n\n/* Bayram ochilishlari",1); s=re.sub(r'\n{3,}','\n\n',s); open(p,'w').write(s)
