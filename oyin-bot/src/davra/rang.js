// Rang-barang: rangi yoki belgisi mos kartani tashlash. Kim birinchi kartasiz qolsa, yutadi.
// Karta: r5 (qizil 5), rS - o'tkazish, rR - teskari, rD - +2, W - rang tanlash, F - +4 va rang.
const { shuffle } = require('../dice');

const COLORS = ['r', 'y', 'g', 'b'];
const ALL = COLORS.flatMap((c) => ['0', ...'123456789SRD', ...'123456789SRD'].map((x) => c + x)).concat(Array(4).fill('W'), Array(4).fill('F'));
const HAND = 7;
const MAX_PLIES = 600;
const wild = (x) => x.length === 1;
const points = (x) => (wild(x) ? 50 : /\d/.test(x[1]) ? Number(x[1]) : 20);
const sum = (hand) => hand.reduce((a, x) => a + points(x), 0);

function start(id, n) {
  const deck = shuffle(id, ALL);
  const hands = Array.from({ length: n }, () => deck.splice(0, HAND));
  const [top] = deck.splice(deck.findIndex((x) => /\d/.test(x[1])), 1);
  return { id, n, hands, deck, pile: [], top, color: top[0], dir: 1, turn: 0, drawn: null, plies: 0, mixes: 0, last: null, over: null };
}

function next(s, k = 1) {
  let i = s.turn;
  for (; k > 0; k--) do i = (i + s.dir + s.n) % s.n; while (s.gone?.includes(i));
  return i;
}
const count = (s) => s.n - (s.gone?.length || 0);
function out(s, i) {
  s.plies++;
  s.pile.push(...s.hands[i]);
  s.hands[i] = [];
  s.last = null;
  if (s.turn === i) Object.assign(s, { drawn: null, turn: next(s) });
}

// +4 faqat shu rangli karta bo'lmaganda tashlanadi.
function fits(s, hand, x) {
  if (x === 'W') return true;
  if (x === 'F') return !hand.some((y) => y[0] === s.color && !wild(y));
  return x[0] === s.color || (!wild(s.top) && x[1] === s.top[1]);
}

function legal(s, i) {
  if (s.over || i !== s.turn) return [];
  const hand = s.hands[i];
  const from = s.drawn ? [s.drawn] : [...new Set(hand)];
  const cards = from.filter((x) => fits(s, hand, x)).flatMap((x) => (wild(x) ? COLORS.map((c) => x + c) : [x]));
  return [...cards, s.drawn ? 'pas' : 'ol'];
}

function draw(s, i, n) {
  const got = [];
  for (let k = 0; k < n; k++) {
    if (!s.deck.length) {
      s.deck = shuffle(`${s.id}:${++s.mixes}`, s.pile);
      s.pile = [];
    }
    if (s.deck.length) got.push(s.deck.shift());
  }
  s.hands[i] = [...s.hands[i], ...got];
  return got;
}

function apply(s, i, id) {
  s.plies++;
  if (id === 'ol') {
    const [card] = draw(s, i, 1);
    s.last = { by: i, what: 'ol', n: card ? 1 : 0 };
    if (card && fits(s, s.hands[i], card)) s.drawn = card;
    else s.turn = next(s);
  } else if (id === 'pas') {
    s.drawn = null;
    s.last = { by: i, what: 'pas' };
    s.turn = next(s);
  } else {
    const card = 'WF'.includes(id[0]) ? id[0] : id;
    const at = s.hands[i].indexOf(card);
    s.hands[i] = s.hands[i].filter((_, k) => k !== at);
    s.pile.push(s.top);
    Object.assign(s, { top: card, color: wild(card) ? id[1] : card[0], drawn: null, last: { by: i, what: 'karta', card } });
    const act = card.at(-1);
    if (act === 'R' && count(s) > 2) s.dir = -s.dir;
    const hit = next(s);
    if (act === 'D' || act === 'F') Object.assign(s.last, { to: hit, n: draw(s, hit, act === 'D' ? 2 : 4).length });
    const skip = 'SDF'.includes(act) || (act === 'R' && count(s) === 2);
    if (skip) s.last.to = hit;
    if (!s.hands[i].length) s.over = { winner: i };
    s.turn = next(s, skip ? 2 : 1);
  }
  if (!s.over && s.plies >= MAX_PLIES) s.over = { winner: order(s)[0] };
}

const order = (s) => s.hands.map((h, i) => [s.gone?.includes(i) ? 1e6 : sum(h), h.length, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);

function policy(s, i) {
  const ids = legal(s, i);
  const hand = s.hands[i];
  const many = COLORS.map((c) => [hand.filter((x) => x[0] === c && !wild(x)).length, c]).sort((a, b) => b[0] - a[0])[0][1];
  const danger = s.hands[next(s)].length <= 2;
  const score = (x) => ('WF'.includes(x[0]) ? (danger && x[0] === 'F' ? 90 : -10) - (x[1] === many ? 0 : 5) : points(x) + ('SRD'.includes(x[1]) && danger ? 60 : 0));
  return ids.filter((x) => x !== 'ol' && x !== 'pas').sort((a, b) => score(b) - score(a))[0] || ids[0];
}

module.exports = {
  blunder: true,
  name: 'Rang-barang', icon: '🌈', sizes: [2, 3, 4], ms: 30000, ALL,
  about: 'Rangi yoki raqami mos kartani tashlang. +2, +4, teskari va oʻtkazish kartalari bor. Kartasi birinchi tugagan yutadi.',
  start, out, step: (s) => s.plies, waiting: (s) => [s.turn], legal, apply, policy,
  seat: (s, i, done) => ({ count: s.hands[i].length, hand: done ? s.hands[i] : null, place: done ? order(s).indexOf(i) + 1 : 0 }),
  view: (s, me) => ({
    hand: s.hands[me], turn: s.turn, top: s.top, color: s.color, dir: s.dir, deck: s.deck.length, plies: s.plies,
    drawn: s.turn === me ? s.drawn : null, last: s.last, winner: s.over?.winner ?? null,
  }),
  result: (s) => s.hands.map((_, i) => (i === s.over.winner ? 'first' : i === order(s).at(-1) || s.gone?.includes(i) ? 'loser' : 'safe')),
  order,
  say: (s, i) => (i === s.over.winner ? '🏆 Siz yutdingiz!' : `😔 Bu safar boʻlmadi, qoʻlingizda ${s.hands[i].length} ta karta qoldi`),
  mark: (s, i) => (s.hands[i].length ? ` - ${s.hands[i].length} ta karta` : ''),
};
