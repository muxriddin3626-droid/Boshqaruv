// "Bir kishilik" bo'limi: oʻyinlar roʻyxati va har bir oʻyin uchun umumiy narsalar (bosqich, tanga, yordam, natija oynasi).
import { sound, buzz, burst, soundButton } from './fx.js';
import { openShare } from './share.js';
import { cat } from './mushukcha.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.disableVerticalSwipes?.();
tg?.setHeaderColor?.('#fff1f7');
tg?.setBackgroundColor?.('#fff1f7');
const $ = (s) => document.querySelector(s);
const fromMenu = new URLSearchParams(location.search).get('from') === 'menu'; // rasmli menyudan

// Tartib - ro'yxatdagi tartib. how - birinchi ochilganda ko'rsatiladigan yo'riqnoma.
const GAMES = {
  suv: { name: 'Rangli suvlar', icon: '🧪', what: 'Ranglarni ajrating', file: 'y-suv', level: true, how: ['Idishni bosing, keyin qaysi idishga quyishni bosing.', 'Faqat bir xil rang ustiga yoki boʻsh idishga quyiladi.', 'Har bir idishda bitta rang qolsa, yutasiz!'] },
  uchta: { name: 'Uchtasini top', icon: '🌸', what: '3 ta bir xilini yigʻing', file: 'y-uchta', level: true, how: ['Ustida hech narsa yoʻq toshni bosing, u pastga tushadi.', 'Pastda 3 ta bir xil yigʻilsa, yoʻqoladi.', 'Pastda 7 ta joy bor. Toʻlib qolmasin!'] },
  mushuk: { name: 'Mening mushugim', icon: '🐱', what: 'Boqing, oʻstiring', file: 'y-mushuk', how: ['Mushukchani boqing, choʻmiltiring, oʻynating va uxlating.', 'Hammasi 75 dan oshsa, har kuni sovgʻa beradi.', 'Tangaga kiyim va xona oling.'] },
  avtobus: { name: 'Avtobus bekati', icon: '🚌', what: 'Yoʻlovchilarni chiqaring', file: 'y-avtobus', level: true, how: ['Yoʻli ochiq odamchani bosing.', 'Rangi avtobusga mos kelsa, oʻtiradi. Mos kelmasa, bekatda kutadi.', 'Bekat toʻlib qolsa, yutqazasiz.'] },
  blok: { name: 'Bloklar', icon: '🧱', what: 'Qatorlarni toʻldiring', file: 'y-blok', how: ['Shaklni barmoq bilan maydonga olib boring.', 'Qator yoki ustun toʻlsa, yoʻqoladi.', 'Joy qolmaguncha oʻynaysiz. Rekord qoʻying!'] },
  rasm: { name: 'Raqamli boʻyash', icon: '🖍️', what: '36 ta rasm', file: 'y-rasm', how: ['Rangni tanlang va shu raqamli joyni bosing.', 'Barmoqni surib ham boʻyasa boʻladi.', 'Hamma katak boʻyalsa, rasm tayyor!'] },
  kosinka: { name: 'Kosinka', icon: '♠️', what: 'Karta terish', file: 'y-kosinka', level: true, how: ['Kartani bosing, oʻzi mos joyga boradi. Surib olib borsa ham boʻladi.', 'Ustunlarda qizil va qora almashib, kamayib boradi.', 'Hamma kartani tepadagi 4 joyga tuzdan qirolgacha yigʻing.'] },
  son: { name: '2048', icon: '🔢', what: 'Sonlarni qoʻshing', file: 'y-son', how: ['Barmoqni istalgan tomonga suring, hamma katak siljiydi.', 'Ikkita bir xil son qoʻshilib, ikki baravar boʻladi.', '2048 ga yeta olasizmi?'] },
};

let state; // serverdan: { coins, help, games }
let now = null; // ochiq o'yin

export function el(tag, cls = '', ...kids) {
  const node = Object.assign(document.createElement(tag), { className: cls });
  node.append(...kids.flat().filter((x) => x || x === 0));
  return node;
}
export const pic = (cls, html) => Object.assign(document.createElement('div'), { className: cls, innerHTML: html });
export function button(cls, text, fn) {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = fn;
  return b;
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let timer;
export function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').classList.remove('on'), 2600);
}
async function api(name, body = {}) {
  const res = await fetch(`../api/${name}`, {
    method: 'POST', headers: { 'X-Init-Data': tg?.initData || '', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('Internet aloqasi yoʻq.');
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi.');
  if ('coins' in data) coins(data.coins);
  if (data.games) state = data;
  return data;
}
function coins(n) {
  if (!state) return;
  state.coins = n;
  const c = $('#top .coins');
  if (c) c.textContent = `${n} 🪙`;
}
const store = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(`yakka-${key}`));
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value === null) localStorage.removeItem(`yakka-${key}`);
      else localStorage.setItem(`yakka-${key}`, JSON.stringify(value));
    } catch {
      // saqlash taqiqlangan bo'lsa, o'yin baribir ishlaydi
    }
  },
};

// ---------- Oyna ----------

