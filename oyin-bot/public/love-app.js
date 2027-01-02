import { figure } from './pieces.js';
import { openPay, closePay } from './pay.js';
import { record, player, clock } from './voice.js';
import { makeCast } from './cast.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.disableVerticalSwipes?.();
tg?.setHeaderColor?.('#130a18');
tg?.setBackgroundColor?.('#130a18');

const $ = (sel) => document.querySelector(sel);
const view = $('#view');
const layer = $('#layer');
const query = new URLSearchParams(location.search);
const GAMES = {
  chess: ['♟', 'Shaxmat'], checkers: ['⚫', 'Shashka'], four: ['🔴', "To'rtta qator"], nardi: ['🎲', 'Nardi'],
  durak: ['🃏', 'Durak'], domino: ['🧩', 'Domino'], sea: ['🚢', 'Dengiz jangi'], gomoku: ['❌', 'Besh qator'],
};

let me = null;
let tab = 'cards';
let deck = [];
let pair = null; // bugungi juftlik
let skipped = null; // oxirgi o'tkazilgan odam (qaytarish uchun)
let lists = { matches: [], likers: [] };
let chat = null; // { id, lastId, log }
let asked = null; // havola bilan kelingan efir
let seeking = null; // qidirilayotgan o'yin turi

// ---------- Yordamchilar ----------

// Matn doim textContent orqali qo'yiladi - foydalanuvchi matni HTML bo'lib ketmaydi.
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null) continue;
    if (k === 'html') node.innerHTML = v; // faqat o'zimizning SVG lar uchun
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== 'list') node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return node;
}

let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 3000);
}

