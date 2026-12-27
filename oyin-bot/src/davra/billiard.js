// Oddiy billiard: 15 ta bir xil shar, istalganini tushirsa bo'ladi, kim birinchi 8 ta tushirsa yutadi.
// Fizikasi public/pool-sim.js da.
const sim = require('../../public/pool-sim');

const { W, H, R } = sim;
const MAX_SHOTS = 160;
const round = (v) => Math.round(v * 100) / 100;
const GOAL = 8;

function rack() {
  const balls = [{ n: 0, x: 250, y: 250 }];
  for (let row = 0, n = 1; row < 5; row++) for (let j = 0; j <= row; j++, n++) balls.push({ n, x: round(720 + row * 30), y: round(250 + (j - row / 2) * 34.6) });
  return balls;
}

const start = (id, n) => ({ n, balls: rack(), turn: 0, score: [0, 0], hand: true, opening: true, shots: 0, last: null, over: null });

// Zarba: "x,y,dx,dy,p". x,y - oq shar joyi (qo'lda bo'lsa), yo'nalish butun sonlarda.
function parse(s, id) {
  const v = String(id).split(',').map(Number);
  if (v.length !== 5 || !v.every(Number.isInteger)) return null;
  const [x, y, dx, dy, p] = v;
  if ((!dx && !dy) || Math.abs(dx) > 1e5 || Math.abs(dy) > 1e5 || p < 1 || p > 100) return null;
  if (s.hand && (!sim.free(s.balls, x, y) || (s.opening && x > 250))) return null;
  return { x, y, dx, dy, p };
}

function setup(s, shot) {
  const balls = s.balls.filter((b) => b.n !== 0);
  const cue = s.hand ? shot : s.balls.find((b) => b.n === 0);
  return [{ n: 0, x: cue.x, y: cue.y }, ...balls];
}

function apply(s, i, id) {
  const shot = parse(s, id);
  const before = setup(s, shot);
  const r = sim.finish(sim.run(before, shot));
  const { potted, first } = r;
  const foul = potted.includes(0) ? 'oq' : first === null ? 'tegmadi' : null;
  const got = potted.filter(Boolean);
  s.shots++;
  s.last = { by: i, shot: { dx: shot.dx, dy: shot.dy, p: shot.p }, before, potted, foul, got: foul ? 0 : got.length, ms: Math.round(r.steps * sim.DT * 1000) };
  s.balls = r.balls.map((b) => ({ n: b.n, x: round(b.x), y: round(b.y) }));
  Object.assign(s, { opening: false, hand: Boolean(foul) });
  if (foul) {
    // Xato zarbada tushgan sharlar hisoblanmaydi, stolga qaytadi.
    s.balls = s.balls.filter((b) => b.n !== 0);
    for (const n of got) s.balls.push(spot(s.balls, n));
  }
  s.score[i] += s.last.got;
  if (s.score[i] >= GOAL) s.over = { winner: i };
  else if (s.shots >= MAX_SHOTS) s.over = { winner: s.score[0] === s.score[1] ? null : s.score[0] > s.score[1] ? 0 : 1 };
  else if (!s.last.got) s.turn = 1 - i;
}
function spot(balls, n) {
  for (const y of [250, 200, 300, 150, 350]) for (let x = 750; x > 100; x -= 5) if (balls.every((b) => (b.x - x) ** 2 + (b.y - y) ** 2 >= 4 * R * R)) return { n, x, y };
  return { n, x: 100, y: 250 };
}

// ---------- Kompyuter ----------

const clear = (balls, x1, y1, x2, y2, skip) => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
  return balls.every((b) => {
    if (skip.includes(b.n)) return true;
    const t = (b.x - x1) * ux + (b.y - y1) * uy;
    if (t <= 0 || t >= len) return true;
    return Math.abs((b.x - x1) * uy - (b.y - y1) * ux) >= 2 * R;
  });
};

