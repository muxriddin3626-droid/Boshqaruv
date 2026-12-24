import { connect, newSecret } from './net.js';
import { GAMES } from './games.js';
import { playSound, sound } from './sound.js';
import { other, newGame, colorOf, replay, result, merge, offerActive } from './state.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const SID = newSecret();

let secret, net, online = false, ready = false;
let me = null, watching = false;
let docs = { h: null, g: null };
let game = newGame(1), log = [];
let chain = [], promo = null, flipped = false, peerSeen = { h: 0, g: 0 }, typingAt = 0;
let dropped = false, ghost = null;
let unread = 0, prevPly = 0, prevN = 1, drag = null, lastBeat = 0;

const mine = () => docs[me];
const c0 = () => docs.h?.c0 || 'w';
const kind = () => docs.h?.kind || 'chess';
const G = () => GAMES[kind()];
const position = () => replay(game.moves, kind());
const outcome = () => result(game, c0(), kind());
const nameOf = r => docs[r]?.name || (r === 'h' ? 'Do‘stingiz' : 'Raqib');
const isOnline = r => Date.now() - peerSeen[r] < 20000;

/* ---------- holat va aloqa ---------- */
function save() { if (secret) store('room:' + secret, { me, docs, game, log: log.slice(-200) }); }

function push() {
  const d = mine();
  if (!d) return;
  d.sid = SID; d.game = game; d.rev = Math.max(Date.now(), (d.rev || 0) + 1);
  save(); sendDoc(); render();
}
function sendDoc() { if (net && mine()) net.send('doc/' + me, mine(), true); }
function beat(typing) {
  if (!net || !me) return;
  lastBeat = Date.now();
  net.send('live/' + me, { typing: !!typing, seen: docs[other(me)]?.rev || 0 }, false);
}

function addChat(from, list) {
  let fresh = 0;
  for (const m of Array.isArray(list) ? list : []) {
    if (!m || typeof m.text !== 'string' || log.some(x => x.id === m.id)) continue;
    log.push({ id: String(m.id), from, text: m.text.slice(0, 300), at: Number(m.at) || 0 });
    fresh++;
  }
  if (fresh) log.sort((a, b) => a.at - b.at);
  return fresh;
}

function onMessage(sub, d) {
  const [topic, r] = sub.split('/');
  if ((r !== 'h' && r !== 'g') || !d) return;
  if (topic === 'live') {
    if (r === me) return;
    const was = isOnline(r);
    peerSeen[r] = Date.now();
    typingAt = d.typing ? Date.now() : 0;
    // Raqib oxirgi holatimni olmagan bo'lsa, qayta yuboramiz.
    if (me && mine() && d.seen < mine().rev) sendDoc();
    if (!was) beat();
    renderPeople();
    return;
  }
  if (topic !== 'doc' || !(d.rev > (docs[r]?.rev || 0)) || (r === me && d.sid === SID)) return;
  const first = !docs[r];
  docs[r] = { ...d, name: String(d.name || '').slice(0, 20), c0: d.c0 === 'b' ? 'b' : 'w', kind: Object.hasOwn(GAMES, d.kind) ? d.kind : 'chess' };
  const take = from => { game = merge(game, docs[from].game, { from, me, c0: c0(), kind: kind(), offered: me && docs[me]?.offer?.n === game.n }); };
  // O'yin turi "h" hujjatida: u kelmaguncha mehmon yurishlarini tekshirib bo'lmaydi.
  if (docs.h) take(r);
  if (r === 'h' && first && docs.g) take('g');
  const fresh = addChat(r, d.chat);
  if (r !== me && fresh && !first) { unread += document.hidden || !chatVisible() ? fresh : 0; playSound('message'); }
  if (r !== me && me) beat();
  checkRematch();
  save(); render();
}

function checkRematch() {
  if (docs.h?.again === game.n + 1 && docs.g?.again === game.n + 1) {
    game = newGame(game.n + 1);
    if (me) push();
  }
}

async function enter(s) {
  secret = s;
  const saved = load('room:' + s, null);
  if (saved) { ({ me, docs, game, log } = saved); prevPly = game.moves.length; prevN = game.n; }
  render();
  net = await connect(s, {
    onMessage,
    onStatus(v) { online = v; renderPeople(); },
    onReady() { ready = true; sendDoc(); beat(); render(); },
  });
  setInterval(() => { if (Date.now() - lastBeat > 7500) beat(); renderPeople(); }, 2000);
}

