// "Penalti" ekrani: to'pni surib tepish va darvozada sakrash. Hajmli ko'rinish bo'lmasa joy tugma bilan tanlanadi.
import { make, button } from './table.js';
import { sound, buzz, shout, stands } from './fx.js';
import { still } from './canvas.js';
import { three, world, tell, loading } from './hajm.js';
import { people } from './odam.js';
import { pitch } from './stadion.js';

export const quiet = true;
export const clock = true;
const WHERE = ['chap tepa', 'oʻrta tepa', 'oʻng tepa', 'chap past', 'oʻrta past', 'oʻng past'];
let my = { at: '' };
// Hajmli maydon bir marta quriladi, har zarbada yangi sahnaga koʻchadi.
const field = { gl: null, w3: null, last: null, soon: null };
function deep() {
  if (field.soon) my.goal.append(field.soon); // har zarbada maydon yangidan chiziladi
  if (field.gl) return;
  field.gl = make('canvas', 'deep');
  my.goal.append((field.soon = loading()));
  Promise.all([three(), people()]).then(([T]) => {
    field.soon.remove();
    field.soon = null;
    if (!T) return;
    try {
      const w3 = world(T, field.gl, () => {
        field.w3 = null;
        my.goal.classList.remove('d3');
        my.fill?.();
        my.zones.removeAttribute('style');
      }, { fov: 34, area: 9 });
      pitch(w3);
      w3.placed = () => {
        const [x, y] = [my.goal.clientWidth, my.goal.clientHeight];
        const m = w3.mouth(x, y);
        Object.assign(my.zones.style, { left: `${m.left + 4}px`, top: `${m.top + 4}px`, right: `${x - m.right + 4}px`, height: `${m.bottom - m.top - 4}px` });
      };
      field.w3 = w3;
      attach();
      const loop = (now) => {
        if (field.w3 !== w3) return;
        requestAnimationFrame(loop);
        if (!field.gl.isConnected) return;
        w3.pace(now);
        w3.resize(my.goal.clientWidth, my.goal.clientHeight);
        // Yangi maydon ekranga qo'yilgach tugmalar darvoza ustiga joylanadi (undan oldin eni nol bo'ladi).
        if (field.last !== my.goal && my.goal.clientWidth) {
          field.last = my.goal;
          w3.placed();
        }
        w3.live(now);
        stands(my.play ? (my.shot ? 0.34 : 0.26) : 0);
        trace(now);
        w3.render(my.goal.clientWidth, my.goal.clientHeight);
      };
      requestAnimationFrame(loop);
    } catch (e) {
      tell(`xato ${e.message}`);
    }
  });
}
function attach() {
  if (!field.w3) return;
  my.goal.prepend(field.gl);
  my.goal.classList.add('d3');
  field.w3.placed();
  field.w3.show(my.kick, my.coats, my.shot, my.girls);
  my.fill?.();
}

