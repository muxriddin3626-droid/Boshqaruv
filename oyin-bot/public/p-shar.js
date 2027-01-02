// "Sharlar poygasi" ekrani: shar tanlash va poyga. Sharlar joyi serverdan keladi, orasi silliq chiziladi.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { swipes } from './canvas.js';
import { stage3 } from './hajm.js';
import { chute } from './sahna2.js';
import './shar-sim.js';

export const quiet = true;
const sim = globalThis.sharSim;
const { R, W, LINE, SPOKE } = sim;
// Rang va naqsh rangi
const SKINS = [['#ff5a5a', '#fff'], ['#3f9bff', '#fff'], ['#ffc928', '#7a3b05'], ['#2fc46d', '#fff'], ['#ff7ac0', '#fff'], ['#9a5cff', '#ffe45c'], ['#ff8a1f', '#fff'], ['#22c7d6', '#fff'], ['#f4f4f4', '#e5383b'], ['#2b2f55', '#ffc928'], ['#a5d63a', '#1f5a2a'], ['#8a4a2a', '#ffe0b0']];
const ZONES = ['#2b3aa8', '#7a2a9c', '#0f7a9c', '#a32a6c', '#1c7f5a', '#b0562a', '#3a2f9c', '#0f7a9c'];
const TINTS = ['#35e0c0', '#ff7ac0', '#ffd23c', '#6fd6ff'];
const LAG = 170; // shuncha millisoniya orqada chiziladi: internet qaltirasa ham shar silliq yuradi
const WAYS = { 3: '⬅️', 2: '⬇️', 1: '➡️' };
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'run' && was.phase === 'ready') sound('check');
  if (g.phase === 'run' && was.phase === 'run' && g.seats[g.me].left < was.seats[g.me].left) buzz('move');
  if (g.phase === 'show' && was.phase === 'run') {
    const first = g.rank[0] === g.me;
    sound(first ? 'win' : 'coin');
    if (first) buzz('win');
  }
}
const labelOf = (g, i, ui) => g.seats[i].label || ui.short(i);

// Hozir ekranda ko'rsatiladigan payt va sharlar joyi.
function now3(now) {
  const { trail } = my;
  const last = trail.at(-1);
  if (my.g.phase !== 'run') return last.b;
  my.play += now - (my.drawn || now);
  const goal = last.t - LAG + Math.min(200, now - my.at);
  // Soat server vaqtidan uzoqlashsa, sekin tenglashadi, juda uzoqlashsa - birdan.
  my.play = Math.abs(goal - my.play) > 500 ? goal : my.play + (goal - my.play) * 0.05;
  while (trail.length > 2 && trail[1].t <= my.play) trail.shift();
  const [a, b] = trail;
  if (!b) return a.b;
  const k = Math.max(0, Math.min(1, (my.play - a.t) / (b.t - a.t)));
  return a.b.map((v, i) => {
    let d = b.b[i] - v;
    if (i % 3 === 2 && Math.abs(d) > 157) d -= Math.sign(d) * 314; // burchak aylanib o'tdi
    return v + d * k;
  });
}

function marble(ctx, x, y, r, angle, color) {
  const [main, mark] = SKINS[color];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0, 0, 0, .3)';
  ctx.beginPath();
  ctx.arc(r * 0.3, r * 0.4, r, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 7);
  ctx.fillStyle = main;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.rotate(angle);
  ctx.fillStyle = mark;
  ctx.fillRect(-r, -r * 0.2, r * 2, r * 0.4);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, 7);
  ctx.fill();
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, 7);
  ctx.fill();
  ctx.restore();
  const shade = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  shade.addColorStop(0, 'rgba(255, 255, 255, .75)');
  shade.addColorStop(0.35, 'rgba(255, 255, 255, .08)');
  shade.addColorStop(1, 'rgba(0, 0, 0, .34)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 7);
  ctx.fill();
  ctx.restore();
}

