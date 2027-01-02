// "Yugurish poygasi" ekrani: yo'l telefonda silliq chiziladi, o'tilgan qatorlar serverga yuborib boriladi.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { swipes, still } from './canvas.js';
import { stage3 } from './hajm.js';
import { runway } from './sahna.js';

export const quiet = true;
const [READY, SAFE, JUMP] = [3500, 6, 620];
const COATS = ['#57b7ff', '#35d07f', '#ff6b7d', '#b388ff'];
let my = null;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
// Yo'lning shu paytgacha o'tilgan qismi (qatorda), src/davra/poyga.js dagi formulaning teskarisi.
const road = (ms) => {
  const t = Math.max(0, ms - READY) / 1000;
  return 5 * t + 0.04 * t * t;
};
const clock = () => (performance.now() - my.zero) / my.scale;
const what = (row, lane) => my.track[row * 3 + lane] || '.';

function step() {
  const at = clock() < READY ? 0 : Math.min(my.rows, Math.floor(road(clock())) + 1);
  while (!my.out && my.row < at) {
    const jump = my.jump > performance.now() - 40;
    const kind = what(my.row, my.lane);
    my.buffer += my.lane + (jump ? 3 : 0);
    if (kind === 'o') {
      my.coins++;
      my.taken.add(my.row);
      sound('pop');
    }
    if ((kind === 'X' || (kind === 'h' && !jump)) && my.row >= my.safe) {
      my.lives--;
      my.safe = my.row + SAFE;
      my.hurt = performance.now();
      sound('hit');
      buzz('hit');
    }
    my.row++;
    my.out = !my.lives || my.row === my.rows;
    if (my.out) sound(my.lives ? 'win' : 'miss');
  }
  if (my.buffer && (my.out || my.buffer.length > 60 || performance.now() - my.sent > 450)) {
    my.ui.send(`${my.row - my.buffer.length}:${my.buffer}`);
    my.buffer = '';
    my.sent = performance.now();
  }
}

