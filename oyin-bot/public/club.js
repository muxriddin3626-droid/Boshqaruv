// Kunlik sovg'a, do'kon, haftalik liga va nishonlar.
import { cardFace } from './cards.js';
import { figure } from './pieces.js';
import { sound, burst } from './fx.js';
import { view as puzzleView } from './puzzle.js';
import { kunlik, yol, jang } from './maydon.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.setHeaderColor?.('#2b2257');
tg?.setBackgroundColor?.('#14122b');
const $ = (s) => document.querySelector(s);
const query = new URLSearchParams(location.search);
const TABS = { gift: '🎁 Sandiq', kunlik: '📨 Kunlik oʻyin', yol: '🏅 Ustozlar', jang: '🗺 Viloyatlar', puzzle: '🧩 Jumboq', quests: '🎯 Topshiriq', friends: '🤝 Doʻstlar', shop: "🛍 Do'kon", league: '🏆 Liga', badges: '🎖 Nishon' };
let tab = Object.hasOwn(TABS, query.get('tab') || '') ? query.get('tab') : 'gift';
let club;
let pals; // do'stlar ro'yxati, tab ochilganda yuklanadi
let daily;
let puzzle;
let calling = null; // o'yinga chaqirilayotgan do'st

const home = { app: 'love?tab=play', menu: 'oyinlar' }[query.get('from')];
if (home && tg?.BackButton) {
  tg.BackButton.show();
  tg.BackButton.onClick(() => (location.href = home));
}

