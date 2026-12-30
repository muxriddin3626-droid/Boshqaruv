// "Aeroxokkey" ekrani. Hisobni server yuritadi, telefon esa internet kechikishi sezilmasligi uchun
// server hali ko'rmagan harakatlarini shu yerning o'zida oldindan hisoblab chizadi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { rink } from './sahna.js';
import { MOODS } from './tirik3.js';
import './xokkey-sim.js';

const sim = globalThis.xokkeySim;
const { W, H, R, P, LEFT, RIGHT, TICK } = sim;
export const quiet = true;
const MINE = ['#38c6ff', '#0b77c2'];
const FOE = ['#ff6b7d', '#c22745'];
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export const mood = (i, emoji) => i !== my?.g.me && my?.el.w3?.mood(MOODS[emoji]);
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: '🤝 Durang' }[g.how];
  return '';
}
export function effects(was, g) {
  if (was.phase === g.phase) return;
  if (g.phase === 'goal') {
    my?.el?.w3?.mood(g.last === g.me ? 'xafa' : 'shod');
    sound(g.last === g.me ? 'coin' : 'miss');
    buzz(g.last === g.me ? 'win' : 'hit');
  } else if (g.phase === 'run' && was.phase === 'ready') sound('check');
}

const copy = (s) => ({ hits: s.hits, puck: { ...s.puck }, pads: s.pads.map((a) => ({ ...a })) });
const aims = (own) => (my.g.me ? [null, own] : [own, null]);

// Server holatidan boshlab, u hali ko'rmagan mo'ljallarimni qayta yurgizadi.
function sync(g) {
  const [x, y, vx, vy] = g.puck;
  const s = { hits: g.hits, puck: { x, y, vx, vy }, pads: g.pads.map(([a, b]) => ({ x: a, y: b })) };
  my.wait = my.wait.filter((p) => p.n > g.ack).slice(-14);
  my.goal = false;
  for (const p of my.wait) if (sim.step(s, aims(p.to), TICK, g.phase === 'run' && !my.goal) >= 0) my.goal = true;
  my.s = s;
}
function click() {
  if (my.s.hits <= my.hits) return;
  my.hits = my.s.hits;
  if (performance.now() - (my.rang || 0) < 90) return;
  my.rang = performance.now();
  sound('move');
}

function advance(now) {
  const { g } = my;
  if (g.status !== 'active') return;
  if (now - my.last > 400) my.last = now - TICK; // ilova orqa fonda turgan
  while (now - my.last >= TICK) {
    my.last += TICK;
    const to = my.aim || [my.s.pads[g.me].x, my.s.pads[g.me].y];
    my.wait.push({ n: ++my.n, to });
    if (my.wait.length > 40) my.wait.shift();
    my.ui.send(`${my.n},${to.map((v) => Math.round(Math.max(0, v) * 10)).join()}`);
    if (sim.step(my.s, aims(to), TICK, g.phase === 'run' && !my.goal) >= 0) my.goal = true;
    click();
  }
}

function disc(ctx, x, y, r, [light, dark], c) {
  ctx.fillStyle = 'rgba(0, 20, 50, .22)';
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r, 0, 7);
  ctx.fill();
  for (const [k, color] of [[1, dark], [0.86, light], [0.5, dark], [0.42, light]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y - (k < 0.6 ? c * 0.7 : 0), r * k, 0, 7);
    ctx.fill();
  }
}

