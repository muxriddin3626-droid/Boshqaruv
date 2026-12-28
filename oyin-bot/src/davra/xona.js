// Uy dizayni: mijoz istagini aytadi (uslub, ranglar, bitta shart, byudjet), hamma o'z xonasini bezaydi.
// Jihozlar rasmi va nomi: public/xona.js. Bu yerda faqat narxi va uslubi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const LIMIT = { build: 80000, show: 14000 };
const ROUNDS = 3;
const FAST = 30;
const CLIENTS = 8;
const COLORS = 6; // 0-2 iliq, 3-5 salqin
// Divan, gilam, chiroq, devor, bezak. Har uslubda ikkitadan: jihoz raqami = uslub * 2 + 0 yoki 1.
// Uslublar: 0 zamonaviy, 1 klassik, 2 milliy, 3 shinam.
const PRICES = [
  [9, 6, 10, 7, 5, 8, 8, 5],
  [4, 2, 7, 4, 5, 3, 5, 3],
  [4, 3, 8, 4, 5, 3, 2, 3],
  [5, 3, 7, 5, 6, 3, 2, 4],
  [7, 1, 4, 9, 2, 5, 3, 5],
];

// Xona satri: devor.parda.divan.gilam.chiroq.rasm.bezak, x - bo'sh joy.
const valid = (room) => /^[0-5](\.[0-5])(\.[0-7x]){5}$/.test(room);
const things = (room) => room.split('.').slice(2);
const cost = (room) => things(room).reduce((sum, x, k) => sum + (x === 'x' ? 0 : PRICES[k][x]), 0);
const warm = (c) => Number(c) < 3;

// Har bir istak alohida belgilanadi: natijada nima to'g'ri kelgani ko'rinsin.
function judge(want, room) {
  const colors = room.split('.').slice(0, 2).map((c) => warm(c) === want.warm);
  const style = things(room).map((x) => x !== 'x' && Math.floor(x / 2) === want.style);
  const must = things(room)[want.slot] === String(want.item);
  return { colors, style, must, points: 10 * [...colors, ...style].filter(Boolean).length + (must ? 30 : 0) };
}
function wish(id, k, style) {
  const roll = (name, n) => shuffle(`${id}:${k}:${name}`, Array.from({ length: n }, (_, x) => x))[0];
  const slot = roll('joy', 5);
  const item = style * 2 + roll('jihoz', 2);
  // Byudjet: eng arzon xatosiz xona narxi va ozgina zaxira. Shuning uchun o'ylab tanlash kerak.
  const least = PRICES.reduce((sum, list, j) => sum + (j === slot ? list[item] : Math.min(list[style * 2], list[style * 2 + 1])), 0);
  return { style, warm: roll('rang', 2) === 0, slot, item, budget: least + roll('zaxira', 3) };
}

function start(id, n) {
  const styles = shuffle(`${id}:uslub`, [0, 1, 2, 3]);
  return turn({
    id, n, wants: styles.slice(0, ROUNDS).map((style, k) => wish(id, k, style)), clients: shuffle(`${id}:mijoz`, Array.from({ length: CLIENTS }, (_, x) => x)),
    q: 0, score: Array(n).fill(0), perfect: Array(n).fill(0), step: 0, over: null,
  });
}
const turn = (s) => Object.assign(s, { phase: 'build', made: {}, gain: Array(s.n).fill(0) });
const waiting = (s) => (s.over || s.phase !== 'build' ? [] : s.score.map((_, i) => i).filter((i) => !(i in s.made)));
const ok = (s, i, id) => {
  const room = id.split('@')[0];
  return waiting(s).includes(i) && (id === '-' || (valid(room) && cost(room) <= s.wants[s.q].budget));
};

function apply(s, i, id) {
  if (s.phase === 'show') {
    s.step++;
    if (s.q + 1 >= ROUNDS) s.over = {};
    else {
      s.q++;
      turn(s);
    }
    return;
  }
  const [room, ms] = id.split('@');
  s.made[i] = room === '-' ? null : room;
  if (s.made[i]) {
    const { points } = judge(s.wants[s.q], room);
    // Tezlik faqat hamma istak bajarilganda hisoblanadi.
    s.gain[i] = points + (points === 100 ? Math.round(FAST * Math.max(0, 1 - (Number(ms) || 0) / LIMIT.build)) : 0);
    s.score[i] += s.gain[i];
    if (points === 100) s.perfect[i]++;
  }
  if (!waiting(s).length) {
    s.phase = 'show';
    s.step++;
  }
}

const any = (n) => Math.floor(Math.random() * n);
function policy(s, i, easy) {
  const sure = easy ? 0.42 : 0.85;
  const want = s.wants[s.q];
  const color = () => (Math.random() < sure ? (want.warm ? 0 : 3) + any(3) : any(COLORS));
  const list = PRICES.map((prices, k) => {
    if (k === want.slot && Math.random() < sure) return want.item;
    const [a, b] = [want.style * 2, want.style * 2 + 1];
    return Math.random() < (easy ? 0.22 : 0.66) ? (prices[a] <= prices[b] ? a : b) : any(8);
  });
  const text = () => [first, second, ...list].join('.');
  const [first, second] = [color(), color()];
  // Pul yetmasa, shart bo'lmagan jihozlardan voz kechadi.
  for (let k = 0; k < 5 && cost(text()) > want.budget; k++) if (k !== want.slot) list[k] = 'x';
  if (cost(text()) > want.budget) list[want.slot] = 'x';
  return text();
}

module.exports = {
  name: 'Uy dizayni', icon: '🛋️', sizes: [2, 3, 4], usual: 2, ms: LIMIT.build, PRICES, valid, cost, judge,
  about: 'Mijoz qanday xona xohlashini aytadi. Byudjetga sigʻdirib bezang: istaklarga eng mos xona yutadi.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  clean: (s, id) => id.split('@')[0],
  limit: (s) => LIMIT[s.phase],
  stamp: (s, id, ms) => `${id}@${Math.round(ms)}`,
  late: () => '-',
  delay: () => 18000 + Math.random() * 25000,
  seat: (s, i, done) => ({
    score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, room: s.phase === 'show' ? s.made[i] ?? null : null, right: s.perfect[i],
    ready: s.phase === 'build' && i in s.made, place: place(s, i, done),
  }),
  view: (s, me) => ({
    phase: s.phase, q: s.q, total: ROUNDS, client: s.clients[s.q], want: s.wants[s.q], step: s.step, room: s.made[me] ?? null,
    // Bezash paytida jihozlarning uslubi aytilmaydi, natijada ko'rinadi.
    marks: s.phase === 'show' && s.made[me] ? judge(s.wants[s.q], s.made[me]) : null, ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nMijoz toʻliq rozi boʻlgan xonalaringiz: ${s.perfect[i]} / ${ROUNDS}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
