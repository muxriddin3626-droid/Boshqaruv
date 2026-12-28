// Ilonlar jangi: hamma bitta maydonda, oxirgi qolgan ilon yutadi. Jonli o'yin: maydon o'zi yuradi (live),
// o'yinchi faqat yo'nalish beradi. Har qadam bazaga yozilmaydi, restartdan keyin o'yin boshidan boshlanadi.
const { order, result, final, place, ending } = require('./hisob');

const [W, H] = [15, 19];
const ROUNDS = 3;
const LIMIT = { ready: 3000, show: 3500 };
const SHRINK = { from: 130, every: 20, most: 5 };
const LAST = 420; // bundan uzoq davom etmaydi
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // tepa, o'ng, past, chap
const HOMES = [[2, 4, 2], [W - 3, H - 5, 0], [W - 3, 4, 2], [2, H - 5, 0]];

const start = (id, n) => round({ id, n, q: 0, score: Array(n).fill(0), wins: Array(n).fill(0), bots: [], step: 0, over: null });
function round(s) {
  s.phase = 'ready';
  s.t = 0;
  s.ring = 0;
  s.apples = [];
  s.gain = Array(s.n).fill(0);
  s.snakes = HOMES.slice(0, s.n).map(([x, y, dir], i) => ({
    body: [0, 1, 2].map((k) => (y - STEP[dir][1] * k) * W + x), dir, queue: [], grow: 0, apples: 0, alive: !s.gone?.includes(i),
  }));
  feed(s);
  return s;
}
const inside = (s, x, y) => x >= s.ring && y >= s.ring && x < W - s.ring && y < H - s.ring;
const taken = (s) => new Set(s.snakes.filter((x) => x.alive).flatMap((x) => x.body));
function feed(s) {
  const full = taken(s);
  const free = Array.from({ length: W * H }, (_, k) => k).filter((k) => !full.has(k) && !s.apples.includes(k) && inside(s, k % W, Math.floor(k / W)));
  while (s.apples.length < s.n + 1 && free.length) s.apples.push(...free.splice(Math.floor(Math.random() * free.length), 1));
}
// Yangi bosh qayerda bo'ladi; -1 - devor.
function ahead(s, head, dir) {
  const [x, y] = [(head % W) + STEP[dir][0], Math.floor(head / W) + STEP[dir][1]];
  return inside(s, x, y) ? y * W + x : -1;
}

function steer(s, i, id) {
  const snake = s.snakes[i];
  const dir = Number(id);
  const now = snake.queue.at(-1) ?? snake.dir;
  if (snake.queue.length < 3 && dir !== now && dir !== (now + 2) % 4) snake.queue.push(dir);
}

function area(s, from, full, most) {
  const seen = new Set([from]);
  const list = [from];
  for (let k = 0; k < list.length && list.length < most; k++) {
    for (const d of [0, 1, 2, 3]) {
      const to = ahead(s, list[k], d);
      if (to < 0 || full.has(to) || seen.has(to)) continue;
      seen.add(to);
      list.push(to);
    }
  }
  return list.length;
}
function think(s, i) {
  const { body, dir } = s.snakes[i];
  const full = taken(s);
  const far = (k) => Math.min(...s.apples.map((a) => Math.abs((a % W) - (k % W)) + Math.abs(Math.floor(a / W) - Math.floor(k / W))));
  const ways = [dir, (dir + 1) % 4, (dir + 3) % 4].map((d) => ({ d, to: ahead(s, body[0], d) })).filter(({ to }) => to >= 0 && !full.has(to));
  if (!ways.length) return dir;
  const careful = Math.random() < (s.easy ? 0.55 : 0.8); // robot ba'zan adashadi
  const mark = ({ d, to }) => (careful ? Math.min(40, area(s, to, full, 40)) * 3 : 0) - far(to) + (d === dir ? 0.5 : 0);
  return ways.sort((a, b) => mark(b) - mark(a))[0].d;
}

