import { connect, newSecret } from './net.js';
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
let sel = null, promo = null, flipped = false, peerSeen = { h: 0, g: 0 }, typingAt = 0;
let unread = 0, prevPly = 0, prevN = 1, drag = null, lastBeat = 0;

const mine = () => docs[me];
const c0 = () => docs.h?.c0 || 'w';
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
  const [kind, r] = sub.split('/');
  if ((r !== 'h' && r !== 'g') || !d) return;
  if (kind === 'live') {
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
  if (kind !== 'doc' || !(d.rev > (docs[r]?.rev || 0)) || (r === me && d.sid === SID)) return;
  const first = !docs[r];
  docs[r] = { ...d, name: String(d.name || '').slice(0, 20), c0: d.c0 === 'b' ? 'b' : 'w' };
  game = merge(game, d.game, { from: r, me, c0: c0(), offered: me && docs[me]?.offer?.n === game.n });
  const fresh = addChat(r, d.chat);
  if (r !== me && fresh && !first) { unread += document.hidden || !chatVisible() ? fresh : 0; beep(660, .08); }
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
  me = 'h'; docs = { h: { name, c0: c, chat: [] }, g: null };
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
function readName() {
  const v = $('name').value.trim().slice(0, 20);
  if (!v) { $('name').focus(); $('nameErr').hidden = false; return null; }
  store('name', v); return v;
}

const myColor = () => colorOf(me, c0(), game.n);
const canMove = chess => me && docs.h && docs.g && !result(game, c0()) && chess.turn() === myColor();

function tryMove(from, to, promotion) {
  const chess = replay(game.moves);
  if (!canMove(chess)) return false;
  const opts = chess.moves({ square: from, verbose: true }).filter(m => m.to === to);
  if (!opts.length) return false;
  if (opts[0].promotion && !promotion) { promo = { from, to }; sel = null; render(); return true; }
  const m = chess.move({ from, to, promotion });
  sel = promo = null;
  game = { ...game, moves: [...game.moves, m.san] };
  push(); return true;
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
  if (await ask('Rostdan ham taslim bo‘lasizmi?', 'Taslim bo‘lish') && !result(game, c0())) {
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
let ac;
addEventListener('pointerdown', () => { try { ac ||= new AudioContext(); ac.resume(); } catch {} });
function beep(f, len) {
  if (!ac || ac.state !== 'running') return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = 'triangle'; o.frequency.value = f; o.connect(g).connect(ac.destination);
  g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.start(t); o.stop(t + len);
}

/* ---------- ko'rinish ---------- */
const PN = { p: 'piyoda', n: 'ot', b: 'fil', r: 'rux', q: 'farzin', k: 'shoh' };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function render() {
  const inGame = secret && (me || watching);
  $('home').hidden = !!inGame;
  $('game').hidden = !inGame;
  if (!inGame) return renderHome();
  const chess = replay(game.moves);
  renderBoard(chess); renderPeople(chess); renderPanel(chess); renderChat();
}

function renderHome() {
  const guest = !!secret;
  $('colors').hidden = $('create').hidden = guest;
  $('join').hidden = !guest;
  const last = load('last', null);
  $('resume').hidden = guest || !last || !load('room:' + last, null);
  $('resume').href = '#' + last;
  if (!guest) return;
  const full = docs.h && docs.g;
  $('title').textContent = docs.h ? `${docs.h.name} sizni shaxmatga chaqirdi` : 'O‘yinga ulanmoqda…';
  $('lead').textContent = full ? 'Bu o‘yinda ikkala o‘yinchi ham bor. Boshqa brauzerdan kirgan bo‘lsangiz, o‘zingizni tanlang.'
    : docs.h ? `Siz ${colorOf('g', c0(), 1) === 'w' ? 'oq' : 'qora'} donalarda o‘ynaysiz.`
    : 'Uzoq kutsangiz, do‘stingizdan sahifani ochishini so‘rang yoki havolani tekshiring.';
  $('nameBox').hidden = full;
  $('join').hidden = full;
  $('join').disabled = !docs.h || !ready;
  $('full').hidden = !full;
  if (full) { $('asH').textContent = `Men ${docs.h.name}man`; $('asG').textContent = `Men ${docs.g.name}man`; }
}

function view() { return (me ? myColor() : colorOf('h', c0(), game.n)) === 'b' !== flipped ? 'b' : 'w'; }

function renderBoard(chess) {
  const b = $('board'), v = view(), hist = chess.history({ verbose: true }), last = hist.at(-1);
  const files = v === 'w' ? 'abcdefgh' : 'hgfedcba', ranks = v === 'w' ? '87654321' : '12345678';
  const targets = sel && canMove(chess) ? chess.moves({ square: sel, verbose: true }).map(m => m.to) : [];
  const focus = b.contains(document.activeElement) ? document.activeElement.dataset.sq : null;
  const out = [];
  [...ranks].forEach((r, y) => [...files].forEach((f, x) => {
    const sq = f + r, p = chess.get(sq), s = el('button', 'sq ' + ((x + y) % 2 ? 'dark' : 'light'));
    s.type = 'button'; s.dataset.sq = sq;
    s.setAttribute('aria-label', sq + (p ? `, ${p.color === 'w' ? 'oq' : 'qora'} ${PN[p.type]}` : ''));
    if (last && (last.from === sq || last.to === sq)) s.classList.add('last');
    if (sel === sq) s.classList.add('sel');
    if (targets.includes(sq)) s.classList.add(p ? 'take' : 'to');
    if (p?.type === 'k' && p.color === chess.turn() && chess.inCheck()) s.classList.add('check');
    if (x === 0) s.append(el('i', 'rank', r));
    if (y === 7) s.append(el('i', 'file', f));
    if (p) s.append(el('span', `pc ${p.color}${p.type}`));
    out.push(s);
  }));
  b.replaceChildren(...out);
  if (focus) b.querySelector(`[data-sq=${focus}]`).focus({ preventScroll: true });

  if (game.n !== prevN || game.moves.length !== prevPly) {
    const step = game.n === prevN && game.moves.length === prevPly + 1;
    if (step && last) {
      beep(last.captured ? 220 : 330, .12);
      const a = b.querySelector(`[data-sq=${last.from}]`).getBoundingClientRect();
      const t = b.querySelector(`[data-sq=${last.to}]`), z = t.getBoundingClientRect();
      if (!reduced && !dropped) t.querySelector('.pc').animate(
        [{ transform: `translate(${a.x - z.x}px,${a.y - z.y}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
    }
    prevN = game.n; prevPly = game.moves.length; sel = null;
  }
  dropped = false;

  $('promo').hidden = !promo;
  if (promo) $('promo').replaceChildren(...['q', 'r', 'b', 'n'].map(t => {
    const x = el('button'); x.type = 'button'; x.setAttribute('aria-label', PN[t]);
    x.append(el('span', 'pc ' + myColor() + t));
    x.onclick = () => tryMove(promo.from, promo.to, t);
    return x;
  }));
}
let dropped = false;

function renderPeople(chess) {
  if ($('game').hidden) return;
  chess ||= replay(game.moves);
  const v = view(), over = result(game, c0());
  const START = { p: 8, n: 2, b: 2, r: 2, q: 1 }, VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const count = { w: {}, b: {} };
  for (const p of chess.board().flat()) if (p) count[p.color][p.type] = (count[p.color][p.type] || 0) + 1;
  const sum = c => Object.keys(VAL).reduce((a, t) => a + VAL[t] * (count[c][t] || 0), 0);
  for (const [id, col] of [['top', v === 'w' ? 'b' : 'w'], ['bot', v]]) {
    const r = colorOf('h', c0(), game.n) === col ? 'h' : 'g', box = $(id), opp = col === 'w' ? 'b' : 'w';
    box.classList.toggle('turn', !over && !!docs.g && chess.turn() === col);
    const here = r === me ? online : isOnline(r);
    const dot = el('span', 'dot' + (here ? ' on' : ''));
    const cap = el('span', 'cap');
    for (const t of 'pnbrq') for (let i = (count[opp][t] || 0); i < START[t]; i++) cap.append(el('span', 'pc ' + opp + t));
    const diff = sum(col) - sum(opp);
    if (diff > 0) cap.append(el('b', '', '+' + diff));
    const state = r === me ? (online ? '' : 'aloqa yo‘q, qayta ulanmoqda…')
      : !docs[r] ? '' : here ? (Date.now() - typingAt < 4000 && me ? 'yozmoqda…' : 'onlayn') : 'hozir sahifada emas';
    box.replaceChildren(dot, el('strong', '', !docs[r] ? 'Raqib kutilmoqda' : r === me ? `${nameOf(r)} (siz)` : nameOf(r)), el('small', '', state), cap);
  }
}

function renderPanel(chess) {
  const over = result(game, c0()), wait = !docs.g, o = me && other(me);
  const theirs = me && offerActive(docs[o], o, game, c0()), ours = me && offerActive(mine(), me, game, c0());
  $('invite').hidden = !wait || !me;
  $('link').value = location.href;
  let s;
  if (wait) s = 'Do‘stingizni kuting';
  else if (over) s = over.draw ? `Durang. ${over.draw}` : `${me ? (over.win === me ? 'Siz yutdingiz!' : 'Siz yutqazdingiz.') : nameOf(over.win) + ' yutdi.'} ${over.win === me || game.end == null ? over.why : ''}`;
  else {
    const turn = me && chess.turn() === myColor();
    s = (chess.inCheck() ? 'Shoh! ' : '') + (turn ? 'Sizning navbatingiz' : `${nameOf(colorOf('h', c0(), game.n) === chess.turn() ? 'h' : 'g')} o‘ylayapti`);
    if (theirs) s = `${nameOf(o)} durang taklif qilmoqda`;
    else if (ours) s += '. Durang taklif qilindi';
  }
  if ($('status').textContent !== s.trim()) $('status').textContent = s.trim();
  $('score').textContent = `${game.n}-o‘yin`;
  $('resign').hidden = $('draw').hidden = !me || wait || !!over;
  $('draw').disabled = !!ours && !theirs;
  $('draw').textContent = theirs ? 'Durangga rozilik' : 'Durang';
  $('draw').classList.toggle('hot', !!theirs);
  const want = me && mine().again === game.n + 1, theyWant = me && docs[o]?.again === game.n + 1;
  $('again').hidden = !me || !over;
  $('again').disabled = !!want;
  $('again').textContent = want ? 'Raqib javobi kutilmoqda' : theyWant ? 'Raqib yana o‘ynamoqchi: rozi' : 'Yana o‘ynash';
  const list = [];
  game.moves.forEach((m, i) => { if (i % 2 === 0) list.push(el('b', '', i / 2 + 1 + '.')); list.push(el('span', '', m)); });
  if ($('moves').childElementCount !== list.length) { $('moves').replaceChildren(...list); $('moves').scrollLeft = 1e6; }
  $('say').hidden = !me;
  document.title = (unread ? `(${unread}) ` : '') + (!wait && !over && me && chess.turn() === myColor() ? 'Navbat sizda' : 'Shaxmat ikkovga');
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
  const chess = replay(game.moves), p = chess.get(sq);
  if (sel && sel !== sq && tryMove(sel, sq)) return;
  sel = p && canMove(chess) && p.color === chess.turn() && sel !== sq ? sq : null;
  render();
}
$('board').addEventListener('pointerdown', e => {
  const sq = e.target.closest('.sq')?.dataset.sq;
  if (!sq || e.button) return;
  e.preventDefault(); promo = null;
  const had = sel === sq;
  if (!had) pick(sq);
  if (sel === sq) drag = { sq, had, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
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
  if (!d.moved) { if (d.had) { sel = null; render(); } return; }
  const to = sqAt(e.clientX, e.clientY);
  dropped = true;
  if (!to || to === d.sq || !tryMove(d.sq, to)) render();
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
$('name').oninput = () => { $('nameErr').hidden = true; };
$('flip').onclick = () => { flipped = !flipped; render(); };
$('resign').onclick = resign;
$('draw').onclick = draw;
$('again').onclick = () => { mine().again = game.n + 1; checkRematch(); push(); };
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); } catch { $('link').select(); document.execCommand('copy'); }
  $('copy').textContent = 'Nusxalandi'; setTimeout(() => { $('copy').textContent = 'Nusxalash'; }, 1800);
};
$('tg').onclick = () => open('https://t.me/share/url?url=' + encodeURIComponent(location.href) + '&text=' + encodeURIComponent('Kel, shaxmat o‘ynaymiz!'), '_blank', 'noopener');
$('share').hidden = !navigator.share;
$('share').onclick = () => navigator.share({ title: 'Shaxmat', text: 'Kel, shaxmat o‘ynaymiz!', url: location.href }).catch(() => {});
$('say').onsubmit = e => { e.preventDefault(); sendChat($('text').value); $('text').value = ''; $('text').focus(); };
let lastTyping = 0;
$('text').oninput = () => { if (Date.now() - lastTyping > 2000) { lastTyping = Date.now(); beat(true); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { unread = 0; beat(); render(); } });
addEventListener('scroll', () => { if (unread && chatVisible()) { unread = 0; render(); } }, { passive: true });
addEventListener('hashchange', () => location.reload());
addEventListener('popstate', () => location.reload());

const h = location.hash.slice(1);
if (/^[\w-]{22}$/.test(h)) enter(h); else render();
