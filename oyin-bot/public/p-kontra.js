// "Kontra" ekrani: chap bosh barmoq yurgizadi, oʻng bosh barmoq moʻljal oladi. Oʻz odamim darhol yuradi,
// server faqat tekshiradi. Oʻq tegdimi - serverdan keladi.
import { make } from './table.js';
import { sound, hear, buzz } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { arena, TEAM } from './kontra3.js';
import './kontra-sim.js';

export const quiet = true;
const sim = globalThis.kontraSim;
const { TICK, GUNS, MAN, RUN } = sim;
const BACK = 2.4; // raqiblar shuncha qadam orqada koʻrsatiladi: harakati silliq chiqadi
const WHY = { bomb: '💣 Bomba portladi', defuse: '✂️ Bomba zararsizlantirildi', kill: '🎯 Raqiblar tugadi', time: '⏱ Vaqt tugadi' };
const ICON = { usp: '🔫', deagle: '🔫', mp5: 'MP5', ak: 'AK', m4: 'M4', awp: '🎯', zirh: '🦺', bomba: '💣' };
const TIP = { usp: '', deagle: 'Kuchli, sekin', mp5: 'Arzon, tez', ak: 'Kuchli avtomat', m4: 'Aniq avtomat', awp: 'Bir oʻqda yiqitadi', zirh: 'Oʻq kamroq yaralaydi' };
let my = null;

