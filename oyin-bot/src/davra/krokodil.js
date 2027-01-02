// Krokodil: bir kishi so'zni chizadi, qolganlar topadi. Chiziqlar party.js da (yurishlar orasida saqlanmaydi).
const { shuffle } = require('../dice');
const { LIST, RASM, sketch } = require('./sozlar');

const LIMIT = { pick: 15000, draw: 80000, show: 7000 };
const TRIES = 25; // bitta rasmga
const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
// Apostrof, katta harf, kirill, x/h farq qilmaydi: "Xo'roz", "хўроз", "horoz" - bitta so'z.
const norm = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/и\u0306/g, 'й').replace(/у\u0306/g, 'ў').normalize('NFC').replace(/[а-яёўқғҳ]/g, (c) => CYR[c] ?? '')
    .normalize('NFD').replace(/[^a-z]/g, '').replace(/x/g, 'h').slice(0, 24);

// Nechta harf farq qiladi (qo'shni harflar o'rni almashsa ham bitta).
function far(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
const WORDS = new Set(LIST.map((x) => norm(x.word)));
// Uzun so'zda bitta harf xatosi kechiriladi, lekin u boshqa so'z bo'lib qolmasa.
const same = (guess, word) => guess === word || (word.length >= 6 && !WORDS.has(guess) && far(guess, word) === 1);

function start(id, n) {
  const easy = shuffle(`${id}:rasm`, LIST.filter((x) => RASM[x.word]));
  const rest = shuffle(`${id}:soz`, LIST.filter((x) => !RASM[x.word]));
  const total = n === 3 ? 6 : n;
  // Har safar uchta so'z, bittasini kompyuter ham chiza oladi.
  const sets = Array.from({ length: total }, (_, k) => shuffle(`${id}:${k}`, [easy[k], rest[k * 2], rest[k * 2 + 1]]));
  return turn({ n, total, sets, q: 0, score: Array(n).fill(0), hits: Array(n).fill(0), step: 0, over: null });
}
const turn = (s) => Object.assign(s, { phase: 'pick', drawer: s.q % s.n, word: null, done: {}, tries: {}, near: {}, gain: Array(s.n).fill(0) });
const guessers = (s) => s.score.map((_, i) => i).filter((i) => i !== s.drawer);
const waiting = (s) => (s.over || s.phase === 'show' ? [] : s.phase === 'pick' ? [s.drawer] : guessers(s).filter((i) => !(i in s.done)));
const legal = (s, i) => (s.phase === 'pick' && i === s.drawer ? ['0', '1', '2'] : []);
const ok = (s, i, id) => waiting(s).includes(i) && (s.phase === 'pick' ? legal(s, i).includes(id) : /^(-|g[a-z]{1,24}(@\d{1,6})?)$/.test(id));

// Navbati kelgan odam chiqib ketgan boʻlsa, uning navbati oʻtkazib yuboriladi.
function forward(s) {
  s.step++;
  let q = s.q + 1;
  while (q < s.total && s.gone?.includes(q % s.n)) q++;
  if (q >= s.total) s.over = {};
  else {
    s.q = q;
    turn(s);
  }
}
const out = (s, i) => {
  if (i === s.drawer && s.phase !== 'show') forward(s);
};

function apply(s, i, id) {
  if (s.phase === 'show') {
    forward(s);
    return;
  }
  if (s.phase === 'pick') {
    s.word = s.sets[s.q][Number(id)];
    s.phase = 'draw';
    s.step++;
    return;
  }
  const [guess, ms] = id.split('@');
  const word = norm(s.word.word);
  if (guess === '-') s.done[i] = false;
  else if (same(guess.slice(1), word)) {
    s.done[i] = true;
    s.hits[i]++;
    s.gain[i] = 50 + Math.round(100 * Math.max(0, 1 - (Number(ms) || 0) / LIMIT.draw));
    s.gain[s.drawer] += 40;
    s.score[i] += s.gain[i];
    s.score[s.drawer] += 40;
  } else {
    s.tries[i] = (s.tries[i] || 0) + 1;
    s.near[i] = word.length > 3 && far(guess.slice(1), word) <= (word.length > 5 ? 2 : 1);
    if (s.tries[i] >= TRIES) s.done[i] = false;
  }
  if (!waiting(s).length) {
    s.phase = 'show';
    s.step++;
  }
}

function policy(s) {
  if (s.phase === 'pick') return String(Math.max(0, s.sets[s.q].findIndex((x) => RASM[x.word])));
  return Math.random() < 0.3 ? `g${norm(s.word.word)}` : 'gx';
}

const order = (s) => s.score.map((_, i) => i).sort((a, b) => s.score[b] - s.score[a]);
function result(s) {
  const [max, min] = [Math.max(...s.score), Math.min(...s.score)];
  return s.score.map((x) => (max === min ? 'safe' : x === max ? 'first' : x === min ? 'loser' : 'safe'));
}

module.exports = {
  name: 'Krokodil', icon: '🎨', sizes: [3, 4, 6], usual: 4, ms: LIMIT.draw, LIMIT, norm,
  about: 'Bir kishi soʻzni rasm qilib chizadi, qolganlar yozib topadi. Tez topgan koʻp ochko oladi.',
  adult: true, // begonalar bilan (ochiq stolda) faqat 18+: rasmda istalgan narsani chizish mumkin
  start, out, step: (s) => s.step, waiting, legal, ok, apply, policy, result, order,
  clean: (s, id) => (s.phase === 'draw' && id[0] === 'g' ? `g${norm(id.slice(1))}` : id), // birinchi harf - javob belgisi
  limit: (s) => LIMIT[s.phase],
  soft: (s) => s.phase === 'draw', // topa olmaslik - kechikish emas
  late: (s, i) => (s.phase === 'draw' ? '-' : policy(s, i)),
  delay: (s) => (s.phase === 'pick' ? 2500 : 14000 + Math.random() * 16000),
  stamp: (s, id, ms) => (s.phase === 'draw' ? `${id}@${Math.round(ms)}` : id),
  artist: (s) => (s.phase === 'draw' ? s.drawer : -1),
  sketch: (s) => sketch(s.word.word),
  seat: (s, i, done) => ({ score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, found: s.done[i] === true, tries: s.tries[i] || 0, hits: s.hits[i], place: done ? order(s).indexOf(i) + 1 : 0 }),
  view: (s, me) => ({
    phase: s.phase, q: s.q, total: s.total, drawer: s.drawer, turn: s.drawer, step: s.step,
    choices: s.phase === 'pick' && me === s.drawer ? s.sets[s.q].map((x) => x.word) : null,
    cat: s.word?.cat ?? null, word: s.word && (s.phase === 'show' || me === s.drawer || s.done[me] === true) ? s.word.word : null,
    letters: s.word ? s.word.word.length - (s.word.word.match(/ʻ/g) || []).length : 0, near: Boolean(s.near[me]), best: s.over ? order(s)[0] : null, how: s.over ? result(s)[me] : null,
  }),
  say: (s, i) => ({ first: '🏆 Siz yutdingiz!', loser: '😔 Bu safar boʻlmadi', safe: result(s).includes('first') ? '👍 Yaxshi oʻyin!' : '🤝 Durang' })[result(s)[i]] + `\nTopgan soʻzlaringiz: ${s.hits[i]}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
