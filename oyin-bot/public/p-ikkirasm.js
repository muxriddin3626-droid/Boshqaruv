// "Bitta rasm, ikki qoʻl" ekrani: har kim yarmini chizadi, keyin rasm birlashadi.
import { make, button } from './table.js';
import { sound, buzz, burst } from './fx.js';

export const quiet = true;
export const clock = true;
const COLORS = ['#1c1c1e', '#2f9e44', '#f59f00', '#e03131', '#1c7ed6', '#8b5a2b', '#e64980', '#ffffff'];
const NAMES = ['qora', 'yashil', 'sariq', 'qizil', 'koʻk', 'jigarrang', 'pushti', 'oʻchirgʻich'];
const WIDTHS = [8, 15, 34];
const MOST = 11600; // serverdagi chegaradan sal kam
const tg = window.Telegram?.WebApp;

let lines = [];
let color = 0;
let width = 1;
let at = '';
let auto; // vaqt tugashidan oldin o'zi yuboradi
let parts = {};

export const how = (g) => ({ first: 'win', safe: 'draw' })[g.how];
export const hint = (g) => (g.status === 'done' ? '🖌 Rasmlaringiz tayyor!' : '');
export function effects(was, g) {
  if (was.phase === g.phase) return;
  sound(g.phase === 'show' ? 'coin' : 'pop');
  if (g.phase === 'show') buzz('win');
  if (g.phase === 'rate' && g.seats.every((s) => s.vote >= 4)) burst('❤️💖', 14);
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
  if (g.phase === 'draw' && g.mine && left > 0 && left < 2500) auto?.();
}

// ---------- Rasm ----------

const two = (v) => v.toString(36).padStart(2, '0');
const pack = () => `d${lines.map(([c, w, ...p]) => `${c}${w}${p.map(two).join('')}`).join('.')}`;
const unpack = (text) => (text || '').split('.').filter(Boolean).map((l) => [Number(l[0]), Number(l[1]), ...(l.slice(2).match(/../g) || []).map((x) => parseInt(x, 36))]);
const size = () => lines.reduce((n, l) => n + 2 + (l.length - 2) * 2 + 1, 1);

function stroke(ctx, k, dy, [c, w, ...p]) {
  ctx.strokeStyle = COLORS[c];
  ctx.lineWidth = WIDTHS[c === 7 ? 2 : w] * (c === 7 && w === 2 ? 2.2 : 1) * k;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(p[0] * k, (p[1] + dy) * k);
  if (p.length === 2) ctx.lineTo(p[0] * k + 0.1, (p[1] + dy) * k);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * k, (p[i + 1] + dy) * k);
  ctx.stroke();
}
function half(ctx, k, dy, list, g) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, dy * k, g.w * k, g.h * k);
  ctx.clip();
  for (const l of list) stroke(ctx, k, dy, l);
  ctx.restore();
}
function whole(g, pic, cls = 'joined') {
  const c = Object.assign(document.createElement('canvas'), { width: 600, height: Math.round((600 * g.h * 2) / g.w), className: cls });
  const k = 600 / g.w;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  half(ctx, k, 0, unpack(pic.top), g);
  half(ctx, k, g.h, unpack(pic.low), g);
  return c;
}

// Birinchi odam bo'yinni, ikkinchisi yelkani shu belgilardan boshlaydi: rasm ulanib chiqadi.
const JOIN = [400, 600];
function paper(g, ui) {
  const c = Object.assign(document.createElement('canvas'), { width: 800, height: Math.round((800 * g.h) / g.w), className: `half ${g.part}` });
  c.ariaLabel = g.part === 'top' ? 'Boshini chizing' : 'Tanasini chizing';
  const k = 800 / g.w;
  const ctx = c.getContext('2d');
  const redraw = () => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ff4d8d';
    for (const x of JOIN) ctx.fillRect(x * k - 5, g.part === 'top' ? c.height - 26 : 0, 10, 26);
    for (const l of lines) stroke(ctx, k, 0, l);
  };
  parts.redraw = redraw;
  redraw();
  let on = false;
  const point = (e) => {
    const r = c.getBoundingClientRect();
    const v = (a, b, max) => Math.round(Math.min(1, Math.max(0, a / b)) * max);
    return [v(e.clientX - r.left, r.width, g.w), v(e.clientY - r.top, r.height, g.h)];
  };
  c.onpointerdown = (e) => {
    e.preventDefault();
    if (size() > MOST) return parts.foot && (parts.foot.textContent = 'Boʻyoq tugadi! Endi «Tayyor»ni bosing.');
    c.setPointerCapture(e.pointerId);
    on = true;
    lines.push([color, width, ...point(e)]);
    stroke(ctx, k, 0, lines.at(-1));
  };
  c.onpointermove = (e) => {
    if (!on) return;
    const p = point(e);
    const last = lines.at(-1);
    if (Math.hypot(p[0] - last.at(-2), p[1] - last.at(-1)) < 9 || size() > MOST) return;
    last.push(...p);
    stroke(ctx, k, 0, [last[0], last[1], ...last.slice(-4)]);
  };
  c.onpointerup = c.onpointercancel = () => {
    on = false;
  };
  return c;
}
function tools() {
  const box = make('div', 'inks');
  const draw = () => box.replaceChildren(
    ...COLORS.map((c, i) => {
      const b = button(`ink${i === color ? ' on' : ''}`, i === 7 ? '🧽' : '', () => {
        color = i;
        draw();
      }, NAMES[i]);
      b.style.background = c;
      return b;
    }),
    button('ink wide', ['•', '●', '⬤'][width], () => {
      width = (width + 1) % 3;
      draw();
    }, 'Chiziq qalinligi'),
    button('ink wide', '↩️', () => {
      lines.pop();
      parts.redraw();
    }, 'Oxirgi chiziqni qaytarish'),
    button('ink wide', '🗑', () => {
      lines = [];
      parts.redraw();
    }, 'Hammasini oʻchirish')
  );
  draw();
  return box;
}

