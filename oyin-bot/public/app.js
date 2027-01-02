import { openPay, closePay } from './pay.js';
import { figure, svg } from './pieces.js';
import { TABLES, world } from './table.js';
import { intro } from './kirish.js';
import { openShare } from './share.js';
import { unpack } from './farq.js';
import { howButton, howTurn, firstTime } from './how.js';
import { board3d, KINDS as DEEP } from './doska3d.js';
import { nardi } from './ustki.js';
import { wanted, prefer, works, tell } from './hajm.js';
import { guest } from './mehmon.js';
import { sound, buzz, react, burst, soundButton, counts } from './fx.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.setHeaderColor?.('#2b2257');
tg?.setBackgroundColor?.('#14122b');
tg?.disableVerticalSwipes?.();

const $ = (sel) => document.querySelector(sel);
const REASONS = {
  mat: 'mat', pat: 'pat', takror: 'takroriy holat', durang: 'durang holati', yutuq: 'yurish qolmadi', tort: "to'rtta qator", toldi: "doska to'ldi",
  chiqdi: "toshlar chiqarildi", mars: 'mars!', durak: 'kartalar tugadi', toshsiz: 'toshlar tugadi', baliq: "baliq, ochko kam bo'lgan yutadi",
  flot: "flot cho'ktirildi", besh: 'besh qator',
  vaqt: 'vaqt tugadi', taslim: 'taslim', kelishuv: 'kelishuv', kelmadi: 'raqib kirmadi', ketdi: 'oʻyindan chiqib ketdi',
};
const query = new URLSearchParams(location.search);

function notice(text) {
  if (tg?.initData && tg.isVersionAtLeast?.('6.2')) tg.showAlert(text);
  else alert(text);
}

// Yosh bir marta, o'yin ekranining o'zida so'raladi. asked - raqib yozmoqchi, o'yinni to'xtatmaymiz.
function askAge(asked) {
  const form = $('#age');
  form.querySelector('label').textContent = asked ? '✍️ Raqib siz bilan yozishmoqchi. Yoshingiz nechada?' : '✍️ Yozishdan oldin: yoshingiz nechada?';
  form.classList.toggle('asked', Boolean(asked));
  form.hidden = false;
  if (asked) return buzz('turn');
  form.scrollIntoView({ block: 'center', behavior: 'smooth' });
  $('#years').focus({ preventScroll: true });
}

// Tanishuv ilovasidan yoki rasmli menyudan kelingan bo'lsa, orqaga qaytish tugmasi.
const back = { app: 'love?tab=play', menu: 'oyinlar', club: `club?tab=${query.get('kunlik') ? 'kunlik' : 'yol'}` }[query.get('from')];
if (back && tg?.BackButton) {
  tg.BackButton.show();
  tg.BackButton.onClick(() => (location.href = back));
}
const gameId = query.get('game');
const savolId = query.get('savol'); // videodagi savol
const kunlikId = query.get('kunlik'); // har yurishga bir kunlik oʻyin
const watchId = query.get('korish'); // boshqalarning oʻyini

// Bitta telefonda o'ynash: yurishlar shu telefonda saqlanadi, yopib ochilsa davom etadi.
const localKind = query.get('local');
const STORE = `oyin-${localKind}`;
const newSeed = () => `${Date.now()}-${Math.random()}`; // bitta telefondagi nardi zarlari uchun
let seed = newSeed();
let history = [];
let autoFlip = true;
try {
  history = JSON.parse(localStorage.getItem(STORE)) || [];
  seed = localStorage.getItem(`${STORE}-seed`) || seed;
  autoFlip = localStorage.getItem('oyin-flip') !== '0';
} catch {
  // saqlash taqiqlangan bo'lsa, o'yin faqat ochiq turganda ishlaydi
}
const store = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // yuqoridagi kabi
  }
};

let ws;
let g = null;
let path = []; // tanlangan kataklar (shashkada bir necha urish qadami bo'lishi mumkin)
let gotAt = 0;
let fatal = false;
let again = ''; // 'again' - raqib javobi, 'search' - boshqa raqib kutilmoqda, 'asked' - raqib so'rayapti
let eyes = 0; // tomoshabinlar
let tip = ''; // yura olmaydigan tosh bosilganda sababi

const send = (data) => ws?.readyState === 1 && ws.send(JSON.stringify(data));

const openLocal = () => send({ t: 'local', initData: tg?.initData || '', kind: localKind, moves: history, seed });

// Tugagan o'yindan keyin aloqa uzilgan bo'lishi mumkin - unda avval qayta ulanadi.
function playAgain(t, more) {
  const data = { t, initData: tg?.initData || '', game: g.id, ...more };
  if (ws.readyState === 1) return send(data);
  connect();
  ws.onopen = () => send(data);
}