function draw(ctx, w, h, now, w3) {
  const { g } = my;
  const c = w / W;
  advance(now);
  const shown = copy(my.s);
  sim.step(shown, aims(my.aim), Math.min(TICK, now - my.last), g.phase === 'run' && !my.goal && g.status === 'active');
  const dt = Math.min(0.1, (now - my.drawn) / 1000 || 0);
  my.drawn = now;
  // Server tuzatishi sakrab ko'rinmasin: farq asta yo'qoladi.
  if (my.fix) {
    const [dx, dy] = [my.seen[0] - shown.puck.x, my.seen[1] - shown.puck.y];
    my.err = Math.hypot(dx, dy) > 45 ? [0, 0] : [dx, dy];
    my.fix = false;
  }
  my.err = my.err.map((v) => v * Math.exp(-dt * 13));
  my.seen = [shown.puck.x + my.err[0], shown.puck.y + my.err[1]];
  const foe = shown.pads[1 - g.me];
  my.foe = my.foe ? [my.foe[0] + (foe.x - my.foe[0]) * Math.min(1, dt * 22), my.foe[1] + (foe.y - my.foe[1]) * Math.min(1, dt * 22)] : [foe.x, foe.y];
  if (w3) {
    // Hajmli stol: tagida 3D, bu yerda faqat yozuvlar.
    const turn = (x, y) => (g.me ? [W - x, H - y] : [x, y]);
    const { x, y } = shown.pads[g.me];
    w3.show({ own: turn(x, y), foe: turn(...my.foe), at: turn(...my.seen), live: g.phase === 'run', shown: g.phase !== 'goal', bump: 0, end: g.status !== 'done' || g.how === 'safe' ? '' : g.how === 'first' ? 'xafa' : 'shod' });
    w3.render(w, h);
    return words(ctx, w, h, now);
  }
  const at = (x, y) => (g.me ? [(W - x) * c, (H - y) * c] : [x * c, y * c]);

  ctx.fillStyle = '#eef9ff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(70, 140, 190, .13)';
  for (let y = 5; y < H; y += 10) for (let x = 5; x < W; x += 10) ctx.fillRect(x * c - 1, y * c - 1, 2, 2);
  ctx.lineWidth = c * 1.1;
  ctx.strokeStyle = '#ff5a6e';
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, c * 15, 0, 7);
  ctx.stroke();
  for (const [y, color] of [[0, FOE[0]], [h, MINE[0]]]) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(w / 2, y, ((RIGHT - LEFT) / 2) * c, 0, 7);
    ctx.stroke();
    ctx.fillStyle = '#14122b';
    ctx.fillRect(LEFT * c, y ? h - c * 2.4 : 0, (RIGHT - LEFT) * c, c * 2.4);
    ctx.fillStyle = color;
    for (const x of [0, RIGHT]) ctx.fillRect(x * c, y ? h - c * 2.4 : 0, LEFT * c, c * 2.4);
  }

  const [px, py] = at(...my.seen);
  if (!still && g.phase === 'run') {
    my.tail.push([px, py]);
    if (my.tail.length > 9) my.tail.shift();
    my.tail.forEach(([x, y], k) => {
      ctx.fillStyle = `rgba(255, 170, 40, ${k * 0.035})`;
      ctx.beginPath();
      ctx.arc(x, y, R * c * (0.4 + k * 0.06), 0, 7);
      ctx.fill();
    });
  } else my.tail = [];
  disc(ctx, ...at(...my.foe), P * c, FOE, c);
  const own = shown.pads[g.me];
  disc(ctx, ...at(own.x, own.y), P * c, MINE, c);
  if (g.phase !== 'goal') {
    ctx.fillStyle = '#14122b';
    ctx.beginPath();
    ctx.arc(px, py, R * c, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath();
    ctx.arc(px, py, R * c * 0.72, 0, 7);
    ctx.fill();
  }

  words(ctx, w, h, now);
}
function words(ctx, w, h, now) {
  const { g } = my;
  const say = (big, small) => {
    ctx.fillStyle = 'rgba(20, 18, 43, .72)';
    ctx.fillRect(0, h * 0.385, w, h * 0.23);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = `800 ${w * 0.13}px Nunito, sans-serif`;
    ctx.fillText(big, w / 2, h * 0.475);
    ctx.font = `700 ${w * 0.055}px Nunito, sans-serif`;
    ctx.fillText(small, w / 2, h * 0.565);
  };
  if (g.status === 'done') return;
  if (g.phase === 'goal') say(g.last === g.me ? 'GOOOL! 🎉' : 'Gol oʻtdi 😬', `${g.seats[g.me].score} : ${g.seats[1 - g.me].score}`);
  else if (g.phase === 'ready' && !g.seats.some((s) => s.score) && g.clock > 209000) say(String(Math.max(1, Math.ceil((g.wait - (now - my.at)) / 1000))), 'Pastdagi koʻk bita sizniki');
}

function touch(el) {
  const move = (e) => {
    const box = el.getBoundingClientRect();
    // Bita barmoq ostida qolib ketmasin, biroz yuqorida turadi.
    const [a, b] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
    const over = e.pointerType === 'mouse' ? 0 : 8;
    const [p, q] = (el.w3 && el.w3.touch(a, b)) || [a * W, b * H];
    const [x, y] = [p, q - over];
    my.aim = sim.home(my.g.me, ...(my.g.me ? [W - x, H - y] : [x, y]));
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture?.(e.pointerId);
    move(e);
  });
  el.addEventListener('pointermove', (e) => (e.pointerType === 'mouse' || e.pressure > 0 || e.buttons) && move(e));
}

function seats(g, ui) {
  const done = g.status === 'done';
  my.top.replaceChildren(...[g.me, 1 - g.me].map((i) => {
    const s = g.seats[i];
    return ui.seat(i, { role: done && g.how !== 'safe' ? (s.place === 1 ? '🥇' : '🥈') : '', body: make('span', 'score', `<b><i class="snake-dot" style="background:${(i === g.me ? MINE : FOE)[0]}"></i> ${s.score}</b>`), on: false });
  }));
}
export function frame(g, ui) {
  const fresh = my.g !== g;
  my.g = g;
  my.ui = ui;
  if (fresh) {
    my.at = performance.now() - ui.age();
    my.n = Math.max(my.n, g.ack);
    sync(g);
    if (g.hits < my.hits - 3) my.hits = g.hits;
    click();
    my.fix = Boolean(my.seen);
  }
  const key = g.status + g.seats.map((s) => s.score).join();
  if (my.key !== key) {
    my.key = key;
    seats(g, ui);
  }
  const s = Math.ceil(g.clock / 1000);
  const foot = g.status === 'done' ? `Hisob: ${g.seats[g.me].score} : ${g.seats[1 - g.me].score}` : s ? `${g.need} ta golgacha · ⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '⚡️ Keyingi gol hal qiladi!';
  if (my.foot.textContent !== foot) my.foot.textContent = foot;
  my.el.run();
}
export const rejoined = () => {
  my.wait = [];
};
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, top: make('div', 'seats n2 quiz-seats'), foot: ui.text('p', 'quiz-foot', ''), n: g.ack, wait: [], hits: g.hits, last: performance.now(), drawn: 0, err: [0, 0], tail: [] };
    my.el = stage3('field-puck', 'Aeroxokkey stoli. Bitani barmoq bilan suring', W / H, draw, (w3) => rink(w3, sim, MINE, FOE, { girl: g.seats[1 - g.me].figure === 'f' }), { fov: 30, area: 11, people: true });
    touch(my.el);
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box, my.foot);
  frame(g, ui);
}