function scenery(ctx, w, h, u, X, Y, high, shown, time) {
  const { g, track } = my;
  ctx.fillStyle = '#1b2468';
  ctx.fillRect(0, 0, w, h);
  track.zone.forEach((y, k) => {
    const to = track.zone[k + 1] ?? track.end;
    ctx.fillStyle = ZONES[k % ZONES.length];
    if (Y(to) > 0 && Y(y) < h) ctx.fillRect(0, Y(y), w, Y(to) - Y(y) + 1);
  });
  ctx.fillStyle = 'rgba(255, 255, 255, .06)';
  for (let k = Math.floor(my.cam / 2); k < (my.cam + high) / 2 + 1; k++) for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(X(i * 2 + (k % 2)), Y(k * 2), u * 0.3, 0, 7);
    ctx.fill();
  }
  // Marra
  ctx.fillStyle = '#177a4b';
  ctx.fillRect(0, Y(track.end), w, h);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 20; i++) {
    ctx.fillStyle = (r + i) % 2 ? '#14122b' : '#fff';
    ctx.fillRect(i * u * 0.5, Y(track.end + r * 0.5), u * 0.5 + 1, u * 0.5 + 1);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${u * 1.1}px Nunito, sans-serif`;
  ctx.fillText('MARRA', w / 2, Y(track.end + 2.1));

  ctx.lineCap = 'round';
  const bar = (x1, y1, x2, y2, wide, color) => {
    for (const [dx, dy, c] of [[u * 0.16, u * 0.26, 'rgba(0, 0, 0, .28)'], [0, 0, color], [0, -wide * u * 0.22, 'rgba(255, 255, 255, .38)']]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = c[4] === '(' && c.startsWith('rgba(255') ? wide * u * 0.3 : wide * u;
      ctx.beginPath();
      ctx.moveTo(X(x1) + dx, Y(y1) + dy);
      ctx.lineTo(X(x2) + dx, Y(y2) + dy);
      ctx.stroke();
    }
  };
  track.seg.forEach(([x1, y1, x2, y2], k) => shown((y1 + y2) / 2, 3) && bar(x1, y1, x2, y2, LINE * 2, TINTS[k % 4]));
  track.peg.forEach(([x, y, r], k) => {
    if (!shown(y, 2)) return;
    ctx.fillStyle = 'rgba(0, 0, 0, .28)';
    ctx.beginPath();
    ctx.arc(X(x) + u * 0.16, Y(y) + u * 0.26, r * u, 0, 7);
    ctx.fill();
    ctx.fillStyle = r < 0.3 ? '#fff' : TINTS[k % 4];
    ctx.beginPath();
    ctx.arc(X(x), Y(y), r * u, 0, 7);
    ctx.fill();
    if (r < 0.3) return;
    ctx.fillStyle = '#ffffffcc';
    ctx.beginPath();
    ctx.arc(X(x), Y(y), r * u * 0.55, 0, 7);
    ctx.fill();
  });
  track.spin.forEach(([x, y, len, speed], k) => {
    if (!shown(y, 2)) return;
    for (const turn of [0, Math.PI / 2]) {
      const [c, s] = [Math.cos(speed * time + turn) * len, Math.sin(speed * time + turn) * len];
      bar(x - c, y - s, x + c, y + s, SPOKE * 2, ['#ff8a1f', '#ff4f8a', '#ffd23c'][k % 3]);
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(X(x), Y(y), u * 0.24, 0, 7);
    ctx.fill();
  });
  ctx.fillStyle = '#ffd23c';
  ctx.fillRect(0, 0, X(-W), h);
  ctx.fillRect(X(W), 0, w, h);
  ctx.fillStyle = '#fff';
  for (let k = Math.floor(my.cam / 2) - 1; k < (my.cam + high) / 2; k++) for (const x of [0, X(W)]) ctx.fillRect(x, Y(k * 2), X(-W), u);
  if (g.phase === 'ready' || g.phase === 'pick') bar(-W, 0.12, W, 0.12, 0.24, '#ffd23c');
}

function draw(ctx, w, h, now, w3) {
  const { g, track } = my;
  const b = now3(now);
  my.drawn = now;
  const u = w / 10; // bitta birlik
  const high = h / u;
  const seen = (i) => b[i * 3 + 1] / 100;
  // Kamera o'z sharini, u marraga yetgach - hali yurayotganlardan birinchisini kuzatadi.
  const running = g.rank.filter((i) => seen(i) < track.end);
  const eye = g.phase === 'show' ? track.end : seen(g.me) < track.end || !running.length ? seen(g.me) : seen(running[0]);
  const goal = Math.max(-4, Math.min(track.end + 4.4 - high, eye - high * 0.42));
  my.cam = my.cam === null ? goal : my.cam + (goal - my.cam) * 0.12;
  const X = (x) => w / 2 + x * u;
  const Y = (y) => (y - my.cam) * u;
  const shown = (y, r = 1) => Y(y + r) > 0 && Y(y - r) < h;
  const order = g.seats.map((_, i) => i).sort((a, c) => (a === g.me) - (c === g.me));
  const time = g.phase === 'run' ? my.play / 1000 : g.t / 1000;
  if (w3) {
    if (w3.seed !== my.seed) {
      w3.seed = my.seed;
      w3.track(track);
    }
    w3.show({ balls: g.seats.map((s, i) => ({ x: b[i * 3] / 100, y: seen(i), a: b[i * 3 + 2] / 50, color: s.color, on: true })), cam: my.cam, time, gate: g.phase === 'ready' || g.phase === 'pick' });
    w3.render(w, h);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (!w3) scenery(ctx, w, h, u, X, Y, high, shown, time);
  for (const i of order) if (shown(seen(i))) {
    const [x, y] = [X(b[i * 3] / 100), Y(seen(i))];
    const puff = (my.puff[i] || 0) - now;
    if (puff > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${puff / 700})`;
      ctx.beginPath();
      ctx.arc(x, y, u * (1.1 - puff / 700), 0, 7);
      ctx.fill();
    }
    if (!w3) marble(ctx, x, y, R * u, b[i * 3 + 2] / 50, g.seats[i].color);
    if (i === g.me) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, R * u + 2, 0, 7);
      ctx.stroke();
    }
  }
  // Yozuvlar hamma shardan ustida turadi.
  for (const i of order) if (g.phase !== 'show' && shown(seen(i))) {
    const mine = i === g.me;
    const text = labelOf(g, i, my.ui);
    ctx.font = `800 ${mine ? 14 : 11}px Nunito, sans-serif`;
    const wide = ctx.measureText(text).width + 12;
    const tall = mine ? 20 : 16;
    const x = Math.max(wide / 2 + 2, Math.min(w - wide / 2 - 2, X(b[i * 3] / 100)));
    const y = Y(seen(i)) - R * u - tall / 2 - 4;
    ctx.fillStyle = mine ? '#ffd54f' : 'rgba(20, 18, 43, .72)';
    ctx.beginPath();
    ctx.roundRect(x - wide / 2, y - tall / 2, wide, tall, tall / 2);
    ctx.fill();
    ctx.fillStyle = mine ? '#14122b' : '#fff';
    ctx.fillText(text, x, y + 1);
  }

  // Kim qayerda: chapda birinchi uchtasi, o'ngda butun yo'l.
  if (g.phase === 'run' && g.t > 1500) {
    const top = g.rank.slice(0, 3);
    if (!top.includes(g.me)) top.push(g.me);
    ctx.fillStyle = 'rgba(20, 18, 43, .72)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 136, top.length * 20 + 10, 12);
    ctx.fill();
    ctx.textAlign = 'left';
    top.forEach((i, k) => {
      ctx.fillStyle = i === g.me ? '#ffd54f' : '#fff';
      ctx.font = '800 13px Nunito, sans-serif';
      ctx.fillText(`${g.rank.indexOf(i) + 1}. ${labelOf(g, i, my.ui)}`, 32, 24 + k * 20, 106);
      ctx.fillStyle = SKINS[g.seats[i].color][0];
      ctx.beginPath();
      ctx.arc(21, 23 + k * 20, 6, 0, 7);
      ctx.fill();
    });
    const [mx, m1, m2] = [w - X(-W) / 2, 16, h - 16];
    ctx.strokeStyle = 'rgba(20, 18, 43, .6)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(mx, m1);
    ctx.lineTo(mx, m2);
    ctx.stroke();
    for (const i of order) {
      ctx.fillStyle = SKINS[g.seats[i].color][0];
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = i === g.me ? 2.5 : 1;
      ctx.beginPath();
      ctx.arc(mx, m1 + (m2 - m1) * Math.max(0, Math.min(1, seen(i) / track.end)), i === g.me ? 7 : 5, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
  }
  const say = (text, size, at, color = '#fff') => {
    ctx.textAlign = 'center';
    ctx.font = `900 ${size}px Nunito, sans-serif`;
    ctx.lineWidth = size * 0.18;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1547';
    ctx.strokeText(text, w / 2, at, w - 20);
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, at, w - 20);
  };
  if (g.phase === 'ready') {
    say(`${g.q + 1} / ${g.total}-poyga`, w * 0.075, h * 0.62);
    say(String(Math.max(1, Math.ceil((g.time - (now - my.at)) / 1000))), w * 0.24, h * 0.76, '#ffd54f');
  } else if (g.phase === 'show') {
    ctx.fillStyle = 'rgba(20, 18, 43, .72)';
    ctx.fillRect(0, 0, w, h);
    const at = g.rank.indexOf(g.me) + 1;
    say(at === 1 ? 'Siz birinchi! 🏆' : `Siz ${at}-oʻrin`, w * 0.1, h * 0.12, at === 1 ? '#ffd54f' : '#fff');
    const step = Math.min(44, (h * 0.76) / g.size);
    g.rank.forEach((i, k) => {
      const y = h * 0.24 + k * step;
      marble(ctx, w * 0.24, y, Math.min(15, step * 0.4), 0.4, g.seats[i].color);
      ctx.fillStyle = i === g.me ? '#ffd54f' : '#fff';
      ctx.font = '800 16px Nunito, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(['🥇', '🥈', '🥉'][k] || `${k + 1}.`, w * 0.16, y);
      ctx.textAlign = 'left';
      ctx.fillText(labelOf(g, i, my.ui), w * 0.32, y, w * 0.42);
      ctx.textAlign = 'right';
      ctx.fillText(`+${g.seats[i].gain}`, w * 0.92, y);
    });
  } else if (g.phase === 'run') {
    if (g.t < 900) say('KETDIK! 💨', w * 0.13, h * 0.3, '#ffd54f');
    else if (seen(g.me) >= track.end) say(`${g.rank.indexOf(g.me) + 1}-oʻrin! 🏁`, w * 0.11, h * 0.3, '#ffd54f');
  }
}

