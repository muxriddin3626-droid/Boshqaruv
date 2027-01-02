// Tanklar jangi: navbat bilan burchak va kuch tanlab otiladi, yer o'yilib boradi. Yo'l va zarar public/tank-sim.js da.
const sim = require('../../public/tank-sim');
const { shuffle } = require('../dice');

const HP = 100;
const TURNS = 14; // har kimga; keyin joni ko'pi yutadi
const TURN_MS = 30000;
const BAGS = { katta: 2, uch: 2 };
const FORM = /^(oddiy|katta|uch),(\d{1,3}),(\d{1,3})(?:,(-?\d{1,2}))?$/;
const roll = (seed, n) => shuffle(seed, Array.from({ length: n }, (_, k) => k))[0];

// Telefonga ham, hisobga ham aynan shu yaxlitlangan yer boradi.
const tidy = (land) => land.map((v) => Math.round(v * 10) / 10);

function start(id, n) {
  const s = { id, n, turn: 0, step: 0, last: null, out: [], over: null };
  const waves = [1, 2, 3].map((k) => [(12 - k * 2) * (0.6 + roll(`${id}:tepa${k}`, 10) / 14), (k * 2.1 + roll(`${id}:en${k}`, 10) / 8) / 100, roll(`${id}:joy${k}`, 63) / 10]);
  s.land = Array.from({ length: sim.N }, (_, k) => 78 + waves.reduce((a, [h, w, p]) => a + h * 1.35 * Math.sin(k * sim.STEP * w * 0.9 + p), 0)).map((v) => Math.max(26, v));
  const gap = sim.W / n;
  s.tanks = shuffle(`${id}:tank`, Array.from({ length: n }, (_, k) => k)).map((k) => ({ x: Math.round(gap * (k + 0.5) + (roll(`${id}:sur${k}`, 21) - 10) * (n > 3 ? 0.8 : 1.4)), hp: HP, bag: { ...BAGS } }));
  for (const { x } of s.tanks) {
    // Tank tagi tekis, ikki yoni ravon ko'tarilib boradi.
    const [h, at] = [sim.level(s.land, x), Math.round(x / sim.STEP)];
    s.land = s.land.map((v, k) => h + (v - h) * Math.max(0, Math.min(1, (Math.abs(k - at) - 5) / 11)));
  }
  s.land = tidy(s.land);
  blow(s);
  return s;
}
const blow = (s) => (s.wind = (roll(`${s.id}:shamol:${s.step}`, 13) - 6) * 5);
const waiting = (s) => (s.over ? [] : [s.turn]);
function ok(s, i, id) {
  const [, gun, angle, power, move = 0] = FORM.exec(id) || [];
  return Boolean(gun) && Math.abs(move) <= sim.FUEL && waiting(s).includes(i) && Number(angle) <= 180 && Number(power) >= 10 && Number(power) <= 100 && (gun === 'oddiy' || s.tanks[i].bag[gun] > 0);
}
function apply(s, i, id) {
  const [, gun, angle, power, move = 0] = FORM.exec(id);
  const shot = { by: i, gun, angle: Number(angle), power: Number(power), wind: s.wind, move: Number(move) };
  if (gun !== 'oddiy') s.tanks[i].bag[gun]--;
  const { loss, ms } = sim.shoot(s.land, s.tanks, shot);
  s.land = tidy(s.land);
  s.last = { ...shot, loss, ms };
  s.step++;
  const dead = s.tanks.flatMap((t, k) => (t.hp <= 0 && !s.out.flat().includes(k) ? [k] : []));
  if (dead.length) s.out.push(dead);
  const live = s.tanks.flatMap((t, k) => (t.hp > 0 ? [k] : []));
  after(s, live);
}
function out(s, i) {
  s.step++;
  s.last = null;
  if (s.tanks[i].hp > 0) s.out.push([i]);
  s.tanks[i].hp = 0;
  const live = s.tanks.flatMap((t, k) => (t.hp > 0 ? [k] : []));
  if (s.turn === i || live.length < 2) after(s, live);
}
function after(s, live) {
  if (live.length < 2 || s.step >= TURNS * s.n) {
    s.over = {};
    return;
  }
  do s.turn = (s.turn + 1) % s.n; while (s.tanks[s.turn].hp <= 0);
  blow(s);
}

