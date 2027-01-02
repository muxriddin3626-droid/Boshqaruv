// Krokodil ekrani: chizish maydoni, bo'yoqlar, javob yozish.
import { make, button } from './table.js';
import { sound, buzz } from './fx.js';

export const quiet = true;
export const clock = true;
const COLORS = ['#1c1c1e', '#2f9e44', '#f59f00', '#e03131', '#1c7ed6', '#8b5a2b', '#e64980', '#ffffff'];
const NAMES = ['qora', 'yashil', 'sariq', 'qizil', 'koʻk', 'jigarrang', 'pushti', 'oʻchirgʻich'];
const WIDTHS = [8, 14, 34];
const tg = window.Telegram?.WebApp;

let lines = [];
let color = 0;
let width = 1;
let canvas; // bitta rasm davomida o'sha maydon turadi
let layout = ''; // ekran turi: o'zgarmasa, yozilayotgan javob va rasm joyida qoladi
let parts = {};
let mineStep = -1; // shu bosqichdagi rasm meniki

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}
export function effects(was, g) {
  if (g.phase === 'show' && was.phase === 'draw') sound(g.seats[g.me].gain ? 'coin' : 'miss');
  else if (was.phase !== g.phase) sound('pop');
  if (g.phase !== 'draw' || was.phase !== 'draw') return;
  const [a, b] = [was.seats[g.me], g.seats[g.me]];
  if (b.found && !a.found) {
    sound('coin');
    buzz('win');
  } else if (g.seats.some((s, i) => i !== g.me && s.found && !was.seats[i].found)) sound('check');
  else if (b.tries > a.tries) {
    sound('miss');
    parts.input?.animate?.([{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], 180);
  }
}
export function tick(g, left, part) {
  const bar = document.querySelector('.quiz-time i');
  if (bar) bar.style.width = part;
}

// ---------- Rasm ----------

function line(ctx, [c, w, ...p], from = 2) {
  const k = canvas.width / 1000;
  ctx.strokeStyle = ctx.fillStyle = COLORS[c];
  ctx.lineWidth = WIDTHS[c === 7 ? 2 : w] * (c === 7 && w === 2 ? 2.2 : 1) * k;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  const at = Math.max(0, from - 4);
  ctx.moveTo(p[at] * k, p[at + 1] * k);
  if (p.length === 2) ctx.lineTo(p[0] * k + 0.1, p[1] * k);
  for (let i = at + 2; i < p.length; i += 2) ctx.lineTo(p[i] * k, p[i + 1] * k);
  ctx.stroke();
}
function redraw() {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const l of lines) line(ctx, l);
}
function put(op) {
  const [what, ...rest] = op;
  if (what === '+') lines.push(rest);
  else if (what === '.' && lines.length) {
    const last = lines.at(-1);
    const from = last.length - 2;
    last.push(...rest);
    if (canvas) line(canvas.getContext('2d'), last, from);
    return;
  } else if (what === 'u') lines.pop();
  else if (what === 'x') lines = [];
  if (what === '+' && canvas) line(canvas.getContext('2d'), lines.at(-1));
  else redraw();
}
// Serverdan kelgan chiziqlar. Qayta ulanganda rasm butunlay keladi (all).
export function ink(msg) {
  if (msg.all) {
    lines = msg.all;
    redraw();
  } else put(msg.op);
}
// Server qayta ishga tushsa rasm yo'qoladi: chizuvchi o'zinikini qaytadan yuboradi.
export function rejoined(g, ui) {
  if (g.phase !== 'draw' || g.drawer !== g.me || mineStep !== g.step) return;
  const ops = [['x']];
  for (const [c, w, ...p] of lines) for (let i = 0; i < p.length; i += 380) ops.push(i ? ['.', ...p.slice(i, i + 380)] : ['+', c, w, ...p.slice(0, 380)]);
  ops.forEach((op, k) => setTimeout(() => ui.ink(op), k * 35)); // server bir soniyada 40 tadan ortig'ini olmaydi
}

