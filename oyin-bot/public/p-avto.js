// "Mashina poygasi" ekrani. Poygani server yuritadi, telefon esa kechikish sezilmasligi uchun
// server hali ko'rmagan harakatlarini shu yerning o'zida oldindan hisoblab chizadi.
import { make } from './table.js';
import { sound, buzz, engine, stands, shout as cheer } from './fx.js';
import { still } from './canvas.js';
import { stage3 } from './hajm.js';
import { race } from './trassa.js';
import { controls } from './rul.js';
import './avto-sim.js';

const sim = globalThis.avtoSim;
const { LONG, LAP, LAPS, TICK, DRIFT, AIR, TANK } = sim;
export const quiet = true;
const PAINT = [['#ff4d5e', '#a81c33'], ['#2fa8ff', '#1257a0'], ['#ffc531', '#b57a00'], ['#3ad17d', '#14794a'], ['#a86bff', '#5a2aa8'], ['#f2f4ff', '#6b7290']];
// O'yinchilardan ortgan joylardagi haydovchilar: ular robot ekani yozib qo'yiladi.
const CREW = ['🤖 Chaqmoq', '🤖 Boʻron', '🤖 Burgut', '🤖 Lochin'];
const called = (i) => (i < my.g.size ? my.ui.short(i) : CREW[i - my.g.size]);
const [NEAR, HERE] = [11, 4.6]; // kamera va mashinam orasi
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (was.phase === 'ready' && g.phase === 'run') {
    sound('go');
    cheer('ura', 0.75);
  }
}

const running = (g) => g.phase === 'run' && g.status === 'active';
function lead() {
  return Math.max(my.car.z, ...my.g.cars.slice(0, my.g.size).map((c, i) => (i === my.g.me ? 0 : c[0])));
}
// Boshqa mashinalar shu paytda qayerda: server xabaridan age soniya o'tgan.
const rivals = (age) => my.g.cars.map(([z, x, v]) => [z + v * Math.min(0.6, Math.max(0, age)), x, v]).filter((_, i) => i !== my.g.me);
function roll(car, to, uses, ms, age, pedal) {
  sim.step(car, my.road, to, uses, ms, sim.chase(car.z, lead()), rivals(age), pedal);
}
// Server holatidan boshlab, u hali ko'rmagan harakatlarimni qayta yurgizadi.
function sync(g) {
  my.car = { ...g.car };
  my.wait = my.wait.filter((p) => p.n > g.ack).slice(-14);
  if (running(g)) my.wait.forEach((p, k) => roll(my.car, p.to, p.uses, TICK, (k * TICK) / 1000, p.pedal));
}
function feel() {
  const c = my.car;
  if (c.k < my.felt.k - 2) my.felt = { ...c }; // server orqaga qaytardi
  if (c.gift < my.felt.gift || c.taps < my.felt.taps) my.felt = { ...my.felt, gift: c.gift, taps: c.taps };
  if (c.hits > my.felt.hits) {
    sound('hit');
    buzz('hit');
    my.hurt = performance.now();
  }
  if (c.taps > my.felt.taps) {
    sound('take');
    buzz('hit');
    my.hurt = performance.now() - 90;
  }
  if (c.tank > my.felt.tank) sound('coin');
  if (c.gift > my.felt.gift) {
    sound('nitro');
    buzz('pop');
    shout(c.z < 60 ? '⚡️ Zoʻr start!' : '⚡️ Tekin turbo!', '#ffe14d');
  }
  if (c.air > my.felt.air + 0.3) {
    sound('pop');
    shout('🛫 Uchdik!', '#8ff3ff');
  }
  if (c.skid > 0.2 && my.felt.skid <= 0.2) sound('skid');
  if (c.tow > 0.7 && my.felt.tow <= 0.7 && ++my.tows < 3) shout('💨 Raqib izida: tezlik +', '#b8ffd0');
  const lap = Math.floor(c.z / LAP);
  if (lap > Math.floor(my.felt.z / LAP) && lap < LAPS) {
    sound('check');
    cheer('ura', 0.6);
    shout(lap === LAPS - 1 ? '🏁 OXIRGI AYLANA!' : `${lap + 1}-aylana`, lap === LAPS - 1 ? '#ff6f91' : '#ffffff', 1.25);
  }
  if (my.felt.z < LONG && c.z >= LONG) cheer('ura', 1);
  // Uzatma almashganda "pq" etadi va trubadan alanga chiqadi.
  const gear = Math.min(4, Math.floor((c.v / 98) * 5));
  if (gear > my.gear && c.z < LONG) {
    sound('gear');
    my.shift = performance.now();
  }
  my.gear = gear;
  if (Math.abs(c.x) > 1.05 && c.v > 12 && performance.now() - my.rub > 140) {
    sound('scrape');
    if (performance.now() - my.rub > 900) buzz('pop');
    my.rub = performance.now();
  }
  my.felt = { ...c };
}
// Ekran o'rtasida bir zum turadigan xabar.
function shout(text, color, size = 1) {
  my.cry = { text, color, size, at: performance.now() };
}
// Raqib mashinasidan o'tib ketish yoki orqada qolish.
function overtake(live) {
  if (!running(my.g) || live.z >= LONG) return;
  my.g.cars.forEach((c, i) => {
    if (i === my.g.me) return;
    const gap = live.z - (my.foes[i]?.[0] ?? c[0]);
    const was = my.side[i];
    if (Math.abs(gap) < 4.5) return;
    my.side[i] = gap > 0;
    if (was === undefined || was === gap > 0 || my.g.t < 3000) return;
    if (gap > 0) sound('pass');
    // Robotlar bilan almashinuv tez-tez bo'ladi: xabarlar ekranni to'ldirmasin.
    const human = i < my.g.size;
    if (performance.now() - (my.cry?.at || 0) < (human ? 1300 : 4000) || (!human && gap < 0)) return;
    if (gap > 0) {
      sound('coin');
      shout(`😎 ${called(i)} ortda!`, '#7dffb0');
    } else shout(`${called(i)} oʻtib ketdi!`, '#ff9aa8', 0.85);
  });
}
function advance(now) {
  const { g } = my;
  if (g.status !== 'active') return;
  if (now - my.last > 500) my.last = now - TICK; // ilova orqa fonda turgan
  while (now - my.last >= TICK) {
    my.last += TICK;
    const { drive } = my;
    drive.tick();
    // Tugma va rulda mashina turgan joyidan buriladi, barmoqda esa barmoq tagiga boradi.
    if (drive.mode !== 'barmoq') my.aim = Math.max(-1.08, Math.min(1.08, my.car.x + drive.turn * 0.082)); // temir to'siqqa suyanadi, ichiga kirmaydi
    else if (my.push) my.aim = Math.max(-1.3, Math.min(1.3, my.aim + my.push * 0.09));
    const to = Math.round(my.aim * 100) / 100;
    my.wait.push({ n: ++my.n, to, uses: my.uses, pedal: drive.pedal });
    if (my.wait.length > 40) my.wait.shift();
    my.ui.send(`${my.n},${Math.round(to * 100)},${my.uses},${drive.pedal}`);
    if (g.phase === 'run') roll(my.car, to, my.uses, TICK, (my.last - TICK - my.at) / 1000, drive.pedal);
    feel();
  }
}

