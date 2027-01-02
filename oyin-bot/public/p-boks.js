// "Boks" ekrani: ikki bokschi yon tomondan, pastda to'rtta tugma. Jangni server yuritadi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { boxing } from './sahna2.js';

export const quiet = true;
const TICK = 50;
// src/davra/boks.js dagi vaqtlar: zarba tegadigan va tugaydigan qadam.
const ACT = { j: [6, 10], h: [13, 20], d: [4, 11], open: [5, 14], hurt: [2, 6] };
const COST = { j: 11, h: 24, d: 16 };
const MINE = ['#2f8dff', '#1657b0'];
const FOE = ['#ff4d5e', '#a81c33'];
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: '🤝 Durang' }[g.how];
  return '';
}
export function effects(was, g) {
  if (was.phase === g.phase) return;
  if (g.phase === 'run') sound('check');
  if (g.phase === 'show') {
    sound(g.won === g.me ? 'win' : 'miss');
    buzz(g.won === g.me ? 'win' : 'loss');
  }
}

const mix = (a, b, k) => a + (b - a) * k;
// 0 dan 1 gacha chiqib, yana 0 ga qaytadi; eng baland joyi - zarba tegadigan payt.
const peak = (t, at, all) => (t < at ? (t / at) ** 2 : Math.max(0, 1 - (t - at) / (all - at)));

// Bokschi o'ngga qaragan holda chiziladi, raqib ko'zguda aks etadi.
function boxer(ctx, x, y, s, dir, [light, dark], girl, act, t, guard, down, now, pale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  const [at, all] = ACT[act] || [1, 1];
  const p = act ? peak(t, at, all) : 0;
  const hop = still || act || down ? 0 : Math.sin(now / 170 + (dir > 0 ? 0 : 1.6)) * 2.2;
  let [lean, sink] = [0, hop];
  if (act === 'j') lean = p * 9;
  if (act === 'h') lean = t < at * 0.72 ? -9 * (t / (at * 0.72)) : p * 19;
  if (act === 'd') [lean, sink] = [-17 * Math.min(1, p * 1.6), 13 * Math.min(1, p * 1.6)];
  if (act === 'open') lean = 14 + Math.sin(now / 60) * 1.5;
  if (act === 'hurt') lean = -15 * p;
  if (guard) lean = -4;
  if (down) {
    ctx.translate(62, -12);
    ctx.rotate(-1.45);
  }
  const line = (pts, color, wide) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([a, b], k) => ctx[k ? 'lineTo' : 'moveTo'](a, b));
    ctx.stroke();
  };
  const dot = (a, b, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(a, b, r, 0, 7);
    ctx.fill();
  };
  const skin = '#ffd0a6';
  const hip = [lean * 0.25, -52 + sink];
  const neck = [lean, -99 + sink];
  if (!down) {
    ctx.fillStyle = 'rgba(0, 0, 0, .28)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 36, 7, 0, 0, 7);
    ctx.fill();
  }
  for (const [foot, knee] of [[-19, -15], [19, 17]]) {
    line([[hip[0] + foot * 0.4, hip[1]], [knee, -25 + sink * 0.5], [foot, -5]], skin, 11);
    line([[foot, -8], [foot, -3], [foot + 7, -2]], '#fff', 10);
  }
  // Orqadagi qo'l: kuchli zarba shu qo'lda
  const fist = act === 'h' ? (t < at * 0.72 ? [mix(16, -20, t / (at * 0.72)), -86] : [mix(-20, 76, p), mix(-86, -109, p)]) : guard ? [19, -117] : act === 'open' ? [-6, -70] : [14, -91];
  const lead = act === 'j' ? [mix(30, 80, p), mix(-94, -110, p)] : guard ? [27, -104] : act === 'open' ? [34, -66] : act === 'd' ? [16, -92] : [31, -95];
  const hand = ([a, b], from, big) => {
    const to = [a + lean * 0.6, b + sink];
    const elbow = [(from[0] + to[0]) / 2 - 4, Math.max(from[1], to[1]) + (Math.abs(a) > 60 ? 1 : 13)];
    line([from, elbow, to], skin, 10);
    dot(to[0], to[1], big + 1.5, dark);
    dot(to[0], to[1] - 1, big, light);
    dot(to[0] - big * 0.3, to[1] - big * 0.4, big * 0.28, '#ffffff90');
  };
  hand(fist, [neck[0] - 9, neck[1] + 11], 12);
  line([[hip[0], hip[1] - 5], [neck[0], neck[1] + 13]], '#fff', 31);
  line([[hip[0], hip[1] - 5], [neck[0], neck[1] + 13]], light, 27);
  line([[hip[0] - 9, hip[1] + 2], [hip[0] + 9, hip[1] + 2]], dark, 19);
  line([[hip[0] - 11, hip[1] - 8], [hip[0] + 11, hip[1] - 8]], '#ffe14d', 5);
  // Bosh
  const head = [neck[0] + 3 + (act === 'hurt' ? -p * 6 : 0), neck[1] - 17];
  dot(head[0], head[1], 20, dark);
  dot(head[0] + 4, head[1] + 1, 15.5, skin);
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(head[0], head[1], 20, Math.PI * 0.98, Math.PI * 1.9);
  ctx.lineTo(head[0] + 15, head[1] - 8);
  ctx.lineTo(head[0] - 12, head[1] - 4);
  ctx.fill();
  if (girl) {
    ctx.fillStyle = '#5a2f1b';
    ctx.beginPath();
    ctx.ellipse(head[0] - 21, head[1] + 9, 6, 16, 0.35, 0, 7);
    ctx.fill();
    dot(head[0] - 18, head[1] - 4, 4.5, '#ff5fa2');
  }
  const [ex, ey] = [head[0] + 8, head[1]];
  if (down || act === 'hurt') {
    ctx.font = '900 11px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2b2130';
    ctx.fillText('×', ex - 3, ey);
    ctx.fillText('×', ex + 6, ey);
  } else {
    for (const k of [-3, 6]) dot(ex + k, ey, 2.2, '#2b2130');
    line([[ex - 6, ey - 6], [ex - 1, ey - 4.5]], '#2b2130', 1.8);
    line([[ex + 9, ey - 6], [ex + 4, ey - 4.5]], '#2b2130', 1.8);
  }
  if (act === 'open' || act === 'hurt') dot(ex + 2, ey + 8, 2.8, '#8c2f39');
  else line([[ex - 2, ey + 8], [ex + 5, ey + 8]], '#8c2f39', 2);
  if (pale) for (const k of [0, 1]) dot(head[0] - 12 + k * 26, head[1] - 21 + ((now / 28 + k * 9) % 14), 2.4, '#7fd4ff');
  hand(lead, [neck[0] + 7, neck[1] + 12], 12.5);
  ctx.restore();
}

