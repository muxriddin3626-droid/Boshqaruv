// Aeroxokkey: ikki kishi, kim oldin 7 ta gol ursa yutadi. Jonli o'yin: bazaga yozilmaydi, restartdan keyin boshidan boshlanadi.
// Telefon har qadamda bitasining mo'ljalini yuboradi: "raqam,x,y" (x, y o'ndan bir birlikda). Fizika public/xokkey-sim.js da.
const sim = require('../../public/xokkey-sim');
const { order, result, final, place, ending } = require('./hisob');

const { W, H, R, P, TICK } = sim;
const NEED = 7;
const [READY, GOAL] = [2800, 1500].map((ms) => Math.round(ms / TICK));
const MOST = (3.5 * 60 * 1000) / TICK; // shuncha vaqtdan keyin hisobda oldindagi yutadi
const IDLE = 7000 / TICK; // shayba bir tomonda turib qolsa, raqibga beriladi
const spots = () => [{ x: W / 2, y: H - 22 }, { x: W / 2, y: 22 }];

const start = (id, n) => face({ id, n, score: [0, 0], bots: [], ack: [0, 0], step: 0, t: 0, pads: spots(), to: [null, null], mind: [{}, {}], hits: 0, last: null, over: null }, -1, READY);
// Shayba kimning tomonidan boshlanadi: -1 - o'rtadan.
function face(s, side, wait) {
  s.phase = 'ready';
  s.wait = wait;
  s.idle = 0;
  s.puck = { x: W / 2, y: side < 0 ? H / 2 : side ? H / 2 - 24 : H / 2 + 24, vx: 0, vy: 0 };
  return s;
}
const FORM = /^(\d{1,7}),(\d{1,4}),(\d{1,4})$/;
function steer(s, i, id) {
  const [, n, x, y] = id.match(FORM).map(Number);
  s.ack[i] = n;
  s.to[i] = [x / 10, y / 10];
}

// Robot har qadamda bitasini bir oz suradi. Hisob uning o'z darvozasi pastda deb yuritiladi.
function think(s, i) {
  const flip = (y) => (i ? H - y : y);
  const [me, p] = [s.pads[i], s.puck];
  const [x, y, vy] = [p.x, flip(p.y), i ? -p.vy : p.vy];
  const mind = s.mind[i];
  if (s.step % 12 === 0) Object.assign(mind, { off: (Math.random() - 0.5) * 12, slow: 2.4 + Math.random() * 2.4, aim: 26 + Math.random() * 48 });
  const [mx, my] = [me.x, flip(me.y)];
  let [tx, ty, most] = [W / 2 + (x - W / 2) * 0.55, H - 22, mind.slow || 4];
  if (s.phase === 'run' && y > H / 2 - 3) {
    if (y > my + 2) {
      // Shayba orqada qoldi: o'z darvozasiga urib yubormasdan aylanib o'tadi.
      [tx, ty] = [x + (x < W / 2 ? R + P + 3 : -(R + P + 3)), y + 12];
    } else if (vy < 60) {
      // Darvozaning bir joyini mo'ljallab, orqasidan zarb bilan uradi.
      const [ax, ay] = [x - (mind.aim ?? 50), y + 4];
      const away = Math.hypot(ax, ay);
      const near = Math.hypot(x - mx, y - my) < 32 && my > y + 6;
      const back = near ? 0 : 19;
      [tx, ty] = [x + (ax / away) * back, y + (ay / away) * back];
      if (near) most = 7.5;
    } else [tx, ty] = [x + (mind.off || 0), Math.max(y + 14, H - 30)];
  }
  if (s.easy) most *= 0.62;
  const far = Math.hypot(tx - mx, ty - my);
  const k = far ? Math.min(1, most / far) : 0;
  return [mx + (tx - mx) * k, flip(my + (ty - my) * k)];
}

function apply(s) {
  s.step++;
  for (const i of s.bots) s.to[i] = think(s, i);
  if (s.phase !== 'run') {
    sim.step(s, s.to, TICK, false);
    if (--s.wait > 0) return;
    if (s.phase === 'goal') {
      if (Math.max(...s.score) >= NEED || (s.t >= MOST && s.score[0] !== s.score[1])) s.over = {};
      else face(s, 1 - s.last, Math.round(700 / TICK));
    } else s.phase = 'run';
    return;
  }
  s.t++;
  const side = s.puck.y > H / 2;
  const won = sim.step(s, s.to, TICK);
  if (won >= 0) {
    s.score[won]++;
    Object.assign(s, { phase: 'goal', wait: GOAL, last: won });
    return;
  }
  s.idle = side === s.puck.y > H / 2 ? s.idle + 1 : 0;
  if (s.idle > IDLE) face(s, side ? 1 : 0, Math.round(700 / TICK));
  if (s.t >= MOST && s.score[0] !== s.score[1]) s.over = {};
  else if (s.t >= MOST * 1.4) s.over = {};
}
const cut = (v) => Math.round(v * 100) / 100;

module.exports = {
  name: 'Aeroxokkey', icon: '🏒', sizes: [2], ms: TICK, live: true, steer, think,
  about: 'Bitani barmoq bilan suring va shaybani raqib darvozasiga uring. Kim oldin 7 ta gol ursa, yutadi.',
  start, step: (s) => s.step, waiting: () => [], legal: () => [], ok: (s, i, id) => !s.over && FORM.test(id), apply, policy: () => '0', result, order, limit: () => TICK,
  seat: (s, i, done) => ({ score: s.score[i], place: place(s, i, done) }),
  view: (s, me) => ({
    phase: s.phase, wait: s.wait * TICK, clock: Math.max(0, (MOST - s.t) * TICK), need: NEED, last: s.last, hits: s.hits, ack: s.ack[me], step: s.step,
    puck: [s.puck.x, s.puck.y, s.puck.vx, s.puck.vy].map(cut), pads: s.pads.map((a) => [cut(a.x), cut(a.y)]), ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nHisob: ${s.score[i]} : ${s.score[1 - i]}`,
  mark: (s, i) => ` - ${s.score[i]} gol`,
};
