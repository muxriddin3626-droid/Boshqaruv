// Bombachi: labirintda bomba qo'yib devor va raqibni portlatish, oxirgi qolgan yutadi. Jonli o'yin, 3 ta raund.
// O'z odamini telefon darhol yuritadi va har katakni aytadi ("m<katak>"), server tezlik va devorni tekshiradi; "b" - bomba.
const { order, result, final, place, ending } = require('./hisob');

const [W, H] = [11, 13];
const TICK = 100;
const ROUNDS = 3;
const [READY, SHOW] = [30, 35];
const [FUSE, FLAME] = [25, 5];
const SHRINK = { from: 480, every: 45, most: 3 }; // qadamlarda
const LAST = 950;
const PACE = [240, 200, 165]; // ms, bitta katak uchun: krossovka olsa tezlashadi
const MOST = { bombs: 5, power: 6, pace: PACE.length - 1 };
const HOMES = [W + 1, W * (H - 1) - 2, W * 2 - 2, W * (H - 2) + 1];
const STEP = [-W, 1, W, -1];
const near = (k) => STEP.map((d) => k + d);

const start = (id, n) => round({ id, n, q: 0, score: Array(n).fill(0), wins: Array(n).fill(0), bots: [], step: 0, over: null });
function round(s) {
  Object.assign(s, { phase: 'ready', wait: READY, t: 0, ring: 0, bombs: [], flames: [], gain: Array(s.n).fill(0), prizes: {} });
  const safe = new Set(HOMES.flatMap((k) => [k, ...near(k)]));
  // '#' - buzilmas devor, '+' - g'isht, '.' - yo'l.
  s.map = Array.from({ length: W * H }, (_, k) => {
    const [x, y] = [k % W, Math.floor(k / W)];
    if (!x || !y || x === W - 1 || y === H - 1 || (x % 2 === 0 && y % 2 === 0)) return '#';
    return !safe.has(k) && Math.random() < 0.72 ? '+' : '.';
  });
  // seen - telefondan kelgan buyruqlar soni, raundlar orasida ham davom etadi.
  s.men = HOMES.slice(0, s.n).map((at, i) => ({ at, alive: !s.gone?.includes(i), bombs: 1, power: 2, pace: 0, shield: 0, safe: 0, go: 0, seen: s.men?.[i].seen || 0, hot: 0, dir: 2 }));
  return s;
}
const bombAt = (s, k) => s.bombs.some((b) => b.at === k);
const free = (s, k) => s.map[k] === '.' && !bombAt(s, k);

function put(s, i) {
  const m = s.men[i];
  if (bombAt(s, m.at) || s.bombs.filter((b) => b.i === i).length >= m.bombs) return;
  s.bombs.push({ at: m.at, i, power: m.power, left: FUSE });
}
function walk(s, i, to) {
  const m = s.men[i];
  if (m.go < 1 || !near(m.at).includes(to) || !free(s, to)) return;
  m.go--;
  m.dir = near(m.at).indexOf(to);
  m.at = to;
  take(s, m);
}
function take(s, m) {
  const got = s.prizes[m.at];
  if (!got || s.map[m.at] !== '.') return;
  delete s.prizes[m.at];
  if (got === 'shield') m.shield = 1;
  else m[got] = Math.min(MOST[got], m[got] + 1);
}
function steer(s, i, id) {
  const m = s.men[i];
  m.seen++;
  if (s.phase !== 'run' || !m.alive) return;
  if (id === 'b') put(s, i);
  else walk(s, i, Number(id.slice(1)));
}

// Portlash yetadigan kataklar; g'ishtga borib to'xtaydi.
function blast(s, at, power) {
  const list = [at];
  for (const d of STEP) {
    for (let k = 1; k <= power; k++) {
      const c = at + d * k;
      if (s.map[c] === '#') break;
      list.push(c);
      if (s.map[c] === '+') break;
    }
  }
  return list;
}
const GIFTS = ['bombs', 'bombs', 'power', 'power', 'power', 'pace', 'pace', 'shield'];
function explode(s) {
  const ready = s.bombs.filter((b) => b.left <= 0);
  const [cells, bricks] = [new Set(), new Set()];
  // Olov yetgan boshqa bombalar ham portlaydi.
  for (let b = ready.shift(); b; b = ready.shift()) {
    if (!s.bombs.includes(b)) continue;
    s.bombs.splice(s.bombs.indexOf(b), 1);
    for (const c of blast(s, b.at, b.power)) {
      cells.add(c);
      if (s.map[c] === '+') bricks.add(c);
      ready.push(...s.bombs.filter((x) => x.at === c));
    }
  }
  for (const c of cells) {
    delete s.prizes[c];
    s.flames = s.flames.filter((f) => f.at !== c);
    s.flames.push({ at: c, left: FLAME });
  }
  for (const c of bricks) {
    s.map[c] = '.';
    if (Math.random() < 0.36) s.prizes[c] = GIFTS[Math.floor(Math.random() * GIFTS.length)];
  }
}

