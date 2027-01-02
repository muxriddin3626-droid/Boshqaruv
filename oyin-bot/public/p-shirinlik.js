// "Shirinliklar jangi" ekrani: maydon, surish, portlash va tushish harakatlari.
import { make } from './table.js';
import { sound, buzz } from './fx.js';
import { candy, candyName, DEFS, SHAPE, HUE } from './sweets.js';
import { sweets } from './ustki.js';

export const quiet = true;
export const clock = true;
let b = null; // { id, el, tiles, w, h, left, busy, waiting }
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const how = (g) => ({ first: 'win', loser: 'loss', safe: 'draw' })[g.how];
export function hint(g, ui) {
  if (g.status === 'done') return { first: '🏆 Siz yutdingiz!', loser: `${ui.short(g.best)} yutdi`, safe: g.size === 2 ? '🤝 Durang' : '👍 Yaxshi oʻyin!' }[g.how];
  return '';
}

function place(el, at) {
  el.style.transform = `translate(${(at % b.w) * 100}%, ${Math.floor(at / b.w) * 100}%)`;
  b.deep.place(el, at);
}
function paint(el, kind) {
  if (el.dataset.kind === kind) return;
  el.dataset.kind = kind;
  b.deep.paint(el, kind);
  el.firstChild.innerHTML = candy(kind);
  el.classList.toggle('strong', kind.length > 1 || kind === '*');
}
function tile(kind, at) {
  const el = make('span', 'candy', '<i></i>');
  paint(el, kind);
  place(el, at);
  b.field.append(el);
  return el;
}
function reset(g) {
  b.field.querySelectorAll('.candy').forEach((el) => el.remove());
  b.deep.clear();
  b.tiles = g.cells.map((kind, at) => tile(kind, at));
  b.left = g.left;
  b.sel = null;
  b.sent = null;
}

// Bitta bosqich: portlaganlar yo'qoladi, tepadagilar tushadi, yangilari yuqoridan keladi.
async function step({ gone, made, cells }, combo) {
  const next = cells.split(',');
  const keep = new Map(made);
  for (const at of gone) if (!keep.has(at)) {
    b.tiles[at].classList.add('gone');
    b.deep.gone(b.tiles[at]);
  }
  for (const [at, kind] of made) paint(b.tiles[at], kind);
  sound(combo > 1 ? 'coin' : 'pop');
  if (gone.length > 6 || made.length) buzz('move');
  await pause(still ? 60 : 210);
  const dead = new Set(gone.filter((at) => !keep.has(at)));
  const tiles = Array(b.w * b.h);
  for (let c = 0; c < b.w; c++) {
    let to = b.h - 1;
    for (let r = b.h - 1; r >= 0; r--) {
      const at = r * b.w + c;
      if (dead.has(at)) b.tiles[at].remove();
      else tiles[to-- * b.w + c] = b.tiles[at];
    }
    const fresh = to + 1;
    for (; to >= 0; to--) {
      const at = to * b.w + c;
      tiles[at] = tile(next[at], (to - fresh) * b.w + c);
    }
  }
  b.field.getBoundingClientRect(); // yangi shirinlik tepadan tushib kelishi uchun
  b.tiles = tiles;
  tiles.forEach((el, at) => {
    paint(el, next[at]);
    place(el, at);
  });
  await pause(still ? 60 : 270);
}
function shout(text) {
  const el = make('b', 'shout', text);
  b.el.append(el);
  setTimeout(() => el.remove(), 1100);
}
async function swap(x, y) {
  [b.tiles[x], b.tiles[y]] = [b.tiles[y], b.tiles[x]];
  place(b.tiles[x], x);
  place(b.tiles[y], y);
  sound('move');
  await pause(still ? 30 : 190);
}

async function play(g) {
  const { last } = g;
  const [x, y] = last.id.split('-').map(Number);
  if (b.sent !== last.id) await swap(x, y);
  b.sent = null;
  for (const [k, s] of last.steps.entries()) await step(s, k + 1);
  if (last.mix) {
    shout('🔀 Aralashtirildi');
    b.tiles.forEach((el, at) => paint(el, g.cells[at]));
  } else if (last.steps.length > 2 || last.gain >= 200) shout(`${last.gain >= 400 ? 'Ajoyib!' : last.steps.length > 2 ? 'Zoʻr!' : 'Shirin!'} +${last.gain}`);
}

function sync(g, ui) {
  b.next = g;
  if (b.busy) return;
  if (g.left === b.left && b.sent === null) return;
  // Bitta yurish orqada bo'lsa - ko'rsatib beramiz, ko'proq bo'lsa (qayta ulanish) birdan yangilaymiz.
  if (g.left !== b.left - 1 || !g.last) {
    if (g.left !== b.left) reset(g);
    return;
  }
  b.busy = true;
  play(g).catch((e) => console.error(e)).then(() => {
    b.left = g.left;
    b.busy = false;
    b.idle = Date.now();
    if (b.next !== g) sync(b.next, ui);
    status(b.next);
  });
}
export function rejoined(g) {
  if (b && !b.busy) reset(g);
}

