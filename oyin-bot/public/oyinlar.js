// Rasmli menyu: har bir o'yinning haqiqiy ekrani va bir qatorlik izohi. Bosilsa - tushuntirish va "Oʻynash".
import { warm } from './hajm.js';

const tg = window.Telegram?.WebApp;
setTimeout(warm, 2500); // rasmlar yuklanib boʻlgach oʻyinlarning 3D fayllari olinadi
tg?.ready();
tg?.expand();
tg?.disableVerticalSwipes?.();
tg?.setHeaderColor?.('#2b2257');
tg?.setBackgroundColor?.('#14122b');
const $ = (s) => document.querySelector(s);
const query = new URLSearchParams(location.search);
const box = $('#box');
const TABS = { top: '🔥 Eng zoʻr', doska: '♟ Doska, karta', sport: '🏆 Sport', jang: '💥 Jang', qiz: '🎀 Bezash', aql: '🧠 Aql', davra: '🎭 Davra', ikki: '💞 Ikki kishi', yakka: '🌸 Bir kishilik' };

function el(tag, cls = '', ...kids) {
  const node = Object.assign(document.createElement(tag), { className: cls });
  node.append(...kids.filter(Boolean));
  return node;
}
function button(cls, text, fn) {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = fn;
  return b;
}
let timer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').classList.remove('on'), 3200);
}
async function api(name, body = {}) {
  const res = await fetch(`../api/${name}`, {
    method: 'POST', headers: { 'X-Init-Data': tg?.initData || '', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('Internet aloqasi yoʻq.');
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi.');
  return data;
}
const board = (id) => (location.href = `./?game=${id}&from=menu`);
const table = (id) => (location.href = `party?id=${id}&from=menu`);
const people = ({ sizes }) => (sizes[0] === 1 ? '👤 1 kishi' : `👥 ${sizes.length > 1 ? `${sizes[0]}-${sizes.at(-1)}` : sizes[0]} kishi`);

let seeking = false;
let ws;
// Raqib topilsa, server shu ulanishga aytadi.
function listen() {
  ws = new WebSocket(`${location.origin.replace('http', 'ws')}/ws`);
  ws.onopen = () => {
    ws.send(JSON.stringify({ t: 'app', initData: tg?.initData || '' }));
    // Uzilib qolgan paytda oʻyin boshlangan boʻlishi mumkin.
    if (seeking) api('playing').then(({ game }) => game && board(game)).catch(() => {});
  };
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.t === 'game' && seeking) board(msg.id);
  };
  ws.onclose = () => seeking && setTimeout(listen, 1500);
}

// Bitta bosishda bitta soʻrov: tugma javob kelguncha oʻchadi.
const once = (fn) => async (e) => {
  const b = e.currentTarget;
  b.disabled = true;
  try {
    await fn();
  } catch (err) {
    toast(err.message);
  } finally {
    b.disabled = false;
  }
};

function seek(g) {
  seeking = true;
  listen();
  const panel = el('div', 'seek', el('b', '', g.icon), el('h2', '', 'Raqib qidirilmoqda...'),
    el('p', '', 'Onlayn odamlarga ham yozamiz. 10 soniyada odam topilmasa, kompyuter raqib 🤖 qoʻshiladi.'),
    button('go', '🤖 Kutmasdan boshlash', once(async () => {
      const { game } = await api('solo', { kind: g.id });
      if (game) board(game);
    })),
    button('go soft', 'Bekor qilish', () => box.close()));
  box.replaceChildren(panel);
}
box.onclose = () => {
  if (!seeking) return;
  seeking = false;
  ws?.close();
  api('stop').catch(() => {});
};
box.onclick = (e) => e.target === box && box.close();

// Hozir ketayotgan oʻyinlar: bosilsa, tomoshabin boʻlib ochiladi.
async function live() {
  const { games } = await api('jonli');
  const x = button('x', '✕', () => box.close());
  x.ariaLabel = 'Yopish';
  const rows = games.map((g) => {
    const b = button('live-row', '', () => (location.href = `./?korish=${g.id}&from=menu`));
    b.append(el('b', '', g.icon), el('span', '', el('strong', '', g.who.join(' va ')), el('small', '', `${g.name}, ${g.moves} ta yurish${g.robot ? '' : ', ikkalasi ham odam'}`)), el('b', '', '👀'));
    return b;
  });
  box.replaceChildren(el('div', 'live-list', x, el('h2', '', '👀 Jonli oʻyinlar'),
    ...(rows.length ? rows : [el('p', '', 'Hozir doskalarda oʻyin yoʻq. Oʻzingiz boshlang, boshqalar sizni koʻrsin!')])));
  if (!box.open) box.showModal();
}

function show(g) {
  const solo = g.id.startsWith('y:');
  const buttons = solo ? [button('go', '▶️ Oʻynash', () => (location.href = `yakka?g=${g.id.slice(2)}&from=menu`))]
    : g.id.startsWith('p:') ? [button('go', '▶️ Oʻynash', once(async () => table((await api('party', { kind: g.id.slice(2), size: g.size })).id)))]
      : [button('go', '🔎 Odam bilan oʻynash', once(async () => {
        const { game } = await api('play', { kind: g.id });
        if (game) board(game);
        else seek(g);
      })), button('go soft', '🤖 Kompyuter bilan', once(async () => {
        const { game } = await api('solo', { kind: g.id });
        if (game) board(game);
      }))];
  const x = button('x', '✕', () => box.close());
  x.ariaLabel = 'Yopish';
  box.replaceChildren(el('div', 'sheet', Object.assign(new Image(), { src: `img/${g.img}.jpg?v=${g.ver}`, alt: '' }), x, el('i', '', people(g)), el('h2', '', `${g.icon} ${g.name}`), el('p', '', g.about), ...buttons));
  box.showModal();
  tg?.HapticFeedback?.impactOccurred('light');
}

const card = (g) => {
  const b = button('game', '', () => show(g));
  b.dataset.id = g.id;
  b.append(Object.assign(new Image(), { loading: 'lazy', decoding: 'async', src: `img/${g.img}.jpg?v=${g.ver}`, alt: '' }), el('i', '', people(g)), el('b', '', g.name), el('small', '', g.what));
  return b;
};

function draw({ groups, game, party }) {
  $('#view').replaceChildren(...[
    (game || party) && button('resume', '▶️ Boshlangan oʻyinni davom ettirish', () => (game ? board(game) : table(party))),
    !game && !party && button('resume live', '👥 Odam bilan oʻynash', once(async () => {
      const res = await api('odam');
      if (res.party) table(res.party);
      else if (res.game) board(res.game);
      else {
        seek(groups.flatMap((x) => x.games).find((x) => x.id === res.kind));
        box.showModal();
      }
    })),
    el('div', 'quick', ...[['📨', 'Kunlik oʻyin', 'Albatta odam bilan', 'kunlik'], ['🏅', 'Ustozlar yoʻli', '20 ta bosqich', 'yol'], ['🗺', 'Viloyatlar jangi', 'Viloyatingiz uchun', 'jang'], ['🧰', '7 kunlik sandiq', 'Har kuni sovgʻa', 'gift']].map(([icon, name, what, tab]) => {
      const b = button('', '', () => (location.href = `club?tab=${tab}&from=menu`));
      b.append(el('b', '', icon), el('span', '', name), el('small', '', what));
      return b;
    })),
    button('resume watch', '👀 Jonli oʻyinlarni koʻrish', once(live)),
    ...groups.map(({ key, title, note, games }) => {
      const s = el('section', '', el('h2', '', title), el('p', '', note), el('div', 'grid', ...games.map(card)));
      s.id = key;
      return s;
    }),
  ].filter(Boolean));
  const tabs = groups.map(({ key }) => {
    const b = button('', TABS[key], () => $(`#${key}`).scrollIntoView());
    b.dataset.key = key;
    return b;
  });
  $('#tabs').replaceChildren(...tabs);
  // Qaysi boʻlim koʻrinib tursa, tepada oʻsha yonadi.
  let on = '';
  const mark = () => {
    const now = [...document.querySelectorAll('section')].findLast((s) => s.getBoundingClientRect().top < 150)?.id || groups[0].key;
    if (now === on) return;
    on = now;
    for (const b of tabs) {
      b.classList.toggle('on', b.dataset.key === on);
      if (b.dataset.key === on) $('#tabs').scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' });
    }
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
  // Boshqa sahifadan kelganlar: jonli oʻyinlar roʻyxati yoki shu oʻyinga raqib qidirish.
  if (query.get('jonli')) live().catch((e) => toast(e.message));
  const kind = query.get('qidir');
  const wanted = kind && !game && !party && groups.flatMap((x) => x.games).find((x) => x.id === kind);
  if (wanted) show(wanted);
  const want = query.get('tur');
  if (want && Object.hasOwn(TABS, want)) $(`#${want}`)?.scrollIntoView({ behavior: 'instant' });
}

api('katalog').then(draw).catch((e) => $('#view').replaceChildren(el('p', 'note', e.message)));
