// Yashirin buyumlar: hamma bitta rasmdan ro'yxatdagi buyumlarni qidiradi, kim birinchi bossa o'shaniki. Sahna: public/yashirin-sim.js.
const sim = require('../../public/yashirin-sim');
const seedOf = require('./urug');
const { order, result, final, place, ending } = require('./hisob');

const LIMIT = { play: 75000, show: 6000 };
const [FOUND, WRONG, LOCK] = [10, 2, 500]; // adashgan odam LOCK ms bosa olmaydi
const scenes = new Map();
function sceneOf(s) {
  const key = `${s.seed}:${s.q}`;
  if (!scenes.has(key)) {
    if (scenes.size > 60) scenes.delete(scenes.keys().next().value);
    scenes.set(key, sim.scene(s.seed, s.q));
  }
  return scenes.get(key);
}

const turn = (s) => Object.assign(s, { phase: 'play', taken: {}, block: Array(s.n).fill(0), done: Array(s.n).fill(false), gain: Array(s.n).fill(0), last: null });
const start = (id, n) => turn({ id, n, seed: seedOf(id, 'yashirin'), q: 0, score: Array(n).fill(0), found: Array(n).fill(0), miss: Array(n).fill(0), count: 0, step: 0, over: null });
const waiting = (s) => (s.over || s.phase !== 'play' ? [] : s.score.map((_, i) => i).filter((i) => !s.done[i]));
const ok = (s, i, id) => waiting(s).includes(i) && (id === '-' || (/^\d{1,2}$/.test(id) && Number(id) < sceneOf(s).items.length));

function apply(s, i, id) {
  if (s.phase === 'show') {
    s.step++;
    if (s.q + 1 < sim.ROUNDS) {
      s.q++;
      turn(s);
    } else s.over = {};
    return;
  }
  const { find } = sceneOf(s);
  if (id === '-') s.done[i] = true;
  else {
    const [k, ms] = id.split('@').map(Number);
    if (ms < s.block[i] || k in s.taken) return;
    const good = find.includes(k);
    const gain = good ? FOUND : -Math.min(WRONG, s.score[i]);
    if (good) {
      s.taken[k] = i;
      s.found[i]++;
    } else {
      s.block[i] = ms + LOCK;
      s.miss[i]++;
    }
    s.score[i] += gain;
    s.gain[i] += gain;
    s.last = { n: ++s.count, k, who: i, good };
  }
  if (Object.keys(s.taken).length === find.length || !waiting(s).length) {
    s.phase = 'show';
    s.step++;
  }
}
function policy(s, i, easy) {
  const { find, items } = sceneOf(s);
  const left = find.filter((k) => !(k in s.taken));
  const list = Math.random() < (easy ? 0.52 : 0.88) ? left : items.map((_, k) => k).filter((k) => !find.includes(k));
  return String(list[Math.floor(Math.random() * list.length)]);
}

module.exports = {
  name: 'Yashirin buyumlar', icon: '🔍', sizes: [2, 3, 4], usual: 2, ms: LIMIT.play, FOUND, WRONG,
  about: 'Rasmdan yashiringan buyumlarni raqibdan oldin toping. 3 ta rasm, har birida 10 ta buyum.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  limit: (s) => LIMIT[s.phase],
  clean: (s, id) => id.split('@')[0],
  stamp: (s, id, ms) => `${id}@${Math.round(ms)}`,
  late: () => '-',
  // Oxirgi buyumlarni topish qiyinroq, robotlar ko'p bo'lsa har biri sekinroq.
  delay: (s) => (3800 + Math.random() * 4800 + Object.keys(s.taken).length * 330) * (0.6 + s.n * 0.2),
  seat: (s, i, done) => ({ score: s.score[i], found: s.found[i], gain: s.phase === 'show' ? s.gain[i] : 0, place: place(s, i, done) }),
  view: (s, me) => ({ phase: s.phase, q: s.q, total: sim.ROUNDS, seed: s.seed, taken: s.taken, last: s.last, step: s.step, ...ending(s, me) }),
  say: (s, i) => `${final(s, i)}\nTopgan buyumlaringiz: ${s.found[i]}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
