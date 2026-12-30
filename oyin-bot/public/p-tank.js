// "Tanklar jangi" ekrani: mo'ljal barmoq yoki surgich bilan olinadi, o'q yo'li server bilan bir xil hisoblanadi.
import { make, button } from './table.js';
import { sound, buzz, engine } from './fx.js';
import { still } from './canvas.js';
import { MOODS } from './tirik3.js';
import { stage3 } from './hajm.js';
import { battle, TALL, CREW } from './tank3.js';
import './tank-sim.js';

const sim = globalThis.tankSim;
const { W, H, STEP, GUNS, FUEL } = sim;
const COLORS = [['#35d07f', '#157a45'], ['#ff6b7d', '#b52640'], ['#ffc53d', '#b87400'], ['#57b7ff', '#1c62bb']];
const FAST = 1.35 * 60; // o'q yo'lining soniyasiga nuqtasi (tank-sim.js dagi ms bilan bir xil)
const MUZZLE = 9; // oʻq stvoldan chiqib koʻringunicha oʻtadigan nuqtalar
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

// Haydash: tugma bosib turilganda tank tezlanadi, qoʻyib yuborilsa sekin toʻxtaydi.
const PACE = 19;
const placed = () => my.g.tanks.map((t, i) => (i === my.g.me && my.dx ? { ...t, x: t.x + my.dx } : t));
const stay = () => Object.assign(my, { go: 0, vel: 0 });
const whole = () => Math.trunc(my.dx); // serverga boradigan masofa
function roll(now) {
  const dt = Math.min(0.06, (now - (my.rolled || now)) / 1000);
  my.rolled = now;
  const { g } = my;
  if (!g.mine || my.play) stay();
  const want = my.go * PACE;
  my.vel += Math.max(-dt * 42, Math.min(dt * 42, want - my.vel));
  if (Math.abs(my.vel) > 0.4) {
    const x = g.tanks[g.me].x;
    const next = Math.max(-FUEL, Math.min(FUEL, my.dx + my.vel * dt));
    const real = sim.drive(g.land, g.tanks, g.me, next) - x;
    if (Math.abs(real - my.dx) < 0.01) my.vel = 0; // devor, tank yoki yoqilgʻi tugadi
    my.dx = real;
  } else if (!my.go) {
    my.vel = 0;
    my.dx += (whole() - my.dx) * Math.min(1, dt * 8);
  }
  const fast = Math.max(Math.abs(my.vel) / PACE, my.rush || 0);
  if (fast > 0.05) engine(fast * 0.22, 0);
  my.fuel.style.width = `${100 - (Math.abs(my.dx) / FUEL) * 100}%`;
}
function levers() {
  const box = make('div', 'tank-haydash');
  const lever = (way, icon, name) => {
    const b = button('tank-yur', icon, () => {}, name);
    b.onclick = (e) => {
      if (e.detail === 0 && my.g.mine && !my.play) my.dx = sim.drive(my.g.land, my.g.tanks, my.g.me, Math.max(-FUEL, Math.min(FUEL, whole() + way * 5))) - my.g.tanks[my.g.me].x; // klaviaturadan
    };
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      my.go = way;
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => (my.go = 0);
    b.oncontextmenu = (e) => e.preventDefault();
    return b;
  };
  const gauge = make('span', 'tank-benzin', '<i></i>');
  my.fuel = gauge.firstChild;
  box.append(lever(-1, '◀', 'Chapga yurish'), gauge, lever(1, '▶', 'Oʻngga yurish'));
  return box;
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
// Kamera qayerga qarashi: otganda tankka, keyin o'qqa, portlashga yaqinlashadi. Navbat menda bo'lsa - butun maydon.
function watch(passed, now, land, tanks) {
  const { g, play, view } = my;
  let to = { x: W / 2, y: TALL / 2, k: 1 };
  const near = (i, k) => ({ x: tanks[i].x, y: sim.level(land, tanks[i].x) + 24, k });
  if (still) return Object.assign(view, to);
  if (play) {
    const left = play.shots.filter((s) => passed * FAST < s.path.length);
    const hits = play.shots.filter((s) => s.hit);
    if (passed < 0.22) to = near(play.last.by, now < play.at ? 1.5 : 1.75);
    else if (left.length) {
      const [x, y] = left[0].path[Math.floor(passed * FAST)];
      to = { x, y, k: y > TALL * 0.8 ? 1.05 : 1.4 };
    } else if (hits.length) to = { x: hits[hits.length - 1].hit[0], y: hits[hits.length - 1].hit[1] + 22, k: 1.75 };
  } else if (g.status === 'done') to = g.best === null ? to : near(g.best, 1.7);
  else if (now - my.born < 1500) to = near(g.me, 2.1);
  else if (my.go || Math.abs(my.vel) > 1) to = near(g.me, 1.45);
  else if (!g.mine && g.turn !== g.me) to = near(g.turn, 1.3);
  const [hw, hh] = [W / 2 / to.k, TALL / 2 / to.k];
  to.x = Math.max(hw, Math.min(W - hw, to.x));
  to.y = Math.max(hh, Math.min(play ? TALL + 60 : TALL - hh, to.y));
  const dt = Math.min(0.06, (now - (my.seen || now)) / 1000);
  const speed = 1 - Math.exp(-dt * (play ? 7 : 4.5));
  if (now - my.born < 80) Object.assign(view, to);
  for (const q of ['x', 'y', 'k']) view[q] += (to[q] - view[q]) * speed;
  my.seen = now;
}
// Hajmli sahna: yer, tanklar, o'q va portlash. Yozuvlar ustidan chiziladi.
function deep(w3, w, h, passed, now, land, tanks, angleOf) {
  const { play, g } = my;
  const shells = [];
  if (play && !play.done) {
    if (!play.fired && now >= play.at) {
      play.fired = true;
      w3.fire(play.last.by);
      sound('cannon');
    }
    for (const { path } of play.shots) {
      const k = Math.floor(passed * FAST);
      if (k < path.length && k >= MUZZLE) shells.push(path[k]);
    }
  }
  const done = g.status === 'done' && !play;
  if (done && !my.ends) my.ends = g.seats.map((s, i) => (g.how === 'safe' && g.best === g.me && g.size === 2 ? 'safe' : i === g.best && !(i === g.me && g.how === 'safe') ? 'first' : s.place === g.size ? 'loser' : 'safe'));
  w3.show({ now, land, shells, view: my.view, wind: g.wind, end: done ? my.ends : null, turn: play ? play.last.by : done ? null : g.turn, tanks: tanks.map((t, i) => ({ x: t.x, angle: angleOf(t, i), dead: t.hp <= 0 })) });
  w3.draw(w, h);
}
export function mood(seat, emoji) {
  if (MOODS[emoji]) my?.el.w3?.mood(seat, MOODS[emoji]);
}

function draw(ctx, w, h, now, w3) {
  const { g, play } = my;
  if (Boolean(w3) !== my.big) {
    // 3D ochildi (yoki o'chdi): maydon bo'yi o'zgaradi, komandirlar qatori qo'shiladi.
    my.big = Boolean(w3);
    my.el.style.aspectRatio = String(w3 ? W / (TALL + CREW) : W / H);
    my.ui.redraw();
    return;
  }
  const passed = play ? Math.max(0, now - play.at) / 1000 : 0; // kadr vaqti otish paytidan oldinroq bo'lishi mumkin
  // Raqib avval joyiga yurib boradi, keyin otadi.
  my.rush = 0;
  if (play?.trip && !play.done) {
    const k = Math.max(0, Math.min(1, 1 - (play.at - now) / play.trip.ms));
    play.tanks[play.last.by].x = play.trip.from + (play.trip.to - play.trip.from) * k * k * (3 - 2 * k);
    my.rush = k > 0 && k < 1 ? 4 * k * (1 - k) : 0;
  }
  roll(now);
  const land = play ? play.land : g.land;
  const tanks = play ? play.tanks : placed();
  const angleOf = (t, i) => (play?.last.by === i ? play.last.angle : i === g.me ? my.angle : my.aims[i] ?? (t.x < W / 2 ? 55 : 125));
  const view = w3 ? my.view : { x: W / 2, y: H / 2, k: 1 };
  // Sahna soniyasiga 30 marta chiziladi: telefon qizimaydi. Oraliqda kamera ham qimirlamaydi, yozuvlar siljib ketmaydi.
  if (w3 && !(now - my.drawn < 27)) {
    my.drawn = now;
    watch(passed, now, land, tanks);
    deep(w3, w, h, passed, now, land, tanks, angleOf);
  }
  // Hisob birligi -> ekran. 3D da kamera yaqinlashsa yozuvlar ham birga yaqinlashadi.
  const c = (w / W) * view.k;
  const middle = w3 ? h - ((w / W) * TALL) / 2 : h / 2;
  const [jx, jy] = w3?.jar || [0, 0];
  const X = (x) => w / 2 + (x - view.x + jx) * c;
  const Y = (y) => middle - (y - view.y - jy) * c;
  ctx.save();
  if (w3) {
    ctx.beginPath();
    ctx.rect(0, h - (w / W) * TALL, w, (w / W) * TALL);
    ctx.clip();
  }
  over(ctx, w, h, now, w3, { c, X, Y, passed, land, tanks, angleOf });
  ctx.restore();
}
function over(ctx, w, h, now, w3, { c, X, Y, passed, land, tanks, angleOf }) {
  const { g, play } = my;
  const s = w3 ? (w / W) * Math.sqrt(my.view.k) : c; // yozuv kattaligi
  if (!w3) scenery(ctx, w, h, c, X, Y, now, land);
  tanks.forEach((t, i) => {
    const y = sim.level(land, t.x) + 5;
    const mineNow = i === g.me && !play;
    if (!w3) tank(ctx, X(t.x), Y(y), c, COLORS[i], angleOf(t, i), t.hp <= 0);
    if (t.hp <= 0) return;
    const top = Y(y) - (w3 ? 25 * c + 4 * s : 22 * c);
    ctx.fillStyle = 'rgba(20, 18, 43, .6)';
    ctx.beginPath();
    ctx.roundRect(X(t.x) - 15 * s, top, 30 * s, 5 * s, 2.5 * s);
    ctx.fill();
    ctx.fillStyle = t.hp > 50 ? '#5ee6a8' : t.hp > 25 ? '#ffd54f' : '#ff5a6e';
    ctx.beginPath();
    ctx.roundRect(X(t.x) - 14.2 * s, top + 0.8 * s, 28.4 * s * (t.hp / 100), 3.4 * s, 1.7 * s);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `800 ${9.5 * s}px Nunito, sans-serif`;
    const name = i === g.me ? 'Siz' : [...my.ui.short(i)].slice(0, 12).join('');
    ctx.strokeStyle = 'rgba(20, 16, 40, .75)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeText(name, X(t.x), top - 3 * s);
    ctx.fillStyle = '#fff';
    ctx.fillText(name, X(t.x), top - 3 * s);
    if (mineNow && g.mine) {
      // Faqat yo'lning boshi ko'rsatiladi, qolganini o'zi chamalaydi.
      const { path } = sim.fly(land, tanks, i, my.angle, my.power, 0);
      ctx.fillStyle = '#fff';
      for (let k = w3 ? 10 : 3; k < Math.min(path.length, 46); k += 4) {
        ctx.globalAlpha = 1 - k / 48;
        ctx.beginPath();
        ctx.arc(X(path[k][0]), Y(path[k][1]), 1.8 * c, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });
  if (!play || now < play.at) return;

  let end = 0;
  for (const { path, hit } of play.shots) {
    const k = Math.floor(passed * FAST);
    end = Math.max(end, path.length / FAST);
    if (k < path.length) {
      for (let j = Math.max(0, k - 14); !w3 && j <= k; j++) {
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
      if (Y(y) < 0) {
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
        if (w3) {
          w3.boom(...hit, play.r);
          play.loss.forEach((v, i) => v && w3.hurt(i, play.tanks[i].hp <= v));
        }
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
  if (passed > end + 0.12 && !play.done) {
    Object.assign(play, { done: true, land: g.land, tanks: g.tanks });
    const [by, hurt] = [play.last.by, play.loss.some((v, i) => v && i !== play.last.by)];
    w3?.mood(by, play.loss[by] ? 'dod' : hurt ? 'shod' : 'yoq');
    if (!hurt && w3) play.loss.forEach((v, i) => i !== by && !v && g.tanks[i].hp && w3.mood(i, 'kul'));
  }
  if (play.done) {
    play.loss.forEach((v, i) => {
      if (!v) return;
      ctx.fillStyle = '#ff3b52';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.font = `900 ${17 * s}px Nunito, sans-serif`;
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
    const { x, y } = el.w3 ? my.view : { x: W / 2, y: (box.height * W) / box.width / 2 };
    const k = W / box.width / (el.w3 ? my.view.k : 1);
    const middle = el.w3 ? box.bottom - ((box.width / W) * TALL) / 2 : box.top + box.height / 2;
    const at = placed()[g.me].x;
    const [dx, dy] = [(e.clientX - box.left - box.width / 2) * k + x - at, (middle - e.clientY) * k + y - sim.level(g.land, at) - 8];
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
  my = { id: g.id, top: make('div'), foot: make('div', 'tank-foot'), gun: 'oddiy', aims: [], shown: g.step, born: performance.now(), view: { x: W / 2, y: TALL / 2, k: 1 }, big: false, dx: 0, vel: 0, go: 0 };
  my.el = stage3('field-tank', 'Tanklar maydoni. Moʻljal uchun tankdan barmoqni torting', W / H, draw, (w) => battle(w, sim, g.seats.map((s) => ({ girl: s.figure === 'f' })), [g.me, ...ui.others()]), { area: 10, soft: 1536, people: true });
  touch(my.el);
  my.levers = levers();
  my.el.box.append(my.levers);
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
      const { by } = g.last;
      const { shots, loss, way } = sim.shoot(was.land.slice(), was.tanks.map((t) => ({ ...t })), g.last);
      // Oʻzim haydagan boʻlsam, tank allaqachon joyida: qayta yurmaydi.
      const [from, to] = [tanks[by].x, g.tanks[by].x];
      const trip = from !== to && !(by === g.me && Math.abs(from + my.dx - to) < 1.5) ? { from, to, ms: still ? 1 : way } : null;
      if (!trip) tanks[by].x = to;
      my.play = { at: performance.now() + (trip?.ms || 0), trip, land, tanks, shots, loss, last: g.last, r: GUNS[g.last.gun].r, heard: new Set() };
      my.until = my.play.at + Math.max(...shots.map((s) => s.path.length)) / FAST * 1000 + 700;
      my.aims[g.last.by] = g.last.angle;
      if (!my.big) sound('miss');
    }
    stay();
    my.dx = 0;
  }
  const done = g.status === 'done' && !my.play;
  // Komandirlar oynasi joyidan qo'zg'almaydi, tekis ko'rinishda esa o'rin tartibida.
  const list = done && !my.big ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const hp = my.play && !my.play.done ? my.play.tanks.map((t) => t.hp) : g.tanks.map((t) => t.hp);
  my.top.className = my.big ? `tank-crew c${g.size}` : `seats n${g.size}`;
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
  my.levers.hidden = !can;
  my.foot.hidden = done || (!g.tanks[g.me].hp && !my.play);
  my.guns.replaceChildren(...Object.entries(GUNS).map(([id, { icon, name }]) => {
    const b = button(`gun${my.gun === id ? ' on' : ''}`, `<span>${icon}</span><small>${name}${id === 'oddiy' ? '' : ` ×${g.bag[id]}`}</small>`, can && (id === 'oddiy' || g.bag[id]) ? () => {
      my.gun = id;
      sound('check');
      ui.redraw();
    } : null);
    b.setAttribute('aria-pressed', my.gun === id);
    return b;
  }), button('act take', '🔥 Otish', can && (() => {
    stay();
    ui.play(`${my.gun},${my.angle},${my.power},${whole()}`);
  })));
  my.info.classList.toggle('over-sky', my.big);
  if (my.placed !== my.big || my.foot.parentNode !== root) {
    my.placed = my.big;
    if (my.big) my.el.box.append(my.top, my.info);
    root.replaceChildren(...(my.big ? [] : [my.top, my.info]), my.el.box, my.foot);
  }
  my.el.run();
}