// ---------- Shikoyat ----------

const say = (text) => (tg?.initData && tg.isVersionAtLeast?.('6.2') ? tg.showAlert(text) : alert(text));
function report(g, canvas) {
  const ask = 'Bu rasm nojoʻyami? Rasm adminga boradi, bu odam sizga boshqa tushmaydi.';
  const go = (ok) => ok && canvas.toBlob(async (blob) => {
    const res = await fetch('../api/reportdraw', { method: 'POST', body: blob, headers: { 'X-Init-Data': tg?.initData || '', 'X-Table': g.id, 'X-Seat': String(1 - g.me) } }).catch(() => null);
    if (res?.ok) canvas.classList.add('veil');
    say(res?.ok ? 'Shikoyat qabul qilindi. Rasm siz uchun yopildi.' : 'Yuborilmadi, qayta urinib koʻring.');
  }, 'image/jpeg', 0.7);
  if (tg?.initData && tg.isVersionAtLeast?.('6.2')) tg.showConfirm(ask, go);
  else go(confirm(ask));
}

// ---------- Ekran ----------

export function render(root, g, ui) {
  const she = 1 - g.me;
  const top = make('div', 'seats n2 quiz-seats');
  top.append(...[g.me, she].map((i) => ui.seat(i, { role: g.seats[i].ready ? '✅' : '', on: false })));
  if (g.status === 'done') {
    at = '';
    auto = null;
    const list = make('div', 'gallery');
    list.append(...g.gallery.map((d) => {
      const f = make('figure');
      f.append(whole(g, d), ui.text('b', '', d.theme), ui.text('small', '', `${d.hearts} ❤️`));
      return f;
    }));
    return root.replaceChildren(top, ui.text('h2', 'end-title', 'Mana, birga nima chizdingiz!'), list);
  }
  const head = make('div', 'quiz-card draw-card');
  const upper = g.part === 'top';
  head.append(ui.text('small', '', `${g.q + 1} / ${g.total}-rasm`), ui.text('h2', '', g.theme), make('span', 'quiz-time', '<i></i>'));
  const key = `${g.id}${g.q}`;
  if (g.phase === 'draw') {
    if (at !== key) {
      at = key;
      lines = [];
      parts = {};
    }
    if (!g.mine) {
      auto = null;
      parts.page = '';
      return root.replaceChildren(top, head, ui.text('p', 'pick-ask', `✅ Yubordingiz. ${ui.short(she)} ${upper ? 'tanasini' : 'boshini'} chizyapti...`), make('div', 'big-heart', '🖌'));
    }
    // Sherigi tayyor bo'lsa ham chizayotgan joy buzilmaydi.
    if (parts.page === key && parts.canvas?.isConnected) return root.firstElementChild.replaceWith(top);
    auto = () => {
      auto = null;
      ui.play(pack());
    };
    parts.page = key;
    parts.foot = ui.text('p', 'quiz-foot', `Pushti belgilar - ${upper ? 'boʻyin' : 'yelka'} joyi. ${ui.short(she)} ${upper ? 'tanasini' : 'boshini'} chizadi, hozircha koʻrinmaydi.`);
    parts.canvas = paper(g, ui);
    const ready = button('act', '✅ Tayyor', () => {
      if (!lines.length) return (parts.foot.textContent = 'Avval biror narsa chizing 🙂');
      auto?.();
    });
    return root.replaceChildren(top, head, ui.text('p', 'pick-ask', upper ? '👆 Siz boshini chizasiz' : '👇 Siz tanasini chizasiz'), parts.canvas, tools(), ready, parts.foot);
  }
  auto = null;
  const show = whole(g, g.pic, `joined${parts.shown === key ? '' : ' fresh'}`);
  parts.shown = key;
  const low = make('div', 'rate');
  if (g.phase === 'show') {
    low.append(...[1, 2, 3, 4, 5].map((n) => button(`star${g.vote >= n ? ' on' : ''}`, '❤️', g.mine && (() => {
      sound('coin');
      g.vote = n;
      ui.play(String(n));
    }), `${n} yurak`)));
  } else low.append(ui.text('b', '', `Siz ${g.seats[g.me].vote || 0} ❤️   ${ui.short(she)} ${g.seats[she].vote || 0} ❤️`));
  const human = !g.seats[she].name.includes('🤖');
  root.replaceChildren(top, head, show, ui.text('p', 'pick-ask', g.phase === 'rate' ? 'Zoʻr chiqdi!' : g.mine ? 'Rasm qanday chiqdi?' : `${ui.short(she)} baholayapti...`), low,
    ...(human ? [button('report', '🚫 Rasm nojoʻya', () => report(g, show))] : []));
}