function paper(ui, mine) {
  canvas = Object.assign(document.createElement('canvas'), { width: 720, height: 720, className: 'paper' });
  canvas.ariaLabel = mine ? 'Rasm chizish maydoni' : 'Chizilayotgan rasm';
  redraw();
  if (!mine) return canvas;
  let buf = null;
  let timer;
  const send = (op) => {
    put(op);
    ui.ink(op);
  };
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 1000));
  };
  const flush = () => {
    clearTimeout(timer);
    timer = null;
    if (buf?.length) ui.ink(['.', ...buf.splice(0)]);
  };
  canvas.onpointerdown = (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (buf) flush();
    buf = [];
    send(['+', color, width, ...point(e)]);
  };
  canvas.onpointermove = (e) => {
    if (!buf) return;
    const p = point(e);
    const last = lines.at(-1);
    if (Math.hypot(p[0] - last.at(-2), p[1] - last.at(-1)) < 5) return;
    buf.push(...p);
    put(['.', ...p]);
    if (buf.length > 300) flush();
    timer ||= setTimeout(flush, 60);
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    flush();
    buf = null;
  };
  return canvas;
}

function tools(ui) {
  const box = make('div', 'inks');
  const draw = () => {
    box.replaceChildren(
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
        put(['u']);
        ui.ink(['u']);
      }, 'Oxirgi chiziqni qaytarish'),
      button('ink wide', '🗑', () => {
        put(['x']);
        ui.ink(['x']);
      }, 'Hammasini oʻchirish')
    );
  };
  draw();
  return box;
}

// ---------- Ekran ----------

const say = (text) => (tg?.initData && tg.isVersionAtLeast?.('6.2') ? tg.showAlert(text) : alert(text));
function report(g, ui) {
  const ask = 'Bu rasm nojoʻyami? Rasm adminga boradi, bu odam sizga boshqa tushmaydi.';
  const go = (ok) => ok && canvas.toBlob(async (blob) => {
    const res = await fetch('../api/reportdraw', { method: 'POST', body: blob, headers: { 'X-Init-Data': tg?.initData || '', 'X-Table': g.id, 'X-Seat': String(g.drawer) } }).catch(() => null);
    if (res?.ok) canvas.classList.add('veil');
    say(res?.ok ? 'Shikoyat qabul qilindi. Rasm siz uchun yopildi.' : 'Yuborilmadi, qayta urinib koʻring.');
  }, 'image/jpeg', 0.7);
  if (tg?.initData && tg.isVersionAtLeast?.('6.2')) tg.showConfirm(ask, go);
  else go(confirm(ask));
}

function answer(ui) {
  const form = make('form', 'guess');
  const input = Object.assign(document.createElement('input'), { type: 'text', maxLength: 30, autocomplete: 'off', placeholder: 'Bu nima? Yozing...', enterKeyHint: 'send' });
  input.ariaLabel = 'Javobingiz';
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('autocapitalize', 'off');
  input.spellcheck = false;
  const go = Object.assign(make('button', 'act', '➤'), { type: 'submit', ariaLabel: 'Yuborish' });
  form.onsubmit = (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (text.replace(/[^\p{L}]/gu, '')) ui.send(`g${text.slice(0, 30)}`);
    input.value = '';
    input.focus();
  };
  input.onfocus = () => setTimeout(() => parts.head.scrollIntoView({ block: 'start', behavior: 'smooth' }), 250);
  form.append(input, go);
  parts.input = input;
  return form;
}

