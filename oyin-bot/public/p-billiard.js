// Billiard ekrani. Zarbani server hisoblaydi, telefon aynan o'sha fizikani jonli ko'rsatadi.
import { make, button } from './table.js';
import { sound } from './fx.js';
import './pool-sim.js';

const sim = globalThis.PoolSim;
const { W, H, R, POCKETS } = sim;
const COLOR = ['#fdfdf8', '#f2b705', '#1f58c9', '#d62828', '#6a2c91', '#f07c1b', '#1a7f43', '#8c1c2b', '#161616'];
const colorOf = (n) => COLOR[n > 8 ? n - 8 : n];
const EDGE = 24;
const FOUL = { oq: 'Oq shar tushib ketdi', tegmadi: 'Hech qaysi sharga tegmadi', begona: 'Avval begona sharga tegdi' };

let canvas = null;
let c2 = null;
let scale = 1;
let state = null;
let balls = [];
let shownShots = null;
let playing = null;
let dir = { x: 1, y: 0 };
let cue = null; // qo'ldagi oq shar joyi
let power = 55;
let drag = null;
let uiRef = null;
let strike = 0;

export const how = (g) => (g.winner === null ? 'draw' : g.winner === g.me ? 'win' : 'loss');
export const wait = (g) => (g.last && playing ? g.last.ms + 600 : 0);
const busy = () => Boolean(playing);
const myShot = () => state && state.mine && !busy();

export function hint(g, ui) {
  if (busy()) return 'Sharlar yurmoqda...';
  if (g.status === 'done') return g.winner === null ? '🤝 Durang' : g.winner === g.me ? '🏆 Siz yutdingiz!' : `${ui.short(g.winner)} yutdi`;
  const foul = g.last?.foul ? `${FOUL[g.last.foul]}. ` : '';
  if (g.turn !== g.me) return `${foul}${ui.short(g.turn)} moʻljallayapti...`;
  if (g.inHand && !g.opening) return `${foul}Oq sharni xohlagan joyga qoʻying`;
  if (g.opening) return 'Stolni bosib moʻljallang, keyin «Zarba»';
  const mine = g.seats[g.me];
  if (!mine.group) return 'Istalgan sharni tushiring (8 dan boshqa)';
  return mine.balls.length ? `Sizniki: ${mine.group === 'a' ? 'butun rangli (1-7)' : 'yoʻl-yoʻl (9-15)'}` : 'Endi 8 ni tushiring!';
}

// Stol tik turadi: x o'qi pastdan tepaga.
const toScreen = (x, y) => [y, W - x];
const toTable = (sx, sy) => [W - sy, sx];

function ball(b) {
  const [x, y] = toScreen(b.x, b.y);
  const c = c2;
  c.fillStyle = 'rgba(0,0,0,.3)';
  c.beginPath();
  c.arc(x + 3, y + 4, R, 0, 7);
  c.fill();
  c.save();
  c.beginPath();
  c.arc(x, y, R, 0, 7);
  c.clip();
  c.fillStyle = b.n > 8 ? '#fdfdf8' : colorOf(b.n);
  c.fillRect(x - R, y - R, 2 * R, 2 * R);
  if (b.n > 8) {
    c.fillStyle = colorOf(b.n);
    c.fillRect(x - R, y - R * 0.6, 2 * R, R * 1.2);
  }
  if (b.n) {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(x, y, R * 0.5, 0, 7);
    c.fill();
    c.fillStyle = '#111';
    c.font = `bold ${R * 0.75}px Arial`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(b.n, x, y + 0.5);
  }
  const shine = c.createRadialGradient(x - R * 0.4, y - R * 0.45, 1, x, y, R * 1.1);
  shine.addColorStop(0, 'rgba(255,255,255,.75)');
  shine.addColorStop(0.35, 'rgba(255,255,255,.05)');
  shine.addColorStop(1, 'rgba(0,0,0,.35)');
  c.fillStyle = shine;
  c.fillRect(x - R, y - R, 2 * R, 2 * R);
  c.restore();
}

function cueBall() {
  if (state.inHand && myShot()) return { n: 0, ...cue };
  return balls.find((b) => b.n === 0);
}