// ---------- Surib tepish ----------
let used = false; // qo'l ko'rsatmasi birinchi tepishgacha turadi
const bound = (v, a, b) => Math.max(a, Math.min(b, v));
// Barmoq izi -> mo'ljal. Barmoq to'pdan qancha surilsa, mo'ljal undan sal uzoqroqda: barmoq tagida qolib ketmaydi.
function read(path, w, h) {
  const { w3 } = field;
  const [a, b] = [path[0], path.at(-1)];
  const [bx, by] = w3.spot(w, h);
  let [vx, vy] = [(b.x - a.x) * 1.25, (b.y - a.y) * 1.25];
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  if (long < 26 || vy > -14) return null;
  const { bottom } = w3.mouth(w, h);
  const need = bottom - 3 - by; // kalta surilsa ham to'p darvozagacha dumalab boradi
  if (vy > need) [vx, vy] = [(vx * need) / vy, need];
  const [x, y] = w3.goalAt(bx + vx, by + vy, w, h);
  // Iz to'g'ri chiziqdan qancha chetga chiqsa, to'p shuncha egiladi.
  let bend = 0;
  for (const p of path) {
    const off = ((p.x - a.x) * -(b.y - a.y) + (p.y - a.y) * (b.x - a.x)) / long;
    if (Math.abs(off) > Math.abs(bend)) bend = off;
  }
  const from = path.findLast((p) => b.t - p.t > 110) || a;
  const speed = Math.hypot(b.x - from.x, b.y - from.y) / Math.max(16, b.t - from.t) / h; // ekran balandligi / ms
  return { x: Math.round(bound(x, -140, 140)), y: Math.round(bound(y, 3, 150)), curve: Math.abs(bend) < 5 ? 0 : Math.round(bound((bend / long) * 420, -100, 100)), power: Math.round(bound(22 + speed * 21000, 22, 100)) };
}
// Bir marta ulanadi: server xabari kelib ekran qayta chizilsa ham, boshlangan surish uzilmaydi.
function swipe(el, ui) {
  const spot = (e) => {
    const box = el.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top, t: e.timeStamp };
  };
  let id = null;
  const free = () => my.turn && my.pad === el && !my.sent && field.w3;
  el.onpointerdown = (e) => {
    if (!free() || id !== null) return;
    e.preventDefault();
    id = e.pointerId;
    el.setPointerCapture?.(id);
    my.path = [spot(e)];
    my.goalShot = null;
  };
  el.onpointermove = (e) => {
    if (e.pointerId !== id) return;
    for (const q of e.getCoalescedEvents?.() || []) my.path.push(spot(q));
    my.path.push(spot(e));
    if (my.path.length > 400) my.path.splice(1, 1);
    my.goalShot = read(my.path, el.clientWidth, el.clientHeight);
  };
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    const path = my.path;
    my.path = null;
    if (e.type === 'pointercancel' || !free()) return void (my.goalShot = null);
    path.push(spot(e));
    let shot = read(path, el.clientWidth, el.clientHeight);
    if (!shot) {
      // Surmasdan darvozani bosgan bo'lsa, o'sha joyga o'rtacha kuch bilan tepiladi.
      const p = path.at(-1);
      const m = field.w3.mouth(el.clientWidth, el.clientHeight);
      if (Math.hypot(p.x - path[0].x, p.y - path[0].y) < 14 && p.x > m.left && p.x < m.right && p.y > m.top && p.y < m.bottom) {
        const [x, y] = field.w3.goalAt(p.x, p.y, el.clientWidth, el.clientHeight);
        shot = { x: Math.round(bound(x, -95, 95)), y: Math.round(bound(y, 3, 95)), curve: 0, power: 45 };
      }
    }
    my.goalShot = shot;
    if (!shot) return;
    used = my.sent = true;
    buzz('pop');
    sound('check');
    ui.play(`t${shot.x},${shot.y},${shot.curve},${shot.power}`);
  };
  el.onpointerup = el.onpointercancel = end;
}
// Mo'ljal, to'p yo'li va barmoq izi.
function trace(now) {
  const c = my.pad;
  if (!c) return;
  const [w, h] = [my.goal.clientWidth, my.goal.clientHeight];
  const k = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) [c.width, c.height] = [Math.round(w * k), Math.round(h * k)];
  const ctx = c.getContext('2d');
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const { w3 } = field;
  if (!w3 || my.shot || !my.play) return;
  ctx.lineCap = ctx.lineJoin = 'round';
  const shot = my.goalShot;
  if (my.path?.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,.4)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (const p of my.path) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  if (shot) {
    const hot = `hsl(${50 - shot.power * 0.5} 100% 58%)`;
    for (let q = 1; q < 16; q++) {
      const [x, y] = w3.screen(...w3.flight(shot, q / 16), w, h);
      ctx.fillStyle = hot;
      ctx.globalAlpha = 0.95 - q * 0.02;
      ctx.beginPath();
      ctx.arc(x, y, 5.4 - q * 0.2, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const [x, y] = w3.screen(...w3.flight(shot, 1), w, h);
    const out = Math.abs(shot.x) > 97 || shot.y > 97;
    const r = 15 + (still ? 0 : Math.sin(now / 130) * 1.5);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = out ? '#ff4a5a' : '#ffffff';
    ctx.shadowColor = '#000a';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.moveTo(x - r - 6, y);
    ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y);
    ctx.lineTo(x + r + 6, y);
    ctx.moveTo(x, y - r - 6);
    ctx.lineTo(x, y - 5);
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x, y + r + 6);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (!used && !my.path && my.turn) {
    // Qanday tepishni ko'rsatadi: qo'l to'pdan burchakka suriladi.
    const q = still ? 0.6 : (now % 1900) / 1300;
    const [bx, by] = w3.spot(w, h);
    const m = w3.mouth(w, h);
    const e = Math.min(1, q) ** 0.7;
    const [tx, ty] = [m.right - 34, m.top + 40];
    ctx.globalAlpha = q > 1 ? Math.max(0, 1 - (q - 1) * 3) : 1;
    ctx.strokeStyle = '#ffe45c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + (tx - bx) * e, by + (ty - by) * e);
    ctx.stroke();
    ctx.font = '40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👆', bx + (tx - bx) * e + 4, by + (ty - by) * e + 38);
    ctx.globalAlpha = 1;
  }
}

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: '🤝 Durang' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase !== 'show' || was.phase === 'show') return was.phase !== g.phase && sound(g.status === 'active' ? 'whistle' : 'pop');
  const { how: end, who, post } = g.shot;
  const good = (end === 'goal') === (who === g.me);
  const times = (field.w3?.real && field.w3.times) || { hit: 120, end: 620 };
  setTimeout(() => sound('kick'), times.hit);
  setTimeout(() => {
    if (post) sound('post');
    shout(end === 'goal' ? 'gol' : 'uf', end === 'goal' ? 1 : 0.8);
    buzz(good ? 'win' : 'loss');
  }, times.end);
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = g.phase === 'pick' ? part : '0%';
}

