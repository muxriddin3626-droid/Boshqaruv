// 3-4 kishilik durak stoli.
import { cardFace, suitIcon } from './cards.js';
import { figure } from './pieces.js';
import { make, button, cardName, spread, RANKS } from './table.js';
import { sound, buzz, react, burst, soundButton } from './fx.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.disableVerticalSwipes?.();
const $ = (s) => document.querySelector(s);
const query = new URLSearchParams(location.search);
const goBack = () => (query.get('from') === 'app' ? (location.href = 'love?tab=play') : tg?.close?.());
if (query.get('from') === 'app' && tg?.BackButton) {
  tg.BackButton.show();
  tg.BackButton.onClick(goBack);
}

let ws;
let g = null;
let gotAt = 0;
let fatal = false;
let seen = { hand: new Set(), table: new Set() };
const send = (data) => ws?.readyState === 1 && ws.send(JSON.stringify(data));

function stopWith(text) {
  fatal = true;
  $('#status').textContent = text;
  $('#actions').hidden = $('#reactions').hidden = true;
}

function connect() {
  ws = new WebSocket(`${location.origin.replace('http', 'ws')}/ws`);
  ws.onopen = () => send({ t: 'party', initData: tg?.initData || '', id: query.get('id') });
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.t === 'error') return stopWith(msg.text);
    if (msg.t === 'left') {
      stopWith('Siz stoldan chiqdingiz.');
      return setTimeout(goBack, 700);
    }
    if (msg.t === 'react') {
      const from = msg.seat === g?.me ? $('#mine .face') : $(`[data-seat="${msg.seat}"] .face`);
      return from && react(msg.emoji, from);
    }
    const was = g;
    g = msg.g;
    gotAt = Date.now();
    if (was) effects(was);
    return render();
  };
  ws.onclose = () => {
    if (fatal || g?.status === 'done') return;
    $('#status').textContent = 'Aloqa uzildi, qayta ulanmoqda...';
    setTimeout(connect, 1500);
  };
}

function effects(was) {
  if (g.status === 'done') {
    if (was.status === 'done') return;
    const how = g.loser === g.me ? 'loss' : g.loser === null ? 'draw' : 'win';
    sound(how);
    buzz(how);
    if (how === 'win') burst('🎉🏆✨🪙', 24);
    if (how === 'loss') burst('🤡', 10);
    return;
  }
  if (g.status !== 'active') return;
  if (JSON.stringify([was.table, was.prev]) !== JSON.stringify([g.table, g.prev])) sound('card');
  if (g.moves.length && !was.moves?.length) buzz('turn');
}

function face(seat) {
  const box = make('span', `face fr-${seat.frame}`, figure(seat.figure));
  if (seat.photo) {
    const img = new Image();
    img.alt = '';
    img.onload = () => box.replaceChildren(img);
    img.src = seat.photo;
  }
  return box;
}
const text = (tag, cls, value) => Object.assign(document.createElement(tag), { className: cls, textContent: value });

// Mendan keyin yuradiganlar chapdan o'ngga.
const others = () => Array.from({ length: g.size - 1 }, (_, k) => (g.me + 1 + k) % g.size);

function seatBox(i) {
  const seat = g.seats[i];
  if (!seat) {
    const free = make('div', 'seat free');
    free.append(make('span', 'face', '<b>+</b>'), text('span', 'who', 'Boʻsh joy'));
    return free;
  }
  const el = make('div', `seat bk-${seat.back}`);
  el.dataset.seat = i;
  if (g.status === 'active' && g.turn === i) el.classList.add('on');
  el.append(face(seat), text('span', 'who', seat.name));
  if (g.status === 'open') return el;
  if (seat.place) el.classList.add('gone');
  const role = g.status === 'done' ? (g.loser === i ? '🤡' : ['', '🥇', '🥈', '🥉'][seat.place]) : seat.place ? ['', '🥇', '🥈', '🥉'][seat.place] : g.defender === i ? '🛡' : g.attacker === i ? '⚔️' : '';
  if (role) el.append(text('i', 'role', role));
  const fan = make('div', 'fan top');
  const cards = seat.hand ? seat.hand.map((c) => make('span', 'card', cardFace(c))) : Array.from({ length: Math.min(seat.count, 8) }, () => make('span', 'card back'));
  spread(cards, 88, 30);
  fan.append(...cards);
  el.append(fan);
  if (seat.count) el.append(text('b', 'num-cards', String(seat.count)));
  if (seat.auto && !seat.place) el.append(text('small', '', 'kompyuter yurmoqda'));
  return el;
}