// ---------- Robot ----------

// Katak necha qadamdan keyin yonadi (ketma-ket portlash hisobga olinadi).
function danger(s, extra = []) {
  const bombs = [...s.bombs, ...extra].map((b) => ({ left: b.left, cells: blast(s, b.at, b.power), at: b.at }));
  for (let k = 0; k < bombs.length; k++) for (const a of bombs) for (const b of bombs) if (a.left < b.left && a.cells.includes(b.at)) b.left = a.left;
  const map = new Map(s.flames.map((f) => [f.at, 0]));
  for (const b of bombs) for (const c of b.cells) map.set(c, Math.min(map.get(c) ?? 99, b.left));
  if (s.t > SHRINK.from - 40 && s.ring < SHRINK.most) for (let c = 0; c < W * H; c++) if (edge(c) === s.ring + 1) map.set(c, Math.min(map.get(c) ?? 99, 8));
  return map;
}
const edge = (k) => Math.min(k % W, W - 1 - (k % W), Math.floor(k / W), H - 1 - Math.floor(k / W));
// Kenglik bo'yicha qidiruv: good(katak) bo'lgan eng yaqin joyga birinchi qadam.
function route(s, i, hot, good, most = 40) {
  const m = s.men[i];
  const cost = PACE[m.pace] / TICK;
  const seen = new Set([m.at]);
  const list = [{ k: m.at, first: null, d: 0 }];
  for (const x of list) {
    if (good(x.k, x.d)) return x;
    if (x.d >= most) continue;
    for (const k of near(x.k).sort(() => Math.random() - 0.5)) {
      const when = hot.get(k);
      const at = (x.d + 1) * cost;
      // Yetib borganda yonayotgan yoki yonishga juda oz qolgan katakka kirmaydi.
      if (seen.has(k) || !free(s, k) || (when !== undefined && when <= at + 2 * cost && when + FLAME + 1 >= at)) continue;
      seen.add(k);
      list.push({ k, first: x.first ?? k, d: x.d + 1 });
    }
  }
  return null;
}
function think(s, i) {
  const m = s.men[i];
  if (m.go < 1) return null;
  const hot = danger(s);
  if (hot.has(m.at)) {
    // Shoshilmagan robot ba'zan kech qochadi, shuning uchun uni yutsa bo'ladi.
    if (hot.get(m.at) > 9 && Math.random() < (s.easy ? 0.7 : 0.3)) return null;
    const out = route(s, i, hot, (k) => !hot.has(k));
    return out?.first ? `m${out.first}` : null;
  }
  if (Math.random() < (s.easy ? 0.62 : 0.12)) return null; // robot ham o'ylanib qoladi
  const foes = s.men.flatMap((x, j) => (j !== i && x.alive ? [x.at] : []));
  const mine = s.bombs.filter((b) => b.i === i).length;
  const reach = (k) => blast(s, k, m.power);
  const worth = (k) => near(k).filter((c) => s.map[c] === '+').length + (reach(k).some((c) => foes.some((f) => f === c || near(f).includes(c))) ? 3 : 0);
  if (mine < m.bombs && worth(m.at) && Math.random() < 0.85) {
    const then = danger(s, [{ at: m.at, power: m.power, left: FUSE }]);
    if (route(s, i, then, (k) => !then.has(k), 7)) return 'b';
  }
  const calm = (k) => !hot.has(k);
  const prize = route(s, i, hot, (k, d) => d > 0 && s.prizes[k] && calm(k), 7);
  if (prize) return `m${prize.first}`;
  const spot = mine < m.bombs && route(s, i, hot, (k, d) => d > 0 && calm(k) && worth(k) > 0);
  if (spot) return `m${spot.first}`;
  // Ish qolmasa raqib tomonga yuradi.
  const foe = route(s, i, hot, (k, d) => d > 0 && calm(k) && foes.some((f) => Math.abs((f % W) - (k % W)) + Math.abs(Math.floor(f / W) - Math.floor(k / W)) < 3));
  return foe && Math.random() < 0.6 ? `m${foe.first}` : null;
}