async function api(name, body = {}, headers = {}) {
  const binary = body instanceof Blob;
  let res;
  try {
    res = await fetch(`../api/${name}`, {
      method: 'POST',
      headers: { 'X-Init-Data': tg?.initData || '', 'Content-Type': binary ? body.type : 'application/json', ...headers },
      body: binary ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error("Internet aloqasi yo'q.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Xatolik yuz berdi.'), { status: res.status });
  return data;
}

// Tugma bosilganda: ikki marta bosishdan saqlaydi, xatoni ko'rsatadi.
const act = (fn) => async (e) => {
  const b = e?.currentTarget;
  if (b?.disabled) return;
  if (b && 'disabled' in b) b.disabled = true;
  try {
    await fn(e);
  } catch (err) {
    toast(err.message);
  } finally {
    if (b && 'disabled' in b) b.disabled = false;
  }
};

const ask = (text) =>
  new Promise((done) => (tg?.initData && tg.isVersionAtLeast?.('6.2') ? tg.showConfirm(text, done) : done(confirm(text))));

const ICONS = {
  cards: '<rect x="3" y="5" width="12" height="15" rx="2.5"/><path d="m16 7 3.5 1a2 2 0 0 1 1.3 2.5L18 19"/>',
  matches: '<path d="M12 20S3.5 14.5 3.5 8.7A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 8.5 2.7C20.5 14.5 12 20 12 20z"/>',
  chats: '<path d="M4 20l1.2-4A8 8 0 1 1 8.5 19z"/>',
  live: '<circle cx="12" cy="12" r="2"/><path d="M8 16a5.5 5.5 0 0 1 0-8M16 8a5.5 5.5 0 0 1 0 8M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14"/>',
  play: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" stroke-width="2.6"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c0-4 3.5-6 7.5-6s7.5 2 7.5 6"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  more: '<path d="M12 5.5h.01M12 12h.01M12 18.5h.01" stroke-width="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gift: '<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M3 7.5h18V11H3zM12 7.5V20M12 7.5C9 7.5 7 6.3 7.5 4.500S11 3.5 12 7.500c1-4 4-4.8 4.5-3S15 7.5 12 7.500z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  send: '<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" stroke-width="2.4"/>',
  down: '<path d="m6 9.5 6 6 6-6"/>',
  reply: '<path d="M9.5 6 4 11.5 9.5 17M4 11.500h9a7 7 0 0 1 7 7"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.500a2 2 0 0 0-2-2h-7a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.500h5V7M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5"/>',
  close: '<path d="M6.5 6.500l11 11M17.5 6.500l-11 11"/>',
  heart: '<path class="full" d="M12 20.500S3 15 3 8.800A4.900 4.900 0 0 1 12 6a4.900 4.900 0 0 1 9 2.800c0 6.200-9 11.700-9 11.700z"/>',
  star: '<path class="full" d="m12 3 2.700 5.700 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.800z"/>',
  undo: '<path d="M8.500 5 4 9.500 8.500 14M4 9.500h9.500a5.500 5.500 0 0 1 0 11H9"/>',
  flag: '<path d="M6 21V4M6 5c4-2.500 7 2 12 0v9c-5 2-8-2.500-12 0"/>',
  pin: '<path d="M12 21s-6.500-5.700-6.500-11a6.500 6.500 0 0 1 13 0c0 5.300-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  next: '<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>',
  camera: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9.500a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.500" r="3.500"/>',
  badge: '<circle cx="12" cy="12" r="8.500"/><path d="m8.300 12.300 2.600 2.600 5-5.300"/>',
  spark: '<path d="M12 3.500c.8 4.800 3.200 7.500 8.500 8.500-5.300 1-7.700 3.700-8.500 8.500-.8-4.800-3.200-7.500-8.500-8.500 5.300-1 7.700-3.700 8.500-8.500z"/>',
  gem: '<path d="M7 4.500h10l4 5.500-9 10L3 10zM3 10h18M9 10l3 10 3-10-3-5.500z"/>',
  friends: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c0-3.500 3-5 6.500-5s6.500 1.500 6.500 5M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.800c2.200.6 3.500 2 3.500 4.700"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  filter: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const sv = (name, cls = '') => el('span', { className: `sv${cls && ` ${cls}`}`, html: icon(name) });
// Belgi, yozuv va › dan iborat satr.
const item = (name, text, onclick, note) => el('button', { className: 'item', type: 'button', onclick }, sv(name), el('span', { className: 'mid' }, text, note && el('small', {}, note)), sv('next'));
const count = (text, n) => el('h2', {}, text, el('span', { className: 'n' }, String(n)));

function picture(p) {
  const drawn = () => {
    const box = el('div', { className: `pic drawn${p.figure === 'f' ? ' f' : ''}`, html: figure(p.figure) });
    box.querySelector('svg').setAttribute('preserveAspectRatio', 'xMidYMid slice');
    return box;
  };
  if (!p.photo) return drawn();
  const img = el('img', { src: p.photo, alt: '', draggable: false });
  img.onerror = () => img.replaceWith(drawn());
  return img;
}
// Rasm ustidagi xira yozuv: kim koʻrayotgani. Suratga olib tarqatsa, kimdan chiqqani bilinadi.
const marks = () => el('div', { className: 'marks', ariaHidden: 'true' }, Array.from({ length: 12 }, () => el('span', {}, `${me.name} · ${new Date().toLocaleDateString('ru')}`)));

// Rasmni bosib turib saqlash yoʻq; ilova orqa fonga oʻtsa, rasmlar xiralashadi.
document.addEventListener('contextmenu', (e) => !e.target.closest('input, textarea') && e.preventDefault());
document.addEventListener('dragstart', (e) => e.preventDefault());
const cover = (on) => document.body.classList.toggle('covered', on);
document.addEventListener('visibilitychange', () => cover(document.hidden));
window.addEventListener('blur', () => cover(true));
for (const type of ['focus', 'pointerdown', 'keydown']) window.addEventListener(type, () => cover(false), true);
window.addEventListener('keyup', (e) => {
  if (e.key !== 'PrintScreen') return;
  cover(true);
  toast('🔒 Bu yerda ekranni suratga olmang');
});

const avatar = (p) => el('div', { className: 'ava' }, picture(p), p.online && el('i', { className: 'dot', title: 'Onlayn' }));
const head = (title, ...right) => el('div', { className: 'head' }, el('h1', {}, title), ...right);
const spinner = () => el('div', { className: 'spin', role: 'progressbar', ariaLabel: 'Yuklanmoqda' });
const empty = (big, text, ...more) => el('div', { className: 'empty' }, el('div', { className: 'big' }, big), el('p', {}, text), ...more);
const closeLayer = () => {
  layer.className = '';
  layer.replaceChildren();
  chat = null;
  tg?.BackButton?.hide();
};
function openLayer(cls, node) {
  layer.className = cls;
  layer.replaceChildren(node);
  tg?.BackButton?.show();
}
tg?.BackButton?.onClick(() => {
  const wasChat = chat || cast.open();
  cast.shut();
  closeLayer();
  if (wasChat) show(tab);
});

function when(ms) {
  const d = new Date(ms);
  const two = (n) => String(n).padStart(2, '0');
  return d.toDateString() === new Date().toDateString() ? `${two(d.getHours())}:${two(d.getMinutes())}` : `${two(d.getDate())}.${two(d.getMonth() + 1)}`;
}

// ---------- Kartalar ----------

const title = (p) => [`${p.name}, ${p.age}`, p.verified && el('span', { className: 'ok', title: 'Selfi yuborgan', ariaLabel: 'tasdiqlangan' }, '✓')].filter(Boolean);
const fitChip = (p) => typeof p.fit === 'number' && el('span', { className: `fit${p.fit >= 75 ? ' top' : ''}` }, `💞 Sizga ${p.fit}% mos`);

function details(p) {
  return [
    p.sup && el('span', { className: 'fit sup' }, '⭐ Sizga super like bosgan'), p.top && el('span', { className: 'fit ad' }, '🚀 TOP'), fitChip(p),
    el('b', {}, title(p)),
    el('p', { className: 'where' }, sv('pin'), p.gender && p.figure !== p.gender ? `${p.gender === 'f' ? 'Qiz' : 'Yigit'} · ${p.city}` : p.city),
    p.level.n > 1 && el('p', {}, `${p.level.icon} ${p.level.name}`),
    p.about && el('p', { className: 'about' }, p.about),
    el('div', { className: 'chips' }, p.goal && el('span', { className: 'chip' }, `🎯 ${p.goal}`), p.interests.map((x) => el('span', { className: `chip${me.interests.includes(x) ? ' same' : ''}` }, x))),
  ];
}

async function report(p, after) {
  if (!(await ask(`${p.name} ustidan shikoyat qilib, bloklaysizmi?`))) return;
  await api('report', { id: p.id });
  toast("Shikoyat yuborildi. Bu odam sizga boshqa ko'rinmaydi.");
  after();
}

function makeCard(p, back) {
  const yes = el('div', { className: 'stamp yes sv', html: icon('heart') });
  const no = el('div', { className: 'stamp no sv', html: icon('close') });
  const card = el('div', { className: `card${back ? ' back' : ''}` },
    el('div', { className: 'pic' }, picture(p)), p.photo && marks(), el('div', { className: 'info' }, details(p)), yes, no,
    el('button', { className: 'icon flag', type: 'button', ariaLabel: 'Shikoyat', html: icon('flag'), onclick: act(() => report(p, () => { deck.shift(); drawDeck(); })) }));
  if (back) return card;

  let from = null;
  card.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    from = { x: e.clientX, id: e.pointerId };
    card.setPointerCapture(e.pointerId);
    card.classList.remove('home');
  });
  card.addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from.x;
    card.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    yes.style.opacity = Math.min(1, Math.max(0, dx / 90));
    no.style.opacity = Math.min(1, Math.max(0, -dx / 90));
  });
  const end = (e) => {
    if (!from) return;
    const dx = e.type === 'pointercancel' ? 0 : e.clientX - from.x;
    from = null;
    if (Math.abs(dx) > 90) return swipe(dx > 0);
    card.classList.add('home');
    card.style.transform = '';
    yes.style.opacity = no.style.opacity = 0;
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
  return card;
}

let swiping = false;
async function swipe(like, sup = false) {
  const p = deck[0];
  const card = $('.card:not(.back)');
  if (!p || swiping) return;
  swiping = true;
  card.classList.add('fly');
  card.style.transform = sup ? 'translateY(-130%)' : `translateX(${like ? 130 : -130}%) rotate(${like ? 18 : -18}deg)`;
  tg?.HapticFeedback?.impactOccurred(like ? 'medium' : 'light');
  try {
    const [res] = await Promise.all([api('swipe', { id: p.id, like, super: sup }), new Promise((r) => setTimeout(r, 280))]);
    if (res.limit) likeLimit();
    else {
      deck.shift();
      skipped = like ? null : p;
      if (pair?.id === p.id) pair = null;
    }
    if (sup && !res.limit && !res.gone) {
      me.supers = Math.max(0, me.supers - 1);
      if (!res.match) toast(`⭐ ${p.name} buni darhol biladi!`);
    }
    if (like && !me.sub && !res.limit && !res.gone) me.free.likes = Math.max(0, me.free.likes - 1);
    if (res.match) showMatch(res.match);
    if (res.gone) toast('Bu anketa endi mavjud emas.');
  } catch (e) {
    toast(e.message);
  }
  swiping = false;
  if (tab !== 'cards') return;
  if (!deck.length) await loadDeck().catch((e) => toast(e.message));
  drawDeck();
}

async function loadDeck() {
  const res = await api('deck');
  deck = res.people;
  pair = res.pair;
}

const undo = act(async () => {
  const { person } = await api('undo', { id: skipped.id });
  skipped = null;
  if (person) deck.unshift(person);
  else toast('Bu anketa endi mavjud emas.');
  drawDeck();
});
function superLike() {
  if (me.supers) return swipe(true, true);
  return toast(me.sub ? 'Bugungi super like tugadi, ertaga yangilanadi.' : 'Bugungi super like ishlatilgan. Obuna bilan kuniga 3 ta.');
}

// Anketaning 9 qismidan nechtasi toʻldirilgan (yosh, jins, kim, shahar doim bor).
const filled = () => [me.photo, me.about, me.interests.length, me.goal, me.quiz].filter(Boolean).length + 4;

function drawDeck() {
  if (tab !== 'cards') return;
  const done = filled();
  const top = [
    head('Tanishuv', !me.sub && el('span', { className: 'free', ariaLabel: `${me.free.likes} ta bepul like` }, sv('heart'), `${me.free.likes} ta bepul`), el('button', { className: 'icon', type: 'button', ariaLabel: 'Filtr', html: icon('filter'), onclick: openFilters })),
    // Bitta satr: joy kartaga qolsin.
    !me.quiz
      ? el('button', { className: 'fill', type: 'button', onclick: openQuiz }, sv('spark'), el('span', { className: 'mid' }, '7 savolga javob bering, kim qancha mosligini koʻrasiz'), sv('next'))
      : pair
        ? el('button', { className: 'fill pair', type: 'button', onclick: () => openPerson(pair) }, el('div', { className: 'ava' }, picture(pair)),
        el('span', { className: 'mid' }, el('b', {}, 'Bugungi juftingiz'), el('span', { className: 'hint' }, `${pair.name}, ${pair.age}${pair.fit === null ? '' : ` · ${pair.fit}% mos`}`)), sv('next'))
        : done < 9 && el('button', { className: 'fill', type: 'button', onclick: () => show('profile') },
          sv('profile'), el('span', { className: 'mid' }, `Anketangiz ${done}/9 to'ldirilgan`, el('span', { className: 'bar' }, el('i', { style: `width:${(done / 9) * 100}%` }))), sv('next')),
  ];
  if (!deck.length) {
    view.replaceChildren(...top.filter(Boolean), empty('🔎', "Hozircha yangi anketalar yo'q.",
      el('button', { className: 'btn main', type: 'button', onclick: act(async () => { await api('again'); skipped = null; await loadDeck(); drawDeck(); if (!deck.length) toast("Yangi odam qo'shilishini kuting."); }) }, "O'tkazilganlarni qayta ko'rish"),
      el('button', { className: 'btn', type: 'button', onclick: openFilters }, "Filtrni o'zgartirish")));
    return;
  }
  view.replaceChildren(...top.filter(Boolean),
    el('div', { className: 'deck' }, deck[1] && makeCard(deck[1], true), makeCard(deck[0], false)),
    el('div', { className: 'acts' },
      el('button', { type: 'button', className: 'small', ariaLabel: 'Oxirgisini qaytarish', html: icon('undo'), disabled: !skipped, onclick: undo }),
      el('button', { type: 'button', ariaLabel: "O'tkazish", html: icon('close'), onclick: () => swipe(false) }),
      el('button', { type: 'button', className: 'heart', ariaLabel: 'Yoqdi', html: icon('heart'), onclick: () => swipe(true) }),
      el('button', { type: 'button', className: `small star${me.supers ? '' : ' spent'}`, ariaLabel: `Super like, bugun ${me.supers} ta`, html: icon('star'), onclick: superLike })));
}

function likeLimit() {
  me.free.likes = 0;
  openLayer('shade', el('div', { className: 'sheet stack' },
    el('h1', {}, `${me.free.maxLikes} ta bepul ❤️ tugadi`),
    el('p', { className: 'hint' }, `Obuna bilan ❤️ ${me.free.write ? '' : 'va xabarlar '}cheksiz: ${me.plans.map((p) => `${p.days} kun ${p.price}`).join(', ')}.`),
    el('button', { className: 'btn main', type: 'button', onclick: act(async () => { closeLayer(); await buy(); }) }, sv('gem'), 'Obuna olish'),
    el('button', { className: 'btn', type: 'button', onclick: closeLayer }, 'Keyinroq')));
}

function showMatch(p) {
  tg?.HapticFeedback?.notificationOccurred('success');
  openLayer('over', el('div', { className: 'match' },
    el('h1', {}, 'Bir-biringizga yoqdingiz!'),
    el('div', { className: 'pairs' }, el('div', { className: 'face pic' }, picture(me)), el('div', { className: 'face pic' }, picture(p)), sv('heart')),
    el('p', {}, 'Endi suhbatga ruxsat bering. Ikkalangiz ham bersangiz, yozishasiz.'),
    el('div', { className: 'stack' },
      el('button', { className: 'btn main', type: 'button', onclick: () => openChat(p.id) }, sv('chats'), 'Davom etish'),
      el('button', { className: 'btn', type: 'button', onclick: closeLayer }, 'Keyinroq'))));
}

// ---------- Tanlov tugmalari va formalar ----------

// Bitta yoki bir nechta tanlanadigan tugmalar; .get() tanlanganini qaytaradi.
function chips(options, value, { many = 0 } = {}) {
  const chosen = new Set(many ? value : value === null || value === undefined ? [] : [value]);
  const box = el('div', { className: 'chips' });
  const draw = () => box.replaceChildren(...Object.entries(options).map(([k, text]) =>
    el('button', { type: 'button', className: `chip${chosen.has(k) ? ' on' : ''}`, ariaPressed: String(chosen.has(k)), onclick: () => {
      if (many) {
        if (chosen.has(k)) chosen.delete(k);
        else if (chosen.size < many) chosen.add(k);
        else toast(`${many} tagacha tanlanadi.`);
      } else {
        chosen.clear();
        chosen.add(k);
      }
      draw();
    } }, text)));
  draw();
  box.get = () => (many ? [...chosen] : [...chosen][0]);
  return box;
}
const regions = (value, none) => {
  const box = el('select', { className: 'field', ariaLabel: 'Viloyat' }, el('option', { value: '' }, none), me.options.regions.map((x) => el('option', { value: x }, x)));
  box.value = value || '';
  return box;
};
const WHO = { f: 'Qizlar', m: 'Yigitlar', any: "Farqi yo'q" };

function openFilters() {
  const want = chips(WHO, me.want);
  const num = (v, label) => el('input', { className: 'field', type: 'number', inputMode: 'numeric', min: 18, max: 99, value: v ?? '', placeholder: label, ariaLabel: `Yosh ${label}` });
  const min = num(me.filters.min, 'dan');
  const max = num(me.filters.max, 'gacha');
  const place = regions(me.filters.region, 'Hammasi');
  openLayer('shade', el('div', { className: 'sheet' },
    head('Filtr', el('button', { className: 'icon', type: 'button', ariaLabel: 'Yopish', html: icon('close'), onclick: closeLayer })),
    el('label', {}, "Kimni ko'rsatay?"), want,
    el('label', {}, 'Yoshi'), el('div', { className: 'two' }, min, max),
    el('label', {}, 'Viloyat'), place,
    el('button', { className: 'btn main wide', type: 'button', onclick: act(async () => {
      me = await api('save', { want: want.get(), filters: { min: Number(min.value) || null, max: Number(max.value) || null, region: place.value || null } });
      closeLayer();
      await loadDeck();
      drawDeck();
    }) }, "Ko'rsatish")));
}

// Rasmni telefonda kichraytirib yuboradi.
async function shrink(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error("Bu rasmni ochib bo'lmadi, boshqasini tanlang.");
  });
  const k = Math.min(1, 1080 / Math.max(bmp.width, bmp.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
}

function form(first) {
  const name = el('input', { className: 'field', maxLength: 24, value: me.name, id: 'f-name', autocomplete: 'off' });
  const age = el('input', { className: 'field', type: 'number', inputMode: 'numeric', min: 18, max: 99, value: me.age ?? '', id: 'f-age' });
  const gender = chips({ m: 'Yigit', f: 'Qiz' }, me.gender);
  const want = chips(WHO, me.want);
  const place = regions(me.region, 'Tanlang');
  place.id = 'f-region';
  const about = el('textarea', { className: 'field', rows: 3, maxLength: 300, value: me.about, placeholder: "O'zingiz haqingizda qisqacha...", id: 'f-about' });
  const goal = chips(me.options.goals, me.goal);
  const interests = chips(Object.fromEntries(me.options.interests.map((x) => [x, x])), me.interests, { many: 6 });
  return el('div', {},
    el('label', { htmlFor: 'f-name' }, 'Ismingiz'), name,
    el('label', { htmlFor: 'f-age' }, 'Yoshingiz'), age,
    el('label', {}, 'Jinsingiz'), gender,
    el('label', {}, 'Kimni qidiryapsiz?'), want,
    el('label', { htmlFor: 'f-region' }, 'Viloyatingiz'), place,
    el('label', { htmlFor: 'f-about' }, "O'zingiz haqingizda (ixtiyoriy)"), about,
    el('label', {}, 'Maqsadingiz (ixtiyoriy)'), goal,
    el('label', {}, 'Qiziqishlaringiz (6 tagacha)'), interests,
    el('button', { className: 'btn main wide', type: 'button', style: 'margin-top:20px', onclick: act(async () => {
      try {
        me = await api('save', { name: name.value, age: Number(age.value), gender: gender.get() ?? '', want: want.get() ?? '', region: place.value, about: about.value, goal: goal.get() ?? '', interests: interests.get() });
      } catch (e) {
        if (e.status === 403) await boot();
        throw e;
      }
      if (first) {
        toast('🎉 Anketangiz tayyor!');
        $('#tabs').hidden = false;
        await show(me.photo ? 'cards' : 'profile');
        if (!me.photo) toast("Endi rasm qo'shing - rasmli anketalar ko'proq yoqadi.");
      } else {
        toast('✅ Saqlandi');
        drawProfile();
      }
    }) }, first ? 'Boshlash' : 'Saqlash'));
}

// ---------- Bo'limlar ----------

async function loadLists() {
  lists = await api('matches');
  drawTabs();
}

function drawMatches() {
  const tile = (p, onclick, mark) => el('button', { className: `tile${p.sup ? ' sup' : ''}`, type: 'button', onclick },
    el('div', { className: 'pic' }, picture(p)), sv(p.sup ? 'star' : mark, `mark${p.sup ? ' sup' : mark === 'heart' ? ' like' : ''}`), el('div', { className: 'info' }, el('b', {}, title(p)), el('p', { className: 'hint' }, p.fit === null ? p.city : `💞 ${p.fit}% · ${p.city}`)));
  view.replaceChildren(...[
    head('Matchlar'),
    lists.likers.length > 0 && count('Sizni yoqtirganlar', lists.likers.length),
    lists.likers.length > 0 && el('div', { className: 'likers' }, lists.likers.map((p) => tile(p, () => openPerson(p), 'heart'))),
    lists.matches.length > 0 && count("O'zaro yoqqanlar", lists.matches.length),
    lists.matches.length > 0 && el('div', { className: 'grid' }, lists.matches.map((p) => tile(p, () => openChat(p.id), 'chats'))),
    !lists.likers.length && !lists.matches.length && empty('💞', "Hali match yo'q. Kartalarni suring va ❤️ bosing!", el('button', { className: 'btn main', type: 'button', onclick: () => show('cards') }, 'Boshlash')),
  ].filter(Boolean));
}

function openPerson(p) {
  const choose = (like, sup = false) => act(async () => {
    if (sup && !me.supers) return superLike();
    const res = await api('swipe', { id: p.id, like, super: sup });
    if (res.limit) return likeLimit();
    if (like && !me.sub) me.free.likes = Math.max(0, me.free.likes - 1);
    if (sup && !res.gone) me.supers = Math.max(0, me.supers - 1);
    deck = deck.filter((x) => x.id !== p.id);
    if (pair?.id === p.id) pair = null;
    closeLayer();
    if (res.match) showMatch(res.match);
    await loadLists();
    if (tab === 'matches') drawMatches();
    if (tab === 'cards') {
      if (!deck.length) await loadDeck();
      drawDeck();
    }
  });
  openLayer('', el('div', { id: 'view' },
    head(p.name, el('button', { className: 'icon', type: 'button', ariaLabel: 'Yopish', html: icon('close'), onclick: closeLayer })),
    el('div', { className: 'deck' }, el('div', { className: 'card' }, el('div', { className: 'pic' }, picture(p)), p.photo && marks(), el('div', { className: 'info' }, details(p)))),
    el('div', { className: 'acts' },
      el('button', { type: 'button', ariaLabel: "Yo'q", html: icon('close'), onclick: choose(false) }),
      el('button', { type: 'button', className: 'heart', ariaLabel: 'Yoqdi', html: icon('heart'), onclick: choose(true) }),
      el('button', { type: 'button', className: `small star${me.supers ? '' : ' spent'}`, ariaLabel: 'Super like', html: icon('star'), onclick: choose(true, true) }))));
}

let searchText = '';
function drawChats() {
  const rows = el('div', {});
  const fill = () => {
    const q = searchText.toLowerCase();
    const found = lists.matches.filter((p) => `${p.name} ${p.last?.text || ''}`.toLowerCase().includes(q));
    rows.replaceChildren(...found.map((p) =>
      el('button', { className: 'row', type: 'button', onclick: () => openChat(p.id) }, avatar(p),
        el('div', { className: 'mid' }, el('b', {}, p.name, p.verified && el('span', { className: 'ok' }, '✓')), el('span', { className: `hint${p.typing > Date.now() ? ' busy' : p.unread > 0 ? ' fresh' : ''}` }, p.typing > Date.now() ? 'yozmoqda...' : p.gone && !p.online ? 'Botdan chiqib ketgan' : p.last ? `${p.last.mine ? 'Siz: ' : ''}${p.last.text}` : p.allow.state === 'open' ? 'Salom deb yozing 👋' : p.allow.state === 'wait' ? '⏳ Ruxsati kutilmoqda' : '🔐 Suhbatga ruxsat bering')),
        el('div', { className: 'side' }, p.last && el('span', { className: 'hint' }, when(p.last.at)), p.unread > 0 && el('span', { className: 'badge' }, String(p.unread))))));
    if (!found.length) rows.replaceChildren(el('p', { className: 'hint center', style: 'padding:24px' }, 'Hech narsa topilmadi.'));
  };
  if (!lists.matches.length) {
    view.replaceChildren(head('Suhbatlar'), empty('💬', "O'zaro yoqqan odamlar bilan suhbat shu yerda ochiladi.", el('button', { className: 'btn main', type: 'button', onclick: () => show('cards') }, 'Tanishishni boshlash')));
    return;
  }
  fill();
  // Tepada: hozir onlaynlar va hali yozilmagan yangi matchlar.
  const top = lists.matches.filter((p) => p.online || !p.last).sort((a, b) => Boolean(b.online) - Boolean(a.online)).slice(0, 20);
  view.replaceChildren(head('Suhbatlar'),
    top.length > 0 && el('div', { className: 'rings' }, top.map((p) => el('button', { type: 'button', className: p.last ? '' : 'new', onclick: () => openChat(p.id) }, avatar(p), el('span', {}, p.last ? p.name : `${p.name} ${p.allow.state === 'open' ? '👋' : '🔐'}`)))),
    el('input', { className: 'search', type: 'search', placeholder: "Ism yoki xabar bo'yicha qidirish...", ariaLabel: 'Qidirish', value: searchText, oninput: (e) => { searchText = e.target.value; fill(); } }), rows);
}

let socket = null;
const cast = makeCast({
  el, act, api, ask, toast, picture, title, openLayer,
  closeLayer: () => {
    closeLayer();
    show(tab);
  },
  send: (data) => socket?.readyState === 1 && socket.send(JSON.stringify(data)),
  onPay: () => {
    toast('Yozish uchun obuna kerak. Tayyor iboralar va ❤️ bepul.');
  },
  onLike: async (p) => {
    const res = await api('swipe', { id: p.id, like: true });
    if (res.limit) throw new Error('Bepul ❤️ tugadi, obuna kerak.');
    if (!me.sub) me.free.likes = Math.max(0, me.free.likes - 1);
    toast(res.match ? `🎉 ${p.name} bilan bir-biringizga yoqdingiz! «Suhbat» boʻlimida ruxsat bering.` : '💘 Yuborildi!');
  },
});

async function drawLive() {
  if (!me.visible) return view.replaceChildren(head('Efir'), empty('🙈', 'Efir uchun anketangiz koʻrinadigan boʻlsin.', el('button', { className: 'btn main', type: 'button', onclick: () => show('profile') }, 'Profilni ochish')));
  const { n } = await api('streams');
  if (tab !== 'live') return undefined;
  return view.replaceChildren(head('Efir'), el('div', { className: 'air' },
    el('div', { className: 'waves', ariaHidden: 'true' }, el('i'), el('i'), el('i'), sv('live')),
    el('h1', {}, n ? `Hozir ${n} kishi jonli efirda` : 'Hozir efirda hech kim yoʻq'),
    !n && el('p', { className: 'hint' }, 'Birinchi boʻling, onlayn odamlar sizni koʻradi.'),
    el('div', { className: 'stack' },
      el('button', { className: `btn${n ? ' main' : ''}`, type: 'button', style: n ? '' : 'order:1', onclick: act(async () => cast.watch()) }, sv('eye'), 'Efirlarni koʻrish'),
      el('button', { className: `btn${n ? '' : ' main'}`, type: 'button', onclick: act(() => cast.host()) }, sv('live'), 'Oʻzim efir qilaman'),
      el('p', { className: 'hint', style: 'order:2' }, 'Yoqmasa, «Keyingisi» ni bosing yoki ekranni suring.'),
      el('button', { className: 'btn plain', type: 'button', style: 'order:3', onclick: act(async () => {
        await api('live');
        if (tg?.initData) tg.close();
        else toast('Botga qayting.');
      }) }, 'Videosiz, botda yozishib tanishish'))));
}

const board = (id) => (location.href = `./?game=${id}&from=app`);

function drawPlay() {
  if (seeking) {
    view.replaceChildren(head("O'yin"), empty(GAMES[seeking][0], `${GAMES[seeking][1]}: raqib qidirilmoqda...`, spinner(),
      el('p', { className: 'hint' }, "Onlayn odamlarga ham yozamiz. 10 soniyada odam topilmasa, kompyuter raqib 🤖 qoʻshiladi."),
      el('button', { className: 'btn', type: 'button', onclick: act(async () => { await api('stop'); seeking = null; drawPlay(); }) }, 'Bekor qilish')));
    return;
  }
  view.replaceChildren(...[head("O'yin"),
    me.game && el('button', { className: 'btn main wide', type: 'button', style: 'margin-bottom:14px', onclick: () => board(me.game) }, "▶️ Boshlangan o'yinni davom ettirish"),
    el('h2', {}, 'Ikki kishilik'),
    el('div', { className: 'games' }, Object.entries(GAMES).map(([kind, [emoji, name]]) =>
      el('button', { type: 'button', onclick: act(async () => {
        const res = await api('play', { kind });
        if (res.game) return board(res.game);
        seeking = kind;
        drawPlay();
      }) }, el('span', {}, emoji), name))),
    el('h2', {}, 'Davra oʻyinlari'),
    me.party
      ? el('button', { className: 'btn main wide', type: 'button', onclick: () => (location.href = `party?id=${me.party}&from=app`) }, '▶️ Stolga qaytish')
      : el('div', { className: 'games' }, me.tables.map(({ kind, name, icon, size }) =>
        el('button', { type: 'button', onclick: act(async () => {
          const { id } = await api('party', { kind, size });
          location.href = `party?id=${id}&from=app`;
        }) }, el('span', {}, icon), name))),
    el('div', { className: 'list', style: 'margin-top:20px' },
      item('friends', 'Doʻstlarim', () => (location.href = 'club?tab=friends&from=app')),
      item('gift', "Sovg'a, topshiriqlar va do'kon", () => (location.href = 'club?from=app'))),
    el('p', { className: 'hint center', style: 'margin-top:16px' }, "Match bilan o'ynash uchun suhbatdagi 🎲 tugmasini bosing.")].filter(Boolean));
}

function drawProfile() {
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: act(async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    toast('Rasm yuklanmoqda...');
    if (me.verified && !(await ask('Rasmni almashtirsangiz, «haqiqiy odam» belgisi olinadi va qayta tasdiqlash kerak boʻladi. Davom etaymi?'))) return;
    me = await api('photo', await shrink(f));
    toast("✅ Rasm qo'yildi");
    drawProfile();
  }) });
  const CHECK = { ok: 'Haqiqiy odam: tasdiqlangan', pending: 'Selfingiz tekshirilmoqda' };
  const shown = el('input', { type: 'checkbox', checked: me.visible, onchange: async (e) => {
    try {
      me = await api('save', { visible: e.target.checked });
      deck = [];
      toast(me.visible ? "Anketangiz ko'rinadi" : 'Anketangiz yashirildi');
    } catch (err) {
      e.target.checked = me.visible;
      toast(err.message);
    }
  } });
  const done = filled();
  view.replaceChildren(...[head('Profil'),
    el('div', { className: 'me' },
      el('button', { className: 'ring', type: 'button', style: `--p:${(done / 9) * 100}%`, ariaLabel: me.photo ? 'Rasmni almashtirish' : 'Rasm qoʻyish', onclick: () => file.click() }, el('div', { className: 'face pic' }, picture(me)), sv('camera', 'cam')), file,
      el('h1', {}, title(me)),
      el('p', { className: 'hint' }, `${me.level.icon} ${me.level.name} · anketa ${done}/9`)),
    el('div', { className: 'rates' }, Object.keys(GAMES).map((k) => el('span', { ariaLabel: `${GAMES[k][1]}: ${me.ratings[k]}` }, `${GAMES[k][0]} ${me.ratings[k]}`))),
    me.sub
      ? el('div', { className: 'gem has' }, sv('gem'), el('span', { className: 'mid' }, el('b', {}, 'Obuna yoqilgan'), el('small', {}, `${new Date(me.sub).toLocaleDateString('ru-RU')} gacha`)))
      : el('button', { className: 'gem', type: 'button', onclick: act(buy) }, sv('gem'), el('span', { className: 'mid' }, el('b', {}, 'Obuna olish'), el('small', {}, `Cheksiz like${me.free.write ? '' : ' va xabarlar'}, ${me.price.replaceAll(' ', '\u00a0')}`)), sv('next')),
    me.gender === 'm' && (me.topTill
      ? el('div', { className: 'gem has' }, el('span', { className: 'rocket' }, '🚀'), el('span', { className: 'mid' }, el('b', {}, 'Birinchi chiqyapsiz'), el('small', {}, `${new Date(me.topTill).toLocaleDateString('ru-RU')} gacha`)))
      : el('button', { className: 'gem first', type: 'button', onclick: act(() => openPay({ top: true })) }, el('span', { className: 'rocket' }, '🚀'), el('span', { className: 'mid' }, el('b', {}, 'Birinchi chiqish'), el('small', {}, `Qizlarga oldinda koʻrinasiz: ${me.topPlan.days} kun, ${me.topPlan.price.replaceAll(' ', '\u00a0')}`)), sv('next'))),
    el('div', { className: 'list' },
      item('camera', me.photo ? 'Rasmni almashtirish' : 'Rasm qoʻyish', () => file.click(), !me.photo && 'Rasmli anketalar koʻproq yoqadi'),
      me.photo && item('trash', 'Rasmni oʻchirish', act(async () => {
        if (!(await ask('Rasm oʻchirilsinmi?'))) return;
        me = await api('photodel');
        drawProfile();
      })),
      CHECK[me.check] ? el('div', { className: 'item' }, sv('badge'), el('span', { className: 'mid' }, CHECK[me.check])) : item('badge', me.check === 'rejected' ? 'Tasdiqlanmadi, qayta urinish' : '«Haqiqiy odam» ✓ belgisini olish', act(openVerify)),
      item('spark', me.quiz ? 'Moslik javoblarim' : 'Moslik savollari', openQuiz, me.quiz ? 'Oʻzgartirish mumkin' : '7 ta savol, kim mosligini koʻrasiz'),
      el('label', { className: 'switch' }, "Anketam boshqalarga ko'rinsin", shown)),
    me.gifts.length > 0 && el('h2', {}, "Sizga kelgan sovg'alar"),
    me.gifts.length > 0 && el('div', { className: 'chips' }, me.gifts.map((g) => el('span', { className: 'chip' }, `${me.options.gifts[g.gift].title} × ${g.n}`))),
    el('div', { className: 'box' }, el('h2', {}, 'Anketam'), form(false))].filter(Boolean));
}

