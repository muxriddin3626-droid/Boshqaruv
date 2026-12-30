// Davra stoli: ulanish, joylar, kutish xonasi, reaksiya. O'yinning o'z ekrani p-*.js da.
import { figure } from './pieces.js';
import { make, button, spread, world } from './table.js';
import { intro } from './kirish.js';
import { howButton, howTurn, firstTime } from './how.js';
import { openPay } from './pay.js';
import { sound, buzz, react, burst, soundButton, counts } from './fx.js';
import { openShare } from './share.js';
import { warm } from './hajm.js';
import { unpack } from './farq.js';

warm(false); // stol ulanguncha 3D kutubxona yuklana boshlaydi

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.setHeaderColor?.('#2b2257');
tg?.setBackgroundColor?.('#14122b');
tg?.disableVerticalSwipes?.();
const $ = (s) => document.querySelector(s);
const query = new URLSearchParams(location.search);
const back = { app: 'love?tab=play', menu: 'oyinlar' }[query.get('from')];
const goBack = () => (back ? (location.href = back) : tg?.close?.());
if (back && tg?.BackButton) {
  tg.BackButton.show();
  tg.BackButton.onClick(goBack);
}

let ws;
let g = null;
let gotAt = 0;
let fatal = false;
let game = null;
let asked = ''; // stoldoshi yangi stol ochdi
let busy = false;
let fresh = false; // aloqa hozirgina qayta tiklandi
let queue = Promise.resolve();
const send = (data) => ws?.readyState === 1 && ws.send(JSON.stringify(data));

function stopWith(text) {
  fatal = true;
  $('#status').hidden = false;
  $('#status').textContent = text;
  $('#actions').hidden = $('#reactions').hidden = true;
}

function victory(reward) {
  document.querySelector('.left-win')?.remove();
  const box = make('dialog', 'how left-win');
  const go = (label, cls, fn) => button(cls, label, fn);
  box.append(text('h2', '', '🏆 Siz yutdingiz!'), text('p', '', `Raqib oʻyindan chiqib ketdi.${reward ? ` +${reward.coins} 🪙` : ''}`),
    go('🔄 Qayta oʻynash', 'act take', () => {
      fatal = false;
      box.remove();
      playAgain();
    }),
    go('✖️ Yopish', 'act', goBack));
  box.oncancel = (e) => e.preventDefault();
  document.body.append(box);
  document.querySelector('dialog.how[open]')?.close();
  box.showModal();
}

const playNext = () => playAgain({ t: 'quick', initData: tg?.initData || '', kind: g.next.kind });
function playAgain(data = { t: 'again', initData: tg?.initData || '', party: g.id, kind: g.kind, size: g.size }) {
  busy = true;
  render();
  if (ws.readyState === 1) return send(data);
  connect();
  ws.onopen = () => send(data);
}