const short = (i) => {
  const { name } = g.seats[i];
  return name.length > 14 ? `${name.slice(0, 13).trim()}…` : name;
};

function hint() {
  if (g.status === 'done') {
    const head = g.loser === null ? '🤝 Durang' : g.loser === g.me ? '🤡 Siz durak boʻldingiz!' : `🏆 Siz qutuldingiz! ${short(g.loser)} - durak`;
    return `${head}${g.reward ? ` · +${g.reward.coins} 🪙${g.reward.up ? ` · 🎉 ${g.reward.up}` : ''}` : ''}`;
  }
  if (g.status === 'open') return g.open ? 'Odamlar yigʻilmoqda...' : 'Doʻstlaringizni chaqiring';
  const mine = g.turn === g.me;
  if (g.seats[g.me].place) return `Siz ${g.seats[g.me].place}-boʻlib chiqdingiz! Qolganlar oʻynayapti`;
  if (!mine) return g.defender === g.me ? (g.taking ? 'Olyapsiz. Yana tashlashlari mumkin' : 'Sizga tashlashyapti...') : `${short(g.turn)} oʻylayapti...`;
  if (g.defender === g.me) return 'Yoping yoki oling';
  if (!g.table.length) return `Karta tashlang: ${short(g.defender)} ga`;
  return g.taking ? `${short(g.defender)} olyapti. Yana tashlaysizmi?` : 'Yana tashlang yoki «Bito» bosing';
}

function renderTable(root) {
  const mine = g.moves.length > 0;
  const width = root.clientWidth - 40;
  const top = make('div', `seats n${g.size - 1}`);
  top.append(...others().map(seatBox));

  const deck = make('div', 'stock');
  if (g.deck) deck.append(make('span', 'card trump', cardFace(g.trumpCard)));
  if (g.deck > 1) deck.append(make('span', 'card back pile'));
  deck.append(make('small', '', g.deck ? `${suitIcon(g.trump)} ${g.deck} ta` : `${suitIcon(g.trump)} kozir`));
  if (!g.deck) deck.classList.add('empty');

  const old = !g.table.length && g.prev;
  const table = make('div', `felt${old ? ' old' : ''}`);
  for (const p of old ? g.prev.table : g.table) {
    const pair = make('div', 'pair');
    const defender = old ? g.prev.by : g.defender;
    for (const [c, by, cls] of [[p.a, p.by, ''], [p.b, defender, ' over']]) {
      if (c) pair.append(make('span', `card${cls}${seen.table.has(c) ? '' : by === g.me ? ' fly-up' : ' fly-down'}`, cardFace(c)));
    }
    table.append(pair);
  }
  if (old) table.append(text('em', g.prev.how, g.prev.how === 'bito' ? '✔ Bito' : g.prev.by === g.me ? 'Siz oldingiz' : `${short(g.prev.by)} oldi`));
  seen.table = new Set((old ? g.prev.table : g.table).flatMap((p) => [p.a, p.b]));

  const heap = make('div', 'heap');
  if (g.out) heap.append(...Array.from({ length: Math.min(3, Math.ceil(g.out / 8)) }, () => make('span', 'card back')));
  const mid = make('div', `mid-row bk-${g.seats[g.me].back}`);
  mid.append(deck, table, heap);

  const play = (id) => {
    send({ t: 'move', id });
    g.moves = [];
    render();
  };
  const can = (id) => g.moves.some((m) => m.id === id);
  const order = (c) => (c[1] === g.trump ? 100 : 'shcd'.indexOf(c[1]) * 10) + RANKS.indexOf(c[0]);
  const hand = make('div', 'fan own');
  const cards = g.hand.slice().sort((a, b) => order(a) - order(b)).map((c) => {
    const el = button(`card${mine ? (can(c) ? ' can' : ' cant') : ''}${seen.hand.has(c) ? '' : ' deal'}`, cardFace(c), can(c) && (() => play(c)), cardName(c));
    el.dataset.card = c;
    return el;
  });
  hand.style.setProperty('--rows', spread(cards, width, 66, 9) - 1);
  hand.append(...cards);
  seen.hand = new Set(g.hand);

  const acts = make('div', 'acts');
  if (can('bito')) acts.append(button('act', g.taking ? 'Boʻldi, olsin' : '✔ Bito', () => play('bito')));
  if (can('oldi')) acts.append(button('act take', '✋ Olaman', () => play('oldi')));
  if (!acts.children.length && g.status === 'active') acts.append(text('span', 'say', hint()));
  root.replaceChildren(top, mid, acts, hand);
}