const buy = () => openPay();

// ---------- Moslik savollari ----------

function openQuiz() {
  const answers = me.quiz ? [...me.quiz] : [];
  const { quiz } = me.options;
  const step = (i) => {
    const [text, ...options] = quiz[i];
    const pick = (n) => act(async () => {
      answers[i] = n;
      if (i < quiz.length - 1) return step(i + 1);
      me = await api('save', { quiz: answers });
      closeLayer();
      toast('💞 Tayyor! Endi har bir odamda moslik foizi chiqadi.');
      await loadDeck();
      loadLists().catch(() => {});
      return tab === 'profile' ? drawProfile() : drawDeck();
    });
    openLayer('', el('div', { id: 'view' },
      head(`${i + 1} / ${quiz.length}`, el('button', { className: 'icon', type: 'button', ariaLabel: 'Yopish', html: icon('close'), onclick: closeLayer })),
      el('span', { className: 'bar' }, el('i', { style: `width:${((i + 1) / quiz.length) * 100}%` })),
      el('div', { className: 'quiz' }, el('h1', {}, text), options.map((o, n) => el('button', { className: `btn${answers[i] === n ? ' main' : ''}`, type: 'button', onclick: pick(n) }, o)),
        i > 0 && el('button', { className: 'btn plain', type: 'button', onclick: () => step(i - 1) }, '‹ Oldingi savol'))));
  };
  step(0);
}

