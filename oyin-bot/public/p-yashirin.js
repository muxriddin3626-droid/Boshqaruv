// "Yashirin buyumlar" ekrani: bitta katta rasm, pastda topiladigan buyumlar ro'yxati.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { how, hint, seats } from './race.js';
import './yashirin-sim.js';

export { how, hint };
export const quiet = true;
export const clock = true;
const sim = globalThis.yashirinSim;
const { W, H } = sim;
const LOCK = 850;
const COLORS = ['#ff3d73', '#2f8fff', '#ffb020', '#24b56b'];
let my = null;

// ---------- Fon: har sahnaning o'z stoli ----------

function dots(ctx, n, seed, fn) {
  for (let i = 0; i < n; i++) fn(sim.dice(seed, i * 4) * W, sim.dice(seed, i * 4 + 1) * H, sim.dice(seed, i * 4 + 2), sim.dice(seed, i * 4 + 3), ctx);
}
const circle = (ctx, x, y, r, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
};
const paper = (ctx, a, b) => {
  const g = ctx.createRadialGradient(W * 0.4, H * 0.3, 60, W / 2, H / 2, H * 0.8);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
};
function petals(ctx, x, y, r, color, mid = '#ffe27a') {
  for (let k = 0; k < 5; k++) circle(ctx, x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, r * 0.75, color);
  circle(ctx, x, y, r * 0.6, mid);
}
const BACK = [
  (ctx) => { // marmar stol
    paper(ctx, '#fff6fa', '#f6bcd4');
    ctx.lineCap = 'round';
    dots(ctx, 16, 11, (x, y, a, b) => {
      ctx.strokeStyle = b > 0.5 ? '#ffffffb0' : '#e59dbb66';
      ctx.lineWidth = 3 + a * 9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 90, y + 40 * a, x + 140, y - 90 * b, x + 330, y + 120 * (a - 0.3));
      ctx.stroke();
    });
    dots(ctx, 60, 12, (x, y, a) => circle(ctx, x, y, 2 + a * 5, '#ffd98a99'));
  },
  (ctx) => { // yog'och stol va dasturxon
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = ['#d99b62', '#cf8d55', '#e0a56d'][i % 3];
      ctx.fillRect(0, i * H / 7, W, H / 7 + 1);
      ctx.fillStyle = '#8a532b66';
      ctx.fillRect(0, i * H / 7, W, 5);
      ctx.strokeStyle = '#a8683a55';
      ctx.lineWidth = 3;
      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(0, (i + k / 4) * H / 7);
        ctx.bezierCurveTo(300, (i + k / 4) * H / 7 + 16 * (k - 2), 650, (i + k / 4) * H / 7 - 18, W, (i + k / 4) * H / 7 + 6);
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.09);
    ctx.fillStyle = '#fff7ea';
    ctx.fillRect(-390, -430, 780, 860);
    ctx.fillStyle = '#ff7a6b55';
    for (let i = -390; i < 390; i += 104) ctx.fillRect(i, -430, 52, 860);
    for (let i = -430; i < 430; i += 104) ctx.fillRect(-390, i, 780, 52);
    ctx.restore();
  },
  (ctx) => { // qum va to'lqin
    paper(ctx, '#ffeec2', '#eec27e');
    dots(ctx, 260, 21, (x, y, a) => circle(ctx, x, y, 1.5 + a * 3.5, a > 0.5 ? '#d39f5866' : '#fff8'));
    [['#ffffff', 262], ['#7fe0ea', 236], ['#3fc1dd', 176], ['#2a9fcd', 96]].forEach(([color, base], j) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, base);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, base + Math.sin(x / 85 + j * 1.7) * 20);
      ctx.lineTo(W, 0);
      ctx.fill();
    });
  },
  (ctx) => { // gilam
    paper(ctx, '#c9e4ff', '#8fb6f2');
    [[470, '#ffffff'], [445, '#ff9fbd'], [370, '#fff0a8'], [290, '#a4e8c4'], [205, '#ffc08a'], [115, '#cdb4ff']].forEach(([r, color]) => circle(ctx, W / 2, H / 2, r, color));
    dots(ctx, 26, 31, (x, y, a, b) => petals(ctx, x, y, 8 + a * 9, '#ffffff99', b > 0.5 ? '#ffe27a' : '#ff9fbd'));
  },
  (ctx) => { // maysa
    paper(ctx, '#b4ec85', '#4fae55');
    ctx.lineCap = 'round';
    dots(ctx, 420, 41, (x, y, a, b) => {
      ctx.strokeStyle = a > 0.5 ? '#3d9a4a88' : '#d6f7a099';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 5, y - 16, x + (b - 0.5) * 34, y - 24 - a * 14);
      ctx.stroke();
    });
    dots(ctx, 46, 42, (x, y, a, b) => petals(ctx, x, y, 7 + a * 7, ['#ffffff', '#ffc4de', '#d8c8ff'][Math.floor(b * 3)]));
  },
  (ctx) => { // bayram dasturxoni
    paper(ctx, '#7a4fc9', '#2d1a66');
    dots(ctx, 130, 51, (x, y, a, b) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(b * 6);
      ctx.fillStyle = ['#ffd84d', '#ff7fb0', '#7fe0ff', '#a4f0b8'][Math.floor(a * 4)];
      ctx.globalAlpha = 0.75;
      ctx.fillRect(-9, -4, 18, 8);
      ctx.restore();
    });
    dots(ctx, 40, 52, (x, y, a) => circle(ctx, x, y, 3 + a * 6, '#fff3b0aa'));
  },
];

