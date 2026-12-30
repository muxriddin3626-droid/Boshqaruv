# palitralar (CSS) va themes.js qatorlari
import re
import os; P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/')
S='Cormorant+Garamond:ital,wght@0,500;1,500'
# id: nom, och, san, das, juft, art, shrift(url,css,o'lcham), liboslar, ranglar, fx, ismlar, shakl, palitra[bg,bg2,bg3,head,txt,muted,acc,accT,gold,line,soya]
T=[
('chinni',"Moviy chinni",'sinish','burchak','zina','gl-juft2',"Changini arting, surat ochiladi",('Marck+Script',"'Marck Script'",1),"Moviy, oq va oltin",['#ffffff','#2f5fb0','#8fb2e2','#d3ab57'],('petal',['#ffffff','#a9c4ee','#5f8bd0']),('Jasur','Malika'),'50%',['#f8fafd','#e6eefa','#ffffff','#1f468f','#3b4a66','#66748f','#2f5fb0','#fff','#c79a45','rgba(47,95,176,.3)','rgba(30,60,120,.35)']),
('zargar',"Zumrad xazina",'diafragma','qator','marjon','gl-juft3',"Baxmalni arting, xazina ochiladi",('Playfair+Display:wght@500;700',"'Playfair Display'",.84),"Zumrad, oltin va marvarid",['#0f5a43','#d9b25c','#f6efdc','#0a2a22'],('dust',['#f3d98f','#d9b25c','#fff6dc']),('Temur','Nozima'),'50%',['#0a2f26','#0e3d31','#08261f','#f1d591','#dfe5d6','#a9bfae','#d9b25c','#0a2f26','#e5c271','rgba(229,194,113,.34)','rgba(0,0,0,.55)']),
('qirqma',"Qog'oz sehri",'qatlam','yoy','yol','gl-juft2',"Qog'oz pardani arting",('Comfortaa:wght@500;700',"'Comfortaa'",.74),"Oq, shaftoli va marjon",['#ffffff','#f7cdb5','#ee9b84','#b9c9a9'],('petal',['#ffffff','#f9d3bf','#ee9b84']),('Bobur','Sevara'),'34px',['#fdf6f0','#fbe6da','#fffaf6','#b0563f','#6c4d43','#957368','#d9775c','#fff','#e08a6f','rgba(217,119,92,.32)','rgba(150,85,60,.32)']),
('xiva',"Xiva o'ymasi",'panjara','xoch','zina','gl-juft1',"Panjarani arting, hovli ochiladi",('Forum',"'Forum'",1),"Jigarrang, oltin va feruza",['#6b3f22','#e2b268','#1c9aa0','#f6e9d2'],('dust',['#ffe0a3','#e2b268','#fff1d0']),('Sherzod','Gulnora'),'999px 999px 6px 6px',['#2f1a0f','#3a2114','#27150b','#f3cd8b','#efe0ca','#c7ab8c','#c98c42','#2a160b','#e2b268','rgba(226,178,104,.34)','rgba(0,0,0,.55)']),
('muzsaroy',"Billur qish",'erish','burchak','yol','gl-juft2',"Muzni eriting, biz shu yerdamiz",(S,"'Cormorant Garamond'",1.02),"Muzrang, kumush va oq",['#eaf5fd','#a7cdea','#c9c6ea','#6d8db5'],('snow',['#ffffff','#d5ebfb']),('Doniyor','Oydin'),'50%',['#eef6fc','#dcecf8','#f7fbff','#35608f','#4a5f7a','#70859e','#4f83b8','#fff','#7ba8d4','rgba(79,131,184,.3)','rgba(50,90,140,.32)']),
('sadaf',"Sadaf saltanati",'chiganoq','yoy','marjon','gl-juft2',"Qumni arting, marvarid topasiz",('Marck+Script',"'Marck Script'",1),"Feruza, marjon va marvarid",['#bfe6e4','#f6cfc6','#fdf6ee','#4aa3a6'],('bubble',['#ffffff','#bfe6e4','#f6cfc6']),('Aziz','Durdona'),'50% 50% 46% 46%/62% 62% 38% 38%',['#f3fbfa','#fdeeea','#e2f4f3','#1f7277','#45666a','#6d8a8c','#2f9296','#fff','#e39c8b','rgba(47,146,150,.3)','rgba(30,95,100,.32)']),
('ipakip',"Ipak kashta",'zanjir','qator','yol','gips-juft',"Ipakni suring, biz ko'rinamiz",('Bad+Script',"'Bad Script'",.82),"Och pushti, sutrang va zaytun",['#d9a5a4','#f6ebe0','#8c9168','#a85f66'],('petal',['#e7bdbb','#f6ebe0','#c98a8d']),('Ulug\\u2019bek','Shahlo'),'22px',['#fbf4ee','#f4e0dd','#fffaf6','#8c4650','#67504c','#927570','#a85f66','#fff','#b98a5a','rgba(168,95,102,.32)','rgba(120,65,65,.34)']),
('oltinsoat',"Oltin lahza",'mexanizm','xoch','soat','gl-juft3',"Vaqt changini arting",('Poiret+One',"'Poiret One'",.95),"To'q ko'k, oltin va jigarrang",['#131f3f','#d6a552','#8b5a2b','#f5e6c8'],('dust',['#ffdf9a','#d6a552','#fff0cc']),('Rustam','Ziyoda'),'50%',['#101a35','#172449','#0c142a','#f2cf8d','#e3dfd3','#a9adbd','#d6a552','#101a35','#e4b968','rgba(228,185,104,.34)','rgba(0,0,0,.55)']),
('gulxona',"Shisha gulxona",'oynaklar','qator','zina','gips-juft',"Shudringni arting",('Philosopher:ital,wght@0,700;1,700',"'Philosopher'",.94),"Yashil, oq va sariq",['#e3f0dd','#5d8f62','#ffffff','#e9cf7c'],('leaf',['#8dbb84','#c5dfb8','#ffffff']),('Sardor','Nilufar'),'999px 999px 8px 8px',['#f5faf2','#e0eeda','#ffffff','#2d5c3a','#4a5f4c','#70856f','#4a7f52','#fff','#c0a044','rgba(74,127,82,.3)','rgba(40,80,50,.32)']),
('ulugbek',"Ulug'bek osmoni",'halqalar','xoch','soat','gl-juft1',"Tunni arting, yulduzimiz chiqadi",('Forum',"'Forum'",1),"Lojuvard, oltin va oq",['#142a6b','#e6c070','#2f55b8','#ffffff'],('star',['#ffe9a8','#ffffff','#a9c0ff']),('Mirzo','Zuhra'),'50%',['#0d1a48','#13245e','#0a1437','#f4d58e','#dfe4f3','#a5b1d6','#e0b862','#0d1a48','#ecc878','rgba(236,200,120,.32)','rgba(0,0,0,.55)']),
]
s=open(P+'themes.js').read(); s=re.sub(r"    /\*gala\*/.*\n",'',s)
L=''
q=lambda v:'"'+v+'"' if "'" in v else "'"+v+"'"
for i,n,och,san,das,ju,art,f,lib,rang,fx,ism,shakl,pal in T:
    ism=[x.replace('\\u2019',"'") for x in ism]
    L+=f"    /*gala*/ {i}: {{ name: {q(n)}, group: 'Yangi', gala: {{ id: '{i}', och: '{och}', san: '{san}', das: '{das}', juft: '{ju}', art: {q(art)} }}, seal: '', font: '{f[0]}', dress: suits({q(lib)}), colors: {rang}, music: 'naqsh-asl', fx: {{ kind: '{fx[0]}', colors: {fx[1]} }}, demo: [{q(ism[0])}, {q(ism[1])}, ''] }},\n"