// Orqadan ko'ringan mashina. x, y - g'ildirak osti markazi, s - eni.
function auto(ctx, x, y, s, [light, dark], lean, fire, now) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  const box = (a, b, w, h, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(a, b, w, h, r);
    ctx.fill();
  };
  ctx.fillStyle = 'rgba(0, 0, 0, .32)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 58, 8, 0, 0, 7);
  ctx.fill();
  if (fire) {
    for (const k of [-24, 24]) {
      const long = 20 + (still ? 0 : Math.sin(now / 28 + k) * 7);
      for (const [r, color] of [[11, '#ff7a1f'], [6, '#fff2a8']]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(k, -6 + long * 0.35, r, long * (r / 11), 0, 0, 7);
        ctx.fill();
      }
    }
  }
  ctx.rotate(lean * 0.09);
  box(-48, -26, 20, 27, 6, '#1b1b26');
  box(28, -26, 20, 27, 6, '#1b1b26');
  box(-46, -41, 92, 31, 12, dark);
  box(-46, -45, 92, 26, 12, light);
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(-36, -42);
  ctx.quadraticCurveTo(-28 + lean * 5, -72, -18 + lean * 6, -72);
  ctx.lineTo(18 + lean * 6, -72);
  ctx.quadraticCurveTo(28 + lean * 5, -72, 36, -42);
  ctx.fill();
  ctx.fillStyle = '#17304f';
  ctx.beginPath();
  ctx.moveTo(-27, -45);
  ctx.lineTo(-17 + lean * 5, -66);
  ctx.lineTo(17 + lean * 5, -66);
  ctx.lineTo(27, -45);
  ctx.fill();
  ctx.fillStyle = '#ffffff30';
  ctx.beginPath();
  ctx.moveTo(-20, -48);
  ctx.lineTo(-13 + lean * 5, -64);
  ctx.lineTo(-4 + lean * 5, -64);
  ctx.lineTo(-10, -48);
  ctx.fill();
  box(-50, -55, 100, 7, 3, dark);
  for (const k of [-34, 29]) box(k, -50, 5, 10, 1, dark);
  for (const k of [-41, 23]) box(k, -37, 18, 9, 4, fire ? '#ff9a3d' : '#ff2438');
  box(-15, -34, 30, 11, 2, '#fff');
  box(-24, -17, 48, 7, 3, '#2a2a38');
  ctx.restore();
}
function thing(ctx, kind, x, y, u, now) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  if (kind === 'p') {
    ctx.fillStyle = '#1b2440cc';
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.3, 0.075, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#7fb6ffaa';
    ctx.beginPath();
    ctx.ellipse(-0.07, -0.015, 0.13, 0.025, 0, 0, 7);
    ctx.fill();
  } else if (kind === 's' || kind === 'r') {
    const jump = kind === 'r';
    ctx.fillStyle = jump ? '#ff9a1f' : '#00b7ff';
    ctx.beginPath();
    for (const p of jump ? [[-0.3, 0], [0.3, 0], [0.27, -0.24], [-0.27, -0.24]] : [[-0.3, 0.03], [0.3, 0.03], [0.24, -0.14], [-0.24, -0.14]]) ctx.lineTo(...p);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 0.035;
    for (const q of [0, 0.075]) {
      ctx.beginPath();
      ctx.moveTo(-0.13, -0.01 - q);
      ctx.lineTo(0, -0.08 - q);
      ctx.lineTo(0.13, -0.01 - q);
      ctx.stroke();
    }
  } else if (kind === 'k') {
    for (const k of [-0.17, 0.17]) {
      ctx.fillStyle = '#c84a08';
      ctx.fillRect(k - 0.13, -0.045, 0.26, 0.05);
      ctx.fillStyle = '#ff7a1f';
      ctx.beginPath();
      ctx.moveTo(k - 0.095, -0.04);
      ctx.lineTo(k - 0.02, -0.38);
      ctx.lineTo(k + 0.02, -0.38);
      ctx.lineTo(k + 0.095, -0.04);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(k - 0.068, -0.16);
      ctx.lineTo(k - 0.046, -0.26);
      ctx.lineTo(k + 0.046, -0.26);
      ctx.lineTo(k + 0.068, -0.16);
      ctx.fill();
    }
  } else {
    const up = -0.24 + (still ? 0 : Math.sin(now / 190) * 0.03);
    ctx.fillStyle = '#48f0ff55';
    ctx.beginPath();
    ctx.arc(0, up, 0.25, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#0c7fd6';
    ctx.beginPath();
    ctx.roundRect(-0.1, up - 0.16, 0.2, 0.34, 0.07);
    ctx.fill();
    ctx.fillStyle = '#d9f6ff';
    ctx.fillRect(-0.05, up - 0.22, 0.1, 0.07);
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.moveTo(0.035, up - 0.11);
    ctx.lineTo(-0.07, up + 0.03);
    ctx.lineTo(-0.005, up + 0.03);
    ctx.lineTo(-0.035, up + 0.13);
    ctx.lineTo(0.07, up - 0.02);
    ctx.lineTo(0.005, up - 0.02);
    ctx.fill();
  }
  ctx.restore();
}
// Yo'l chetidagi terak va gumbazli uylar.
function side(ctx, k, x, y, u) {
  if (k % 5 === 2) {
    ctx.fillStyle = '#e9d3a6';
    ctx.fillRect(x - u * 0.55, y - u * 0.9, u * 1.1, u * 0.9);
    ctx.fillStyle = '#c9ad78';
    ctx.fillRect(x - u * 0.17, y - u * 0.55, u * 0.34, u * 0.55);
    ctx.fillStyle = '#22a7bd';
    ctx.beginPath();
    ctx.arc(x, y - u * 0.9, u * 0.42, Math.PI, 0);
    ctx.fill();
    return;
  }
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x - u * 0.05, y - u * 0.4, u * 0.1, u * 0.4);
  ctx.fillStyle = k % 2 ? '#2f8f4e' : '#3aa65b';
  ctx.beginPath();
  ctx.ellipse(x, y - u * 1.05, u * 0.26, u * 0.8, 0, 0, 7);
  ctx.fill();
}

