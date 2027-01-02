// Tort ustasi: buyurtma bir necha soniya ko'rinadi, keyin uni eslab bezash kerak.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const LIMIT = { build: 35000, show: 7000 };
// Har bosqich: [qavatlar soni, krem bormi, sham bormi, necha ms ko'rinadi]
const ROUNDS = [[2, false, false, 5000], [3, false, false, 5500], [3, true, false, 6000], [4, true, false, 6500], [4, true, true, 7000], [5, true, true, 7500]];
const FLAVORS = 6;
const CREAMS = 5; // 0 - kremsiz
const TOPS = 6;
const GUESTS = 8;
const FAST = 50;

// Tort satri: qavatlar.krem.bezak.sham - masalan "3152.2.4.0" (qavatlar pastdan tepaga)
const valid = (cake) => /^[0-5]{1,5}\.[0-4]\.[0-5]\.[0-5]$/.test(cake);
const parts = (cake) => {
  const [layers, cream, top, candles] = cake.split('.');
  return { layers, cream, top, candles };
};
function match(want, got) {
  const [w, g] = [parts(want), parts(got)];
  const marks = [...w.layers].map((c, k) => g.layers[k] === c);
  const extra = Math.max(0, g.layers.length - w.layers.length);
  const rest = [w.cream === g.cream, w.top === g.top, w.candles === g.candles];
  const right = marks.filter(Boolean).length + rest.filter(Boolean).length;
  return { points: Math.max(0, Math.round((100 * (right - extra)) / (marks.length + rest.length))), perfect: want === got };
}
function start(id, n) {
  const roll = (k, name, count) => Number(shuffle(`${id}:${k}:${name}`, Array.from({ length: count }, (_, x) => x))[0]);
  const orders = ROUNDS.map(([layers, cream, candles], k) => {
    const list = [];
    for (let j = 0; j < layers; j++) {
      // Ketma-ket ikkita bir xil qavat bo'lmaydi.
      const options = shuffle(`${id}:${k}:qavat${j}`, Array.from({ length: FLAVORS }, (_, x) => x));
      list.push(options.find((x) => x !== list.at(-1)));
    }
    return `${list.join('')}.${cream ? 1 + roll(k, 'krem', CREAMS - 1) : 0}.${roll(k, 'bezak', TOPS)}.${candles ? 1 + roll(k, 'sham', 5) : 0}`;
  });
  return turn({ id, n, orders, guests: shuffle(`${id}:mijoz`, Array.from({ length: GUESTS }, (_, x) => x)), q: 0, score: Array(n).fill(0), perfect: Array(n).fill(0), step: 0, over: null });
}
const turn = (s) => Object.assign(s, { phase: 'look', made: {}, gain: Array(s.n).fill(0) });
const waiting = (s) => (s.over || s.phase !== 'build' ? [] : s.score.map((_, i) => i).filter((i) => !(i in s.made)));
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || valid(id.split('@')[0]));

function apply(s, i, id) {
  if (s.phase === 'look') {
    s.phase = 'build';
    s.step++;
    return;
  }
  if (s.phase === 'show') {
    s.step++;
    if (s.q + 1 >= ROUNDS.length) s.over = {};
    else {
      s.q++;
      turn(s);
    }
    return;
  }
  const [cake, ms] = id.split('@');
  s.made[i] = cake === '-' ? null : cake;
  if (s.made[i]) {
    const { points, perfect } = match(s.orders[s.q], cake);
    // Tezlik faqat xatosiz tortga qo'shiladi: shoshib yarmini yuborish foyda bermasin.
    s.gain[i] = points + (perfect ? Math.round(FAST * Math.max(0, 1 - (Number(ms) || 0) / LIMIT.build)) : 0);
    s.score[i] += s.gain[i];
    if (perfect) s.perfect[i]++;
  }
  if (!waiting(s).length) {
    s.phase = 'show';
    s.step++;
  }
}
function policy(s, i, easy) {
  const slip = (0.05 + s.q * 0.035) * (easy ? 4.5 : 1);
  const { layers, cream, top, candles } = parts(s.orders[s.q]);
  const off = (x, n) => String(Math.random() < slip ? Math.floor(Math.random() * n) : x);
  return `${[...layers].map((x) => off(x, FLAVORS)).join('')}.${cream === '0' ? 0 : off(cream, CREAMS)}.${off(top, TOPS)}.${candles === '0' ? 0 : off(candles, 6)}`;
}

module.exports = {
  name: 'Tort ustasi', icon: '🎂', sizes: [2, 4], usual: 2, ms: LIMIT.build, match, valid,
  about: 'Mijoz buyurtmasini eslab qoling va tortni xuddi shunday bezang. Xatosiz va tez qilgan koʻp ochko oladi.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  clean: (s, id) => id.split('@')[0], // vaqtni faqat server yozadi
  limit: (s) => (s.phase === 'look' ? ROUNDS[s.q][3] : LIMIT[s.phase]),
  stamp: (s, id, ms) => (s.phase === 'build' ? `${id}@${Math.round(ms)}` : id),
  late: () => '-',
  delay: () => 8000 + Math.random() * 12000,
  seat: (s, i, done) => ({
    score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, cake: s.phase === 'show' ? s.made[i] ?? null : null, right: s.perfect[i],
    ready: s.phase === 'build' && i in s.made, place: place(s, i, done),
  }),
  view: (s, me) => ({
    phase: s.phase, q: s.q, total: ROUNDS.length, guest: s.guests[s.q % GUESTS], step: s.step, need: { cream: ROUNDS[s.q][1], candles: ROUNDS[s.q][2] },
    // Bezash paytida buyurtma telefonga yuborilmaydi.
    want: s.phase === 'build' ? null : s.orders[s.q], cake: s.made[me] ?? null, ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nXatosiz tortlaringiz: ${s.perfect[i]} / ${ROUNDS.length}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
