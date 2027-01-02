// "Bombachi" ekrani. O'z odamim barmoqqa darhol bo'ysunadi, server har katakni tekshiradi va kerak bo'lsa joyiga qaytaradi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { swipes, still } from './canvas.js';
import { stage3 } from './hajm.js';
import { maze } from './sahna2.js';

export const quiet = true;
const COLORS = [['#35d07f', '#157a45'], ['#ff6b7d', '#b52640'], ['#ffc53d', '#b87400'], ['#57b7ff', '#1c62bb']];
const PRIZE = { bombs: '💣', power: '🔥', pace: '👟', shield: '🛡' };
const CUT = 0.55; // chetki devorning yarmi ko'rinadi, kataklar kattaroq bo'lsin
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'run' && was.phase === 'ready') sound('check');
  if (g.flames.length > was.flames.length) sound('hit');
  if (was.q !== g.q) return;
  if (was.men[g.me][2] && !g.men[g.me][2]) buzz('hit');
  else if (g.kit.join() !== was.kit.join() || g.men[g.me][3] > was.men[g.me][3]) sound('coin');
}

const steps = (g) => [-g.w, 1, g.w, -1];
const free = (k) => my.g.map[k] === '.' && !my.g.bombs.some((b) => b[0] === k) && my.laid?.at !== k;
function send(id) {
  my.sent++;
  my.ui.send(id);
}
// Odamim katakdan katakka yuradi. dir - tugma bosib turilgan yoki surilgan tomon.
function walk(now) {
  const { g } = my;
  if (g.phase !== 'run' || !g.men[g.me][2]) return;
  while (!my.go || now >= my.go.end) {
    const from = my.go?.end;
    const d = steps(g);
    const dir = [my.want, my.slide ? my.dir : -1].find((x) => x >= 0 && free(my.at + d[x]));
    if (dir === undefined) {
      if (my.slide) my.want = my.dir = -1;
      my.go = null;
      return;
    }
    const start = from && now - from < 60 ? from : now;
    my.go = { from: my.at, end: start + g.men[g.me][5] * 1.03, start };
    my.at += d[dir];
    my.dir = my.face = dir;
    send(`m${my.at}`);
  }
}
function bomb() {
  const { g } = my;
  if (g.phase !== 'run' || !g.men[g.me][2] || g.bombs.some((b) => b[0] === my.at) || g.bombs.filter((b) => b[2] === g.me).length >= g.kit[0]) return;
  my.laid = { at: my.at, until: performance.now() + 700 };
  send('b');
  sound('pop');
}

