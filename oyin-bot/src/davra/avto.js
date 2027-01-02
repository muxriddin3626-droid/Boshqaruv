// Mashina poygasi: 2-4 mashina bitta yo'lda. Jonli o'yin: bazaga yozilmaydi, restartdan keyin boshidan boshlanadi.
// Telefon har qadamda "raqam,x,nitro" yuboradi (x yuzdan bir birlikda, nitro - necha marta bosilgani). Fizika public/avto-sim.js da.
const sim = require('../../public/avto-sim');
const { order, result, final, place, ending } = require('./hisob');

const { LONG, TICK, LANES } = sim;
const READY = Math.round(3500 / TICK);
const AFTER = Math.round(14000 / TICK); // birinchi marraga yetgach, qolganlar shuncha kutiladi
const SHOW = Math.round(1800 / TICK);
const MOST = Math.round(170000 / TICK);
const HOME = { 2: [-0.4, 0.4], 3: [-0.62, 0, 0.62], 4: [-0.75, -0.25, 0.25, 0.75] };
// Poyga gavjum bo'lsin: joylar 6 ta mashinagacha 🤖 haydovchilar bilan to'ladi. Ular o'yinchi emas, g'olib faqat o'yinchilardan chiqadi.
const GRID = 6;
const PACE = [0.93, 0.9, 0.87, 0.84];

function start(id, n) {
  const seed = Math.floor(Math.random() * 1e9);
  // O'yinchilar orqadan boshlaydi: quvib o'tadigan mashina ko'p bo'ladi.
  const cars = [...HOME[n].map((x) => sim.car(x)), ...Array.from({ length: GRID - n }, (_, k) => sim.car(k % 2 ? 0.45 : -0.45, 12 + Math.floor(k / 2) * 11))];
  return {
    id, n, seed, road: sim.track(seed), phase: 'ready', wait: READY, t: 0, step: 0, bots: [], score: Array(n).fill(0), rank: [],
    cars, to: cars.map((c) => c.x), uses: Array(GRID).fill(0), pedal: Array(GRID).fill(1), ack: Array(n).fill(0), time: Array(n).fill(0), fin: [], end: 0,
    mind: cars.map((c, i) => ({ x: c.x, skill: i < n ? 0.93 + Math.random() * 0.05 : PACE[i - n] + Math.random() * 0.02 })), over: null,
  };
}
const FORM = /^(\d{1,7}),(-?\d{1,3}),(\d{1,4})(?:,([012]))?$/; // oxirgisi pedal, yuborilmasa gaz
function steer(s, i, id) {
  const [, n, x, uses, pedal = 1] = id.match(FORM).filter((v) => v !== undefined).map(Number);
  s.ack[i] = n;
  s.pedal[i] = pedal;
  s.to[i] = Math.max(-135, Math.min(135, x)) / 100;
  // Start berilmasdan bosilgan nitro yonmaydi.
  if (s.phase === 'run') s.uses[i] = uses;
}

function think(s, i) {
  const [c, m] = [s.cars[i], s.mind[i]];
  if (s.step % 9 === i) {
    // Oldindagi buyum va mashinalarga qarab eng qulay yo'lakni tanlaydi, ba'zan adashadi.
    const see = s.road.items.filter((a) => a.z > c.z + 4 && a.z < c.z + c.v * 1.3);
    const cars = s.cars.filter((o) => o !== c && o.z > c.z + 3 && o.z < c.z + 26 && o.v < c.v + 1);
    const cost = (x) => Math.abs(x - c.x) * 0.5 + see.reduce((sum, a) => sum + (Math.abs(a.x - x) > 0.33 ? 0 : 'nsr'.includes(a.t) ? -1.2 : 3), 0) + cars.filter((o) => Math.abs(o.x - x) < 0.45).length * 2.6;
    const lane = Math.random() < 0.09 ? LANES[Math.floor(Math.random() * 3)] : [...LANES].sort((a, b) => cost(a) - cost(b))[0];
    m.x = lane + (Math.random() - 0.5) * 0.16;
    if (c.tank && !c.boost && c.z > 80 && Math.abs(sim.turn(s.road, c.z + 50)) < 0.45 && Math.random() < 0.3) s.uses[i] = c.used + 1;
  }
  s.to[i] = m.x;
}

