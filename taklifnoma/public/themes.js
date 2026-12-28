// Barcha dizaynlar ro'yxati: brauzer ham, server ham shu fayldan oladi.
// dress: dress-kod matni; colors: 4 ta rang; font: shu dizayn uchun qo'shimcha Google shrifti;
// seal: muqovadagi belgi; mono: surat bo'lmasa, o'rniga ismlarning bosh harflari chiqadi.
(function (root) {
  const suits = (s) => `${s} liboslar kechamizga juda yarashadi.`;
  const T = {
    atlas: { name: 'Atlas', group: 'Milliy', seal: 'seal-atlas.svg', mono: true, font: 'Playfair+Display:wght@500;700', dress: suits('Atlas, adras va yorqin rangli'), colors: ['#c41654', '#f6bc28', '#0e8068', '#20184a'] },
    koshin: { name: 'Koshin', group: 'Milliy', seal: 'seal-koshin.svg', mono: true, font: 'Forum', dress: suits("Moviy, feruza va oltinrang"), colors: ['#123f86', '#1aa3a6', '#d9a441', '#f3e6c4'] },
    suzani: { name: "So'zana", group: 'Milliy', seal: 'seal-suzani.svg', mono: true, font: 'Playfair+Display:ital,wght@0,500;1,500', dress: suits("Anor rang, ko'k va sutrang"), colors: ['#b3202c', '#274a72', '#d8963a', '#f7eedd'] },
    gulbog: { name: "Gulbog'", group: 'Zamonaviy', seal: 'seal-gulbog.svg', mono: true, font: 'Marck+Script', dress: suits('Och yashil, pushti va sutrang'), colors: ['#9db396', '#e9c3bb', '#f5e4d6', '#5c7257'] },
    minimal: { name: 'Minimal', group: 'Zamonaviy', seal: '', mono: true, font: 'Unbounded:wght@300;500', dress: suits('Oq, qora va kulrang'), colors: ['#111111', '#8a8a86', '#d9d8d3', '#ffffff'] },
    bordo: { name: 'Bordo', group: 'Ipak', seal: 'seal.webp', dress: suits('Bordo, qora va sutrang'), colors: ['#4a1424', '#141213', '#f4efe8', '#b98a8f'] },
    zumrad: { name: 'Zumrad', group: 'Ipak', seal: 'seal.webp', dress: suits('Zumrad, oltin va sutrang'), colors: ['#0c4437', '#c9a66b', '#f4efe8', '#141213'] },
    tun: { name: 'Tun', group: 'Ipak', seal: 'seal.webp', dress: suits("To'q ko'k, kumush va oq"), colors: ['#182a58', '#b9c0cc', '#ffffff', '#141213'] },
    shampan: { name: 'Shampan', group: 'Ipak', seal: 'seal.webp', dress: suits('Shampan, sutrang va jigarrang'), colors: ['#e0c9ae', '#f7efe4', '#6b4a2f', '#c9a66b'] },
  };
  if (typeof module !== 'undefined') module.exports = T;
  else root.THEMES = T;
})(this);