function seats(g, ui) {
  const list = g.status === 'done' ? g.seats.map((_, i) => i).sort((a, b) => g.seats[a].place - g.seats[b].place) : [g.me, ...ui.others()];
  const top = make('div', `seats n${g.size === 6 ? 3 : g.size} quiz-seats`);
  top.append(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score');
    body.append(ui.text('b', '', String(s.score)));
    if (s.gain) body.append(ui.text('em', 'gain', `+${s.gain}`));
    const role = g.status === 'done' ? ['', '🥇', '🥈', '🥉'][s.place] || '' : i === g.drawer ? '✏️' : s.found ? '✅' : s.tries ? '💭' : '';
    return ui.seat(i, { role, body, on: i === g.drawer && g.phase !== 'show' });
  }));
  return top;
}
const blanks = (g) => `${g.cat} · ${Array(g.letters).fill('_').join(' ')} (${g.letters} harf)`;

function title(g, ui) {
  const who = ui.short(g.drawer);
  if (g.phase === 'show') return `Javob: ${g.word}`;
  if (g.drawer === g.me) return `Chizing: ${g.word}`;
  if (g.seats[g.me].found) return `✅ Topdingiz: ${g.word}`;
  if (g.near) return '🔥 Juda yaqin!';
  return `${who} chizyapti`;
}

export function render(root, g, ui) {
  const top = seats(g, ui);
  if (g.status === 'done') {
    layout = '';
    canvas = null;
    const end = make('div', 'quiz-end');
    end.append(ui.text('h2', '', hint(g, ui)), ui.text('p', '', `Topgan soʻzlaringiz: ${g.seats[g.me].hits}`));
    return root.replaceChildren(top, end);
  }
  const mine = g.drawer === g.me;
  if (g.phase === 'pick') {
    layout = '';
    canvas = null;
    lines = [];
    const card = make('div', 'quiz-card');
    card.append(ui.text('small', '', `${g.q + 1} / ${g.total}-rasm`), ui.text('h2', '', mine ? 'Nimani chizasiz?' : `${ui.short(g.drawer)} soʻz tanlayapti...`), make('span', 'quiz-time', '<i></i>'));
    const list = make('div', 'quiz-options');
    if (mine) list.append(...g.choices.map((w, k) => button('option', w, g.mine && (() => ui.play(String(k))))));
    return root.replaceChildren(top, card, list);
  }
  const closed = !g.mine;
  const key = `${g.q}:${g.phase}:${mine}:${closed}`;
  if (layout !== key) {
    const keep = canvas && layout.startsWith(`${g.q}:`) && !(mine && g.phase === 'show') ? canvas : paper(ui, mine && g.phase === 'draw');
    if (mine && g.phase === 'draw') mineStep = g.step;
    layout = key;
    parts = { head: make('div', 'draw-head'), foot: ui.text('p', 'quiz-foot', '') };
    parts.title = ui.text('b', '', '');
    parts.sub = ui.text('small', '', '');
    parts.head.append(parts.title, parts.sub, make('span', 'quiz-time', '<i></i>'));
    parts.top = make('div');
    const human = !g.seats[g.drawer].name.includes('🤖');
    root.replaceChildren(parts.top, parts.head,
      ...(!mine && g.phase === 'draw' && g.mine ? [answer(ui)] : []), keep,
      ...(mine && g.phase === 'draw' ? [tools(ui)] : []), parts.foot,
      ...(!mine && human ? [button('report', '🚫 Rasm nojoʻya', () => report(g, ui))] : []));
  }
  parts.top.replaceChildren(top);
  parts.title.textContent = title(g, ui);
  parts.title.className = g.near && !g.seats[g.me].found && !mine && g.phase === 'draw' ? 'hot' : '';
  parts.sub.textContent = mine || g.phase === 'show' ? `${g.q + 1} / ${g.total}-rasm` : blanks(g);
  parts.foot.textContent = g.phase === 'show' ? '' : mine ? 'Harf va raqam yozmang, faqat chizing!' : g.mine ? 'Qancha tez topsangiz, shuncha koʻp ochko' : 'Qolganlarni kutyapmiz...';
}
