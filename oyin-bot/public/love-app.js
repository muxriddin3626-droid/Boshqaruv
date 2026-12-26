import { figure } from './pieces.js';
import { openPay, closePay } from './pay.js';
import { record, player, clock } from './voice.js';
import { makeCast } from './cast.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.disableVerticalSwipes?.();
tg?.setHeaderColor?.('#0a0a1c');
tg?.setBackgroundColor?.('#0a0a1c');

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
  filter: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

function picture(p) {
  const drawn = () => {
    const box = el('div', { className: 'pic', html: figure(p.gender === 'f' ? 'f' : 'm') });
    box.querySelector('svg').setAttribute('preserveAspectRatio', 'xMidYMid slice');
    return box;
  };
  if (!p.photo) return drawn();
  const img = el('img', { src: p.photo, alt: '', draggable: false });
  img.onerror = () => img.replaceWith(drawn());
  return img;
}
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

const title = (p) => [`${p.name}, ${p.age}`, p.verified && el('span', { className: 'ok', title: 'Haqiqiy odam: selfi tekshirilgan', ariaLabel: 'tasdiqlangan' }, '✓')].filter(Boolean);
const fitChip = (p) => typeof p.fit === 'number' && el('span', { className: `fit${p.fit >= 75 ? ' top' : ''}` }, `💞 Sizga ${p.fit}% mos`);

