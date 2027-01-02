// "Ilonlar jangi" ekrani: maydonni server yuritadi, bu yerda qadamlar orasi silliq chiziladi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { swipes, still } from './canvas.js';
import { stage3 } from './hajm.js';
import { garden } from './sahna2.js';

export const quiet = true;
const COLORS = [['#35d07f', '#1c9c58'], ['#ff6b7d', '#cf3350'], ['#ffc53d', '#d98a06'], ['#57b7ff', '#2374d6']];
const TURN = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
let my = null; // { id, el, g, was, at, pace }

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  const [a, b] = [was.snakes[g.me], g.snakes[g.me]];
  if (g.phase === 'run' && was.phase === 'ready') sound('check');
  if (a.alive && !b.alive) {
    sound('hit');
    buzz('hit');
  } else if (b.alive && b.body.length > a.body.length && g.q === was.q) sound('pop');
  else if (g.phase === 'show' && was.phase === 'run' && b.alive) {
    sound('coin');
    buzz('win');
  }
}

// Ilonlarning shu ondagi joyi (kataklarda): bosh yangi katakka, dum eski katagidan sirg'alib keladi.
function bodies(now, part) {
  const { g } = my;
  const at = (k) => [k % g.w, Math.floor(k / g.w)];
  return g.snakes.map((s, i) => {
    const old = my.was?.q === g.q ? my.was.snakes[i] : null;
    if (!s.alive) {
      if (!old?.alive && !(my.gone[i] > now)) return { on: false };
      my.gone[i] ||= now + 500;
    }
    const pts = s.body.map(at);
    if (old && s.alive && part < 1 && old.body[0] !== s.body[0]) {
      const mix = (a, b) => [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
      const [head, tail] = [mix(at(old.body[0]), pts[0]), mix(at(old.body.at(-1)), pts.at(-1))];
      pts[0] = head;
      if (old.body.at(-1) !== s.body.at(-1)) pts.push(tail);
    }
    return { on: true, pts, dir: s.dir, dead: !s.alive };
  });
}

function draw(ctx, w, h, now, w3) {
  const { g } = my;
  const c = w / g.w;
  const part = still || g.phase !== 'run' ? 1 : Math.min(1, (now - my.at) / g.limit);
  const list = bodies(now, part);
  if (w3) {
    w3.show({ g, snakes: list, now });
    w3.render(w, h);
    const [x, y] = [g.snakes[g.me].body[0] % g.w, Math.floor(g.snakes[g.me].body[0] / g.w)];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    return words(ctx, w, h, now, c, w3.screen(...w3.at(x, y, 0.5), w, h));
  }
  ctx.fillStyle = '#17402f';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < g.h; y++) for (let x = y % 2; x < g.w; x += 2) {
    ctx.fillStyle = '#1b4a37';
    ctx.fillRect(x * c, y * c, c, c);
  }
  if (g.ring || g.soon) {
    const lava = (k, alpha) => {
      ctx.fillStyle = `rgba(235, 70, 45, ${alpha})`;
      ctx.fillRect(k * c, k * c, (g.w - 2 * k) * c, c);
      ctx.fillRect(k * c, (g.h - 1 - k) * c, (g.w - 2 * k) * c, c);
      ctx.fillRect(k * c, (k + 1) * c, c, (g.h - 2 - 2 * k) * c);
      ctx.fillRect((g.w - 1 - k) * c, (k + 1) * c, c, (g.h - 2 - 2 * k) * c);
    };
    for (let k = 0; k < g.ring; k++) lava(k, 0.85);
    if (g.soon) lava(g.ring, still ? 0.25 : 0.18 + 0.16 * Math.sin(now / 130)); // keyingi yopiladigan qator
  }
  const at = (k) => [(k % g.w + 0.5) * c, (Math.floor(k / g.w) + 0.5) * c];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${c * 0.86}px sans-serif`;
  ctx.fillStyle = '#fff';
  for (const k of g.apples) ctx.fillText('🍎', at(k)[0], at(k)[1] + c * 0.06);
  list.forEach((s, i) => {
    if (!s.on) return;
    const { dead } = s;
    const pts = s.pts.map(([x, y]) => [(x + 0.5) * c, (y + 0.5) * c]);
    ctx.globalAlpha = dead ? 0.35 : 1;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [color, wide] of [[i === g.me ? '#fff' : COLORS[i][1], c * (i === g.me ? 0.98 : 0.88)], [COLORS[i][0], c * 0.74]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      pts.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(...pts[0]);
    ctx.rotate(TURN[s.dir]);
    for (const y of [-1, 1]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(c * 0.14, y * c * 0.2, c * 0.16, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#14122b';
      ctx.beginPath();
      ctx.arc(c * 0.2, y * c * 0.2, c * 0.08, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  });
  words(ctx, w, h, now, c, at(g.snakes[g.me].body[0]));
}
function words(ctx, w, h, now, c, spot) {
  const { g } = my;
  const say = (big, small) => {
    ctx.fillStyle = 'rgba(10, 25, 20, .62)';
    ctx.fillRect(0, h * 0.36, w, h * 0.24);
    ctx.fillStyle = '#fff';
    ctx.font = `800 ${w * 0.12}px Nunito, sans-serif`;
    ctx.fillText(big, w / 2, h * 0.45);
    ctx.font = `700 ${w * 0.05}px Nunito, sans-serif`;
    ctx.fillText(small, w / 2, h * 0.545);
  };
  if (g.phase === 'ready') {
    say(String(Math.max(1, Math.ceil((g.time - (now - my.at)) / 1000))), `${g.q + 1} / ${g.total}-raund. Siz oq hoshiyali ilonsiz`);
    // Birinchi raundda o'zi qaysi ilon ekanini adashtirmasin.
    const [x, y] = spot;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, c * (still ? 1.1 : 1.1 + 0.25 * Math.sin(now / 160)), 0, 7);
    ctx.stroke();
  } else if (g.phase === 'show') {
    const last = g.snakes.map((s, i) => (s.alive ? i : -1)).filter((i) => i >= 0);
    say(last.length === 1 ? (last[0] === g.me ? 'Siz qoldingiz! 🏆' : 'Raund tugadi') : 'Durang', last.length === 1 && last[0] !== g.me ? `${my.ui.short(last[0])} yutdi. Sizga +${g.seats[g.me].gain}` : `+${g.seats[g.me].gain} ochko`);
  } else if (!g.snakes[g.me].alive) {
    ctx.fillStyle = 'rgba(10, 25, 20, .62)';
    ctx.fillRect(0, 0, w, c * 1.5);
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${w * 0.045}px Nunito, sans-serif`;
    ctx.fillText('Urildingiz. Qolganlarni kuzating 👀', w / 2, c * 0.78);
  }
}

