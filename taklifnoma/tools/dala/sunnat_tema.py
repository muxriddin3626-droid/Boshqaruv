# Sunnat to'yi: yana 12 dizayn. Rasmlar tayyor bo'lgach themes.js va designs.css ga yoziladi (ranglari bayram_tema.py dagidek hisoblanadi)
import re,bayram_tema as b
T={
'xazina':('Xazina sandig\'i','I',"Oltin, feruza va jigarrang",'#1d6f74 #06262b #ffd45e #c2402a','D','#ffdb7a','#0a272b','ertak','dust','#ffe795 #f6c844 #fff3cf','sandiq',('Umidjon',),10),
'alpomish':('Alpomish','F',"Qizil, oltin va oq",'#b3282d #5c1016 #e9c46a #2a8c94','L','#8f1f26','#fdf6ea','zarb','bird','#ffffff #f7e3c0','nishon',('Alpomish',),6),
'kema':('Kichik dengizchi','C',"Ko'k, oq va qizil",'#5cc4ee #0d5c9a #ffe08a #e2453c','L','#0d5488','#f1faff','tolqin','bubble','#ffffff #bfeaf8 #ffe08a','dengiz',('Islombek',),26),
'varrak':('Varrak','C',"Havorang, qizil va sariq",'#6cc4f2 #1f7cc9 #ffd23d #e8453c','L','#1b5f9e','#f3faff','parvoz','bird','#ffffff #e3f2ff','varrak',('Behruz',),24),
'tulpor':('Tulpor','I',"Oltin, qizil va jigarrang",'#e8853d #6d2a4f #ffcf7a #b3282d','L','#8b3a1c','#fdf5ea','sahna','dust','#ffcf7a #ffe9b8 #f0a35e','chopar',('Sardorbek',),10),
'chopon':("Zar chopon va do'ppi",'F',"Bordo, oltin va feruza",'#8c1622 #3a060d #f0cd7c #12818c','L','#8c1622','#fdf6ec','dutor','romb','#f0cd7c #a3202c #1a8c96','chopon',('Amir Temur',),4),
'tunregiston':('Registon kechasi','F',"To'q ko'k, oltin va feruza",'#2456b8 #070f2e #ffcf5c #19b5c4','D','#ffd98a','#0a1335','samarqand','star','#ffe9a8 #ffffff #7fd8e4','nurshou',('Mirzo',),8),
'palov':("To'y oshi",'L',"Yashil, sariq va jigarrang",'#e2a03a #9a4a17 #fff0c4 #3c7a4c','L','#8a4313','#fdf7ea','bayram','green','#8fb04e #e2b04a #c9d88a','qozon',('Nodirbek',),18),
'shaxmat':('Shoh yurishi','Y',"Ko'k, oltin va oq",'#24418f #0b1538 #e6c06a #ffffff','L','#24418f','#f8f6ef','baxmal','dust','#f3dc9c #ffffff #d9b362','shaxmat',('Shohruh',),4),
'yolbars':("Yo'lbars",'R',"To'q sariq, qora va yashil",'#f79a2e #d85f14 #ffe6b0 #2f7a43','L','#a8480c','#fff8ea','jungli','green','#7cc05e #a9d86e #f2b33d','panja',('Yusufbek',),16),
'avto':('Qizil mashina','R',"Qizil, qora va oq",'#3a4a9c #0b0e26 #ffd23d #e2262e','D','#ff9d8f','#10132c','zarb','dot','#ff5a5f #ffd23d #7fb2ff','fara',('Diyorbek',),8),
'fil':('Shohona fil','L',"Pushti, qizil va oltin",'#8fdcf2 #2a8fc4 #ffd76b #d8303a','L','#a3274a','#fff6f6','alla','bubble','#ffffff #bfeaf8 #ffd7e2','suvsep',('Abdurahmon',),24)}
P=b.P; q=lambda s:"'"+s+"'" if "'" not in s else '"'+s+'"'
# Dizaynlarni yozadi: themes.js da `oldin` dan oldin, surat turi ro'yxatiga, designs.css ga
def yoz(T,guruh,ev,oldin):
    izoh=f"{guruh}: yana {len(T)} dizayn"; ent=[]; css=[f"/* {izoh}: ranglari */"]
    for i,t in T.items():
        nom,f,lib,ks,m,a,bg,mu,fx,fc,och,dem,ro=t; L=lambda s:', '.join(q(c) for c in s.split())
        ent.append(f"    {i}: {{ name: {q(nom)}, group: {q(guruh)}, event: '{ev}', sehr: true, och: '{och}', seal: '', font: '{b.F[f][0]}', dress: suits({q(lib)}), colors: [{L(ks)}], music: '{mu}', fx: {{ kind: '{fx}', colors: [{L(fc)}] }}, demo: [{q(dem[0])}, '', {dem[1] if len(dem)>1 else repr('')}] }},\n"); css.append(b.rang(i,t))
    p=P+'themes.js'; s=open(p).read(); K=f"    // {izoh} (bayram.js)\n"; s=re.sub(re.escape(K)+r"(?:    \w+: .*och: .*\n)+?(?=    "+oldin+": )",'',s); s=s.replace(f"    {oldin}: {{",K+''.join(ent)+f"    {oldin}: {{",1)
    if ' '.join(T) not in s: s=s.replace(' shahzoda toychoq ',' shahzoda toychoq '+' '.join(T)+' ',1)
    if ' '.join(T) not in s: raise SystemExit("surat ro'yxati yozilmadi")
    open(p,'w').write(s)
    p=P+'designs.css'; s=open(p).read(); s=re.sub(re.escape(css[0])+r"\n(?:\[data-theme=.*\n)+\n?",'',s); s=s.replace("/* Bayram ochilishlari",'\n'.join(css)+"\n\n/* Bayram ochilishlari",1); open(p,'w').write(s)
if __name__=='__main__': yoz(T,"Sunnat to'yi",'sunnat','laylak')