function paint() {
  const { scene, canvas } = my;
  const wide = Math.min(1000, Math.round((my.view.clientWidth || 340) * Math.min(3, devicePixelRatio || 1)));
  canvas.width = wide;
  canvas.height = Math.round(wide * H / W);
  const ctx = canvas.getContext('2d');
  ctx.scale(wide / W, wide / W);
  BACK[scene.at](ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [a, x, y, size, turn] of scene.items) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn * Math.PI / 180);
    ctx.shadowColor = '#1c0f3480';
    ctx.shadowBlur = wide / W * 14;
    ctx.shadowOffsetY = wide / W * 8;
    ctx.font = `${size * 0.84}px "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillStyle = '#fff';
    ctx.fillText(scene.things[a][0], 0, size * 0.05);
    ctx.restore();
  }
}

// ---------- O'yin ----------

const at = (el, x, y, size) => {
  el.style.left = `${x / W * 100}%`;
  el.style.top = `${y / H * 100}%`;
  if (size) el.style.width = `${size / W * 100}%`;
};
function press(e) {
  const { g, scene } = my;
  if (g.status !== 'active' || g.phase !== 'play' || performance.now() < my.lock) return;
  const r = my.canvas.getBoundingClientRect();
  const [x, y] = [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  let best = -1;
  let near = 1.05;
  scene.items.forEach(([, a, b, size], k) => {
    if (k in g.taken || my.mine.has(k)) return;
    // Topiladigan buyum chetiga tegsa ham bo'ladi: barmoq katta.
    const d = Math.hypot(a - x, b - y) / (size * (scene.find.includes(k) ? 0.62 : 0.5));
    if (d < near) [near, best] = [d, k];
  });
  if (best < 0) return;
  my.ui.send(String(best));
  if (scene.find.includes(best)) {
    my.mine.set(best, performance.now());
    mark(best, g.me, true);
    sound('coin');
    buzz('win');
  } else {
    my.lock = performance.now() + LOCK;
    sound('miss');
    buzz('loss');
    const no = make('b', 'spot-no', '✕');
    at(no, x, y);
    my.view.append(no);
    my.view.classList.add('locked');
    setTimeout(() => {
      no.remove();
      my?.view.classList.remove('locked');
    }, LOCK);
  }
}
function mark(k, who, fresh) {
  const color = COLORS[who];
  let ring = my.rings.get(k);
  if (!ring) {
    const [, x, y, size] = my.scene.items[k];
    ring = make('i', `spot${fresh ? ' new' : ''}`);
    at(ring, x, y, size * 1.12);
    my.view.append(ring);
    my.rings.set(k, ring);
  }
  ring.style.setProperty('--c', color);
  const chip = my.chips.get(k);
  chip.classList.add('got');
  chip.style.setProperty('--c', color);
}
function setup(g) {
  Object.assign(my, { q: g.q, scene: sim.scene(g.seed, g.q), mine: new Map(), rings: new Map(), chips: new Map(), lock: 0, seen: g.last?.n || 0, glow: 0 });
  my.view.replaceChildren(my.canvas);
  my.view.classList.remove('locked');
  paint();
  my.list.replaceChildren(...my.scene.find.map((k) => {
    const [pic, name] = my.scene.things[my.scene.items[k][0]];
    const el = make('span', 'seek', `<b>${pic}</b><small>${name}</small>`);
    my.chips.set(k, el);
    return el;
  }));
  my.title.textContent = `${my.scene.badge} ${my.scene.title}`;
  my.round.textContent = `${g.q + 1} / ${g.total}-rasm`;
}
export function tick(g, left, part) {
  if (!my) return;
  my.bar.style.width = part;
  // Serverga yetib bormagan yoki hisoblanmagan topilma belgisi olinadi.
  for (const [k, when] of my.mine) {
    if (k in my.g.taken || performance.now() - when < 3000) continue;
    my.mine.delete(k);
    my.rings.get(k)?.remove();
    my.rings.delete(k);
    my.chips.get(k).classList.remove('got');
  }
  // Oxirgi soniyalarda topilmaganlari miltillab yordam beradi.
  if (g.phase !== 'play' || g.status !== 'active' || left > 14000 || left < 500 || performance.now() - my.glow < 2600) return;
  my.glow = performance.now();
  const rest = my.scene.find.filter((k) => !(k in my.g.taken) && !my.mine.has(k));
  const k = rest[Math.floor(Math.random() * rest.length)];
  if (k === undefined) return;
  const [, x, y] = my.scene.items[k];
  const star = make('b', 'spot-glow', '✨');
  at(star, x, y);
  my.view.append(star);
  setTimeout(() => star.remove(), 1300);
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, q: -1, top: make('div'), view: make('div', 'seek-view'), canvas: make('canvas'), list: make('div', 'seek-list'), head: make('div', 'seek-head'), title: make('strong'), round: make('small'), foot: make('p', 'quiz-foot') };
    const time = make('span', 'quiz-time', '<i></i>');
    my.bar = time.firstChild;
    my.head.append(my.title, my.round, time);
    my.view.addEventListener('pointerdown', (e) => e.button === 0 && press(e));
  }
  Object.assign(my, { g, ui });
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.head, my.view, my.list, my.foot);
  if (my.q !== g.q) setup(g);
  seats(my.top, g, ui, (s, i) => {
    const el = ui.text('small', 'seek-dot', `🔍 ${s.found}`);
    el.style.setProperty('--c', COLORS[i]);
    return el;
  });
  for (const [k, who] of Object.entries(g.taken)) mark(Number(k), who, !my.rings.has(Number(k)));
  if (g.last && g.last.n > my.seen) {
    my.seen = g.last.n;
    if (g.last.who !== g.me && g.last.good) sound('pop');
  }
  const show = g.phase === 'show' || g.status === 'done';
  my.view.classList.toggle('over', show);
  if (show) for (const k of my.scene.find) if (!(k in g.taken)) mark(k, 9, true);
  const gain = g.seats[g.me].gain;
  my.foot.textContent = g.status === 'done' ? `${hint(g, ui)} Topgan buyumlaringiz: ${g.seats[g.me].found}` : show ? `Bu rasmda sizga ${gain < 0 ? '−' : '+'}${Math.abs(gain)}` : 'Pastdagi buyumlarni rasmdan toping';
}
