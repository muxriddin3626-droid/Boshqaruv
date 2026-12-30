"""O'nta manzarali konvert dizayni: ro'yxat va ranglarni themes.js hamda designs.css ga yozadi. python3 tools/dala/sohil10_yoz.py"""
import os,re,json
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/')
# id: nom, ochilish, bog'ich, qog'oz shakli, shrift, ism koeffitsienti, kiyim, ranglar, gulbarg(tur, ranglar), kelin-kuyov, palitra
# palitra: bg, qog'oz, sarlavha, matn, urg'u, to'q bo'lim, ikkinchi fon, hoshiya, tugma yozuvi, lenta, muhr/tosh
L=[
('toskana',"Toskana oqshomi",'dumaloq','muhr','yirtiq','Prata',.66,"Zaytun, oltinrang va sutrang",['#6f7a3a','#d9a441','#f5ead2','#a5573a'],'petal',['#f0c24a','#d9a441','#8f9a55'],('Aziz','Kamola'),['#fdf8ec','#fffaf0','#4a3a1f','#6b5a3d','#a5573a','#2f3a1e','#f6edd8','#d9c79a','#fff','#efe0bf','#9c4a2b']),
('bugenvil',"Oq orol",'xat','novda','ark','Philosopher:ital,wght@0,400;0,700',.62,"Pushti, oq va feruza",['#c4287a','#ffffff','#2aa7ad','#f7c9dd'],'petal',['#d63a8a','#f07ab2','#ffffff'],('Jasur','Madina'),['#fffdfc','#ffffff','#7a1650','#6a4a5e','#b81f6d','#0d5a61','#eaf7f7','#bfe0e0','#fff','#f3b7d2','#c4287a']),
('gilos',"Gilos bog'i",'barg','bant','tolqin','Marck+Script',.56,"Och pushti, oq va oltin",['#f6bfd0','#ffffff','#d9b36a','#8a5a70'],'petal',['#ffd3e0','#f9b4c8','#ffffff'],('Sardor','Sevinch'),['#fff9fa','#fffdfd','#8a3557','#75566a','#b34a76','#5a2a45','#fdeef2','#f0c5d3','#fff','#f7b9cd','#d1557f']),
('alp',"Alp ertagi",'sirpan','kamar','chipta','Forum',.6,"Havorang, oq va yashil",['#8fc3e8','#ffffff','#5f8a5c','#c9d8e6'],'snow',['#ffffff','#e3f1fc'],('Bobur','Laylo'),['#fbfdff','#ffffff','#1f4a6e','#4d6479','#2f73a8','#163a4a','#eaf4fb','#bcd6e8','#fff','#cfe3f2','#2f73a8']),
('venetsiya',"Venetsiya",'yon','muhr','chipta','Playfair+Display:wght@500;700',.62,"Bordo, oltin va feruza",['#6e1730','#d8ae62','#176a70','#f3e4cf'],'dust',['#f3d08a','#ffe7b8','#e7a86f'],('Temur','Nargiza'),['#122a33','#1a3843','#f3d59b','#d9d2c0','#d8ae62','#4a1024','#173540','#4d6a70','#2b1408','#d8ae62','#8a1c36']),
('shahar',"Firuza shahar",'ravoq','tosh','gumbaz','Forum',.6,"Feruza, lojuvard va anor rang",['#18a3a8','#1f4fa3','#b3243a','#f1dcae'],'petal',['#ffffff','#f9d3cf','#f1dcae'],("Ulug'bek",'Zilola'),['#fdfaf2','#fffdf6','#0f4a6e','#4b5f6d','#0f7f8a','#0c3552','#e8f5f3','#b5d8d4','#fff','#d5b062','#12a0a8']),
('qizgaldoq',"Qizg'aldoq vodiysi",'diagonal','bant','yirtiq','Philosopher:ital,wght@0,400;0,700',.62,"Qizil, yashil va sutrang",['#d3301f','#4c7a3f','#f7eeda','#f3a08f'],'petal',['#e2402c','#f26a50','#c9281a'],('Otabek','Nilufar'),['#fffaf2','#fffdf8','#8c1d12','#6a4c42','#c22c1c','#20402a','#f8efe0','#e6cdb5','#fff','#d3301f','#c22c1c']),
('xazon',"Oltin xazon",'kitob','ip','yirtiq','Playfair+Display:wght@500;700',.62,"To'q sariq, jigarrang va oltin",['#d9772b','#6b3d20','#e8b85a','#f6e8d0'],'petal',['#e08a2e','#f0b445','#b8501f'],('Shohruh','Dildora'),['#fdf6ea','#fffaf0','#5e2f12','#6f5440','#b0561b','#3a2113','#f7e9d2','#e2c79c','#fff','#fdeccb','#a0491a']),
('tropik',"Tropik oqshom",'yelpigich','kamar','ark','Comfortaa:wght@500;700',.7,"Marjon, yashil va oltin",['#f27a66','#1f6b52','#f1c15d','#fde3d6'],'petal',['#f9a1b8','#ffd0c2','#ffffff'],('Doniyor','Sabina'),['#fff9f5','#fffdfa','#0f4d3f','#4f6860','#d2543f','#0e3f35','#fdeee6','#f3cdbd','#fff','#f27a66','#d2543f']),
('osmon',"Yulduzli osmon",'garmon','tosh','gumbaz','Marck+Script',.56,"Lojuvard, oltin va binafsha",['#1c3a8f','#f0c75a','#6a5bb8','#dfe6ff'],'star',['#ffe9a8','#ffffff','#b9c8ff'],('Mirzo','Shirin'),['#0f1c4d','#16275f','#ffe19a','#d5dcf6','#f0c75a','#0a1236','#14235a','#40559c','#221a05','#f0c75a','#f5d77e']),
]
def js(x): return json.dumps(x,ensure_ascii=False) if "'" in x else f"'{x}'"
def qator(a): return '['+', '.join(map(js,a))+']'
T=[];C=[]
for (i,nom,och,bog,qog,font,kf,dr,col,fx,fc,dm,p) in L:
    T.append(f"    /*sohil10*/ {i}: {{ name: {js(nom)}, group: 'Yangi', coast: {{ och: '{och}', bog: '{bog}', qogoz: '{qog}' }}, seal: '', font: '{font}', dress: suits({js(dr)}), colors: {qator(col)}, music: 'sohil-asl', fx: {{ kind: '{fx}', colors: {qator(fc)} }}, demo: {qator([*dm,''])} }},\n")
    bg,qg,head,txt,ac,to,ochf,yo,btn,len_,tosh=p; u=lambda n:f'url(/img/so-{i}-{n}.webp)'
    fam=font.split(':')[0].replace('+',' ')
    v={'--w':ac,'--bg1':bg,'--w2':bg,'--dark':bg,'--page':ochf,'--head':head,'--ink2':txt,'--txt':txt,'--muted':txt,'--line':yo,'--gold':'#c9a24e','--gold2':ac,'--glow':'transparent','--shade':'transparent','--tsh':'transparent','--cream':ac,'--paper':'transparent','--ism':f"'{fam}'",'--kf':kf,'--ac':ac,'--to':to,'--och':ochf,'--yo':yo,'--qog':qg,'--btn':btn,'--len':len_,'--tosh':tosh,
       '--so-zarf':u('zarf'),'--so-fon':u('fon'),'--so-novda':u('novda'),'--so-bog':u('bog'),'--so-qishloq':u('qishloq'),'--so-koshin':u('koshin'),'--so-kiyim':u('kiyim'),'--so-ramka':u('ramka'),'--so-buyum':u('buyum')}
    if bog=='bant': v['--so-bant']=u('bant')
    C.append(f'[data-theme={i}]{{'+';'.join(f'{a}:{b}' for a,b in v.items())+'}\n')
f=P+'themes.js'; s=open(f).read(); s=''.join(l for l in s.splitlines(True) if '/*sohil10*/' not in l)
a=s.index("    sohil: {"); s=s[:a]+''.join(T)+s[a:]
ids=' '.join(x[0] for x in L); s=re.sub(r"sahna: '(?:[a-z]+ )*?sohil ",f"sahna: '{ids} sohil ",s); open(f,'w').write(s)
f=P+'designs.css'; s=open(f).read(); s=re.sub(r'/\* sohil10-palitra \*/\n(?:\[data-theme=.*\n)*','',s); k=s.index('/* konvert */') if '/* konvert */' in s else len(s)
open(f,'w').write(s[:k]+'/* sohil10-palitra */\n'+''.join(C)+s[k:]); print(ids)