s=s.replace("    minggul: {",L+"    minggul: {",1)
s=re.sub(r"sahna: 'naqsh [^']*?tovus","sahna: 'naqsh "+' '.join(t[0] for t in T)+" tovus",s); open(P+'themes.js','w').write(s)
C='/* gala-palitra */'
import json,os
ICH=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'gala_ich.json')))
for i,n,och,san,das,ju,art,f,lib,rang,fx,ism,shakl,p in T:
    b,b2,b3,h,t,m,a,at,g,l,so=p; dk=i in('zargar','xiva','oltinsoat','ulugbek')
    C+=f"[data-theme={i}]{{--w:{a};--bg1:{b};--w2:{b};--b2:{b2};--b3:{b3};--dark:{b2};--page:{b3 if dk else b2};--head:{h};--ink2:{m};--txt:{t};--muted:{m};--line:{l};--gold:{g};--gold2:{g if dk else a};--glow:transparent;--shade:transparent;--tsh:transparent;--cream:{a};--act:{at};--paper:transparent;--soya:{so};--ism:{f[1]};--isk:{f[2]};--shakl:{shakl};--ich:{' '.join(f'{max(0,v-.8):.1f}%' for v in ICH[i][:4])};--nis:{ICH[i][4]}}}"
c=open(P+'designs.css').read(); c=re.sub(r"\n/\* gala-palitra \*/.*",'',c).rstrip('\n')+'\n'+C+'\n'; open(P+'designs.css','w').write(c)
