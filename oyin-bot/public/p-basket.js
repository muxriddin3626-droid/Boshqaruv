// "Basketbol" ekrani: to'pni orqaga tortib mo'ljal olinadi, uchish yo'li server hisobi bilan bir xil.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { hoop } from './sahna2.js';
import './basket-sim.js';

const sim = globalThis.basketSim;
const { W, H, R, RING, BOARD, TALL, FLOOR, START, MOST } = sim;
export const quiet = true;
export const clock = true;
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: '🤝 Durang' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'aim' && g.turn === g.me && was.step !== g.step) {
    sound('check');
    buzz('turn');
  }
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = g.phase === 'aim' ? part : '0%';
}

function ball(ctx, x, y, r, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.fillStyle = '#ff8a2b';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 7);
  ctx.fill();
  ctx.strokeStyle = '#7a3206';
  ctx.lineWidth = r * 0.12;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.stroke();
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(k * r * 1.25, 0, r * 0.9, k > 0 ? 2.2 : -0.93, k > 0 ? 4.08 : 0.93);
    ctx.stroke();
  }
  ctx.restore();
}
function hall(ctx, w, h, c) {
  const wall = ctx.createLinearGradient(0, 0, 0, h);
  wall.addColorStop(0, '#2b1d5e');
  wall.addColorStop(1, '#7a3b8f');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);
  // Tomoshabinlar
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 14; k++) {
      ctx.fillStyle = ['#ffffff1f', '#ffd54f2b', '#57b7ff2b', '#ff6b7d2b'][(k * 7 + row * 3) % 4];
      const [x, y] = [(k * 7.6 + (row % 2) * 3.8) * c, (72 + row * 11) * c];
      ctx.beginPath();
      ctx.arc(x, y, 2.7 * c, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x - 3.3 * c, y + 2.6 * c, 6.6 * c, 8 * c, 2.5 * c);
      ctx.fill();
    }
  }
  for (const x of [20, 74]) {
    const light = ctx.createRadialGradient(x * c, 0, 0, x * c, 0, 62 * c);
    light.addColorStop(0, '#fff6c955');
    light.addColorStop(1, '#fff6c900');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = '#d98e4a';
  ctx.fillRect(0, (FLOOR - 9) * c, w, h);
  ctx.fillStyle = '#c67a38';
  for (let k = 0; k < 8; k++) ctx.fillRect((k * 13 + 4) * c, (FLOOR - 9) * c, 0.6 * c, h);
  ctx.fillStyle = '#fff8';
  ctx.fillRect(0, (FLOOR - 9) * c, w, 0.8 * c);
}

// Otishning shu ondagi holati: yo'l nuqtasi va o'tgan vaqt.
function flight(now) {
  if (!my.fly) return null;
  const t = Math.max(0, now - my.fly.at) / 1000;
  const k = Math.max(0, t / sim.STEP);
  const { path } = my.fly;
  const a = path[Math.min(path.length - 1, Math.floor(k))];
  const b = path[Math.min(path.length - 1, Math.floor(k) + 1)];
  return { t, x: a[0] + (b[0] - a[0]) * (k % 1), y: a[1] + (b[1] - a[1]) * (k % 1), end: k >= path.length - 1 };
}
function draw(ctx, w, h, now, w3) {
  const { g } = my;
  const c = w / W;
  // Savat yangi joyga silliq suriladi.
  const k = still ? 1 : 0.13;
  my.hoop = my.hoop ? { x: my.hoop.x + (g.hoop.x - my.hoop.x) * k, y: my.hoop.y + (g.hoop.y - my.hoop.y) * k } : { ...g.hoop };
  const { x: hx, y: hy } = g.phase === 'show' ? g.hoop : my.hoop;
  const fly = flight(now);
  const scored = fly && my.fly.gain && fly.t >= my.fly.when;
  const swing = scored ? Math.max(0, 1 - (fly.t - my.fly.when) * 2.2) : 0;
  const from = [g.hoop.from, START];
  const spot = fly ? [fly.x, fly.y] : from;
  if (w3) {
    const who = fly ? my.fly.who : g.turn;
    w3.show({ at: spot, hoop: [hx, hy], swing, turn: spot[0] * 0.12, from: from[0], who, coat: who === g.me ? '#2f8dff' : '#ff4d5e', girl: g.seats[who].figure === 'f', throws: fly ? fly.t * 5 : 0, pull: my.pull ? Math.hypot(...my.pull) / MOST : 0, now });
    w3.render(w, h);
  } else flat(ctx, w, h, c, now, { hx, hy, swing, scored, spot, from, fly });
  if (my.pull && !fly) {
    const [vx, vy] = my.pull;
    const { path } = sim.fly({ ...g.hoop, x: 999 }, vx, vy);
    // Yo'lning boshi ko'rinadi, qolganini o'zi chamalaydi.
    for (let k = 3; k < Math.min(path.length, 38); k += 5) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.95 - k * 0.018})`;
      ctx.beginPath();
      ctx.arc(path[k][0] * c, path[k][1] * c, (1.7 - k * 0.022) * c, 0, 7);
      ctx.fill();
    }
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 1.3 * c;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from[0] * c, from[1] * c);
    ctx.lineTo((from[0] - vx * 0.11) * c, (from[1] - vy * 0.11) * c);
    ctx.stroke();
  }
  const waves = !fly && g.mine && !my.pull && !my.sent;
  if (waves && !still) {
    ctx.strokeStyle = `rgba(255, 213, 79, ${0.75 - ((now / 900) % 1) * 0.75})`;
    ctx.lineWidth = c;
    ctx.beginPath();
    ctx.arc(from[0] * c, from[1] * c, (R + ((now / 900) % 1) * 9) * c, 0, 7);
    ctx.stroke();
  }
  if (fly) {
    while (my.fly.bangs.length && fly.t >= my.fly.bangs[0]) {
      my.fly.bangs.shift();
      sound('move');
    }
    if (!my.fly.told && (scored || fly.t > my.fly.miss)) {
      my.fly.told = true;
      sound(scored ? 'coin' : 'miss');
      buzz(scored === (my.fly.who === g.me) ? 'win' : 'hit');
    }
    if (my.fly.told && g.phase === 'show') {
      const text = my.fly.gain ? `${my.fly.clean ? 'TOZA! ' : ''}+${my.fly.gain}` : 'Oʻtib ketdi 😬';
      ctx.font = `900 ${w * (my.fly.gain ? 0.13 : 0.085)}px Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = w * 0.02;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1d1547';
      ctx.strokeText(text, w * 0.38, h * 0.16);
      ctx.fillStyle = my.fly.gain ? '#ffe45c' : '#fff';
      ctx.fillText(text, w * 0.38, h * 0.16);
    }
  }
}