function connect() {
  ws = new WebSocket(`${location.origin.replace('http', 'ws')}/ws`);
  ws.onopen = () => (localKind ? openLocal() : savolId || watchId || kunlikId ? send({ d: 1, t: savolId ? 'savol' : kunlikId ? 'kunlik' : 'watch', id: savolId || kunlikId || watchId, initData: tg?.initData || '' }) : send({ d: 1, t: 'join', initData: tg?.initData || '', game: gameId }));
  ws.onmessage = (e) => {
    const msg = unpack(e.data);
    if (msg.t === 'next') {
      const from = query.get('from') ? `&from=${query.get('from')}` : '';
      if (!msg.game && !msg.party) return;
      fatal = true;
      if (msg.party) return location.replace(`party?id=${msg.party}${from}`);
      location.replace(`?game=${msg.game}${from}`);
      return;
    }
    if (['again', 'wait', 'refused'].includes(msg.t)) {
      again = { again: 'asked', wait: msg.what, refused: '' }[msg.t];
      if (msg.t === 'again') buzz('turn');
      if (msg.text) notice(msg.text);
      return g && render();
    }
    if (msg.t === 'left') { // robot bilan oʻyindan chiqdi
      fatal = true;
      if (back) location.href = back;
      else tg?.close?.();
      $('#status').textContent = 'Oʻyindan chiqdingiz.';
      return;
    }
    if (msg.t === 'error') {
      fatal = true;
      $('#status').textContent = msg.text;
      return;
    }
    if (msg.t === 'pay') {
      openPay().catch((e) => notice(e.message));
      return;
    }
    if (msg.t === 'age') {
      askAge(msg.asked);
      return;
    }
    if (msg.t === 'notice') {
      notice(msg.text);
      return;
    }
    if (msg.t === 'taps') {
      if (g) g.left = msg.left;
      return drawLeft();
    }
    if (msg.t === 'eyes') {
      eyes = msg.n;
      return g && render();
    }
    if (msg.t === 'cheer') return react(msg.emoji, $('#status'));
    if (msg.t === 'over') { // koʻrilayotgan oʻyin tugab boʻlgan
      fatal = true;
      $('#status').textContent = msg.text;
      return guest({ watch: true, gone: true }, { send });
    }
    if (msg.t === 'react') {
      react(msg.emoji, $(`${msg.mine ? '#mine' : '#rival'} .face`));
      if (!msg.mine) deep?.mood?.(MOODS[msg.emoji]);
      return;
    }
    const was = g;
    const myTurn = g?.moves.length > 0;
    // Chat xabari kelganda tanlov saqlanadi, yurish bo'lganda tozalanadi.
    if (!g || g.moves.length !== msg.g.moves.length || String(g.board) !== String(msg.g.board) || msg.g.status !== 'active') {
      path = [];
      $('#promo').close();
    }
    g = msg.g;
    tip = '';
    gotAt = Date.now();
    if (localKind) {
      history = g.history;
      store(STORE, JSON.stringify(history));
      store(`${STORE}-seed`, seed);
    }
    if (!myTurn && g.moves.length) buzz('turn');
    if (was) effects(was);
    const shown = world(g.kind);
    render();
    if (shown && !g.local && !g.watch && was?.status !== 'active' && g.status === 'active' && !g.last?.length && !g.extra?.table?.length && !g.extra?.out) {
      const people = [['#mine', g.me], ['#rival', g.me === 'w' ? 'b' : 'w']].map(([id, c]) => ({ name: g.players[c].name, face: $(`${id} .face`) }));
      intro({ kind: g.kind, title: { chess: 'Shaxmat', checkers: 'Shashka', durak: 'Durak', nardi: 'Nardi', domino: 'Domino', sea: 'Dengiz jangi' }[g.kind], people });
    }
    slide(was);
    if (TABLES[g.kind] && !was) $('#sound').before($('#how')); // pastki qator ekranga sigʻmasligi mumkin
    howButton($('#how'), g.kind);
    if (!was && !ended() && !g.watch && !g.savol) firstTime(g.kind);
    howTurn(!g.local && g.moves.length > 0);
  };
  ws.onclose = () => {
    if (['again', 'search'].includes(again)) {
      again = ''; // javob kelmaydi: qayta bosish mumkin bo'lsin
      if (g) render();
    }
    if (fatal || (ended() && (!g.local || g.savol))) return;
    $('#status').textContent = 'Aloqa uzildi, qayta ulanmoqda...';
    setTimeout(connect, 1500);
  };
}

// Yangi holatga mos ovoz, titrash va bayram.
const stamp = (x) => JSON.stringify([x.turn, x.board, x.last, x.extra?.table, x.extra?.prev, x.extra?.chain, x.extra?.shot]);
function effects(was) {
  if (g.status === 'done' && was.status !== 'done') {
    const how = !g.winner ? 'draw' : g.local || g.watch || g.winner === g.me ? 'win' : 'loss';
    sound(how);
    buzz(how);
    if (how === 'win') burst('🎉🏆✨🪙', 24);
    return;
  }
  if (g.status !== 'active' || stamp(was) === stamp(g)) return;
  const { shot } = g.extra || {};
  if (g.kind === 'sea') {
    if (!shot) return;
    const hit = shot.how !== 'otmadi';
    sound(hit ? 'hit' : 'miss');
    if (hit) buzz('hit');
  } else sound(g.check >= 0 ? 'check' : TABLES[g.kind] ? 'card' : taken(was).length ? 'take' : 'move');
}