function ring(ctx, w, h, now) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1b1440');
  bg.addColorStop(1, '#5a2a7a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 15; k++) {
      const up = still ? 0 : Math.max(0, Math.sin(now / 260 + k * 1.7 + row)) * h * 0.007;
      ctx.fillStyle = ['#ffffff26', '#ffd54f30', '#57b7ff30', '#ff6b7d30'][(k * 5 + row * 3) % 4];
      ctx.beginPath();
      ctx.arc((k + (row % 2) / 2) * w * 0.074, h * (0.2 + row * 0.1) - up, w * 0.028, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect((k + (row % 2) / 2) * w * 0.074 - w * 0.033, h * (0.2 + row * 0.1) + w * 0.026 - up, w * 0.066, h * 0.08, w * 0.02);
      ctx.fill();
    }
  }
  for (const x of [0.2, 0.8]) {
    const light = ctx.createRadialGradient(w * x, 0, 0, w * x, 0, h * 0.8);
    light.addColorStop(0, '#fff6c94d');
    light.addColorStop(1, '#fff6c900');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = '#e8edf8';
  ctx.beginPath();
  ctx.moveTo(w * 0.07, h * 0.7);
  ctx.lineTo(w * 0.93, h * 0.7);
  ctx.lineTo(w * 1.1, h * 0.94);
  ctx.lineTo(-w * 0.1, h * 0.94);
  ctx.fill();
  ctx.fillStyle = '#2b57c9';
  ctx.fillRect(0, h * 0.94, w, h * 0.06);
  ctx.fillStyle = '#b8c4e2';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.83, w * 0.2, h * 0.055, 0, 0, 7);
  ctx.fill();
  for (const [y, color] of [[0.47, '#ff4d5e'], [0.55, '#fff'], [0.63, '#2f8dff']]) {
    ctx.fillStyle = color;
    ctx.fillRect(w * 0.07, h * y, w * 0.86, h * 0.012);
  }
  for (const x of [0.045, 0.925]) {
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.roundRect(w * x, h * 0.43, w * 0.03, h * 0.29, 4);
    ctx.fill();
  }
}