function choose(at, ui) {
  const g = b.next;
  if (b.busy || b.sent !== null || g.status !== 'active' || !g.left) return;
  b.el.querySelectorAll('.nudge').forEach((el) => el.classList.remove('nudge'));
  b.idle = Date.now();
  const from = b.sel;
  if (from !== null) b.tiles[from]?.classList.remove('sel');
  b.sel = null;
  const near = from !== null && (Math.abs(from - at) === b.w || (Math.abs(from - at) === 1 && Math.floor(from / b.w) === Math.floor(at / b.w)));
  if (!near) {
    if (from === at) return;
    b.sel = at;
    b.tiles[at].classList.add('sel');
    b.deep.wake();
    sound('card');
    return;
  }
  const id = `${Math.min(from, at)}-${Math.max(from, at)}`;
  const good = g.moves.some((m) => m.id === id);
  b.busy = true;
  swap(from, at).then(async () => {
    if (!good) {
      await swap(from, at);
      sound('miss');
    } else {
      b.sent = id;
      ui.send(id);
    }
    b.busy = false;
    if (b.next !== g) sync(b.next, ui);
  });
}

function status(g) {
  if (!b.note) return;
  b.note.textContent = g.status === 'done' ? `Eng zoʻr yurishingiz: ${g.seats[g.me].top} ochko`
    : g.left ? `Yurish qoldi: ${g.left}` : '✅ Tugatdingiz! Qolganlarni kutyapmiz...';
  b.el.classList.toggle('over', !g.left || g.status === 'done');
}
// Uzoq o'ylab qolsa, bitta yurish qimirlab ko'rinadi.
export function tick(g) {
  if (!b || b.id !== g.id || b.busy || b.sent !== null || g.status !== 'active' || Date.now() - b.idle < 6000 || !g.moves.length) return;
  const [x, y] = g.moves[0].id.split('-');
  for (const at of [x, y]) b.tiles[at]?.classList.add('nudge');
  b.deep.wake();
}

export function render(root, g, ui) {
  if (b?.id !== g.id) {
    const el = make('div', 'candies', DEFS);
    b = { id: g.id, el, w: g.w, h: g.h, field: make('div', 'field'), idle: Date.now(), busy: false, next: g, note: ui.text('p', 'quiz-foot', '') };
    b.field.style.setProperty('--w', g.w);
    b.field.style.setProperty('--h', g.h);
    b.field.setAttribute('role', 'application');
    b.field.ariaLabel = 'Shirinliklar maydoni';
    el.append(b.field);
    b.deep = sweets(b.field, g.w, g.h, SHAPE, HUE);
    reset(g);
    let down = null;
    const cell = (e) => {
      const r = b.field.getBoundingClientRect();
      const [c, w] = [Math.floor(((e.clientX - r.left) / r.width) * b.w), Math.floor(((e.clientY - r.top) / r.height) * b.h)];
      return c >= 0 && c < b.w && w >= 0 && w < b.h ? w * b.w + c : null;
    };
    b.field.onpointerdown = (e) => {
      const at = cell(e);
      if (at === null) return;
      down = { at, x: e.clientX, y: e.clientY };
      b.field.setPointerCapture?.(e.pointerId);
      choose(at, ui);
    };
    // Barmoq bilan surish: qaysi tomonga ketsa, o'sha qo'shnisi bilan almashadi.
    b.field.onpointermove = (e) => {
      if (!down) return;
      const [dx, dy] = [e.clientX - down.x, e.clientY - down.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
      const { at } = down;
      down = null;
      const side = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * b.w;
      const to = at + side;
      if (to < 0 || to >= b.w * b.h || (Math.abs(side) === 1 && Math.floor(to / b.w) !== Math.floor(at / b.w))) return;
      if (b.sel !== at) choose(at, ui);
      if (b.sel === at) choose(to, ui);
    };
    b.field.onpointerup = b.field.onpointercancel = () => (down = null);
  }
  const list = g.status === 'done' ? g.seats.map((_, i) => i).sort((x, y) => g.seats[x].place - g.seats[y].place) : [g.me, ...ui.others()];
  const top = make('div', `seats n${g.size} quiz-seats`);
  top.append(...list.map((i) => {
    const s = g.seats[i];
    const body = make('span', 'score', `<b>${s.score}</b><span class="bar"><u style="width:${(s.left / g.total) * 100}%"></u></span>`);
    return ui.seat(i, { role: g.status === 'done' ? ['', '🥇', '🥈', '🥉'][s.place] || '' : s.left ? '' : '✅', body, on: false });
  }));
  root.replaceChildren(top, b.el, b.note);
  sync(g, ui);
  status(g);
  b.field.ariaDescription = `Yurish qoldi: ${g.left}. ${g.moves[0] ? `Masalan: ${candyName(g.cells[g.moves[0].id.split('-')[0]])}` : ''}`;
}
