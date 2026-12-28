// Meva qo'shish: ikkita bir xil meva tegsa, kattarog'iga aylanadi. Hammaga bir xil mevalar tushadi.
// Telefon faqat qachon va qayerga tashlaganini yuboradi: "qadam:x" (x o'ndan birda), hisobni server public/meva-sim.js bilan qayta yurgizadi.
const sim = require('../../public/meva-sim');
const seedOf = require('./urug');
const { order, result, final, place, ending } = require('./hisob');

const READY = 3000;
const { END, COOL, STEP, W, SIZES } = sim;
const LIMIT = Math.round(READY + END * STEP + 1500);
const NAMES = ['gilos', 'qulupnay', 'uzum', 'mandarin', 'xurmo', 'olma', 'nok', 'shaftoli', 'ananas', 'qovun', 'tarvuz'];

const start = (id, n) => {
  const seed = seedOf(id, 'meva');
  return { id, n, seed, play: Array.from({ length: n }, () => ({ sim: sim.make(seed), drops: [], done: false })), score: Array(n).fill(0), step: 0, over: null };
};
const waiting = (s) => (s.over ? [] : s.play.map((_, i) => i).filter((i) => !s.play[i].done));
function ok(s, i, id) {
  if (!waiting(s).includes(i)) return false;
  if (id === '-') return true;
  if (!/^\d{1,4}:\d{1,4}$/.test(id)) return false;
  const [t, x] = id.split(':').map(Number);
  const p = s.play[i].sim;
  return t >= p.t && t >= p.last + COOL && t < END && x <= W * 10;
}
function apply(s, i, id) {
  const p = s.play[i];
  const [move, ms] = id.split('@');
  if (move === '-') {
    sim.run(p.sim, END);
    p.done = true;
  } else {
    const [when, x] = move.split(':');
    const now = Math.floor(((Number(ms) || 0) - READY) / STEP);
    // Robot (va o'rniga yurilayotgan odam) shu ondayoq tashlaydi: "a:x".
    const t = when === 'a' ? Math.max(now, p.sim.last + COOL) : Number(when);
    if (t > now + 40 || t < 0 || t >= END) return; // vaqtidan oldin tashlab bo'lmaydi
    sim.run(p.sim, t);
    sim.drop(p.sim, Number(x) / 10);
    p.drops.push([t, Number(x) / 10]);
  }
  s.score[i] = p.sim.score;
  if (!waiting(s).length) s.over = {};
}

// Tashlaganda birinchi bo'lib qaysi mevaga tegadi.
function lands(balls, r, x) {
  let best = { y: sim.H - r, b: null };
  for (const b of balls) {
    const [dx, all] = [Math.abs(b.x - x), SIZES[b.k] + r];
    if (dx >= all) continue;
    const y = b.y - Math.sqrt(all * all - dx * dx);
    if (y < best.y) best = { y, b };
  }
  return best;
}
function policy(s, i, easy) {
  const p = s.play[i].sim;
  const k = sim.fruit(s.seed, p.drops);
  const r = SIZES[k];
  let best = null;
  for (let x = r; x <= W - r; x += 3) {
    const { y, b } = lands(p.balls, r, x);
    // O'ziga o'xshashiga tegsa yaxshi, yaqin kattasi yonida ham yomon emas, baland joy xavfli.
    const mark = (b?.k === k ? 60 : b ? -Math.abs(b.k - k) * 4 : 4) + y * 0.4 + Math.random() * (easy ? 140 : 26);
    if (!best || mark > best.mark) best = { mark, x };
  }
  return `a:${Math.round(Math.max(0, Math.min(W, best.x + (Math.random() - 0.5) * 5)) * 10)}`;
}

module.exports = {
  name: 'Meva qoʻshish', icon: '🍉', sizes: [2, 3, 4], usual: 2, ms: LIMIT, READY, NAMES,
  about: 'Mevalarni idishga tashlang: ikkita bir xili tegsa, kattarogʻiga aylanadi. 2 daqiqada kim koʻp ochko yigʻsa yutadi.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  clean: (s, id) => id.split('@')[0],
  stamp: (s, id, ms) => `${id}@${Math.round(ms)}`,
  late: () => '-',
  delay: () => 1300 + Math.random() * 1100,
  seat: (s, i, done) => ({ score: s.score[i], big: s.play[i].sim.big, place: place(s, i, done) }),
  view: (s, me) => ({ seed: s.seed, ms: LIMIT, drops: s.play[me].drops, step: s.step, ...ending(s, me) }),
  say: (s, i) => `${final(s, i)}\nEng katta mevangiz: ${NAMES[s.play[i].sim.big]}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