function bars(ctx, w, now) {
  const { g } = my;
  const shade = ctx.createLinearGradient(0, 0, 0, 64);
  shade.addColorStop(0, 'rgba(15, 10, 40, .75)');
  shade.addColorStop(1, 'rgba(15, 10, 40, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, 64);
  [g.me, 1 - g.me].forEach((i, side) => {
    const [hp, st] = g.men[i];
    my.hp[side] = mix(my.hp[side] ?? hp, hp, 0.12);
    const long = w * 0.41;
    const at = (part) => (side ? w - 10 - long * part : 10);
    const bar = (y, tall, part, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(at(part), y, long * part, tall, tall / 2);
      ctx.fill();
    };
    bar(10, 16, 1, '#00000070');
    if (my.hp[side] > 1) bar(10, 16, my.hp[side] / 100, '#fff');
    if (hp > 0) bar(10, 16, Math.max(0.05, hp / 100), hp > 50 ? '#3ad17d' : hp > 25 ? '#ffc531' : '#ff4d5e');
    bar(30, 7, 1, '#00000070');
    if (st > 3) bar(30, 7, st / 100, st < 25 && Math.floor(now / 160) % 2 ? '#fff' : '#57d7ff');
  });
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 21px Nunito, sans-serif';
  const left = g.phase === 'run' ? Math.max(0, g.clock - (now - my.at)) : g.clock;
  ctx.fillText(String(Math.ceil(left / 1000)), w / 2, 20);
  ctx.font = '700 12px Nunito, sans-serif';
  ctx.fillText(`${g.q + 1}-raund`, w / 2, 38);
}

const WORD = { jab: '', hook: 'BUM!', block: 'Himoya', miss: 'Chap berdi!' };
function draw(ctx, w, h, now, w3) {
  const { g } = my;
  const shake = !still && now - my.hit < 170 ? Math.sin(now / 13) * w * 0.012 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  if (!w3) ring(ctx, w, h, now);
  const men = [];
  const size = h / 245;
  const on = g.phase === 'run' && g.status === 'active';
  for (const side of [1, 0]) {
    const i = side ? 1 - g.me : g.me;
    let [hp, st, act, t, guard] = g.men[i];
    if (act && on) t += Math.min(3, (now - my.at) / TICK);
    if (!side && on) {
      // O'z harakatim server javobini kutmay boshlanadi.
      if (act) my.early = null;
      else if (my.early && now - my.early.at < 450) [act, t] = [my.early.act, (now - my.early.at) / TICK];
      if (!act && my.held) guard = 1;
    }
    const girl = g.seats[i].figure === 'f';
    if (w3) {
      const [hit, all] = ACT[act] || [1, 1];
      const wind = act === 'h' && t < hit * 0.72 ? Math.max(0.01, t / (hit * 0.72)) : 0;
      men[side] = { coat: (side ? FOE : MINE)[0], dark: (side ? FOE : MINE)[1], girl, act, p: act ? peak(t, hit, all) : 0, wind, guard: guard && !act, down: g.phase !== 'ready' && !hp, seed: side * 1.6 };
      continue;
    }
    boxer(ctx, w * (side ? 0.665 : 0.335), h * 0.855, size, side ? -1 : 1, side ? FOE : MINE, girl, act, t, guard && !act, g.phase !== 'ready' && !hp, now, st < 20 && hp > 0);
  }
  if (w3) {
    w3.show(men, now, g.phase === 'show' ? 1 : now - my.hit < 700 ? 0.6 : 0);
    w3.scene.rotation.z = shake ? shake / w : 0;
    w3.render(w, h);
  }
  my.pops = my.pops.filter((p) => now - p.at < 850);
  for (const p of my.pops) {
    const k = (now - p.at) / 850;
    const x = w * (p.on === g.me ? 0.35 : 0.65);
    const y = h * (0.4 - k * 0.1);
    ctx.globalAlpha = Math.min(1, (1 - k) * 2);
    if (p.what === 'jab' || p.what === 'hook') {
      if (k < 0.3) {
        ctx.fillStyle = p.what === 'hook' ? '#ffe14d' : '#fff';
        ctx.beginPath();
        for (let a = 0; a < 16; a++) {
          const r = w * (p.what === 'hook' ? 0.11 : 0.065) * (a % 2 ? 0.45 : 1) * (0.6 + k * 2);
          ctx.lineTo(x + Math.cos((a * Math.PI) / 8) * r, h * 0.44 + Math.sin((a * Math.PI) / 8) * r);
        }
        ctx.fill();
      }
    }
    ctx.font = `900 ${w * (p.what === 'hook' ? 0.08 : 0.055)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = w * 0.014;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1547';
    const text = `${WORD[p.what]}${p.harm ? ` -${p.harm}` : ''}`.trim();
    ctx.strokeText(text, x, y);
    ctx.fillStyle = p.what === 'hook' ? '#ffe45c' : p.what === 'miss' ? '#7ff0b0' : '#fff';
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  bars(ctx, w, now);
  const say = (text, size, y) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${size}px Nunito, sans-serif`;
    ctx.lineWidth = size * 0.17;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1547';
    ctx.strokeText(text, w / 2, y);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, w / 2, y);
  };
  if (g.status !== 'active') return;
  const left = g.wait - (now - my.at);
  if (g.phase === 'ready') {
    say(left > 800 ? `${g.q + 1}-raund` : 'JANG! 🥊', w * 0.11, h * 0.235);
    if (!g.q && left > 800) say('Koʻk bokschi - siz', w * 0.055, h * 0.32);
  } else if (g.phase === 'show') {
    say(g.won < 0 ? 'Teng! 🤝' : g.ko ? 'NOKAUT! 💥' : 'Vaqt tugadi! 🔔', w * 0.11, h * 0.235);
    if (g.won >= 0) say(g.won === g.me ? 'Raund sizniki' : `Raund ${my.ui.short(g.won)}niki`, w * 0.06, h * 0.325);
  }
}