/* ---------- amallar ---------- */
function create() {
  const name = readName(); if (!name) return;
  let c = document.querySelector('[name=color]:checked').value;
  if (c === 'r') c = Math.random() < .5 ? 'w' : 'b';
  const s = newSecret();
  me = 'h'; docs = { h: { name, c0: c, kind: chosen(), chat: [] }, g: null };
  history.pushState(null, '', '#' + s);
  store('last', s);
  secret = s; push(); enter(s);
}
function join(role) {
  if (docs[role]) { me = role; push(); }
  else {
    const name = readName(); if (!name) return;
    me = 'g'; docs.g = { name, chat: [] }; push();
  }
  store('last', secret); beat();
}
const chosen = () => document.querySelector('[name=kind]:checked').value;
function readName() {
  const v = $('name').value.trim().slice(0, 20);
  if (!v) { $('name').focus(); $('nameErr').hidden = false; return null; }
  store('name', v); return v;
}

const myColor = () => colorOf(me, c0(), game.n);
const canMove = pos => me && docs.h && docs.g && !outcome() && pos.turn === myColor();
const options = (pos, path) => pos.list().filter(m => path.every((s, i) => m.path[i] === s));

function play(str) {
  chain = []; promo = null;
  game = { ...game, moves: [...game.moves, str] };
  push();
}
// Yo'lga yana bir katak qo'shadi; yo'l bitta yurishga olib kelsa, uni bajaradi.
function step(sq) {
  const pos = position();
  if (!canMove(pos)) return false;
  let next = options(pos, [...chain, sq]);
  if (!next.length && chain.length) {
    next = options(pos, chain).filter(m => m.path.at(-1) === sq);
    if (next.length !== 1) return false;
  }
  if (!next.length) return false;
  if (next[0].promo) {
    if (chain.length) { promo = next; chain = []; render(); return true; }
  } else if (next.length === 1 && (chain.length || next[0].path.length === 1)) { play(next[0].str); return true; }
  chain = [...chain, sq]; render(); return true;
}

function sendChat(text) {
  text = text.trim().slice(0, 300);
  if (!text || !me) return;
  const m = { id: newSecret(), text, at: Math.max(Date.now(), (log.at(-1)?.at || 0) + 1) };
  mine().chat = [...(mine().chat || []), m].slice(-60);
  addChat(me, [m]); push();
}

async function ask(text, yes) {
  $('askText').textContent = text; $('askYes').textContent = yes;
  const d = $('ask'); d.returnValue = ''; d.showModal();
  return new Promise(r => d.addEventListener('close', () => r(d.returnValue === 'yes'), { once: true }));
}
async function resign() {
  if (await ask('Rostdan ham taslim bo‘lasizmi?', 'Taslim bo‘lish') && !outcome()) {
    game = { ...game, end: { t: 'resign', by: me } }; push();
  }
}
function draw() {
  const o = other(me);
  if (offerActive(docs[o], o, game, c0())) game = { ...game, end: { t: 'draw' } };
  else mine().offer = { n: game.n, ply: game.moves.length };
  push();
}

/* ---------- ovoz ---------- */
sound.on = load('sound', true);
function moveSound(pos) {
  if (kind() === 'xo') return playSound(game.moves.length % 2 ? 'x' : 'o');
  // Shashkada zanjirning har bir sakrashi alohida eshitiladi.
  if (pos.captured) for (let i = 0; i < pos.last.length - 1; i++) playSound('take', i * .17);
  else playSound('move');
  if (pos.check && !pos.over) playSound('check');
}
let heardEnd;
function endSound() {
  const over = outcome(), now = over ? game.n : 0;
  if (now && heardEnd !== undefined && heardEnd !== now) playSound(over.draw ? 'draw' : !me || over.win === me ? 'win' : 'lose');
  heardEnd = now;
}

/* ---------- ko'rinish ---------- */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function render() {
  const inGame = secret && (me || watching);
  $('home').hidden = !!inGame;
  $('game').hidden = !inGame;
  if (!inGame) return renderHome();
  const pos = position();
  renderBoard(pos); renderPeople(pos); renderPanel(pos); renderChat(); endSound();
}