// ---------- Haqiqiy odam belgisi ----------

async function openVerify() {
  const { state, pose } = await api('verify');
  if (!pose) {
    me.check = state;
    return drawProfile();
  }
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: act(async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    toast('Yuborilmoqda...');
    me = await api('selfie', await shrink(f));
    closeLayer();
    toast(me.check === 'ok' ? '✅ Anketangizga ✓ belgisi qoʻyildi!' : '✅ Yuborildi. Admin tekshirgach xabar keladi.');
    if (tab === 'profile') drawProfile();
  }) });
  file.setAttribute('capture', 'user');
  return openLayer('shade', el('div', { className: 'sheet stack' },
    el('h1', {}, 'Haqiqiy odam belgisi'),
    el('p', {}, 'Hozir shu holatda selfi oling:'),
    el('p', { className: 'panel pose' }, pose),
    el('p', { className: 'hint' }, 'Yuzingiz aniq koʻrinsin. Selfini faqat admin koʻradi va anketangizdagi rasm bilan solishtiradi, boshqalarga chiqmaydi.'),
    el('button', { className: 'btn main', type: 'button', onclick: () => file.click() }, sv('camera'), 'Selfi olish'), file,
    el('button', { className: 'btn', type: 'button', onclick: closeLayer }, 'Keyinroq')));
}

