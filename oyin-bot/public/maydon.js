// Klub sahifasining uch boʻlimi: kunlik oʻyin, ustozlar yoʻli va viloyatlar jangi.
import { figure } from './pieces.js';

function el(tag, cls = '', ...kids) {
  const node = Object.assign(document.createElement(tag), { className: cls });
  node.append(...kids.flat().filter((x) => x || x === 0));
  return node;
}
const svgBox = (cls, html) => Object.assign(document.createElement('div'), { className: cls, innerHTML: html });
const span = (ms) => (ms >= 864e5 ? `${Math.floor(ms / 864e5)} kun` : ms >= 36e5 ? `${Math.floor(ms / 36e5)} soat` : `${Math.max(1, Math.ceil(ms / 6e4))} daqiqa`);

// ---------- Kunlik oʻyin ----------

const HOW = { win: '🏆 Yutdingiz', loss: '😔 Yutqazdingiz', draw: '🤝 Durang' };
export function kunlik(data, { api, set, toast, button }) {
  const start = (kind) => async () => {
    const res = await api('kunlikplay', { kind });
    if (res.state === 'started') return (location.href = `./?kunlik=${res.id}&from=club`);
    set(res);
    return toast('Joyingiz tayyor. Kimdir qoʻshilsa, bot yozadi!');
  };
  const line = (g) => {
    if (g.state === 'open') {
      return el('div', 'row', el('span', 'ic', g.icon), el('div', 'who', el('b', '', 'Raqib kutilmoqda...'), el('small', '', `${g.game}. Topilsa, bot yozadi`)),
        Object.assign(button('x', '✕', async () => set(await api('kunlikstop', { id: g.id }))), { ariaLabel: 'Bekor qilish' }));
    }
    const mine = g.state === 'mine';
    return el('div', `row${mine ? ' hot' : ''}`, el('span', 'ic', g.icon),
      el('div', 'who', el('b', '', g.rival), el('small', mine ? 'on' : '', g.state === 'done' ? `${HOW[g.how]}, ${g.n} ta yurish` : mine ? `Navbat sizda, ${span(g.left)} qoldi` : `Raqib oʻylayapti, ${span(g.left)} bor`)),
      button(mine ? 'buy' : 'buy poor', mine ? 'Yurish' : 'Koʻrish', async () => (location.href = `./?kunlik=${g.id}&from=club`)));
  };
  return [
    el('div', 'hero', el('b', '', '📨 Albatta odam bilan'), el('p', '', 'Har yurishga 1 kun vaqt. Raqib hozir onlayn boʻlmasa ham oʻynaysiz: u yursa, bot sizga yozadi.')),
    el('div', 'pick', Object.entries(data.kinds).map(([kind, [icon, name]]) => button('new', `${icon} ${name} boshlash`, start(kind)))),
    data.games.length > 0 && el('h2', '', 'Oʻyinlarim'),
    data.games.map(line),
    el('p', 'hint', `Birdaniga ${data.most} tagacha oʻyin. 1 kunda yurmagan odam yutqazadi.`),
  ].flat();
}

// ---------- Ustozlar yoʻli ----------

let kind = '';
export function yol(data, { api, draw, button, toast }) {
  kind ||= data.steps.checkers >= data.steps.chess ? 'checkers' : 'chess';
  const done = data.steps[kind];
  const now = Math.min(done + 1, data.list.length);
  const go = (step) => async () => {
    const { game } = await api('ustozplay', { kind, step });
    location.href = `./?game=${game}&from=club`;
  };
  const over = done >= data.list.length;
  const rival = data.list[now - 1];
  // Yoʻl ilon izi: har qadam navbat bilan chap va oʻngga suriladi.
  const nodes = data.list.map((m, i) => {
    const n = i + 1;
    const state = n <= done ? 'past' : n === now ? 'here' : 'far';
    const b = button(`stop ${state}`, '', n > now ? null : go(n));
    b.append(svgBox('face', figure(m.figure)), el('i', '', n <= done ? '✅' : n > now ? '🔒' : String(n)));
    b.ariaLabel = `${n}-bosqich: ${m.name}`;
    const row = el('div', 'leg', b, el('div', 'tag', el('b', '', m.name), el('small', '', n <= done ? 'Yengilgan' : `+${m.coins} 🪙${n === data.list.length ? ` va ${data.last}` : ''}`)));
    row.style.setProperty('--x', `${Math.round(Math.sin(i * 0.9) * 50 + 50)}%`);
    return row;
  });
  return [
    el('div', 'pick', Object.entries(data.kinds).map(([k, [icon, name]]) => button(k === kind ? 'sel' : '', `${icon} ${name} ${data.steps[k]}/${data.list.length}`, async () => {
      kind = k;
      draw();
    }))),
    el('div', 'hero rival', svgBox('face big', figure(rival.figure)),
      el('div', 'who', el('small', '', over ? 'Hamma ustozlar yengildi!' : `${now}-bosqich`), el('b', '', rival.name), el('small', '', over ? '👑 Siz haqiqiy ustasiz' : `Yutsangiz: +${rival.coins} 🪙`))),
    button('main', over ? '🔁 Oxirgi ustoz bilan yana' : '⚔️ Jangga chiqish', go(now)),
    el('p', 'hint', 'Hammasi kompyuter raqib 🤖. Har biri oldingisidan kuchliroq, yutqazsangiz qayta urinasiz.'),
    el('div', 'road', nodes),
  ];
}

