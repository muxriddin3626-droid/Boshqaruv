// Bilimdon: hamma bir xil savolga bir vaqtda javob beradi. To'g'ri javob 100, tezligi uchun yana 100 gacha ochko.
const { shuffle } = require('../dice');
const BANK = require('./savollar');

const COUNT = 10;
const ASK_MS = 15000;
const SHOW_MS = 4000;

function start(id, n) {
  const s = { id, n, qs: shuffle(id, BANK.map((_, i) => i)).slice(0, COUNT), q: 0, phase: 'ask', answers: {}, score: Array(n).fill(0), right: Array(n).fill(0), gain: [], step: 0, over: null };
  return load(s);
}
function load(s) {
  const [cat, text, ...options] = BANK[s.qs[s.q]];
  const mixed = shuffle(`${s.id}:${s.q}`, options);
  return Object.assign(s, { cat, text, options: mixed, correct: mixed.indexOf(options[0]), answers: {}, gain: Array(s.n).fill(0) });
}
const waiting = (s) => (s.phase === 'ask' ? s.score.map((_, i) => i).filter((i) => !(i in s.answers)) : []);
const legal = (s, i) => (waiting(s).includes(i) ? ['0', '1', '2', '3'] : []);

function apply(s, i, id) {
  if (s.phase === 'show') {
    s.step++;
    if (++s.q >= COUNT) {
      s.q = COUNT - 1;
      s.over = {};
      return;
    }
    s.phase = 'ask';
    load(s);
    return;
  }
  // "2@3400" - uchinchi variant, 3,4 soniyada. "-" - javob bermadi.
  const [answer, ms] = id.split('@');
  s.answers[i] = answer === '-' ? null : Number(answer);
  if (s.answers[i] === s.correct) {
    s.gain[i] = 100 + Math.round(100 * Math.max(0, 1 - (Number(ms) || 0) / ASK_MS));
    s.score[i] += s.gain[i];
    s.right[i]++;
  }
  if (!waiting(s).length) {
    s.phase = 'show';
    s.step++;
  }
}

const order = (s) => s.score.map((_, i) => i).sort((a, b) => s.score[b] - s.score[a]);
function result(s) {
  const [max, min] = [Math.max(...s.score), Math.min(...s.score)];
  return s.score.map((x) => (max === min ? 'safe' : x === max ? 'first' : x === min ? 'loser' : 'safe'));
}

module.exports = {
  name: 'Bilimdon', icon: '🧠', sizes: [2, 4], ms: ASK_MS, COUNT,
  about: '10 ta savol, har biriga 15 soniya. Kim toʻgʻri va tez javob bersa, koʻp ochko oladi.',
  start, step: (s) => s.step, waiting, legal, apply, result, order,
  limit: (s) => (s.phase === 'ask' ? ASK_MS : SHOW_MS),
  stamp: (s, id, ms) => `${id}@${Math.round(ms)}`,
  late: () => '-',
  policy: (s, i, easy) => String(Math.random() < (easy ? 0.25 : 0.55) ? s.correct : Math.floor(Math.random() * 4)),
  delay: () => 3000 + Math.random() * 7000,
  seat: (s, i, done) => ({
    score: s.score[i], answered: i in s.answers, right: s.right[i],
    ...(s.phase === 'show' && { answer: s.answers[i], gain: s.gain[i] }), place: done ? order(s).indexOf(i) + 1 : 0,
  }),
  view: (s, me) => ({
    q: s.q, total: COUNT, phase: s.phase, cat: s.cat, text: s.text, options: s.options, answer: s.answers[me] ?? null,
    correct: s.phase === 'show' ? s.correct : null, best: s.over ? order(s)[0] : null, how: s.over ? result(s)[me] : null,
  }),
  say: (s, i) => ({ first: '🏆 Siz yutdingiz!', loser: '😔 Bu safar boʻlmadi', safe: result(s).includes('first') ? '👍 Yaxshi oʻyin!' : '🤝 Durang' })[result(s)[i]] + `\nToʻgʻri javoblar: ${s.right[i]} / ${COUNT}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