// ---------- Jonli yurish ----------
// Tosh eski joyidan yangisiga sirpanib boradi, urilgani kichrayib yoʻqoladi.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const men = (board, c) => board.filter((p) => p[0] === c).length;
// Shu yurishda urilgan toshlarning kataklari.
function taken(was) {
  if (g.kind !== 'chess' && g.kind !== 'checkers') return [];
  const c = ['w', 'b'].find((x) => men(g.board, x) < men(was.board, x));
  return c ? was.board.flatMap((p, sq) => (p[0] === c && g.board[sq][0] !== c ? [sq] : [])) : [];
}
function glide(el, from, stops, ms) {
  const at = el.getBoundingClientRect();
  const put = (r) => `translate(${r.left + r.width / 2 - at.left - at.width / 2}px, ${r.top + r.height / 2 - at.top - at.height / 2}px)`;
  const cell = el.parentNode;
  cell.classList.add('fly');
  const end = () => cell.classList.remove('fly');
  el.animate([from, ...stops].map((r) => ({ transform: put(r), easing: 'cubic-bezier(.3, .1, .25, 1)' })), { duration: ms }).finished.then(end, end);
}
function slide(was) {
  if (deep || $('#board').matches('.nardi.d3') || calm.matches || !was || was.kind !== g.kind || !g.last || String(was.last) === String(g.last) || g.status === 'cancelled') return;
  if (g.kind === 'nardi') {
    // last - shu navbatdagi hamma yurishlar: [qayerdan, qayerga, ...]
    const [a, b] = g.last.slice(-2);
    const chip = cells[nardiPoint(b)]?.lastElementChild;
    const old = cells[nardiPoint(a)];
    if (!chip || !old || b > 23) return;
    const pile = old.lastElementChild?.getBoundingClientRect();
    const r = old.getBoundingClientRect();
    const top = nardiPoint(a) < 12;
    glide(chip, pile || { left: r.left, width: r.width, top: top ? r.top : r.bottom - r.width, height: r.width }, [chip.getBoundingClientRect()], 320);
    return;
  }
  if (g.kind !== 'chess' && g.kind !== 'checkers') return;
  const cell = (sq) => cells[flipped() ? 63 - sq : sq];
  const rect = (sq) => cell(sq).getBoundingClientRect();
  const color = was.board[g.last[0]][0];
  if (!color || g.board[g.last.at(-1)][0] !== color) return; // orada yurishlar oʻtib ketgan
  const ms = 190 + 110 * (g.last.length - 1);
  const run = (path) => {
    const el = cell(path.at(-1)).querySelector('.pc');
    if (el) glide(el, rect(path[0]), path.slice(1).map(rect), ms);
  };
  run(g.last);
  // Rokirovka: ruh ham birga yuradi.
  if (g.kind === 'chess' && was.board[g.last[0]][1] === 'k' && Math.abs(g.last[1] - g.last[0]) === 2) run(g.last[1] > g.last[0] ? [g.last[1] + 1, g.last[1] - 1] : [g.last[1] - 2, g.last[1] + 1]);
  for (const sq of taken(was)) {
    const ghost = Object.assign(document.createElement('span'), { className: 'eaten', innerHTML: svg(was.board[sq]) });
    cell(sq).append(ghost);
    ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'none', offset: 0.55 }, { opacity: 0, transform: 'scale(.2) rotate(25deg)' }], { duration: ms + 170, fill: 'forwards' })
      .finished.then(() => ghost.remove(), () => ghost.remove());
  }
}

const ended = () => g && (g.status === 'done' || g.status === 'cancelled');
// Doskaning pastida turgan tomon.
const side = () => (g?.local && !g.savol ? (autoFlip ? g.turn : 'w') : g?.me);
const matching = (p) => g.moves.filter((m) => p.every((sq, i) => m.path[i] === sq));

function tap(sq) {
  if (!g?.moves.length) return;
  tip = '';
  if (g.kind === 'four' || g.kind === 'gomoku') {
    const move = g.moves.find((m) => (g.kind === 'four' ? m.path[0] % 7 === sq % 7 : m.path[0] === sq));
    if (move) {
      play(move);
      render();
    }
    return;
  }
  if (path.length) {
    // Keyingi qadam yoki (yagona bo'lsa) yakuniy katak bosilishi mumkin.
    let found = matching([...path, sq]);
    if (found.length) {
      path = [...path, sq];
    } else {
      found = matching(path).filter((m) => m.path.at(-1) === sq);
      if (found.length !== 1) found = [];
      else path = found[0].path;
    }
    if (found.length) {
      const done = found.filter((m) => m.path.length === path.length);
      if (done.length > 1) return choosePromo(done);
      if (done.length === 1) play(done[0]);
      return render();
    }
  }
  const again = path[0] === sq;
  path = !again && matching([sq]).length ? [sq] : [];
  if (!path.length && !again && g.board[sq]?.[0] === g.turn && (g.kind !== 'nardi' || (sq < 24 && Number(g.board[sq].slice(1))))) tip = WHY[g.kind]();
  render();
}

const WHY = {
  chess: () => (g.check >= 0 ? 'Avval shohni qutqaring!' : 'Bu tosh hozir yurolmaydi, boshqasini bosing'),
  checkers: () => 'Bu tosh yurolmaydi. Yashil hoshiyalisini bosing (urish majburiy)',
  nardi: () => 'Bu tosh hozir yurolmaydi. Yashil hoshiyalisini bosing',
};
// Navbat kelganda aynan nimani bosish kerakligi.
function whatNow() {
  if (tip) return tip;
  if (g.kind === 'four') return 'istalgan ustunni bosing';
  if (g.kind === 'gomoku') return 'boʻsh katakni bosing';
  if (g.kind === 'nardi') {
    const left = `Zar: ${g.extra.left.join(', ')}. `;
    if (path.length) return `${left}Endi yashil ${matching(path).some((m) => m.path[1] !== 24) ? 'xonani' : '«Chiqarish»ni'} bosing`;
    return `${left}Yashil hoshiyali toshni bosing`;
  }
  if (path.length) return 'endi nuqtali katakni bosing';
  return g.kind === 'checkers' ? 'yashil hoshiyali toshni bosing' : 'toshingizni bosing';
}