function run(s) {
  s.t++;
  const live = s.snakes.map((_, i) => i).filter((i) => s.snakes[i].alive);
  for (const i of live) {
    const x = s.snakes[i];
    if (s.bots.includes(i)) x.dir = think(s, i);
    else if (x.queue.length) x.dir = x.queue.shift();
  }
  if (s.t >= SHRINK.from && (s.t - SHRINK.from) % SHRINK.every === 0 && s.ring < SHRINK.most) {
    s.ring++;
    s.apples = s.apples.filter((k) => inside(s, k % W, Math.floor(k / W)));
  }
  const heads = new Map(live.map((i) => [i, ahead(s, s.snakes[i].body[0], s.snakes[i].dir)]));
  for (const i of live) {
    const x = s.snakes[i];
    if (s.apples.includes(heads.get(i))) {
      x.grow++;
      x.apples++;
    }
    if (x.grow) x.grow--;
    else x.body.pop();
  }
  s.apples = s.apples.filter((k) => ![...heads.values()].includes(k));
  const full = taken(s);
  const dead = live.filter((i) => {
    const to = heads.get(i);
    // Boshma-bosh urilsa, uzuni qoladi, teng bo'lsa ikkalasi ham chiqadi.
    return to < 0 || full.has(to) || live.some((j) => j !== i && heads.get(j) === to && s.snakes[j].body.length >= s.snakes[i].body.length);
  });
  for (const i of live) if (!dead.includes(i)) s.snakes[i].body.unshift(heads.get(i));
  for (const i of dead) {
    const x = s.snakes[i];
    x.alive = false;
    s.gain[i] = 10 * (s.n - live.length) + x.apples;
    s.apples.push(...x.body.filter((k, n) => n % 2 === 0 && !s.apples.includes(k) && inside(s, k % W, Math.floor(k / W))));
  }
  const rest = live.filter((i) => !dead.includes(i));
  s.apples = s.apples.filter((k) => !rest.some((i) => s.snakes[i].body.includes(k)));
  feed(s);
  if (rest.length > 1 && s.t < LAST) return;
  for (const i of rest) s.gain[i] = 10 * (s.n - rest.length) + s.snakes[i].apples;
  if (rest.length === 1) s.wins[rest[0]]++;
  s.score = s.score.map((x, i) => x + s.gain[i]);
  s.phase = 'show';
}

function apply(s) {
  s.step++;
  if (s.phase === 'ready') s.phase = 'run';
  else if (s.phase === 'run') run(s);
  else if (++s.q >= ROUNDS) {
    s.q--;
    s.over = {};
  } else round(s);
}
const pace = (s) => Math.max(145, 215 - s.t * 0.25);

module.exports = {
  name: 'Ilonlar jangi', icon: '🐍', sizes: [2, 3, 4], usual: 2, ms: 200, live: true, W, H, steer, think,
  about: 'Barmoq bilan suring, ilon buriladi. Olma yeb uzaying, devor va ilonlarga urilmang. Oxirgi qolgan yutadi.',
  start, out: (s, i) => (s.snakes[i].alive = false), step: (s) => s.step, waiting: () => [], legal: () => [], ok: (s, i, id) => s.phase !== 'show' && !s.over && /^[0-3]$/.test(id) && s.snakes[i].alive,
  apply, policy: () => '0', result, order,
  limit: (s) => (s.phase === 'run' ? pace(s) : LIMIT[s.phase]),
  seat: (s, i, done) => ({ score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, alive: s.snakes[i].alive, long: s.snakes[i].body.length, wins: s.wins[i], place: place(s, i, done) }),
  view: (s, me) => ({
    w: W, h: H, phase: s.phase, q: s.q, total: ROUNDS, ring: s.ring, soon: s.t >= SHRINK.from - 15 && s.ring < SHRINK.most, apples: s.apples,
    snakes: s.snakes.map(({ body, dir, alive }) => ({ body, dir, alive })), step: s.step, ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nYutgan raundlaringiz: ${s.wins[i]} / ${ROUNDS}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
