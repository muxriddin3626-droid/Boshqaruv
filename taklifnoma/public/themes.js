// Barcha dizaynlar ro'yxati: brauzer ham, server ham shu fayldan oladi.
// dress: dress-kod matni; colors: 4 ta rang; font: shu dizayn uchun qo'shimcha Google shrifti;
// scene: manzara foni (img/scene-<id>.svg); fx: fon animatsiyasi (fx.js);
// music: shu dizaynga mos kuy (tunes.js);
// env: konvert muqova, ravoqli manzara va tirnab ochiladigan sana (envelope.js);
// bloom: qizil konvert, yirik gulbarglar va ipak bo'limlar (bloom.js);
// kino: oq-qora kadrlar va surib ochiladigan qulf (kino.js);
// seal: muqovadagi belgi; mono: surat bo'lmasa, o'rniga ismlarning bosh harflari chiqadi.
(function (root) {
  const suits = (s) => `${s} liboslar kechamizga juda yarashadi.`;
  const T = {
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
  if (typeof module !== 'undefined') module.exports = T;
  else root.THEMES = T;
})(this);
