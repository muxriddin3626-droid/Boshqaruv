// "Meva qo'shish" ekrani: fizika shu telefonda yuradi, serverga faqat tashlangan payt va joy boradi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { jar } from './sahna2.js';
import { how, hint, seats, shout } from './race.js';
import './meva-sim.js';

export { how, hint };
export const quiet = true;
export const clock = true;
const sim = globalThis.mevaSim;
const { W, H, LINE, TOP, SIZES, STEP, END, COOL } = sim;
const READY = 3000;
const NAMES = ['gilos', 'qulupnay', 'uzum', 'mandarin', 'xurmo', 'olma', 'nok', 'shaftoli', 'ananas', 'qovun', 'tarvuz'];
// [och rang, to'q rang, barg]
const SKIN = [
  ['#ff5a73', '#c4183a', '#4caf50'], ['#ff6f7d', '#e02644', '#4caf50'], ['#b98cff', '#7440c9', '#6a9f3a'], ['#ffb84d', '#ee7d0c', '#4caf50'], ['#ff9152', '#d8500f', '#5f8f35'],
  ['#ff6b5e', '#cf2020', '#4caf50'], ['#e3ee6b', '#a7bd21', '#5f8f35'], ['#ffc7b8', '#f58b86', '#5fae55'], ['#ffdc4a', '#e0a010', '#3f9b45'], ['#d5f59a', '#92cb48', '#5f8f35'], ['#6fd86a', '#2d9340', '#2d7a35'],
];
let my = null;