// ---------- Shar tanlash ----------

function pick(g, ui) {
  const me = g.seats[g.me];
  const box = make('div', 'marble-pick');
  const ball = (color, size) => {
    const c = Object.assign(document.createElement('canvas'), { width: size * 2, height: size * 2 });
    c.style.width = c.style.height = `${size}px`;
    marble(c.getContext('2d'), size, size, size * 0.72, -0.5, color);
    return c;
  };
  const mine = make('div', 'marble-me');
  mine.append(ball(me.color, 76), ui.text('b', '', labelOf(g, g.me, ui)));
  const colors = make('div', 'marble-colors');
  for (let c = 0; c < g.colors; c++) {
    const taken = g.seats.some((s, i) => i !== g.me && s.color === c);
    const b = button(c === me.color ? 'on' : '', '', taken || me.ready ? null : () => ui.send(`c${c}`), `${c + 1}-shar${taken ? ', band' : ''}`);
    b.append(ball(c, 38));
    b.disabled = taken || me.ready;
    colors.append(b);
  }
  const tabs = make('div', 'marble-tabs');
  tabs.append(...[['i', '🙂 Ismim'], ['v', '📍 Viloyat'], ['j', '⚽️ Jamoa']].map(([key, text]) => button(my.tab === key ? 'on' : '', text, () => {
    if (me.ready) return;
    my.tab = key;
    if (key === 'i') ui.send('ni');
    frame(my.g, ui);
  })));
  const list = make('div', 'marble-names');
  for (const [k, name] of (g.names[my.tab] || []).entries()) {
    const b = button(me.tag === `${my.tab}${k}` ? 'on' : '', '', () => ui.send(`n${my.tab}${k}`));
    b.textContent = name;
    b.disabled = me.ready;
    list.append(b);
  }
  const go = button('act serve', me.ready ? '⏳ Boshqalar tanlayapti...' : '✅ Tayyor', me.ready ? null : () => ui.send('ok'));
  go.disabled = me.ready;
  box.append(mine, colors, tabs, ...(my.tab === 'i' ? [] : [list]), go);
  return box;
}