function box(cls, ...kids) {
  const d = $('#box');
  if (d.open) d.close();
  d.className = cls;
  d.replaceChildren(...kids.flat().filter(Boolean));
  d.oncancel = (e) => e.preventDefault();
  d.showModal();
  return d;
}
const shut = () => $('#box').open && $('#box').close();

function guide(kind) {
  const g = GAMES[kind];
  store.set(`how-${kind}`, 1);
  box('guide', el('div', 'big', g.icon), el('h2', '', g.name), el('ol', '', g.how.map((t) => el('li', '', t))), button('main', 'Tushundim', shut));
}

// ---------- Ro'yxat ----------

function art(kind) {
  const g = state.games[kind];
  if (kind === 'mushuk') return pic('art', cat(g.mood || 'want', g.coat || 0, g.name ? 0 : 1));
  return pic(`art a-${kind}`, {
    suv: '<i class="w3"></i><i class="w1"></i><i class="w5"></i>', uchta: '<b>🌸</b><b>🍓</b><b>🦋</b>', avtobus: '<span>🚌</span>', blok: '<i class="k1"></i><i class="k1"></i><i class="k4"></i><i class="k2"></i><i class="k1"></i><i class="k4"></i><i class="k2"></i><i class="k2"></i><i class="k4"></i>',
    rasm: '<span>🎨</span>', kosinka: '<b>A<small>♥</small></b><b>K<small>♠</small></b>', son: '<b>2</b><b>0</b><b>4</b><b>8</b>',
  }[kind]);
}
function badge(kind) {
  const g = state.games[kind];
  if (kind === 'mushuk') return g.name ? (g.mood === 'sad' ? `${g.name} sizni kutyapti 🥺` : g.name) : 'Yangi mushukcha';
  if (kind === 'rasm') return `${g.done.length} / 36`;
  if (GAMES[kind].level) return `${g.level}-bosqich`;
  return g.best ? `Rekord: ${g.best}` : 'Rekord qoʻying';
}
function home() {
  now?.stop?.();
  now = null;
  document.body.className = '';
  if (!fromMenu) tg?.BackButton?.hide();
  $('#tools').replaceChildren();
  const snd = button('ico', '');
  soundButton(snd);
  $('#top').replaceChildren(el('h1', '', 'Bir kishilik'), snd, el('span', 'coins', `${state.coins} 🪙`));
  $('#view').className = 'home';
  $('#view').replaceChildren(...Object.entries(GAMES).map(([kind, g]) => {
    const b = button(`card c-${kind}`, '', () => play(kind));
    b.append(art(kind), el('b', '', g.name), el('span', '', g.what), el('em', '', badge(kind)));
    return b;
  }), el('p', 'note', 'Har bosqichga 5 🪙, har oʻninchisiga 30 🪙.'));
  scrollTo(0, 0);
}

// ---------- O'yin ----------