export function fruit(ctx, x, y, r, k, turn = 0, face = '') {
  const [light, dark, leaf] = SKIN[k];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(r, r);
  const dot = (a, b, c, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(a, b, c, 0, 7);
    ctx.fill();
  };
  dot(0, 0, 1, dark);
  dot(-0.03, -0.05, 0.92, light);
  if (k === 10) {
    // Tarvuz yo'llari
    ctx.strokeStyle = '#1f7a34';
    ctx.lineWidth = 0.15;
    for (const a of [-0.62, -0.22, 0.22, 0.62]) {
      const tall = Math.sqrt(0.8 - a * a);
      ctx.beginPath();
      ctx.moveTo(a, -tall);
      ctx.quadraticCurveTo(a * 1.7, 0, a, tall);
      ctx.stroke();
    }
  }
  if (k === 1) for (const [a, b] of [[-0.55, -0.25], [0.55, -0.25], [-0.3, 0.62], [0.3, 0.62], [0, -0.48], [-0.7, 0.2], [0.7, 0.2]]) dot(a, b, 0.055, '#ffe9a8');
  if (k === 8) {
    ctx.strokeStyle = '#c98a08aa';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    for (let a = -0.6; a < 0.7; a += 0.4) {
      const t = Math.sqrt(0.84 - a * a) * 0.9;
      ctx.moveTo(a - 0.25, -t);
      ctx.lineTo(a + 0.25, t);
      ctx.moveTo(a + 0.25, -t);
      ctx.lineTo(a - 0.25, t);
    }
    ctx.stroke();
  }
  // Barg
  ctx.fillStyle = leaf;
  for (const a of k === 8 ? [-0.7, 0, 0.7] : k === 1 || k === 4 ? [-1, 1] : [0.8]) {
    ctx.save();
    ctx.translate(0, -0.9);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -0.17, 0.13, 0.27, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffffff66';
  ctx.beginPath();
  ctx.ellipse(-0.45, -0.5, 0.24, 0.13, -0.7, 0, 7);
  ctx.fill();
  // Yuzi
  for (const a of [-0.3, 0.3]) {
    if (face === 'wow') dot(a, -0.02, 0.13, '#2b2130');
    else dot(a, 0, 0.1, '#2b2130');
    dot(a - 0.03, -0.05, 0.035, '#fff');
    dot(a * 1.75, 0.2, 0.1, '#ff8fa655');
  }
  ctx.strokeStyle = '#2b2130';
  ctx.lineWidth = 0.07;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (face === 'wow') ctx.arc(0, 0.27, 0.09, 0, 7);
  else ctx.arc(0, 0.12, 0.14, 0.3, 2.84);
  ctx.stroke();
  ctx.restore();
}

const now = () => (performance.now() - my.zero) / my.scale;
function advance() {
  const at = Math.floor((now() - READY) / STEP);
  if (my.g.status !== 'active' || at <= my.s.t) return;
  const [full, seen] = [my.s.full, my.s.merges];
  sim.run(my.s, at);
  if (my.s.merges > seen) {
    const fresh = my.s.news.slice(seen - my.s.merges);
    for (const [, k, x, y] of fresh) my.pops.push({ k, x, y, at: performance.now() });
    const top = Math.max(...fresh.map(([, k]) => k));
    sound(top > 5 ? 'coin' : 'pop');
    if (top > 4) buzz('pop');
    if (top > my.big && top > 5 && top < SIZES.length) my.word = { text: `${NAMES[top][0].toUpperCase()}${NAMES[top].slice(1)}! 🎉`, at: performance.now() };
    my.big = Math.max(my.big, top);
  }
  if (my.s.full > full) {
    sound('hit');
    buzz('loss');
    my.word = { text: `Idish toʻldi! −${sim.LOSS}`, at: performance.now() };
  }
  if (my.shown !== my.s.score) my.score.textContent = my.shown = my.s.score;
}
const ready = () => my.g.status === 'active' && my.s.t > 0 && my.s.t < END - 1 && my.s.t >= my.s.last + COOL;
function drop() {
  advance();
  if (!ready()) return;
  const x = Math.round(sim.limit(sim.fruit(my.s.seed, my.s.drops), my.x) * 10);
  sim.drop(my.s, x / 10);
  my.sent = performance.now();
  my.ui.send(`${my.s.t}:${x}`);
  sound('card');
}

// 3D shar ustiga yopishtiriladigan yuz.
function face(ctx, k, mood) {
  ctx.fillStyle = SKIN[k][1];
  ctx.fillRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 128, 0, 7);
  ctx.clip();
  fruit(ctx, 128, 128, 124, k, 0, mood);
}
function draw(ctx, w, h, time, w3) {
  advance();
  const { s, g } = my;
  const c = w / W;
  if (!w3) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#fff6e5');
  bg.addColorStop(1, '#ffdfe9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff80';
  for (let k = 0; k < 18; k++) {
    ctx.beginPath();
    ctx.arc(((k * 37) % 100) * c, (30 + ((k * 53) % 92)) * c, (2 + (k % 3)) * c, 0, 7);
    ctx.fill();
  }
  }
  const danger = s.high > 20;
  ctx.setLineDash([3 * c, 2.4 * c]);
  ctx.strokeStyle = danger && Math.floor(time / 130) % 2 ? '#ff2438' : '#ff8fa6';
  ctx.lineWidth = (danger ? 1.1 : 0.6) * c;
  ctx.beginPath();
  ctx.moveTo(0, LINE * c);
  ctx.lineTo(w, LINE * c);
  ctx.stroke();
  ctx.setLineDash([]);
  const list = [];
  for (const b of s.balls) {
    my.roll[b.id] = (my.roll[b.id] || 0) + (still ? 0 : (b.x - (my.was[b.id] ?? b.x)) / SIZES[b.k]) * 0.7;
    my.was[b.id] = b.x;
    const grow = b.a < 9 && b.y > TOP + 2 && !still ? 0.75 + b.a * 0.03 : 1;
    const mood = b.y - SIZES[b.k] < LINE + 4 && b.a > 60 ? 'wow' : '';
    if (w3) list.push({ id: b.id, k: b.k, x: b.x, y: b.y, r: SIZES[b.k] * grow, roll: my.roll[b.id], face: mood });
    else fruit(ctx, b.x * c, b.y * c, SIZES[b.k] * c * grow, b.k, my.roll[b.id], mood);
  }
  const next = sim.fruit(s.seed, s.drops);
  const held = g.status === 'active' && s.t < END - 1 && (ready() || !s.t);
  if (w3) {
    if (held) list.push({ id: 'next', k: next, x: sim.limit(next, my.x), y: TOP, r: SIZES[next], roll: 0, face: '' });
    w3.show(list);
    w3.render(w, h);
  }
  my.pops = my.pops.filter((p) => time - p.at < 520);
  for (const p of my.pops) {
    const k = (time - p.at) / 520;
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.4 * c * (1 - k);
    ctx.beginPath();
    ctx.arc(p.x * c, p.y * c, (SIZES[Math.min(p.k, 10)] + k * 9) * c, 0, 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (g.status !== 'active') return;
  if (s.t <= 0) {
    shout(ctx, w, String(Math.max(1, Math.ceil((READY - now()) / 1000))), w * 0.26, h * 0.45);
    shout(ctx, w, 'Barmoqni suring va qoʻyib yuboring', w * 0.05, h * 0.62);
  }
  if (s.t < END - 1) {
    const k = next;
    const x = sim.limit(k, my.x);
    if (held) {
      if (my.hold) {
        ctx.fillStyle = '#ff5a7333';
        ctx.fillRect((x - 0.5) * c, (TOP + SIZES[k]) * c, c, h);
      }
      if (!w3) fruit(ctx, x * c, TOP * c, SIZES[k] * c, k);
    }
    const after = sim.fruit(s.seed, s.drops + 1);
    ctx.fillStyle = '#ffffffb0';
    ctx.beginPath();
    ctx.roundRect(w - 19 * c, 2 * c, 17 * c, 15 * c, 4 * c);
    ctx.fill();
    ctx.fillStyle = '#a0527a';
    ctx.font = `800 ${3.6 * c}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('keyin', w - 10.5 * c, 4.6 * c);
    fruit(ctx, w - 10.5 * c, 11.4 * c, Math.min(4.6, SIZES[after]) * c, after);
  } else shout(ctx, w, 'Vaqt tugadi! 🔔', w * 0.1, h * 0.45);
  if (my.word && time - my.word.at < 1300) shout(ctx, w, my.word.text, w * 0.095, h * 0.33 - (time - my.word.at) * 0.02, '#ffe45c');
}

function touch(el) {
  const move = (e) => {
    const box = el.getBoundingClientRect();
    my.x = Math.max(0, Math.min(W, ((e.clientX - box.left) / box.width) * W));
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture?.(e.pointerId);
    my.hold = true;
    move(e);
  });
  el.addEventListener('pointermove', (e) => (my.hold || e.pointerType === 'mouse') && move(e));
  el.addEventListener('pointerup', (e) => {
    if (!my.hold) return;
    my.hold = false;
    move(e);
    drop();
  });
  el.addEventListener('pointercancel', () => (my.hold = false));
}

// Server ko'rgan tashlashlardan o'yinni qayta tiklaydi (qayta kirganda yoki aloqa uzilganda).
function resume(g, ui) {
  my.scale = g.limit / g.ms;
  my.zero = performance.now() - ui.age() - (g.limit - g.time);
  my.s = sim.replay(g.seed, g.drops);
  Object.assign(my, { roll: {}, was: {}, pops: [], big: my.s.big, shown: null });
}
export const rejoined = (g, ui) => resume(g, ui);
export function frame(g, ui) {
  my.g = g;
  my.ui = ui;
  if (g.status === 'active' && g.drops.length < my.s.drops && performance.now() - my.sent > 4000) resume(g, ui);
  if (g.status === 'done') sim.run(my.s, END);
  seats(my.top, g, ui, (s) => `${NAMES[s.big]}`, (s, i) => (i === g.me && g.status === 'active' ? my.s.score : s.score));
  my.score = my.top.querySelector(`[data-seat="${g.me}"] .score b`);
  my.shown = null;
  my.el.run();
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, g, top: make('div'), x: W / 2, sent: 0 };
    resume(g, ui);
    my.el = stage3('field-fruit', 'Meva idishi. Barmoqni surib, qoʻyib yuborsangiz meva tushadi', W / H, draw, (w) => jar(w, sim, face, SKIN.map((x) => x[2])), { area: 9, soft: 2048 });
    touch(my.el);
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box, make('div', 'fruit-row'));
  const line = root.lastChild;
  if (!line.children.length) {
    // Pastda mevalar tartibi: nima nimaga aylanadi.
    const c = document.createElement('canvas');
    const k = Math.min(3, devicePixelRatio || 1);
    [c.width, c.height] = [320 * k, 34 * k];
    const ctx = c.getContext('2d');
    ctx.scale(k, k);
    SIZES.forEach((_, i) => fruit(ctx, 16 + i * 28.8, 19, 7 + i * 0.6, i));
    c.ariaLabel = `Tartib: ${NAMES.join(', ')}`;
    line.append(c);
  }
  frame(g, ui);
}