// Yutish tartibi: tirigi jonining ko'pligiga, qolganlari qancha kech chiqqaniga qarab.
const worth = (s, i) => (s.tanks[i].hp > 0 ? 1000 + s.tanks[i].hp : s.out.findIndex((x) => x.includes(i)) + 1);
const order = (s) => s.tanks.map((_, i) => i).sort((a, b) => worth(s, b) - worth(s, a));
function result(s) {
  const list = s.tanks.map((_, i) => worth(s, i));
  const [max, min] = [Math.max(...list), Math.min(...list)];
  return list.map((v) => (max === min ? 'safe' : v === max && list.filter((x) => x === max).length === 1 ? 'first' : v === min ? 'loser' : 'safe'));
}

// Robot bir necha yo'lni sinab ko'radi, keyin qo'li biroz qaltiraydi.
function policy(s, i, easy) {
  const foes = s.tanks.flatMap((t, k) => (k !== i && t.hp > 0 ? [t] : []));
  const goal = foes.sort((a, b) => a.hp - b.hp || Math.random() - 0.5)[Math.random() < 0.4 ? 0 : Math.floor(Math.random() * foes.length)];
  let best = { miss: 1e9, angle: 60, power: 60 };
  // Baʼzan oʻqdan qochib joyini oʻzgartiradi.
  const move = Math.random() < 0.5 ? Math.round((12 + Math.random() * (sim.FUEL - 12)) * (Math.random() < 0.5 ? -1 : 1)) : 0;
  const tanks = s.tanks.map((t) => ({ ...t }));
  tanks[i].x = sim.drive(s.land, tanks, i, move);
  const side = goal.x > tanks[i].x;
  for (let a = 30; a <= 80; a += 5) {
    for (let p = 25; p <= 100; p += 3) {
      const angle = side ? a : 180 - a;
      const { hit } = sim.fly(s.land, tanks, i, angle, p, s.wind);
      const miss = hit ? Math.hypot(hit[0] - goal.x, hit[1] - sim.top(s.land, goal.x)) + Math.random() * 3 : 1e6;
      if (miss < best.miss) best = { miss, angle, power: p };
    }
  }
  const shake = easy ? 20 : Math.max(2, 8 - Math.floor(s.step / s.n) * 0.8);
  const near = (v, w, a, b) => Math.round(Math.max(a, Math.min(b, v + (Math.random() + Math.random() - 1) * 2 * w)));
  const guns = Object.keys(sim.GUNS).filter((g) => g === 'oddiy' || (s.tanks[i].bag[g] > 0 && s.step >= s.n * 2));
  return `${guns[Math.floor(Math.random() * guns.length)]},${near(best.angle, shake, 0, 180)},${near(best.power, shake, 10, 100)},${move}`;
}

module.exports = {
  name: 'Tanklar jangi', icon: '🎯', sizes: [2, 3, 4], usual: 2, ms: TURN_MS,
  about: 'Tankni haydang, burchak va kuchni tanlab oting. Shamolga qarang, yer oʻyilib ketadi! Oxirgi qolgan tank yutadi.',
  start, out, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  limit: (s) => TURN_MS + (s.last ? s.last.ms + 1200 : 0), // o'q uchayotganda vaqt ketmasin
  delay: (s) => (s.last ? s.last.ms + 1200 : 0) + 1600,
  seat: (s, i, done) => ({ hp: s.tanks[i].hp, place: done ? order(s).indexOf(i) + 1 : 0 }),
  view: (s, me) => ({
    land: s.land.slice(), tanks: s.tanks.map(({ x, hp }) => ({ x, hp })), bag: s.tanks[me].bag, wind: s.wind, turn: s.turn, step: s.step,
    left: Math.max(0, Math.ceil((TURNS * s.n - s.step) / s.n)), last: s.last, best: s.over ? order(s)[0] : null, how: s.over ? result(s)[me] : null,
  }),
  say: (s, i) => `${{ first: '🏆 Siz yutdingiz!', loser: '😔 Tankingiz birinchi portladi', safe: result(s).includes('first') ? '👍 Yaxshi jang!' : '🤝 Durang' }[result(s)[i]]}${s.tanks[i].hp > 0 ? `\nQolgan joningiz: ${s.tanks[i].hp}` : ''}`,
  mark: (s, i) => (s.tanks[i].hp > 0 ? ` - ❤️ ${s.tanks[i].hp}` : ' - 💥'),
};