function renderHome() {
  const guest = !!secret;
  $('kinds').hidden = $('colors').hidden = $('create').hidden = guest;
  $('join').hidden = !guest;
  const last = load('last', null);
  $('resume').hidden = guest || !last || !load('room:' + last, null);
  $('resume').href = '#' + last;
  if (!guest) {
    const g = GAMES[chosen()];
    for (const c of 'wbr') {
      $('ic-' + c).className = 'pc ' + g.icon[c];
      if (c !== 'r') $('nm-' + c).textContent = g.side[c];
    }
    $('colorsT').textContent = chosen() === 'xo' ? 'Qaysi belgi bilan o‘ynaysiz?' : 'Qaysi donalarda o‘ynaysiz?';
    $('first').textContent = `${g.side.w} birinchi yuradi.`;
    return;
  }
  const full = docs.h && docs.g;
  $('title').textContent = docs.h ? `${docs.h.name} sizni o‘yinga chaqirdi: ${G().title}` : 'O‘yinga ulanmoqda…';
  $('lead').textContent = full ? 'Bu o‘yinda ikkala o‘yinchi ham bor. Boshqa brauzerdan kirgan bo‘lsangiz, o‘zingizni tanlang.'
    : docs.h ? kind() === 'xo' ? `Siz ${G().side[colorOf('g', c0(), 1)]} bilan o‘ynaysiz.` : `Siz ${G().side[colorOf('g', c0(), 1)].toLowerCase()} donalarda o‘ynaysiz.`
    : 'Uzoq kutsangiz, do‘stingizdan sahifani ochishini so‘rang yoki havolani tekshiring.';
  $('nameBox').hidden = full;
  $('join').hidden = full;
  $('join').disabled = !docs.h || !ready;
  $('full').hidden = !full;
  if (full) { $('asH').textContent = `Men ${docs.h.name}man`; $('asG').textContent = `Men ${docs.g.name}man`; }
}

function view() { return (me ? myColor() : colorOf('h', c0(), game.n)) === 'b' !== flipped ? 'b' : 'w'; }

function renderBoard(pos) {
  const b = $('board'), xo = kind() === 'xo', v = xo ? 'w' : view(), my = canMove(pos);
  const files = [...'abcdefghijklmno'.slice(0, G().size)], ranks = files.map((_, i) => G().size - i);
  if (v === 'b') { files.reverse(); ranks.reverse(); }
  const moved = game.n !== prevN || game.moves.length !== prevPly;
  if (moved || !my) { chain = []; promo = null; ghost = null; }
  const opts = chain.length ? options(pos, chain) : [];
  const targets = opts.map(m => m.path[chain.length]);
  const must = my && pos.must && !chain.length ? pos.list().map(m => m.path[0]) : [];
  const gone = chain.length > 1 ? opts[0].taken.slice(0, chain.length - 1) : [];
  const focus = b.contains(document.activeElement) ? document.activeElement.dataset.sq : null;
  const out = [];
  ranks.forEach((r, y) => files.forEach((f, x) => {
    const sq = f + r, tone = xo ? 'cell' : (x + y) % 2 ? 'dark' : 'light';
    // Zanjirli olishda tosh oxirgi tanlangan katakda ko'rsatiladi.
    const p = chain.length < 2 ? pos.get(sq) : sq === chain.at(-1) ? pos.get(chain[0]) : sq === chain[0] ? null : pos.get(sq);
    const s = el('button', 'sq ' + tone);
    s.type = 'button'; s.dataset.sq = sq;
    s.setAttribute('aria-label', sq + (p ? `, ${xo ? '' : p.color === 'w' ? 'oq ' : 'qora '}${p.name}` : ''));
    if (pos.last.includes(sq)) s.classList.add('last');
    if (pos.line?.includes(sq)) s.classList.add('win');
    if (chain.at(-1) === sq) s.classList.add('sel');
    if (must.includes(sq)) s.classList.add('must');
    if (targets.includes(sq)) s.classList.add(p ? 'take' : 'to');
    if (pos.check && p?.type === 'k' && p.color === pos.turn) s.classList.add('check');
    if (!xo && x === 0) s.append(el('i', 'rank', r));
    if (!xo && y === 7) s.append(el('i', 'file', f));
    if (p) s.append(el('span', `pc ${p.cls}${gone.includes(sq) ? ' gone' : ''}`));
    else if (ghost === sq) s.append(el('span', `pc ghost ${pos.turn === 'w' ? 'x' : 'o'}`));
    out.push(s);
  }));
  b.style.gridTemplate = `repeat(${G().size},1fr)/repeat(${G().size},1fr)`;
  b.classList.toggle('xo', xo);
  b.replaceChildren(...out);
  if (focus) b.querySelector(`[data-sq=${focus}]`)?.focus({ preventScroll: true });

  if (moved) {
    if (game.n === prevN && game.moves.length === prevPly + 1) {
      moveSound(pos);
      if (!reduced && !dropped && pos.last.length > 1) {
        const at = q => b.querySelector(`[data-sq=${q}]`), end = at(pos.last.at(-1)), z = end.getBoundingClientRect();
        end.querySelector('.pc').animate(pos.last.map(q => {
          const a = at(q).getBoundingClientRect();
          return { transform: `translate(${a.x - z.x}px,${a.y - z.y}px)` };
        }), { duration: 170 * (pos.last.length - 1), easing: 'ease-out' });
      }
    }
    prevN = game.n; prevPly = game.moves.length;
  }
  dropped = false;

  $('promo').hidden = !promo;
  if (promo) $('promo').replaceChildren(...['q', 'r', 'b', 'n'].map(t => {
    const x = el('button'), str = promo.find(m => m.promo === t).str;
    x.type = 'button'; x.setAttribute('aria-label', { q: 'farzin', r: 'rux', b: 'fil', n: 'ot' }[t]);
    x.append(el('span', 'pc ' + myColor() + t));
    x.onclick = () => play(str);
    return x;
  }));
}

