// Billiard ekrani. Zarbani server hisoblaydi, telefon aynan o'sha fizikani jonli ko'rsatadi.
import { make, button } from './table.js';
import { sound } from './fx.js';
import { three, world, tell, loading } from './hajm.js';
import { still } from './canvas.js';
import { table } from './sahna.js';
import { facing, moved, feels } from './ropara3.js';
import { MOODS } from './tirik3.js';
import './pool-sim.js';

const sim = globalThis.PoolSim;
const { W, H, R, POCKETS } = sim;
const RED = '#d62828'; // hamma shar bir xil, faqat uradigan shar oq
const EDGE = 24;
const FOUL = { oq: 'Oq shar tushib ketdi', tegmadi: 'Hech qaysi sharga tegmadi' };

let canvas = null;
let box3 = null; // canvas va uning tagidagi 3D stol
let w3 = null;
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
export const mood = (seat, emoji) => feels(seat, MOODS[emoji]);
const busy = () => Boolean(playing);
const myShot = () => state && state.mine && !busy();

export function hint(g, ui) {
  if (busy()) return 'Sharlar yurmoqda...';
  if (g.status === 'done') return g.winner === null ? '🤝 Durang' : g.winner === g.me ? '🏆 Siz yutdingiz!' : `${ui.short(g.winner)} yutdi`;
  const foul = g.last?.foul ? `${FOUL[g.last.foul]}. ` : '';
  if (g.turn !== g.me) return `${foul}${ui.short(g.turn)} moʻljallayapti...`;
  if (g.inHand && !g.opening) return `${foul}Oq sharni barmoq bilan suring, keyin uring`;
  if (g.opening) return 'Barmoq bilan moʻljal oling, kuchni tanlab, «Zarba» bosing';
  return g.last?.got && g.last.by === g.me ? 'Tushdi! Yana uring' : 'Navbat sizda: moʻljal oling va «Zarba» bosing';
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
  c.fillStyle = b.n ? RED : '#fdfdf8';
  c.fillRect(x - R, y - R, 2 * R, 2 * R);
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
  if (w3) return deep();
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

// Hajmli stol: tagida 3D, ustida moʻljal chiziqlari.
function deep() {
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (!w) return;
  const k = Math.min(3, devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) [canvas.width, canvas.height] = [Math.round(w * k), Math.round(h * k)];
  const c = c2;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.clearRect(0, 0, w, h);
  w3.resize(w, h);
  const cb = !busy() && state?.status === 'active' ? cueBall() : null;
  const mine = cb && myShot();
  const white = busy() ? balls.find((b) => b.n === 0) : cb || balls.find((b) => b.n === 0);
  const len = Math.hypot(dir.x, dir.y) || 1;
  w3.show([...balls.filter((b) => b.n), ...(white ? [white] : [])], mine && { x: cb.x, y: cb.y, dx: dir.x / len, dy: dir.y / len, gap: R + 6 + power * 0.7 * (1 - strike) });
  w3.render(w, h);
  const line = (list, color, wide, dash = []) => {
    c.strokeStyle = color;
    c.lineWidth = wide;
    c.setLineDash(dash);
    c.beginPath();
    for (const [x, y] of list) c.lineTo(...w3.dot(x, y, w, h));
    c.stroke();
    c.setLineDash([]);
  };
  const ring = (x, y, r) => Array.from({ length: 25 }, (_, q) => [x + Math.cos(q * 0.2618) * r, y + Math.sin(q * 0.2618) * r]);
  if (state?.opening && !busy()) line([[250, 0], [250, H]], 'rgba(255,255,255,.35)', 1.5);
  if (!mine) return;
  const hit = sim.aim(balls.filter((b) => b.n), cb.x, cb.y, dir.x, dir.y);
  const far = Math.hypot(hit.x - cb.x, hit.y - cb.y);
  if (far > R) line([[cb.x + (dir.x / len) * R, cb.y + (dir.y / len) * R], [hit.x, hit.y]], 'rgba(255,255,255,.9)', 2, [7, 5]);
  line(ring(hit.x, hit.y, R), 'rgba(255,255,255,.9)', 2);
  if (hit.hit) line([[hit.hit.x, hit.hit.y], [hit.hit.x + (hit.hit.x - hit.x) * 2.6, hit.hit.y + (hit.hit.y - hit.y) * 2.6]], '#ffe04d', 2.5);
  if (state.inHand) line(ring(cb.x, cb.y, R + 9), '#ffe04d', 2.5);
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
  const goal = balls.filter((b) => b.n).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
  if (goal && from) dir = { x: goal.x - from.x, y: goal.y - from.y };
  uiRef.redraw();
}

function touch(e) {
  const box = canvas.getBoundingClientRect();
  if (w3) return w3.touch((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height) || [0, 0];
  const k = (H + 2 * EDGE) / box.width;
  return toTable((e.clientX - box.left) * k - EDGE, (e.clientY - box.top) * k - EDGE);
}
function build() {
  canvas = make('canvas', 'pool');
  c2 = canvas.getContext('2d');
  scale = 1.7; // 3x ekranda ham tiniq
  const size = () => ([canvas.width, canvas.height] = [(H + 2 * EDGE) * scale, (W + 2 * EDGE) * scale]);
  size();
  box3 = make('div', 'arena-box');
  const gl = make('canvas', 'deep');
  const soon = loading();
  box3.append(gl, canvas, soon);
  three().then((T) => {
    soon.remove();
    if (!T) return;
    try {
      const made = world(T, gl, () => {
        w3 = null;
        box3.classList.remove('d3');
        size();
        draw();
      }, { fov: 26, area: 13, soft: 2048 });
      table(made, sim, RED);
      w3 = made;
      box3.classList.add('d3');
      new ResizeObserver(draw).observe(canvas);
      // Sharlar turganda ham chiroq ostida zarralar suzadi: siyrak kadr yetarli.
      const calm = () => {
        if (w3 !== made) return;
        if (canvas.isConnected && !playing && !strike) draw();
        if (made.busy) requestAnimationFrame(calm);
        else if (!still) setTimeout(calm, 90);
      };
      calm();
    } catch (e) {
      tell(`xato ${e.message}`);
    }
  });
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
  const foe = 1 - g.me;
  if (!canvas) build();
  if (shownShots === null) {
    shownShots = g.shots;
    settle.first = true;
    balls = g.balls;
  } else if (shownShots !== g.shots) {
    shownShots = g.shots;
    if (g.last) {
      if (g.last.by === foe) moved(foe);
      replay(g.last, () => {
        if (state.status === 'active') g.last.by === foe ? feels(foe, g.last.foul ? 'yoq' : g.last.got ? 'shod' : 'bosh') : g.last.got && feels(foe, 'chapak');
        settle();
      });
    }
  }
  const rack = (i) => {
    // Sharlar to'xtamaguncha yangi hisob ko'rsatilmaydi.
    const score = g.seats[i].score - (busy() && g.last.by === i ? g.last.got : 0);
    const el = make('span', 'rack');
    for (let k = 0; k < g.goal; k++) el.append(make('i', k < score ? 'in' : ''));
    el.append(ui.text('b', '', `${score}/${g.goal}`));
    return el;
  };
  const top = make('div', 'pool-top');
  top.append(ui.seat(foe, { role: g.status === 'done' && !busy() && g.winner === foe ? '🏆' : '' }), rack(foe));
  const over = g.status === 'done' && !busy();
  facing(top, 'billiard', g, ui, [foe], () => ({ turn: g.status === 'active' && g.turn === foe && !busy(), end: !over ? null : g.winner === null ? 'durang' : g.winner === foe ? 'yutdi' : 'yutqazdi' })) && top.append(rack(foe));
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
  if (box3.parentNode !== root) root.replaceChildren(top, box3, foot);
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