function details(p) {
  return [
    p.sup && el('span', { className: 'fit sup' }, '⭐ Sizga super like bosgan'), fitChip(p),
    el('b', {}, title(p)),
    el('p', {}, `📍 ${p.city}`),
    p.level.n > 1 && el('p', {}, `${p.level.icon} ${p.level.name}`),
    p.about && el('p', {}, p.about),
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
  const yes = el('div', { className: 'stamp yes' }, 'YOQDI');
  const no = el('div', { className: 'stamp no' }, "YO'Q");
  const card = el('div', { className: `card${back ? ' back' : ''}` },
    el('div', { className: 'pic' }, picture(p)), el('div', { className: 'info' }, details(p)), yes, no,
    el('button', { className: 'icon flag', type: 'button', ariaLabel: 'Shikoyat', onclick: act(() => report(p, () => { deck.shift(); drawDeck(); })) }, '🚫'));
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

function drawDeck() {
  if (tab !== 'cards') return;
  const done = [me.photo, me.about, me.interests.length, me.goal, me.quiz].filter(Boolean).length + 4;
  const top = [
    head('💘 Tanishuv', !me.sub && el('span', { className: 'chip' }, `❤️ ${me.free.likes} ta bepul`), el('button', { className: 'icon', type: 'button', ariaLabel: 'Filtr', html: icon('filter'), onclick: openFilters })),
    // Bitta satr: joy kartaga qolsin.
    !me.quiz
      ? el('button', { className: 'fill', type: 'button', onclick: openQuiz }, el('span', {}, '💞 7 savolga javob bering, kim qancha mosligini koʻrasiz ›'))
      : pair
        ? el('button', { className: 'fill pair', type: 'button', onclick: () => openPerson(pair) }, el('div', { className: 'ava' }, picture(pair)),
        el('span', {}, el('b', {}, '💫 Bugungi juftingiz'), el('span', { className: 'hint' }, `${pair.name}, ${pair.age}${pair.fit === null ? '' : ` · ${pair.fit}% mos`}`)), el('span', {}, '›'))
        : done < 9 && el('button', { className: 'fill', type: 'button', onclick: () => show('profile') },
          el('span', {}, `✨ Anketangiz ${done}/9 to'ldirilgan`), el('span', { className: 'bar' }, el('i', { style: `width:${(done / 9) * 100}%` }))),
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
      el('button', { type: 'button', className: 'small', ariaLabel: 'Oxirgisini qaytarish', disabled: !skipped, onclick: undo }, '↩️'),
      el('button', { type: 'button', ariaLabel: "O'tkazish", onclick: () => swipe(false) }, '✖️'),
      el('button', { type: 'button', className: 'heart', ariaLabel: 'Yoqdi', onclick: () => swipe(true) }, '❤️'),
      el('button', { type: 'button', className: `small star${me.supers ? '' : ' spent'}`, ariaLabel: `Super like, bugun ${me.supers} ta`, onclick: superLike }, '⭐')));
}

function likeLimit() {
  me.free.likes = 0;
  openLayer('shade', el('div', { className: 'sheet stack' },
    el('h1', {}, `${me.free.maxLikes} ta bepul ❤️ tugadi`),
    el('p', { className: 'hint' }, `Obuna bilan ❤️ ${me.free.write ? '' : 'va xabarlar '}cheksiz: ${me.price}, ${me.days} kun.`),
    el('button', { className: 'btn main', type: 'button', onclick: act(async () => { closeLayer(); await buy(); }) }, '💎 Obuna olish'),
    el('button', { className: 'btn', type: 'button', onclick: closeLayer }, 'Keyinroq')));
}

function showMatch(p) {
  tg?.HapticFeedback?.notificationOccurred('success');
  openLayer('over', el('div', { className: 'match' },
    el('h1', {}, "Bir-biringizga yoqdingiz! 🎉"),
    el('div', { className: 'pairs' }, el('div', { className: 'face pic' }, picture(me)), el('div', { className: 'face pic' }, picture(p))),
    el('p', {}, `${p.name} bilan suhbat ochildi.`),
    el('div', { className: 'stack' },
      el('button', { className: 'btn main', type: 'button', onclick: () => openChat(p.id) }, '💬 Suhbatni ochish'),
      el('button', { className: 'btn', type: 'button', onclick: closeLayer }, 'Davom etish'))));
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
const WHO = { f: 'Qizlar', m: 'Yigitlar', any: "Farqi yo'q" };

function openFilters() {
  const want = chips(WHO, me.want);
  const num = (v, label) => el('input', { className: 'field', type: 'number', inputMode: 'numeric', min: 18, max: 99, value: v ?? '', placeholder: label, ariaLabel: `Yosh ${label}` });
  const min = num(me.filters.min, 'dan');
  const max = num(me.filters.max, 'gacha');
  const city = el('input', { type: 'checkbox', checked: me.filters.city });
  openLayer('shade', el('div', { className: 'sheet' },
    head('Filtr', el('button', { className: 'icon', type: 'button', ariaLabel: 'Yopish', onclick: closeLayer }, '✕')),
    el('label', {}, "Kimni ko'rsatay?"), want,
    el('label', {}, 'Yoshi'), el('div', { className: 'two' }, min, max),
    el('label', { className: 'switch' }, `Faqat mening shahrim (${me.city})`, city),
    el('button', { className: 'btn main wide', type: 'button', onclick: act(async () => {
      me = await api('save', { want: want.get(), filters: { min: Number(min.value) || null, max: Number(max.value) || null, city: city.checked } });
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
  const age = el('input', { className: 'field', type: 'number', inputMode: 'numeric', min: 18, max: 99, value: me.age ?? '', id: 'f-age' });
  const gender = chips({ m: 'Yigit', f: 'Qiz' }, me.gender);
  const want = chips(WHO, me.want);
  const city = el('input', { className: 'field', maxLength: 40, value: me.city || '', placeholder: 'Masalan: Buxoro', id: 'f-city' });
  const about = el('textarea', { className: 'field', rows: 3, maxLength: 300, value: me.about, placeholder: "O'zingiz haqingizda qisqacha...", id: 'f-about' });
  const goal = chips(me.options.goals, me.goal);
  const interests = chips(Object.fromEntries(me.options.interests.map((x) => [x, x])), me.interests, { many: 6 });
  return el('div', {},
    el('label', { htmlFor: 'f-age' }, 'Yoshingiz'), age,
    el('label', {}, 'Jinsingiz'), gender,
    el('label', {}, 'Kimni qidiryapsiz?'), want,
    el('label', { htmlFor: 'f-city' }, 'Shahringiz'), city,
    el('label', { htmlFor: 'f-about' }, "O'zingiz haqingizda (ixtiyoriy)"), about,
    el('label', {}, 'Maqsadingiz (ixtiyoriy)'), goal,
    el('label', {}, 'Qiziqishlaringiz (6 tagacha)'), interests,
    el('button', { className: 'btn main wide', type: 'button', style: 'margin-top:20px', onclick: act(async () => {
      try {
        me = await api('save', { age: Number(age.value), gender: gender.get() ?? '', want: want.get() ?? '', city: city.value, about: about.value, goal: goal.get() ?? '', interests: interests.get() });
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
  const tile = (p, onclick) => el('button', { className: `tile${p.sup ? ' sup' : ''}`, type: 'button', onclick },
    el('div', { className: 'pic' }, picture(p)), p.sup && el('span', { className: 'mark' }, '⭐'), el('div', { className: 'info' }, el('b', {}, title(p)), el('p', { className: 'hint' }, p.fit === null ? p.city : `💞 ${p.fit}% · ${p.city}`)));
  view.replaceChildren(...[
    head('Matchlar'),
    lists.likers.length > 0 && el('h2', {}, `💌 Sizni yoqtirganlar (${lists.likers.length})`),
    lists.likers.length > 0 && el('div', { className: 'grid' }, lists.likers.map((p) => tile(p, () => openPerson(p)))),
    lists.matches.length > 0 && el('h2', {}, `💞 O'zaro yoqqanlar (${lists.matches.length})`),
    lists.matches.length > 0 && el('div', { className: 'grid' }, lists.matches.map((p) => tile(p, () => openChat(p.id)))),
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
    head(p.name, el('button', { className: 'icon', type: 'button', ariaLabel: 'Yopish', onclick: closeLayer }, '✕')),
    el('div', { className: 'deck' }, el('div', { className: 'card' }, el('div', { className: 'pic' }, picture(p)), el('div', { className: 'info' }, details(p)))),
    el('div', { className: 'acts' },
      el('button', { type: 'button', ariaLabel: "Yo'q", onclick: choose(false) }, '✖️'),
      el('button', { type: 'button', className: 'heart', ariaLabel: 'Yoqdi', onclick: choose(true) }, '❤️'),
      el('button', { type: 'button', className: `small star${me.supers ? '' : ' spent'}`, ariaLabel: 'Super like', onclick: choose(true, true) }, '⭐'))));
}

let searchText = '';
function drawChats() {
  const rows = el('div', {});
  const fill = () => {
    const q = searchText.toLowerCase();
    const found = lists.matches.filter((p) => `${p.name} ${p.last?.text || ''}`.toLowerCase().includes(q));
    rows.replaceChildren(...found.map((p) =>
      el('button', { className: 'row', type: 'button', onclick: () => openChat(p.id) }, avatar(p),
        el('div', { className: 'mid' }, el('b', {}, p.name, p.verified && el('span', { className: 'ok' }, '✓')), el('span', { className: 'hint' }, p.typing > Date.now() ? 'yozmoqda...' : p.gone && !p.online ? 'Botdan chiqib ketgan' : p.last ? `${p.last.mine ? 'Siz: ' : ''}${p.last.text}` : 'Salom deb yozing 👋')),
        el('div', { className: 'side' }, p.last && el('span', { className: 'hint' }, when(p.last.at)), p.unread > 0 && el('span', { className: 'badge' }, String(p.unread))))));
    if (!found.length) rows.replaceChildren(el('p', { className: 'hint center', style: 'padding:24px' }, 'Hech narsa topilmadi.'));
  };
  if (!lists.matches.length) {
    view.replaceChildren(head('Suhbatlar'), empty('💬', "O'zaro yoqqan odamlar bilan suhbat shu yerda ochiladi.", el('button', { className: 'btn main', type: 'button', onclick: () => show('cards') }, 'Tanishishni boshlash')));
    return;
  }
  fill();
  view.replaceChildren(head('Suhbatlar'),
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
    toast('Bepul xabar tugadi. Tayyor iboralar va ❤️ bepul, yozish uchun obuna kerak.');
  },
  onLike: async (p) => {
    const res = await api('swipe', { id: p.id, like: true });
    if (res.limit) throw new Error('Bepul ❤️ tugadi, obuna kerak.');
    if (!me.sub) me.free.likes = Math.max(0, me.free.likes - 1);
    toast(res.match ? `🎉 ${p.name} bilan bir-biringizga yoqdingiz! Suhbat ochildi.` : '💘 Yuborildi!');
  },
});

async function drawLive() {
  if (!me.visible) return view.replaceChildren(head('Efir'), empty('🙈', 'Efir uchun anketangiz koʻrinadigan boʻlsin.', el('button', { className: 'btn main', type: 'button', onclick: () => show('profile') }, 'Profilni ochish')));
  const { n } = await api('streams');
  if (tab !== 'live') return undefined;
  return view.replaceChildren(head('Efir'), empty('🔴', n ? `Hozir ${n} kishi jonli efirda` : 'Hozir efirda hech kim yoʻq, birinchi boʻling!',
    el('div', { className: 'stack', style: 'width:min(320px,82vw)' },
      el('button', { className: 'btn main', type: 'button', onclick: act(async () => cast.watch()) }, '👀 Efirlarni koʻrish'),
      el('button', { className: 'btn', type: 'button', onclick: act(() => cast.host()) }, '🔴 Oʻzim efir qilaman'),
      el('p', { className: 'hint' }, 'Yoqmasa, «Keyingisi» ni bosing yoki ekranni suring.'),
      el('button', { className: 'btn plain', type: 'button', onclick: act(async () => {
        await api('live');
        if (tg?.initData) tg.close();
        else toast('Botga qayting.');
      }) }, '💬 Videosiz, botda yozishib tanishish'))));
}

const board = (id) => (location.href = `./?game=${id}&from=app`);

function drawPlay() {
  if (seeking) {
    view.replaceChildren(head("O'yin"), empty(GAMES[seeking][0], `${GAMES[seeking][1]}: raqib qidirilmoqda...`, spinner(),
      el('p', { className: 'hint' }, "Onlayn odamlarga ham yozamiz. 20 soniyacha odam topilmasa, kompyuter raqib 🤖 qoʻshiladi."),
      el('button', { className: 'btn', type: 'button', onclick: act(async () => { await api('stop'); seeking = null; drawPlay(); }) }, 'Bekor qilish')));
    return;
  }
  view.replaceChildren(...[head("O'yin"),
    me.game && el('button', { className: 'btn main wide', type: 'button', style: 'margin-bottom:14px', onclick: () => board(me.game) }, "▶️ Boshlangan o'yinni davom ettirish"),
    el('div', { className: 'games' }, Object.entries(GAMES).map(([kind, [emoji, name]]) =>
      el('button', { type: 'button', onclick: act(async () => {
        const res = await api('play', { kind });
        if (res.game) return board(res.game);
        seeking = kind;
        drawPlay();
      }) }, el('span', {}, emoji), name))),
    el('h2', { style: 'margin:20px 0 10px' }, '🎉 Davra oʻyinlari'),
    me.party
      ? el('button', { className: 'btn main wide', type: 'button', onclick: () => (location.href = `party?id=${me.party}&from=app`) }, '▶️ Stolga qaytish')
      : el('div', { className: 'games' }, me.tables.map(({ kind, name, icon, size }) =>
        el('button', { type: 'button', onclick: act(async () => {
          const { id } = await api('party', { kind, size });
          location.href = `party?id=${id}&from=app`;
        }) }, el('span', {}, icon), name))),
    el('button', { className: 'btn wide', type: 'button', style: 'margin-top:14px', onclick: () => (location.href = 'club?tab=friends&from=app') }, '🤝 Doʻstlarim'),
    el('button', { className: 'btn wide', type: 'button', style: 'margin-top:10px', onclick: () => (location.href = 'club?from=app') }, "🎁 Sovg'a, topshiriqlar va do'kon"),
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
  const CHECK = { ok: '✅ Haqiqiy odam: tasdiqlangan', pending: '⏳ Selfingiz tekshirilmoqda' };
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
  view.replaceChildren(...[head('Profil'),
    el('div', { className: 'face pic' }, picture(me)),
    el('div', { className: 'center' }, el('b', {}, title(me)), el('p', {}, `${me.level.icon} ${me.level.name}`), el('p', { className: 'hint' }, Object.keys(GAMES).map((k) => `${GAMES[k][0]} ${me.ratings[k]}`).join(' · '))),
    el('div', { className: 'stack', style: 'margin-top:14px' },
      el('button', { className: 'btn', type: 'button', onclick: () => file.click() }, me.photo ? '📷 Rasmni almashtirish' : '📷 Rasm qoʻyish'), file,
      me.photo && el('button', { className: 'btn', type: 'button', onclick: act(async () => {
        if (!(await ask('Rasm oʻchirilsinmi?'))) return;
        me = await api('photodel');
        drawProfile();
      }) }, '🗑 Rasmni oʻchirish'),
      CHECK[me.check] ? el('p', { className: 'panel center' }, CHECK[me.check]) : el('button', { className: 'btn', type: 'button', onclick: act(openVerify) }, me.check === 'rejected' ? '🪪 Tasdiqlanmadi, qayta urinish' : '🪪 «Haqiqiy odam» ✓ belgisini olish'),
      el('button', { className: 'btn', type: 'button', onclick: openQuiz }, me.quiz ? '💞 Moslik javoblarimni oʻzgartirish' : '💞 Moslik savollari (7 ta)'),
      me.sub
        ? el('p', { className: 'hint center' }, `💬 Obuna: ${new Date(me.sub).toLocaleDateString('ru-RU')} gacha`)
        : el('button', { className: 'btn main', type: 'button', onclick: act(buy) }, `💎 Obuna: ${me.price}, ${me.days} kun`)),
    el('label', { className: 'switch' }, "Anketam boshqalarga ko'rinsin", shown),
    me.gifts.length > 0 && el('h2', {}, "🎁 Sizga kelgan sovg'alar"),
    me.gifts.length > 0 && el('div', { className: 'chips' }, me.gifts.map((g) => el('span', { className: 'chip' }, `${me.options.gifts[g.gift].title} × ${g.n}`))),
    form(false)].filter(Boolean));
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
      head(`${i + 1} / ${quiz.length}`, el('button', { className: 'icon', type: 'button', ariaLabel: 'Yopish', onclick: closeLayer }, '✕')),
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
    toast('✅ Yuborildi. Admin tekshirgach xabar keladi.');
    if (tab === 'profile') drawProfile();
  }) });
  file.setAttribute('capture', 'user');
  return openLayer('shade', el('div', { className: 'sheet stack' },
    el('h1', {}, '🪪 Haqiqiy odam belgisi'),
    el('p', {}, 'Hozir shu holatda selfi oling:'),
    el('p', { className: 'panel pose' }, pose),
    el('p', { className: 'hint' }, 'Yuzingiz aniq koʻrinsin. Selfini faqat admin koʻradi va anketangizdagi rasm bilan solishtiradi, boshqalarga chiqmaydi.'),
    el('button', { className: 'btn main', type: 'button', onclick: () => file.click() }, '🤳 Selfi olish'), file,
    el('button', { className: 'btn', type: 'button', onclick: closeLayer }, 'Keyinroq')));
}

// ---------- Suhbat ----------

async function openChat(id) {
  const log = el('div', { className: 'log' }, spinner());
  chat = { id, lastId: 0, log, read: 0, nodes: new Map() };
  const mine = chat;
  openLayer('', el('div', { className: 'chat' }, log));
  try {
    const { peer, messages, read } = await api('messages', { id });
    if (chat !== mine) return;
    log.replaceChildren();
    chat.read = read;
    chat.peer = peer;
    if (!messages.length) log.append(openers());
    const calm = peer.online ? 'onlayn' : peer.gone ? 'botdan chiqib ketgan' : peer.city || '';
    const state = el('span', { className: 'hint', id: 'state' }, calm);
    chat.calm = calm;
    layer.firstChild.replaceChildren(
      el('div', { className: 'top' },
        el('button', { className: 'icon', type: 'button', ariaLabel: 'Orqaga', onclick: () => { closeLayer(); show(tab); } }, '‹'),
        avatar(peer), el('div', { className: 'mid' }, el('div', { className: 'name' }, el('b', {}, peer.name), title(peer)[1]), state),
        el('button', { className: 'icon', type: 'button', ariaLabel: "Sovg'a yuborish", onclick: () => pickGift(peer) }, '🎁'),
        el('button', { className: 'icon', type: 'button', ariaLabel: "O'yinga chaqirish", onclick: () => pickGame(peer) }, '🎲'),
        el('button', { className: 'icon', type: 'button', ariaLabel: 'Boshqa', onclick: () => chatMenu(peer) }, '⋯')),
      log, writer(id));
    append(messages);
  } catch (e) {
    toast(e.message);
    if (chat === mine) closeLayer();
  }
}

// Bo'sh suhbat: tayyor savolni bossa, yozish joyiga tushadi.
function openers() {
  const list = [...me.options.openers].sort(() => Math.random() - 0.5);
  const box = el('div', { className: 'openers' });
  const draw = () => {
    list.push(...list.splice(0, 3));
    box.replaceChildren(...list.slice(0, 3).map((text) => el('button', { type: 'button', className: 'btn', onclick: () => {
      const input = layer.querySelector('.write input');
      if (!input) return toast('Yozish uchun obuna kerak.');
      input.value = text;
      input.dispatchEvent(new Event('input'));
      return input.focus();
    } }, text)), el('button', { type: 'button', className: 'btn plain', onclick: draw }, '🔄 Boshqa savollar'));
  };
  draw();
  return el('div', { id: 'nomsg', className: 'center' }, el('p', { className: 'hint' }, 'Hali xabar yoʻq. Shu savollardan biri bilan boshlang yoki 🎲 oʻyinga chaqiring:'), box);
}

const writesFree = () => me.sub || me.free.write; // obuna yoki qizlar imtiyozi

function writer(id) {
  if (!writesFree() && !me.free.msgs) {
    return el('div', { className: 'write' }, el('button', { className: 'btn main wide', type: 'button', onclick: act(buy) }, `🔒 Xabar yozish - obuna ${me.price}`));
  }
  const input = el('input', { className: 'field', maxLength: 1000, placeholder: writesFree() ? 'Xabar...' : `Xabar... (${me.free.msgs} ta bepul)`, ariaLabel: 'Xabar', autocomplete: 'off' });
  const send = el('button', { className: 'btn main', ariaLabel: 'Ovoz yozish' }, '🎤');
  let typedAt = 0;
  input.addEventListener('input', () => {
    const has = Boolean(input.value.trim());
    send.textContent = has ? '➤' : '🎤';
    send.ariaLabel = has ? 'Yuborish' : 'Ovoz yozish';
    if (has && Date.now() - typedAt > 3000) {
      typedAt = Date.now();
      api('typing', { id }).catch(() => {});
    }
  });
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => {
    const f = file.files[0];
    file.value = '';
    if (f) act(() => sendPic(id, f, form))();
  } });
  const cam = el('button', { className: 'icon', type: 'button', ariaLabel: 'Rasm yuborish', onclick: () => file.click() }, '📷');
  const form = el('form', { className: 'write', onsubmit: async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return startVoice(id, e.target);
    input.value = '';
    input.dispatchEvent(new Event('input'));
    try {
      await api('say', { id, text });
      await refreshChat();
      if (!writesFree()) {
        me = await api('me');
        // Bepul xabar qolgan bo'lsa maydon joyida turadi, klaviatura yopilmasin.
        if (me.free.msgs) input.placeholder = `Xabar... (${me.free.msgs} ta bepul)`;
        else e.target.replaceWith(writer(id));
      }
    } catch (err) {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      if (err.status === 402) {
        me = await api('me');
        e.target.replaceWith(writer(id));
      } else toast(err.message);
    }
  } }, cam, file, input, send);
  return form;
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
        await api('pic', blob, { 'X-Peer': id });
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
      if (me.free.msgs) input.placeholder = `Xabar... (${me.free.msgs} ta bepul)`;
      else form.replaceWith(writer(id));
    }) }, '📷 Yuborish');
    return go;
  }, (close) => el('button', { className: 'btn', type: 'button', onclick: close }, 'Bekor qilish'));
}

// Kelgan rasm bosilguncha xira turadi. Ochilganlari shu telefonda eslab qolinadi.
const SEEN = 'oyin-pics';
const seenPics = (() => {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN)) || []);
  } catch {
    return new Set();
  }
})();
function markSeen(id) {
  seenPics.add(id);
  try {
    localStorage.setItem(SEEN, JSON.stringify([...seenPics].slice(-300)));
  } catch { /* xotira yopiq: shu safar uchun yetadi */ }
}
function chatPic(m) {
  const img = el('img', { src: m.url, alt: m.mine ? 'Siz yuborgan rasm' : 'Rasm', draggable: false });
  const hint = el('span', {}, '📷 Koʻrish uchun bosing');
  const box = el('button', { type: 'button', className: 'chatpic', onclick: () => {
    if (!box.classList.contains('veil')) return bigPic(m);
    markSeen(m.id);
    box.classList.remove('veil');
    return hint.remove();
  } }, img);
  img.onerror = () => box.replaceChildren(el('span', {}, 'Rasm ochilmadi'));
  if (!m.mine && !seenPics.has(m.id)) {
    box.classList.add('veil');
    box.append(hint);
  }
  return box;
}
function bigPic(m) {
  const { peer } = chat;
  const shade = el('div', { className: 'bigpic', onclick: (e) => !e.target.closest('button') && shade.remove() },
    el('img', { src: m.url, alt: 'Rasm' }),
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
  const time = el('span', { className: 'mid' }, '🔴 0:00');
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
      await api('voice', blob, { 'X-Peer': id });
      if (!writesFree()) me = await api('me');
      await refreshChat();
    } catch (e) {
      if (e.status !== 402) throw e;
      me = await api('me');
    } finally {
      back();
    }
  });
  const stop = el('button', { className: 'icon', type: 'button', ariaLabel: 'Bekor qilish', onclick: () => { rec.cancel(); back(); } }, '✕');
  const send = el('button', { className: 'btn main', type: 'button', ariaLabel: 'Ovozni yuborish', onclick: finish }, '➤');
  const box = el('div', { className: 'write rec' }, stop, time, send);
  const timer = setInterval(() => {
    if (!box.isConnected) { // suhbatdan chiqib ketdi
      clearInterval(timer);
      return rec.cancel();
    }
    const s = (Date.now() - at) / 1000;
    time.textContent = `🔴 ${clock(s)} / ${clock(me.options.voiceMax)}`;
    return s >= me.options.voiceMax && finish();
  }, 250);
  form.replaceWith(box);
}