function renderPeople(pos) {
  if ($('game').hidden) return;
  pos ||= position();
  const v = view(), over = outcome();
  const START = { p: 8, n: 2, b: 2, r: 2, q: 1 }, VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const count = { w: {}, b: {} };
  for (const p of pos.pieces?.() || []) count[p.color][p.type] = (count[p.color][p.type] || 0) + 1;
  const sum = c => Object.keys(VAL).reduce((a, t) => a + VAL[t] * (count[c][t] || 0), 0);
  for (const [id, col] of [['top', v === 'w' ? 'b' : 'w'], ['bot', v]]) {
    const r = colorOf('h', c0(), game.n) === col ? 'h' : 'g', box = $(id), opp = col === 'w' ? 'b' : 'w';
    box.classList.toggle('turn', !over && !!docs.g && pos.turn === col);
    const here = r === me ? online : isOnline(r);
    const dot = el('span', 'dot' + (here ? ' on' : ''));
    const cap = el('span', 'cap');
    if (pos.left && pos.left(opp) < 12) cap.append(el('span', 'pc ' + opp + 'man'), el('b', '', '×' + (12 - pos.left(opp))));
    if (kind() === 'xo' && docs.g) cap.append(el('span', 'pc ' + (col === 'w' ? 'x' : 'o')));
    if (pos.pieces) for (const t of 'pnbrq') for (let i = (count[opp][t] || 0); i < START[t]; i++) cap.append(el('span', 'pc ' + opp + t));
    const diff = sum(col) - sum(opp);
    if (diff > 0) cap.append(el('b', '', '+' + diff));
    const state = r === me ? (online ? '' : 'aloqa yo‘q, qayta ulanmoqda…')
      : !docs[r] ? '' : here ? (Date.now() - typingAt < 4000 && me ? 'yozmoqda…' : 'onlayn') : 'hozir sahifada emas';
    box.replaceChildren(dot, el('strong', '', !docs[r] ? 'Raqib kutilmoqda' : r === me ? `${nameOf(r)} (siz)` : nameOf(r)), el('small', '', state), cap);
  }
}

