// Barcha dizaynlar ro'yxati: brauzer ham, server ham shu fayldan oladi.
// dress: dress-kod matni; colors: 4 ta rang; font: shu dizayn uchun qo'shimcha Google shrifti;
// scene: manzara foni (img/scene-<id>.svg); fx: fon animatsiyasi (fx.js);
// music: shu dizaynga mos kuy (tunes.js);
// env: konvert muqova, ravoqli manzara va tirnab ochiladigan sana (envelope.js);
// bloom: qizil konvert, yirik gulbarglar va ipak bo'limlar (bloom.js);
// kino: oq-qora kadrlar va surib ochiladigan qulf (kino.js);
// wow: 3D ochilish videosi (wow.js, tools/wow3d.py); arch: gulli ravoqli bo'limlar va zal rasmi, slot: oltin tirqishdan chiqadigan polaroid, moon: tog' ortidan ko'tariladigan oy (wow.js);
// film: qisqa multfilm va oq taklifnoma (multfilm.js); key: qulf va kalit, qandilli zal (kalit.js); glitter: yaltiroq ostidagi parda va raqs sahnasi (raqs.js); palace: nurli konvert va favvorali saroy (favvora.js); swan: oqqushli eshik va joyida turadigan qog'oz (oqqush.js; nafis: kapalakli atlas muqova);
// seal: muqovadagi belgi; mono: surat bo'lmasa, o'rniga ismlarning bosh harflari chiqadi.
(function (root) {
  const suits = (s) => `${s} liboslar kechamizga juda yarashadi.`;
  const T = {
    multfilm: { name: 'Multfilm', group: '3D', film: true, seal: '', dress: suits('Yashil, oltin va oq'), colors: ['#6f7f4a', '#c9a84c', '#ffffff', '#2f3326'], music: 'multfilm', fx: { kind: 'petal', colors: ['#f7c9cf', '#fbe9e4', '#e9a0ac'] } },
    kalit: { name: 'Oltin kalit', group: '3D', key: true, seal: '', dress: suits('Yashil, oltin va moviy'), colors: ['#7f9a72', '#cfb35f', '#a9c6c9', '#3f5a66'], music: 'kalit', fx: { kind: 'dust', colors: ['#d9b465', '#f0dca8'] } },
    nafis: { name: 'Nafis kapalak', group: '3D', swan: true, seal: '', dress: suits('Och pushti, sutrang va marvarid'), colors: ['#c49497', '#f0d6d5', '#fff6f3', '#8d5f62'], music: 'nafis-asl', fx: { kind: 'dust', colors: ['#fff3ec', '#f0c4c0'] } },
    raqs: { name: 'Raqs', group: '3D', glitter: true, seal: '', dress: suits('Qizil, qora va oq'), colors: ['#b5121f', '#17090b', '#f4e9e6', '#6d0a13'], music: 'raqs-asl', fx: { kind: 'dust', colors: ['#ff8d84', '#ffe3dc', '#d3202c'] } },
    favvora: { name: 'Favvora', group: '3D', palace: true, seal: '', dress: suits('Bordo, oltin va sutrang'), colors: ['#6d0f1f', '#d8a94f', '#f6e6d2', '#e3aeb0'], music: 'favvora', fx: { kind: 'petal', colors: ['#f7dcae', '#e9c07a', '#f6e9dc'] } },
    oqqush: { name: 'Oqqush', group: '3D', swan: true, seal: '', dress: suits('Och pushti, kumush va marvarid'), colors: ['#e9cfca', '#f7efe9', '#c9c4c4', '#a98a82'], music: 'oqqush', fx: { kind: 'dust', colors: ['#fff3ec', '#e9c9bd'] } },
    tolinoy: { name: "To'lin oy", group: '3D', wow: true, moon: true, seal: '', font: 'Oranienbaum', dress: suits('Qora, oltin va sutrang'), colors: ['#1d1716', '#8a6a3c', '#d9a654', '#f1e4d2'], music: 'dala', fx: { kind: 'dust', colors: ['#f6cf8e', '#e8a868'] } },
    bantik: { name: 'Bantik', group: '3D', wow: true, slot: true, seal: '', font: 'Great+Vibes&family=Caveat:wght@500', dress: suits('Moviy, och pushti va oq'), colors: ['#8fa3e4', '#f3c3bd', '#ffffff', '#4a5fae'], music: 'bantik-asl', fx: { kind: 'dust', colors: ['#ffffff', '#fbd3cd'] } },
    gortenziya: { name: 'Gortenziya', group: '3D', wow: true, arch: true, seal: '', font: 'Cormorant+Infant:wght@300;400', dress: suits('Bordo, och pushti va sutrang'), colors: ['#2f1526', '#7a1c42', '#c98aa6', '#f4e8da'], music: 'kecha', fx: { kind: 'dust', colors: ['#f3c9d3', '#e9c98a'] } },
    parda: { name: 'Teatr pardasi', group: '3D', wow: true, seal: '', font: 'Playfair+Display:ital,wght@0,500;1,500', dress: suits('Qizil, oltin va qora'), colors: ['#8a0a1c', '#d9a95a', '#141213', '#f6e6d6'], music: 'sahna', fx: { kind: 'dust', colors: ['#f3cf8a', '#ffdca0'] } },
    darvoza: { name: 'Samarqand darvozasi', group: '3D', wow: true, seal: '', font: 'Forum', dress: suits('Feruza, moviy va oltinrang'), colors: ['#137f97', '#0c2f6e', '#e4b85e', '#f7ecd9'], music: 'samarqand', fx: { kind: 'petal', colors: ['#f3a9a0', '#fff0e4', '#e58a8c'] } },
    uzuk: { name: 'Olmos uzuk', group: '3D', wow: true, seal: '', font: 'Cormorant:ital,wght@1,500', dress: suits('Zumrad, oltin va oq'), colors: ['#06483a', '#e0b468', '#ffffff', '#8fc7b0'], music: 'olmos', fx: { kind: 'dust', colors: ['#e9fff6', '#f0d79a'] } },
    marvarid: { name: 'Marvarid', group: '3D', wow: true, seal: '', font: 'Marck+Script', dress: suits('Och pushti, sutrang va kumush'), colors: ['#efc9bd', '#fbf0e6', '#c9c4c4', '#d79c8c'], music: 'tolqin', fx: { kind: 'bubble', colors: ['#e7b9aa', '#cf9a8a'] } },
    marmar: { name: 'Qora marmar', group: '3D', wow: true, seal: '', font: 'Poiret+One', dress: suits('Qora va oltin'), colors: ['#0d0c0b', '#e0b468', '#4a4540', '#f6e7c4'], music: 'zarb', fx: { kind: 'dust', colors: ['#f3dc9c', '#d9b362'] } },
    kitob: { name: 'Ertak kitobi', group: '3D', wow: true, seal: '', font: 'Philosopher:ital,wght@0,700;1,700', dress: suits('Binafsha, oltin va sutrang'), colors: ['#432a80', '#d3a14c', '#f8efdf', '#a78bd0'], music: 'ertak', fx: { kind: 'star', colors: ['#d3a14c', '#b99ae0'] } },
    nilufar: { name: 'Nilufar', group: '3D', wow: true, seal: '', font: 'Marck+Script', dress: suits("To'q ko'k, pushti va kumush"), colors: ['#0b2a3c', '#e58fb5', '#cfd8e2', '#2f7a56'], music: 'oydin', fx: { kind: 'dust', colors: ['#ffe08a', '#ffd0e4'] } },
    qandil: { name: 'Billur qandil', group: '3D', wow: true, seal: '', font: 'Playfair+Display:ital,wght@0,500;1,500', dress: suits('Oltin, sutrang va jigarrang'), colors: ['#d9a95a', '#f8ecd8', '#7a4a22', '#b98a5e'], music: 'bal', fx: { kind: 'dust', colors: ['#fff0cc', '#ffd890'] } },
    oy: { name: 'Oy va bulutlar', group: '3D', wow: true, seal: '', font: 'Comfortaa:wght@400;600', dress: suits('Binafsha, och pushti va oltin'), colors: ['#5a4ba0', '#efc9dc', '#f0c77e', '#ffffff'], music: 'alla', fx: { kind: 'star', colors: ['#ffe9b8', '#ffffff'] } },
    atirgul: { name: 'Atirgul', group: '3D', wow: true, seal: '', font: 'Great+Vibes', dress: suits('Pushti, bordo va sutrang'), colors: ['#e0a09a', '#6b1f30', '#f8e8df', '#4d6b3c'], music: 'bahor', fx: { kind: 'petal', colors: ['#f0b9b2', '#e08f8e', '#ffe4dc'] } },
    nur: { name: 'Oltin nur', group: 'Hashamatli', env: true, seal: 'seal-nur.webp', dress: suits('Sutrang, oltin va och shaftoli'), colors: ['#f7ead9', '#d9a95a', '#efcdb4', '#b98a5e'], music: 'nur-asl', fx: { kind: 'dust', colors: ['#e9b95c', '#f6dc9c', '#d79a3c'] } },
    kino: { name: 'Kino', group: 'Hashamatli', kino: true, seal: '', font: 'Amiri', dress: suits('Qora, oq va kulrang'), colors: ['#141312', '#8b8781', '#f3f1ec', '#c9a66b'], music: 'kino-asl', fx: { kind: 'dot', colors: ['#d9c08a', '#ffffff'] } },
    qirmizi: { name: 'Qirmizi gul', group: 'Hashamatli', bloom: true, seal: 'seal-qirmizi.svg', font: 'Unbounded:wght@300;400', dress: suits('Bordo, qizil, pushti va sutrang'), colors: ['#5a0a20', '#a3162f', '#d9707f', '#e6d3cb'], music: 'qirmizi-asl', fx: { kind: 'petal', colors: ['#7a0f2c', '#a3162f', '#4d0719'] } },
    atlas: { name: 'Atlas', group: 'Milliy', seal: 'seal-atlas.svg', mono: true, font: 'Playfair+Display:wght@500;700', dress: suits('Atlas, adras va yorqin rangli'), colors: ['#c41654', '#f6bc28', '#0e8068', '#20184a'], music: 'dutor', fx: { kind: 'romb', colors: ['#c41654', '#f6bc28', '#0e8068'] } },
    koshin: { name: 'Koshin', group: 'Milliy', seal: 'seal-koshin.svg', mono: true, font: 'Forum', dress: suits("Moviy, feruza va oltinrang"), colors: ['#123f86', '#1aa3a6', '#d9a441', '#f3e6c4'], music: 'nay', fx: { kind: 'dust', colors: ['#ecc87a', '#4cc7c4', '#fff'] } },
    suzani: { name: "So'zana", group: 'Milliy', seal: 'seal-suzani.svg', mono: true, font: 'Playfair+Display:ital,wght@0,500;1,500', dress: suits("Anor rang, ko'k va sutrang"), colors: ['#b3202c', '#274a72', '#d8963a', '#f7eedd'], music: 'dutor', fx: { kind: 'petal', colors: ['#b3202c', '#d8963a', '#d4606a'] } },
    registon: { name: 'Registon', group: 'Milliy', scene: true, seal: 'seal-registon.svg', mono: true, font: 'Forum', dress: suits("To'q qizil, oltin va binafsha"), colors: ['#6b2348', '#e0a04e', '#2b1540', '#f7e6cc'], music: 'nay', fx: { kind: 'bird', colors: ['#ffe2b0', '#f7c98a'] } },
    gulbog: { name: "Gulbog'", group: 'Zamonaviy', seal: 'seal-gulbog.svg', mono: true, font: 'Marck+Script', dress: suits('Och yashil, pushti va sutrang'), colors: ['#9db396', '#e9c3bb', '#f5e4d6', '#5c7257'], music: 'quticha', fx: { kind: 'green', colors: ['#9db396', '#e9c3bb', '#86a07f'] } },
    minimal: { name: 'Minimal', group: 'Zamonaviy', seal: '', mono: true, font: 'Unbounded:wght@300;500', dress: suits('Oq, qora va kulrang'), colors: ['#111111', '#8a8a86', '#d9d8d3', '#ffffff'], music: 'pianino', fx: { kind: 'dot', colors: ['#111', '#b9b8b3'] } },
    sakura: { name: 'Sakura', group: 'Tabiat', scene: true, seal: 'seal-sakura.svg', mono: true, font: 'Marck+Script', dress: suits('Och pushti, oq va kumush'), colors: ['#f2a9bd', '#fde4ea', '#ffffff', '#b9b4bd'], music: 'pianino', fx: { kind: 'petal', colors: ['#f7c6d2', '#f2a9bd', '#fbdfe6'] } },
    lola: { name: 'Lolazor', group: 'Tabiat', scene: true, seal: 'seal-lola.svg', mono: true, font: 'Comfortaa:wght@400;700', dress: suits('Yorqin bahoriy'), colors: ['#e2483d', '#f0a13a', '#e87a9b', '#8fbf6d'], music: 'quticha', fx: { kind: 'petal', colors: ['#e2483d', '#f0a13a', '#e87a9b'] } },
    kapalak: { name: 'Kapalaklar', group: 'Tabiat', scene: true, seal: 'seal-kapalak.svg', mono: true, font: 'Bad+Script', dress: suits('Binafsha, pushti va oq'), colors: ['#a78bd0', '#e6a6c7', '#ffffff', '#8fa9e0'], music: 'vals', fx: { kind: 'butterfly', colors: ['#a78bd0', '#e08fb7', '#8fa9e0'] } },
    dengiz: { name: 'Dengiz', group: 'Tabiat', scene: true, seal: 'seal-dengiz.svg', mono: true, font: 'Pacifico', dress: suits('Moviy, oq va qum rang'), colors: ['#1d6c80', '#8fd0d3', '#ffffff', '#ecd2a8'], music: 'arfa', fx: { kind: 'bubble', colors: ['#58b0ba', '#2f8b9b'] } },
    kuz: { name: 'Oltin kuz', group: 'Tabiat', scene: true, seal: 'seal-kuz.svg', mono: true, font: 'Philosopher:ital,wght@0,700;1,700', dress: suits("To'q sariq, jigarrang va sutrang"), colors: ['#c8502b', '#d9a63a', '#6e4526', '#f6e8cf'], music: 'pianino', fx: { kind: 'leaf', colors: ['#c8502b', '#e08a2e', '#d9a63a', '#b23a2a'] } },
    qish: { name: 'Qish ertagi', group: 'Tabiat', scene: true, seal: 'seal-qish.svg', mono: true, font: 'Playfair+Display:ital,wght@1,500', dress: suits('Oq, kumush va havorang'), colors: ['#ffffff', '#c3cdd6', '#8fb7d3', '#2d5a78'], music: 'qish', fx: { kind: 'snow', colors: ['#fff', '#fff', '#dcecf6'] } },
    yulduz: { name: 'Yulduzli tun', group: 'Sehrli', scene: true, seal: 'seal-yulduz.svg', mono: true, dress: suits("To'q binafsha, kumush va oltin"), colors: ['#231d5a', '#c9ccd8', '#e8cf8a', '#7a5aa0'], music: 'tun', fx: { kind: 'star', colors: ['#fff', '#f8e7b4', '#cfc4ff'] } },
    fonus: { name: 'Uchar fonuslar', group: 'Sehrli', scene: true, seal: 'seal-fonus.svg', mono: true, font: 'Lobster', dress: suits("Binafsha, to'q sariq va oltin"), colors: ['#58264f', '#e8553a', '#ffb347', '#fff0d6'], music: 'tun', fx: { kind: 'lantern', colors: ['#ef7a3e', '#f59b45', '#e8553a'] } },
    oltin: { name: 'Oltin asr', group: 'Sehrli', scene: true, seal: 'seal-oltin.svg', mono: true, font: 'Poiret+One', dress: suits('Qora va oltin'), colors: ['#101010', '#d9b362', '#f3dc9c', '#ffffff'], music: 'vals', fx: { kind: 'dust', colors: ['#f3dc9c', '#d9b362', '#fff3cf'] } },
    bordo: { name: 'Bordo', group: 'Ipak', seal: 'seal.webp', dress: suits('Bordo, qora va sutrang'), colors: ['#4a1424', '#141213', '#f4efe8', '#b98a8f'], music: 'arfa', fx: { kind: 'dust', colors: ['#e3c896', '#f3dcae'] } },
    zumrad: { name: 'Zumrad', group: 'Ipak', seal: 'seal.webp', dress: suits('Zumrad, oltin va sutrang'), colors: ['#0c4437', '#c9a66b', '#f4efe8', '#141213'], music: 'arfa', fx: { kind: 'dust', colors: ['#e3c896', '#f3dcae'] } },
    tun: { name: 'Tun', group: 'Ipak', seal: 'seal.webp', dress: suits("To'q ko'k, kumush va oq"), colors: ['#182a58', '#b9c0cc', '#ffffff', '#141213'], music: 'tun', fx: { kind: 'dust', colors: ['#dfe6f7', '#e3c896'] } },
    shampan: { name: 'Shampan', group: 'Ipak', seal: 'seal.webp', dress: suits('Shampan, sutrang va jigarrang'), colors: ['#e0c9ae', '#f7efe4', '#6b4a2f', '#c9a66b'], music: 'vals', fx: { kind: 'dust', colors: ['#b98a4c', '#d9b27a'] } },
  };
  // Orqa foni olingan surat qayerga tushadi (dala.js): dala - oy ostidagi bug'doyzor, sahna - bosh sahifa manzarasi, ramka - ramkadan chiqib turadi.
  // Bantik ro'yxatda yo'q: polaroidda surat butunligicha turadi.
  const CUT = {
    dala: 'tolinoy',
    sahna: 'multfilm raqs nur kino qirmizi atlas darvoza parda registon sakura lola kapalak dengiz kuz qish yulduz fonus oltin bordo zumrad tun shampan',
    ramka: 'kalit nafis favvora oqqush gortenziya uzuk marvarid marmar kitob nilufar qandil oy atirgul koshin suzani gulbog minimal',
  };
  for (const [kind, ids] of Object.entries(CUT)) for (const id of ids.split(' ')) T[id].cut = kind;
  if (typeof module !== 'undefined') module.exports = T;
  else root.THEMES = T;
})(this);