function connect() {
  ws = new WebSocket(`${location.origin.replace('http', 'ws')}/ws`);
  ws.onopen = () => {
    if (g) fresh = true;
    send({ d: 1, t: query.has('new') ? 'quick' : 'party', initData: tg?.initData || '', id: query.get('id'), kind: query.get('kind') || undefined });
  };
  ws.onmessage = (e) => {
    const msg = unpack(e.data);
    if (msg.t === 'error') return stopWith(msg.text);
    if (msg.t === 'won') { // raqib chiqib ketdi
      if (!g) return stopWith('Raqib chiqib ketdi, oʻyin tugadi.');
      if (fatal) return undefined;
      fatal = true;
      buzz('win');
      return victory(msg.reward);
    }
    if (msg.t === 'left') {
      stopWith(msg.idle ? '⏳ Ikki marta navbatni oʻtkazib yubordingiz, stoldan chiqarildingiz.' : 'Siz stoldan chiqdingiz.');
      return setTimeout(goBack, msg.idle ? 4000 : 700);
    }
    if (msg.t === 'next') {
      fatal = true;
      try {
        if (msg.came) sessionStorage.setItem('came', msg.came);
      } catch { /* xotira yopiq: xabarsiz ham boʻladi */ }
      if (msg.game) return location.replace(`./?game=${msg.game}`);
      return location.replace(`party?id=${msg.party}${query.get('from') ? `&from=${query.get('from')}` : ''}`);
    }
    if (msg.t === 'again') {
      asked = msg.name;
      buzz('turn');
      return render();
    }
    if (msg.t === 'refused' && !g) return stopWith(msg.text);
    if (msg.t === 'refused') {
      busy = false;
      render();
      return tg?.initData && tg.isVersionAtLeast?.('6.2') ? tg.showAlert(msg.text) : alert(msg.text);
    }
    if (msg.t === 'taps') {
      if (g) g.left = msg.left;
      return counts($('#reactions').children, msg.left);
    }
    if (msg.t === 'pay') return openPay().catch((e) => notice(e.message));
    if (msg.t === 'notice') return notice(msg.text);
    if (msg.t === 'late') {
      buzz('turn');
      return toast(msg.text);
    }
    if (msg.t === 'joined') { // robot oʻrniga odam keldi: ism va rasm yangilansin
      fresh = true;
      renamed = true;
      came(msg.name);
    }
    if (msg.t === 'react') {
      game?.mood?.(msg.seat, msg.emoji); // 3D odamcha ham shu kayfiyatni koʻrsatadi
      const from = msg.seat === g?.me ? $('#mine .face') : $(`[data-seat="${msg.seat}"] .face`);
      return from && react(msg.emoji, from);
    }
    if (msg.t === 'ink') {
      queue = queue.then(() => game?.ink?.(msg)).catch((err) => console.error(err));
      return;
    }
    if (msg.t === 'say') return game?.said?.(msg, g, ui);
    const at = Date.now();
    queue = queue.then(() => (msg.t !== 'frame' ? take(msg.g, at) : g && take({ ...g, ...msg.g, seats: g.seats.map((s, i) => ({ ...s, ...msg.g.seats[i] })) }, at))).catch((err) => console.error(err));
  };
  ws.onclose = () => {
    if (busy && !fatal) {
      busy = false;
      render();
    }
    if (fatal || g?.status === 'done') return;
    $('#status').hidden = false;
    $('#status').textContent = 'Aloqa uzildi, qayta ulanmoqda...';
    setTimeout(connect, 1500);
  };
}

let renamed = false;
// Ko'p o'yinlar joylarni bir marta chizadi: yangi odamning ismi va rasmi shu yerda almashadi.
function rename() {
  renamed = false;
  for (const el of document.querySelectorAll('#board [data-seat]')) {
    const s = g.seats[el.dataset.seat];
    if (!s) continue;
    el.querySelector('.who')?.replaceChildren(s.name);
    el.querySelector('.face')?.replaceWith(face(s));
  }
}
function came(name, tail = '') {
  toast(`🎉 ${name} keldi! Endi jonli odam bilan oʻynayapsiz${tail}`);
}
function toast(words) {
  document.querySelector('.came')?.remove();
  const box = text('div', 'came', words);
  box.setAttribute('role', 'status');
  document.body.append(box);
  setTimeout(() => box.remove(), 3500);
}
// Sahifa odam kelgani uchun qayta ochilgan boʻlsa.
function greet() {
  try {
    const name = sessionStorage.getItem('came');
    sessionStorage.removeItem('came');
    if (name && g.status === 'active') came(name, ', oʻyin 0 dan');
  } catch { /* xotira yopiq */ }
}
const notice = (text) => (tg?.initData && tg.isVersionAtLeast?.('6.2') ? tg.showAlert(text) : alert(text));

$('#visit').onclick = (e) => {
  const { yes } = e.target.dataset;
  if (!yes) return;
  send({ t: 'visit', yes: yes === '1' });
  $('#visit').hidden = true;
};
function visit() {
  const on = Boolean(g.visit) && g.status === 'active';
  if (on && g.visit === true && $('#visit').hidden) {
    buzz('turn');
    document.querySelector('dialog.how[open]')?.close(); // tushuntirish oynasi savolni toʻsib qoʻymasin
  }
  $('#visit').hidden = !on;
  $('#visit p').textContent = g.visit === 'wait' ? '⏳ Raqib javobini kutyapmiz...' : g.visitTo ? `🎉 Jonli raqib bor! U bilan ${g.visitTo} oʻynaysizmi?` : '🎉 Jonli raqib bor! U bilan 0 dan oʻynaysizmi?';
  $('#visit div').hidden = g.visit === 'wait';
}