function seats(g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  my.top.className = `seats quiz-seats${g.size > 4 ? ' marble-many' : ''}`;
  my.top.style.setProperty('--n', g.size);
  my.top.replaceChildren(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score', `<b><i class="snake-dot" style="background:${SKINS[s.color][0]}"></i> ${s.score}</b>`);
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : g.phase === 'pick' && s.ready ? '✅' : '', body, on: false });
  }));
}
function pushes(g, ui) {
  const { left } = g.seats[g.me];
  const can = g.phase === 'run' && left > 0;
  my.foot.replaceChildren(...Object.entries({ 3: 0, 2: 0, 1: 0 }).sort((a, b) => b[0] - a[0]).map(([dir]) => {
    const b = button('act', WAYS[dir], null, { 3: 'Chapga turtish', 2: 'Pastga turtish', 1: 'Oʻngga turtish' }[dir]);
    b.disabled = !can;
    b.onpointerdown = () => push(Number(dir));
    b.onclick = (e) => !e.detail && push(Number(dir)); // klaviatura
    return b;
  }), ui.text('p', 'marble-left', `Turtish: ${'💨'.repeat(left)}${'▫️'.repeat(3 - left)}`));
}
function push(dir) {
  const { g, ui } = my;
  if (g.phase !== 'run' || !g.seats[g.me].left || performance.now() - my.pushed < 650) return;
  my.pushed = performance.now();
  ui.send(String(dir));
  sound('card');
}