const FAR = 190;
function draw(ctx, w, h, now, w3) {
  const { g } = my;
  advance(now);
  const dt = Math.min(0.1, (now - my.drawn) / 1000 || 0);
  my.drawn = now;
  const live = { ...my.car };
  if (running(g)) roll(live, my.aim, my.uses, Math.min(TICK, Math.max(1, now - my.last)), (my.last - my.at) / 1000, my.drive.pedal);
  // Server tuzatishi sakrab ko'rinmasin: farq asta yo'qoladi.
  if (my.fix) {
    const [dz, dx] = [my.seen[0] - live.z, my.seen[1] - live.x];
    my.err = Math.abs(dz) > 60 ? [0, 0] : [dz, dx];
    my.fix = false;
  }
  my.err = my.err.map((v) => v * Math.exp(-dt * 9));
  const [z0, x0] = [live.z + my.err[0], live.x + my.err[1]];
  my.lean += ((x0 - (my.seen?.[1] ?? x0)) / Math.max(dt, 0.008) - my.lean) * Math.min(1, dt * 9);
  my.seen = [z0, x0];

  overtake(live);
  if (g.status === 'active' && g.phase === 'run' && live.v > 3) engine(Math.min(1, live.v / 98), live.boost > 0 ? 1 : 0);
  else if (g.status === 'active' && g.phase === 'ready') engine(0.1 + Math.abs(Math.sin(now / 330)) * 0.12);

  // Tribunaga yaqinlashganda olomon ovozi kuchayadi.
  if (g.status === 'active') stands(g.phase === 'ready' ? 0.4 : 0.05 + 0.5 * (w3?.cheer || 0), ['ura']);
  if (w3) return deep(ctx, w, h, now, w3, live, z0, x0, dt);
  const top = h * 0.37;
  const low = h * 1.02;
  const wide = w * 0.56;
  const bend = sim.turn(my.road, z0 + 12);
  my.sky = (my.sky || 0) + bend * live.v * dt * 0.5;
  const sky = ctx.createLinearGradient(0, 0, 0, top);
  sky.addColorStop(0, '#3b4fc4');
  sky.addColorStop(0.55, '#ff8f7a');
  sky.addColorStop(1, '#ffdc9a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, top + 2);
  ctx.fillStyle = '#fff1b8';
  ctx.beginPath();
  ctx.arc(w * 0.68 - my.sky * 0.3, top * 0.72, w * 0.085, 0, 7);
  ctx.fill();
  for (const [color, tall, move, size] of [['#a06a9e', 0.42, 0.5, 0.34], ['#6d4c8c', 0.27, 1, 0.23]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-9, top + 2);
    const gap = w * size;
    const from = -((((my.sky * move) % gap) + gap) % gap) - gap;
    for (let x = from, k = 0; x < w + gap * 2; x += gap / 2, k++) ctx.lineTo(x, top - (k % 2 ? top * tall : top * tall * 0.25));
    ctx.lineTo(w + 9, top + 2);
    ctx.fill();
  }

  // Yo'l bo'laklari: yaqindan uzoqqa markazi hisoblanadi, uzoqdan yaqinga chiziladi.
  const see = (d) => NEAR / (NEAR + d);
  const eye = z0 - HERE;
  const cam = x0 * 0.72;
  const mid = [];
  let [off, bent] = [0, 0];
  const STEP = 3;
  const base = eye - (((eye % STEP) + STEP) % STEP);
  for (let d = base - eye; d < FAR; d += STEP) {
    mid.push([d, off]);
    bent += sim.turn(my.road, eye + d) * 0.021;
    off += bent * STEP * 0.11;
  }
  const center = (d) => {
    const k = Math.max(0, Math.min(mid.length - 2, Math.floor((d - mid[0][0]) / STEP)));
    const part = (d - mid[k][0]) / STEP;
    return mid[k][1] + (mid[k + 1][1] - mid[k][1]) * part;
  };
  const Y = (d) => top + (low - top) * see(d);
  const X = (d, x) => w / 2 + (center(d) + x - cam) * wide * see(d);
  ctx.fillStyle = '#6cbf62';
  ctx.fillRect(0, top, w, h - top);
  for (let k = mid.length - 2; k >= 0; k--) {
    const [a, b] = [Math.max(-HERE * 0.6, mid[k][0]), mid[k + 1][0]];
    if (b <= a) continue;
    const [ya, yb] = [Y(a), Y(b)];
    const even = Math.floor((eye + mid[k][0] + 0.01) / 9) % 2 === 0;
    const band = (l, r, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(X(a, l), ya + 0.6);
      ctx.lineTo(X(a, r), ya + 0.6);
      ctx.lineTo(X(b, r), yb);
      ctx.lineTo(X(b, l), yb);
      ctx.fill();
    };
    if (even) {
      ctx.fillStyle = '#5fb257';
      ctx.fillRect(0, yb, w, ya - yb + 0.6);
    }
    band(-1.13, 1.13, even ? '#fff' : '#e5383b');
    band(-1.02, 1.02, even ? '#565b70' : '#5d6278');
    if (even) for (const x of [-0.32, 0.32]) band(x - 0.018, x + 0.018, '#ffffffcc');
    const at = eye + mid[k][0];
    const lap = Math.round((at + STEP / 2) / LAP) * LAP;
    if (at < lap && at + STEP >= lap) for (let x = 0; x < 10; x++) band(-1 + x * 0.2, -0.8 + x * 0.2, x % 2 ? '#111' : '#fff');
  }

  // Narsalar uzoqdan yaqinga.
  const list = [];
  for (let k = Math.floor((eye + FAR) / 17); k * 17 > eye; k--) for (const q of [-1, 1]) list.push([k * 17 - eye, () => side(ctx, k + (q > 0 ? 3 : 0), X(k * 17 - eye, q * 1.75), Y(k * 17 - eye), wide * 0.62 * see(k * 17 - eye))]);
  my.road.items.forEach((a, k) => {
    const d = a.z - eye;
    if (d < 1 || d > FAR || (k < live.k && Math.abs(a.x - x0) < 0.45)) return;
    list.push([d, () => thing(ctx, a.t, X(d, a.x), Y(d), wide * see(d), now)]);
  });
  g.cars.forEach((c, i) => {
    if (i === g.me) return;
    const age = running(g) ? Math.min(0.3, (now - my.at) / 1000) : 0;
    const goal = [c[0] + c[2] * age, c[1]];
    const was = (my.foes[i] ||= goal);
    const k = Math.min(1, dt * 12);
    my.foes[i] = [Math.abs(goal[0] - was[0]) > 80 ? goal[0] : was[0] + c[2] * dt * (age ? 1 : 0) + (goal[0] - was[0] - c[2] * dt * (age ? 1 : 0)) * k, was[1] + (goal[1] - was[1]) * k];
    const d = my.foes[i][0] - eye;
    if (d < 0.5 || d > FAR) return;
    list.push([d, () => {
      auto(ctx, X(d, my.foes[i][1]), Y(d), wide * 0.46 * see(d), PAINT[i], c[3] & 4 ? 1.4 : 0, c[3] & 1, now);
      if (d > 90) return;
      ctx.font = `800 ${Math.max(11, w * 0.05 * see(d) + 6)}px Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#1d1547';
      ctx.lineWidth = 3;
      const at = [X(d, my.foes[i][1]), Y(d) - wide * 0.4 * see(d)];
      ctx.strokeText(called(i), ...at);
      ctx.fillText(called(i), ...at);
    }]);
  });
  const line = Math.ceil(Math.max(0, eye - 1) / LAP) * LAP;
  const gate = line - eye;
  if (line <= LONG && gate > 1 && gate < FAR) list.push([gate, () => {
    const u = wide * see(gate);
    const [l, r, y] = [X(gate, -1.2), X(gate, 1.2), Y(gate)];
    ctx.fillStyle = '#5b2370';
    for (const x of [l, r]) ctx.fillRect(x - u * 0.04, y - u * 1.1, u * 0.08, u * 1.1);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(l, y - u * 1.3, r - l, u * 0.32);
    ctx.fillStyle = '#5b2370';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${u * 0.25}px Nunito, sans-serif`;
    ctx.fillText(line === LONG ? 'MARRA' : line ? `${line / LAP + 1}-AYLANA` : 'START', (l + r) / 2, y - u * 1.13);
  }]);
  const shake = !still && now - my.hurt < 260 ? Math.sin(now / 16) * w * 0.012 : 0;
  list.push([HERE, () => auto(ctx, X(HERE, x0) + shake, Y(HERE) - Math.sin(Math.PI * fly(live)) * h * 0.09, wide * 0.46 * see(HERE), PAINT[g.me], Math.max(-1.6, Math.min(1.6, my.lean * 0.8)) + (live.slip ? Math.sin(now / 70) * 1.5 : 0), live.boost > 0, now)]);
  for (const [, paint] of list.sort((a, b) => b[0] - a[0])) paint();

  if (live.boost > 0 && !still) {
    ctx.strokeStyle = 'rgba(255, 255, 255, .5)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4 + Math.floor(now / 60);
      const [cx, cy] = [Math.cos(a), Math.sin(a)];
      ctx.beginPath();
      ctx.moveTo(w / 2 + cx * w * 0.5, h * 0.45 + cy * h * 0.42);
      ctx.lineTo(w / 2 + cx * w * 0.7, h * 0.45 + cy * h * 0.6);
      ctx.stroke();
    }
  }
  hud(ctx, w, h, now, live);
}

// Uchishning qancha qismi o'tgani (0 - yerda).
const fly = (c) => (c.air > 0 ? 1 - c.air / AIR : 0);
// Raqib mashinasi server xabarlari orasida ham silliq yuradi.
function follow(i, now, dt) {
  const c = my.g.cars[i];
  const age = running(my.g) ? Math.min(0.3, (now - my.at) / 1000) : 0;
  const go = c[2] * dt * (age ? 1 : 0);
  const goal = [c[0] + c[2] * age, c[1]];
  const was = (my.foes[i] ||= goal);
  const k = Math.min(1, dt * 12);
  my.foes[i] = [Math.abs(goal[0] - was[0]) > 80 ? goal[0] : was[0] + go + (goal[0] - was[0] - go) * k, was[1] + (goal[1] - was[1]) * k];
  return [...my.foes[i], c[3]];
}
// Hajmli koʻrinish: tagida 3D yoʻl, bu yerda faqat ismlar va hisob.
function deep(ctx, w, h, now, w3, live, z0, x0, dt) {
  const { g } = my;
  my.sky = (my.sky || 0) + sim.turn(my.road, z0 + 12) * live.v * dt * 0.5;
  const foes = g.cars.map((_, i) => (i === g.me ? null : follow(i, now, dt)));
  const lean = Math.max(-1.6, Math.min(1.6, my.lean * 0.8)) + (live.slip ? Math.sin(now / 70) * 1.5 : 0);
  const bump = !still && now - my.hurt < 260 ? Math.sin(now / 16) : 0;
  w3.show({ z0, x0, road: my.road, passed: live.k, foes, me: g.me, fire: live.boost > 0, air: fly(live), skid: live.skid > 0.2 ? live.skid : 0, tow: live.tow, brake: my.drive.pedal === 2, v: live.v, lean, sky: my.sky, bump, shift: now - my.shift < 110, home: live.z < LONG ? 0 : g.status === 'done' ? g.seats[g.me].place : g.fin.indexOf(g.me) + 1 || 9, now });
  w3.frame(w, h, my.room.low);
  w3.render(w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#1d1547';
  ctx.lineWidth = 3;
  // Ismlar ustma-ust tushmasin: o'yinchilarniki doim, robotlardan faqat oldimdagi eng yaqini yoziladi.
  const floor = h - my.room.low - 8;
  const close = foes.reduce((best, f, i) => (f && i >= g.size && f[0] > z0 && (best < 0 || f[0] < foes[best][0]) ? i : best), -1);
  foes.forEach((f, i) => {
    const far = f && f[0] - z0;
    if (f && far < -4 && far > -38 && f[2] >= 0 && running(g)) {
      // Ortimdagi raqib: qaysi yo'lakda va qancha yaqin.
      const x = w / 2 + (f[1] - x0 * 0.3) * w * 0.34;
      const s = w * (0.05 - (far / -38) * 0.022);
      ctx.fillStyle = PAINT[i][0];
      ctx.beginPath();
      for (const p of [[x, floor - s * 1.5], [x - s, floor], [x + s, floor]]) ctx.lineTo(...p);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.fillStyle = '#fff';
      return;
    }
    if (g.phase === 'ready' || (i >= g.size && i !== close)) return;
    const at = f && far > -6 && far < 90 && w3.tag(i, w, h);
    if (!at) return;
    ctx.font = `800 ${Math.max(11, 18 - far * 0.12)}px Nunito, sans-serif`;
    ctx.strokeText(called(i), ...at);
    ctx.fillText(called(i), ...at);
  });
  hud(ctx, w, h, now, live);
}

function hud(ctx, w, tall, now, live) {
  ctx.save();
  ctx.translate(0, my.room.top);
  scores(ctx, w, tall - my.room.top - my.room.low, now, live);
  ctx.restore();
}
function scores(ctx, w, h, now, live) {
  const { g } = my;
  const u = Math.min(w, h * 0.95); // yozuvlar kattaligi: yotiq ekranda ham sig'sin
  const all = g.cars.map((c, i) => [i, i === g.me ? live.z : my.foes[i]?.[0] ?? c[0]]);
  const mine = g.seats[g.me];
  const place = mine.time ? g.fin.indexOf(g.me) + 1 : all.filter(([i, z]) => i !== g.me && z > live.z).length + 1;
  const lap = Math.min(LAPS, Math.floor(Math.max(0, live.z) / LAP) + 1);
  const panel = (x, y, a, b, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, a, b, r);
    ctx.fill();
  };
  const word = (text, x, y, size, color = '#fff', align = 'left') => {
    ctx.font = `900 ${size}px Nunito, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    return ctx.measureText(text).width;
  };
  panel(8, 8, w - 16, 58, 16, 'rgba(12, 10, 34, .66)');
  // O'rin. Tor ekranda yozuvlar kichrayadi, ustma-ust tushmaydi.
  const k0 = Math.min(1, w / 330);
  const wide = word(String(place), 20, 31, 32 * k0, place === 1 ? '#ffd54f' : '#fff');
  word(`/${g.cars.length}`, 22 + wide, 36, 16 * k0, '#ffffffb0');
  word(`AYLANA ${lap}/${LAPS}`, w / 2, 28, 17 * k0, lap === LAPS ? '#ff8fa6' : '#fff', 'center');
  word(String(Math.round(live.v * 3.2)), w - 16 - 30 * k0, 30, 26 * k0, live.boost > 0 ? '#ffb14a' : '#fff', 'right');
  word('km/s', w - 14 - 28 * k0, 34, 11 * k0, '#ffffffb0');
  // Yo'l chizig'i va undagi mashinalar
  const at = (z) => 22 + (w - 44) * Math.max(0, Math.min(1, z / LONG));
  panel(22, 53, w - 44, 4, 2, '#ffffff40');
  for (let k = 1; k < LAPS; k++) panel(at(k * LAP) - 1, 50, 2, 10, 1, '#ffffff90');
  for (const [i, z] of [...all].sort((a) => (a[0] === g.me ? 1 : -1))) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(at(z), 55, i === g.me ? 8 : 5, 0, 7);
    ctx.fill();
    ctx.fillStyle = PAINT[i][0];
    ctx.beginPath();
    ctx.arc(at(z), 55, i === g.me ? 6 : 4, 0, 7);
    ctx.fill();
  }
  const say = (text, size, y, color = '#fff') => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${size}px Nunito, sans-serif`;
    // Uzun ism ham ekranga sig'sin.
    const fit = Math.min(1, (w * (my.wide ? 0.7 : 0.94)) / ctx.measureText(text).width);
    if (fit < 1) ctx.font = `900 ${size * fit}px Nunito, sans-serif`;
    ctx.lineWidth = size * 0.17;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1547';
    ctx.strokeText(text, w / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(text, w / 2, y);
  };
  if (g.status !== 'active' && !my.wide) return;
  if (g.phase === 'ready') {
    // Start chirog'i: uchta qizil birin-ketin yonadi, yashil bo'lsa poyga boshlanadi.
    const left = Math.max(0, g.wait - (now - my.at));
    const on = Math.max(0, 3 - Math.floor(left / 900));
    if (on !== my.count) {
      my.count = on;
      if (on) sound('beep');
    }
    const r = u * 0.062;
    panel(w / 2 - r * 4.3, h * 0.27 - r * 1.5, r * 8.6, r * 3, r * 0.9, '#0c0a22e6');
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k < on ? '#ff3048' : '#3a2438';
      ctx.shadowColor = '#ff3048';
      ctx.shadowBlur = k < on ? r * 1.2 : 0;
      ctx.beginPath();
      ctx.arc(w / 2 + (k - 1) * r * 2.6, h * 0.27, r, 0, 7);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    say(['🌃 TUNGI SHAHAR', '🏜 SAHRO', '🏔 QORLI TOGʻ'][my.road.world], u * 0.062, h * 0.4);
    say({ tugma: '◀ ▶ buring, Gazni bosib turing', rul: 'Rulni buring, Gazni bosib turing', barmoq: '👈 Barmoqni suring 👉' }[my.drive.mode], u * 0.055, h * 0.47);
    say('Yashil yonishi bilan 🔥 bosing: start turbosi!', u * 0.042, h * 0.525, '#ffe14d');
    return;
  }
  my.count = 0;
  const cry = my.cry && now - my.cry.at < 1300 && my.cry;
  if (g.t < 900) say('KETDIK! 🏁', u * 0.13, h * 0.3, '#7dffb0');
  else if (mine.time) {
    say(['', '1-oʻrin! 🏆', '2-oʻrin 🥈', '3-oʻrin 🥉'][place] || `${place}-oʻrin`, u * 0.13, h * 0.3);
    if (g.seats.some((s) => !s.time)) say(`Raqib kelyapti... ${Math.ceil(g.left / 1000)}`, u * 0.06, h * 0.4);
    else if (mine.at === 1) say('🏆 Raqibdan oldin yetdingiz!', u * 0.06, h * 0.4, '#ffe14d');
  } else if (g.left) say(`Tezroq! ${Math.ceil(g.left / 1000)}`, u * 0.09, h * 0.27);
  if (cry && !mine.time && g.t >= 900) {
    const k = Math.min(1, (now - cry.at) / 140);
    ctx.globalAlpha = Math.min(1, (1300 - (now - cry.at)) / 300);
    say(cry.text, u * 0.068 * cry.size * (still ? 1 : 1.5 - k * 0.5), h * 0.36, cry.color);
    ctx.globalAlpha = 1;
  }
  // Drift o'lchagichi: to'lsa, burilish oxirida tekin turbo.
  if (live.skid > 0.2) {
    const k = Math.min(1, live.skid / DRIFT);
    panel(w / 2 - u * 0.2, h * 0.925, u * 0.4, 12, 6, '#0c0a22b0');
    panel(w / 2 - u * 0.2 + 2, h * 0.925 + 2, (u * 0.4 - 4) * k, 8, 4, k < 1 ? '#7fd8ff' : '#ffb01f');
    word(k < 1 ? 'DRIFT' : 'TURBO TAYYOR!', w / 2, h * 0.9, 13, k < 1 ? '#fff' : '#ffe14d', 'center');
  }
}

function nitro() {
  const free = my.car.z < sim.START; // start turbosi nitro so'ramaydi
  if ((my.car.tank < 1 && !free) || my.g.phase !== 'run' || my.car.used < my.uses || my.car.z >= LONG) return;
  my.uses++;
  if (free) return;
  sound('nitro');
  buzz('pop');
}
function touch(el) {
  const move = (e) => {
    if (my.drive.mode !== 'barmoq') return;
    const box = el.getBoundingClientRect();
    my.aim = Math.max(-1.3, Math.min(1.3, ((e.clientX - box.left) / box.width - 0.5) * 3));
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture?.(e.pointerId);
    move(e);
  });
  el.addEventListener('pointermove', (e) => (e.pointerType === 'mouse' || e.pressure > 0 || e.buttons) && move(e));
  const key = (down) => (e) => {
    if (!el.isConnected) return;
    const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (my.drive.mode !== 'barmoq' && my.drive.key(e.key, down)) return void e.preventDefault();
    if (dir) my.push = down ? dir : my.push === dir ? 0 : my.push;
    else if ((e.key === 'ArrowUp' || e.key === ' ') && down && !e.repeat) nitro();
    else return;
    e.preventDefault();
  };
  addEventListener('keydown', key(true));
  addEventListener('keyup', key(false));
}

const time = (ms) => `${Math.floor(ms / 60000)}:${((ms / 1000) % 60).toFixed(1).padStart(4, '0')}`;
function seats(g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  my.top.className = `seats n${g.size} quiz-seats`;
  my.top.replaceChildren(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score', `<b><i class="snake-dot" style="background:${PAINT[i][0]}"></i>${s.time ? '' : done ? ' –' : ''}</b>${s.time ? `<small>${time(s.time)}</small>` : ''}`);
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.time ? '🏁' : '', body, on: false });
  }));
}
export function frame(g, ui) {
  const fresh = my.g !== g;
  my.g = g;
  my.ui = ui;
  if (fresh) {
    my.at = performance.now() - ui.age();
    my.n = Math.max(my.n, g.ack);
    sync(g);
    feel();
    my.fix = Boolean(my.seen);
  }
  const key = g.status + g.seats.map((s) => s.time).join();
  if (my.key !== key) {
    my.key = key;
    seats(g, ui);
  }
  const bottle = my.drive.mode !== 'barmoq' ? `🔥\n${'●'.repeat(my.car.tank)}${'○'.repeat(TANK - my.car.tank)}` : g.phase === 'ready' ? '🔥 Yashilda bosing!' : `🔥 Nitro ${'●'.repeat(my.car.tank)}${'○'.repeat(TANK - my.car.tank)}`;
  if (my.fire.textContent !== bottle) my.fire.textContent = bottle;
  my.fire.classList.toggle('off', !my.car.tank || g.phase === 'ready');
  my.drive.el.hidden = g.status !== 'active';
  if (g.status === 'active') spread(true);
  else if (my.wide) setTimeout((mine) => my === mine && my.g.status !== 'active' && spread(false), 2200, my);
  my.drive.el.classList.toggle('fresh', g.phase === 'ready');
  if (my.wide && performance.now() - my.sized > 700) {
    my.sized = performance.now();
    measure();
  }
  if (g.t > 1500 && running(g) && my.drive.mode !== 'barmoq' && !my.drive.pedal && my.car.v < 8 && my.car.z < LONG && performance.now() - (my.cry?.at || 0) > 1300) shout('👉 Gazni bosib turing', '#ffe14d', 0.9);
  my.el.run();
}
// ---------- Butun ekran ----------
const page = document.body.classList;
const app = window.Telegram?.WebApp;
const phone = ['android', 'ios'].includes(app?.platform) && app.isVersionAtLeast?.('8.0');
function spread(on) {
  if (my.wide === on) return;
  my.wide = on;
  page.toggle('racing', on);
  page.remove('emo');
  try {
    // Telegramning o'zi ham yuqori panelini yig'adi. Oldin to'liq turgan bo'lsa, tegilmaydi.
    if (on && phone && !app.isFullscreen) {
      my.grew = true;
      app.requestFullscreen();
    } else if (!on && my.grew) {
      my.grew = false;
      app.exitFullscreen();
    }
  } catch {
    // eski Telegram: oyna ichida to'liq bo'ladi
  }
  measure();
}
// Tepadagi telefon paneli va pastdagi tugmalar qancha joy oladi.
function measure() {
  if (!my.wide) return void (my.room = { top: 0, low: 0 });
  const box = my.el.box.getBoundingClientRect();
  const drive = my.drive.el.getBoundingClientRect();
  my.room = { top: Math.round(my.tools.getBoundingClientRect().top - box.top) - 6, low: Math.max(0, Math.round(my.el.getBoundingClientRect().bottom - drive.top)) };
}
function toolbar() {
  const box = make('div', 'race-tools');
  const add = (icon, label, click) => {
    const b = make('button', '', icon);
    b.type = 'button';
    b.ariaLabel = label;
    b.onclick = click;
    box.append(b);
    return b;
  };
  add('✕', 'Stoldan chiqish', () => document.querySelector('#actions button:last-child')?.click());
  const voice = document.querySelector('#sound');
  const b = add(voice?.textContent || '🔊', 'Ovoz', () => {
    voice.click();
    b.textContent = voice.textContent;
  });
  add('😀', 'Stiker yuborish', () => page.toggle('emo'));
  add('🎮', 'Boshqaruvni tanlash', () => {
    my.drive.el.classList.toggle('picking');
    measure();
  });
  return box;
}
addEventListener('resize', () => my && measure());
document.querySelector('#reactions')?.addEventListener('click', () => page.remove('emo'));
addEventListener('pagehide', () => my?.grew && app.exitFullscreen());
// Marradan keyin natija yozuvi ko'rinib turadi, so'ng oddiy ekran qaytadi.
export const wait = () => (my?.wide ? 900 : 0);