const ranks = (s) => s.time.map((_, i) => i).sort((a, b) => (s.time[a] && s.time[b] ? s.time[a] - s.time[b] : s.time[a] ? -1 : s.time[b] ? 1 : s.cars[b].z - s.cars[a].z));
// Yo'lovchi mashinalar o'yinchilardan uzoqlashib ham, qolib ham ketmaydi.
const pack = (s, i, lead) => s.mind[i].skill + Math.max(-0.1, Math.min(0.12, (lead - s.cars[i].z) / 1600));
function apply(s) {
  s.step++;
  if (s.phase === 'ready') {
    if (--s.wait <= 0) s.phase = 'run';
    return;
  }
  s.t++;
  s.cars.forEach((_, i) => (i >= s.n || s.bots.includes(i)) && think(s, i));
  const now = s.cars.map((c) => [c.z, c.x, c.v]);
  const lead = Math.max(...now.slice(0, s.n).map(([z]) => z));
  s.cars.forEach((c, i) => {
    if (s.gone?.includes(i)) return void (c.v = 0); // chiqib ketdi: mashinasi toʻxtaydi
    const more = i >= s.n ? pack(s, i, lead) : sim.chase(c.z, lead) * (s.bots.includes(i) ? s.mind[i].skill * (s.easy ? 0.88 : 1) : 1);
    sim.step(c, s.road, s.to[i], s.uses[i], TICK, more, now.filter((_, k) => k !== i), s.pedal[i]);
  });
  // Marra vaqti qadam ichidagi ulushi bilan: bir qadamda yetganlar ham ajraladi.
  const late = (c) => ((c.z - LONG) / Math.max(1, c.v)) * 1000;
  const fresh = s.cars.map((c, i) => i).filter((i) => s.cars[i].z >= LONG && !s.fin.includes(i)).sort((a, b) => late(s.cars[b]) - late(s.cars[a]));
  s.fin.push(...fresh);
  for (const i of fresh) if (i < s.n) s.time[i] = s.t * TICK - late(s.cars[i]);
  s.rank = ranks(s);
  const home = s.time.filter(Boolean).length;
  if (home && !s.end) s.end = s.t + AFTER;
  if (home === s.n) s.end = Math.min(s.end, s.t + SHOW);
  if (s.t < (s.end || MOST)) return;
  s.rank.forEach((i, k) => (s.score[i] = 10 * (s.n - 1 - k)));
  s.over = {};
}
const cut = (v) => Math.round(v * 1000) / 1000;
const clock = (ms) => `${Math.floor(ms / 60000)}:${(Math.floor(ms / 100) / 10 % 60).toFixed(1).padStart(4, '0')}`;

module.exports = {
  name: 'Mashina poygasi', icon: '🏎', sizes: [2, 3, 4], usual: 2, ms: TICK, live: true, steer, think,
  about: '3 aylana, 6 ta mashina. ◀ ▶ tugma yoki rul bilan buring, gaz va tormozni bosing, burilishning ichki tomonidan drift qiling, 🔥 nitro bilan quvib oʻting.',
  start, step: (s) => s.step, waiting: () => [], legal: () => [], ok: (s, i, id) => !s.over && FORM.test(id), apply, policy: () => '0', result, order, limit: () => TICK,
  seat: (s, i, done) => ({ score: s.score[i], at: s.rank.indexOf(i) + 1, time: Math.round(s.time[i]), place: place(s, i, done) }),
  view: (s, me) => ({
    seed: s.seed, phase: s.phase, wait: s.wait * TICK, t: s.t * TICK, left: s.end ? (s.end - s.t) * TICK : 0, step: s.step, ack: s.ack[me],
    car: Object.fromEntries(Object.entries(s.cars[me]).map(([k, v]) => [k, cut(v)])),
    cars: s.cars.map((c, i) => [cut(c.z), cut(c.x), cut(c.v), (c.boost > 0 ? 1 : 0) + (c.air > 0 ? 2 : 0) + (c.skid > 0.2 ? 4 : 0) + (s.pedal[i] === 2 ? 8 : 0)]), fin: s.fin, ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\n${s.time[i] ? `Marraga ${clock(s.time[i])} da yetdingiz, ${s.cars.length} ta mashina ichida ${s.fin.indexOf(i) + 1}-oʻrin` : `Yoʻlning ${Math.min(99, Math.floor((s.cars[i].z / LONG) * 100))}% ini bosib oʻtdingiz`}`,
  mark: (s, i) => (s.time[i] ? ` - ${clock(s.time[i])}` : ' - yetib kelmadi'),
};