function el(tag, cls = '', ...kids) {
  const node = Object.assign(document.createElement(tag), { className: cls });
  node.append(...kids.flat().filter((x) => x || x === 0));
  return node;
}
const svgBox = (cls, html) => Object.assign(document.createElement('div'), { className: cls, innerHTML: html });
function button(cls, text, fn) {
  const b = el('button', cls, text);
  b.type = 'button';
  if (!fn) b.disabled = true;
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn();
    } catch (e) {
      toast(e.message);
      b.disabled = false;
    }
  };
  return b;
}
let timer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').classList.remove('on'), 3000);
}
async function api(name, body = {}) {
  const res = await fetch(`../api/${name}`, {
    method: 'POST', headers: { 'X-Init-Data': tg?.initData || '', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).catch(() => {
    throw new Error("Internet aloqasi yo'q.");
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi.');
  return data;
}

function gift() {
  // 7-kundan keyin ham oxirgi katak yonib turadi.
  const done = Math.min(club.streak, club.claim ? 6 : 7);
  const days = club.gifts.map((n, i) =>
    el('div', `day${i < done ? ' got' : i === done && club.claim ? ' now' : ''}`, el('small', '', `${i + 1}-kun`), el('b', '', i < done ? '✅' : i === 6 ? '🧰' : '🪙'), el('span', '', `+${n}${i === 6 && club.streak < 7 ? ' va ⭐️' : ''}`))
  );
  const next = club.gifts[Math.min(club.streak, 6)];
  const { chest } = club;
  return [
    el('h2', '', club.streak ? `🔥 Ketma-ket ${club.streak} kun` : 'Har kuni kiring, tanga oling'),
    el('div', 'days', days),
    chest && el('div', 'prize', preview[chest.type](chest.key), el('div', '', el('b', '', `⭐️ ${chest.item}`), el('small', '', `${chest.day}-kuni sandiqdan chiqadi. Sotilmaydi! Yana ${chest.day - club.streak} kun`))),
    button('main', club.claim ? `🎁 +${next} tanga olish` : 'Ertaga yana keling', club.claim && (async () => {
      const { got, club: fresh } = await api('claim');
      club = fresh;
      sound('coin');
      burst(got.item ? '⭐️🎉🪙' : '🪙', got.item ? 36 : 14);
      tg?.HapticFeedback?.notificationOccurred('success');
      draw();
      toast(got.item ? `Sandiqdan ${got.item} chiqdi! ⭐️` : `+${got.coins} tanga!`);
    })),
    el('p', 'hint', 'Bir kun qoldirsangiz, hisob boshidan boshlanadi.'),
    el('div', 'panel', el('b', '', 'Tanga qanday yigʻiladi'),
      el('p', '', `🏆 Odamni yutsangiz: +${club.limits.win.coins}`), el('p', '', `🤖 Kompyuterni yutsangiz: +${club.limits.robot.coins}`), el('p', '', '🥇 Haftalik ligada 1-3-oʻrin: +300, +200, +100'),
      el('p', 'hint', `Kuniga ${club.limits.games} ta oʻyingacha hisoblanadi. Tanga pulga almashmaydi.`)),
  ];
}

const preview = {
  back: (key) => el('div', `show bk-${key}`, el('span', 'card back tilt'), el('span', 'card back')),
  felt: (key) => el('div', `show cloth ft-${key}`, svgBox('card mini tilt', cardFace('Qh')), svgBox('card mini', cardFace('As'))),
  frame: (key) => el('div', 'show', svgBox(`face fr-${key}`, figure('m'))),
};

function shop() {
  return club.shop.flatMap(({ type, title, list }) => [
    el('h2', '', title),
    el('div', 'goods', list.map((x) => {
      const act = async (name) => {
        club = (await api(name, { type, key: x.key })).club;
        sound(name === 'wear' ? 'move' : 'coin');
        draw();
        toast(name === 'wear' ? 'Tanlandi ✅' : 'Sotib olindi va tanlandi 🎉');
      };
      const b = x.on ? button('on', 'Tanlangan') : x.own ? button('', 'Tanlash', () => act('wear')) : x.price === null ? button('rare', `🔒 ${x.from}`) : button(club.coins >= x.price ? 'buy' : 'buy poor', `${x.price} 🪙`, () => act('buyskin'));
      b.ariaLabel = `${x.name}: ${b.textContent}`;
      return el('div', 'item', preview[type](x.key), el('b', '', x.name), b);
    })),
  ]);
}

function league() {
  const { rows, mine, ends, prizes } = club.league;
  const left = Math.max(0, ends - Date.now());
  const days = Math.floor(left / 864e5);
  const line = (r) => el('li', r.me ? 'me' : '', el('b', '', ['🥇', '🥈', '🥉'][r.place - 1] || String(r.place)), el('span', 'who', `${r.icon || ''} ${r.me ? 'Siz' : r.name}`), prizes[r.place - 1] && el('small', '', `+${prizes[r.place - 1]} 🪙`), el('b', '', String(r.points)));
  return [
    el('h2', '', `Tugashiga ${days ? `${days} kun` : `${Math.ceil(left / 36e5)} soat`} qoldi`),
    rows.length ? el('ol', 'league', rows.map(line), mine && mine.place > 10 && line({ ...mine, me: true })) : el('div', 'panel', el('p', '', 'Bu hafta hali hech kim ochko olmadi. Birinchi boʻling!')),
    el('p', 'hint', 'Odam bilan oʻynang: gʻalaba 3 ochko, durang 1. Har dushanba yangidan boshlanadi.'),
  ];
}

const badges = () => [
  el('h2', '', `${club.badges.filter((b) => b.got).length} / ${club.badges.length} nishon`),
  el('div', 'badges', club.badges.map((b) => el('div', b.got ? 'badge got' : 'badge', el('i', '', b.icon), el('span', '', b.title), el('small', '', b.got ? 'Olindi ✅' : `${b.have} / ${b.need}`)))),
];

// ---------- Topshiriqlar ----------

const take = (key) => async () => {
  const { coins, total, quests } = await api('quest', { key });
  club.coins = total;
  daily = quests;
  sound('coin');
  burst('🪙', key === 'chest' ? 30 : 12);
  tg?.HapticFeedback?.notificationOccurred('success');
  draw();
  toast(`+${coins} tanga!`);
};
function quests() {
  if (!daily) return [el('p', 'hint', 'Yuklanmoqda...')];
  const { list, chest } = daily;
  const left = list.filter((q) => !q.got).length;
  return [
    el('h2', '', 'Bugungi 3 topshiriq'),
    list.map((q) => {
      const fill = el('i');
      fill.style.width = `${(q.have / q.need) * 100}%`;
      return el('div', `row quest${q.got ? ' got' : ''}`, el('span', 'ic', q.icon), el('div', 'who', el('b', '', q.title), el('div', 'bar', fill), el('small', '', `${q.have} / ${q.need}`)),
        q.got ? el('span', 'ic', '✅') : button(q.done ? 'buy' : 'buy poor', `+${q.coins} 🪙`, q.done && take(q.key)));
    }),
    el('div', `panel chest${chest.ready ? ' ready' : ''}`, el('span', 'big', chest.got ? '📭' : '🧰'),
      button('main', chest.got ? 'Sandiq ochildi, ertaga yana!' : chest.ready ? 'Sandiqni ochish' : `Sandiqqa yana ${left} ta topshiriq`, chest.ready && take('chest')),
      el('p', 'hint', `Uchala mukofotni olsangiz, sandiqdan ${chest.max} 🪙 gacha chiqadi.`)),
    el('p', 'hint', 'Har kecha soat 00:00 da yangi topshiriqlar. 7 ta yurishdan qisqa oʻyin sanalmaydi.'),
  ].flat();
}

// ---------- Do'stlar ----------

const GAMES = {
  chess: '♟ Shaxmat', checkers: '⚫ Shashka', four: '🔴 Toʻrtta qator', nardi: '🎲 Nardi',
  durak: '🃏 Durak', domino: '🧩 Domino', sea: '🚢 Dengiz jangi', gomoku: '❌ Besh qator',
};
const STATE = { on: '🟢 onlayn', play: '🎮 oʻynayapti', off: 'onlayn emas' };
const pal = (u) => svgBox(`face fr-${u.frame}`, figure(u.figure));
const confirmed = (text) => new Promise((ok) => (tg?.initData && tg.isVersionAtLeast?.('6.2') ? tg.showConfirm(text, ok) : ok(confirm(text))));

function callMenu(u) {
  const call = (body) => async () => {
    const { table } = await api('challenge', { id: u.id, ...body });
    if (table) return (location.href = `party?id=${table}`);
    calling = null;
    draw();
    toast(`${u.name} ga taklif ketdi. Rozi boʻlsa, bot xabar beradi.`);
  };
  return [
    el('h2', '', `${u.name} bilan nima oʻynaysiz?`),
    pals.open
      ? [el('p', 'hint', 'Sizda ochiq stol bor:'), button('main', `${pals.open.icon} ${pals.open.name} stoliga chaqirish`, call({}))]
      : [
        el('div', 'pick', pals.kinds.map((kind) => button('', GAMES[kind], call({ kind })))),
        el('h2', '', '🎉 Davra stoli'),
        el('p', 'hint', 'Stol ochiladi, boshqalarni ham chaqirsangiz boʻladi.'),
        el('div', 'pick', pals.tables.map((t) => button('', `${t.icon} ${t.name}`, call({ table: t.kind, size: t.size })))),
      ],
    button('back', '⬅️ Orqaga', async () => {
      calling = null;
      draw();
    }),
  ].flat();
}

function friends() {
  if (!pals) return [el('p', 'hint', 'Yuklanmoqda...')];
  if (calling) return callMenu(calling);
  const update = (name, body, done) => async () => {
    pals = await api(name, body);
    draw();
    if (done) toast(done);
  };
  const share = `https://t.me/share/url?url=${encodeURIComponent(pals.link)}&text=${encodeURIComponent('Kel, birga oʻynaymiz! 53 xil oʻyin bor 🎮')}`;
  return [
    pals.asks.length > 0 && el('h2', '', `📩 Soʻrovlar (${pals.asks.length})`),
    pals.asks.map((u) => el('div', 'row', pal(u), el('div', 'who', el('b', '', `${u.icon} ${u.name}`)),
      button('buy', 'Qoʻshish', update('answer', { id: u.id, yes: true }, 'Endi doʻstsiz 🤝')), Object.assign(button('x', '✕', update('answer', { id: u.id, yes: false })), { ariaLabel: `${u.name}: rad etish` }))),
    el('h2', '', `Doʻstlarim (${pals.list.length})`),
    pals.list.map((u) => el('div', 'row', pal(u), el('div', 'who', el('b', '', `${u.icon} ${u.name}`), el('small', u.state, STATE[u.state])),
      button(u.state === 'on' ? 'buy' : 'buy poor', 'Chaqirish', async () => {
        calling = u;
        draw();
        scrollTo(0, 0);
      }),
      Object.assign(button('x', '✕', async () => {
        if (!(await confirmed(`${u.name} doʻstlardan oʻchirilsinmi?`))) return draw();
        return update('unfriend', { id: u.id })();
      }), { ariaLabel: `${u.name}: oʻchirish` }))),
    !pals.list.length && el('div', 'panel', el('p', '', 'Hali doʻst yoʻq. Oʻyin tugagach «Doʻst boʻlish» ni bosing yoki havolangizni yuboring.')),
    el('div', 'panel gift', el('b', '', `🎁 Doʻst chaqiring: +${pals.ref.host} 🪙`),
      el('p', '', `Doʻstingiz havolangiz orqali kirib, birinchi oʻyinini oʻynasa: sizga +${pals.ref.host}, unga +${pals.ref.guest} tanga.`),
      button('main', '📤 Havolani yuborish', async () => {
        if (tg?.openTelegramLink) tg.openTelegramLink(share);
        else open(share);
        draw();
      }),
      el('p', 'hint', `Siz chaqirgan va oʻynaganlar: ${pals.invited}. Faqat botga birinchi marta kirganlar sanaladi, kuniga ${pals.ref.daily} tagacha.`)),
  ].flat();
}

const riddle = () => (puzzle
  ? puzzleView(puzzle, { api, draw, toast, coins: (n) => (club.coins = n) })
  : [el('p', 'hint', 'Yuklanmoqda...')]);

// Yangi boʻlimlar (maydon.js): maʼlumot kelganda chiziladi.
const fresh = {};
const field = (name, view) => () => (fresh[name]
  ? view(fresh[name], { api, draw, toast, button, set: (data) => {
    fresh[name] = data;
    draw();
  } })
  : [el('p', 'hint', 'Yuklanmoqda...')]);

const load = {
  kunlik: async () => (fresh.kunlik = await api('kunlik')),
  yol: async () => (fresh.yol = await api('ustoz')),
  jang: async () => (fresh.jang = await api('jang')),
  puzzle: async () => (puzzle = await api('puzzle')),
  quests: async () => (daily = await api('quests')),
  friends: async () => (pals = await api('friends')),
};
async function refresh() {
  const now = tab;
  if (!load[now]) return;
  try {
    await load[now]();
  } catch (e) {
    toast(e.message);
  }
  if (tab === now) draw();
}

const VIEWS = { gift, kunlik: field('kunlik', kunlik), yol: field('yol', yol), jang: field('jang', jang), puzzle: riddle, quests, friends, shop, league, badges };

function draw() {
  const { level: l } = club;
  const bar = el('i');
  bar.style.width = `${l.to ? Math.round(((l.xp - l.from) / (l.to - l.from)) * 100) : 100}%`;
  $('#top').hidden = $('#tabs').hidden = false;
  $('#top').replaceChildren(
    el('div', 'lvl', el('b', '', `${l.icon} ${l.name}`), el('div', 'bar', bar), el('small', '', l.to ? `${l.xp} / ${l.to} tajriba` : `${l.xp} tajriba`)),
    el('div', 'coins', `${club.coins} 🪙`)
  );
  $('#tabs').replaceChildren(...Object.entries(TABS).map(([key, text]) => {
    const b = button(key === tab ? 'on' : '', text, async () => {
      tab = key;
      calling = null;
      draw();
      refresh();
      scrollTo(0, 0);
    });
    if (key === tab) b.setAttribute('aria-current', 'page');
    return b;
  }));
  const on = $('#tabs .on');
  $('#tabs').scrollLeft = on.offsetLeft - ($('#tabs').clientWidth - on.offsetWidth) / 2;
  $('#view').replaceChildren(...VIEWS[tab]().filter(Boolean));
}

api('club').then((data) => {
  club = data;
  draw();
  refresh();
}, (e) => ($('#view').textContent = e.message));