async function play(kind) {
  shut();
  now?.stop?.();
  now = null;
  const g = GAMES[kind];
  document.body.className = `in g-${kind}`;
  tg?.BackButton?.show();
  const snd = button('ico', '');
  soundButton(snd);
  const title = el('h1', '', g.level ? `${state.games[kind].level}-bosqich` : g.name);
  $('#top').replaceChildren(Object.assign(button('ico', '', home), { ariaLabel: 'Orqaga', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>' }), title, Object.assign(button('ico', '?', () => guide(kind)), { ariaLabel: 'Qanday oʻynaladi' }), snd, el('span', 'coins', `${state.coins} 🪙`));
  const root = el('div', `stage s-${kind}`);
  $('#view').className = '';
  $('#view').replaceChildren(root);
  $('#tools').replaceChildren();
  scrollTo(0, 0);
  const mine = (now = {});
  let mod;
  try {
    mod = await import(`./${g.file}.js`);
  } catch {
    if (now === mine) home();
    return toast('Oʻyin yuklanmadi. Internetni tekshiring.');
  }
  if (now !== mine) return undefined; // bu orada boshqa sahifaga o'tdi
  const free = new Set();
  const again = () => play(kind);
  const ctx = {
    root, api, toast, store: { get: (k = '') => store.get(kind + k), set: (v, k = '') => store.set(kind + k, v) },
    level: state.games[kind].level, best: state.games[kind].best, info: () => state.games[kind],
    alive: () => now === mine, title: (text) => (title.textContent = text), back: home, again,
    // [{ icon, text, fn, key }]: key bo'lsa - yordam, bosqichda bittasi bepul, keyin tanga.
    tools(list) {
      $('#tools').replaceChildren(...list.map((t) => {
        const b = button('tool', '', async () => {
          b.disabled = true;
          try {
            if (!t.key) await t.fn();
            else if (t.can && !t.can()) toast(t.no || 'Hozir kerak emas.');
            else if (await ctx.help(t.key)) await t.fn();
          } catch (e) {
            toast(e.message);
          }
          b.disabled = false;
          mark();
        });
        const mark = () => (t.key ? (b.dataset.n = free.has(t.key) ? `${state.help} 🪙` : 'bepul') : delete b.dataset.n);
        b.append(el('i', '', t.icon), el('span', '', t.text));
        mark();
        return b;
      }));
    },
    async help(key) {
      if (!free.has(key)) return Boolean(free.add(key));
      if (state.coins < state.help) {
        toast(`Yordam ${state.help} tanga turadi. Tangangiz yetmadi.`);
        return false;
      }
      await api('yakkahelp');
      sound('coin');
      return true;
    },
    // Bosqich yutildi. extra: { pic, art } - rasm uchun.
    async win(extra = {}) {
      if (!ctx.alive()) return;
      sound('win');
      buzz('win');
      burst('🎉✨💖⭐', 26);
      const level = ctx.level;
      let got = null;
      let failed = '';
      try {
        ({ got } = await api('yakkawin', { kind, level: state.games[kind].level, pic: extra.pic }));
      } catch (e) {
        failed = e.message;
      }
      await wait(650);
      if (!ctx.alive()) return;
      const share = () => openShare({ kind: 'yakka', icon: g.icon, name: g.name, title: extra.title || `${level}-bosqichdan oʻtdim!`, line: extra.line || 'Bir kishilik oʻyin', dare: 'Sen qaysi bosqichgacha borasan?' });
      box('done', extra.art, !extra.art && el('div', 'big', '🏆'), el('h2', '', extra.head || ['Zoʻr!', 'Ajoyib!', 'Qoyil!', 'Barakalla!'][level % 4]),
        el('p', '', failed ? `${failed} Natija saqlanmadi.` : extra.text || `${level}-bosqich oʻtildi`), got?.coins > 0 && el('p', 'plus', `+${got.coins} 🪙`),
        failed ? button('main', 'Qayta yuborish', () => { shut(); ctx.win(extra); }) : button('main', extra.next || 'Keyingi bosqich ▶️', extra.go ? () => { shut(); extra.go(); } : again),
        el('div', 'two', button('soft', '📤 Ulashish', share), button('soft', '🏠 Oʻyinlar', () => { shut(); home(); })));
    },
    // Yutqazdi. save: { text, fn } - yordam bilan davom etish.
    lose(text, save) {
      if (!ctx.alive()) return;
      sound('loss');
      buzz('loss');
      const paid = save && free.has(save.key);
      box('done lost', el('div', 'big', '🙈'), el('h2', '', 'Oz qoldi!'), el('p', '', text),
        save && button('main', `${save.text} (${paid ? `${state.help} 🪙` : 'bepul'})`, async () => {
          try {
            if (!(await ctx.help(save.key))) return;
            shut();
            save.fn();
          } catch (e) {
            toast(e.message);
          }
        }),
        button(save ? 'soft wide' : 'main', '🔄 Qaytadan', again), button('soft wide', '🏠 Oʻyinlar', () => { shut(); home(); }));
    },
    // Rekordli o'yin tugadi.
    async over(points, save) {
      if (!ctx.alive()) return;
      const was = state.games[kind].best;
      let got = null;
      let failed = '';
      try {
        ({ got } = await api('yakkascore', { kind, points }));
      } catch (e) {
        failed = e.message;
      }
      if (!ctx.alive()) return;
      sound(got?.record ? 'win' : 'loss');
      if (got?.record) burst('🎉✨🏆⭐', 26);
      box('done', el('div', 'big', got?.record ? '🏆' : '🙂'), el('h2', '', got?.record ? 'Yangi rekord!' : 'Oʻyin tugadi'), el('p', 'score', String(points)),
        el('p', '', failed ? `${failed} Rekord saqlanmadi.` : got?.record ? (was ? `Avvalgisi: ${was}` : 'Birinchi rekordingiz!') : `Rekordingiz: ${state.games[kind].best}`), got?.coins > 0 && el('p', 'plus', `+${got.coins} 🪙`),
        save && button('main', `${save.text} (${free.has(save.key) ? `${state.help} 🪙` : 'bepul'})`, async () => {
          try {
            if (!(await ctx.help(save.key))) return;
            shut();
            save.fn();
          } catch (e) {
            toast(e.message);
          }
        }),
        button(save ? 'soft wide' : 'main', '🔄 Yangi oʻyin', again),
        el('div', 'two', button('soft', '📤 Ulashish', () => openShare({ kind: 'yakka', icon: g.icon, name: g.name, title: `${points} ochko!`, line: got?.record ? 'Yangi rekord 🏆' : 'Bir kishilik oʻyin', dare: 'Sen oʻta olasanmi?' })), button('soft', '🏠 Oʻyinlar', () => { shut(); home(); })));
    },
  };
  mine.stop = mod.mount(ctx);
  if (!store.get(`how-${kind}`)) guide(kind);
  return undefined;
}

tg?.BackButton?.onClick(() => {
  shut();
  if (fromMenu) location.href = 'oyinlar?tur=yakka';
  else if (now) home();
});
api('yakka').then((data) => {
  state = data;
  const kind = new URLSearchParams(location.search).get('g');
  if (Object.hasOwn(GAMES, kind || '')) play(kind);
  else home();
}, (e) => ($('#view').textContent = e.message));