// ---------- Viloyatlar jangi ----------

let choosing = false;
export function jang(data, { api, set, draw, button, toast }) {
  const pick = (name) => async () => {
    const res = await api('jangtanla', { name });
    choosing = false;
    set(res);
    toast(`Siz endi ${name} safidasiz! 💪`);
  };
  if (choosing || !data.mine) {
    return [
      el('h2', '', '📍 Qaysi viloyat uchun oʻynaysiz?'),
      el('p', 'hint', 'Ismingiz viloyatingizning eng yaxshilari orasida koʻrinadi.'),
      el('div', 'pick', data.list.map((name) => button(name === data.mine ? 'sel' : '', name, pick(name)))),
    ];
  }
  const top = Math.max(1, data.board[0].points);
  const mine = data.board.find((r) => r.name === data.mine);
  const ahead = data.board[mine.place - 2];
  const lines = data.board.map((r) => {
    const fill = el('i');
    fill.style.width = `${Math.round((r.points / top) * 100)}%`;
    return el('li', r.name === data.mine ? 'me' : '', el('b', '', r.points ? ['🥇', '🥈', '🥉'][r.place - 1] || String(r.place) : '·'),
      el('div', 'who', el('span', '', r.name), el('div', 'bar', fill)), el('small', '', r.points ? `${r.points} ochko` : '0'));
  });
  return [
    el('div', 'hero', el('small', '', `Tugashiga ${span(Math.max(0, data.ends - Date.now()))} qoldi`), el('b', '', `🗺 ${data.mine}: ${mine.points ? `${mine.place}-oʻrin` : 'hali ochko yoʻq'}`),
      el('p', '', !mine.points ? 'Birinchi ochkoni siz bering!' : ahead ? `${ahead.name}ga yetish uchun ${ahead.points - mine.points + 1} ochko kerak` : 'Birinchi oʻrindasiz, boʻshashmang!'),
      el('p', '', `Siz bergan ochko: ${data.my}`)),
    button('main', '🎮 Viloyatim uchun oʻynash', async () => (location.href = 'oyinlar')),
    !data.chosen && el('div', 'panel', el('p', '', `Ismingiz ${data.mine} qahramonlari orasida chiqsinmi?`), button('main', '✅ Ha, koʻrinsin', pick(data.mine))),
    el('ol', 'league', lines),
    data.heroes.length > 0 && el('h2', '', `💪 ${data.mine} qahramonlari`),
    data.heroes.length > 0 && el('ol', 'league', data.heroes.map((h, i) => el('li', h.me ? 'me' : '', el('b', '', ['🥇', '🥈', '🥉'][i] || String(i + 1)), el('span', 'who', h.me ? 'Siz' : h.name), el('small', '', `${h.points} ochko`)))),
    el('div', 'panel', el('b', '', 'Qoidasi'), el('p', '', '👥 Odamni yutsangiz +3, durang +1, kompyuterni 🤖 yutsangiz +1 ochko.'),
      el('p', '', `🎁 Gʻolib viloyatning 1-3-oʻrinlari +${data.prizes.slice(0, 3).join(', +')} 🪙, 4-10-oʻrinlari +${data.prizes[3]} 🪙 oladi.`),
      el('p', 'hint', `Sovrin uchun kamida ${data.least} ochko kerak. Har dushanba yangidan boshlanadi.${data.last ? ` Oʻtgan hafta gʻolibi: ${data.last}.` : ''}`)),
    button('back', '📍 Viloyatni almashtirish', async () => {
      choosing = true;
      draw();
      scrollTo(0, 0);
    }),
  ];
}
