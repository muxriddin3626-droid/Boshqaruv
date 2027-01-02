// Sharlar poygasi: har kimning shari bor, 3 ta poyga, har safar yo'l yangi. Jonli o'yin (live): poygani server yurgizadi.
// Har poygada 3 marta turtish mumkin. Yo'l va fizika public/shar-sim.js da.
const sim = require('../../public/shar-sim');
const { order, result, final, place, ending } = require('./hisob');

const ROUNDS = 3;
const PUSHES = 3;
const REST = 0.6; // ikki turtish orasi, soniya
const TICK = { pick: 500, ready: 3000, run: 100, show: 4500 };
const PICK = 15000;
const [LONG, AFTER] = [40, 6]; // eng uzoq poyga; birinchi shar yetgach qolganlarga berilgan vaqt
const COLORS = 12;
// Shardagi yozuv: "i" - o'z ismi, "v3" - viloyat, "j3" - jamoa. Erkin yozib bo'lmaydi: nojo'ya so'z chiqmasin.
const NAMES = {
  v: ['Toshkent', 'Samarqand', 'Buxoro', 'Xorazm', 'Fargʻona', 'Andijon', 'Namangan', 'Navoiy', 'Qashqadaryo', 'Surxondaryo', 'Jizzax', 'Sirdaryo', 'Qoraqalpogʻiston', 'Toshkent viloyati'],
  j: ['Paxtakor', 'Neftchi', 'Nasaf', 'Navbahor', 'Real Madrid', 'Barselona', 'Man City', 'Man United', 'Liverpul', 'Arsenal', 'Chelsi', 'Bavariya', 'PSJ', 'Yuventus', 'Milan', 'Inter'],
};
const nameOf = (tag) => (tag === 'i' ? null : NAMES[tag[0]][tag.slice(1)]);

const start = (id, n) => ({
  id, n, q: 0, phase: 'pick', t: 0, step: 0, score: Array(n).fill(0), wins: Array(n).fill(0), gain: Array(n).fill(0), rank: [], bots: [],
  skin: Array.from({ length: n }, (_, i) => ({ color: i, tag: 'i' })), ready: Array(n).fill(false), left: Array(n).fill(PUSHES), over: null, ...course(id, 0, n),
});
const seed = (id, q) => `${id}:${q}`;
function course(id, q, n) {
  const next = sim.dice(`${seed(id, q)}:joy`);
  const balls = sim.place(n, next);
  // Boshlang'ich joy har poygada boshqa.
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [balls[i], balls[j]] = [balls[j], balls[i]];
  }
  return { track: sim.track(seed(id, q)), balls, trail: [spots(balls)], rest: balls.map(() => ({ at: -9, y: 0, since: 0 })), plan: balls.map(() => [0, 1, 2].map((k) => 1.5 + k * 4.5 + Math.random() * 4)) };
}
const spots = (balls) => balls.flatMap((o) => [Math.round(o.x * 100), Math.round(o.y * 100), Math.round((o.a % (2 * Math.PI)) * 50)]);

function steer(s, i, id) {
  const what = id.slice(1);
  if (id === 'ok') s.ready[i] = true;
  else if (id[0] === 'c') s.skin[i].color = Number(what);
  else if (id[0] === 'n') s.skin[i].tag = what;
  else {
    s.left[i]--;
    s.rest[i].at = s.t;
    sim.push(s.balls[i], Number(id));
  }
}
function ok(s, i, id) {
  if (s.over) return false;
  if (s.phase === 'pick') {
    if (s.ready[i]) return false;
    if (/^c\d{1,2}$/.test(id)) return Number(id.slice(1)) < COLORS && !s.skin.some((x) => x.color === Number(id.slice(1)));
    return id === 'ok' || /^n(i|[vj]\d{1,2})$/.test(id) && nameOf(id.slice(1)) !== undefined;
  }
  return s.phase === 'run' && /^[123]$/.test(id) && s.left[i] > 0 && !s.balls[i].at && s.t - s.rest[i].at >= REST;
}

