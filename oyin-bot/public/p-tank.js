// "Tanklar jangi" ekrani: mo'ljal barmoq yoki surgich bilan olinadi, o'q yo'li server bilan bir xil hisoblanadi.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { hills } from './sahna2.js';
import './tank-sim.js';

const sim = globalThis.tankSim;
const { W, H, STEP, GUNS } = sim;
const COLORS = [['#35d07f', '#157a45'], ['#ff6b7d', '#b52640'], ['#ffc53d', '#b87400'], ['#57b7ff', '#1c62bb']];
const FAST = 1.35 * 60; // o'q yo'lining soniyasiga nuqtasi (tank-sim.js dagi ms bilan bir xil)
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export const wait = () => Math.max(0, (my?.until || 0) - performance.now());
export function hint(g, ui) {
  if (my?.play) return '';
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi jang!' }[g.how];
  if (g.turn === g.me) return '🎯 Sizning navbatingiz: moʻljal oling va oting';
  return g.seats[g.me].hp ? `${ui.short(g.turn)} moʻljal olyapti...` : 'Tankingiz portladi. Qolganlarni kuzating 👀';
}

const rgb = (k) => (a) => `rgba(${k}, ${a})`;
const [fire, smoke] = [rgb('255, 150, 40'), rgb('90, 80, 90')];