function play(move) {
  send({ t: 'move', id: move.id });
  buzz('move');
  g.moves = [];
}

function choosePromo(moves) {
  const box = $('#promo div');
  box.replaceChildren(
    ...moves.map((m) => {
      const b = document.createElement('button');
      b.innerHTML = svg(g.me + m.promo);
      b.ariaLabel = { q: 'Farzin', r: 'Ruh', b: 'Fil', n: 'Ot' }[m.promo];
      b.onclick = () => {
        play(m);
        $('#promo').close();
      };
      return b;
    })
  );
  $('#promo').showModal();
}
$('#promo').addEventListener('close', () => {
  path = [];
  if (g) render();
});

let cells = [];
// ---------- Hajmli koʻrinish ----------
let deep = null; // ochilgan 3D doska
let asked = false;
let loading = false;
async function goDeep() {
  if (asked || !DEEP.includes(g.kind)) return;
  asked = loading = true;
  deep = await board3d($('#board'), g.kind, tap, () => {
    deep = null; // videokarta uzildi yoki telefon ulgurmadi: tekis doska qoladi
    deepButton();
  }).catch((e) => {
    $('#board > .deep')?.remove();
    $('#board').classList.remove('d3', 'live');
    tell(`xato ${e.message}`);
    return null;
  });
  loading = false;
  deepButton();
  showDeep();
}
function showDeep() {
  if (!deep) return;
  const sel = path;
  deep.show({
    board: g.board, last: g.last, check: g.check, sel, flip: flipped(), won: won(g.last?.[0]) && !['chess', 'checkers'].includes(g.kind),
    targets: new Set(g.kind === 'four' ? g.moves.map((m) => m.path[0] % 7) : sel.length ? matching(sel).map((m) => m.path[sel.length]) : []),
    movable: new Set(g.kind === 'checkers' && !sel.length ? g.moves.map((m) => m.path[0]) : []),
    mine: (sq) => g.board[sq]?.[0] === g.turn,
    rival: g.local ? null : rivalNow(),
  });
}
// Roʻparadagi odam: jinsi, navbati va oʻyin natijasi.
function rivalNow() {
  const c = g.me === 'w' ? 'b' : 'w';
  return { girl: g.players[c].figure === 'f', turn: g.status === 'active' && g.turn === c, end: g.status === 'done' && g.winner ? (g.winner === c ? 'yutdi' : 'yutqazdi') : null };
}
const MOODS = { '👏': 'chapak', '😂': 'kul', '😱': 'dod', '😡': 'yoq', '❤️': 'bosh', '🌹': 'bosh', '🔥': 'shod' }; // raqib bosgan stiker uning oʻzida ham koʻrinadi
function deepButton() {
  const b = $('#deep');
  b.hidden = !DEEP.includes(g.kind) || !works();
  b.disabled = loading;
  b.textContent = deep || (loading && wanted()) ? '2D' : '3D';
  b.ariaLabel = deep ? 'Tekis doskaga oʻtish' : 'Hajmli doskaga oʻtish';
}
$('#deep').onclick = () => {
  prefer(!deep);
  if (deep) {
    deep.end();
    deep = null;
  } else {
    asked = false;
    goDeep().then(render);
  }
  render();
};
const flipped = () => ['chess', 'checkers'].includes(g?.kind) && side() === 'b';

const buildNardi = () => {
  const middle = document.createElement('div');
  middle.className = 'mid';
  middle.innerHTML = '<span class="dice prev"></span><span class="dice now"></span>';
  $('#board').append(middle);
  return Array.from({ length: 25 }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.onclick = () => tap(nardiPoint(i));
    if (i < 24) {
      // Pastki o'ngda - o'z uyi, yuqori o'ngda - o'z boshi.
      const col = i < 12 ? 12 - i : i - 11;
      b.style.gridArea = `${i < 12 ? 1 : 3} / ${col + (col > 6 ? 1 : 0)}`;
      $('#board').append(b);
    } else {
      middle.append(b);
    }
    return b;
  });
};

const buildBoard = () => Array.from({ length: { four: 42, gomoku: 121 }[g.kind] || 64 }, (_, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.onclick = () => tap(flipped() ? 63 - i : i);
  $('#board').append(b);
  return b;
});

const NAMES = { w: '⚪ Oqlar', b: '⚫ Qoralar' };
const FOUR_NAMES = { w: '🔴 Qizillar', b: '🟡 Sariqlar' };
const XO_NAMES = { w: '❌ Xlar', b: '⭕ Olar' };
const NO_NAMES = { w: '', b: '' }; // karta, domino va kemada rang yo'q
const colorName = (c) => ({ four: FOUR_NAMES, gomoku: XO_NAMES, durak: NO_NAMES, domino: NO_NAMES, sea: NO_NAMES }[g.kind] || NAMES)[c];

// Qo'lda chizilgandek X va O.
const XO = {
  wx: '<path pathLength="1" d="M7 6.5q8 7.5 16.5 17"/><path pathLength="1" d="M23.5 7Q15 14 6.5 23.5"/>',
  bo: '<path pathLength="1" d="M17 5.5C9 4.5 5 10 5.5 16s5.5 9.5 11 8.5 8.5-6 8-11S20 6 14.5 6.5"/>',
};

// Gʻalaba qatori: last da shu toshlarning hammasi turadi.
const won = (sq) => g.status === 'done' && g.winner && g.last?.length > 3 && g.last.includes(sq);

