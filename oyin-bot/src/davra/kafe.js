// Kafe bekasi: mijozlarga taom pishirib berish, kim ko'p choychaqa yig'sa yutadi. Mijozlar hammaga bir xil keladi.
// Telefon bosishlarni to'plab yuboradi: "vaqt:taom,vaqt:taom". Hisob public/kafe-sim.js da, server xuddi shuni qayta yurgizadi.
const sim = require('../../public/kafe-sim');
const seedOf = require('./urug');
const { order, result, final, place, ending } = require('./hisob');

const READY = 3000;
const LIMIT = READY + sim.TIME + 2000;

const start = (id, n) => {
  const seed = seedOf(id, 'kafe');
  return { id, n, seed, play: Array.from({ length: n }, () => ({ sim: sim.make(seed), n: 0, hand: 0, done: false })), score: Array(n).fill(0), step: 0, over: null };
};
const waiting = (s) => (s.over ? [] : s.play.map((_, i) => i).filter((i) => !s.play[i].done));
const list = (id) => id.split(',').map((x) => x.split(':').map(Number));
function ok(s, i, id) {
  if (!waiting(s).includes(i)) return false;
  if (id === '-') return true;
  if (!/^\d{1,6}:[0-5](,\d{1,6}:[0-5]){0,19}$/.test(id)) return false;
  let was = s.play[i].sim.t;
  return list(id).every(([t]) => {
    const good = t >= was && t < sim.TIME;
    was = t;
    return good;
  });
}

// Robot: mijozlarga qarab pishiradi, odamdek har bosishga vaqt ketadi va ba'zan adashadi.
function robot(s, i, now, slow = 1) {
  const p = s.play[i];
  const luck = () => sim.dice(s.seed + 77 * (i + 1), p.hand++);
  for (let t = Math.max(p.sim.t, 400); ;) {
    t = Math.round(t + (620 + luck() * 620) * slow);
    if (t >= Math.min(now, sim.TIME)) break;
    sim.run(p.sim, t);
    if (luck() < 0.12) continue;
    const want = p.sim.spots.filter(Boolean).sort((a, b) => a.at + a.long - b.at - b.long).flatMap((g) => g.need);
    const pick = want.find((a) => sim.stage(p.sim, a, t) === 'ready') ?? want.find((a) => ['idle', 'burnt'].includes(sim.stage(p.sim, a, t)));
    if (pick !== undefined) sim.tap(p.sim, t, pick);
  }
  sim.run(p.sim, Math.max(p.sim.t, Math.min(now, sim.TIME)));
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
    for (const [t, a] of list(move)) if (t <= now + 700) sim.tap(p.sim, t, a); // kelmagan vaqtda pishirib bo'lmaydi
    p.n++;
  }
  s.score[i] = p.sim.score;
  if (!waiting(s).length) s.over = {};
}

module.exports = {
  name: 'Kafe bekasi', icon: '☕️', sizes: [2, 3, 4], usual: 2, ms: LIMIT, READY,
  about: 'Mijozlarga kofe, somsa va shirinlik tayyorlang. Tez bersangiz choychaqa koʻproq, kech qolsangiz ketib qoladi.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy: (s, i, easy) => (easy ? 'z' : 'r'), steady: true, result, order,
  clean: (s, id) => id.split('@')[0],
  stamp: (s, id, ms) => `${id}@${Math.round(ms)}`,
  late: () => '-',
  delay: () => 2300 + Math.random() * 900,
  seat: (s, i, done) => ({ score: s.score[i], served: s.play[i].sim.served, lost: s.play[i].sim.lost, place: place(s, i, done) }),
  view: (s, me) => {
    const p = s.play[me];
    return { ms: LIMIT, n: p.n, cafe: p.sim, step: s.step, ...ending(s, me) };
  },
  say: (s, i) => `${final(s, i)}\nXursand mijozlar: ${s.play[i].sim.served}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
