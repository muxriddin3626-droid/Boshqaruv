// Bir xil o'ylaymizmi?: bitta savolga ikkalasi yozib javob beradi. Javoblar bir xil bo'lsa - yurak.
const { shuffle } = require('../dice');
const { norm } = require('./krokodil');
const LIST = require('./oylar');

const LIMIT = { write: 25000, show: 6500 };
const ROUNDS = 8;
const MAX = 24; // javob uzunligi
const [WIN, OKAY] = [4, 2]; // shuncha bir xil javob: yutuq / yaxshi

const start = (id, n) => turn({ n, list: shuffle(`${id}:oyla`, LIST.map((_, k) => k)).slice(0, ROUNDS), q: 0, hits: [], step: 0, over: null });
const turn = (s) => Object.assign(s, { phase: 'write', said: {} });
const waiting = (s) => (s.over || s.phase === 'show' ? [] : [0, 1].filter((i) => !(i in s.said)));

// Yurishlar bo'sh joy bilan ajratib saqlanadi, shuning uchun javob kodlab yuboriladi.
const tidy = (text) => [...String(text).replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, MAX).join('');
const pack = (text) => `s${encodeURIComponent(tidy(text)).replace(/'/g, '%27')}`;
function unpack(id) {
  try {
    return id[0] === 's' ? decodeURIComponent(id.slice(1)) : '';
  } catch {
    return '';
  }
}
const clean = (s, id) => (id === '-' ? id : pack(unpack(id)));
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || (id.length > 1 && Boolean(norm(unpack(id)) || /\p{L}|\p{N}/u.test(unpack(id)))));
// "Atirgul", "atirgullar" va kirillcha yozilgani - bitta javob.
const stem = (text) => (norm(text) || text.toLowerCase()).replace(/(.{3,})lar$/, '$1');
const alike = (s) => Boolean(s.said[0] && s.said[1] && stem(s.said[0]) === stem(s.said[1]));
const same = (s) => s.hits.filter(Boolean).length;

function apply(s, i, id) {
  if (s.phase === 'show') {
    s.step++;
    if (s.q + 1 >= ROUNDS) s.over = {};
    else {
      s.q++;
      turn(s);
    }
    return;
  }
  s.said[i] = id === '-' ? null : unpack(id);
  if (waiting(s).length) return;
  s.hits.push(alike(s));
  s.phase = 'show';
  s.step++;
}
function policy(s) {
  const [, ...words] = LIST[s.list[s.q]];
  return pack(words[Math.floor(Math.random() ** 1.7 * words.length)]);
}
const result = (s) => [0, 1].map(() => (same(s) >= WIN ? 'first' : same(s) >= OKAY ? 'safe' : 'loser'));

module.exports = {
  name: 'Bir xil oʻylaymizmi?', icon: '💭', sizes: [2], ms: LIMIT.write, ROUNDS, MAX, WIN, pack, medals: false, team: true, max: 320,
  about: 'Bitta savolga ikkalangiz javob yozasiz. Javoblar bir xil chiqsa, yurak yonadi.',
  adult: true, // begonalar bilan (ochiq stolda) faqat 18+: javob erkin yoziladi
  start, step: (s) => s.step, waiting, legal: () => [], clean, ok, apply, policy, result, order: () => [0, 1],
  limit: (s) => LIMIT[s.phase],
  late: () => '-',
  delay: () => 6000 + Math.random() * 7000,
  seat: (s, i) => ({ ready: s.phase === 'write' && i in s.said }),
  view: (s, me) => ({
    phase: s.phase, q: s.q, total: ROUNDS, text: LIST[s.list[s.q]][0], step: s.step, hits: s.hits, same: same(s), max: MAX,
    // Sherigining javobi ikkalasi yozib bo'lgandan keyin yuboriladi.
    said: s.said[me] ?? null, theirs: s.phase === 'show' ? s.said[1 - me] : null, how: s.over ? result(s)[me] : null,
  }),
  say: (s) => `${{ first: '💞 Fikringiz bir!', safe: '😊 Yaxshi, bir-biringizni tushunyapsiz', loser: '😄 Har xil oʻylaysiz, shunisi qiziq' }[result(s)[0]]}\nBir xil javoblar: ${same(s)} / ${ROUNDS}`,
  mark: () => '',
};