function renderXo() {
  cells.forEach((el, sq) => {
    const piece = g.board[sq];
    el.className = ['xo', piece, g.last?.includes(sq) && 'last', won(sq) && 'win'].filter(Boolean).join(' ');
    if (el.dataset.piece !== piece) {
      const first = el.dataset.piece === undefined;
      el.dataset.piece = piece;
      el.innerHTML = piece ? `<svg viewBox="0 0 30 30"${first ? '' : ' class="ink"'} aria-hidden="true">${XO[piece]}</svg>` : '';
    }
    el.dataset.sq = sq;
    el.ariaLabel = `${Math.floor(sq / 11) + 1}-qator ${(sq % 11) + 1}-ustun ${piece ? XO_NAMES[piece[0]] : "bo'sh"}`;
  });
}

function renderFour() {
  const targets = new Set(g.moves.map((m) => m.path[0]));
  cells.forEach((el, sq) => {
    const piece = g.board[sq];
    const fresh = piece && el.dataset.piece === '';
    el.className = ['hole', piece, g.last?.includes(sq) && 'last', won(sq) && 'win', targets.has(sq) && 'next', fresh && 'fall'].filter(Boolean).join(' ');
    el.style.setProperty('--row', Math.floor(sq / 7) + 1);
    el.dataset.piece = piece;
    el.dataset.sq = `${sq % 7}-${Math.floor(sq / 7)}`;
    el.ariaLabel = `${(sq % 7) + 1}-ustun ${piece ? FOUR_NAMES[piece[0]] : "bo'sh"}`;
  });
}

// Ekrandagi i-joy (qarab turgan tomonning yo'li bo'yicha) -> server raqami. 24 - tashqariga.
const nardiPoint = (i) => (i < 24 && side() === 'b' ? (i + 12) % 24 : i);
// Zar yuzi chizilgan: shrift belgisidan tiniqroq.
const PIPS = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const die = (n) => `<svg viewBox="0 0 32 32" role="img" aria-label="${n}"><rect x="1" y="1" width="30" height="30" rx="7"/>${PIPS[n].map((k) => `<circle cx="${8 + (k % 3) * 8}" cy="${8 + Math.floor(k / 3) * 8}" r="2.9"/>`).join('')}</svg>`;
const put = (el, html) => el.dataset.html !== html && Object.assign(el, { innerHTML: el.dataset.html = html });

let rolled = null;
let chips = null; // hajmli toshlar va zarlar
function renderNardi(targets) {
  const sources = new Set(path.length ? [] : g.moves.map((m) => m.path[0]));
  cells.forEach((el, i) => {
    const p = nardiPoint(i);
    const marks = [i > 17 && 'home', targets.has(p) && 'to', sources.has(p) && 'can', path[0] === p && 'sel', g.last?.includes(p) && 'last'];
    if (i === 24) {
      el.className = ['out', targets.has(24) && 'to'].filter(Boolean).join(' ');
      el.textContent = targets.has(24) ? '⬆️ Chiqarish' : `Chiqqan: ⚪${g.board[24].slice(1)} ⚫${g.board[25].slice(1)}`;
      return;
    }
    const n = Number(g.board[p].slice(1)) || 0;
    const color = g.board[p][0];
    el.className = ['pt', i < 12 ? 'top' : 'bot', i % 2 ? 'odd' : 'even', ...marks].filter(Boolean).join(' ');
    el.dataset.sq = p;
    el.ariaLabel = `${i + 1}-xona ${n ? `${n} ta ${color === 'w' ? 'oq' : 'qora'}` : "bo'sh"}`;
    // Ko'p tosh bo'lsa, ustma-ust zichroq turadi.
    const gap = Math.min(17, 80 / Math.max(1, n - 1));
    el.innerHTML = Array.from({ length: n }, (_, k) =>
      `<i class="chip c${color}" style="${i < 12 ? 'top' : 'bottom'}:${(k * gap).toFixed(1)}%">${k === n - 1 && n > 1 ? n : ''}</i>`).join('');
  });
  const { dice, left, prev } = g.extra;
  const rest = [...left];
  const all = dice[0] === dice[1] ? [...dice, ...dice] : dice;
  // O'ynalgan zarlar xira ko'rinadi.
  put($('.now'), g.status === 'done' ? '' : all.map((d) => {
    const k = rest.indexOf(d);
    if (k >= 0) rest.splice(k, 1);
    return `<b class="d${g.turn}${k < 0 ? ' used' : ''}">${die(d)}</b>`;
  }).join(''));
  // Yangi tashlangan zar dumalab tushadi.
  const roll = JSON.stringify([g.turn, dice, prev]);
  $('.now').classList.toggle('roll', rolled !== null && rolled !== roll);
  rolled = roll;
  put($('.prev'), prev ? prev.dice.map((d) => `<b class="d${prev.color}">${die(d)}</b>`).join('') : '');
  chips ||= nardi($('#board'));
  chips.show(g);
}

function renderFace(el, person) {
  const key = person.photo || person.figure;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.hidden = false;
  el.innerHTML = figure(person.figure);
  if (!person.photo) return;
  // Rasm yuklanguncha (yoki yuklanmasa) figura turadi.
  const img = new Image();
  img.alt = '';
  img.onload = () => el.dataset.key === key && el.replaceChildren(img);
  img.src = person.photo;
}

const passText = () => {
  const p = g.kind === 'nardi' && g.extra.passed;
  return p ? `${colorName(p.color)} o'tkazib yubordi (${p.dice.join('-')}). ` : '';
};