// Tekis ko'rinish (3D ochilmagan telefonlar uchun).
function flat(ctx, w, h, c, now, { hx, hy, swing, scored, spot, from, fly }) {
  hall(ctx, w, h, c);
  const post = (hx + BOARD + 3) * c;
  ctx.fillStyle = '#39406b';
  ctx.fillRect(post, (hy - 8) * c, 3 * c, (FLOOR - hy + 4) * c);
  ctx.fillRect((hx + BOARD) * c, (hy - 10) * c, 5 * c, 3 * c);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect((hx + BOARD) * c, (hy - TALL) * c, 2.6 * c, (TALL + 4) * c, c);
  ctx.fill();
  ctx.fillStyle = '#ff5a45';
  ctx.fillRect((hx + BOARD) * c, (hy - 15) * c, 2.6 * c, 9 * c);
  const ring = (front) => {
    ctx.strokeStyle = '#ff5a2b';
    ctx.lineWidth = 1.7 * c;
    ctx.beginPath();
    ctx.ellipse(hx * c, hy * c, RING * c, 2.3 * c, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.stroke();
  };
  const net = () => {
    ctx.strokeStyle = '#ffffffd0';
    ctx.lineWidth = 0.55 * c;
    const deep = 13 + swing * 4;
    const pull = swing * Math.sin(now / 45) * 1.6;
    for (let k = 0; k <= 5; k++) {
      for (const [a, b] of [[k, Math.min(5, k + 1)], [k, Math.max(0, k - 1)]]) {
        const from = -RING + (a * RING * 2) / 5;
        const to = -5.4 + (b * 10.8) / 5;
        ctx.beginPath();
        ctx.moveTo((hx + from) * c, (hy + 1) * c);
        ctx.quadraticCurveTo((hx + from * 0.72 + pull) * c, (hy + deep * 0.5) * c, (hx + to + pull) * c, (hy + deep) * c);
        ctx.stroke();
      }
    }
  };
  ring(false);
  ctx.strokeStyle = '#ff5a2b';
  ctx.beginPath();
  ctx.moveTo((hx + RING) * c, hy * c);
  ctx.lineTo((hx + BOARD) * c, hy * c);
  ctx.stroke();

  ctx.fillStyle = 'rgba(0, 0, 0, .25)';
  ctx.beginPath();
  ctx.ellipse(spot[0] * c, FLOOR * c, R * c * 0.95, R * c * 0.25, 0, 0, 7);
  ctx.fill();
  if (!fly) {
    // To'p turadigan taglik
    ctx.fillStyle = '#4b5587';
    ctx.beginPath();
    ctx.roundRect((from[0] - 6) * c, (START + R - 0.6) * c, 12 * c, (FLOOR - START - R + 1) * c, 1.6 * c);
    ctx.fill();
  }
  // Halqa ichidan o'tayotgan to'p oldingi yoy va to'r orqasida ko'rinadi.
  if (scored) ball(ctx, spot[0] * c, spot[1] * c, R * c, spot[0] * 0.12);
  net();
  ring(true);
  if (!scored) ball(ctx, spot[0] * c, spot[1] * c, R * c, spot[0] * 0.12);
}

function touch(el) {
  let from = null;
  const pull = (e) => {
    const box = el.getBoundingClientRect();
    const u = W / box.width;
    // Qancha tortilsa, shuncha kuchli: teskari tomonga uchadi.
    let [vx, vy] = [(from[0] - e.clientX) * u * 6.5, (from[1] - e.clientY) * u * 6.5];
    const all = Math.hypot(vx, vy);
    if (all > MOST) [vx, vy] = [(vx / all) * MOST, (vy / all) * MOST];
    my.pull = all > 45 ? [Math.round(vx), Math.round(vy)] : null;
  };
  el.addEventListener('pointerdown', (e) => {
    if (!my.g.mine || my.sent) return;
    from = [e.clientX, e.clientY];
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => from && pull(e));
  el.addEventListener('pointerup', (e) => {
    if (!from) return;
    pull(e);
    from = null;
    const shot = my.pull;
    my.pull = null;
    if (!shot || !my.g.mine || my.sent) return;
    my.sent = true;
    my.ui.play(shot.join());
    launch({ who: my.g.me, vx: shot[0], vy: shot[1] }, performance.now());
  });
  el.addEventListener('pointercancel', () => {
    from = null;
    my.pull = null;
  });
}
function launch(shot, at) {
  const { g } = my;
  const res = sim.fly(g.hoop, shot.vx, shot.vy);
  const fall = res.path.findIndex(([, y], k) => k && y > res.path[k - 1][1] && y > g.hoop.y + 14);
  my.fly = { ...res, who: shot.who, gain: res.gain * (g.double ? 2 : 1), at, when: res.at, miss: (fall < 0 ? res.path.length : fall) * sim.STEP, key: `${shot.vx},${shot.vy}` };
  sound('card');
}

export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, el: stage3('field-hoop', 'Basketbol maydoni. Toʻpni orqaga tortib qoʻyib yuboring', W / H, draw, (w) => hoop(w, sim), { area: 9, soft: 2048, people: true }) };
    touch(my.el);
  }
  Object.assign(my, { g, ui });
  if (my.step !== g.step) {
    my.step = g.step;
    if (g.phase === 'aim') Object.assign(my, { fly: null, sent: false, pull: null });
    else if (g.shot && my.fly?.key !== `${g.shot.vx},${g.shot.vy}`) launch(g.shot, performance.now() - ui.age());
  }
  const done = g.status === 'done';
  const top = make('div', 'seats n2 quiz-seats');
  top.append(...[g.me, 1 - g.me].map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    // Hisob to'p savatga tushguncha aytib qo'yilmaydi.
    const late = g.phase === 'show' && !done && g.shot.who === i && !my.fly?.told;
    if (late) setTimeout(() => my.g === g && my.top.isConnected && render(root, g, ui), 250);
    body.append(ui.text('b', '', String(s.score - (late ? g.shot.gain : 0))));
    const log = late ? s.log.slice(0, -1) : s.log;
    body.append(make('span', 'kicks', Array.from({ length: Math.max(g.each, log.length) }, (_, k) => `<i class="${log[k] ? 'goal' : log[k] === 0 ? 'no' : ''}"></i>`).join('')));
    return ui.seat(i, { role: done && g.how !== 'safe' ? (s.place === 1 ? '🥇' : '🥈') : '', body, on: !done && g.phase === 'aim' && g.turn === i });
  }));
  my.top = top;
  const extra = g.double ? '🔥 ×2! ' : g.q >= g.each ? '⚡️ ' : '';
  const say = done ? hint(g, ui) : g.phase === 'show' ? extra : extra + (my.sent ? '' : g.mine ? '👇 Toʻpni orqaga torting!' : `${ui.short(g.turn)} otyapti...`);
  if (my.el.box.parentNode !== root) root.replaceChildren(top, ui.text('p', 'pick-ask', say), my.el.box, make('span', 'quiz-time', '<i></i>'), ui.text('p', 'quiz-foot', ''));
  else {
    root.firstChild.replaceWith(top);
    root.children[1].textContent = say;
  }
  root.lastChild.textContent = done ? `Hisob: ${g.seats[g.me].score} : ${g.seats[1 - g.me].score}` : g.q < g.each ? `${g.q + 1}-raund / ${g.each} · toza +3, tegib +2` : 'Kim oldinga chiqsa, oʻsha yutadi';
  my.el.run();
}