function draw() {
  if (!canvas) return;
  const c = c2;
  c.setTransform(scale, 0, 0, scale, EDGE * scale, EDGE * scale);
  const wood = c.createLinearGradient(-EDGE, 0, H + EDGE, 0);
  wood.addColorStop(0, '#5a2f14');
  wood.addColorStop(0.5, '#8a5227');
  wood.addColorStop(1, '#4b260f');
  c.fillStyle = wood;
  c.fillRect(-EDGE, -EDGE, H + 2 * EDGE, W + 2 * EDGE);
  const felt = c.createRadialGradient(H / 2, W / 2, 60, H / 2, W / 2, 640);
  const css = getComputedStyle(canvas);
  felt.addColorStop(0, css.getPropertyValue('--f1').trim() || '#2c9a63');
  felt.addColorStop(1, css.getPropertyValue('--f2').trim() || '#14623d');
  c.fillStyle = felt;
  c.fillRect(-4, -4, H + 8, W + 8);
  if (state?.opening) {
    c.strokeStyle = 'rgba(255,255,255,.3)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, W - 250);
    c.lineTo(H, W - 250);
    c.stroke();
  }
  c.fillStyle = '#0b0b0b';
  for (const [x, y] of POCKETS) {
    const [a, b] = toScreen(x, y);
    c.beginPath();
    c.arc(a, b, 30, 0, 7);
    c.fill();
  }
  const cb = !busy() && state?.status === 'active' ? cueBall() : null;
  if (cb && myShot()) {
    const others = balls.filter((b) => b.n);
    const hit = sim.aim(others, cb.x, cb.y, dir.x, dir.y);
    const [x1, y1] = toScreen(cb.x, cb.y);
    const [x2, y2] = toScreen(hit.x, hit.y);
    c.strokeStyle = 'rgba(255,255,255,.85)';
    c.lineWidth = 2.5;
    c.setLineDash([9, 7]);
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.arc(x2, y2, R, 0, 7);
    c.stroke();
    if (hit.hit) {
      const [hx, hy] = toScreen(hit.hit.x, hit.hit.y);
      c.strokeStyle = '#ffe04d';
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(hx + (hx - x2) * 2.6, hy + (hy - y2) * 2.6);
      c.stroke();
    }
    // Kiy: kuch oshgan sari orqaga tortiladi.
    const len = Math.hypot(dir.x, dir.y);
    const [ux, uy] = [dir.y / len, -dir.x / len];
    const gap = R + 6 + power * 0.7 * (1 - strike);
    c.lineCap = 'round';
    for (const [w, color, from, to] of [[11, '#3a1c0c', gap, gap + 300], [8, '#d9a35c', gap, gap + 210], [7, '#2f6fd0', gap, gap + 8]]) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x1 - ux * from, y1 - uy * from);
      c.lineTo(x1 - ux * to, y1 - uy * to);
      c.stroke();
    }
  }
  for (const b of balls) if (b.n) ball(b);
  const white = busy() ? balls.find((b) => b.n === 0) : cb || balls.find((b) => b.n === 0);
  if (white) ball(white);
  if (cb && myShot() && state.inHand) {
    const [x, y] = toScreen(cb.x, cb.y);
    c.strokeStyle = '#ffe04d';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, R + 7, 0, 7);
    c.stroke();
  }
}

function replay(last, after) {
  const game = sim.run(last.before, last.shot);
  playing = game;
  balls = game.balls;
  let at = performance.now();
  let owed = 0;
  let [hits, potted] = [0, 0];
  sound('move');
  const frame = (now) => {
    if (playing !== game) return;
    owed += Math.min(60, now - at) / 1000;
    at = now;
    while (owed >= sim.DT && !game.done) {
      game.step();
      owed -= sim.DT;
    }
    if (game.hits > hits) sound('move');
    if (game.potted.length > potted) sound('coin');
    [hits, potted] = [game.hits, game.potted.length];
    draw();
    if (!game.done) return requestAnimationFrame(frame);
    playing = null;
    after();
  };
  requestAnimationFrame(frame);
}

function settle() {
  balls = state.balls.map((b) => ({ ...b }));
  if (state.inHand) {
    cue = [[250, 250], [200, 250], [500, 250], [250, 120], [250, 380], [600, 120], [130, 60], [60, 400]].map(([x, y]) => ({ x, y })).find((p) => sim.free(balls, p.x, p.y)) || { x: 250, y: 250 };
  }
  const from = state.inHand ? cue : balls.find((b) => b.n === 0);
  const group = state.seats[state.me].balls;
  const goal = balls.filter((b) => b.n && (!group.length || group.includes(b.n))).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
  if (goal && from) dir = { x: goal.x - from.x, y: goal.y - from.y };
  uiRef.redraw();
}