const keeper = (color) => `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M50 58L16 22M50 58L84 22" stroke="${color}" stroke-width="13" stroke-linecap="round"/><circle cx="15" cy="20" r="10" fill="#fff3c4"/><circle cx="85" cy="20" r="10" fill="#fff3c4"/><path d="M42 84L36 114M58 84L64 114" stroke="#20304f" stroke-width="12" stroke-linecap="round"/><rect x="32" y="44" width="36" height="46" rx="13" fill="${color}"/><circle cx="50" cy="29" r="15" fill="#ffd9ba"/><path d="M35 28Q35 11 50 11Q65 11 65 28Q58 20 50 20Q42 20 35 28Z" fill="#3a2417"/><circle cx="45" cy="30" r="2" fill="#222"/><circle cx="55" cy="30" r="2" fill="#222"/></svg>`;
const BALL = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="#fff" stroke="#222" stroke-width="2"/><path d="M20 12l7 5-2.6 8h-8.8L13 17z" fill="#222"/><path d="M20 12V3M27 17l9-3M24.4 25l5 8M15.6 25l-5 8M13 17l-9-3" stroke="#222" stroke-width="2"/></svg>';

export function render(root, g, ui) {
  const done = g.status === 'done';
  const she = 1 - g.me;
  const top = make('div', 'seats n2 quiz-seats');
  top.append(...[g.me, she].map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    const dots = make('span', 'kicks', Array.from({ length: Math.max(g.each, s.log.length) }, (_, k) => `<i class="${s.log[k] === 'goal' ? 'goal' : s.log[k] ? 'no' : ''}"></i>`).join(''));
    body.append(dots);
    return ui.seat(i, { role: done && g.how !== 'safe' ? (s.place === 1 ? '🥇' : '🥈') : g.kicker === i ? '⚽️' : '🧤', body, on: false });
  }));
  const kick = g.kicker === g.me;
  const show = g.phase === 'show';
  const say = done ? `${hint(g, ui)}` : show ? '' : !g.mine ? `✅ ${ui.short(she)} tanlayapti...` : kick ? field.w3 || field.soon ? '⚽️ Toʻpni darvozaga suring!' : '⚽️ Siz tepasiz. Joyni bosing!' : '🧤 Siz darvozabonsiz. Qayerga sakraysiz?';

  const at = `${g.id}${g.k}${show || done}`;
  if (my.at !== at) {
    // Sahna bir marta quriladi: qayta chizilsa, harakat boshidan ketib qolardi.
    const goal = make('div', 'goal');
    const zones = make('div', 'zones');
    const man = make('span', 'keeper', keeper(kick ? '#ff6b7d' : '#35b37e'));
    const ball = make('span', 'ball', BALL);
    const pad = make('canvas', 'aim');
    pad.ariaHidden = 'true';
    goal.append(make('span', 'net'), man, zones, ball, pad);
    const shot = g.shot && !done ? g.shot : null;
    const mine = shot ? shot.who === g.me : kick; // men tepaman
    my = { at, goal, zones, man, ball, pad, word: ui.text('b', 'verdict', ''), shot, kick: mine, girls: (mine ? [she, g.me] : [g.me, she]).map((i) => g.seats[i].figure === 'f'), coats: mine ? ['#ff6b7d', '#2fa8ff'] : ['#35b37e', '#ff6b7d'] };
    goal.append(my.word);
    swipe(pad, ui);
    deep();
    attach();
    if (g.shot && !done) {
      const { to, dive, how: end, who } = g.shot;
      man.innerHTML = keeper(who === g.me ? '#ff6b7d' : '#35b37e');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        ball.classList.add('fly', `z${to}`, end);
        man.classList.add(`d${dive}`);
      }));
      setTimeout(() => {
        my.word.textContent = end === 'goal' ? 'GOOOL! ⚽️' : end === 'save' ? g.shot.power < 62 ? 'Ushladi! 🧤' : 'Qaytardi! 🧤' : g.shot.post ? 'Ustun! 😱' : g.shot.y > 97 ? 'Oshib ketdi! 😬' : 'Chetga ketdi! 😬';
        my.word.append(make('small', '', `⚡ ${Math.round(62 + g.shot.power * 0.62)} km/soat${Math.abs(g.shot.curve) > 30 ? ' · burama 🌀' : ''}`));
        my.word.className = `verdict on ${end}`;
        goal.classList.toggle('shake', end === 'goal');
      }, field.w3?.real ? field.w3.times.end + 60 : 640);
    }
  }
  my.play = g.status === 'active';
  my.turn = kick && g.mine && !show;
  // Hajmli ko'rinishda tepuvchi to'pni suradi, tugmalar darvozabonga va tekis ko'rinishga qoladi.
  my.fill = () => my.zones.replaceChildren(...(show || done || (kick && field.w3) ? [] : WHERE.map((name, k) => button(`zone${g.pick === k ? ' on' : ''}`, g.pick === k ? (kick ? '⚽️' : '🧤') : '', g.mine && (() => {
    g.pick = k;
    sound('check');
    ui.play(String(k));
  }), `${kick ? 'Tepish' : 'Sakrash'}: ${name}`))));
  my.fill();
  my.pad.classList.toggle('live', my.turn);
  const extra = g.k >= g.each * 2 && !done ? 'Qoʻshimcha zarbalar! ' : '';
  root.replaceChildren(top, ui.text('p', 'pick-ask', extra + say), my.goal, make('span', 'quiz-time', '<i></i>'),
    ui.text('p', 'quiz-foot', done ? `Hisob: ${g.seats[g.me].score} : ${g.seats[she].score}` : show ? '' : kick ? 'Tez suring - kuchli zarba. Egib suring - burama. Burchakni koʻzlang!' : 'Tepaga sakrasangiz, pastni ham ushlab qolishingiz mumkin'));
}