function send(id) {
  const { g } = my;
  if (g.status !== 'active') return;
  if (id[0] === 'b') my.held = id === 'b1';
  else {
    if (g.phase !== 'run') return;
    const [, st, act] = g.men[g.me];
    if (!act && st >= COST[id] && !(my.early && performance.now() - my.early.at < 300)) {
      my.early = { act: id, at: performance.now() };
      sound('pop');
    }
  }
  my.ui.send(id);
}
function pad() {
  const box = make('div', 'box-pad');
  const add = (id, icon, text, cls) => {
    const b = make('button', `act ${cls}`, `<b>${icon}</b><small>${text}</small>`);
    b.type = 'button';
    b.dataset.id = id;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.classList.add('down');
      b.setPointerCapture?.(e.pointerId);
      send(id === 'b' ? 'b1' : id);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => {
      if (!b.classList.contains('down')) return;
      b.classList.remove('down');
      if (id === 'b') send('b0');
    });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    box.append(b);
    return b;
  };
  my.keys = [add('b', '🛡️', 'Himoya (ushlang)', 'guard'), add('j', '👊', 'Tez zarba', 'jab'), add('d', '💨', 'Chap berish', 'dodge'), add('h', '💥', 'Kuchli zarba', 'hook')];
  const KEYS = { a: 'b', s: 'd', k: 'j', l: 'h' };
  const key = (down) => (e) => {
    const id = KEYS[e.key];
    if (!box.isConnected || !id || e.repeat || document.querySelector('dialog[open]') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (id === 'b') send(down ? 'b1' : 'b0');
    else if (down) send(id);
  };
  addEventListener('keydown', key(true));
  addEventListener('keyup', key(false));
  return box;
}

function seats(g, ui) {
  const done = g.status === 'done';
  my.top.replaceChildren(...[g.me, 1 - g.me].map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score', `<b><i class="snake-dot" style="background:${(i === g.me ? MINE : FOE)[0]}"></i> ${s.score}</b>`);
    return ui.seat(i, { role: done && g.how !== 'safe' ? (s.place === 1 ? '🥇' : '🥈') : '', body, on: false });
  }));
}
function news(g) {
  for (const [n, who, what, harm] of g.fx) {
    if (n <= my.seen) continue;
    my.seen = n;
    // "Chap berdi" yozuvi chap berganning tepasida chiqadi.
    my.pops.push({ at: performance.now(), on: 1 - who, what, harm });
    sound({ jab: 'move', hook: 'hit', block: 'check', miss: 'card' }[what]);
    if (what === 'hook') my.hit = performance.now();
    if (who !== g.me && harm > 1) buzz('hit');
  }
}
export function frame(g, ui) {
  if (my.g !== g) my.at = performance.now() - ui.age();
  my.g = g;
  my.ui = ui;
  news(g);
  const key = g.status + g.seats.map((s) => s.score).join();
  if (my.key !== key) {
    my.key = key;
    seats(g, ui);
  }
  const st = g.men[g.me][1];
  for (const b of my.keys) b.classList.toggle('off', st < (COST[b.dataset.id] || 1));
  my.pad.hidden = g.status !== 'active';
  my.el.run();
}
export function rejoined() {
  my.early = null;
  my.ui.send(my.held ? 'b1' : 'b0');
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, ui, top: make('div', 'seats n2 quiz-seats'), seen: g.fx.at(-1)?.[0] || 0, pops: [], hp: [], hit: -9999, held: false };
    my.pad = pad();
    my.el = stage3('field-box', 'Boks ringi', 1.12, draw, boxing, { area: 5, people: true });
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box, my.pad);
  frame(g, ui);
}
