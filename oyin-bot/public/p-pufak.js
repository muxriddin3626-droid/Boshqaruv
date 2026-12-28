// "Pufakchalar jangi" ekrani: nishonga olib otish. Natijani server hisoblaydi, to'p uchguncha javob yetib keladi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { bubbles } from './sahna2.js';
import { how, hint, seats, shout } from './race.js';
import './pufak-sim.js';

export { how, hint };
export const quiet = true;
export const clock = true;
const sim = globalThis.pufakSim;
const { W, ROWS, TALL, GX, GY } = sim;
const H = GY + 2.4;
const PAINT = [['#ff7a95', '#d81f4f'], ['#ffd84d', '#e39a00'], ['#6ee07f', '#1f9a4a'], ['#69c4ff', '#1b6fd0'], ['#c79bff', '#7a3bd4']];
let my = null;

function bubble(ctx, x, y, r, k) {
  if (my.balls) return my.balls.push([x, y, r, k, ctx.globalAlpha]);
  const [light, dark] = PAINT[k];
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.25, light);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
}
const parse = (text) => text.split('/').map((x) => [...x].map((v) => (v === '.' ? -1 : Number(v))));
function aimed() {
  const [x, y] = my.aim;
  const dy = Math.max(0.01, GY - y);
  const dx = x - GX;
  const k = 1000 / Math.max(Math.abs(dx), dy);
  return [Math.round(dx * k), Math.max(150, Math.round(dy * k))];
}
function shoot() {
  const { g } = my;
  if (!my.aim || my.fly || g.status !== 'active' || !g.mine) return;
  const [dx, dy] = aimed();
  my.fly = { ...sim.fly(my.rows, my.odd, dx, dy), at: performance.now(), n: g.n, color: my.hand[0] };
  my.hand = [my.hand[1], -1];
  my.ui.send(`${g.n}:${dx},${dy}`);
  sound('card');
}
const SPEED = 0.055; // birlik/ms
// To'p yetib bordi va server javob berdi: yangi maydon ko'rsatiladi.
function settle(time) {
  const f = my.fly;
  const { g } = my;
  if (!f) return;
  const gone = (time - f.at) * SPEED;
  if (gone < f.path.length * 0.2 && g.status === 'active') return;
  if (g.n === f.n && g.status === 'active') {
    if (time - f.at > 4000) load(g); // xabar yo'qolgan
    return;
  }
  const last = g.last;
  const odd = my.odd;
  load(g);
  if (!last) return;
  for (const [list, drop] of [[last.pop, false], [last.fall, true]]) {
    list.forEach(([r, c, color], k) => {
      const [x, y] = sim.spot(odd, r, c);
      my.bits.push({ x, y, color, drop, at: time + k * 16, vx: (Math.random() - 0.5) * 6 });
    });
  }
  const all = last.pop.length + last.fall.length;
  sound(all ? (all > 6 ? 'coin' : 'pop') : 'move');
  if (all > 6) buzz('win');
  if (last.clean) my.word = 'Hammasi yorildi! +100 🎉';
  else if (last.full) my.word = 'Toʻlib qoldi! −50';
  else if (last.send) my.word = `Zoʻr! Raqibga ${last.send} qator 😈`;
  else if (last.combo > 2) my.word = `Ketma-ket x${last.combo}! +${last.gain}`;
  else my.word = all ? `+${last.gain}` : last.rows ? 'Yangi qator tushdi' : '';
  my.wordAt = time;
  if (last.full) buzz('loss');
}
function load(g) {
  const s = g.seats[g.me];
  Object.assign(my, { rows: parse(s.rows), odd: s.odd, hand: [...g.hand], fly: null });
}

