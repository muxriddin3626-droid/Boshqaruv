// Makiyaj saloni: bir xil mijozga makiyaj, soch va tirnoq qilinadi, keyin kimniki ekanini bilmay ovoz beriladi.
// Ranglar va rasm: public/yuzcha.js. Bu yerda faqat raqamlari turadi.
const contest = require('./korik');

// Bezak satri: soya.kiprik.lab.yonoq.tirnoq.soch.soch rangi.sirg'a.bezak
const SIZES = [8, 4, 8, 4, 8, 8, 6, 6, 7];
const WORTH = [20, 10, 25, 0, 15, 10, 0, 10, 10];
// [nomi, belgisi, mijoz, so'rovi, soya, kiprik, lab, tirnoq, soch, sirg'a, bezak]
const THEMES = [
  ['Kelin toʻyi', '👰', 'Madina', 'Tilla soya, qizil lab va oq tirnoq. Boshimga toj!', [5], [2, 3], [2, 3], [3], [3, 1], [3, 1], [1]],
  ['Navroʻz bayrami', '🌷', 'Zulfiya', 'Yashil soya, marjon lab. Doʻppi va milliy sirgʻa taqaman.', [4], [1, 2], [4], [1, 2], [5, 4], [5], [5]],
  ['Tugʻilgan kun', '🎂', 'Lola', 'Pushti soya, pushti lab, pushti tirnoq. Bantik ham!', [1], [2, 1], [1, 7], [2], [1, 4, 6], [4], [3]],
  ['Rok konsert', '🎸', 'Kamila', 'Qora soya va toʻq qizil lab. Tirnogʻim qora boʻlsin!', [7], [3], [3, 5], [4], [2, 6], [2], [4, 0]],
  ['Dengiz boʻyi', '🏖️', 'Sevara', 'Koʻk soya, marjon lab, koʻk tirnoq. Sochimga gul.', [3], [0, 1], [4], [6], [1, 4], [2, 1], [2]],
  ['Ish suhbati', '💼', 'Nargiza', 'Sokin boʻlsin: jigarrang soya, nyud lab, tabiiy tirnoq. Bezaksiz.', [6, 0], [1, 0], [6, 0], [0], [3, 2, 0], [1], [0]],
  ['Yangi yil kechasi', '🎄', 'Dilnoza', 'Tilla soya, qizil lab, tilla tirnoq. Yaltiroq toshlar!', [5], [3, 2], [2], [5], [1, 3], [3], [4]],
  ['Peri malika', '🧚', 'Malika', 'Binafsha soya, malina lab, binafsha tirnoq. Kapalak qoʻnsin!', [2], [2], [7, 5], [7], [1, 5, 6], [3, 4], [6]],
  ['Birinchi uchrashuv', '💕', 'Nilufar', 'Pushti soya, malina lab, qizil tirnoq. Sochimga gul taqing.', [1], [2, 1], [7, 1], [1], [1, 0], [4, 1], [2]],
  ['Qizil gilam', '🎬', 'Shahnoza', 'Qora soya, qizil lab, qizil tirnoq. Olmos sirgʻa, yaltiroq tosh!', [7], [3], [2], [1], [3, 1], [3], [4]],
  ['Bahor sayri', '🌸', 'Gulnoza', 'Yashil soya, pushti lab, oq tirnoq. Kapalak yarashadi.', [4], [0, 1], [1], [3], [4, 5, 1], [1, 4], [6]],
  ['Malika bali', '👑', 'Robiya', 'Binafsha soya, toʻq qizil lab, tilla tirnoq va toj.', [2], [3, 2], [3], [5], [3], [3], [1]],
];
const WISH = [0, 1, 2, null, 3, 4, null, 5, 6]; // bezak satridagi o'rin - so'rovdagi o'rin

function fit(theme, look) {
  const want = THEMES[theme].slice(4);
  return look.split('.').reduce((sum, x, k) => sum + (WISH[k] !== null && want[WISH[k]].includes(Number(x)) ? WORTH[k] : 0), 0);
}
const any = (list) => list[Math.floor(Math.random() * list.length)];
function guess(theme) {
  const want = THEMES[theme].slice(4);
  return SIZES.map((n, k) => (WISH[k] !== null && Math.random() < 0.72 ? any(want[WISH[k]]) : Math.floor(Math.random() * n))).join('.');
}

module.exports = {
  name: 'Makiyaj saloni', icon: '💄', sizes: [3, 4, 6], usual: 4, THEMES,
  about: 'Mijoz qanday makiyaj xohlashini aytadi. Soya, lab, tirnoq va soch tanlang, keyin eng chiroylisiga ovoz beriladi.',
  ...contest({
    salt: 'mijoz', themes: THEMES.length, ROUNDS: 3, LIMIT: { dress: 70000, vote: 25000, show: 9000 }, SIZES, fit, guess, wait: 14000,
    about: (theme) => ({ title: THEMES[theme][0], badge: THEMES[theme][1], client: THEMES[theme][2], wish: THEMES[theme][3] }),
  }),
};