function append(messages) {
  const fresh = messages.filter((m) => m.id > chat.lastId);
  if (!fresh.length) return;
  $('#nomsg')?.remove();
  chat.lastId = fresh.at(-1).id;
  chat.log.append(...fresh.map((m) => {
    const node = bubble(m);
    chat.nodes.set(m.id, { m, node });
    drawReacts(m, node);
    if (m.kind !== 'game') node.addEventListener('click', (e) => !e.target.closest('button') && pickReact(m, node));
    return node;
  }));
  ticks();
  chat.log.scrollTop = 1e7;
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
  if (m.react.length) node.append(el('span', { className: 'got' }, m.react.join('')));
}
function pickReact(m, node) {
  const open = chat.log.querySelector('.reacts');
  const again = node.contains(open);
  open?.remove();
  if (again && open) return;
  node.append(el('div', { className: 'reacts' }, me.options.reacts.map((emoji) => el('button', { type: 'button', className: m.my === emoji ? 'on' : '', ariaLabel: `Reaksiya ${emoji}`, onclick: act(async () => {
    const next = m.my === emoji ? null : emoji;
    m.react = (await api('react', { id: chat.id, msg: m.id, emoji: next })).react;
    m.my = next;
    node.querySelector('.reacts')?.remove();
    drawReacts(m, node);
  }) }, emoji))));
  if (node === chat.log.lastChild) chat.log.scrollTop = 1e7;
}