function touch(e) {
  const box = canvas.getBoundingClientRect();
  const k = (H + 2 * EDGE) / box.width;
  return toTable((e.clientX - box.left) * k - EDGE, (e.clientY - box.top) * k - EDGE);
}
function build() {
  canvas = make('canvas', 'pool');
  c2 = canvas.getContext('2d');
  scale = 1.2;
  canvas.width = (H + 2 * EDGE) * scale;
  canvas.height = (W + 2 * EDGE) * scale;
  const move = (e) => {
    if (!drag || !myShot()) return;
    const [x, y] = touch(e);
    if (drag === 'cue') {
      const p = { x: Math.round(Math.min(state.opening ? 250 : W - R, Math.max(R, x))), y: Math.round(Math.min(H - R, Math.max(R, y))) };
      if (sim.free(balls, p.x, p.y)) cue = p;
    } else {
      const cb = cueBall();
      if (Math.hypot(x - cb.x, y - cb.y) > R) dir = { x: x - cb.x, y: y - cb.y };
    }
    draw();
  };
  canvas.onpointerdown = (e) => {
    if (!myShot()) return;
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = touch(e);
    const cb = cueBall();
    drag = state.inHand && Math.hypot(x - cb.x, y - cb.y) < 48 ? 'cue' : 'aim';
    move(e);
  };
  canvas.onpointermove = move;
  canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
}

function shoot() {
  if (!myShot() || strike) return;
  const cb = cueBall();
  const len = Math.hypot(dir.x, dir.y);
  const id = [Math.round(cb.x), Math.round(cb.y), Math.round((dir.x / len) * 1e4), Math.round((dir.y / len) * 1e4), power].join(',');
  const from = performance.now();
  const pull = (now) => {
    strike = Math.min(1, (now - from) / 110);
    draw();
    if (strike < 1) return requestAnimationFrame(pull);
    strike = 0;
    balls = balls.filter((b) => b.n).concat({ n: 0, x: cb.x, y: cb.y });
    uiRef.play(id);
  };
  requestAnimationFrame(pull);
}
function turnBy(deg) {
  const a = Math.atan2(dir.y, dir.x) + (deg * Math.PI) / 180;
  dir = { x: Math.cos(a) * 100, y: Math.sin(a) * 100 };
  draw();
}

export function render(root, g, ui) {
  uiRef = ui;
  state = g;
  if (!canvas) build();
  if (shownShots === null) {
    shownShots = g.shots;
    settle.first = true;
    balls = g.balls;
  } else if (shownShots !== g.shots) {
    shownShots = g.shots;
    if (g.last) replay(g.last, settle);
  }
  const foe = 1 - g.me;
  const rack = (i) => {
    const el = make('span', 'rack');
    el.append(...g.seats[i].balls.map((n) => {
      const dot = make('i', n > 8 ? 'half' : '');
      dot.style.setProperty('--c', colorOf(n));
      return dot;
    }));
    if (g.seats[i].group && !g.seats[i].balls.length && !busy()) el.append(make('i', 'eight', '8'));
    return el;
  };
  const top = make('div', 'pool-top');
  top.append(ui.seat(foe, { role: g.status === 'done' && !busy() && g.winner === foe ? '🏆' : '' }), rack(foe));
  const foot = make('div', 'pool-foot');
  const on = myShot();
  foot.append(rack(g.me));
  const tools = make('div', 'pool-tools');
  const range = make('input', '');
  Object.assign(range, { type: 'range', min: 5, max: 100, value: power, disabled: !on, ariaLabel: 'Zarba kuchi' });
  const num = ui.text('b', '', `${power}%`);
  range.oninput = () => {
    power = Number(range.value);
    num.textContent = `${power}%`;
    draw();
  };
  tools.append(button('nudge', '◀', on && (() => turnBy(-0.4)), 'Moʻljalni chapga'), button('nudge', '▶', on && (() => turnBy(0.4)), 'Moʻljalni oʻngga'), range, num, button('act', 'Zarba', on && shoot));
  foot.append(tools);
  if (canvas.parentNode !== root) root.replaceChildren(top, canvas, foot);
  else {
    root.firstChild.replaceWith(top);
    // Kuch surgichi bosib turilganda almashtirilmasin.
    if (!root.lastChild.contains(document.activeElement) || !on || root.lastChild.dataset.on !== String(on)) root.lastChild.replaceWith(foot);
  }
  foot.dataset.on = String(on);
  if (settle.first) {
    settle.first = false;
    settle();
    return;
  }
  draw();
}