function localStatus() {
  if (g.status === 'done') return `${g.winner ? `🏆 ${colorName(g.winner)} yutdi!` : '🤝 Durang'} - ${REASONS[g.reason]}`;
  if (path.length > 1) return 'Urishni davom ettiring';
  return `${passText()}${g.check >= 0 ? 'Shoh! ' : ''}${colorName(g.turn)}: ${whatNow()}`;
}

function renderLocal() {
  for (const [id, c] of [['#mine', side()], ['#rival', side() === 'w' ? 'b' : 'w']]) {
    $(`${id} .name`).textContent = colorName(c);
    $(`${id} .clock`).hidden = true;
  }
  $('#status').textContent = localStatus();
  $('#actions').hidden = true;
  $('#localActions').hidden = false;
  $('#again').textContent = ended() ? '🔄 Qayta oʻynash' : '🆕 Yangi';
  $('#undo').disabled = $('#again').disabled = !history.length;
  $('#flip').hidden = g.kind === 'four' || g.kind === 'gomoku';
  $('#flip').textContent = autoFlip ? '🔄 Aylanadi' : '⏸ Aylanmaydi';
}

const watchText = () => {
  if (g.status === 'cancelled') return 'Oʻyin yopildi';
  if (g.status === 'done') return `${g.winner ? `🏆 ${g.players[g.winner].name} yutdi` : '🤝 Durang'} - ${REASONS[g.reason] || 'oʻyin tugadi'}`;
  return `${g.check >= 0 ? 'Shoh! ' : ''}${g.players[g.turn].name} yuryapti`;
};

const span = (ms) => (ms >= 36e5 ? `${Math.floor(ms / 36e5)} soat` : `${Math.max(1, Math.ceil(ms / 6e4))} daqiqa`);
function kunlikText() {
  if (g.status !== 'active') return `${g.status === 'done' && g.reason === 'vaqt' ? `${!g.winner ? '🤝 Durang' : g.winner === g.me ? '🏆 Siz yutdingiz!' : '😔 Yutqazdingiz'} - 1 kun ichida yurilmadi` : statusText()}${g.reward ? ` · +${g.reward.coins} 🪙` : ''}`;
  const left = span(Math.max(0, g.until - Date.now()));
  if (g.turn !== g.me) return `${g.last?.length ? '✅ Yurdingiz!' : 'Birinchi raqib yuradi.'} Unda ${left} bor, yursa bot yozadi`;
  return `${tip || (g.kind === 'checkers' && path.length > 1 ? 'Urishni davom ettiring' : `${g.check >= 0 ? 'Shoh! ' : ''}Navbat sizda: ${whatNow()}`)} · ⏳ ${left}`;
}

function statusText() {
  if (g.status === 'waiting') return 'Raqib doskani ochishi kutilmoqda...';
  if (g.status === 'cancelled') return `O'yin bekor qilindi (${REASONS[g.reason]})`;
  if (g.status === 'done') {
    const head = !g.winner ? '🤝 Durang' : g.winner === g.me ? '🏆 Siz yutdingiz!' : '😔 Yutqazdingiz';
    const d = g.delta?.[g.me];
    return `${head} - ${REASONS[g.reason]}${d === undefined ? '' : ` (${d >= 0 ? '+' : ''}${d})`}`;
  }
  if (g.drawFrom && g.drawFrom !== g.me) return 'Raqib durang taklif qilyapti';
  if (g.drawFrom) return 'Durang taklifi yuborildi';
  if (passText()) return passText() + (g.turn === g.me ? whatNow() : '');
  const hint = TABLES[g.kind]?.hint(g);
  if (hint) return hint;
  if (g.turn !== g.me) return g.robot ? `${g.players[g.turn].name} o'ylayapti...` : 'Raqib yurmoqda...';
  if (g.kind === 'checkers' && path.length > 1) return 'Urishni davom ettiring';
  if (tip) return tip;
  return g.kind === 'nardi' ? whatNow() : `${g.check >= 0 ? 'Shoh! ' : ''}Sizning navbatingiz: ${whatNow()}`;
}