async function take(next, at) {
  game ||= await import(`./p-${next.kind}.js`);
  const was = g;
  g = next;
  gotAt = at;
  visit();
  // Tez-tez yangilanadigan o'yinlar tugmalarni qayta chizmaydi, aks holda bosish yo'qoladi.
  if (game.frame && !fresh && was?.status === 'active' && g.status === 'active') {
    game.frame(g, ui);
    return effects(was);
  }
  document.title = g.name;
  const shown = world(g.kind);
  render();
  if (shown && was?.status !== 'active' && g.status === 'active' && !g.seats.some((s) => s.score)) intro({ kind: g.kind, title: g.name, people: [g.me, ...others()].map((i) => ({ name: g.seats[i].name, face: face(g.seats[i]) })) });
  howButton($('#how'), g.kind);
  if (fresh) game.rejoined?.(g, ui);
  if (renamed) rename();
  if (!was) greet();
  fresh = false;
  if (was) effects(was);
  else if (g.status !== 'done') firstTime(g.kind);
  howTurn(g.mine);
}

function effects(was) {
  if (g.status === 'open') return;
  if (was.status !== 'open') game.effects?.(was, g, ui); // kutish xonasida hali oʻyin holati yoʻq
  if (g.status === 'done') {
    if (was.status === 'done') return;
    const how = game.how(g);
    setTimeout(() => {
      sound(how);
      buzz(how);
      if (how === 'win') burst('🎉🏆✨🪙', 24);
      if (how === 'loss') burst(game.lost || '😅', 10);
      // Baland maydonda "Keyingi oʻyin" ekran pastida qolib ketmasin.
      setTimeout(() => $('#actions').getBoundingClientRect().bottom > innerHeight && $('#actions').scrollIntoView({ behavior: 'smooth', block: 'end' }), 1200);
    }, game.wait?.(g) || 0);
    return;
  }
  if (g.mine && !was.mine) buzz('turn');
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

// opts: { role, num, gone, on, fan (kartalar yoki soni), body }
function seatBox(i, opts = {}) {
  const seat = g.seats[i];
  if (!seat) {
    const free = make('div', 'seat free');
    free.append(make('span', 'face', '<b>+</b>'), text('span', 'who', 'Boʻsh joy'));
    return free;
  }
  const el = make('div', `seat bk-${seat.back}`);
  el.dataset.seat = i;
  if (opts.on ?? (g.status === 'active' && g.turn === i)) el.classList.add('on');
  if (opts.gone) el.classList.add('gone');
  el.append(face(seat), text('span', 'who', seat.name));
  if (opts.role) el.append(text('i', 'role', opts.role));
  if (opts.fan !== undefined) {
    const fan = make('div', 'fan top');
    const cards = typeof opts.fan === 'number' ? Array.from({ length: Math.min(opts.fan, 8) }, () => make('span', 'card back')) : opts.fan;
    spread(cards, 88, 30);
    fan.append(...cards);
    el.append(fan);
  }
  if (opts.num) el.append(text('b', 'num-cards', String(opts.num)));
  if (opts.body) el.append(opts.body);
  if (seat.quit) el.classList.add('gone');
  if (seat.quit || seat.away) el.append(text('small', '', seat.quit ? 'chiqib ketdi' : 'qaytishi kutilmoqda'));
  else if (seat.auto && !opts.gone) el.append(text('small', '', 'kompyuter yurmoqda'));
  return el;
}

const short = (i) => {
  const { name } = g.seats[i];
  return name.length > 14 ? `${name.slice(0, 13).trim()}…` : name;
};

function hint() {
  if (g.status === 'open') return g.open ? 'Odamlar yigʻilmoqda...' : 'Doʻstlaringizni chaqiring';
  const text = game.hint(g, ui);
  if (g.status !== 'done' || !g.reward) return text;
  return `${text} · +${g.reward.coins} 🪙${g.reward.up ? ` · 🎉 ${g.reward.up}` : ''}`;
}

// O'yin ekranlari (p-*.js) shu yordamchilar bilan ishlaydi.
const ui = {
  text, face, short,
  others: () => others(),
  seat: (i, opts) => seatBox(i, opts),
  hint: () => hint(),
  redraw: () => render(),
  play(id) {
    send({ t: 'move', id });
    g.moves = [];
    g.mine = false;
    render();
  },
  age: () => Date.now() - gotAt, // oxirgi xabardan beri o'tgan vaqt
  send: (id) => send({ t: 'move', id }), // javobni kutmasdan, ekran o'zgarmaydi
  ink: (op) => send({ t: 'ink', op }),
  say: (value) => send({ t: 'chat', text: value }),
};

function renderOpen(root) {
  const top = make('div', `seats n${Math.min(g.size, 5)} wait`);
  top.append(...Array.from({ length: g.size }, (_, i) => seatBox(i, { on: false })));
  const more = make('div', 'waiting');
  more.append(text('b', 'title', `${g.icon} ${g.name}`), text('h2', '', `${g.seats.length} / ${g.size}`), text('p', 'about', g.about), text('p', 'left', ''));
  if (g.link) {
    const share = `https://t.me/share/url?url=${encodeURIComponent(g.link)}&text=${encodeURIComponent(`${g.icon} ${g.name} oʻynaymizmi? Stolda joy bor!`)}`;
    more.append(button('act', '📤 Doʻstni chaqirish', () => (tg?.openTelegramLink ? tg.openTelegramLink(share) : open(share))));
  }
  if (g.host) more.append(button('act take', '🤖 Kompyuter bilan boshlash', () => send({ t: 'fill' })));
  root.replaceChildren(top, more);
}

function render() {
  const root = $('#board');
  root.className = `durak cloth ft-${g.felt} k-${g.kind}`;
  if (g.status === 'open') renderOpen(root);
  else game.render(root, g, ui);

  const me = g.seats[g.me];
  $('#mine').hidden = false;
  $('#mine').classList.toggle('on', Boolean(g.mine));
  const key = `${me.photo}${me.frame}${me.figure}`;
  if ($('#mine .face').dataset.key !== key) {
    const f = face(me);
    f.dataset.key = key;
    $('#mine .face').replaceWith(f);
  }
  $('#mine .name').textContent = me.name;
  $('#mine .rating').textContent = `${me.level}${me.auto ? ' kompyuter yurmoqda' : ''}`;
  $('#status').textContent = game.quiet && g.status === 'active' ? '' : hint();
  if (asked) $('#status').textContent = `🔄 ${asked} yana oʻynamoqchi!`;
  if (g.bonus) $('#status').textContent = `${g.bonus} ${asked ? `🔄 ${asked} yana oʻynamoqchi!` : ''}`;
  $('#status').hidden = !$('#status').textContent;
  $('#reactions').hidden = g.status === 'open';
  if ($('#reactions').children.length !== g.reactions.length) {
    $('#reactions').replaceChildren(...g.reactions.map((emoji) => button('', emoji, () => send({ t: 'react', emoji }), `Reaksiya ${emoji}`)));
    [...$('#reactions').children].forEach((b, i) => (b.dataset.tap = g.reactions[i]));
  }
  counts($('#reactions').children, g.left);
  $('#actions').hidden = false;
  if (g.status === 'done') $('#reactions').before($('#actions')); // "Qayta oʻynash" pastda koʻrinmay qolmasin
  const more = button('again', busy ? '⏳ Stol ochilmoqda...' : asked ? '✅ Yana oʻynaymiz' : '🔄 Qayta oʻynash', busy ? null : () => playAgain());
  if (asked && !busy) more.ariaLabel = `${asked} yana oʻynamoqchi. Qoʻshilish`;
  const won = g.status === 'done' && game.how(g) === 'win';
  const brag = () => openShare({ kind: g.kind, icon: g.icon, name: g.name, title: 'YUTDIM!', line: `${g.size} kishilik stolda gʻolib 🏆`, dare: 'Kel, birga oʻynaymiz!' });
  $('#actions').replaceChildren(...(g.status === 'done' ? [button('next', `▶️ Keyingi oʻyin: ${g.next.icon} ${g.next.name}`, busy ? null : playNext), more] : []), ...(won ? [button('', '📤 Ulashish', brag)] : []), button('', g.status === 'done' ? '✖️ Yopish' : '🚪 Stoldan chiqish', () => {
    if (g.status === 'done') return goBack();
    const ask = 'Stoldan chiqasizmi?' + (g.status === 'active' ? ' Oʻyin siz uchun tugaydi, tanga berilmaydi.' : '');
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
  const part = `${Math.min(100, Math.round((left / g.limit) * 100))}%`;
  game.tick?.(g, left, part);
  document.querySelectorAll('.seat.on').forEach((el) => el.style.setProperty('--time', part));
  const clock = g.status === 'active' && (g.mine || game.clock);
  $('#mine .clock').hidden = !clock;
  if (clock) {
    const s = Math.ceil(left / 1000);
    $('#mine .clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('#mine .clock').className = `clock on${s <= 10 ? ' low' : ''}`;
  }
}
setInterval(tick, 250);
soundButton($('#sound'));
connect();