function bubble(m) {
  const time = el('time', {}, when(m.at), m.mine && el('span', { className: 'tick' }));
  if (m.kind === 'gift') {
    const g = me.options.gifts[m.text];
    return el('div', { className: `msg gift${m.mine ? ' mine' : ''}` }, el('span', {}, g.emoji), g.name, time);
  }
  if (m.kind === 'voice') return el('div', { className: `msg${m.mine ? ' mine' : ''}` }, player(m.url, m.sec, (tag, text = '') => el(tag, {}, text)), time);
  if (m.kind === 'pic') return el('div', { className: `msg photo${m.mine ? ' mine' : ''}` }, chatPic(m), time);
  if (m.kind !== 'game') return el('div', { className: `msg${m.mine ? ' mine' : ''}` }, m.text, time);
  const [kind, code] = m.text.split(':');
  return el('div', { className: `msg${m.mine ? ' mine' : ''}` }, `${GAMES[kind][0]} ${GAMES[kind][1]} o'ynaymizmi?`,
    !m.mine && el('button', { className: 'btn main wide', type: 'button', onclick: act(async () => board((await api('accept', { code })).game)) }, 'Qabul qilish'), time);
}

async function refreshChat() {
  const mine = chat;
  if (!mine) return;
  const { messages, read } = await api('messages', { id: mine.id, after: mine.lastId });
  if (chat !== mine) return;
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
  sheetOver(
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
  const count = { matches: lists.likers.length, chats: lists.matches.reduce((n, p) => n + p.unread, 0) };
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
        view.replaceChildren(head('💘 Tanishuv'), empty('🙈', 'Anketangiz yashirilgan. Boshqalarni koʻrish uchun uni yoqing.', el('button', { className: 'btn main', type: 'button', onclick: act(async () => { me = await api('save', { visible: true }); await show('cards'); }) }, 'Yoqish')));
        return;
      }
      if (!deck.length) {
        view.replaceChildren(head('💘 Tanishuv'), spinner());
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
        if (write && chat) write.replaceWith(writer(chat.id));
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
      if (msg.t === 'mreact' && chat?.id === msg.from && chat.nodes.has(msg.id)) {
        const { m, node } = chat.nodes.get(msg.id);
        m.react = msg.react;
        drawReacts(m, node);
      }
      if (msg.t === 'typing') {
        const p = lists.matches.find((x) => x.id === msg.from);
        if (p) p.typing = Date.now() + 4000;
        if (chat?.id === msg.from) {
          const mine = chat;
          $('#state').textContent = 'yozmoqda...';
          clearTimeout(mine.calmer);
          mine.calmer = setTimeout(() => chat === mine && ($('#state').textContent = mine.calm), 4000);
        } else if (tab === 'chats' && !chat && document.activeElement?.type !== 'search') {
          drawChats();
          setTimeout(() => tab === 'chats' && !chat && document.activeElement?.type !== 'search' && drawChats(), 4100);
        }
      }
      if (msg.t === 'dm') {
        if (chat?.id === msg.from) {
          await refreshChat();
          clearTimeout(chat?.calmer);
          if (chat) $('#state').textContent = chat.calm;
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
