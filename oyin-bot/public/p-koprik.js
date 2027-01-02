// Ko'prik ekrani: ikki sevishgan daryoning ikki tomonidan taxta tashlab, o'rtada uchrashadi.
import { make, button } from './table.js';
import { sound, buzz, burst } from './fx.js';

export const quiet = true;
export const clock = true;
const [W, H] = [720, 760];
const [LEFT, RIGHT, DECK] = [96, 624, 500]; // qirg'oqlar va ko'prik balandligi
const SWING = 108; // taxta shuncha tebranadi
const TAU = Math.PI * 2;

let g, ui, canvas, ctx, dropBtn, heads;
let falling = []; // tushayotgan taxtalar
let word = null; // { text, at, x, color }
let endAt = 0;
let sent = 0;
let swingAt = 0;

export const how = (v) => (v.won ? 'win' : 'loss');
export function hint(v, u) {
  if (v.status === 'done') return v.won ? '💞 Uchrashdingiz!' : v.late ? '⏰ Vaqt tugadi' : '🌊 Koʻprik quladi';
  return v.laid[v.me].length >= v.planks ? `Siz tayyor! ${u.short(1 - v.me)} qoʻymoqda...` : '';
}
export function tick(v, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
}

const seatOfSide = (side) => (side ? 1 - g.me : g.me); // 0 - chap, u doim o'zim
const slot = () => (RIGHT - LEFT) / (g.planks * 2);
const spot = (side, k) => (side ? RIGHT - slot() * (k + 0.5) : LEFT + slot() * (k + 0.5));
const spread = (off) => (off / 500) * SWING;

export function effects(was, v) {
  const l = v.last;
  if (!l || l.n === was.last?.n) return;
  const side = l.seat === v.me ? 0 : 1;
  const k = v.laid[l.seat].length - (l.held ? 1 : 0);
  g = v;
  const x = spot(side, k) + spread(l.off) * (side ? -1 : 1);
  falling.push({ side, k, x, held: l.held, exact: l.exact, off: l.off, at: performance.now() });
  setTimeout(() => {
    sound(l.held ? (l.exact ? 'coin' : 'move') : 'miss');
    if (!side) buzz(l.held ? 'move' : 'loss');
    word = { text: l.exact ? 'Aynan joyida!' : l.held ? 'Turdi' : 'Tushib ketdi!', at: performance.now(), x: Math.max(130, Math.min(W - 130, x)), color: l.exact ? '#ffe45c' : l.held ? '#ffffff' : '#ff8f8f' };
  }, 260);
  if (!side) swingAt = performance.now() + 420;
  if (v.status === 'done') {
    endAt = performance.now() + 700;
    if (v.won) setTimeout(() => burst('❤️💞💖', 20), 2600);
  }
}

// ---------- Chizish ----------