// Robot tasodifiy paytda, ko'pincha dumalayotgan tomoniga turtadi.
function think(s, i) {
  const [o, when] = [s.balls[i], s.plan[i]];
  if (!when.length || s.t < when[0] || !ok(s, i, '2')) return;
  when.shift();
  const side = Math.abs(o.vx) > 1 ? (o.vx > 0 ? 1 : 3) : 2;
  steer(s, i, String(Math.random() < 0.75 ? side : 1 + Math.floor(Math.random() * 3)));
}

const ranking = (s) => s.balls.map((_, i) => i).sort((a, b) => {
  const [x, y] = [s.balls[a], s.balls[b]];
  return x.at && y.at ? x.at - y.at : x.at ? -1 : y.at ? 1 : y.y - x.y;
});
function run(s) {
  for (const i of s.bots) think(s, i);
  s.trail = [];
  for (let k = 1; k <= TICK.run / 1000 / sim.H; k++) {
    s.t += sim.H;
    sim.step(s.track, s.balls, s.t);
    if (k % 12 === 0) s.trail.push(spots(s.balls));
  }
  s.balls.forEach((o, i) => {
    const r = s.rest[i];
    if (Math.abs(o.y - r.y) > 0.5) Object.assign(r, { y: o.y, since: s.t });
    else if (!o.at && s.t - r.since > 1.8) {
      // Tiqilib qoldi: o'zi sakrab chiqadi.
      o.vx = (o.x > 0 ? -1 : 1) * (2 + Math.random() * 3);
      o.vy = -4;
      r.since = s.t;
    }
  });
  const ends = s.balls.map((o) => o.at).filter(Boolean);
  if (ends.length < s.n && s.t < LONG && !(ends.length && s.t > Math.min(...ends) + AFTER)) return;
  s.rank = ranking(s);
  s.rank.forEach((i, k) => {
    s.gain[i] = 10 * (s.n - 1 - k);
    s.score[i] += s.gain[i];
  });
  s.wins[s.rank[0]]++;
  s.phase = 'show';
}

function apply(s) {
  s.step++;
  if (s.phase === 'pick') {
    s.t += TICK.pick;
    if (s.t >= PICK || s.ready.every((x, i) => x || s.bots.includes(i) || s.gone?.includes(i))) Object.assign(s, { phase: 'ready', t: 0 });
  } else if (s.phase === 'ready') s.phase = 'run';
  else if (s.phase === 'run') run(s);
  else if (s.q === ROUNDS - 1) s.over = {};
  else Object.assign(s, { q: s.q + 1, phase: 'ready', t: 0, gain: Array(s.n).fill(0), left: Array(s.n).fill(PUSHES), rank: [], ...course(s.id, s.q + 1, s.n) });
}

module.exports = {
  name: 'Sharlar poygasi', icon: '🏁', sizes: [2, 4, 6, 8], usual: 4, ms: 200, live: true, NAMES, COLORS, PUSHES,
  about: 'Shar tanlang: ismingiz, viloyatingiz yoki jamoangiz yozilsin. 3 ta poyga, har birida sharingizni 3 marta turta olasiz.',
  start, step: (s) => s.step, waiting: () => [], legal: () => [], ok, steer, apply, policy: () => 'ok', result, order,
  limit: (s) => TICK[s.phase],
  seat: (s, i, done) => ({
    score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, wins: s.wins[i], color: s.skin[i].color, tag: s.skin[i].tag, label: nameOf(s.skin[i].tag),
    ready: s.ready[i] || s.bots.includes(i), left: s.left[i], place: place(s, i, done),
  }),
  view: (s, me) => ({
    phase: s.phase, q: s.q, total: ROUNDS, seed: seed(s.id, s.q), t: s.phase === 'pick' ? 0 : Math.round(s.t * 1000), trail: s.trail, rank: s.phase === 'run' ? ranking(s) : s.rank, step: s.step,
    ...(s.phase === 'pick' && { names: NAMES, colors: COLORS, wait: Math.max(0, PICK - s.t) }), ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nYutgan poygalaringiz: ${s.wins[i]} / ${ROUNDS}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