// ---------- Suhbat ----------

const THEMES = { pink: 'Pushti', blue: 'Koʻk', green: 'Yashil', sunset: 'Shafaq', dark: 'Qora' };
const themeOf = () => {
  try {
    const t = localStorage.getItem('oyin-fon');
    return Object.hasOwn(THEMES, t || '') ? t : 'pink';
  } catch {
    return 'pink';
  }
};
const drafts = new Map(); // yozib tugatilmagan matnlar (ilova yopilguncha)
const buzz = () => tg?.HapticFeedback?.impactOccurred?.('light');

function lastSeen(peer) {
  if (peer.online) return 'onlayn';
  if (peer.gone) return 'botdan chiqib ketgan';
  if (!peer.seen) return peer.city || '';
  const min = Math.floor((Date.now() - peer.seen) / 60000);
  if (min < 5) return 'hozirgina kirgan';
  if (min < 60) return `${min} daqiqa oldin kirgan`;
  const day = dayName(peer.seen).toLowerCase();
  return day === 'bugun' || day === 'kecha' ? `${day} ${hour(peer.seen)} da kirgan` : `${day} kuni kirgan`;
}

async function openChat(id) {
  const log = el('div', { className: 'log' }, spinner());
  const unread = lists.matches.find((p) => p.id === id)?.unread || 0;
  chat = { id, lastId: 0, log, read: 0, nodes: new Map(), wait: [], line: Promise.resolve(), missed: 0 };
  const mine = chat;
  const box = el('div', { className: 'chat' }, log);
  box.dataset.fon = themeOf();
  openLayer('', box);
  try {
    const { peer, messages, read, allow } = await api('messages', { id });
    if (chat !== mine) return;
    log.replaceChildren();
    chat.read = read;
    chat.peer = peer;
    chat.allow = allow;
    const ready = allow.state === 'open';
    if (!ready) log.append(askAllow(peer, allow));
    else if (!messages.length) log.append(openers());
    chat.calm = lastSeen(peer);
    chat.dots = el('div', { className: 'msg typing', ariaLabel: 'yozmoqda' }, el('i'), el('i'), el('i'));
    chat.down = el('button', { className: 'down', type: 'button', ariaLabel: 'Oxirgi xabarga', hidden: true, html: icon('down'), onclick: () => log.scrollTo({ top: 1e7, behavior: 'smooth' }) });
    log.onscroll = () => {
      if (atEnd()) mine.missed = 0;
      drawDown(mine);
    };
    box.replaceChildren(
      el('div', { className: 'top' },
        el('button', { className: 'icon', type: 'button', ariaLabel: 'Orqaga', html: icon('back'), onclick: () => { closeLayer(); show(tab); } }),
        avatar(peer), el('div', { className: 'mid' }, el('div', { className: 'name' }, el('b', {}, peer.name), title(peer)[1]), el('span', { className: `hint${peer.online ? ' on' : ''}`, id: 'state' }, chat.calm)),
        ready && el('button', { className: 'icon', type: 'button', ariaLabel: "O'yinga chaqirish", html: icon('play'), onclick: () => pickGame(peer) }),
        el('button', { className: 'icon', type: 'button', ariaLabel: 'Boshqa', html: icon('more'), onclick: () => chatMenu(peer) })),
      el('div', { className: 'room' }, log, chat.down), ready ? writer(id) : allowBar(peer, allow));
    append(messages, unread);
    if (!ready) log.scrollTop = 0;
    // Klaviatura yoki javob oynasi ochilsa, oxirgi xabar koʻrinib tursin.
    let tall = log.clientHeight;
    new ResizeObserver(() => {
      const less = tall - log.clientHeight;
      tall = log.clientHeight;
      if (less > 0) log.scrollTop += less;
      drawDown(mine);
    }).observe(log);
  } catch (e) {
    toast(e.message);
    if (chat === mine) closeLayer();
  }
}

// Yoqishgandan keyin: maxfiylik eslatmasi, soʻng ruxsat. Ikkalasi ham rozi boʻlmaguncha yozib boʻlmaydi.
const SAFE = [
  ['📵', 'Telefon raqam, Telegram va Instagram nikini yuborib boʻlmaydi. Manzil va ish joyingizni ham yozmang.'],
  ['💳', 'Karta raqami, SMS kod va parolni hech kimga bermang.'],
  ['💸', 'Pul soʻrasa, bermang. Bunday odamni shikoyat qiling.'],
  ['📷', 'Shaxsiy rasm yubormang: himoya bor, lekin ekranni boshqa telefon bilan ham suratga olish mumkin.'],
  ['🙈', 'Telegram profilingiz bu yerda koʻrinmaydi.'],
  ['🚫', 'Yoqmasa, tepadagi ⋯ orqali bloklaysiz. Shikoyat boʻlsa, admin oxirgi xabarlarni koʻradi.'],
];
function askAllow(peer, { state, their }) {
  const wait = state === 'wait';
  return el('div', { className: 'allow' },
    el('div', { className: 'two' }, avatar(me), el('span', {}, wait ? '⏳' : '🔐'), avatar(peer)),
    el('h1', {}, wait ? 'Siz ruxsat berdingiz' : 'Maxfiylik eslatmasi'),
    el('p', { className: 'hint' }, wait ? `${peer.name} ham ruxsat bersa, yozishish ochiladi.` : their ? `${peer.name} siz bilan yozishishga ruxsat berdi. Avval buni oʻqing:` : 'Bir-biringizga yoqdingiz! Yozishishdan oldin oʻqing:'),
    el('ul', {}, SAFE.map(([mark, text]) => el('li', {}, el('span', {}, mark), text))));
}
function allowBar(peer, { state }) {
  if (state === 'wait') return el('div', { className: 'write' }, el('p', { className: 'hint waiting' }, `⏳ ${peer.name}ning ruxsati kutilmoqda`));
  return el('div', { className: 'write' },
    el('button', { className: 'btn', type: 'button', onclick: act(async () => {
      if (!(await ask(`${peer.name} bilan yozishmaysizmi? U matchlaringizdan ham oʻchadi.`))) return;
      await api('unmatch', { id: peer.id });
      closeLayer();
      await show('chats');
    }) }, 'Rad etish'),
    el('button', { className: 'btn main', type: 'button', onclick: act(async () => {
      await api('allow', { id: peer.id });
      tg?.HapticFeedback?.notificationOccurred?.('success');
      await openChat(peer.id);
      await loadLists();
    }) }, '✅ Ruxsat beraman'));
}
const atEnd = () => chat.log.scrollHeight - chat.log.scrollTop - chat.log.clientHeight < 120;
function drawDown(c) {
  if (chat !== c || !c.down) return;
  c.down.hidden = atEnd();
  c.down.querySelector('.badge')?.remove();
  if (c.missed) c.down.append(el('span', { className: 'badge' }, String(c.missed)));
}
// "yozmoqda" - tepada yozuv, pastda sakrayotgan uch nuqta.
function typing(c, on) {
  clearTimeout(c.calmer);
  if (chat !== c || !c.dots) return;
  $('#state').textContent = on ? 'yozmoqda...' : c.calm;
  if (!on) return c.dots.remove();
  const end = atEnd();
  c.log.append(c.dots);
  if (end) c.log.scrollTop = 1e7;
  c.calmer = setTimeout(() => typing(c, false), 4000);
}

// Qaysi xabarga javob yozilayotgani yozish joyi tepasida turadi.
function setReply(m) {
  const form = layer.querySelector('.write');
  if (m && !form?.querySelector('.field')) return toast(form?.classList.contains('rec') ? 'Avval ovozni yuboring.' : 'Yozish uchun obuna kerak.');
  layer.querySelector('.replying')?.remove();
  chat.reply = m;
  if (!m) return undefined;
  form.before(el('div', { className: 'replying' }, el('span', { className: 'mark', html: icon('reply') }),
    el('div', { className: 'mid' }, el('b', {}, m.mine ? 'Oʻzingizga javob' : chat.peer.name), el('span', {}, brief(m))),
    el('button', { type: 'button', className: 'icon', ariaLabel: 'Bekor qilish', html: icon('close'), onclick: () => setReply(null) })));
  return form.querySelector('.field').focus();
}
const brief = (m) => ({ voice: '🎤 Ovozli xabar', pic: '📷 Rasm', gift: '🎁 Sovgʻa', game: '🎲 Oʻyinga taklif' })[m.kind] || m.text;
const replyHead = () => (chat?.reply ? { 'X-Reply': String(chat.reply.id) } : {});