function seats(g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  my.top.className = `seats n${g.size} quiz-seats`;
  my.top.replaceChildren(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score', `<b><i class="snake-dot" style="background:${COLORS[i][0]}"></i> ${s.score}</b>`);
    if (s.gain && !done) body.append(ui.text('em', 'gain', `+${s.gain}`));
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.alive ? '' : '💥', body, on: false });
  }));
}
const key = (g) => g.status + g.seats.map((s) => `${s.score},${s.gain},${s.alive}`).join();

export function frame(g, ui) {
  my.was = my.g;
  my.g = g;
  my.ui = ui;
  my.at = performance.now() - ui.age();
  if (my.was?.q !== g.q) my.gone = [];
  if (my.key !== key(g)) {
    my.key = key(g);
    seats(g, ui);
  }
  my.el.run();
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, top: make('div'), gone: [] };
    my.el = stage3('field-snake', 'Ilonlar maydoni. Burish uchun suring', g.w / g.h, draw, (w) => garden(w, my.g, COLORS), { area: Math.max(g.w, g.h) * 0.62 });
    my.foot = ui.text('p', 'quiz-foot', '');
    swipes(my.el, (dir) => {
      if (my.g.phase !== 'show' && my.g.snakes[my.g.me].alive) ui.send(String(dir));
    });
  }
  my.foot.textContent = g.status === 'done' ? `Yutgan raundlaringiz: ${g.seats[g.me].wins} / ${g.total}` : 'Barmoqni maydonda suring 👆👉👇👈';
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box, my.foot);
  frame(g, ui);
}
