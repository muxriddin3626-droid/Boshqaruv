// Mushukcha tarbiyasi: mushukcha nima xohlasa shuni berish, kimniki baxtliroq bo'lsa yutadi. Istaklar hammaga bir xil.
// Telefon bosishlarni to'plab yuboradi: "vaqt:amal,vaqt:amal". Hisob public/mushuk-sim.js da, server xuddi shuni qayta yurgizadi.
const sim = require('../../public/mushuk-sim');
const seedOf = require('./urug');
const { order, result, final, place, ending } = require('./hisob');

const READY = 3000;
const LIMIT = READY + sim.TIME + 2000;

const start = (id, n) => {
  const seed = seedOf(id, 'mushuk');
  return { id, n, seed, play: Array.from({ length: n }, () => ({ sim: sim.make(seed), n: 0, hand: 0, done: false })), score: Array(n).fill(0), step: 0, over: null };
};
const waiting = (s) => (s.over ? [] : s.play.map((_, i) => i).filter((i) => !s.play[i].done));
const list = (id) => id.split(',').map((x) => x.split(':').map(Number));
function ok(s, i, id) {
  if (!waiting(s).includes(i)) return false;
  if (id === '-') return true;
  if (!/^\d{1,5}:[0-6](,\d{1,5}:[0-6]){0,19}$/.test(id)) return false;
  let was = s.play[i].sim.t;
  return list(id).every(([t]) => {
    const good = t >= was && t < sim.TIME;
    was = t;
    return good;
  });
}

// Robot: istakni ko'rib biroz o'ylaydi, ba'zan adashadi, keyin ishni qadamma-qadam qiladi.
function robot(s, i, now, slow = 1) {
  const p = s.play[i];
  const luck = () => sim.dice(s.seed + 91 * (i + 1), p.hand++);
  const end = Math.min(now, sim.TIME);
  for (let t = Math.max(p.next || 0, p.sim.t); ;) {
    t = Math.round(p.sim.on ? t + (230 + luck() * 260) * slow : Math.max(t, p.sim.at) + (750 + luck() * 1300) * slow);
    if (t >= end) {
      p.next = t - 300;
      break;
    }
    sim.run(p.sim, t);
    const a = p.sim.on ? sim.STEP : luck() < 0.13 ? Math.floor(luck() * 6) : p.sim.a;
    sim.tap(p.sim, t, a);
  }
  sim.run(p.sim, Math.max(p.sim.t, end));
}
function apply(s, i, id) {
  const p = s.play[i];
  const [move, ms] = id.split('@');
  const now = (Number(ms) || 0) - READY;
  if (move === '-') {
    sim.run(p.sim, sim.TIME);
    p.done = true;
  } else if (move === 'r' || move === 'z') {
    if (now > 0) robot(s, i, now, move === 'z' ? 3 : 1); // 'z' - sekin robot
    p.n++;
  } else {
    for (const [t, a] of list(move)) if (t <= now + 700) sim.tap(p.sim, t, a); // kelmagan vaqtda bosib bo'lmaydi
    p.n++;
  }
  s.score[i] = p.sim.score;
  if (!waiting(s).length) s.over = {};
}

module.exports = {
  name: 'Mushukcha tarbiyasi', icon: '🐱', sizes: [2, 3, 4], usual: 2, ms: LIMIT, READY,
  about: 'Mushukchangiz nima xohlashini topib, tez bajaring: ovqat, hammom, oʻyin, silash. Kimniki baxtliroq boʻlsa, yutadi.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy: (s, i, easy) => (easy ? 'z' : 'r'), steady: true, result, order,
  clean: (s, id) => id.split('@')[0],
  stamp: (s, id, ms) => `${id}@${Math.round(ms)}`,
  late: () => '-',
  delay: () => 1700 + Math.random() * 900,
  seat: (s, i, done) => ({ score: s.score[i], happy: s.play[i].sim.happy, level: sim.level(s.play[i].sim), place: place(s, i, done) }),
  view: (s, me) => ({ ms: LIMIT, n: s.play[me].n, cat: s.play[me].sim, step: s.step, ...ending(s, me) }),
  say: (s, i) => `${final(s, i)}\nBajarilgan istaklar: ${s.play[i].sim.happy}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