// Bo'sh suhbat: tayyor savolni bossa, yozish joyiga tushadi.
function openers() {
  const list = [...me.options.openers].sort(() => Math.random() - 0.5);
  const box = el('div', { className: 'openers' });
  const draw = () => {
    list.push(...list.splice(0, 3));
    box.replaceChildren(...list.slice(0, 3).map((text) => el('button', { type: 'button', className: 'btn', onclick: () => {
      const input = layer.querySelector('.write .field');
      if (!input) return toast('Yozish uchun obuna kerak.');
      input.value = text;
      input.dispatchEvent(new Event('input'));
      return input.focus();
    } }, text)), el('button', { type: 'button', className: 'btn plain', onclick: draw }, '🔄 Boshqa savollar'));
  };
  draw();
  return el('div', { id: 'nomsg', className: 'center' }, el('p', { className: 'hint' }, 'Hali xabar yoʻq. Shu savollardan biri bilan boshlang yoki oʻyinga chaqiring:'), box);
}

const writesFree = () => me.sub || me.free.write; // obuna yoki qizlar imtiyozi
const msgsLeft = () => ([chat?.peer?.gender, chat?.peer?.figure].includes('f') ? me.free.girls : me.free.msgs); // yigitdan qizga bepul xabar yoʻq

function writer(id) {
  if (!writesFree() && !msgsLeft()) {
    return el('div', { className: 'write' }, el('button', { className: 'btn main wide', type: 'button', onclick: act(buy) }, `🔒 Xabar yozish - obuna ${me.price}`));
  }
  const input = el('textarea', { className: 'field', rows: 1, maxLength: 1000, placeholder: writesFree() ? 'Xabar...' : `Xabar... (${msgsLeft()} ta bepul)`, ariaLabel: 'Xabar', autocomplete: 'off', enterKeyHint: 'send', value: drafts.get(id) || '' });
  // Bosilganda klaviatura yopilib ketmasin.
  const send = el('button', { className: 'go', onpointerdown: (e) => e.preventDefault(), onmousedown: (e) => e.preventDefault() });
  let typedAt = 0;
  const fit = () => {
    const has = Boolean(input.value.trim());
    send.innerHTML = icon(has ? 'send' : 'mic');
    send.ariaLabel = has ? 'Yuborish' : 'Ovoz yozish';
    send.classList.toggle('has', has);
    input.style.height = 'auto';
    if (input.value) input.style.height = `${Math.min(input.scrollHeight + 2, 132)}px`;
    return has;
  };
  input.addEventListener('input', () => {
    drafts.set(id, input.value);
    if (fit() && Date.now() - typedAt > 3000) {
      typedAt = Date.now();
      api('typing', { id }).catch(() => {});
    }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    if (input.value.trim()) form.requestSubmit();
  });
  requestAnimationFrame(fit);
  fit();
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => {
    const f = file.files[0];
    file.value = '';
    if (f) act(() => sendPic(id, f, form))();
  } });
  const plus = el('button', { className: 'icon', type: 'button', ariaLabel: 'Qoʻshish', html: icon('plus'), onclick: () => attach(file) });
  const gift = el('button', { className: 'gifting', type: 'button', ariaLabel: "Sovg'a yuborish", html: icon('gift'), onclick: () => pickGift(chat.peer) });
  const form = el('form', { className: 'write', onsubmit: (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return startVoice(id, form);
    const mine = chat;
    const reply = mine.reply;
    input.value = '';
    input.dispatchEvent(new Event('input'));
    setReply(null);
    // Xabar darrov koʻrinadi, server javobi kelguncha soat belgisi turadi.
    const wait = { text, node: bubble({ kind: 'text', text, mine: true, at: Date.now(), react: [], reply: reply && { id: reply.id, mine: reply.mine, text: brief(reply) } }) };
    wait.node.classList.add('tail', 'pending');
    wait.node.querySelector('.tick').textContent = '🕓';
    mine.wait.push(wait);
    $('#nomsg')?.remove();
    mine.log.append(wait.node);
    mine.log.scrollTop = 1e7;
    // Tez-tez yozilganda tartib buzilmasin: navbat bilan ketadi.
    mine.line = mine.line.then(() => deliver(mine, wait, reply));
    return undefined;
  } }, plus, file, el('div', { className: 'pill' }, input, gift), send);
  return form;
}

async function deliver(c, wait, reply) {
  const { id } = c;
  try {
    await api('say', { id, text: wait.text, reply: reply?.id });
    if (chat === c) await refreshChat().catch(() => {});
  } catch (err) {
    // Ketmagan matn yozish joyiga qaytadi.
    drafts.set(id, [wait.text, drafts.get(id)].filter(Boolean).join('\n'));
    const input = chat === c && layer.querySelector('.write .field');
    if (input) {
      input.value = drafts.get(id);
      input.dispatchEvent(new Event('input'));
      if (reply && !c.reply) setReply(reply);
    }
    if (err.status !== 402) return toast(err.message);
  } finally {
    wait.node.remove();
    c.wait = c.wait.filter((w) => w !== wait);
  }
  if (writesFree()) return undefined;
  me = await api('me').catch(() => me);
  const form = chat === c && layer.querySelector('.write');
  const input = form && form.querySelector('.field');
  if (!input) return undefined;
  // Bepul xabar qolgan bo'lsa maydon joyida turadi, klaviatura yopilmasin.
  if (msgsLeft()) input.placeholder = `Xabar... (${msgsLeft()} ta bepul)`;
  else {
    setReply(null);
    form.replaceWith(writer(id));
  }
  return undefined;
}

// "+" tugmasi: rasm, oʻyin, sovgʻa, tayyor savol.
function attach(file) {
  const { peer } = chat;
  const item = (cls, emoji, text, fn) => (close) => el('button', { type: 'button', className: cls, onclick: () => { close(); fn(); } }, el('span', {}, emoji), text);
  sheetOver((close) => el('div', { className: 'adds' }, [
    item('a1', '📷', 'Rasm', () => file.click()), item('a2', '🎲', 'Oʻyin', () => pickGame(peer)),
    item('a3', '🎁', 'Sovgʻa', () => pickGift(peer)), item('a4', '💡', 'Savol', () => {
      const input = layer.querySelector('.write .field');
      const list = me.options.openers.filter((t) => t !== input.value);
      input.value = list[Math.floor(Math.random() * list.length)];
      input.dispatchEvent(new Event('input'));
      input.focus();
    })].map((f) => f(close))));
}

// Yuborishdan oldin rasm ko'rsatiladi: adashib boshqasi ketib qolmasin.
async function sendPic(id, file, form) {
  const blob = await shrink(file);
  if (chat?.id !== id) return;
  const src = URL.createObjectURL(blob);
  const img = el('img', { className: 'preview', src, alt: 'Yuboriladigan rasm', onload: () => URL.revokeObjectURL(src) });
  sheetOver(img, (close) => {
    const go = el('button', { className: 'btn main wide', type: 'button', onclick: act(async () => {
      go.disabled = true;
      go.textContent = 'Yuborilmoqda...';
      try {
        await api('pic', blob, { 'X-Peer': id, ...replyHead() });
        if (chat?.id === id) setReply(null);
        close();
        await refreshChat();
      } catch (e) {
        go.disabled = false;
        go.textContent = '📷 Yuborish';
        if (e.status !== 402) throw e;
        close();
      }
      if (writesFree()) return;
      me = await api('me');
      const input = form.querySelector('.field');
      if (msgsLeft()) input.placeholder = `Xabar... (${msgsLeft()} ta bepul)`;
      else form.replaceWith(writer(id));
    }) }, '📷 Yuborish');
    return go;
  }, (close) => el('button', { className: 'btn', type: 'button', onclick: close }, 'Bekor qilish'));
}

// Boshqaning rasmi suhbatda doim xira: ochib, bosib turganda koʻrinadi, qoʻl olinsa yana yopiladi.
function chatPic(m) {
  const img = el('img', { src: m.url, alt: m.mine ? 'Siz yuborgan rasm' : 'Rasm', draggable: false });
  const box = el('button', { type: 'button', className: `chatpic${m.mine ? '' : ' veil'}`, onclick: () => bigPic(m) }, img, !m.mine && el('span', {}, '📷 Koʻrish uchun bosing'));
  img.onerror = () => box.replaceChildren(el('span', {}, 'Rasm ochilmadi'));
  return box;
}
function bigPic(m) {
  const { peer } = chat;
  const img = el('img', { src: m.url, alt: 'Rasm', draggable: false });
  const frame = el('div', { className: `hold${m.mine ? ' on' : ''}` }, img, marks(), !m.mine && el('span', { className: 'press' }, '👆 Koʻrish uchun bosib turing'));
  if (!m.mine) {
    const see = (on) => () => frame.classList.toggle('on', on);
    frame.onpointerdown = see(true);
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) frame.addEventListener(type, see(false));
  }
  const shade = el('div', { className: 'bigpic' }, frame,
    el('div', { className: 'row' },
      el('button', { className: 'btn', type: 'button', onclick: () => shade.remove() }, 'Yopish'),
      !m.mine && el('button', { className: 'btn', type: 'button', onclick: act(() => report(peer, async () => {
        closeLayer();
        await show('chats');
      })) }, '🚫 Shikoyat')));
  layer.append(shade);
}

async function startVoice(id, form) {
  if (form.busy) return;
  form.busy = true;
  let rec;
  try {
    rec = await record(me.options.voiceMax);
  } catch (e) {
    return toast(e.message);
  } finally {
    form.busy = false;
  }
  if (chat?.id !== id) return rec.cancel(); // ruxsat berguncha suhbat yopildi
  const at = Date.now();
  const time = el('span', { className: 'mid' }, '0:00');
  const setTime = (text) => time.replaceChildren(el('i', { className: 'rec-dot' }), text);
  const back = () => {
    clearInterval(timer);
    if (box.isConnected) box.replaceWith(writer(id));
  };
  const finish = act(async () => {
    clearInterval(timer);
    send.disabled = stop.disabled = true;
    time.textContent = 'Yuborilmoqda...';
    try {
      const { blob, sec } = await rec.stop();
      if (sec < 1) throw new Error('Juda qisqa, biroz uzunroq gapiring.');
      await api('voice', blob, { 'X-Peer': id, ...replyHead() });
      if (chat?.id === id) setReply(null);
      if (!writesFree()) me = await api('me');
      await refreshChat();
    } catch (e) {
      if (e.status !== 402) throw e;
      me = await api('me');
    } finally {
      back();
    }
  });
  const stop = el('button', { className: 'icon', type: 'button', ariaLabel: 'Bekor qilish', html: icon('trash'), onclick: () => { rec.cancel(); back(); } });
  const send = el('button', { className: 'go has', type: 'button', ariaLabel: 'Ovozni yuborish', html: icon('send'), onclick: finish });
  const box = el('div', { className: 'write rec' }, stop, time, send);
  const timer = setInterval(() => {
    if (!box.isConnected) { // suhbatdan chiqib ketdi
      clearInterval(timer);
      return rec.cancel();
    }
    const s = (Date.now() - at) / 1000;
    setTime(`${clock(s)} / ${clock(me.options.voiceMax)}`);
    return s >= me.options.voiceMax && finish();
  }, 250);
  form.replaceWith(box);
}