function tank(ctx, x, y, c, [light, dark], angle, dead) {
  ctx.save();
  ctx.translate(x, y);
  if (!dead) {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3.6 * c;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -4 * c);
    ctx.lineTo(Math.cos((angle * Math.PI) / 180) * 11 * c, -4 * c - Math.sin((angle * Math.PI) / 180) * 11 * c);
    ctx.stroke();
  }
  ctx.fillStyle = dead ? '#4a4a55' : light;
  ctx.beginPath();
  ctx.arc(0, -3 * c, 5.2 * c, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-9 * c, -3.5 * c, 18 * c, 5 * c, 2 * c);
  ctx.fill();
  ctx.fillStyle = dead ? '#2c2c33' : dark;
  ctx.beginPath();
  ctx.roundRect(-10 * c, 0.4 * c, 20 * c, 5 * c, 2.5 * c);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, .5)';
  for (const k of [-6.5, -2.2, 2.2, 6.5]) {
    ctx.beginPath();
    ctx.arc(k * c, 2.9 * c, 1.3 * c, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

function scenery(ctx, w, h, c, X, Y, now, land) {
  const { g } = my;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2b3a8c');
  sky.addColorStop(0.55, '#f08a6c');
  sky.addColorStop(1, '#ffd98a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255, 240, 190, .85)';
  ctx.beginPath();
  ctx.arc(X(250), Y(205), 20 * c, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(90, 60, 120, .38)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= W; x += 8) ctx.lineTo(X(x), Y(118 + 24 * Math.sin(x / 31) + 13 * Math.sin(x / 13 + 2)));
  ctx.lineTo(w, h);
  ctx.fill();
  // Shamol ko'rinib tursin.
  ctx.fillStyle = 'rgba(255, 255, 255, .5)';
  if (!still) for (let k = 0; k < 7; k++) {
    const x = ((k * 53 + (now / 1000) * g.wind * 1.6) % W + W) % W;
    ctx.fillRect(X(x), Y(150 + ((k * 37) % 130)), Math.max(2, Math.abs(g.wind) * 0.5 * c), 1.5);
  }
  const ground = ctx.createLinearGradient(0, Y(150), 0, h);
  ground.addColorStop(0, '#7a4a2a');
  ground.addColorStop(1, '#3d2214');
  ctx.beginPath();
  ctx.moveTo(0, h);
  land.forEach((v, k) => ctx.lineTo(X(k * STEP), Y(v)));
  ctx.lineTo(w, h);
  ctx.fillStyle = ground;
  ctx.fill();
  ctx.strokeStyle = '#6fc25b';
  ctx.lineWidth = 4 * c;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  land.forEach((v, k) => (k ? ctx.lineTo(X(k * STEP), Y(v) + 1.5 * c) : ctx.moveTo(0, Y(v) + 1.5 * c)));
  ctx.stroke();
}
// Hajmli sahna: yer, tanklar, o'q va portlash. Yozuvlar ustidan chiziladi.
function deep(w3, w, h, passed, land, tanks, angleOf) {
  const { play } = my;
  const [shells, blasts] = [[], []];
  if (play && !play.done) for (const { path, hit } of play.shots) {
    const k = Math.floor(passed * FAST);
    const p = (passed - path.length / FAST) / 0.55;
    if (k < path.length) shells.push(path[k]);
    else if (hit && p < 1) blasts.push({ x: hit[0], y: hit[1], p, r: play.r * (0.35 + 0.75 * Math.sqrt(p)) });
  }
  w3.show({ land, tanks: tanks.map((t, i) => ({ x: t.x, angle: angleOf(t, i), dead: t.hp <= 0 })), shells, blasts });
  w3.render(w, h);
}

function draw(ctx, w, h, now, w3) {
  const { g, play } = my;
  const c = w / W;
  const X = (x) => x * c;
  const Y = (y) => h - y * c;
  const passed = play ? Math.max(0, now - play.at) / 1000 : 0; // kadr vaqti otish paytidan oldinroq bo'lishi mumkin
  const land = play ? play.land : g.land;
  const tanks = play ? play.tanks : g.tanks;
  const angleOf = (t, i) => (play?.last.by === i ? play.last.angle : i === g.me ? my.angle : my.aims[i] ?? (t.x < W / 2 ? 55 : 125));
  if (w3) deep(w3, w, h, passed, land, tanks, angleOf);
  else scenery(ctx, w, h, c, X, Y, now, land);
  tanks.forEach((t, i) => {
    const y = sim.level(land, t.x) + 5;
    const mineNow = i === g.me && !play;
    if (!w3) tank(ctx, X(t.x), Y(y), c, COLORS[i], angleOf(t, i), t.hp <= 0);
    if (t.hp <= 0) return;
    const top = Y(y) - 22 * c;
    ctx.fillStyle = 'rgba(20, 18, 43, .55)';
    ctx.fillRect(X(t.x) - 13 * c, top, 26 * c, 4 * c);
    ctx.fillStyle = t.hp > 50 ? '#5ee6a8' : t.hp > 25 ? '#ffd54f' : '#ff5a6e';
    ctx.fillRect(X(t.x) - 13 * c, top, 26 * c * (t.hp / 100), 4 * c);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff';
    ctx.font = `800 ${9.5 * c}px Nunito, sans-serif`;
    ctx.fillText(i === g.me ? 'Siz' : [...my.ui.short(i)].slice(0, 12).join(''), X(t.x), top - 3 * c);
    if (mineNow && g.mine) {
      // Faqat yo'lning boshi ko'rsatiladi, qolganini o'zi chamalaydi.
      const { path } = sim.fly(land, tanks, i, my.angle, my.power, 0);
      ctx.fillStyle = '#fff';
      for (let k = 3; k < Math.min(path.length, 40); k += 4) {
        ctx.globalAlpha = 1 - k / 44;
        ctx.beginPath();
        ctx.arc(X(path[k][0]), Y(path[k][1]), 1.8 * c, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });
  if (!play) return;

  let end = 0;
  for (const { path, hit } of play.shots) {
    const k = Math.floor(passed * FAST);
    end = Math.max(end, path.length / FAST);
    if (k < path.length) {
      for (let j = Math.max(0, k - 14); j <= k; j++) {
        ctx.fillStyle = smoke(0.03 * (j - k + 15));
        ctx.beginPath();
        ctx.arc(X(path[j][0]), Y(path[j][1]), 2 * c, 0, 7);
        ctx.fill();
      }
      const [x, y] = path[k];
      if (!w3) {
        ctx.fillStyle = '#1d1b33';
        ctx.beginPath();
        ctx.arc(X(x), Y(y), 3.4 * c, 0, 7);
        ctx.fill();
      }
      // Ekrandan tepaga chiqib ketsa, qayerdaligi ko'rinadi.
      if (y > H) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(X(x), 4 * c);
        ctx.lineTo(X(x) - 5 * c, 13 * c);
        ctx.lineTo(X(x) + 5 * c, 13 * c);
        ctx.fill();
      }
    } else if (hit) {
      const p = (passed - path.length / FAST) / 0.55;
      if (!play.heard.has(path)) {
        play.heard.add(path);
        sound('hit');
        if (play.loss[g.me]) buzz('hit');
      }
      if (p < 1 && !w3) {
        const r = play.r * (0.35 + 0.75 * Math.sqrt(p));
        for (const [size, color] of [[1, fire(1 - p)], [0.65, `rgba(255, 225, 120, ${1 - p})`], [0.3, `rgba(255, 255, 255, ${1 - p})`]]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(X(hit[0]), Y(hit[1]), r * size * c, 0, 7);
          ctx.fill();
        }
      }
    }
  }
  // Oxirgi o'q tushgach yangi yer va zarar ko'rinadi.
  if (passed > end + 0.12 && !play.done) Object.assign(play, { done: true, land: g.land, tanks: g.tanks });
  if (play.done) {
    play.loss.forEach((v, i) => {
      if (!v) return;
      ctx.fillStyle = '#ff3b52';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.font = `900 ${17 * c}px Nunito, sans-serif`;
      const [x, y] = [X(g.tanks[i].x), Y(sim.level(g.land, g.tanks[i].x) + 44 + (passed - end) * 16)];
      ctx.strokeText(`-${v}`, x, y);
      ctx.fillText(`-${v}`, x, y);
    });
  }
  if (passed > end + 1.15) {
    my.play = null;
    my.ui.redraw();
  }
}

function setAim(angle, power) {
  my.angle = Math.round(Math.max(0, Math.min(180, angle)));
  my.power = Math.round(Math.max(10, Math.min(100, power)));
  my.turn.value = 180 - my.angle;
  my.push.value = my.power;
  my.turnText.textContent = `${my.angle > 90 ? 180 - my.angle : my.angle}°`;
  my.pushText.textContent = my.power;
}
function touch(el) {
  let on = false;
  const move = (e) => {
    const { g } = my;
    if (!g.mine || my.play) return;
    const box = el.getBoundingClientRect();
    const k = W / box.width;
    const [dx, dy] = [(e.clientX - box.left) * k - g.tanks[g.me].x, (box.bottom - e.clientY) * k - sim.level(g.land, g.tanks[g.me].x) - 8];
    const far = Math.hypot(dx, dy);
    if (far < 14) return;
    setAim(dy < 0 ? (dx > 0 ? 0 : 180) : (Math.atan2(dy, dx) * 180) / Math.PI, far * 0.62);
  };
  el.onpointerdown = (e) => {
    on = true;
    el.setPointerCapture?.(e.pointerId);
    move(e);
  };
  el.onpointermove = (e) => on && move(e);
  el.onpointerup = el.onpointercancel = () => (on = false);
}
function build(g, ui) {
  my = { id: g.id, top: make('div'), foot: make('div', 'tank-foot'), gun: 'oddiy', aims: [], shown: g.step };
  my.el = stage3('field-tank', 'Tanklar maydoni. Moʻljal uchun tankdan barmoqni torting', W / H, draw, (w) => hills(w, sim, COLORS), { area: 10, soft: 2048 });
  touch(my.el);
  my.info = ui.text('div', 'tank-wind', '');
  const line = (name, min, max, on) => {
    const row = make('label', 'tank-line');
    const input = Object.assign(make('input'), { type: 'range', min, max, ariaLabel: name });
    const num = ui.text('b', '', '');
    input.oninput = () => on(Number(input.value));
    row.append(ui.text('span', '', name), input, num);
    return [row, input, num];
  };
  let rows;
  [rows, my.turn, my.turnText] = line('Burchak', 0, 180, (v) => setAim(180 - v, my.power));
  const first = rows;
  [rows, my.push, my.pushText] = line('Kuch', 10, 100, (v) => setAim(my.angle, v));
  my.guns = make('div', 'tank-guns');
  my.foot.append(first, rows, my.guns);
  const foes = g.tanks.filter((t, i) => i !== g.me).sort((a, b) => Math.abs(a.x - g.tanks[g.me].x) - Math.abs(b.x - g.tanks[g.me].x));
  setAim(foes[0].x > g.tanks[g.me].x ? 55 : 125, 55);
}

export function render(root, g, ui) {
  if (my?.id !== g.id) build(g, ui);
  const was = my.g;
  Object.assign(my, { g, ui });
  if (g.step !== my.shown) {
    my.shown = g.step;
    // O'tgan holatni bilsak, o'qni o'zimiz qayta uchirib ko'rsatamiz.
    if (was && g.last && g.step === was.step + 1) {
      const [land, tanks] = [was.land.slice(), was.tanks.map((t) => ({ ...t }))];
      const { shots, loss } = sim.shoot(was.land.slice(), was.tanks.map((t) => ({ ...t })), g.last);
      my.play = { at: performance.now(), land, tanks, shots, loss, last: g.last, r: GUNS[g.last.gun].r, heard: new Set() };
      my.until = performance.now() + Math.max(...shots.map((s) => s.path.length)) / FAST * 1000 + 700;
      my.aims[g.last.by] = g.last.angle;
      sound('miss');
    }
  }
  const done = g.status === 'done' && !my.play;
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const hp = my.play && !my.play.done ? my.play.tanks.map((t) => t.hp) : g.tanks.map((t) => t.hp);
  my.top.className = `seats n${g.size} quiz-seats`;
  my.top.replaceChildren(...list.map((i) => ui.seat(i, {
    role: done ? ['', '🥇', '🥈', '🥉'][g.seats[i].place] || '' : hp[i] ? '' : '💥', body: make('span', 'score', `<b><i class="snake-dot" style="background:${COLORS[i][0]}"></i> ${hp[i]}</b>`),
    on: g.status === 'active' && !my.play && g.turn === i,
  })));
  const force = Math.abs(g.wind) / 5;
  my.info.textContent = done ? `Qolgan joningiz: ${g.tanks[g.me].hp}` : `${force ? `Shamol ${g.wind > 0 ? '➡️' : '⬅️'} ${force}` : 'Shamol yoʻq'} · yana ${g.left} tadan zarba`;
  const can = g.mine && !my.play;
  if (my.gun !== 'oddiy' && !g.bag[my.gun]) my.gun = 'oddiy';
  my.turn.disabled = my.push.disabled = !can;
  my.foot.classList.toggle('off', !can);
  my.foot.hidden = done || (!g.tanks[g.me].hp && !my.play);
  my.guns.replaceChildren(...Object.entries(GUNS).map(([id, { icon, name }]) => {
    const b = button(`gun${my.gun === id ? ' on' : ''}`, `<span>${icon}</span><small>${name}${id === 'oddiy' ? '' : ` ×${g.bag[id]}`}</small>`, can && (id === 'oddiy' || g.bag[id]) ? () => {
      my.gun = id;
      sound('check');
      ui.redraw();
    } : null);
    b.setAttribute('aria-pressed', my.gun === id);
    return b;
  }), button('act take', '🔥 Otish', can && (() => ui.play(`${my.gun},${my.angle},${my.power}`))));
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.info, my.el.box, my.foot);
  my.el.run();
}