const store = (key, value) => {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch { /* xotira yopiq */ }
  return null;
};
export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export const wait = () => (my?.wide ? 600 : 0);
export function hint(g) {
  if (g.status === 'done') return { first: '🏆 Jamoangiz yutdi!', loser: 'Raqib jamoa yutdi', safe: '🤝 Durang' }[g.how];
  return '';
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const arc = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const gunOf = (g) => (g.hand && g.guns[1] ? g.guns[1] : g.guns[0]);
const ammo = () => Math.max(0, my.g.ammo - Math.max(0, my.n - my.g.ack));
const alive = (g = my.g) => Boolean(g.men[g.me][5] & 1);
const live = () => my.g.status === 'active' && my.g.phase === 'run' && alive();
const team = (i) => i % 2;
const mate = (i) => team(i) === team(my.g.me);
const side = (i) => (mate(i) ? my.g.side : 1 - my.g.side);

// ---------- Boshqalarning harakati ----------
function keep(g) {
  const at = performance.now() - my.ui.age();
  const late = at - g.step * TICK;
  my.late = my.late === null || Math.abs(late - my.late) > 700 ? late : Math.min(my.late + 1.2, Math.max(late, my.late - 40) < my.late ? late : my.late + 1.2);
  if (my.snaps.at(-1)?.step === g.step) my.snaps.pop();
  my.snaps.push({ step: g.step, men: g.men });
  if (my.snaps.length > 24) my.snaps.shift();
}
const clock = (now) => clamp((now - my.late) / TICK - BACK, 0, my.g.step);
function others(now) {
  const t = clock(now);
  my.step = t;
  let k = my.snaps.length - 1;
  while (k > 0 && my.snaps[k].step > t) k--;
  const [a, b] = [my.snaps[k], my.snaps[k + 1] || my.snaps[k]];
  const f = b.step > a.step ? clamp((t - a.step) / (b.step - a.step), 0, 1) : 0;
  return b.men.map((q, i) => {
    if (i === my.g.me && alive()) return null;
    const p = a.men[i] || q;
    if (!p) return null;
    const c = q || p;
    const jump = Math.hypot(c[0] - p[0], c[2] - p[2]) > 250;
    const at = (n) => (jump ? c[n] : p[n] + (c[n] - p[n]) * f) / 100;
    return { x: at(0), y: at(1), z: at(2), yaw: p[3] / 100 + (arc((c[3] - p[3]) / 100) * f), pitch: at(4), alive: Boolean(c[5] & 1), use: Boolean(c[5] & 8), gun: c[6], i };
  });
}

// ---------- Otish ----------
const pace = () => Math.min(1, my.speed / RUN);
function shoot(now) {
  const { g, man } = my;
  const gun = gunOf(g);
  if (!live() || g.load || my.busy || now < my.ready || g.use) return;
  if (ammo() < 1) {
    my.ready = now + 260;
    sound('dry');
    return my.send('r');
  }
  const was = Math.max(0, my.heat - (now - my.hot) / 700);
  my.ready = Math.max(now - 20, my.ready) + GUNS[gun].gap;
  my.n++;
  const zoomed = my.zoom > 0;
  const [ox, oy] = sim.spread(gun, my.n, pace(), was, zoomed);
  my.heat = Math.min(1, was + GUNS[gun].gap / 900);
  my.hot = now;
  const from = sim.eye(man);
  const way = sim.aim(my.yaw + ox, my.pitch + oy);
  let far = sim.ray(from, way);
  let hit = false;
  for (const p of my.seen) {
    if (!p?.alive || mate(p.i)) continue;
    const h = sim.body(from, way, p);
    if (h && h.t < far) [far, hit] = [h.t, true];
  }
  my.send(`f${my.n},${zoomed ? 1 : 0},${place()},${Math.round(my.step * 10)}`);
  my.sent = now;
  my.w3?.shoot(now, from.map((v, k) => v + way[k] * far), hit, zoomed);
  sound(gun);
  // Silkinish: moʻljal tepaga koʻtariladi, keyin sekin qaytadi.
  const { kick } = GUNS[gun];
  my.up += kick * (0.7 + was * 0.8);
  my.yaw += (Math.random() - 0.5) * kick * (0.6 + was);
  my.flash = now;
  if (gun === 'awp') my.zoom = 0;
}
const place = () => [my.man.x * 100, my.man.y * 100, my.man.z * 100, arc(my.yaw) * 1000, my.pitch * 1000].map(Math.round).join();
// Nishonda kim bor: avtomatik otish va moʻljal yordami uchun.
function target() {
  const from = sim.eye(my.man);
  const way = sim.aim(my.yaw, my.pitch);
  const wall = sim.ray(from, way);
  let [on, near] = [null, null];
  for (const p of my.seen) {
    if (!p?.alive || mate(p.i)) continue;
    const h = sim.body(from, way, p, 0.02);
    if (h && h.t < wall) on = p;
    const [yaw, pitch] = sim.look(p.x - from[0], p.y + 1.2 - from[1], p.z - from[2]);
    const off = [arc(yaw - my.yaw), pitch - my.pitch];
    const size = Math.hypot(...off);
    if (size < 0.16 && (!near || size < near.size) && sim.clear(from, [p.x, p.y + 1.25, p.z])) near = { size, off, far: Math.hypot(p.x - from[0], p.z - from[2]) };
  }
  return { on, near };
}

// ---------- Har kadr ----------
function move(now, dt) {
  const { g, man } = my;
  const busy = my.using || g.use > 0;
  let [x, y] = my.stick;
  if (my.keys.size) {
    x = (my.keys.has('d') ? 1 : 0) - (my.keys.has('a') ? 1 : 0);
    y = (my.keys.has('s') ? 1 : 0) - (my.keys.has('w') ? 1 : 0);
  }
  const long = Math.hypot(x, y);
  if (busy && long > 0.35) stopUse();
  const on = live() && !my.using;
  const top = RUN * GUNS[gunOf(g)].run * (my.zoom ? 0.5 : 1);
  const k = long > 0.08 ? Math.min(1, long) / long : 0;
  const want = on ? [(x * Math.cos(my.yaw) + y * Math.sin(my.yaw)) * k * top, (-x * Math.sin(my.yaw) + y * Math.cos(my.yaw)) * k * top] : [0, 0];
  const grip = Math.min(1, dt * (man.air ? 2.5 : 13));
  my.v[0] += (want[0] - my.v[0]) * grip;
  my.v[1] += (want[1] - my.v[1]) * grip;
  const was = [man.x, man.z];
  if (on) sim.walk(man, my.v[0] * dt, my.v[1] * dt, dt, my.jump);
  else if (alive()) sim.walk(man, 0, 0, dt, false);
  my.jump = false;
  const far = Math.hypot(man.x - was[0], man.z - was[1]);
  my.speed += ((dt ? far / dt : 0) - my.speed) * Math.min(1, dt * 12);
  // Qadam tovushi
  if (!man.air) my.walked += far;
  if (my.walked > 2.1) {
    my.walked = 0;
    hear('step', 0.5);
  }
}
function steps(now) {
  for (const p of my.seen) {
    if (!p?.alive) continue;
    const s = (my.feet[p.i] ||= { x: p.x, z: p.z, far: 0 });
    const d = Math.hypot(p.x - s.x, p.z - s.z);
    s.far += d < 1 ? d : 0;
    [s.x, s.z] = [p.x, p.z];
    if (s.far < 2.2) continue;
    s.far = 0;
    from3('step', [p.x, p.y, p.z], mate(p.i) ? 0.4 : 1, 15);
  }
}
// Ovoz qayerdan kelayotganini bildiradi.
function from3(name, [x, , z], vol, reach) {
  const [dx, dz] = [x - my.cam[0], z - my.cam[2]];
  const far = Math.hypot(dx, dz);
  hear(name, vol * Math.max(0, 1 - far / reach) ** 1.3, far > 0.5 ? Math.sin(-arc(sim.look(dx, 0, dz)[0] - my.yaw)) : 0);
}

function draw(ctx, w, h, now, w3) {
  const { g } = my;
  const dt = Math.min(0.05, (now - my.last) / 1000);
  my.last = now;
  my.seen = others(now);
  move(now, dt);
  steps(now);
  // Silkinish qaytishi
  if (my.up) {
    const d = my.up * Math.min(1, dt * 22);
    my.pitch = clamp(my.pitch + d, -1.45, 1.45);
    my.up = my.up - d < 0.0004 ? 0 : my.up - d;
  }
  const { on, near } = live() ? target() : {};
  my.near = near;
  my.on = on;
  // Moʻljal yordami: yurganda yoki moʻljal olayotganda raqib tomonga sal tortadi.
  if (near && !my.mouse && (my.looking || my.speed > 1 || my.firing)) {
    const pull = Math.min(1, dt * (my.firing ? 3.2 : 1.7)) * (1 - near.size / 0.16);
    my.yaw += near.off[0] * pull;
    my.pitch += near.off[1] * pull * 0.6;
  }
  const gun = gunOf(g);
  const auto = my.auto && on && (gun !== 'awp' || my.zoom);
  if (auto && !my.held) my.held = now;
  if (!auto) my.held = 0;
  if ((my.firing && (GUNS[gun].auto || !my.fired)) || (auto && now - my.held > 90)) {
    shoot(now);
    my.fired = true;
  }
  if (live() && now - my.sent >= TICK) {
    const p = place();
    if (p !== my.told) {
      my.told = p;
      my.sent = now;
      my.send(`p${p}`);
    }
  }
  camera(now, dt);
  const portrait = h > w;
  const ask = my.zoom ? [0, 15, 7][my.zoom] * (portrait ? 1.7 : 1) : clamp((2 * Math.atan(Math.tan(0.62) / (w / h)) * 180) / Math.PI, 56, 80);
  my.fov += (ask - my.fov) * (still ? 1 : Math.min(1, dt * 18));
  if (w3) {
    // Yiqilganda sherigining koʻzi bilan qaraydi: uning gavdasi emas, quroli koʻrinadi.
    const pal = my.follow === null ? null : my.seen[my.follow];
    my.w3.show({
      now, eye: my.cam, yaw: my.look[0], pitch: my.look[1], fov: my.fov, team: g.side, gun: pal ? pal.gun : gun, men: pal ? my.seen.map((p) => (p === pal ? null : p)) : my.seen, walk: man0() || pal ? 0 : Math.min(1, my.speed / RUN), zoom: my.zoom > 0, dead: !alive() && !pal,
      load: g.load ? 1 - g.load / GUNS[gun].load + (now - my.at) / GUNS[gun].load : 0, bomb: g.bomb && { at: g.bomb.slice(0, 3).map((v) => v / 100), off: g.bomb[4], blink: my.blink > now },
    });
    w3.out.render(w3.scene, w3.camera);
  } else plain(ctx, w, h);
  beeps(now);
  over(ctx, w, h, now, w3);
}
const man0 = () => my.man.air;
function camera(now, dt) {
  const { g, man } = my;
  if (alive()) {
    my.cam = sim.eye(man);
    my.look = [my.yaw, my.pitch];
    my.follow = null;
    return;
  }
  // Yiqilganda avval oʻz joyiga tepadan, keyin sherigiga qaraydi.
  my.fell ||= now;
  const pal = now - my.fell > 2200 ? my.seen.find((p) => p?.alive && mate(p.i)) : null;
  my.follow = pal ? pal.i : null;
  if (pal) {
    const ease = Math.min(1, dt * 9);
    const at = sim.eye(pal);
    if (Math.hypot(at[0] - my.cam[0], at[2] - my.cam[2]) > 3) my.cam = at;
    my.cam = my.cam.map((v, k) => v + (at[k] - v) * ease);
    my.look = [my.look[0] + arc(pal.yaw - my.look[0]) * ease, my.look[1] + (pal.pitch - my.look[1]) * ease];
  } else {
    const k = Math.min(1, (now - my.fell) / 900);
    const way = [Math.sin(my.yaw), Math.cos(my.yaw)];
    const back = Math.min(2.6, sim.ray([man.x, man.y + 2.4, man.z], [way[0], 0, way[1]], 3) - 0.3) * k;
    my.cam = [man.x + way[0] * back, man.y + 1.6 + k * 1.3, man.z + way[1] * back];
    my.look = [my.yaw, my.pitch + (-0.75 - my.pitch) * k];
  }
}
function beeps(now) {
  const { bomb, clock: left } = my.g;
  if (!bomb || bomb[4] || my.g.phase !== 'run') return;
  const rest = left - (now - my.at);
  if (now < my.beep) return;
  my.beep = now + clamp(rest / 22, 130, 1100);
  my.blink = now + 90;
  from3('blip', bomb.map((v) => v / 100), 1, 34);
}

// ---------- 3D boʻlmasa: oddiy devorli koʻrinish ----------
function plain(ctx, w, h) {
  const [ex, ey, ez] = my.cam;
  const [yaw, pitch] = my.look;
  const unit = h / 2 / Math.tan((my.fov * Math.PI) / 360);
  const mid = h / 2 + Math.tan(pitch) * unit;
  const heaven = ctx.createLinearGradient(0, mid - h, 0, mid);
  heaven.addColorStop(0, '#4f97cf');
  heaven.addColorStop(1, '#f0e0bb');
  ctx.fillStyle = heaven;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#cfa871';
  ctx.fillRect(0, mid, w, h);
  const wide = 5;
  for (let sx = 0; sx < w; sx += wide) {
    const off = Math.atan((sx + wide / 2 - w / 2) / unit);
    const [dx, , dz] = sim.aim(yaw - off, 0);
    const cos = Math.cos(off);
    let low = h;
    let was = 0;
    for (let t = 0.1; t < 60 && low > 0; t += 0.06 + t * 0.012) {
      const high = sim.cell(ex + dx * t, ez + dz * t);
      if (high === was) continue;
      const y = mid - ((high - ey) / (t * cos)) * unit;
      if (high > was && y < low) {
        const tone = clamp(1.05 - t / 60 - (Math.abs(dx) > Math.abs(dz) ? 0.1 : 0), 0.4, 1);
        const c = high > 3 ? [214, 176, 126] : high > 1 ? [158, 112, 62] : [190, 155, 108];
        ctx.fillStyle = `rgb(${c.map((v) => Math.round(v * tone)).join()})`;
        ctx.fillRect(sx, y, wide + 1, low - y);
        low = Math.min(low, y);
      }
      was = high;
      if (high >= sim.WALL) break;
    }
  }
  const list = my.seen.filter(Boolean).sort((a, b) => Math.hypot(b.x - ex, b.z - ez) - Math.hypot(a.x - ex, a.z - ez));
  for (const p of list) {
    const [x, y, s] = spot([p.x, p.y, p.z], w, h);
    if (s <= 0 || !sim.clear(my.cam, [p.x, p.y + 1.5, p.z])) continue;
    const c = TEAM[side(p.i)];
    const u = s;
    ctx.fillStyle = c.coat;
    if (!p.alive) {
      ctx.fillRect(x - u * 0.8, y - u * 0.25, u * 1.6, u * 0.25);
      continue;
    }
    ctx.fillRect(x - u * 0.25, y - u * 1.48, u * 0.5, u * 0.7);
    ctx.fillStyle = c.pants;
    ctx.fillRect(x - u * 0.2, y - u * 0.8, u * 0.17, u * 0.8);
    ctx.fillRect(x + u * 0.03, y - u * 0.8, u * 0.17, u * 0.8);
    ctx.fillStyle = '#d9a67c';
    ctx.beginPath();
    ctx.arc(x, y - u * 1.64, u * 0.15, 0, 7);
    ctx.fill();
    ctx.fillStyle = c.head;
    ctx.beginPath();
    ctx.arc(x, y - u * 1.67, u * 0.16, Math.PI, 0);
    ctx.fill();
  }
}
// Sahnadagi joy -> ekran: [x, y, 1 metr necha piksel]
function spot([x, y, z], w, h) {
  const [dx, dy, dz] = [x - my.cam[0], y - my.cam[1], z - my.cam[2]];
  const [yaw, pitch] = my.look;
  const side1 = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const flat = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
  const deep = flat * Math.cos(pitch) + dy * Math.sin(pitch);
  const up = dy * Math.cos(pitch) - flat * Math.sin(pitch);
  const unit = h / 2 / Math.tan((my.fov * Math.PI) / 360) / deep;
  return [w / 2 + side1 * unit, h / 2 - up * unit, deep > 0.1 ? unit : 0];
}

// ---------- Ekrandagi belgilar ----------
function word(ctx, text, x, y, size, color = '#fff', align = 'center') {
  ctx.font = `900 ${size}px Nunito, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2.5, size * 0.17);
  ctx.strokeStyle = 'rgba(12, 14, 20, .8)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function over(ctx, w, h, now, w3) {
  const { g } = my;
  const u = Math.min(w, h);
  // Sheriklar ustida ismi
  for (const p of my.seen) {
    if (!p?.alive || !mate(p.i) || p.i === my.follow) continue;
    const [x, y, s] = spot([p.x, p.y + 2.05, p.z], w, h);
    if (!s) continue;
    ctx.globalAlpha = 0.9;
    word(ctx, [...my.ui.short(p.i)].slice(0, 12).join(''), x, y - 9, 11, '#b9ffc0');
    ctx.fillStyle = '#5fe070';
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 1);
    ctx.lineTo(x + 5, y - 1);
    ctx.lineTo(x, y + 5);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  goal(ctx, w, h);
  if (my.zoom && alive()) scope(ctx, w, h);
  else if (alive() && g.phase !== 'show') cross(ctx, w / 2, h / 2, now);
  // Tegdi belgisi
  const mark = my.mark && now - my.mark.at < 260 && my.mark;
  if (mark) {
    ctx.strokeStyle = mark.kill ? '#ff4a3d' : '#fff';
    ctx.lineWidth = mark.kill ? 3 : 2;
    ctx.globalAlpha = 1 - (now - mark.at) / 260;
    ctx.beginPath();
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      ctx.moveTo(w / 2 + a * 7, h / 2 + b * 7);
      ctx.lineTo(w / 2 + a * 15, h / 2 + b * 15);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Meni kim urdi: qizil yoy shu tomonda
  for (const q of my.hurts) {
    const k = 1 - (now - q.at) / 900;
    if (k <= 0) continue;
    const a = -arc(q.yaw - my.yaw) - Math.PI / 2;
    ctx.strokeStyle = `rgba(255, 50, 40, ${k * 0.9})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, u * 0.19, a - 0.35, a + 0.35);
    ctx.stroke();
  }
  const red = Math.max(alive() && g.hp <= 30 ? 0.28 : 0, my.hurts.length ? 0.5 * (1 - (now - my.hurts.at(-1).at) / 500) : 0);
  if (red > 0) {
    const v = ctx.createRadialGradient(w / 2, h / 2, u * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55);
    v.addColorStop(0, 'rgba(200, 20, 10, 0)');
    v.addColorStop(1, `rgba(200, 20, 10, ${red})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  }
  radar(ctx, w, h);
  banner(ctx, w, h, now, u);
  stickRing(ctx);
}
function cross(ctx, x, y, now) {
  const { g } = my;
  const gun = GUNS[gunOf(g)];
  if (gun.zoom) return;
  const heat = Math.max(0, my.heat - (now - my.hot) / 700);
  const gap = 4 + gun.wide * 330 * (1 + pace() * 2.2 + heat * 1.6);
  ctx.strokeStyle = 'rgba(0, 0, 0, .55)';
  for (const [wide, color] of [[4, 'rgba(0,0,0,.5)'], [2, my.on ? '#ff4a3d' : '#7dff8a']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.moveTo(x + a * gap, y + b * gap);
      ctx.lineTo(x + a * (gap + 8), y + b * (gap + 8));
    }
    ctx.stroke();
  }
  ctx.fillStyle = my.on ? '#ff4a3d' : '#7dff8a';
  ctx.fillRect(x - 1, y - 1, 2, 2);
}
function scope(ctx, w, h) {
  const r = Math.min(w, h) * 0.46;
  ctx.fillStyle = '#05070a';
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.arc(w / 2, h / 2, r, 0, 7, true);
  ctx.fill();
  ctx.strokeStyle = '#05070a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - r, h / 2);
  ctx.lineTo(w / 2 + r, h / 2);
  ctx.moveTo(w / 2, h / 2 - r);
  ctx.lineTo(w / 2, h / 2 + r);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1]]) {
    ctx.moveTo(w / 2 + a * r * 0.45, h / 2 + b * r * 0.45);
    ctx.lineTo(w / 2 + a * r, h / 2 + b * r);
  }
  ctx.stroke();
  ctx.fillStyle = my.on ? '#ff3020' : '#05070a';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, my.on ? 3 : 2, 0, 7);
  ctx.fill();
}
// Qayerga borish kerak: A, B yoki bomba ustida belgi.
function goal(ctx, w, h) {
  const { g } = my;
  if (g.phase === 'show' || !alive()) return;
  const list = g.bomb ? (g.bomb[4] ? [] : [['💣', g.bomb.slice(0, 3).map((v, k) => v / 100 + (k === 1 ? 1.3 : 0))]]) : sim.SITES.map((s) => [s.name, [s.x, 3, s.z]]);
  for (const [name, at] of list) {
    const [x, y, s] = spot(at, w, h);
    if (!s || x < 14 || x > w - 14 || y < 60 || y > h - 60) continue;
    const far = Math.round(Math.hypot(at[0] - my.cam[0], at[2] - my.cam[2]));
    if (far < 4) continue;
    ctx.globalAlpha = Math.abs(x - w / 2) < 46 && Math.abs(y - h / 2) < 46 ? 0.25 : 0.85;
    ctx.fillStyle = name === '💣' ? '#b3261ecc' : '#e0a021d9';
    ctx.beginPath();
    ctx.roundRect(x - 12, y - 12, 24, 24, 7);
    ctx.fill();
    word(ctx, name, x, y + 1, 15);
    word(ctx, `${far} m`, x, y + 21, 10);
    ctx.globalAlpha = 1;
  }
}
let plan = null;
function radar(ctx) {
  const { x0, y0, s } = my.room;
  if (!plan) {
    plan = document.createElement('canvas');
    [plan.width, plan.height] = [sim.NX * 3, sim.NZ * 3];
    const c = plan.getContext('2d');
    for (let z = 0; z < sim.NZ; z++) for (let x = 0; x < sim.NX; x++) {
      const v = sim.high[z * sim.NX + x];
      c.fillStyle = v > 3 ? 'rgba(20, 22, 28, .82)' : v > 0.95 ? '#8a6a42' : v ? '#c9ad7c' : '#b59a6ccc';
      c.fillRect(x * 3, z * 3, 3, 3);
    }
    c.font = '900 44px Nunito, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff6';
    for (const t of sim.SITES) c.fillText(t.name, t.x * 6, t.z * 6);
  }
  // Oʻz tomonim doim pastda tursin.
  const { g } = my;
  const turn = g.side === sim.BLUE;
  const [w, h] = [sim.W * s, sim.D * s];
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.translate(x0 + w / 2, y0 + h / 2);
  if (turn) ctx.rotate(Math.PI);
  ctx.translate(-w / 2, -h / 2);
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 7);
  ctx.clip();
  ctx.drawImage(plan, 0, 0, w, h);
  ctx.globalAlpha = 1;
  const dot = (x, z, color, yaw, r = 2.9) => {
    ctx.fillStyle = color;
    if (yaw !== null) {
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(x * s, z * s);
      for (const d of [-0.45, 0.45]) ctx.lineTo((x - Math.sin(yaw + d) * 5.5) * s, (z - Math.cos(yaw + d) * 5.5) * s);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = '#0009';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x * s, z * s, r, 0, 7);
    ctx.fill();
    ctx.stroke();
  };
  for (const p of my.seen) if (p?.alive) dot(p.x, p.z, side(p.i) === sim.RED ? '#ff4a36' : '#45b0ff', mate(p.i) ? p.yaw : null);
  if (g.bomb && !g.bomb[4]) dot(g.bomb[0] / 100, g.bomb[2] / 100, my.blink > performance.now() ? '#fff' : '#ff9d1e', null, 3.4);
  if (alive()) dot(my.man.x, my.man.z, '#7dff8a', my.yaw, 3.2);
  ctx.restore();
}
function banner(ctx, w, h, now, u) {
  const { g } = my;
  const size = clamp(u * 0.062, 19, 32);
  const top = h * 0.3;
  if (g.status !== 'active') return;
  if (g.phase === 'buy') {
    const s = Math.ceil(Math.max(0, g.clock - (now - my.at)) / 1000);
    if (my.shop.hidden) {
      word(ctx, g.swap ? '🔄 Tomonlar almashdi!' : `${g.q + 1}-raund`, w / 2, top, size);
      word(ctx, g.side === sim.RED ? '💣 A yoki B ga bomba qoʻying' : '🛡 A va B ni himoya qiling', w / 2, top + size * 1.25, size * 0.66, g.side === sim.RED ? '#ffb09a' : '#a8dcff');
      word(ctx, String(s), w / 2, top + size * 2.9, size * 1.5, '#ffe14d');
    }
  } else if (g.phase === 'show' && g.won) {
    word(ctx, g.won.mine ? 'RAUND SIZNIKI!' : 'RAQIB YUTDI', w / 2, top, size * 1.25, g.won.mine ? '#7dff8a' : '#ff8a7a');
    word(ctx, WHY[g.won.why], w / 2, top + size * 1.4, size * 0.66);
  } else if (!alive()) {
    word(ctx, my.killer ? `${my.killer} sizni yiqitdi` : 'Siz yiqildingiz', w / 2, h * 0.2, size * 0.72, '#ffb0a5');
    if (my.follow !== null) word(ctx, `👁 ${my.ui.short(my.follow)}`, w / 2, h * 0.2 + size, size * 0.6, '#b9ffc0');
  } else if (g.bomb && !g.bomb[4] && now - my.planted < 2600) {
    word(ctx, `💣 Bomba ${sim.SITES[g.bomb[3]].name} da!`, w / 2, top, size, '#ffd24d');
    word(ctx, g.side === sim.BLUE ? 'Borib zararsizlantiring' : 'Uni qoʻriqlang', w / 2, top + size * 1.2, size * 0.66);
  } else if (!my.moved && g.q === 0 && g.phase === 'run') {
    word(ctx, '👈 Chapda yuring', w * 0.24, h * 0.55, size * 0.6);
    word(ctx, 'Oʻngda qarang 👉', w * 0.72, h * 0.36, size * 0.6);
  }
}
function stickRing(ctx) {
  const s = my.touch;
  const [x, y] = s ? s.from : my.room.stick;
  if (!x || my.mouse || !alive() || my.g.status !== 'active') return;
  ctx.globalAlpha = s ? 0.9 : 0.4;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(10, 14, 20, .28)';
  ctx.beginPath();
  ctx.arc(x, y, REACH + 8, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, .8)';
  ctx.beginPath();
  ctx.arc(x + my.stick[0] * REACH, y + my.stick[1] * REACH, 21, 0, 7);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// ---------- Barmoq ----------
const REACH = 46;
// Ekran yotqizilganda barmoq joyi ham buriladi.
const local = (e) => (my.lying ? [e.clientY, innerWidth - e.clientX] : [e.clientX - my.left, e.clientY - my.top0]);
function turn(dx, dy) {
  let k = 0.0062 * (my.zoom ? [0, 0.28, 0.14][my.zoom] : 1);
  if (my.near && !my.mouse) k *= 0.62;
  if (my.mouse) k *= 0.42;
  my.yaw -= dx * k;
  my.pitch = clamp(my.pitch - dy * k, -1.45, 1.45);
  my.up = Math.max(0, my.up);
}
function drag(el, start, end) {
  let id = null;
  let at = null;
  el.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    e.preventDefault();
    id = e.pointerId;
    at = local(e);
    el.setPointerCapture?.(id);
    my.looking = true;
    start?.(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const now = local(e);
    turn(now[0] - at[0], now[1] - at[1]);
    at = now;
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(name, (e) => {
    if (e.pointerId !== id) return;
    id = null;
    my.looking = false;
    end?.();
  });
}
function touch(el) {
  const looks = new Map();
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    my.mouse = e.pointerType === 'mouse';
    if (my.mouse) {
      if (e.button === 2) return zoomIn();
      if (document.pointerLockElement === el) return trigger(true);
      el.requestPointerLock?.();
      my.grab = local(e);
      return trigger(true);
    }
    const [x, y] = local(e);
    if (!my.touch && x < el.clientWidth * 0.44 && y > el.clientHeight * 0.3) {
      my.touch = { id: e.pointerId, from: [clamp(x, REACH + 14, 1e4), clamp(y, 0, el.clientHeight - REACH - 14)] };
      my.stick = [0, 0];
      my.moved = true;
    } else {
      looks.set(e.pointerId, [x, y]);
      my.looking = true;
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      if (document.pointerLockElement === el) turn(e.movementX, e.movementY);
      else if (my.grab && e.buttons) {
        const now = local(e);
        turn((now[0] - my.grab[0]) * 2, (now[1] - my.grab[1]) * 2);
        my.grab = now;
      }
      return;
    }
    const [x, y] = local(e);
    if (my.touch?.id === e.pointerId) {
      const [dx, dy] = [x - my.touch.from[0], y - my.touch.from[1]];
      const k = Math.min(1, REACH / (Math.hypot(dx, dy) || 1)) / REACH;
      my.stick = [dx * k, dy * k];
    } else if (looks.has(e.pointerId)) {
      const was = looks.get(e.pointerId);
      turn(x - was[0], y - was[1]);
      looks.set(e.pointerId, [x, y]);
    }
  });
  const up = (e) => {
    if (e.pointerType === 'mouse') return trigger(false);
    if (my.touch?.id === e.pointerId) {
      my.touch = null;
      my.stick = [0, 0];
    }
    looks.delete(e.pointerId);
    my.looking = looks.size > 0;
  };
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(name, up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
function trigger(on) {
  if (on && !my.firing) my.fired = false;
  my.firing = on;
}
function zoomIn() {
  if (!GUNS[gunOf(my.g)].zoom || !live() || my.g.load) return;
  my.zoom = (my.zoom + 1) % 3;
  sound('dry');
}
const jump = () => {
  if (!my.man.air) my.jump = true;
};
function use() {
  if (my.using || my.g.use) return stopUse();
  if (!my.g.job) return;
  my.using = true;
  my.send('u1');
  buzz('pop');
}
function stopUse() {
  my.using = false;
  my.send('u0');
}
const swap = (to = my.g.hand ? 0 : 1) => {
  if (!my.g.guns[1] || to === my.g.hand) return;
  my.zoom = 0;
  my.ready = performance.now() + 350;
  sound('clip');
  my.send(`g${to}`);
};
const load = () => {
  if (my.g.load || ammo() >= GUNS[gunOf(my.g)].mag || !live()) return;
  my.zoom = 0;
  my.send('r');
};
const KEYS = { ц: 'w', ф: 'a', ы: 's', в: 'd', arrowup: 'w', arrowleft: 'a', arrowdown: 's', arrowright: 'd' };
function keyboard(el) {
  const on = (down) => (e) => {
    if (!el.isConnected || document.querySelector('dialog[open]') || my.g.status !== 'active') return;
    const k = KEYS[e.key.toLowerCase()] || (e.code.startsWith('Key') ? e.code.slice(3).toLowerCase() : e.key.toLowerCase());
    if ('wasd'.includes(k) && k.length === 1) {
      my.keys[down ? 'add' : 'delete'](k);
      my.moved = true;
    } else if (!down) {
      if (k === 'f') trigger(false);
      return;
    } else if (e.repeat) return void (k === ' ' && e.preventDefault());
    else if (k === ' ') jump();
    else if (k === 'r') load();
    else if (k === 'e') use();
    else if (k === 'f') trigger(true);
    else if (k === 'b') shopping();
    else if (k === 'z') zoomIn();
    else if (k === '1' || k === '2') swap(k === '1' ? 1 : 0);
    else if (k === 'q') swap();
    else return;
    e.preventDefault();
  };
  addEventListener('keydown', on(true));
  addEventListener('keyup', on(false));
  const free = () => {
    if (!my) return;
    my.keys.clear();
    trigger(false);
    my.touch = null;
    my.stick = [0, 0];
  };
  addEventListener('blur', free);
  document.addEventListener('visibilitychange', free);
}

// ---------- Tugmalar ----------
const svg = (d, more = '') => `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/>${more}</svg>`;
const ART = {
  fire: svg('M12 2v4M12 18v4M2 12h4M18 12h4', '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'),
  jump: svg('M12 20V6M5.5 12.5 12 6l6.5 6.5M5 21h14'), load: svg('M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5'),
  zoom: svg('m15.5 15.5 5 5M10 7v6M7 10h6', '<circle cx="10" cy="10" r="7"/>'), swap: svg('M4 8h14l-3.5-3.5M20 16H6l3.5 3.5'), cart: svg('M3 4h2.5l2.2 11h10l2-7.5H7', '<circle cx="9" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/>'),
};
function pad(cls, art, label, on) {
  const b = make('button', `kt ${cls}`, art);
  b.type = 'button';
  b.ariaLabel = label;
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  if (on) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      on();
    });
    b.onclick = (e) => e.detail === 0 && on();
  }
  return b;
}
function build(g, ui) {
  my = {
    id: g.id, g, ui, send: (x) => ui.send(x), top: make('div'), man: { x: 0, y: 0, z: 0, vy: 0, air: false }, yaw: 0, pitch: 0, fix: -1, v: [0, 0], speed: 0, walked: 0, feet: {}, stick: [0, 0], touch: null, keys: new Set(),
    n: g.ack, heat: 0, hot: 0, up: 0, ready: 0, sent: 0, told: '', snaps: [], late: null, step: g.step, seen: [], cam: [0, 1.6, 0], look: [0, 0], fov: 70, zoom: 0, last: performance.now(), at: performance.now(), known: g.events.at(-1)?.[0] || 0,
    auto: store('oyin-avtootish') !== '0', hurts: [], feed: [], planted: -1e9, beep: 0, blink: 0, flash: 0, follow: null, room: { x0: 8, y0: 60, s: 1.6, stick: [90, 300] }, left: 0, top0: 0, w3: null, wide: false, lying: false, key: '',
  };
  const teams = g.seats.map((_, i) => (i % 2 === g.me % 2 ? g.side : 1 - g.side));
  my.el = stage3('field-kontra', 'Kontra maydoni', 0.62, draw, (w3) => {
    my.w3 = arena(w3, sim, teams);
    my.w3.teams = teams.join();
  }, { fov: 70, area: 30, soft: 2048, people: true, sharp: 2, most: 1.5, keep: true });
  touch(my.el);
  keyboard(my.el);
  const hud = (my.hud = make('div', 'kt-hud'));
  my.score = make('div', 'kt-score');
  my.life = make('div', 'kt-life');
  my.clip = make('div', 'kt-clip');
  my.list = make('div', 'kt-feed');
  my.fire = pad('fire', ART.fire, 'Otish');
  drag(my.fire, () => trigger(true), () => trigger(false));
  my.fire2 = pad('fire2', ART.fire, 'Otish', null);
  drag(my.fire2, () => trigger(true), () => trigger(false));
  my.hop = pad('jump', ART.jump, 'Sakrash');
  drag(my.hop, jump);
  my.reload = pad('load', ART.load, 'Oʻqlash', load);
  my.scope = pad('zoom', ART.zoom, 'Yaqinlashtirish', zoomIn);
  my.change = pad('swap', ART.swap, 'Qurolni almashtirish', () => swap());
  my.act = pad('use', '<b></b><i></i>', 'Bomba', use);
  my.cart = pad('cart', ART.cart, 'Qurol sotib olish', shopping);
  my.shop = make('div', 'kt-shop');
  my.shop.hidden = true;
  my.shop.onpointerdown = (e) => e.stopPropagation();
  hud.append(my.score, my.life, my.clip, my.list, my.fire2, my.scope, my.reload, my.change, my.hop, my.fire, my.act, my.cart, tools(), my.shop);
  my.el.box.append(hud);
}
function tools() {
  const box = make('div', 'kt-tools');
  const add = (html, label, click) => {
    const b = make('button', '', html);
    b.type = 'button';
    b.ariaLabel = label;
    b.onclick = () => click(b);
    box.append(b);
    return b;
  };
  add('✕', 'Stoldan chiqish', () => document.querySelector('#actions button:last-child')?.click());
  const voice = document.querySelector('#sound');
  add(voice?.textContent || '🔊', 'Ovoz', (b) => {
    voice.click();
    b.textContent = voice.textContent;
  });
  add('📱', 'Ekranni yotqizish', () => {
    my.flip = !my.flip;
    store('oyin-yotiq', my.flip ? '1' : '0');
    lay();
  }).classList.add('flip');
  const auto = add('', 'Avtomatik otish', () => {
    my.auto = !my.auto;
    store('oyin-avtootish', my.auto ? '1' : '0');
    mark();
  });
  const mark = () => {
    auto.innerHTML = `A<small>${my.auto ? 'ON' : 'OFF'}</small>`;
    auto.classList.toggle('on', my.auto);
    auto.ariaPressed = String(my.auto);
  };
  mark();
  add('😀', 'Stiker yuborish', () => page.toggle('emo'));
  my.flip = store('oyin-yotiq') === '1';
  return box;
}

// ---------- Doʻkon ----------
function shopping() {
  if (!my.g.shop) return;
  my.shop.hidden = !my.shop.hidden;
  my.shut = my.shop.hidden;
  stall();
}
function stall() {
  const { g } = my;
  if (my.shop.hidden) return;
  if (!g.shop) {
    my.shop.hidden = true;
    return;
  }
  const key = [g.cash, g.guns, g.vest > 0, g.side, g.ready, g.phase].join();
  if (my.shop.dataset.key === key) return;
  my.shop.dataset.key = key;
  const head = make('div', 'kt-shop-top', `<b>🛒 Qurol oling</b><span>$${g.cash}</span>`);
  const items = sim.SHOP(g.side).map((id) => {
    const have = id === 'zirh' ? g.vest >= 100 : g.guns.includes(id);
    const price = sim.priceOf(id);
    const b = make('button', `kt-item${have ? ' have' : ''}`, `<i>${ICON[id]}</i><b>${id === 'zirh' ? sim.VEST.name : GUNS[id].name}</b><small>${have ? '✓ Bor' : TIP[id]}</small><em>$${price}</em>`);
    b.type = 'button';
    b.disabled = have || g.cash < price;
    b.onclick = () => {
      sound('clip');
      buzz('pop');
      my.send(`b${id}`);
    };
    return b;
  });
  const go = make('button', 'kt-go', g.phase === 'buy' ? (g.ready ? '✅ Tayyor, boshqalar kutilyapti' : '▶ Tayyorman') : '▶ Davom etish');
  go.type = 'button';
  go.onclick = () => {
    my.shop.hidden = my.shut = true;
    if (my.g.phase === 'buy') my.send('k');
  };
  my.shop.replaceChildren(head, ...items, go);
}

// ---------- Butun ekran ----------
const page = document.body.classList;
const app = window.Telegram?.WebApp;
const phone = ['android', 'ios'].includes(app?.platform) && app.isVersionAtLeast?.('8.0');
function spread(on) {
  if (my.wide === on) return;
  my.wide = on;
  page.toggle('otish', on);
  page.remove('emo');
  try {
    if (on && phone && !app.isFullscreen) {
      my.grew = true;
      app.requestFullscreen();
    } else if (!on && my.grew) {
      my.grew = false;
      app.exitFullscreen();
    }
  } catch { /* eski Telegram: oyna ichida toʻliq boʻladi */ }
  if (!on) document.exitPointerLock?.();
  lay();
}
// Yotqizilgan koʻrinish: telefon aylanmasa ham, oʻyinning oʻzi buriladi.
function lay() {
  my.lying = my.wide && my.flip && innerHeight > innerWidth;
  page.toggle('yotiq', my.lying);
  measure();
}
function measure() {
  const box = my.el.getBoundingClientRect();
  [my.left, my.top0] = [box.left, box.top];
  const [w, h] = [my.el.clientWidth, my.el.clientHeight];
  const spotOf = (b) => {
    const r = b.getBoundingClientRect();
    return my.lying ? [r.top, innerWidth - r.right, r.height, r.width] : [r.left - box.left, r.top - box.top, r.width, r.height];
  };
  const [x, y, , tall] = spotOf(my.toolsBox ||= my.hud.querySelector('.kt-tools'));
  const s = clamp(Math.min(w, h) / 165, 1.5, 2.7);
  const flat = w > h;
  my.room = { x0: x, y0: y + tall + 8, s: flat ? Math.min(s, (h * 0.33) / sim.D) : s, stick: [flat ? Math.max(104, w * 0.13) : 84, h - (flat ? 92 : 118)] };
}
addEventListener('resize', () => my && lay());
document.querySelector('#reactions')?.addEventListener('click', () => page.remove('emo'));
addEventListener('pagehide', () => my?.grew && app.exitFullscreen());

// ---------- Yangi holat ----------
function news(g) {
  const now = performance.now();
  for (const e of g.events) {
    if (e[0] <= my.known) continue;
    my.known = e[0];
    const [, what, a, b, c, d] = e;
    if (what === 's') {
      const [, , i, gun, x, y, z, hit, fx, fz] = e;
      if (i === g.me) continue;
      const to = [x / 100, y / 100, z / 100];
      const man = g.men[i];
      const from = man ? [man[0] / 100, man[1] / 100 + 1.4, man[2] / 100] : [fx / 100, 1.4, fz / 100];
      from3(gun, from, 0.9, 62);
      if (man) my.w3?.other(now, i, from, to, hit);
      else my.w3?.mark(now, to, hit);
    } else if (what === 'h') {
      if (a === g.me) {
        my.mark = { at: now, kill: false };
        sound(d ? 'ding' : 'tink');
      }
      if (b === g.me) {
        const man = g.men[a];
        my.hurts = [...my.hurts.slice(-3), { at: now, yaw: man ? sim.look(man[0] / 100 - my.man.x, 0, man[2] / 100 - my.man.z)[0] : my.yaw }];
        hear('ouch', 0.9);
        buzz('hit');
      }
    } else if (what === 'k') {
      const head = d;
      if (a === g.me) {
        my.mark = { at: now + 1, kill: true };
        buzz('win');
      }
      if (b === g.me) {
        my.killer = a >= 0 ? my.ui.short(a) : null;
        my.zoom = 0;
        my.using = false;
        trigger(false);
      }
      feed(a, b, c, head);
    } else if (what === 'b') {
      my.planted = now;
      sound('check');
    } else if (what === 'd') sound('sparkle');
    else if (what === 'x' && g.bomb) {
      const at = g.bomb.map((v) => v / 100);
      my.w3?.boom(now, at);
      from3('boom', at, 1, 90);
      buzz('hit');
    }
  }
}
function feed(a, b, gun, head) {
  const row = make('div', a === my.g.me || b === my.g.me ? 'me' : '');
  const who = (i) => Object.assign(make('b', side(i) ? 'kok' : 'qizil'), { textContent: i === my.g.me ? 'Siz' : [...my.ui.short(i)].slice(0, 11).join('') });
  row.append(...(a >= 0 ? [who(a)] : []), make('i', '', `${ICON[gun]}${head ? '💥' : ''}`), who(b));
  my.list.append(row);
  while (my.list.children.length > 4) my.list.firstChild.remove();
  setTimeout(() => row.remove(), 5000);
}
const clockText = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
function hud(g) {
  const gun = gunOf(g);
  const left = Math.max(0, g.clock - (performance.now() - my.at));
  const men = (mine) => g.seats.map((s, i) => (mate(i) === mine ? `<i class="${s.alive ? '' : 'off'}"></i>` : '')).join('');
  const red = g.side === sim.RED;
  const set = (el, html) => el.innerHTML !== html && el.dataset.h !== html && ((el.dataset.h = html), (el.innerHTML = html));
  set(my.score, `<span class="${red ? 'qizil' : 'kok'}">${men(true)}<b>${g.rounds[0]}</b></span><em class="${g.bomb && !g.bomb[4] ? 'hot' : ''}">${g.bomb && !g.bomb[4] ? '💣' : clockText(left + 500)}</em><span class="${red ? 'kok' : 'qizil'}"><b>${g.rounds[1]}</b>${men(false)}</span>`);
  set(my.life, `<span class="${g.hp <= 30 ? 'low' : ''}">❤️ <b>${g.hp}</b></span>${g.vest ? `<span>🛡 <b>${g.vest}</b></span>` : ''}<span class="cash">$${g.cash}</span>`);
  set(my.clip, `<b>${g.load ? '…' : ammo()}</b><small>/ ${GUNS[gun].mag}</small><span>${GUNS[gun].name}</span>`);
  my.hud.classList.toggle('dead', !alive());
  my.scope.hidden = !GUNS[gun].zoom;
  my.change.hidden = !g.guns[1];
  my.cart.hidden = !g.shop || !my.shop.hidden;
  const job = g.job && alive() ? g.job : null;
  my.act.hidden = !job;
  if (job) {
    const text = g.use || my.using ? 'Qimirlamang...' : job === 'plant' ? '💣 Bomba qoʻyish' : '✂️ Zararsizlantirish';
    if (my.act.firstChild.textContent !== text) my.act.firstChild.textContent = text;
    my.act.lastChild.style.width = `${Math.round(g.use * 100)}%`;
  }
}
function seats(g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  my.top.className = `seats n${g.size}`;
  my.top.replaceChildren(...list.map((i) => ui.seat(i, {
    role: done && g.seats[i].place === 1 ? '🏆' : '', on: false,
    body: make('span', 'score', `<b><i class="snake-dot" style="background:${TEAM[side(i)].dot}"></i>🎯 ${g.seats[i].score}</b><small>💀 ${g.seats[i].deaths}</small>`),
  })));
}
export function frame(g, ui) {
  const fresh = my.g !== g || my.fix < 0;
  const was = my.g;
  my.g = g;
  my.ui = ui;
  if (fresh) {
    my.at = performance.now() - ui.age();
    my.n = Math.max(my.n, g.ack);
    keep(g);
    // Server joyimga qaytardi yoki yangi raund.
    if (g.fix[0] !== my.fix) {
      const first = my.fix < 0 || was.q !== g.q;
      my.fix = g.fix[0];
      Object.assign(my.man, { x: g.fix[1], y: g.fix[2], z: g.fix[3], vy: 0 });
      my.v = [0, 0];
      if (first || g.phase === 'buy') {
        my.yaw = g.fix[4];
        my.pitch = my.up = 0;
        my.shut = false;
      }
    }
    if (g.hand !== was.hand || gunOf(g) !== gunOf(was)) my.zoom = 0;
    if (g.load && !was.load) sound('clip');
    if (!g.load && was.load && alive()) sound('clip');
    if (my.using && !g.use && !g.job) my.using = false;
    if (was.use && !g.use) my.using = false;
    if (g.phase === 'buy') {
      my.fell = 0;
      my.using = false;
      my.killer = null;
      if (was.phase !== 'buy') {
        my.w3?.fresh();
        my.snaps = my.snaps.slice(-1);
      }
      if (!my.shut && g.shop && my.shop.hidden && g.cash >= 700 && g.status === 'active') my.shop.hidden = false;
    } else if (was.phase === 'buy') {
      my.shop.hidden = true;
      sound('go');
    }
    news(g);
  }
  const key = g.status + g.side + g.seats.map((s) => [s.score, s.deaths, s.place]).join();
  if (my.key !== key) {
    my.key = key;
    seats(g, ui);
  }
  if (g.status === 'active') spread(true);
  else if (my.wide) setTimeout((mine) => my === mine && my.g.status !== 'active' && spread(false), 1900, my);
  hud(g);
  stall();
  if (my.wide && performance.now() - (my.sized || 0) > 800) {
    my.sized = performance.now();
    measure();
  }
  my.el.run();
}
export const rejoined = () => {
  my.snaps = [];
  my.late = null;
};
export function render(root, g, ui) {
  if (my?.id !== g.id) build(g, ui);
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box);
  frame(g, ui);
}
