// Moda bellashuvi: hamma bir xil mavzuga qizchani kiyintiradi, keyin kimniki ekanini bilmay ovoz berishadi.
// Kiyim-kechak ro'yxati va rasmi: public/doll.js. Bu yerda faqat raqamlari turadi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const LIMIT = { dress: 60000, vote: 25000, show: 9000 };
const ROUNDS = 3;
const VOTE = 50;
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

const parse = (look) => look.split('.').map(Number);
const valid = (look) => /^\d(\.\d){7}$/.test(look) && parse(look).every((x, k) => x < SIZES[k]);
// Mavzuga moslik: 0-100.
function fit(theme, look) {
  const [, , best, fine, shoes, head, extra] = THEMES[theme];
  const [, , dress, , shoe, , top, thing] = parse(look);
  return (best.includes(dress) ? 40 : fine.includes(dress) ? 20 : 0) + (shoes.includes(shoe) ? 20 : 0) + (head.includes(top) ? 20 : 0) + (extra.includes(thing) ? 20 : 0);
}

const start = (id, n) => turn({ id, n, themes: shuffle(`${id}:mavzu`, THEMES.map((_, i) => i)).slice(0, ROUNDS), q: 0, score: Array(n).fill(0), hearts: Array(n).fill(0), step: 0, over: null });
const turn = (s) => Object.assign(s, { phase: 'dress', looks: {}, votes: {}, stage: null, fits: null, got: null, gain: Array(s.n).fill(0) });
const waiting = (s) => (s.over || s.phase === 'show' ? [] : s.score.map((_, i) => i).filter((i) => !(i in (s.phase === 'dress' ? s.looks : s.votes))));
const legal = (s, i) => (s.phase === 'vote' && waiting(s).includes(i) ? s.stage.map((who, k) => (who === i ? null : String(k))).filter(Boolean) : []);
const ok = (s, i, id) => waiting(s).includes(i) && (s.phase === 'dress' ? valid(id) : id === '-' || legal(s, i).includes(id));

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
  if (s.phase === 'dress') {
    s.looks[i] = id;
    if (waiting(s).length) return;
    s.stage = shuffle(`${s.id}:${s.q}:sahna`, s.score.map((_, k) => k));
    s.phase = 'vote';
    s.step++;
    return;
  }
  s.votes[i] = id === '-' ? null : s.stage[Number(id)];
  if (waiting(s).length) return;
  s.fits = s.score.map((_, k) => fit(s.themes[s.q], s.looks[k]));
  s.got = s.score.map((_, k) => Object.values(s.votes).filter((v) => v === k).length);
  s.gain = s.fits.map((x, k) => x + s.got[k] * VOTE);
  s.score = s.score.map((x, k) => x + s.gain[k]);
  s.hearts = s.hearts.map((x, k) => x + s.got[k]);
  s.phase = 'show';
  s.step++;
}

const any = (list) => list[Math.floor(Math.random() * list.length)];
function policy(s, i) {
  if (s.phase === 'vote') {
    const list = legal(s, i);
    const best = [...list].sort((a, b) => fit(s.themes[s.q], s.looks[s.stage[b]]) - fit(s.themes[s.q], s.looks[s.stage[a]]))[0];
    return Math.random() < 0.6 ? best : any(list);
  }
  const [, , best, fine, shoes, head, extra] = THEMES[s.themes[s.q]];
  const free = SIZES.map((n) => Math.floor(Math.random() * n));
  const pick = (list, k) => (Math.random() < 0.65 ? any(list) : free[k]);
  return [free[0], Math.floor(Math.random() * 5), pick([...best, ...best, ...fine], 2), free[3], pick(shoes, 4), free[5], pick(head, 6), pick(extra, 7)].join('.');
}

module.exports = {
  name: 'Moda bellashuvi', icon: '👗', sizes: [3, 4, 6], usual: 4, ms: LIMIT.dress, THEMES, SIZES, fit, valid,
  about: 'Mavzu chiqadi, hamma qizchani kiyintiradi. Keyin eng chiroylisiga ovoz berasiz.',
  start, step: (s) => s.step, waiting, legal, ok, apply, policy, result, order,
  limit: (s) => LIMIT[s.phase],
  late: (s, i) => (s.phase === 'vote' ? '-' : policy(s, i)),
  delay: (s) => (s.phase === 'dress' ? 12000 + Math.random() * 18000 : 3000 + Math.random() * 6000),
  // Ovoz berilayotganda qaysi qizcha kimniki ekani aytilmaydi.
  seat: (s, i, done) => ({
    score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, hearts: s.hearts[i], place: place(s, i, done),
    ready: s.phase !== 'show' && !waiting(s).includes(i),
  }),
  view: (s, me) => {
    const [title, badge] = THEMES[s.themes[s.q]];
    return {
      phase: s.phase, q: s.q, total: ROUNDS, theme: s.themes[s.q], title, badge, step: s.step, look: s.looks[me] ?? null,
      show: s.phase === 'dress' ? null : s.stage.map((who) => ({ look: s.looks[who], own: who === me, ...(s.phase === 'show' && { who, fit: s.fits[who], votes: s.got[who] }) })),
      vote: s.votes[me] === undefined || s.votes[me] === null ? null : s.stage.indexOf(s.votes[me]), ...ending(s, me),
    };
  },
  say: (s, i) => `${final(s, i)}\nYigʻgan ovozlaringiz: ${s.hearts[i]}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