export function frame(g, ui) {
  const was = my.g;
  my.g = g;
  my.ui = ui;
  if (my.seed !== g.seed) Object.assign(my, { seed: g.seed, track: sim.track(g.seed), trail: [], play: 0, cam: null, puff: [] });
  if (was !== g) {
    my.at = performance.now() - ui.age();
    g.trail.forEach((b, k) => {
      const t = g.t - (g.trail.length - 1 - k) * 50;
      if (!my.trail.length || t > my.trail.at(-1).t) my.trail.push({ t, b });
    });
    if (was?.seed === g.seed) g.seats.forEach((s, i) => s.left < was.seats[i].left && (my.puff[i] = performance.now() + 500));
  }
  const now = g.phase === 'pick' && g.status === 'active';
  const key = [g.status, now, ...g.seats.map((s) => [s.score, s.color, s.tag, s.ready])].join();
  if (my.key !== key) {
    my.key = key;
    seats(g, ui);
  }
  const panel = now ? `${my.tab}${key}` : `${g.phase}${g.seats[g.me].left}${g.status}`;
  if (my.panel !== panel) {
    my.panel = panel;
    const scroll = my.body.querySelector('.marble-names')?.scrollTop || 0;
    if (now) my.body.replaceChildren(pick(g, ui));
    else {
      if (my.el.box.parentNode !== my.body) my.body.replaceChildren(my.el.box, my.foot);
      if (g.status === 'done') my.foot.replaceChildren(ui.text('p', 'quiz-foot', `Yutgan poygalaringiz: ${g.seats[g.me].wins} / ${g.total}`));
      else pushes(g, ui);
    }
    const names = my.body.querySelector('.marble-names');
    if (names) names.scrollTop = scroll;
  }
  if (now) {
    const go = my.body.querySelector('.serve');
    if (!g.seats[g.me].ready) go.textContent = `✅ Tayyor (${Math.ceil(g.wait / 1000)})`;
  } else my.el.run();
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, top: make('div'), body: make('div', 'marble-body'), foot: make('div', 'marble-push'), tab: g.seats[g.me].tag?.[0] || 'i', pushed: 0 };
    my.el = stage3('field-marble', 'Sharlar poygasi. Turtish uchun chapga, oʻngga yoki pastga suring', 0.74, draw, (w) => chute(w, sim, SKINS, ZONES, TINTS), { area: 9, soft: 2048 });
    swipes(my.el, (dir) => dir && push(dir));
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.body);
  frame(g, ui);
}