function renderOpen(root) {
  const top = make('div', `seats n${g.size} wait`);
  top.append(...Array.from({ length: g.size }, (_, i) => seatBox(i)));
  const more = make('div', 'waiting');
  more.append(text('h2', '', `${g.seats.length} / ${g.size}`), text('p', 'left', ''));
  if (g.link) {
    const share = `https://t.me/share/url?url=${encodeURIComponent(g.link)}&text=${encodeURIComponent('Durak oʻynaymizmi? Stolda joy bor!')}`;
    more.append(button('act', '📤 Doʻstni chaqirish', () => (tg?.openTelegramLink ? tg.openTelegramLink(share) : open(share))));
  }
  if (g.host) more.append(button('act take', '🤖 Kompyuter bilan boshlash', () => send({ t: 'fill' })));
  root.replaceChildren(top, more);
}

function render() {
  const root = $('#board');
  root.className = `durak cloth ft-${g.felt}`;
  if (g.status === 'open') renderOpen(root);
  else renderTable(root);

  const me = g.seats[g.me];
  $('#mine').hidden = false;
  $('#mine').classList.toggle('on', g.status === 'active' && g.turn === g.me);
  const key = `${me.photo}${me.frame}${me.figure}`;
  if ($('#mine .face').dataset.key !== key) {
    const f = face(me);
    f.dataset.key = key;
    $('#mine .face').replaceWith(f);
  }
  $('#mine .name').textContent = me.name;
  $('#mine .rating').textContent = `${me.level}${me.auto ? ' kompyuter yurmoqda' : ''}`;
  $('#status').textContent = hint();
  $('#reactions').hidden = g.status === 'open';
  if ($('#reactions').children.length !== g.reactions.length) {
    $('#reactions').replaceChildren(...g.reactions.map((emoji) => button('', emoji, () => send({ t: 'react', emoji }), `Reaksiya ${emoji}`)));
  }
  $('#actions').hidden = false;
  $('#actions').replaceChildren(button('', g.status === 'done' ? '✖️ Yopish' : '🚪 Stoldan chiqish', () => {
    if (g.status === 'done') return goBack();
    const ask = 'Stoldan chiqasizmi?' + (g.status === 'active' && !me.place ? ' Oʻrningizga kompyuter yuradi, tanga berilmaydi.' : '');
    const yes = (ok) => ok && send({ t: 'leave' });
    return tg?.initData && tg.isVersionAtLeast?.('6.2') ? tg.showConfirm(ask, yes) : yes(confirm(ask));
  }));
  tick();
}

function tick() {
  if (!g || fatal) return;
  const passed = Date.now() - gotAt;
  if (g.status === 'open') {
    const el = $('.left');
    if (el) el.textContent = g.fillIn === null ? 'Hamma yigʻilsa, oʻyin oʻzi boshlanadi.' : `${Math.ceil(Math.max(0, g.fillIn - passed) / 1000)} soniyadan keyin boʻsh joylarga kompyuter 🤖 oʻtiradi`;
  }
  const left = g.status === 'active' ? Math.max(0, g.time - passed) : 0;
  const part = `${Math.round((left / g.limit) * 100)}%`;
  document.querySelectorAll('.seat.on').forEach((el) => el.style.setProperty('--time', part));
  const mine = g.status === 'active' && g.turn === g.me;
  $('#mine .clock').hidden = !mine;
  if (mine) {
    const s = Math.ceil(left / 1000);
    $('#mine .clock').textContent = `0:${String(s).padStart(2, '0')}`;
    $('#mine .clock').className = `clock on${s <= 10 ? ' low' : ''}`;
  }
}
setInterval(tick, 250);
soundButton($('#sound'));
connect();
