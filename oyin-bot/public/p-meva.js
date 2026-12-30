// "Meva qo'shish" ekrani: fizika shu telefonda yuradi, serverga faqat tashlangan payt va joy boradi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { jar } from './sahna2.js';
import { how, hint, seats, shout } from './race.js';
import { facing, moved, feels, ending } from './ropara3.js';
import { MOODS } from './tirik3.js';
import './meva-sim.js';

export { how, hint };
export const quiet = true;
export const mood = (seat, emoji) => feels(seat, MOODS[emoji]);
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

// Tasodifga oʻxshash, lekin har safar bir xil chiqadigan nuqtalar.
const at = (n) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
// Birlik doira ichiga meva poʻsti: rangi, dogʻlari, yoʻllari.
function peel(ctx, k) {
  const [light, dark] = SKIN[k];
  const spot = (a, b, c, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(a, b, c, 0, 7);
    ctx.fill();
  };
  const glow = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, `${color.slice(0, 7)}00`);
    ctx.fillStyle = g;
    ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
  };
  const base = ctx.createRadialGradient(-0.3, -0.35, 0.1, 0, 0, 1.08);
  base.addColorStop(0, light);
  base.addColorStop(1, dark);
  ctx.fillStyle = base;
  ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
  ctx.lineCap = 'round';
  if (k === 1) for (let i = 0; i < 46; i++) {
    const [x, y] = [((i * 7) % 11) * 0.19 - 0.95 + (i % 2) * 0.09, Math.floor(i / 6) * 0.26 - 0.85];
    spot(x, y + 0.02, 0.05, '#9c1028');
    spot(x, y, 0.034, '#ffe08a');
  }
  if (k === 3) for (let i = 0; i < 170; i++) spot(at(i) * 2 - 1, at(i + 300) * 2 - 1, 0.018, i % 2 ? '#c95d0055' : '#ffd98a66');
  if (k === 4) glow(0, -0.9, 0.7, '#ffcf6a90');
  if (k === 5) {
    glow(0.45, -0.75, 0.75, '#ffd257c0');
    ctx.lineWidth = 0.028;
    for (let i = 0; i < 60; i++) {
      const x = at(i) * 2 - 1;
      ctx.strokeStyle = i % 3 ? '#9c101c20' : '#ffd98a22';
      ctx.beginPath();
      ctx.moveTo(x * 0.35, -0.9);
      ctx.quadraticCurveTo(x * 1.25, 0, x * 0.8, 0.5 + at(i + 9) * 0.4);
      ctx.stroke();
    }
    for (let i = 0; i < 26; i++) spot(at(i + 50) * 1.6 - 0.8, at(i + 80) * 1.5 - 0.6, 0.014, '#ffe9b8a0');
  }
  if (k === 6) {
    glow(0.55, 0.35, 0.7, '#ffb03a90');
    for (let i = 0; i < 90; i++) spot(at(i) * 2 - 1, at(i + 200) * 2 - 1, 0.013, '#5d6a1080');
  }
  if (k === 7) {
    glow(-0.45, 0.15, 0.9, '#ff5a6ea0');
    glow(0.6, -0.5, 0.7, '#ffe08ab0');
    ctx.strokeStyle = '#c9484f70';
    ctx.lineWidth = 0.05;
    ctx.beginPath();
    ctx.moveTo(0.1, -1);
    ctx.quadraticCurveTo(0.42, -0.1, 0.16, 0.95);
    ctx.stroke();
  }
  if (k === 8) for (let y = -5; y < 6; y++) for (let x = -5; x < 6; x++) {
    const [a, b] = [(x + (y % 2 ? 0.5 : 0)) * 0.32, y * 0.21];
    ctx.fillStyle = '#a8690a';
    ctx.beginPath();
    ctx.moveTo(a, b - 0.21);
    ctx.lineTo(a + 0.16, b);
    ctx.lineTo(a, b + 0.21);
    ctx.lineTo(a - 0.16, b);
    ctx.fill();
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath();
    ctx.moveTo(a, b - 0.165);
    ctx.lineTo(a + 0.125, b);
    ctx.lineTo(a, b + 0.165);
    ctx.lineTo(a - 0.125, b);
    ctx.fill();
    spot(a, b + 0.02, 0.035, '#8a5208');
  }
  if (k === 9) {
    ctx.strokeStyle = '#f4f3cfb0';
    ctx.lineWidth = 0.022;
    for (let i = 0; i < 120; i++) {
      const [x, y, d] = [at(i) * 2 - 1, at(i + 400) * 2 - 1, at(i + 800) * 6.3];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(d) * 0.12, y + Math.sin(d) * 0.12, x + Math.cos(d + 1) * 0.26, y + Math.sin(d + 1) * 0.26);
      ctx.stroke();
    }
    ctx.strokeStyle = '#6fa83090';
    ctx.lineWidth = 0.05;
    for (const a of [-0.62, -0.2, 0.2, 0.62]) {
      ctx.beginPath();
      ctx.moveTo(a * 0.3, -1);
      ctx.quadraticCurveTo(a * 1.9, 0, a * 0.3, 1);
      ctx.stroke();
    }
  }
  if (k === 10) for (const a of [-0.95, -0.52, -0.1, 0.32, 0.76]) {
    // Tarvuz yoʻllari: chetlari arra tishidek
    ctx.fillStyle = '#12531f';
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const y = i / 12 - 1;
      ctx.lineTo(a * Math.sqrt(Math.max(0, 1.02 - y * y)) + 0.055 + at(i + a * 50) * 0.075, y);
    }
    for (let i = 24; i >= 0; i--) {
      const y = i / 12 - 1;
      ctx.lineTo(a * Math.sqrt(Math.max(0, 1.02 - y * y)) - 0.055 - at(i + 70 + a * 50) * 0.075, y);
    }
    ctx.fill();
  }
}
const pictures = [];
// Tekis koʻrinish: bir marta chiziladi, keyin tayyor rasm qoʻyiladi (telefonga yengil).
function drawn(k) {
  if (pictures[k]) return pictures[k];
  const c = document.createElement('canvas');
  c.width = c.height = 240;
  const ctx = c.getContext('2d');
  ctx.translate(120, 136);
  ctx.scale(100, 100);
  const [light, dark, leaf] = SKIN[k];
  const disc = (x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
  };
  const petal = (a, long, wide, color) => {
    ctx.save();
    ctx.translate(0, -0.9);
    ctx.rotate(a);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, -long * 0.8, wide, long, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  };
  if (k === 8) for (const a of [-0.9, 0.9, -0.45, 0.45, 0]) petal(a, 0.34, 0.12, a ? '#2f8a3f' : '#49a84f');
  if (k === 2) for (const [x, y, r] of [[-0.55, -0.45, 0.4], [0, -0.55, 0.42], [0.55, -0.45, 0.4], [-0.35, 0.02, 0.42], [0.35, 0.02, 0.42], [-0.62, 0.2, 0.32], [0.62, 0.2, 0.32], [0, 0.38, 0.42], [0, 0.72, 0.28]]) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
    g.addColorStop(0, '#f1e4ff');
    g.addColorStop(0.3, light);
    g.addColorStop(1, dark);
    ctx.fillStyle = g;
    disc(x, y, r);
    ctx.fill();
  } else {
    ctx.save();
    disc(0, 0, 1);
    ctx.clip();
    peel(ctx, k);
    const dim = ctx.createRadialGradient(-0.25, -0.35, 0.3, 0, 0, 1.05);
    dim.addColorStop(0, 'rgba(0, 0, 0, 0)');
    dim.addColorStop(1, 'rgba(40, 0, 10, .45)');
    ctx.fillStyle = dim;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    ctx.fillStyle = '#ffffff80';
    ctx.beginPath();
    ctx.ellipse(-0.42, -0.5, 0.25, 0.13, -0.7, 0, 7);
    ctx.fill();
  }
  if (k !== 8) {
    ctx.strokeStyle = '#6b4a22';
    ctx.lineWidth = 0.075;
    ctx.beginPath();
    ctx.moveTo(0, -0.86);
    ctx.quadraticCurveTo(0.03, -1.1, 0.14, -1.24);
    ctx.stroke();
    for (const a of k === 1 || k === 4 ? [-1.5, -0.8, 0.8, 1.5] : [1.05]) petal(a, 0.2, 0.1, leaf);
  }
  return (pictures[k] = c);
}
export function fruit(ctx, x, y, r, k, turn = 0, face = '') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(r, r);
  ctx.drawImage(drawn(k), -1.2, -1.36, 2.4, 2.4);
  if (face) eyes(ctx);
  ctx.restore();
}
// Idish toʻlib borayotganda qoʻrqqan yuz.
function eyes(ctx) {
  for (const a of [-0.3, 0.3]) for (const [r, color] of [[0.19, '#fff'], [0.1, '#2b2130']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(a, -0.02, r, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#2b2130';
  ctx.beginPath();
  ctx.ellipse(0, 0.33, 0.09, 0.12, 0, 0, 7);
  ctx.fill();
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
  moved(my.g.me);
}

// 3D meva ustiga yopishtiriladigan poʻst.
function face(ctx, k, mood) {
  ctx.save();
  ctx.translate(128, 128);
  ctx.scale(128, 128);
  peel(ctx, k);
  if (mood) eyes(ctx);
  ctx.restore();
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
  facing(my.top, 'meva', g, ui, [g.me, ...ui.others()], (s, i) => ({ turn: false, end: ending(g, i) }));
  // Hisobi oshgan raqib meva tashlaydi, katta meva chiqsa quvonadi.
  my.old ||= {};
  g.seats.forEach((s, i) => {
    if (i !== g.me && my.old[i] !== undefined && s.score !== my.old[i]) s.score - my.old[i] > 25 ? feels(i, 'shod') : moved(i);
    my.old[i] = s.score;
  });
  my.score = my.top.querySelector(`[data-seat="${g.me}"] .score b`);
  my.shown = null;
  my.el.run();
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, g, top: make('div'), x: W / 2, sent: 0 };
    resume(g, ui);
    my.el = stage3('field-fruit', 'Meva idishi. Barmoqni surib, qoʻyib yuborsangiz meva tushadi', W / H, draw, (w) => jar(w, sim, face, SKIN.map((x) => x[2])), { area: 9, soft: 1024 });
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