function man(ctx, x, y, c, [light, dark], dir, { shield, blink, now, walks }) {
  const hop = walks && !still ? Math.abs(Math.sin(now / 75)) * c * 0.07 : 0;
  if (blink && Math.floor(now / 90) % 2) ctx.globalAlpha = 0.4;
  ctx.fillStyle = 'rgba(0, 0, 0, .28)';
  ctx.beginPath();
  ctx.ellipse(x, y + c * 0.38, c * 0.3, c * 0.1, 0, 0, 7);
  ctx.fill();
  y -= hop;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.roundRect(x - c * 0.25, y - c * 0.02, c * 0.5, c * 0.4, c * 0.14);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x, y - c * 0.17, c * 0.33, 0, 7);
  ctx.fill();
  if (dir !== 0) {
    const side = dir === 1 ? 0.1 : dir === 3 ? -0.1 : 0;
    ctx.fillStyle = '#ffe3c8';
    ctx.beginPath();
    ctx.roundRect(x + c * (side - 0.2), y - c * 0.27, c * 0.4, c * 0.25, c * 0.11);
    ctx.fill();
    ctx.fillStyle = '#1b1838';
    for (const e of [-0.08, 0.08]) ctx.fillRect(x + c * (side * 1.4 + e) - c * 0.025, y - c * 0.21, c * 0.055, c * 0.12);
  }
  ctx.strokeStyle = dark;
  ctx.lineWidth = c * 0.05;
  ctx.beginPath();
  ctx.moveTo(x, y - c * 0.48);
  ctx.lineTo(x, y - c * 0.58);
  ctx.stroke();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(x, y - c * 0.61, c * 0.07, 0, 7);
  ctx.fill();
  if (shield) {
    ctx.strokeStyle = 'rgba(120, 220, 255, .95)';
    ctx.lineWidth = c * 0.07;
    ctx.beginPath();
    ctx.arc(x, y, c * 0.52, 0, 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Hammaning shu ondagi joyi (kataklarda).
function places(now, dt) {
  const { g } = my;
  return g.men.map(([cell, dir, alive, shield, safe, pace], i) => {
    const k = i === g.me ? my.at : cell;
    let [x, y] = [k % g.w, Math.floor(k / g.w)];
    let walks = false;
    if (i === g.me) {
      if (my.go && now < my.go.end) {
        const p = (now - my.go.start) / (my.go.end - my.go.start);
        const [fx, fy] = [my.go.from % g.w, Math.floor(my.go.from / g.w)];
        [x, y] = [fx + (x - fx) * p, fy + (y - fy) * p];
        walks = true;
      }
    } else {
      const was = my.show[i];
      if (was && Math.hypot(was[0] - x, was[1] - y) < 3) {
        const far = Math.hypot(x - was[0], y - was[1]);
        const p = far ? Math.min(1, (dt / pace) * (far > 1.1 ? 1.7 : 1.1) / far) : 1;
        walks = p < 1;
        [x, y] = [was[0] + (x - was[0]) * p, was[1] + (y - was[1]) * p];
      }
      my.show[i] = [x, y];
    }
    return { x, y, dir: i === g.me ? my.face : dir, walks, alive, shield, blink: safe };
  });
}

function draw(ctx, w, h, now, w3) {
  const { g } = my;
  walk(now);
  const c = w / (g.w - 2 * CUT);
  const dt = Math.min(100, now - (my.drawn || now));
  my.drawn = now;
  if (my.laid && (now > my.laid.until || g.bombs.some((b) => b[0] === my.laid.at))) my.laid = null;
  const men = places(now, dt);
  if (w3) {
    w3.show({ g, bombs: [...g.bombs, ...(my.laid ? [[my.laid.at, 25]] : [])], men, me: g.me, now });
    w3.render(w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${w * 0.07}px sans-serif`;
    for (const p of men) if (!p.alive) ctx.fillText('👻', ...w3.screen(...w3.at(p.x, p.y, 0.5), w, h));
    return words(ctx, w, h, now, c, w3.screen(...w3.at(men[g.me].x, men[g.me].y, 0.6), w, h));
  }
  ctx.save();
  ctx.translate(-CUT * c, -CUT * c);
  const at = (k) => [((k % g.w) + 0.5) * c, (Math.floor(k / g.w) + 0.5) * c];
  const flames = new Set(g.flames);
  for (let k = 0; k < g.map.length; k++) {
    const [x, y] = [(k % g.w) * c, Math.floor(k / g.w) * c];
    ctx.fillStyle = (k % g.w + Math.floor(k / g.w)) % 2 ? '#7ecb6f' : '#74c165';
    ctx.fillRect(x, y, c + 0.5, c + 0.5);
    if (g.map[k] === '#') {
      ctx.fillStyle = '#4c5578';
      ctx.fillRect(x, y, c + 0.5, c + 0.5);
      ctx.fillStyle = '#8f9abf';
      ctx.fillRect(x + c * 0.06, y + c * 0.05, c * 0.88, c * 0.72);
      ctx.fillStyle = '#a9b3d3';
      ctx.fillRect(x + c * 0.06, y + c * 0.05, c * 0.88, c * 0.13);
    } else if (g.map[k] === '+') {
      ctx.fillStyle = '#8a4526';
      ctx.fillRect(x + c * 0.03, y + c * 0.03, c * 0.94, c * 0.94);
      ctx.fillStyle = '#d98250';
      for (const [a, b, l] of [[0.07, 0.08, 0.5], [0.62, 0.08, 0.31], [0.07, 0.38, 0.24], [0.36, 0.38, 0.57], [0.07, 0.68, 0.5], [0.62, 0.68, 0.31]]) ctx.fillRect(x + c * a, y + c * b, c * l, c * 0.24);
    }
    if (g.soon && Math.min(k % g.w, g.w - 1 - (k % g.w), Math.floor(k / g.w), g.h - 1 - Math.floor(k / g.w)) === g.ring + 1) {
      ctx.fillStyle = `rgba(235, 50, 45, ${still ? 0.3 : 0.25 + 0.2 * Math.sin(now / 120)})`; // keyingi yopiladigan qator
      ctx.fillRect(x, y, c + 0.5, c + 0.5);
    }
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [key, kind] of Object.entries(g.prizes)) {
    const [x, y] = at(Number(key));
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.roundRect(x - c * 0.4, y - c * 0.4, c * 0.8, c * 0.8, c * 0.2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.font = `${c * 0.54}px sans-serif`;
    ctx.fillText(PRIZE[kind], x, y + c * 0.04);
  }
  for (const [k, left] of [...g.bombs, ...(my.laid ? [[my.laid.at, 25]] : [])]) {
    const [x, y] = at(k);
    const r = c * (0.34 + (still ? 0 : 0.045 * Math.sin(now / (left < 9 ? 45 : 110))));
    ctx.fillStyle = left < 7 && Math.floor(now / 80) % 2 ? '#e5383b' : '#1d1b33';
    ctx.beginPath();
    ctx.arc(x, y + c * 0.05, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, .75)';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y - r * 0.25, r * 0.22, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#ffb52e';
    ctx.beginPath();
    ctx.arc(x + r * 0.62, y - r * 0.8, c * 0.09, 0, 7);
    ctx.fill();
  }
  for (const k of flames) {
    const [x, y] = at(k);
    for (const [color, size] of [['#ff6a1f', 1], ['#ffb52e', 0.72], ['#fff3b0', 0.4]]) {
      const s = c * size * (still ? 1 : 0.93 + 0.07 * Math.sin(now / 40 + k));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - s / 2, y - s / 2, s, s, s * 0.28);
      ctx.fill();
    }
  }
  for (const { p, i } of men.map((p, i) => ({ p, i })).sort((a, b) => a.p.y - b.p.y)) {
    const { alive, shield, blink, walks } = p;
    const [x, y] = [(p.x + 0.5) * c, (p.y + 0.5) * c];
    if (!alive) {
      ctx.font = `${c * 0.7}px sans-serif`;
      ctx.globalAlpha = 0.75;
      ctx.fillText('👻', x, y);
      ctx.globalAlpha = 1;
      continue;
    }
    if (i === g.me) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = c * 0.07;
      ctx.beginPath();
      ctx.ellipse(x, y + c * 0.36, c * 0.44, c * 0.18, 0, 0, 7);
      ctx.stroke();
    }
    man(ctx, x, y, c, COLORS[i], p.dir, { shield, blink, now, walks });
  }
  ctx.restore();
  words(ctx, w, h, now, c, at(my.at).map((v) => v - CUT * c));
}
function words(ctx, w, h, now, c, spot) {
  const { g } = my;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const say = (big, small) => {
    ctx.fillStyle = 'rgba(20, 18, 43, .72)';
    ctx.fillRect(0, h * 0.36, w, h * 0.26);
    ctx.fillStyle = '#fff';
    ctx.font = `800 ${w * 0.11}px Nunito, sans-serif`;
    ctx.fillText(big, w / 2, h * 0.455);
    ctx.font = `700 ${w * 0.05}px Nunito, sans-serif`;
    ctx.fillText(small, w / 2, h * 0.555);
  };
  if (g.status === 'done') return;
  if (g.phase === 'ready') {
    say(String(Math.max(1, Math.ceil((g.wait - (now - my.on)) / 1000))), `${g.q + 1} / ${g.total}-raund. Siz oq halqadagisiz`);
    const [x, y] = spot;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, c * (still ? 0.9 : 0.9 + 0.2 * Math.sin(now / 160)), 0, 7);
    ctx.stroke();
  } else if (g.phase === 'show') {
    const last = g.men.flatMap((m, i) => (m[2] ? [i] : []));
    say(last.length === 1 ? (last[0] === g.me ? 'Siz qoldingiz! 🏆' : 'Raund tugadi') : 'Durang', last.length === 1 && last[0] !== g.me ? `${my.ui.short(last[0])} yutdi. Sizga +${g.seats[g.me].gain}` : `+${g.seats[g.me].gain} ochko`);
  } else if (!g.men[g.me][2]) {
    ctx.fillStyle = 'rgba(20, 18, 43, .72)';
    ctx.fillRect(0, 0, w, c * 1.2);
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${w * 0.045}px Nunito, sans-serif`;
    ctx.fillText('Portladingiz. Qolganlarni kuzating 👀', w / 2, c * 0.62);
  }
}

// Yumaloq boshqaruv: barmoq qaysi tomonda tursa, o'sha tomonga yuradi.
function stick() {
  const pad = make('div', 'joy', '<i>▲</i><i>▶</i><i>▼</i><i>◀</i><b></b>');
  pad.setAttribute('role', 'application');
  pad.ariaLabel = 'Yurish: barmoqni kerakli tomonda ushlab turing';
  const aim = (e) => {
    const box = pad.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2];
    if (Math.hypot(x, y) < 11) return;
    my.slide = false;
    my.want = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0;
    pad.dataset.d = my.want;
  };
  pad.onpointerdown = (e) => {
    pad.setPointerCapture?.(e.pointerId);
    aim(e);
  };
  pad.onpointermove = (e) => pad.dataset.d !== undefined && aim(e);
  pad.onpointerup = pad.onpointercancel = () => {
    my.want = -1;
    delete pad.dataset.d;
  };
  return pad;
}

function seats(g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  my.top.className = `seats n${g.size} quiz-seats`;
  my.top.replaceChildren(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score', `<b><i class="snake-dot" style="background:${COLORS[i][0]}"></i> ${s.score}</b>`);
    if (s.gain && !done) body.append(ui.text('em', 'gain', `+${s.gain}`));
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.alive ? '' : '👻', body, on: false });
  }));
}
export function frame(g, ui) {
  const was = my.g;
  my.g = g;
  my.ui = ui;
  my.on = performance.now() - ui.age();
  if (!was || was.q !== g.q) Object.assign(my, { at: g.men[g.me][0], go: null, want: -1, dir: -1, slide: false, face: 2, show: [], laid: null });
  // Server hamma buyrug'imni ko'rdi, lekin odamim boshqa joyda: rad etilgan qadam bor edi.
  if (g.seen >= my.sent && g.men[g.me][0] !== my.at) Object.assign(my, { at: g.men[g.me][0], go: null });
  if (g.seen > my.sent) my.sent = g.seen;
  const key = g.status + g.seats.map((s) => `${s.score},${s.gain},${s.alive}`).join();
  if (my.key !== key) {
    my.key = key;
    seats(g, ui);
  }
  const left = Math.max(0, g.kit[0] - g.bombs.filter((b) => b[2] === g.me).length);
  const kit = `${g.kit}${left}${g.status}`;
  if (my.kit !== kit) {
    my.kit = kit;
    my.count.textContent = `×${left}`;
    my.info.textContent = `💣 ${g.kit[0]}   🔥 ${g.kit[1]}   👟 ${g.kit[2] + 1}`;
    my.fire.classList.toggle('off', !left);
    if (g.status === 'done') my.foot.replaceChildren(ui.text('p', 'quiz-foot', `Yutgan raundlaringiz: ${g.seats[g.me].wins} / ${g.total}`));
  }
  my.el.run();
}
export const rejoined = (g) => Object.assign(my, { sent: g.seen, at: g.men[g.me][0], go: null });
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, top: make('div'), foot: make('div', 'bomb-foot'), sent: g.seen, show: [] };
    my.el = stage3('field-bomb', 'Bombachi maydoni. Yurish uchun suring', (g.w - 2 * CUT) / (g.h - 2 * CUT), draw, (w) => maze(w, my.g, COLORS, PRIZE), { area: 8.5, people: true });
    swipes(my.el, (dir) => Object.assign(my, { want: dir, slide: true }));
    my.fire = make('button', 'bomb-fire', '<b>💣</b><small></small>');
    my.fire.type = 'button';
    my.fire.ariaLabel = 'Bomba qoʻyish';
    my.fire.onpointerdown = bomb;
    my.fire.onclick = (e) => !e.detail && bomb(); // klaviatura
    my.count = my.fire.querySelector('small');
    my.info = ui.text('span', 'bomb-kit', '');
    my.foot.append(stick(), my.info, my.fire);
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box, my.foot);
  frame(g, ui);
}