function append(messages, unread = 0) {
  const fresh = messages.filter((m) => m.id > chat.lastId);
  if (!fresh.length) return;
  const first = !chat.lastId;
  const stay = first || atEnd() || fresh.some((m) => m.mine);
  $('#nomsg')?.remove();
  chat.dots.remove();
  chat.lastId = fresh.at(-1).id;
  for (const m of fresh) {
    const node = bubble(m);
    if (!first) node.classList.add('in');
    chat.nodes.set(m.id, { m, node });
    drawReacts(m, node);
    if (m.kind !== 'game') touch(m, node);
    // Oʻzim hozir yuborgan boʻlsam, vaqtinchalik koʻrinishi oʻrniga oʻtadi.
    const at = m.mine ? chat.wait.findIndex((w) => w.text === m.text) : -1;
    if (at >= 0) chat.wait.splice(at, 1)[0].node.remove();
    if (chat.wait.length) chat.wait[0].node.before(node);
    else chat.log.append(node);
  }
  arrange();
  ticks();
  const theirs = unread ? fresh.filter((m) => !m.mine).slice(-unread)[0] : null;
  if (theirs) {
    const line = el('div', { className: 'news' }, 'Yangi xabarlar');
    chat.nodes.get(theirs.id).node.before(line);
    chat.log.scrollTop = line.offsetTop - 60;
  } else if (stay) chat.log.scrollTop = 1e7;
  else chat.missed += fresh.length;
  drawDown(chat);
}

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const hour = (ms) => new Date(ms).toTimeString().slice(0, 5);
function dayName(ms) {
  const d = new Date(ms);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Bugun';
  if (d.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString()) return 'Kecha';
  return `${d.getDate()}-${MONTHS[d.getMonth()]}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
}
// Kun yozuvlari va bir odamning ketma-ket xabarlarini guruhlash.
function arrange() {
  chat.log.querySelectorAll('.day').forEach((d) => d.remove());
  let prev = null;
  for (const it of chat.nodes.values()) {
    const day = dayName(it.m.at);
    const same = prev && day === prev.day;
    if (!same) it.node.before(el('div', { className: 'day' }, day));
    const joined = same && prev.m.mine === it.m.mine && it.m.at - prev.m.at < 5 * 60000;
    it.node.classList.toggle('join', Boolean(joined));
    if (joined) prev.node.classList.remove('tail');
    it.node.classList.add('tail');
    prev = { ...it, day };
  }
}
function drop(id) {
  const it = chat.nodes.get(id);
  if (!it) return;
  it.node.remove();
  chat.nodes.delete(id);
  if (chat.reply?.id === id) setReply(null);
  for (const { m, node } of chat.nodes.values()) {
    if (m.reply?.id !== id) continue;
    m.reply.id = 0;
    node.querySelector('.quote').lastChild.textContent = 'Oʻchirilgan xabar';
  }
  arrange();
  drawDown(chat);
}

// Bosish - amallar, ikki marta bosish - ❤️, chapga surish - javob berish.
function touch(m, node) {
  let from = null;
  let dx = 0;
  let slid = false;
  let tap = null;
  let hold = null;
  const end = () => {
    clearTimeout(hold);
    if (!from) return;
    from = null;
    node.classList.remove('slide');
    node.style.transform = '';
    if (dx <= -52) {
      buzz();
      setReply(m);
    }
    dx = 0;
  };
  node.addEventListener('pointerdown', (e) => {
    slid = false;
    if (e.button) return;
    hold = setTimeout(() => { // bosib turish: rasm va ovozda ham amallar ochiladi
      slid = true;
      from = null;
      buzz();
      actions(m, node);
    }, 480);
    if (e.target.closest('.line')) return;
    from = { x: e.clientX, y: e.clientY };
  });
  node.addEventListener('pointermove', (e) => {
    if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) clearTimeout(hold);
    if (!from) return;
    const x = e.clientX - from.x;
    if (!slid && (Math.abs(x) < 12 || Math.abs(x) < Math.abs(e.clientY - from.y) * 1.5)) return;
    clearTimeout(hold);
    if (!slid) node.setPointerCapture?.(e.pointerId);
    slid = true;
    dx = Math.max(-76, Math.min(0, x));
    node.classList.add('slide');
    node.style.transform = `translateX(${dx}px)`;
  });
  node.addEventListener('pointerup', end);
  node.addEventListener('pointercancel', () => {
    dx = 0;
    end();
  });
  node.addEventListener('contextmenu', (e) => e.preventDefault());
  node.addEventListener('click', (e) => {
    if (slid) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    if (e.target.closest('button')) return;
    if (tap) {
      clearTimeout(tap);
      tap = null;
      react(m, node, m.my === '❤️' ? null : '❤️').catch((err) => toast(err.message));
      return;
    }
    tap = setTimeout(() => {
      tap = null;
      if (node.isConnected) actions(m, node);
    }, 230);
  }, true);
}

// Bitta belgi - yuborildi, ikkita - o'qildi.
function ticks() {
  for (const { m, node } of chat.nodes.values()) {
    const tick = node.querySelector('.tick');
    if (tick) {
      tick.textContent = m.id <= chat.read ? '✓✓' : '✓';
      tick.ariaLabel = m.id <= chat.read ? 'oʻqildi' : 'yuborildi';
    }
  }
}
function drawReacts(m, node) {
  node.querySelector('.got')?.remove();
  node.classList.toggle('liked', m.react.length > 0);
  if (m.react.length) node.append(el('span', { className: 'got' }, [...new Set(m.react)].join(''), m.react.length > 1 && m.react[0] === m.react[1] && el('small', {}, '2')));
}
async function react(m, node, emoji) {
  buzz();
  m.react = (await api('react', { id: chat.id, msg: m.id, emoji })).react;
  m.my = emoji;
  drawReacts(m, node);
}
function actions(m, node) {
  const line = (name, text, fn, cls = '') => (close) => el('button', { type: 'button', className: `line-btn ${cls}`, onclick: act(async () => { close(); await fn(); }) }, el('span', { html: icon(name) }), text);
  sheetOver(
    (close) => el('div', { className: 'reacts' }, me.options.reacts.map((emoji) => el('button', { type: 'button', className: m.my === emoji ? 'on' : '', ariaLabel: `Reaksiya ${emoji}`, onclick: act(async () => {
      close();
      await react(m, node, m.my === emoji ? null : emoji);
    }) }, emoji))),
    line('reply', 'Javob berish', () => setReply(m)),
    m.kind === 'text' && line('copy', 'Nusxa olish', async () => {
      await navigator.clipboard.writeText(m.text).catch(() => { throw new Error('Nusxa olib boʻlmadi.'); });
      toast('Nusxa olindi');
    }),
    m.mine && m.kind !== 'gift' && line('trash', 'Ikkalamizdan ham oʻchirish', async () => {
      const c = chat;
      await api('erase', { id: c.id, msg: m.id });
      if (chat === c) drop(m.id);
    }, 'red'));
}

// Faqat 1-3 ta emojidan iborat xabar katta, pufakchasiz chiqadi.
function jumbo(text) {
  if (text.length > 24 || !/^[\p{Extended_Pictographic}\p{Emoji_Component}\s]+$/u.test(text) || /[\d#*]/.test(text)) return false;
  return (window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(text.replace(/\s/g, ''))].length : text.length / 2) <= 3;
}
function quote(m) {
  return el('button', { type: 'button', className: 'quote', onclick: () => {
    const it = chat.nodes.get(m.reply.id);
    if (!it) return;
    it.node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    it.node.classList.remove('flash');
    void it.node.offsetWidth;
    it.node.classList.add('flash');
  } }, m.reply.id > 0 && el('b', {}, m.reply.mine ? 'Siz' : chat.peer.name), el('span', {}, m.reply.text));
}
function bubble(m) {
  const time = el('time', {}, hour(m.at), m.mine && el('span', { className: 'tick' }));
  const box = (cls, ...kids) => el('div', { className: `msg${cls}${m.mine ? ' mine' : ''}` }, m.reply && quote(m), ...kids, time);
  if (m.kind === 'gift') {
    const g = me.options.gifts[m.text];
    return box(' gift', el('span', {}, g.emoji), g.name);
  }
  if (m.kind === 'voice') return box('', player(m.url, m.sec, (tag, text = '') => el(tag, {}, text)));
  if (m.kind === 'pic') return box(' photo', chatPic(m));
  if (m.kind !== 'game') return box(!m.reply && jumbo(m.text) ? ' jumbo' : '', el('span', { className: 'words' }, m.text));
  const [kind, code] = m.text.split(':');
  return box(' invite', el('div', { className: 'play' }, el('span', {}, GAMES[kind][0]), el('div', {}, el('b', {}, GAMES[kind][1]), m.mine ? 'Taklif yuborildi' : 'Oʻynaymizmi?')),
    !m.mine && el('button', { className: 'btn main wide', type: 'button', onclick: act(async () => board((await api('accept', { code })).game)) }, 'Qabul qilish'));
}

async function refreshChat() {
  const mine = chat;
  if (!mine) return;
  const { messages, read, allow } = await api('messages', { id: mine.id, after: mine.lastId });
  if (chat !== mine || !mine.allow) return;
  if (allow.state !== mine.allow.state || allow.their !== mine.allow.their) {
    if (allow.state === 'open') toast(`✅ ${mine.peer.name} ham ruxsat berdi. Yozing!`);
    await openChat(mine.id);
    return;
  }
  mine.read = Math.max(mine.read, read);
  append(messages);
  ticks();
}

// Suhbat ustida ochiladigan kichik oyna.
function sheetOver(...kids) {
  const shade = el('div', { className: 'shade', style: 'position:fixed;inset:0;z-index:4;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(4,4,14,.8)', onclick: (e) => e.target === shade && shade.remove() });
  shade.append(el('div', { className: 'sheet stack' }, ...kids.filter(Boolean).map((k) => (typeof k === 'function' ? k(() => shade.remove()) : k))));
  (layer.firstChild ? layer : document.body).append(shade);
}

function pickGame(peer) {
  sheetOver(el('h1', {}, `${peer.name}ni o'yinga chaqirish`),
    (close) => el('div', { className: 'games' }, Object.entries(GAMES).map(([kind, [emoji, name]]) =>
      el('button', { type: 'button', onclick: act(async () => {
        await api('invite', { id: peer.id, kind });
        close();
        await refreshChat();
      }) }, el('span', {}, emoji), name))));
}