// Orqadan ko'ringan yuguruvchi. x, y - oyoq osti, s - o'lcham.
function runner(ctx, x, y, s, girl, phase, coat, air) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const swing = air ? 0.7 : Math.sin(phase);
  ctx.lineCap = 'round';
  const limb = (d, color, wide) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(d[0], d[1]);
    ctx.quadraticCurveTo(d[2], d[3], d[4], d[5]);
    ctx.stroke();
  };
  for (const k of [-1, 1]) {
    const lift = Math.max(0, swing * k) * 13;
    limb([k * 5, -28, k * 7, -16 - lift, k * 6, -5 - lift], '#2f3b66', 8);
    limb([k * 6, -4 - lift, k * 6, -4 - lift, k * 7, -3 - lift], '#fff', 8);
    limb([k * 11, -52, k * 19, -44, k * (16 - swing * k * 3), -36 - swing * k * 8], coat, 7);
  }
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.roundRect(-13, -58, 26, 33, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff66';
  ctx.beginPath();
  ctx.roundRect(-8, -53, 16, 20, 5);
  ctx.fill();
  ctx.fillStyle = girl ? '#5a2f1b' : '#2b2130';
  ctx.beginPath();
  ctx.arc(0, -69, 13, 0, 7);
  ctx.fill();
  if (girl) {
    ctx.beginPath();
    ctx.ellipse(swing * 5, -55, 5.5, 14, -swing * 0.35, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#ff5fa2';
    ctx.beginPath();
    ctx.arc(swing * 1.5, -67, 4.5, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

function draw(ctx, w, h, now, w3) {
  const { g } = my;
  if (g.status === 'active') step();
  const t = clock();
  const run = my.out && my.lives === 0 ? Math.min(road(t), my.row) : Math.min(my.rows, road(t));
  // Yutqazgan odam yo'lda to'xtab qoladi, tugatgan marrada turadi.
  if (w3) return deep(ctx, w, h, now, w3, t, run);
  const top = h * 0.3;
  const near = 3.4;
  const see = (z) => near / (near + z);
  const y = (z) => top + (h * 0.86 - top) * see(z);
  const x = (lane, z) => w / 2 + (lane - 1) * w * 0.3 * see(z);
  const sky = ctx.createLinearGradient(0, 0, 0, top);
  sky.addColorStop(0, '#4aa8ff');
  sky.addColorStop(1, '#ffe3b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, top + 1);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(w * 0.76, top * 0.5, w * 0.06, 0, 7);
  ctx.fill();
  // Uzoqdagi shahar: gumbaz va uylar
  for (let k = 0; k < 11; k++) {
    const tall = top * (0.2 + ((k * 7) % 5) * 0.08);
    ctx.fillStyle = k % 2 ? '#8b9bd0' : '#a3b1de';
    ctx.fillRect(k * w * 0.093 - 4, top - tall, w * 0.085, tall + 1);
    if (k % 3 === 1) {
      ctx.fillStyle = '#2fa7b8';
      ctx.beginPath();
      ctx.arc(k * w * 0.093 - 4 + w * 0.042, top - tall, w * 0.036, Math.PI, 0);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#6fbf73';
  ctx.fillRect(0, top, w, h);
  const quad = (a, b, z1, z2, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x(a, z1), y(z1));
    ctx.lineTo(x(b, z1), y(z1));
    ctx.lineTo(x(b, z2), y(z2));
    ctx.lineTo(x(a, z2), y(z2));
    ctx.fill();
  };
  quad(-0.6, 2.6, -1.4, 60, '#5b6178');
  for (let k = Math.floor(run / 3) * 3 - 3; k < run + 40; k += 3) {
    const [z1, z2] = [Math.max(-1.4, k - run), k + 1.4 - run];
    if (z2 < -1.4) continue;
    for (const lane of [0.5, 1.5]) quad(lane - 0.02, lane + 0.02, z1, z2, '#ffffffaa');
    if (k % 6 === 0) for (const side of [-0.7, 2.6]) quad(side, side + 0.1, z1, z2, '#ffe9b0');
  }
  const wave = now / 95;
  const jumping = Math.max(0, Math.min(1, (my.jump - now) / JUMP));
  const mine = () => {
    const goal = my.lane;
    my.x += (goal - my.x) * (still ? 1 : Math.min(1, (now - (my.drawn || now)) / 70));
    const hop = jumping ? Math.sin(jumping * Math.PI) * h * 0.13 : 0;
    ctx.fillStyle = 'rgba(0, 0, 0, .28)';
    ctx.beginPath();
    ctx.ellipse(x(my.x, 0), y(0), w * 0.07, w * 0.018, 0, 0, 7);
    ctx.fill();
    if (now - my.hurt < 1100 && Math.floor(now / 90) % 2) return;
    runner(ctx, x(my.x, 0), y(0) - hop, w / 330, g.seats[g.me].figure === 'f', t < READY || my.out ? 0 : wave, '#ff8a3d', hop > 4);
  };
  const last = Math.min(my.rows - 1, Math.floor(run + 34));
  let shown = false;
  for (let row = last; row >= Math.max(0, Math.floor(run - 1)); row--) {
    const z = row - run;
    if (z < 0 && !shown) {
      others(ctx, w, run, x, y, wave);
      mine();
      shown = true;
    }
    if (z < -1.2) continue;
    const s = see(z);
    const u = w * 0.3 * s;
    for (let lane = 0; lane < 3; lane++) {
      const kind = what(row, lane);
      const [cx, cy] = [x(lane, z), y(z)];
      if (kind === 'o' && !(my.taken.has(row) || row < my.row)) {
        const turn = still ? 1 : Math.abs(Math.cos(now / 260 + row)) * 0.8 + 0.2;
        ctx.fillStyle = '#d98a06';
        ctx.beginPath();
        ctx.ellipse(cx, cy - u * 0.24, u * 0.13 * turn + 1, u * 0.14, 0, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath();
        ctx.ellipse(cx, cy - u * 0.24, u * 0.1 * turn, u * 0.11, 0, 0, 7);
        ctx.fill();
      } else if (kind === 'h') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - u * 0.42, cy - u * 0.4, u * 0.84, u * 0.18);
        ctx.fillStyle = '#e5383b';
        for (let k = 0; k < 3; k++) ctx.fillRect(cx - u * 0.42 + k * u * 0.28, cy - u * 0.4, u * 0.14, u * 0.18);
        ctx.fillStyle = '#7a4a22';
        for (const k of [-0.36, 0.3]) ctx.fillRect(cx + k * u, cy - u * 0.24, u * 0.07, u * 0.24);
      } else if (kind === 'X') {
        // Vagon: oldi va tomi
        const [tall, half] = [0.95, 0.43];
        const s2 = see(z + 1);
        const [cx2, cy2, u2] = [x(lane, z + 1), y(z + 1), w * 0.3 * s2];
        ctx.fillStyle = '#ffd9a0';
        ctx.beginPath();
        ctx.moveTo(cx - half * u, cy - tall * u);
        ctx.lineTo(cx + half * u, cy - tall * u);
        ctx.lineTo(cx2 + half * u2, cy2 - tall * u2);
        ctx.lineTo(cx2 - half * u2, cy2 - tall * u2);
        ctx.fill();
        if (lane !== 1) {
          const e = lane ? -half : half;
          ctx.fillStyle = '#0f6d74';
          ctx.beginPath();
          ctx.moveTo(cx + e * u, cy);
          ctx.lineTo(cx + e * u, cy - tall * u);
          ctx.lineTo(cx2 + e * u2, cy2 - tall * u2);
          ctx.lineTo(cx2 + e * u2, cy2);
          ctx.fill();
        }
        if (row && what(row - 1, lane) === 'X' && z > 1) continue;
        ctx.globalAlpha = z < 0 ? 0.5 : 1;
        ctx.fillStyle = '#17919a';
        ctx.beginPath();
        ctx.roundRect(cx - half * u, cy - tall * u, 2 * half * u, tall * u, u * 0.09);
        ctx.fill();
        ctx.fillStyle = '#c9f3ff';
        ctx.beginPath();
        ctx.roundRect(cx - u * 0.31, cy - u * 0.82, u * 0.62, u * 0.34, u * 0.05);
        ctx.fill();
        ctx.fillStyle = '#ffe27a';
        for (const k of [-0.26, 0.26]) {
          ctx.beginPath();
          ctx.arc(cx + k * u, cy - u * 0.24, u * 0.07, 0, 7);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  if (!shown) {
    others(ctx, w, run, x, y, wave);
    mine();
  }
  const zEnd = my.rows - run;
  if (zEnd < 34) {
    ctx.fillStyle = '#ffd54f';
    const u = w * 0.3 * see(zEnd);
    ctx.fillRect(x(-0.6, zEnd), y(zEnd) - u * 1.9, x(2.6, zEnd) - x(-0.6, zEnd), u * 0.42);
    ctx.fillStyle = '#5b2370';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${u * 0.34}px Nunito, sans-serif`;
    ctx.fillText('MARRA', w / 2, y(zEnd) - u * 1.68);
  }
  score(ctx, w, h, now, t);
}
// Hajmli koʻrinish: tagida 3D yoʻl, bu yerda faqat hisob va yozuvlar.
function deep(ctx, w, h, now, w3, t, run) {
  const { g } = my;
  my.x += (my.lane - my.x) * (still ? 1 : Math.min(1, (now - (my.drawn || now)) / 70));
  const fell = my.out && !my.lives;
  w3.show({
    run: fell ? run - 1.1 : run, fell, now, x: my.x, jump: Math.max(0, Math.min(1, (my.jump - now) / JUMP)), phase: now / 95, go: t >= READY && !my.out,
    hide: now - my.hurt < 1100 && Math.floor(now / 90) % 2 === 1, taken: (row) => my.taken.has(row) || row < my.row,
    foes: g.seats.map((s, i) => {
      if (i === g.me || s.out) return null;
      my.ghost[i] = (my.ghost[i] ?? s.lane) + (s.lane - (my.ghost[i] ?? s.lane)) * 0.12;
      return [my.ghost[i], now / 95 + i];
    }),
  });
  w3.render(w, h);
  score(ctx, w, h, now, t);
}
function score(ctx, w, h, now, t) {
  const { g } = my;
  if (now - my.hurt < 260 && !still) {
    ctx.fillStyle = 'rgba(255, 40, 60, .3)';
    ctx.fillRect(0, 0, w, h);
  }
  // Tepada: jon, tanga, masofa
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20, 18, 43, .55)';
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '800 16px Nunito, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('❤️'.repeat(my.lives) + '🖤'.repeat(3 - my.lives), 18, 26);
  ctx.textAlign = 'center';
  ctx.fillText(`${my.row} m`, w / 2 + 8, 26);
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${my.coins}`, w - 20, 26);
  const say = (text, size, at) => {
    ctx.textAlign = 'center';
    ctx.font = `900 ${size}px Nunito, sans-serif`;
    ctx.lineWidth = size * 0.16;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1547';
    ctx.strokeText(text, w / 2, at);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, w / 2, at);
  };
  if (t < READY) {
    say(String(Math.max(1, Math.ceil((READY - t) / 1000))), w * 0.26, h * 0.46);
    say('👈 👉 burilish · 👆 sakrash', w * 0.056, h * 0.6);
  } else if (my.out && g.status === 'active') {
    say(my.lives ? 'Marraga yetdingiz! 🏁' : 'Yiqildingiz 😅', w * 0.085, h * 0.42);
    if (g.seats.some((s, i) => i !== g.me && !s.out)) say('Raqib hali yuguryapti...', w * 0.055, h * 0.5);
  }
  my.drawn = now;
}
// Raqiblar yonida soya bo'lib yuguradi.
function others(ctx, w, run, x, y, wave) {
  my.g.seats.forEach((s, i) => {
    if (i === my.g.me || s.out) return;
    my.ghost[i] = (my.ghost[i] ?? s.lane) + (s.lane - (my.ghost[i] ?? s.lane)) * 0.12;
    const z = 1.1;
    ctx.globalAlpha = 0.5;
    runner(ctx, x(my.ghost[i], z) + w * (i % 2 ? 0.065 : -0.065), y(z), (w / 330) * 0.74, s.figure === 'f', wave + i, COATS[i], false);
    ctx.globalAlpha = 1;
  });
}

function seats(g, ui) {
  const done = g.status === 'done';
  const list = done ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  my.top.className = `seats n${g.size} quiz-seats`;
  my.top.replaceChildren(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score', `<b>${s.score}</b><small>${done ? `${s.row} m · 🪙${s.coins}` : s.out && s.lives ? '🏁' : s.lives ? '❤️'.repeat(s.lives) : '💥'}</small>`);
    return ui.seat(i, { role: done ? ['', '🥇', '🥈', '🥉'][s.place] || '' : '', body, on: false });
  }));
}
export function frame(g, ui) {
  my.g = g;
  my.ui = ui;
  const key = g.status + g.seats.map((s) => `${s.score},${s.lives},${s.out}`).join();
  if (my.key !== key) {
    my.key = key;
    seats(g, ui);
  }
  my.el.run();
}
function resume(g, ui) {
  const s = g.seats[g.me];
  my.scale = g.limit / g.ms;
  my.zero = performance.now() - ui.age() - (g.limit - g.time);
  Object.assign(my, { row: s.row, lane: s.lane, x: s.lane, lives: s.lives, coins: s.coins, safe: g.safe, out: s.out, buffer: '', sent: 0 });
}
// Aloqa uzilib qaytdi: server hisobi asos bo'ladi.
export function rejoined(g, ui) {
  resume(g, ui);
}
export function render(root, g, ui) {
  if (my?.id !== g.id) {
    my = { id: g.id, g, track: g.track, rows: g.rows, top: make('div'), taken: new Set(), ghost: [], jump: 0, hurt: -9999 };
    resume(g, ui);
    my.el = stage3('field-run', 'Yugurish yoʻli. Chapga, oʻngga yoki tepaga suring', 0.74, draw, (w3) => runway(w3, { track: g.track, rows: g.rows, seats: g.seats, me: g.me, coats: COATS }), { fov: 54, area: 16, people: true });
    const move = (dir) => {
      if (my.out || clock() < READY - 400) return;
      if (dir === 0) {
        if (my.jump > performance.now() + 120) return;
        my.jump = performance.now() + JUMP;
        sound('card');
      } else if (dir === 1) my.lane = Math.min(2, my.lane + 1);
      else if (dir === 3) my.lane = Math.max(0, my.lane - 1);
    };
    swipes(my.el, move);
  }
  if (my.top.parentNode !== root) root.replaceChildren(my.top, my.el.box);
  frame(g, ui);
}
