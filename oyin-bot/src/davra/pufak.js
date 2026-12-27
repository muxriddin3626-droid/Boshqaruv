// Pufakchalar jangi: 3 ta bir xil rang yig'ilsa yoriladi, ko'p yorgan raqibga qator yuboradi. Boshlang'ich maydon hammaga bir xil.
const sim = require('../../public/pufak-sim');
const seedOf = require('./urug');
const { order, result, final, place, ending } = require('./hisob');

const TIME = 120000;
const COLORS = 5;
const [FULL, CLEAN] = [50, 100]; // maydon to'lsa jarima, hammasi yorilsa mukofot
const MISSES = 5; // shuncha marta yorolmasa, tepadan qator tushadi
const dice = (s, name, n) => seedOf(s.id, name) % n;

function row(s, p) {
  p.odd = !p.odd;
  const k = p.made++;
  const list = [];
  for (let c = 0; c < sim.long(p.odd, 0); c++) list.push(c && dice(s, `o${k}.${c}`, 100) < 42 ? list[c - 1] : dice(s, `q${k}.${c}`, COLORS));
  p.rows.unshift(list);
}
function board(s, p) {
  p.rows = [];
  for (let k = 0; k < 5; k++) row(s, p);
}
// Maydonda bor ranglardangina beriladi.
function next(s, p) {
  const have = [...new Set(p.rows.flat())].filter((v) => v >= 0).sort();
  return have[dice(s, `otish${p.drawn++}`, have.length)];
}
function start(id, n) {
  const s = { id, n, play: [], score: Array(n).fill(0), step: 0, over: null };
  for (let i = 0; i < n; i++) {
    const p = { rows: [], odd: false, made: 0, drawn: 0, shots: 0, miss: 0, combo: 0, due: 0, popped: 0, last: null, done: false };
    board(s, p);
    p.hand = [next(s, p), next(s, p)];
    s.play.push(p);
  }
  return s;
}
const waiting = (s) => (s.over ? [] : s.play.map((_, i) => i).filter((i) => !s.play[i].done));
function ok(s, i, id) {
  if (!waiting(s).includes(i)) return false;
  if (id === '-') return true;
  if (!/^\d{1,3}:-?\d{1,4},\d{1,4}$/.test(id)) return false;
  const [n, way] = id.split(':');
  const [dx, dy] = way.split(',').map(Number);
  return Number(n) === s.play[i].shots && Math.abs(dx) <= 1000 && dy >= 150 && dy <= 1000;
}
function apply(s, i, id) {
  const p = s.play[i];
  if (id === '-') {
    p.done = true;
    if (!waiting(s).length) s.over = {};
    return;
  }
  const [dx, dy] = id.split(':')[1].split(',').map(Number);
  const color = p.hand[0];
  const { cell } = sim.fly(p.rows, p.odd, dx, dy);
  const { pop, fall } = sim.land(p.rows, p.odd, cell, color);
  const all = pop.length + fall.length;
  p.shots++;
  p.popped += all;
  p.combo = all ? p.combo + 1 : 0;
  p.miss = all ? p.miss : p.miss + 1;
  let gain = pop.length * 10 + fall.length * 20 + (p.combo > 2 ? p.combo * 5 : 0);
  // Ko'p yorsa, eng oldindagi raqibga qator ketadi.
  const send = all >= 12 ? 2 : all >= 7 ? 1 : 0;
  let to = null;
  if (send) {
    [to] = waiting(s).filter((k) => k !== i).sort((a, b) => s.score[b] - s.score[a]);
    if (to !== undefined) s.play[to].due = Math.min(3, s.play[to].due + send);
  }
  const clean = p.rows.flat().every((v) => v < 0);
  let rows = p.due;
  p.due = 0;
  if (p.miss >= MISSES) {
    p.miss = 0;
    rows++;
  }
  if (clean) {
    gain += CLEAN;
    board(s, p);
    rows = 0;
  } else for (let k = 0; k < rows; k++) row(s, p);
  const full = p.rows.length > sim.ROWS;
  if (full) board(s, p);
  s.score[i] = Math.max(0, s.score[i] + gain - (full ? FULL : 0));
  p.hand = [p.hand[1], next(s, p)];
  if (!p.rows.flat().includes(p.hand[0])) p.hand[0] = next(s, p);
  p.last = { cell, color, pop, fall, gain, rows, clean, full, send: to === undefined ? 0 : send, combo: p.combo };
}

function policy(s, i, easy) {
  const p = s.play[i];
  let best = null;
  for (let a = -11; a <= 11; a++) {
    const dx = Math.round(a * 78 + (Math.random() - 0.5) * 40);
    const dy = 1000 - Math.abs(a) * 62;
    const { cell } = sim.fly(p.rows, p.odd, dx, dy);
    const { pop, fall } = sim.land(p.rows.map((x) => x.slice()), p.odd, cell, p.hand[0]);
    const mark = pop.length * 3 + fall.length * 4 - cell[0] + Math.random() * (easy ? 26 : 9);
    if (!best || mark > best.mark) best = { mark, id: `${p.shots}:${dx},${dy}` };
  }
  return best.id;
}
const flat = (p) => p.rows.map((x) => x.map((v) => (v < 0 ? '.' : v)).join('')).join('/');

module.exports = {
  name: 'Pufakchalar jangi', icon: '🎈', sizes: [2, 3, 4], usual: 2, ms: TIME, COLORS,
  about: 'Nishonga olib pufakcha oting. 3 ta bir xil rang yigʻilsa yoriladi. Koʻp yorsangiz, raqibga yangi qator tushadi!',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  late: () => '-',
  delay: () => 1900 + Math.random() * 1700,
  seat: (s, i, done) => ({ score: s.score[i], rows: flat(s.play[i]), odd: s.play[i].odd, place: place(s, i, done) }),
  view: (s, me) => {
    const p = s.play[me];
    return { n: p.shots, hand: p.hand, miss: MISSES - p.miss, due: p.due, last: p.last, step: s.step, ...ending(s, me) };
  },
  say: (s, i) => `${final(s, i)}\nYorgan pufakchalaringiz: ${s.play[i].popped}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