export const rejoined = () => {
  my.wait = [];
  my.uses = my.g.car.used;
};
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = {
      id: g.id, g, ui, road: sim.track(g.seed), car: { ...g.car }, felt: { ...g.car }, top: make('div'), fire: make('button', 'act nitro'), n: g.ack, wait: [], uses: g.car.used,
      aim: g.car.x, push: 0, last: performance.now(), drawn: 0, err: [0, 0], foes: [], lean: 0, hurt: -9999, side: [], cry: null, count: 0, tows: 0,
      gear: 0, shift: -999, rub: 0, wide: false, sized: 0, room: { top: 0, low: 0 }, tools: toolbar(),
    };
    my.fire.type = 'button';
    my.fire.addEventListener('pointerdown', nitro);
    my.el = stage3('field-car', 'Poyga yoʻli. Mashinani barmoq bilan chapga va oʻngga suring', 0.78, draw, (w3) => race(w3, sim, PAINT), { fov: 58, area: 22, sharp: 2, most: 1.6 });
    my.drive = controls(my.fire, {
      press: (name) => {
        buzz('pop');
        if (name === 'brake' && my.car.v > 30) sound('skid');
      },
      changed: (mode) => {
        my.aim = my.car.x;
        my.push = 0;
        my.el.classList.toggle('padded', mode !== 'barmoq');
      },
    });
    touch(my.el);
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box, my.tools, my.drive.el);
  frame(g, ui);
}
