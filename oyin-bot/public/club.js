// Kunlik sovg'a, do'kon, haftalik liga va nishonlar.
import { cardFace } from './cards.js';
import { figure } from './pieces.js';
import { sound, burst } from './fx.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
const $ = (s) => document.querySelector(s);
const query = new URLSearchParams(location.search);
const TABS = { gift: "🎁 Sovg'a", shop: "🛍 Do'kon", league: '🏆 Liga', badges: '🎖 Nishon' };
let tab = Object.hasOwn(TABS, query.get('tab') || '') ? query.get('tab') : 'gift';
let club;

if (query.get('from') === 'app' && tg?.BackButton) {
  tg.BackButton.show();
  tg.BackButton.onClick(() => (location.href = 'love?tab=play'));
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
    el('div', `day${i < done ? ' got' : i === done && club.claim ? ' now' : ''}`, el('small', '', `${i + 1}-kun`), el('b', '', i < done ? '✅' : i === 6 ? '🎁' : '🪙'), el('span', '', `+${n}`))
  );
  const next = club.gifts[Math.min(club.streak, 6)];
  return [
    el('h2', '', club.streak ? `🔥 Ketma-ket ${club.streak} kun` : 'Har kuni kiring, tanga oling'),
    el('div', 'days', days),
    button('main', club.claim ? `🎁 +${next} tanga olish` : 'Ertaga yana keling', club.claim && (async () => {
      const { got, club: fresh } = await api('claim');
      club = fresh;
      sound('coin');
      burst('🪙', 14);
      tg?.HapticFeedback?.notificationOccurred('success');
      draw();
      toast(`+${got.coins} tanga!`);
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
      const b = x.on ? button('on', 'Tanlangan') : x.own ? button('', 'Tanlash', () => act('wear')) : button(club.coins >= x.price ? 'buy' : 'buy poor', `${x.price} 🪙`, () => act('buyskin'));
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

const VIEWS = { gift, shop, league, badges };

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
      draw();
      scrollTo(0, 0);
    });
    if (key === tab) b.setAttribute('aria-current', 'page');
    return b;
  }));
  $('#view').replaceChildren(...VIEWS[tab]());
}

api('club').then((data) => {
  club = data;
  draw();
}, (e) => ($('#view').textContent = e.message));
