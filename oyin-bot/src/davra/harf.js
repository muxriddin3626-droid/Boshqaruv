// Harflardan so'z: berilgan harflarni ulab so'z yasash. Hammaga bir xil harflar, ikki raund. Lug'at: lugat.js.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');
const { PUZZLES, inside } = require('./lugat');

const LIMIT = { play: 75000, show: 8000 };
const ROUNDS = 2;
const WORTH = { 3: 10, 4: 20, 5: 35, 6: 55, 7: 80 };

function start(id, n) {
  const list = shuffle(`${id}:harf`, PUZZLES.map((_, k) => k)).slice(0, ROUNDS).map((k) => ({ ...PUZZLES[k], letters: shuffle(`${id}:tartib${k}`, [...PUZZLES[k].letters]).join('') }));
  return turn({ id, n, list, q: 0, score: Array(n).fill(0), words: Array(n).fill(0), step: 0, over: null });
}
const turn = (s) => Object.assign(s, { phase: 'play', got: s.score.map(() => []), tries: Array(s.n).fill(0), last: Array(s.n).fill(null), gain: Array(s.n).fill(0), done: Array(s.n).fill(false) });
const waiting = (s) => (s.over || s.phase !== 'play' ? [] : s.score.map((_, i) => i).filter((i) => !s.done[i]));
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || (/^[a-zOGSC]{2,7}$/.test(id) && inside(id, s.list[s.q].letters)));

function apply(s, i, id) {
  if (s.phase === 'show') {
    s.step++;
    if (++s.q < ROUNDS) turn(s);
    else {
      s.q--;
      s.over = {};
    }
    return;
  }
  const { words } = s.list[s.q];
  if (id === '-') s.done[i] = true;
  else {
    s.tries[i]++;
    const how = s.got[i].includes(id) ? 'again' : words.includes(id) ? 'yes' : 'no';
    const gain = how === 'yes' ? WORTH[id.length] : 0;
    if (how === 'yes') {
      s.got[i].push(id);
      s.words[i]++;
      s.score[i] += gain;
      s.gain[i] += gain;
    }
    s.last[i] = { word: id, how, gain };
    s.done[i] = s.got[i].length === words.length;
  }
  if (!waiting(s).length) {
    s.phase = 'show';
    s.step++;
  }
}
function policy(s, i, easy) {
  const left = s.list[s.q].words.filter((w) => !s.got[i].includes(w));
  // Qisqa so'zlar ko'proq topiladi.
  const pick = left.flatMap((w) => Array((9 - w.length) ** (easy ? 3 : 1)).fill(w));
  return pick[Math.floor(Math.random() * pick.length)];
}

module.exports = {
  name: 'Harflardan soʻz', icon: '🔠', sizes: [2, 3, 4], usual: 2, ms: LIMIT.play, WORTH,
  about: 'Harflarni barmoq bilan ulab soʻz yasang. Hammaga bir xil harflar. Uzun soʻz koʻproq ochko, kim koʻp topsa yutadi.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  limit: (s) => LIMIT[s.phase],
  late: () => '-',
  delay: () => 7500 + Math.random() * 9000,
  // Raqib qaysi so'zni topgani o'yin paytida ko'rinmaydi, faqat nechtaligi.
  seat: (s, i, done) => ({ score: s.score[i], found: s.got[i].length, gain: s.phase === 'show' ? s.gain[i] : 0, words: s.words[i], place: place(s, i, done) }),
  view: (s, me) => {
    const { letters, words } = s.list[s.q];
    const sizes = [3, 4, 5, 6, 7].map((n) => [n, words.filter((w) => w.length === n).length]).filter(([, n]) => n);
    return {
      phase: s.phase, q: s.q, total: ROUNDS, letters, sizes, got: s.got[me], n: s.tries[me], last: s.last[me], step: s.step,
      all: s.phase === 'show' || s.over ? words : null, ...ending(s, me),
    };
  },
  say: (s, i) => `${final(s, i)}\nTopgan soʻzlaringiz: ${s.words[i]}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