function render() {
  const targets = new Set(path.length ? matching(path).map((m) => m.path[path.length]) : []);
  // Shashkada urish majburiy - yura oladigan toshlar doim ko'rsatiladi.
  const movable = new Set(g.kind === 'checkers' && !path.length ? g.moves.map((m) => m.path[0]) : []);
  const table = TABLES[g.kind];
  if (!cells.length) {
    if (!table) cells = g.kind === 'nardi' ? buildNardi() : buildBoard();
    $('#board').classList.add(g.kind);
  }
  if (table) {
    table.render(g, $('#board'), (move) => {
      play(move);
      render();
    });
  } else if (g.kind === 'gomoku') renderXo();
  else if (g.kind === 'four') renderFour();
  else if (g.kind === 'nardi') renderNardi(targets);
  else cells.forEach((el, i) => {
    const sq = flipped() ? 63 - i : i;
    const piece = g.board[sq];
    const cls = ['sq'];
    if (((sq >> 3) + (sq & 7)) % 2) cls.push('dk');
    if (g.last?.includes(sq)) cls.push('last');
    if (sq === g.check) cls.push('check');
    if (movable.has(sq)) cls.push('can');
    if (path.includes(sq)) cls.push('sel');
    if (targets.has(sq)) cls.push('to');
    el.className = cls.join(' ');
    el.dataset.sq = 'abcdefgh'[sq & 7] + (8 - (sq >> 3));
    el.ariaLabel = `${el.dataset.sq} ${piece}`;
    if (el.dataset.piece !== piece) {
      el.dataset.piece = piece;
      el.innerHTML = piece ? svg(piece) : '';
    }
  });
  goDeep();
  showDeep();
  deepButton();

  if (g.savol) {
    for (const [id, text] of [['#mine', '⚪ Siz (oqlar)'], ['#rival', '⚫ Qoralar']]) {
      $(`${id} .name`).textContent = text;
      $(`${id} .clock`).hidden = true;
    }
    $('#status').textContent = ended() ? '🏆 Yechdingiz!' : g.savol.say || tip || (g.moves.length ? `Siz oqlar bilan yurasiz: ${whatNow()}` : 'Qoralar yuryapti...');
    $('#actions').hidden = true;
    return guest(g, { send, retry: () => send({ t: 'savol', id: savolId, initData: tg?.initData || '' }) });
  }
  if (g.local) return renderLocal();

  const rival = g.me === 'w' ? 'b' : 'w';
  for (const [id, c] of [['#mine', g.me], ['#rival', rival]]) {
    $(`${id} .name`).textContent = `${colorName(c).split(' ')[0]} ${g.players[c].name}`.trim();
    renderFace($(`${id} .face`), g.players[c]);
    $(`${id} .face`).className = `face fr-${g.players[c].frame}`;
    $(`${id} .rating`).textContent = `${g.players[c].level} ${g.players[c].rating}`;
  }
  if (g.kunlik) {
    for (const [id, c] of [['#mine', g.me], ['#rival', rival]]) {
      $(`${id} .clock`).hidden = true;
      $(id).className = `player${g.status === 'active' && g.turn === c ? ' moves' : ''}`;
    }
    $('#actions').hidden = true;
    tick();
    return guest(g, { send });
  }
  if (g.watch) {
    $('#status').textContent = `${watchText()} · 👀 ${g.eyes}`;
    $('#actions').hidden = true;
    tick();
    return guest(g, { send });
  }
  $('#status').textContent = `${statusText()}${eyes && !ended() ? ` · 👀 ${eyes}` : ''}`;
  if (g.reward) $('#status').textContent += ` · +${g.reward.coins} 🪙${g.reward.up ? ` · 🎉 ${g.reward.up}` : ''}`;
  $('#brag').hidden = !(g.status === 'done' && g.winner === g.me);
  if (g.bonus) $('#status').textContent += ` · ${g.bonus}`;
  $('#next').hidden = !g.next && !(g.ladder && ended());
  if (g.step) $('#status').textContent += ` · 🏅 ${g.step.step}-bosqich oʻtildi, +${g.step.coins} 🪙`;
  if (g.ladder) $('#next').textContent = g.step && !g.step.last ? '🏅 Keyingi ustoz' : '🏅 Ustozlar yoʻli';
  else if (g.next) $('#next').textContent = `▶️ Keyingi oʻyin: ${g.next.icon} ${g.next.name}`;
  $('#rematch').hidden = !ended() || g.tour;
  $('#same').textContent = { asked: '✅ Roziman, yana!', again: '⏳ Kutilmoqda...', search: '🔎 Raqib qidirilmoqda...' }[again] || '🔄 Qayta oʻynash';
  $('#same').className = `act${again === 'asked' ? ' asked' : ''}`;
  $('#same').disabled = ['again', 'search'].includes(again);
  $('#newRival').hidden = again === 'search';
  if (ended() && again) $('#status').textContent = { asked: '🔄 Raqib yana oʻynamoqchi!', again: 'Taklif yuborildi, raqib javobini kutyapmiz', search: '20 soniyacha odam topilmasa, kompyuter 🤖 oʻynaydi' }[again];
  $('#reactions').hidden = g.status !== 'active' && g.status !== 'done';
  if ($('#reactions').children.length !== g.reactions.length) {
    $('#reactions').replaceChildren(...g.reactions.map((emoji) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = emoji;
      b.dataset.tap = emoji;
      b.ariaLabel = `Reaksiya ${emoji}`;
      b.onclick = () => send({ t: 'react', emoji });
      return b;
    }));
  }
  $('#draw').hidden = $('#phrases').hidden = g.robot;
  $('#friend').hidden = g.robot || g.status !== 'done';
  if (g.status === 'done') $('#draw').hidden = $('#resign').hidden = true;
  $('#draw').disabled = g.status !== 'active' || g.drawFrom === g.me;
  $('#draw').textContent = g.drawFrom === rival ? '✅ Durangga rozi' : '🤝 Durang';
  $('#resign').disabled = ended();
  $('#resign').textContent = g.robot && !g.tour ? '🚪 Oʻyindan chiqish' : g.status === 'waiting' ? '✖️ Chiqish' : '🏳 Taslim';

  $('#log').replaceChildren(
    ...g.chat.map((m) => {
      const row = document.createElement('div');
      const who = document.createElement('b');
      who.textContent = `${m.from === g.me ? 'Siz' : g.players[m.from].name}: `;
      row.append(who, m.text);
      return row;
    })
  );
  const wait = g.held ? `⏳ ${g.held} (raqib ruxsat bersa yetib boradi)` : g.refused ? 'Raqib hozir yozishmoqchi emas.' : '';
  if (wait) $('#log').append(Object.assign(document.createElement('div'), { className: 'wait', textContent: wait }));
  $('#log').scrollTop = 1e6;
  if (g.canWrite && $('#chat').hidden) closePay(); // admin ruxsat berdi
  $('#chat').hidden = !g.canWrite;
  $('#text').placeholder = g.freeMsgs ? `Xabar... (${g.freeMsgs} ta bepul)` : 'Xabar...';
  if (g.canWrite || ended()) $('#age').hidden = true;
  $('#pay').hidden = g.canWrite || g.robot || ended();
  $('#pay').textContent = g.subscribed ? '✍️ Xabar yozish' : `🔒 Xabar yozish - obuna ${g.price}`;
  if (!$('#phrases').children.length) {
    for (const text of g.phrases) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.dataset.tap = text;
      b.onclick = () => send({ t: 'chat', text });
      $('#phrases').append(b);
    }
  }
  drawLeft();
  // Qiz bola uchun: raqib yozmoqchi, ruxsat berasizmi?
  if (g.visit === true && $('#visit').hidden) {
    buzz('turn');
    document.querySelector('dialog.how[open]')?.close(); // tushuntirish oynasi savolni toʻsib qoʻymasin
  }
  $('#visit').hidden = !g.visit || !['waiting', 'active'].includes(g.status);
  $('#visit p').textContent = g.visit === 'wait' ? '⏳ Raqib javobini kutyapmiz...' : g.visitTo ? `🎉 Jonli raqib bor! U bilan ${g.visitTo} oʻynaysizmi?` : '🎉 Jonli raqib bor! U bilan 0 dan oʻynaysizmi?';
  $('#visit div').hidden = g.visit === 'wait';
  $('#permit').hidden = !g.asks;
  $('#permit p').textContent = `✍️ ${g.players[rival].name} sizga yozmoqchi. Ruxsat berasizmi?`;
  tick();
}