function renderPanel(pos) {
  const over = outcome(), wait = !docs.g, o = me && other(me);
  const theirs = me && offerActive(docs[o], o, game, c0()), ours = me && offerActive(mine(), me, game, c0());
  $('invite').hidden = !wait || !me;
  $('link').value = location.href;
  let s;
  if (wait) s = 'Do‘stingizni kuting';
  else if (over) s = over.draw ? `Durang. ${over.draw}` : `${me ? (over.win === me ? 'Siz yutdingiz!' : 'Siz yutqazdingiz.') : nameOf(over.win) + ' yutdi.'} ${over.win === me || game.end == null ? over.why : ''}`;
  else {
    const turn = me && pos.turn === myColor();
    s = (pos.check ? 'Shoh! ' : '') + (turn ? 'Sizning navbatingiz' : `${nameOf(colorOf('h', c0(), game.n) === pos.turn ? 'h' : 'g')} o‘ylayapti`);
    if (turn && pos.must) s += ': olish majburiy';
    if (turn && ghost) s = 'Qo‘yish uchun yana bir bosing';
    if (theirs) s = `${nameOf(o)} durang taklif qilmoqda`;
    else if (ours) s += '. Durang taklif qilindi';
  }
  if ($('status').textContent !== s.trim()) $('status').textContent = s.trim();
  $('score').textContent = `${game.n}-o‘yin`;
  $('resign').hidden = $('draw').hidden = !me || wait || !!over;
  $('draw').disabled = !!ours && !theirs;
  $('draw').textContent = theirs ? 'Durangga rozilik' : 'Durang';
  $('draw').classList.toggle('hot', !!theirs);
  $('flip').hidden = kind() === 'xo';
  const want = me && mine().again === game.n + 1, theyWant = me && docs[o]?.again === game.n + 1;
  $('again').hidden = !me || !over;
  $('again').disabled = !!want;
  $('again').textContent = want ? 'Raqib javobi kutilmoqda' : theyWant ? 'Raqib yana o‘ynamoqchi: rozi' : 'Yana o‘ynash';
  const list = [];
  game.moves.forEach((m, i) => { if (i % 2 === 0) list.push(el('b', '', i / 2 + 1 + '.')); list.push(el('span', '', m)); });
  if ($('moves').childElementCount !== list.length) { $('moves').replaceChildren(...list); $('moves').scrollLeft = 1e6; }
  $('say').hidden = !me;
  document.title = (unread ? `(${unread}) ` : '') + (!wait && !over && me && pos.turn === myColor() ? 'Navbat sizda' : 'Ikkovga o‘yinlar');
}

const chatVisible = () => { const r = $('chat').getBoundingClientRect(); return r.top < innerHeight - 60; };
let shown = '';
function renderChat() {
  const sig = log.length + (log.at(-1)?.id || '') + me;
  if (sig === shown) return;
  shown = sig;
  const box = $('chat');
  if (!log.length) return box.replaceChildren(el('p', 'none', 'Hali xabar yo‘q. Birinchi bo‘lib yozing.'));
  box.replaceChildren(...log.map(m => {
    const r = el('p', 'msg' + (m.from === me ? ' mine' : ''));
    if (!me) r.append(el('small', '', nameOf(m.from)));
    r.append(el('span', '', m.text), el('time', '', new Date(m.at).toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit', hour12: false })));
    return r;
  }));
  box.scrollTop = box.scrollHeight;
}

/* ---------- taxtani boshqarish ---------- */
const sqAt = (x, y) => document.elementFromPoint(x, y)?.closest('.sq')?.dataset.sq;
function pick(sq) {
  if (step(sq)) return;
  const again = chain.includes(sq);
  chain = [];
  if (again || !step(sq)) render();
}
$('board').addEventListener('pointerdown', e => {
  const sq = e.target.closest('.sq')?.dataset.sq;
  if (!sq || e.button) return;
  e.preventDefault(); promo = null;
  if (kind() === 'xo') {
    // Telefonda kataklar kichik: birinchi bosish belgilaydi, ikkinchisi qo'yadi.
    const go = e.pointerType !== 'touch' || ghost === sq;
    ghost = go || position().get(sq) ? null : sq;
    if (!go || !step(sq)) render();
    return;
  }
  const had = chain.length === 1 && chain[0] === sq;
  if (!had) pick(sq);
  if (chain.length === 1 && chain[0] === sq) drag = { sq, had, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
  drag.moved = true;
  const pc = $('board').querySelector(`[data-sq=${drag.sq}] .pc`);
  if (!pc) return;
  const r = pc.parentElement.getBoundingClientRect();
  pc.classList.add('drag');
  pc.style.transform = `translate(${e.clientX - r.x - r.width / 2}px,${e.clientY - r.y - r.height / 2}px) scale(1.15)`;
});
addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (!d.moved) { if (d.had) { chain = []; render(); } return; }
  const to = sqAt(e.clientX, e.clientY);
  dropped = true;
  if (!to || to === d.sq || !step(to)) render();
});
addEventListener('pointercancel', () => { if (drag) { drag = null; render(); } });
// Klaviatura: Enter/Bo'sh joy (sichqoncha bosishida detail > 0).
$('board').addEventListener('click', e => { const s = e.target.closest('.sq'); if (s && e.detail === 0) pick(s.dataset.sq); });

/* ---------- tugmalar ---------- */
$('create').onclick = create;
$('join').onclick = () => join('g');
$('asH').onclick = () => join('h');
$('asG').onclick = () => join('g');
$('watch').onclick = () => { watching = true; render(); };
$('form').onsubmit = e => { e.preventDefault(); if (!secret) create(); else if (!$('join').hidden && !$('join').disabled) join('g'); };
$('name').value = load('name', '');
for (const x of document.querySelectorAll('[name=kind]')) {
  x.checked = x.value === load('kind', 'chess');
  x.onchange = () => { store('kind', x.value); renderHome(); };
}
$('name').oninput = () => { $('nameErr').hidden = true; };
$('flip').onclick = () => { flipped = !flipped; render(); };
const showSound = () => { $('sound').textContent = sound.on ? 'Ovoz: yoniq' : 'Ovoz: o‘chiq'; };
showSound();
$('sound').onclick = () => { sound.on = !sound.on; store('sound', sound.on); showSound(); playSound('move'); };
$('resign').onclick = resign;
$('draw').onclick = draw;
$('again').onclick = () => { mine().again = game.n + 1; checkRematch(); push(); };
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); } catch { $('link').select(); document.execCommand('copy'); }
  $('copy').textContent = 'Nusxalandi'; setTimeout(() => { $('copy').textContent = 'Nusxalash'; }, 1800);
};
const inviteText = () => `Kel, ${G().title} o‘ynaymiz!`;
$('tg').onclick = () => open('https://t.me/share/url?url=' + encodeURIComponent(location.href) + '&text=' + encodeURIComponent(inviteText()), '_blank', 'noopener');
$('share').hidden = !navigator.share;
$('share').onclick = () => navigator.share({ title: 'Ikkovga o‘yinlar', text: inviteText(), url: location.href }).catch(() => {});
$('say').onsubmit = e => { e.preventDefault(); sendChat($('text').value); $('text').value = ''; $('text').focus(); };
let lastTyping = 0;
$('text').oninput = () => { if (Date.now() - lastTyping > 2000) { lastTyping = Date.now(); beat(true); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { unread = 0; beat(); render(); } });
addEventListener('scroll', () => { if (unread && chatVisible()) { unread = 0; render(); } }, { passive: true });
addEventListener('hashchange', () => location.reload());