function run(s) {
  s.t++;
  const live = s.men.map((_, i) => i).filter((i) => s.men[i].alive);
  for (const i of live) s.men[i].go = Math.min(2.2, s.men[i].go + TICK / PACE[s.men[i].pace]);
  for (const i of live) {
    if (!s.bots.includes(i)) continue;
    const id = think(s, i);
    if (id) steer(s, i, id);
  }
  for (const f of s.flames) f.left--;
  s.flames = s.flames.filter((f) => f.left > 0);
  for (const b of s.bombs) b.left--;
  explode(s);
  const crushed = [];
  if (s.t >= SHRINK.from && (s.t - SHRINK.from) % SHRINK.every === 0 && s.ring < SHRINK.most) {
    s.ring++;
    for (let k = 0; k < W * H; k++) {
      if (edge(k) !== s.ring) continue;
      s.map[k] = '#';
      delete s.prizes[k];
      crushed.push(k);
    }
    s.bombs = s.bombs.filter((b) => s.map[b.at] !== '#');
    s.flames = s.flames.filter((f) => s.map[f.at] !== '#');
  }
  const fire = new Set(s.flames.map((f) => f.at));
  const dead = live.filter((i) => {
    const m = s.men[i];
    if (crushed.includes(m.at)) return true;
    m.hot = fire.has(m.at) ? m.hot + 1 : 0;
    if (m.safe > 0) m.safe--;
    // Internet kechikishi uchun: olovda bir qadam turgan odam kuymaydi.
    if (m.hot < 2 || m.safe) return false;
    if (!m.shield) return true;
    m.shield = 0;
    m.safe = 12;
    return false;
  });
  for (const i of dead) {
    s.men[i].alive = false;
    s.gain[i] = 10 * (s.n - live.length);
  }
  const rest = live.filter((i) => !dead.includes(i));
  if (rest.length > 1 && s.t < LAST) return;
  for (const i of rest) s.gain[i] = 10 * (s.n - rest.length);
  if (rest.length === 1) s.wins[rest[0]]++;
  s.score = s.score.map((x, i) => x + s.gain[i]);
  s.phase = 'show';
  s.wait = SHOW;
}
function apply(s) {
  s.step++;
  if (s.phase === 'run') return run(s);
  if (--s.wait > 0) return undefined;
  if (s.phase === 'ready') s.phase = 'run';
  else if (++s.q >= ROUNDS) {
    s.q--;
    s.over = {};
  } else round(s);
  return undefined;
}

module.exports = {
  name: 'Bombachi', icon: '💣', sizes: [2, 3, 4], usual: 2, ms: TICK, live: true, W, H, steer, blast, danger,
  about: 'Bomba qoʻying va qoching! Gʻishtlarni portlatib kuch yigʻing, raqibni tuzoqqa tushiring. Oxirgi qolgan yutadi.',
  start, out: (s, i) => (s.men[i].alive = false), step: (s) => s.step, waiting: () => [], legal: () => [], ok: (s, i, id) => !s.over && /^(b|m\d{1,3})$/.test(id), apply, policy: () => 'b', result, order, limit: () => TICK,
  seat: (s, i, done) => ({ score: s.score[i], gain: s.phase === 'show' ? s.gain[i] : 0, alive: s.men[i].alive, wins: s.wins[i], place: place(s, i, done) }),
  view: (s, me) => ({
    w: W, h: H, phase: s.phase, wait: s.wait * TICK, q: s.q, total: ROUNDS, ring: s.ring, soon: s.t > SHRINK.from - 40 && s.ring < SHRINK.most, step: s.step,
    map: s.map.join(''), prizes: s.prizes, bombs: s.bombs.map((b) => [b.at, b.left, b.i]), flames: s.flames.map((f) => f.at),
    men: s.men.map((m) => [m.at, m.dir, Number(m.alive), m.shield, m.safe ? 1 : 0, PACE[m.pace]]), seen: s.men[me].seen, kit: [s.men[me].bombs, s.men[me].power, s.men[me].pace], ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nYutgan raundlaringiz: ${s.wins[i]} / ${ROUNDS}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