function pickGift(peer) {
  sheetOver(el('h1', {}, `${peer.name}ga sovg'a`),
    el('p', { className: 'hint' }, "Suhbatda rasm bo'lib chiqadi (haqiqiy buyum emas). To'lov tasdiqlangach yetkaziladi."),
    (close) => el('div', { className: 'games gifts' }, Object.entries(me.options.gifts).map(([gift, g]) =>
      el('button', { type: 'button', onclick: act(async () => {
        await openPay({ gift, id: peer.id });
        close();
      }) }, el('span', {}, g.emoji), g.name, el('small', { className: 'hint' }, g.cost)))),
    (close) => el('button', { className: 'btn', type: 'button', onclick: close }, 'Yopish'));
}

function chatMenu(peer) {
  const leave = async () => {
    closeLayer();
    await show('chats');
  };
  const box = layer.querySelector('.chat');
  sheetOver(
    el('b', {}, '🎨 Suhbat foni'),
    el('div', { className: 'fons' }, Object.entries(THEMES).map(([k, name]) => el('button', { type: 'button', className: k === box.dataset.fon ? 'on' : '', onclick: (e) => {
      box.dataset.fon = k;
      try {
        localStorage.setItem('oyin-fon', k);
      } catch { /* xotira yopiq: shu safar uchun yetadi */ }
      e.currentTarget.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
    } }, el('i', { className: `fon-${k}` }), name))),
    el('button', { className: 'btn', type: 'button', onclick: act(async () => {
      if (!(await ask(`${peer.name} bilan suhbatni o'chirasizmi?`))) return;
      await api('unmatch', { id: peer.id });
      await leave();
    }) }, "💔 Suhbatni o'chirish"),
    el('button', { className: 'btn', type: 'button', onclick: act(() => report(peer, leave)) }, '🚫 Shikoyat va bloklash'),
    (close) => el('button', { className: 'btn', type: 'button', onclick: close }, 'Yopish'));
}

// ---------- Boshqaruv ----------

const TABS = { cards: 'Tanishuv', matches: 'Matchlar', chats: 'Suhbat', live: 'Efir', play: "O'yin", profile: 'Profil' };

function drawTabs() {
  const count = { matches: lists.likers.length, chats: lists.matches.reduce((n, p) => n + p.unread + (p.allow.state === 'ask' ? 1 : 0), 0) };
  $('#tabs').replaceChildren(...Object.entries(TABS).map(([k, text]) => {
    const b = el('button', { type: 'button', className: k === tab ? 'on' : '', html: icon(k), onclick: () => show(k) });
    b.append(el('span', {}, text));
    if (count[k]) b.append(el('span', { className: 'badge' }, String(count[k])));
    return b;
  }));
}

async function show(name) {
  tab = name;
  drawTabs();
  view.scrollTop = 0;
  try {
    if (name === 'cards') {
      if (!me.visible) {
        view.replaceChildren(head('Tanishuv'), empty('🙈', 'Anketangiz yashirilgan. Boshqalarni koʻrish uchun uni yoqing.', el('button', { className: 'btn main', type: 'button', onclick: act(async () => { me = await api('save', { visible: true }); await show('cards'); }) }, 'Yoqish')));
        return;
      }
      if (!deck.length) {
        view.replaceChildren(head('Tanishuv'), spinner());
        await loadDeck();
      }
      if (tab === name) drawDeck();
    } else if (name === 'matches' || name === 'chats') {
      const draw = name === 'matches' ? drawMatches : drawChats;
      view.replaceChildren(head(TABS[name] === 'Suhbat' ? 'Suhbatlar' : TABS[name]), spinner());
      await loadLists();
      if (tab === name) draw();
    } else if (name === 'live') await drawLive();
    else if (name === 'play') {
      me.game = (await api('playing')).game;
      if (tab === name) drawPlay();
    } else {
      me = await api('me');
      if (tab === name) drawProfile();
    }
  } catch (e) {
    if (tab === name) {
      view.replaceChildren(head(TABS[name]), empty('⚠️', e.message, el('button', { className: 'btn main', type: 'button', onclick: () => show(name) }, 'Qayta urinish')));
    }
  }
}

// Yangi xabar va o'yin boshlangani haqida signal.
function connect() {
  const ws = new WebSocket(`${location.origin.replace('http', 'ws')}/ws`);
  socket = ws;
  ws.onopen = () => {
    ws.send(JSON.stringify({ t: 'app', initData: tg?.initData || '' }));
    if (asked) {
      cast.watch(asked);
      asked = null;
    } else cast.back();
  };
  ws.onmessage = async (e) => {
    const msg = JSON.parse(e.data);
    if (msg.t === 'cast') return cast.on(msg);
    try {
      if (msg.t === 'game') {
        if (seeking || chat) board(msg.id);
        else me.game = msg.id;
      }
      if (msg.t === 'paid') {
        closePay();
        me = await api('me');
        toast(msg.ok ? "✅ To'lov qabul qilindi!" : "❌ To'lov tushmagan. Botdagi xabarni ko'ring.");
        const write = layer.querySelector('.write');
        if (write && chat?.allow?.state === 'open') write.replaceWith(writer(chat.id));
        else if (!chat && tab === 'profile') drawProfile();
        else if (!chat && tab === 'cards' && deck.length) drawDeck();
      }
      if (msg.t === 'check') {
        me = await api('me');
        if (tab === 'profile' && !chat) drawProfile();
      }
      if (msg.t === 'read' && chat?.id === msg.from) {
        chat.read = Math.max(chat.read, msg.id);
        ticks();
      }
      if (msg.t === 'mdel') {
        if (chat?.id === msg.from) drop(msg.id);
        await loadLists();
        if (tab === 'chats' && !chat && document.activeElement?.type !== 'search') drawChats();
      }
      if (msg.t === 'mreact' && chat?.id === msg.from && chat.nodes.has(msg.id)) {
        const { m, node } = chat.nodes.get(msg.id);
        m.react = msg.react;
        drawReacts(m, node);
      }
      if (msg.t === 'typing') {
        const p = lists.matches.find((x) => x.id === msg.from);
        if (p) p.typing = Date.now() + 4000;
        if (chat?.id === msg.from) {
          typing(chat, true);
        } else if (tab === 'chats' && !chat && document.activeElement?.type !== 'search') {
          drawChats();
          setTimeout(() => tab === 'chats' && !chat && document.activeElement?.type !== 'search' && drawChats(), 4100);
        }
      }
      if (msg.t === 'dm') {
        if (chat?.id === msg.from) {
          await refreshChat();
          if (chat) typing(chat, false);
        }
        await loadLists();
        if (tab === 'chats' && !chat && document.activeElement?.type !== 'search') drawChats();
        if (tab === 'matches') drawMatches();
      }
    } catch {
      // keyingi signal yoki bo'lim ochilganda yangilanadi
    }
  };
  ws.onclose = () => setTimeout(() => {
    connect();
    if (chat) refreshChat().catch(() => {});
  }, 3000);
}

function snow() {
  if (![0, 11].includes(new Date().getMonth())) return; // faqat dekabr va yanvar
  for (let i = 0; i < 14; i++) {
    const s = 3 + Math.random() * 4;
    $('#snow').append(el('i', { style: `left:${Math.random() * 100}%;width:${s}px;height:${s}px;animation-duration:${9 + Math.random() * 9}s;animation-delay:-${Math.random() * 18}s` }));
  }
}

async function boot() {
  view.replaceChildren(spinner());
  try {
    me = await api('me');
  } catch (e) {
    view.replaceChildren(empty('🔒', e.message, e.status !== 401 && el('button', { className: 'btn main', type: 'button', onclick: boot }, 'Qayta urinish')));
    return false;
  }
  if (me.minor) {
    $('#tabs').hidden = true;
    view.replaceChildren(empty('♟', "Tanishuv 18 yoshdan ochiladi. O'yinlar esa siz uchun ochiq - ularni botdan boshlang!"));
    return false;
  }
  if (!me.complete) {
    $('#tabs').hidden = true;
    view.replaceChildren(head('Keling, tanishamiz 👋'), el('p', { className: 'hint' }, "Bir daqiqalik anketa. Tanishuv faqat 18 yoshdan kattalar uchun."), form(true));
    return true;
  }
  $('#tabs').hidden = false;
  loadLists().catch(() => {});
  await show(Object.hasOwn(TABS, query.get('tab') || '') ? query.get('tab') : query.get('chat') ? 'chats' : 'cards');
  if (query.get('chat')) await openChat(query.get('chat'));
  if (query.get('watch') && me.visible) asked = query.get('watch');
  return true;
}

snow();
if (await boot()) connect();