function ideas(s, cue) {
  const res = [];
  for (const b of s.balls) {
    if (!b.n) continue;
    for (const [px, py] of sim.POCKETS) {
      const d = Math.hypot(px - b.x, py - b.y);
      const [gx, gy] = [b.x - ((px - b.x) / d) * 2 * R, b.y - ((py - b.y) / d) * 2 * R];
      const len = Math.hypot(gx - cue.x, gy - cue.y);
      const cut = ((gx - cue.x) * (px - b.x) + (gy - cue.y) * (py - b.y)) / (len * d);
      if (!(cut > 0.3) || gx < R || gy < R || gx > W - R || gy > H - R) continue;
      if (!clear(s.balls, cue.x, cue.y, gx, gy, [0, b.n]) || !clear(s.balls, b.x, b.y, px, py, [0, b.n])) continue;
      res.push({ x: cue.x, y: cue.y, a: Math.atan2(gy - cue.y, gx - cue.x), p: Math.min(75, 18 + (len + d / cut) / 28), ease: cut * 900 - len / 2 - d });
    }
  }
  return res;
}

function policy(s, i, easy) {
  const spots = [];
  if (s.opening) return `230,${240 + Math.floor(Math.random() * 20)},${1e4},${Math.floor(Math.random() * 160 - 80)},96`;
  if (!s.hand) spots.push(s.balls.find((b) => b.n === 0));
  for (let k = 0; s.hand && k < 60 && spots.length < 14; k++) {
    const p = { x: Math.round(R + Math.random() * (W - 2 * R)), y: Math.round(R + Math.random() * (H - 2 * R)) };
    if (sim.free(s.balls, p.x, p.y)) spots.push(p);
  }
  const id = (c, wobble) => {
    const a = c.a + (Math.random() - 0.5) * wobble;
    return `${Math.round(c.x)},${Math.round(c.y)},${Math.round(Math.cos(a) * 1e4)},${Math.round(Math.sin(a) * 1e4)},${Math.max(1, Math.round(c.p))}`;
  };
  const test = (c) => {
    const shot = parse(s, id(c, 0));
    if (!shot) return -9;
    const r = sim.finish(sim.run(setup(s, shot), shot));
    if (r.potted.includes(0) || r.first === null) return -5;
    return r.potted.length * 10;
  };
  const best = spots.flatMap((c) => ideas(s, c)).sort((a, b) => b.ease - a.ease).slice(0, 5);
  for (const c of best) if (test(c) >= 10) return id(c, easy ? 0.09 : 0.016); // odam kabi goh-goh adashadi
  // Tushirib bo'lmasa, hech bo'lmasa biror sharga tegsin.
  let safe = null;
  for (let k = 0; k < 24 && !safe; k++) {
    const c = spots[k % spots.length];
    const own = s.balls.filter((b) => b.n);
    const b = own[k % own.length];
    const shot = { x: c.x, y: c.y, a: k < own.length ? Math.atan2(b.y - c.y, b.x - c.x) : Math.random() * 6.283, p: 30 + Math.random() * 30 };
    if (test(shot) >= 0) safe = shot;
  }
  return id(safe || { ...spots[0], a: Math.random() * 6.283, p: 40 }, 0);
}

module.exports = {
  name: 'Billiard', icon: '🎱', sizes: [2], ms: 45000,
  about: 'Hamma shar bir xil: istalganini tushiring. Kim birinchi 8 ta tushirsa, yutadi.',
  start, step: (s) => s.shots, waiting: (s) => [s.turn], apply, policy, sim,
  legal: () => [], ok: (s, i, id) => Boolean(parse(s, id)),
  limit: (s) => 45000 + (s.last?.ms || 0), // sharlar to'xtaguncha vaqt ketmasin
  delay: (s) => 1800 + (s.last?.ms || 0),
  seat: (s, i, done) => ({ score: s.score[i], place: done ? (s.over.winner === i ? 1 : 2) : 0 }),
  view: (s) => ({ goal: GOAL, balls: s.balls, turn: s.turn, inHand: s.hand, opening: s.opening, shots: s.shots, last: s.last, winner: s.over?.winner ?? null }),
  result: (s) => [0, 1].map((i) => (s.over.winner === null ? 'safe' : s.over.winner === i ? 'first' : 'loser')),
  order: (s) => (s.over.winner === 1 ? [1, 0] : [0, 1]),
  say: (s, i) => (s.over.winner === null ? '🤝 Durang' : s.over.winner === i ? '🏆 Siz yutdingiz!' : '😔 Bu safar raqib yutdi'),
  mark: () => '',
};