/* ---------- ilovadek ishlash ---------- */
// Orqaga tugmasi o'yindan darrov chiqarib yubormaydi, avval so'raydi.
const playing = () => !$('game').hidden;
$('game').addEventListener('pointerup', () => { if (!history.state?.in) history.pushState({ in: 1 }, ''); });
addEventListener('popstate', async () => {
  if (!playing() || location.hash.slice(1) !== secret) return location.reload();
  if (history.state?.in) return;
  history.pushState({ in: 1 }, '');
  if ($('ask').open) return;
  if (await ask('O‘yindan chiqasizmi? Keyin qaytib davom ettirsangiz bo‘ladi.', 'Chiqish')) location.replace(location.pathname);
});
// Sahifa balandligi klaviaturadan qolgan joyga moslanadi.
const vv = window.visualViewport, tall = {};
function fit() {
  if (vv.scale > 1.01) return;
  const h = vv.height, st = document.documentElement.style;
  tall[vv.width] = Math.max(tall[vv.width] || 0, h);
  st.setProperty('--h', h + 'px'); st.setProperty('--t', vv.offsetTop + 'px');
  document.body.classList.toggle('keys', document.activeElement === $('text') && h < tall[vv.width] * .78);
  $('chat').scrollTop = $('chat').scrollHeight;
}
if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit(); }
for (const e of ['focus', 'blur']) $('text').addEventListener(e, () => vv && setTimeout(fit, 50));
// iPhone'da ikki barmoq bilan kattalashtirish
for (const e of ['gesturestart', 'dblclick']) document.addEventListener(e, ev => ev.preventDefault(), { passive: false });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,.msg')) e.preventDefault(); });

let installer;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').onclick = async () => { await installer?.prompt(); $('install').hidden = true; };

const h = location.hash.slice(1);
if (/^[\w-]{22}$/.test(h)) enter(h); else render();