const drawLeft = () => counts(document.querySelectorAll('#reactions button, #phrases button'), g?.left);

function tick() {
  if (!g || g.local) return;
  if (g.kunlik) {
    $('#status').textContent = kunlikText();
    return;
  }
  for (const [id, c] of [['#mine', g.me], ['#rival', g.me === 'w' ? 'b' : 'w']]) {
    const on = g.status === 'active' && g.turn === c;
    const ms = Math.max(0, g.clock[c] - (on ? Date.now() - gotAt : 0));
    const s = Math.ceil(ms / 1000);
    const el = $(`${id} .clock`);
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    el.className = `clock${on ? ' on' : ''}${on && s <= 30 ? ' low' : ''}`;
    $(id).className = `player${on ? ' moves' : ''}${on && g.robot && c !== g.me ? ' thinks' : ''}`;
  }
}
setInterval(tick, 250);
soundButton($('#sound'));

$('#pay').onclick = () => send({ t: 'pay' });
$('#friend').onclick = () => {
  send({ t: 'friend' });
  $('#friend').disabled = true;
};
$('#brag').onclick = () => {
  const [icon, ...name] = { chess: '♟️ Shaxmat', checkers: '⚫ Shashka', four: '🔴 Toʻrtta qator', nardi: '🎲 Nardi', durak: '🃏 Durak', domino: '🧩 Domino', sea: '🚢 Dengiz jangi', gomoku: '❌ Besh qator' }[g.kind].split(' ');
  openShare({ kind: g.kind, icon, name: name.join(' '), title: 'YUTDIM!', line: g.robot ? 'Kompyuterni yengdim 🤖' : 'Jonli raqibni yengdim 🏆', dare: 'Meni yenga olasanmi?' });
};
$('#same').onclick = () => playAgain('again');
$('#next').onclick = () => (g.ladder ? (location.href = 'club?tab=yol') : playAgain('quick', { kind: g.next.kind }));
$('#newRival').onclick = () => playAgain('search');
$('#draw').onclick = () => send({ t: 'draw' });

$('#undo').onclick = () => {
  history = history.slice(0, -1);
  openLocal();
};
$('#flip').onclick = () => {
  autoFlip = !autoFlip;
  store('oyin-flip', autoFlip ? '1' : '0');
  if (g) render();
};
$('#again').onclick = () => {
  const restart = () => {
    history = [];
    seed = newSeed();
    openLocal();
  };
  if (ended()) restart();
  else ask("O'yinni boshidan boshlaysizmi?", restart);
};

function ask(text, yes) {
  const done = (ok) => ok && yes();
  if (tg?.initData && tg.isVersionAtLeast?.('6.2')) tg.showConfirm(text, done);
  else done(confirm(text));
}
$('#resign').onclick = () =>
  g?.robot && !g.tour ? ask('Oʻyindan chiqasizmi? Oʻyin yopiladi.', () => send({ t: 'quit' })) : ask(g?.status === 'waiting' ? "O'yindan chiqasizmi?" : 'Taslim bo‘lasizmi?', () => send({ t: 'resign' }));
$('#visit').onclick = (e) => {
  const yes = e.target.dataset.yes;
  if (!yes) return;
  send({ t: 'visit', yes: yes === '1' });
  $('#visit').hidden = true;
};
$('#permit').onclick = (e) => {
  const yes = e.target.dataset.yes;
  if (yes) send({ t: 'permit', yes: yes === '1' });
};
$('#age').onsubmit = (e) => {
  e.preventDefault();
  send({ t: 'age', age: Number($('#years').value) });
  $('#age').hidden = true;
  $('#years').blur();
};
$('#age [type=button]').onclick = () => ($('#age').hidden = true);
$('#chat').onsubmit = (e) => {
  e.preventDefault();
  if (!$('#text').value.trim()) return;
  send({ t: 'chat', text: $('#text').value });
  $('#text').value = '';
};

connect();
