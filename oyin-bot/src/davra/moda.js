// Moda bellashuvi: hamma bir xil mavzuga qizchani kiyintiradi, keyin kimniki ekanini bilmay ovoz berishadi.
// Kiyim-kechak ro'yxati va rasmi: public/doll.js. Bu yerda faqat raqamlari turadi.
const contest = require('./korik');

// Bezak satri: soch.rang.kiyim.rang.poyabzal.rang.bosh.qo'shimcha
const SIZES = [8, 6, 8, 8, 5, 8, 7, 8];
// [nomi, belgisi, mos kiyimlar, ba'zan mos kiyimlar, poyabzal, bosh, qo'shimcha]
const THEMES = [
  ['Toʻyga mehmon', '💒', [0, 1], [2, 6], [1, 4], [1, 5, 6], [1, 3, 7]],
  ['Dengiz boʻyi', '🏖️', [2], [3], [3], [3, 5], [6, 1]],
  ['Navroʻz bayrami', '🌷', [1], [2, 0], [4, 1], [2, 5], [3, 7]],
  ['Qor sayri', '❄️', [5], [7], [2], [4], [1, 6]],
  ['Universitetga', '🎓', [7, 3], [6], [0, 1], [6, 0], [4, 1]],
  ['Ish suhbati', '💼', [6], [5, 7], [1], [0], [1, 4]],
  ['Sport zali', '🏋️', [4], [3], [0], [0, 6], [5]],
  ['Tugʻilgan kun', '🎂', [2, 0], [7, 3], [1, 3], [1, 6, 5], [3, 7]],
  ['Malika bali', '👑', [0], [1], [1], [1], [7, 3]],
  ['Yomgʻirli kun', '🌧️', [5], [7, 3], [2], [4, 3], [2]],
  ['Bahor sayri', '🌸', [2, 7], [1, 3], [3, 0], [5, 3, 6], [3, 4, 6]],
  ['Qizil gilam', '🎬', [0], [6, 1], [1], [1, 0], [6, 7]],
  ['Doʻstlar bilan kafe', '☕️', [3, 7], [2, 6], [0, 1, 3], [6, 0], [1, 6]],
  ['Lagerda', '⛺️', [4, 3], [7], [0, 2], [3, 4], [5, 6]],
];

// Mavzuga moslik: 0-100.
function fit(theme, look) {
  const [, , best, fine, shoes, head, extra] = THEMES[theme];
  const [, , dress, , shoe, , top, thing] = look.split('.').map(Number);
  return (best.includes(dress) ? 40 : fine.includes(dress) ? 20 : 0) + (shoes.includes(shoe) ? 20 : 0) + (head.includes(top) ? 20 : 0) + (extra.includes(thing) ? 20 : 0);
}

const any = (list) => list[Math.floor(Math.random() * list.length)];
function guess(theme) {
  const [, , best, fine, shoes, head, extra] = THEMES[theme];
  const free = SIZES.map((n) => Math.floor(Math.random() * n));
  const pick = (list, k) => (Math.random() < 0.65 ? any(list) : free[k]);
  return [free[0], Math.floor(Math.random() * 5), pick([...best, ...best, ...fine], 2), free[3], pick(shoes, 4), free[5], pick(head, 6), pick(extra, 7)].join('.');
}

module.exports = {
  name: 'Moda bellashuvi', icon: '👗', sizes: [3, 4, 6], usual: 4, THEMES,
  about: 'Mavzu chiqadi, hamma qizchani kiyintiradi. Keyin eng chiroylisiga ovoz berasiz.',
  ...contest({
    salt: 'mavzu', themes: THEMES.length, ROUNDS: 3, LIMIT: { dress: 60000, vote: 25000, show: 9000 }, SIZES, fit, guess, wait: 12000,
    about: (theme) => ({ title: THEMES[theme][0], badge: THEMES[theme][1] }),
  }),
};
