// Basketbol: navbat bilan savatga otish. Har raundda savat boshqa joyda, ikkalasiga bir xil. Fizika public/basket-sim.js da.
const { shuffle } = require('../dice');
const sim = require('../../public/basket-sim');
const { order, result, final, place, ending } = require('./hisob');

const AIM = 16000;
const EACH = 5;
const MOST = 10; // teng bo'lsa ham shuncha raunddan keyin durang

const roll = (s, name, n) => shuffle(`${s.id}:${s.q}:${name}`, Array.from({ length: n }, (_, k) => k))[0];
const first = (s) => (s.q + s.lead) % 2; // raund kimdan boshlanadi: navbat almashib turadi
function round(s) {
  s.hoop = { x: 60 + roll(s, 'eni', 21), y: 34 + roll(s, 'boʻyi', 34), from: 14 + roll(s, 'joy', 21) };
  return s;
}
const start = (id, n) => {
  const s = { id, n, q: 0, k: 0, lead: 0, phase: 'aim', shot: null, log: [[], []], score: [0, 0], step: 0, over: null };
  s.lead = roll(s, 'birinchi', 2);
  return round(s);
};
const turn = (s) => (s.k ? 1 - first(s) : first(s));
const waiting = (s) => (s.over || s.phase === 'show' ? [] : [turn(s)]);
const FORM = /^(-?\d{1,3}),(-?\d{1,3})$/;
function ok(s, i, id) {
  if (!waiting(s).includes(i) || !FORM.test(id)) return false;
  const [x, y] = id.split(',').map(Number);
  return Math.hypot(x, y) <= sim.MOST + 1;
}
const double = (s) => s.q === EACH - 1;
// Qolgan otishlarda yig'ish mumkin bo'lgan eng ko'p ochko.
const rest = (s, i) => Array.from({ length: Math.max(0, EACH - s.log[i].length) }, (_, k) => (s.log[i].length + k === EACH - 1 ? 6 : 3)).reduce((a, b) => a + b, 0);
function decided(s) {
  const [a, b] = s.log.map((x) => x.length);
  if (Math.min(a, b) >= EACH) return a === b && (s.score[0] !== s.score[1] || a >= MOST);
  return s.score[0] > s.score[1] + rest(s, 1) || s.score[1] > s.score[0] + rest(s, 0);
}
function apply(s, i, id) {
  s.step++;
  if (s.phase === 'show') {
    if (decided(s)) {
      s.over = {};
      return;
    }
    if (s.k) {
      s.q++;
      s.k = 0;
      round(s);
    } else s.k = 1;
    Object.assign(s, { phase: 'aim', shot: null });
    return;
  }
  const [vx, vy] = id.split(',').map(Number);
  const res = sim.fly(s.hoop, vx, vy);
  const gain = res.gain * (double(s) ? 2 : 1);
  s.score[i] += gain;
  s.log[i].push(gain);
  s.shot = { who: i, vx, vy, gain, clean: res.clean };
  s.phase = 'show';
}
function policy(s, i, easy) {
  const [vx, vy] = sim.aim(s.hoop, 14 + Math.random() * 16);
  const miss = () => 1 + (Math.random() + Math.random() + Math.random() - 1.5) * (easy ? 0.38 : 0.17);
  return `${Math.round(vx * miss())},${Math.round(vy * miss())}`;
}

module.exports = {
  name: 'Basketbol', icon: '🏀', sizes: [2], ms: AIM, decided,
  about: 'Toʻpni orqaga tortib qoʻyib yuboring. Halqaga tegmay tushsa 3, tegib tushsa 2 ochko. Oxirgi raund ikki barobar!',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  limit: (s) => (s.phase === 'show' ? 4000 : AIM),
  delay: () => 1800 + Math.random() * 2200,
  seat: (s, i, done) => ({ score: s.score[i], log: s.log[i], place: place(s, i, done) }),
  view: (s, me) => ({ phase: s.phase, turn: turn(s), q: s.q, each: EACH, double: double(s), hoop: s.hoop, shot: s.shot, step: s.step, ...ending(s, me) }),
  say: (s, i) => `${final(s, i)}\nHisob: ${s.score[i]} : ${s.score[1 - i]}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