function box(x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
function heart(x, y, s, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.3, y, x - s * 0.8, y - s, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.8, y - s, x + s * 1.3, y, x, y + s * 0.9);
  ctx.fill();
}
function sky(t) {
  const s = ctx.createLinearGradient(0, 0, 0, DECK);
  s.addColorStop(0, '#5b3f9c');
  s.addColorStop(0.5, '#f0719c');
  s.addColorStop(1, '#ffc98f');
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath();
  ctx.arc(W / 2, 372, 70, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#8b4d8f';
  ctx.beginPath();
  ctx.moveTo(0, 460);
  for (const [x, y] of [[90, 350], [190, 430], [300, 372], [400, 440], [520, 340], [630, 420], [720, 368], [720, 640], [0, 640]]) ctx.lineTo(x, y);
  ctx.fill();
  ctx.fillStyle = '#ffffff55';
  for (const [x, y, r, v] of [[130, 90, 26, 6], [420, 150, 20, 9], [600, 70, 30, 5]]) {
    const at = ((x + (t / 1000) * v) % (W + 160)) - 80;
    for (const [dx, k] of [[-r, 0.7], [0, 1], [r, 0.75]]) {
      ctx.beginPath();
      ctx.arc(at + dx * 1.1, y, r * k, 0, TAU);
      ctx.fill();
    }
  }
}
function river(t) {
  const s = ctx.createLinearGradient(0, 590, 0, H);
  s.addColorStop(0, '#5a7fd6');
  s.addColorStop(1, '#253a86');
  ctx.fillStyle = s;
  ctx.fillRect(0, 600, W, H - 600);
  ctx.strokeStyle = '#ffffff4a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let k = 0; k < 12; k++) {
    const x = ((k * 97 + (t / 1000) * (18 + (k % 3) * 9)) % 560) + 80;
    const y = 624 + (k % 5) * 27;
    ctx.beginPath();
    ctx.moveTo(x - 20, y);
    ctx.quadraticCurveTo(x, y + 5 * Math.sin(t / 500 + k), x + 20, y);
    ctx.stroke();
  }
}
function banks() {
  for (const side of [0, 1]) {
    ctx.save();
    if (side) {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    ctx.fillStyle = '#6b4a3a';
    ctx.beginPath();
    ctx.moveTo(0, DECK);
    ctx.lineTo(LEFT, DECK);
    ctx.lineTo(LEFT - 8, 610);
    ctx.lineTo(LEFT + 16, H);
    ctx.lineTo(0, H);
    ctx.fill();
    ctx.fillStyle = '#4b332b';
    for (const [x, y, w] of [[14, 560, 34], [44, 640, 38], [12, 700, 46]]) ctx.fillRect(x, y, w, 9);
    box(-20, DECK - 6, LEFT + 26, 26, 12, '#4fb56b');
    box(LEFT - 12, DECK - 74, 12, 76, 4, '#6d4322');
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(LEFT - 6, DECK - 78, 9, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
function plank(x, y, tilt = 0, exact = false, alpha = 1) {
  const w = slot() - 3;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  box(-w / 2, -8, w, 20, 5, exact ? '#e0a052' : '#b9793e');
  box(-w / 2, -8, w, 7, 4, exact ? '#ffd38a' : '#d99a5a');
  if (exact) heart(0, 4, 5, '#e8396f');
  ctx.restore();
}
// Odamcha: qizcha yoki bolacha. walk - qadam fazasi.
function person(x, y, girl, walk, flip) {
  const step = Math.sin(walk) * 11;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = girl ? '#f2c3a0' : '#33406e';
  for (const s of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(step * s, -3);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f2c3a0';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, -66);
  ctx.lineTo(20, -52 + step * 0.3);
  ctx.stroke();
  if (girl) {
    ctx.fillStyle = '#5a2b22';
    ctx.beginPath();
    ctx.ellipse(-4, -92, 22, 27, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff5c93';
    ctx.beginPath();
    ctx.moveTo(-10, -74);
    ctx.lineTo(10, -74);
    ctx.lineTo(23, -24);
    ctx.lineTo(-23, -24);
    ctx.fill();
  } else box(-14, -76, 28, 50, 9, '#3d8bfd');
  ctx.fillStyle = '#f7cfae';
  ctx.beginPath();
  ctx.arc(0, -96, 18, 0, TAU);
  ctx.fill();
  ctx.fillStyle = girl ? '#5a2b22' : '#2c1e1a';
  ctx.beginPath();
  ctx.arc(-1, -101, 19, Math.PI * 0.95, Math.PI * 1.95);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(9, -95, 2.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ff9d9d99';
  ctx.beginPath();
  ctx.arc(8, -87, 4, 0, TAU);
  ctx.fill();
  ctx.restore();
}
const period = (k) => 3000 - k * 190;
// 0..1000: taxtaning hozirgi joyi (serverga ham shu boradi).
const place = (now) => 500 + 500 * Math.sin(((now - swingAt) / period(g.laid[g.me].length)) * TAU - Math.PI / 2);

function crane(side, x, k, shy) {
  const y = DECK - 190;
  ctx.globalAlpha = shy ? 0.55 : 1;
  ctx.strokeStyle = '#fff4dc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(spot(side, k), 0);
  ctx.lineTo(x, y - 34);
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x - 16, y - 6);
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x + 16, y - 6);
  ctx.stroke();
  plank(x, y, 0, false, ctx.globalAlpha);
  ctx.globalAlpha = 1;
}

function draw(now) {
  if (!canvas?.isConnected) return;
  requestAnimationFrame(draw);
  if (!g) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  sky(now);
  river(now);
  banks();
  const active = g.status !== 'done';
  falling = falling.filter((f) => now - f.at < (f.held ? 260 : 1300));
  const collapse = !active && !g.won && now > endAt ? (now - endAt) / 1000 : 0;
  for (const side of [0, 1]) {
    const laid = g.laid[seatOfSide(side)];
    laid.forEach((off, k) => {
      if (falling.some((f) => f.held && f.side === side && f.k === k)) return;
      const drop = Math.max(0, collapse - (laid.length - k) * 0.12);
      plank(spot(side, k), DECK + 4 + drop * drop * 520, off * 0.0011 * (side ? -1 : 1) + drop * (side ? -2 : 2), !off);
    });
    if (active && laid.length < g.planks) {
      const x = spot(side, laid.length);
      const w = slot();
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = side ? '#ffffff66' : '#ffe45c';
      ctx.strokeRect(x - w / 2 + 2, DECK - 5, w - 4, 20);
      ctx.setLineDash([]);
      const busy = falling.some((f) => f.side === side && now - f.at < 420);
      if (!busy && (side || now >= swingAt)) crane(side, side ? x + Math.sin(now / 520) * SWING * 0.8 : x + spread(place(now) - 500), laid.length, side);
    }
  }
  for (const f of falling) {
    const t = (now - f.at) / 260;
    const from = DECK - 190;
    if (f.held) plank(f.x + (spot(f.side, f.k) - f.x) * t * t, from + (DECK + 4 - from) * t * t, f.off * 0.0011 * t, f.exact);
    else {
      const y = from + 194 * t * t;
      plank(f.x, Math.min(y, 650), t * 0.9, false, y > 640 ? Math.max(0, 1 - (now - f.at - 480) / 800) : 1);
    }
  }
  const meet = !active && g.won && now > endAt ? Math.min(1, (now - endAt) / 1900) : 0;
  for (const side of [0, 1]) {
    const laid = g.laid[seatOfSide(side)].length;
    const x = meet ? (side ? 672 : 48) + ((side ? W / 2 + 26 : W / 2 - 26) - (side ? 672 : 48)) * meet : side ? 672 : 48;
    const wave = collapse ? 0 : meet && meet < 1 ? now / 75 : laid === g.planks && active ? Math.sin(now / 160) : 0;
    person(x, DECK - 4 + (meet === 1 ? -Math.abs(Math.sin(now / 260)) * 8 : 0), g.seats[seatOfSide(side)].figure === 'f', wave, side === 1);
  }
  if (meet === 1) heart(W / 2, DECK - 168 + Math.sin(now / 300) * 5, 30 + Math.sin(now / 200) * 3, '#ff3f7c');
  if (word && now - word.at < 900) {
    const a = (now - word.at) / 900;
    ctx.globalAlpha = 1 - a * a;
    ctx.font = '900 38px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3b1d55';
    ctx.strokeText(word.text, word.x, 262 - a * 26);
    ctx.fillStyle = word.color;
    ctx.fillText(word.text, word.x, 262 - a * 26);
    ctx.globalAlpha = 1;
  }
}

function drop() {
  const now = performance.now();
  if (!g || g.status === 'done' || g.laid[g.me].length >= g.planks || now < swingAt || now - sent < 420) return;
  sent = now;
  ui.send(`p${Math.round(place(now))}`);
  swingAt = Math.max(swingAt, now + 3000); // javob kelguncha kran ko'rinmaydi
  setTimeout(() => swingAt > performance.now() + 1500 && (swingAt = performance.now()), 1600);
}

export function render(root, v, u) {
  [g, ui] = [v, u];
  if (!canvas?.isConnected || canvas.dataset.id !== v.id) {
    falling = [];
    word = null;
    endAt = v.status === 'done' ? 1 : 0;
    swingAt = performance.now();
    canvas = Object.assign(document.createElement('canvas'), { width: W, height: H, className: 'arena bridge' });
    canvas.dataset.id = v.id;
    canvas.ariaLabel = 'Daryo ustidagi koʻprik';
    canvas.onpointerdown = (e) => {
      e.preventDefault();
      drop();
    };
    ctx = canvas.getContext('2d');
    heads = make('div');
    dropBtn = button('act drop', '👇 Taxtani tashlash', drop);
    root.replaceChildren(heads, make('span', 'quiz-time', '<i></i>'), canvas, dropBtn);
    requestAnimationFrame(draw);
  }
  const top = make('div', 'seats n2 quiz-seats');
  top.append(...[v.me, 1 - v.me].map((i) => {
    const body = make('span', 'score');
    body.append(ui.text('b', '', `${v.laid[i].length} / ${v.planks}`));
    return ui.seat(i, { role: v.laid[i].length >= v.planks ? '✅' : '', body, on: false });
  }));
  const lives = ui.text('p', 'team-lives', v.status === 'done' && v.won ? '⭐️'.repeat(v.stars) + '☆'.repeat(3 - v.stars) : '❤️'.repeat(v.hearts) + '🖤'.repeat(v.max - v.hearts));
  lives.ariaLabel = `Umumiy yuraklar: ${v.hearts}`;
  heads.replaceChildren(top, lives);
  const mine = v.status !== 'done' && v.laid[v.me].length < v.planks;
  dropBtn.disabled = !mine;
  dropBtn.hidden = v.status === 'done';
  dropBtn.textContent = mine ? '👇 Taxtani tashlash' : `⏳ ${ui.short(1 - v.me)} qoʻymoqda`;
}