function back(ctx, w, h) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2c2170');
  bg.addColorStop(1, '#8c3f9e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff30';
  for (let k = 0; k < 26; k++) ctx.fillRect(((k * 61) % 100) * 0.01 * w, ((k * 37) % 100) * 0.01 * h, 2, 2);
}
function draw(ctx, w, h, time, w3) {
  const { g } = my;
  settle(time);
  const c = w / W;
  my.balls = w3 ? [] : null;
  if (!w3) back(ctx, w, h);
  const line = (1 + (ROWS - 0.45) * TALL) * c;
  ctx.setLineDash([c * 0.6, c * 0.5]);
  ctx.strokeStyle = my.rows.length >= ROWS - 1 && Math.floor(time / 200) % 2 ? '#ff4d5e' : '#ffffff60';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, line);
  ctx.lineTo(w, line);
  ctx.stroke();
  ctx.setLineDash([]);
  my.rows.forEach((row, r) => row.forEach((v, x) => {
    if (v < 0) return;
    const [bx, by] = sim.spot(my.odd, r, x);
    bubble(ctx, bx * c, by * c, c * 0.97, v);
  }));
  const free = g.status === 'active' && !my.fly && my.hand[0] >= 0;
  if (my.hold && my.aim && free) {
    const { path, cell } = sim.fly(my.rows, my.odd, ...aimed());
    for (let k = 9; k < path.length; k += 7) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.25, 0.95 - k * 0.006)})`;
      ctx.beginPath();
      ctx.arc(path[k][0] * c, path[k][1] * c, c * 0.17, 0, 7);
      ctx.fill();
    }
    const [bx, by] = sim.spot(my.odd, ...cell);
    ctx.strokeStyle = PAINT[my.hand[0]][0];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx * c, by * c, c * 0.85, 0, 7);
    ctx.stroke();
  }
  // Otadigan joy
  ctx.fillStyle = '#ffffff26';
  ctx.beginPath();
  ctx.arc(GX * c, GY * c, c * 1.75, 0, 7);
  ctx.fill();
  if (my.hand[0] >= 0) {
    const push = my.fly && !still ? Math.min(1, (time - my.fly.at) / 200) : 1;
    bubble(ctx, (GX - 4 * (1 - push)) * c, (GY + 0.7 * (1 - push)) * c, c * (0.75 + 0.35 * push), my.hand[0]);
  }
  if (my.hand[1] >= 0) bubble(ctx, (GX - 4) * c, (GY + 0.7) * c, c * 0.72, my.hand[1]);
  ctx.fillStyle = '#ffffffc0';
  ctx.font = `800 ${c * 0.8}px Nunito, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('keyin', (GX - 6) * c, (GY + 0.7) * c);
  // Yangi qatorgacha nechta xato qolgani
  for (let k = 0; k < 5; k++) {
    ctx.fillStyle = k < g.miss ? '#fff' : '#ffffff35';
    ctx.beginPath();
    ctx.arc((GX + 3.6 + k * 0.95) * c, (GY + 0.7) * c, c * 0.3, 0, 7);
    ctx.fill();
  }
  if (g.due && g.status === 'active') {
    ctx.fillStyle = '#ff4d5e';
    ctx.beginPath();
    ctx.roundRect(w - c * 5.9, c * 0.3, c * 5.6, c * 1.5, c * 0.7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(`⚠️ +${g.due} qator`, w - c * 3.1, c * 1.1);
  }
  if (my.fly) {
    const at = Math.min(my.fly.path.length - 1, Math.floor(((time - my.fly.at) * SPEED) / 0.2));
    const end = at === my.fly.path.length - 1;
    const [x, y] = end ? sim.spot(my.odd, ...my.fly.cell) : my.fly.path[at];
    bubble(ctx, x * c, y * c, c * 0.97, my.fly.color);
  }
  my.bits = my.bits.filter((b) => time - b.at < (b.drop ? 750 : 320));
  for (const b of my.bits) {
    const t = Math.max(0, time - b.at) / 1000;
    if (b.drop) bubble(ctx, (b.x + b.vx * t * 0.5) * c, (b.y + 32 * t * t) * c, c * 0.9, b.color);
    else {
      const k = t / 0.32;
      ctx.globalAlpha = 1 - k;
      bubble(ctx, b.x * c, b.y * c, c * (0.97 + k * 0.5), b.color);
      ctx.globalAlpha = 1;
    }
  }
  if (w3) {
    w3.show(my.balls.map(([x, y, r, k, a]) => [x / c, y / c, r / c, k, a]));
    w3.render(w, h);
    my.balls = null;
  }
  if (my.word && time - my.wordAt < 1100) shout(ctx, w, my.word, w * (my.word.length > 14 ? 0.068 : 0.11), h * 0.62 - (time - my.wordAt) * 0.02, '#ffe45c');
  if (!g.n && !my.hold && free) shout(ctx, w, '👆 Nishonga oling, qoʻyib yuboring', w * 0.052, h * 0.72);
}
function touch(el) {
  const move = (e) => {
    const box = el.getBoundingClientRect();
    my.aim = [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H];
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture?.(e.pointerId);
    my.hold = true;
    move(e);
  });
  el.addEventListener('pointermove', (e) => my.hold && move(e));
  el.addEventListener('pointerup', (e) => {
    if (!my.hold) return;
    move(e);
    my.hold = false;
    // Barmoqni to'pdan pastga olib tushsa, fikridan qaytgan bo'ladi.
    if (my.aim[1] < GY - 0.6) shoot();
  });
  el.addEventListener('pointercancel', () => (my.hold = false));
}
// Raqibning maydoni kichkina ko'rinib turadi.
function mini(s) {
  const el = document.createElement('canvas');
  el.className = 'mini-bubbles';
  [el.width, el.height] = [W * 6, ROWS * 10];
  const ctx = el.getContext('2d');
  parse(s.rows).forEach((row, r) => row.forEach((v, x) => {
    if (v < 0) return;
    const [bx, by] = sim.spot(s.odd, r, x);
    ctx.fillStyle = PAINT[v][0];
    ctx.beginPath();
    ctx.arc(bx * 6, by * 5.6, 5.4, 0, 7);
    ctx.fill();
  }));
  return el;
}
export function frame(g, ui) {
  if (g.due > (my.g?.due || 0)) {
    sound('miss');
    buzz('hit');
  }
  my.g = g;
  my.ui = ui;
  if (!my.fly) load(g);
  seats(my.top, g, ui, (s, i) => (i !== g.me && g.status === 'active' ? mini(s) : ''));
  my.el.run();
}
export const rejoined = (g) => load(g);
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, top: make('div'), bits: [], fly: null, foot: ui.text('p', 'quiz-foot', '3 ta bir xil rang yoriladi. Koʻp yorsangiz, raqibga qator tushadi') };
    my.el = stage3('field-bubble', 'Pufakchalar maydoni. Barmoqni surib nishonga oling va qoʻyib yuboring', W / H, draw, (w) => bubbles(w, { W, H }, PAINT), { area: 12, soft: 2048 });
    touch(my.el);
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box, my.foot);
  frame(g, ui);
}
