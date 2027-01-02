// Durak 3-4 kishi uchun (tashlab beriladigan). Hamma harakat navbat bilan: himoyachi
// yopgach, avval hujumchi, keyin qolganlar tashlaydi yoki o'tkazib yuboradi.
const { RANKS, rank, beats, HAND } = require('./durak');

const MAX_PLIES = 900;

function start(deck, n) {
  const s = {
    n, hands: Array.from({ length: n }, (_, i) => deck.slice(i * HAND, (i + 1) * HAND)), deck: deck.slice(n * HAND),
    trump: deck.at(-1)[1], trumpCard: deck.at(-1),
    table: [], out: 0, places: [], plies: 0, prev: null, over: null, // places - chiqqanlar, tartib bilan
  };
  const low = s.hands.map((h) => Math.min(99, ...h.filter((x) => x[1] === s.trump).map(rank)));
  round(s, low.indexOf(Math.min(...low)));
  return s;
}

const active = (s, i) => !s.places.includes(i) && !s.gone?.includes(i);
function next(s, i) {
  do i = (i + 1) % s.n; while (!active(s, i));
  return i;
}
// from dan boshlab soat yo'nalishida hamma faol o'yinchilar.
function circle(s, from) {
  const res = Array.from({ length: s.n }, (_, k) => (from + k) % s.n);
  return res.filter((i) => active(s, i));
}

function round(s, attacker) {
  const defender = next(s, attacker);
  Object.assign(s, { attacker, defender, turn: attacker, table: [], taking: false, passed: [], limit: Math.min(HAND, s.hands[defender].length) });
}

function addable(s, i) {
  if (s.table.length >= s.limit) return [];
  const ranks = new Set(s.table.flatMap((p) => [p.a[0], p.b?.[0]]));
  return s.hands[i].filter((x) => ranks.has(x[0]));
}

function legal(s) {
  if (s.over) return [];
  const hand = s.hands[s.turn];
  if (s.turn === s.defender) return [...hand.filter((x) => beats(x, s.table.at(-1).a, s.trump)), 'oldi'];
  return s.table.length ? [...addable(s, s.turn), 'bito'] : hand.slice();
}

// Navbatni tashlay oladigan keyingi odamga beradi, bunday odam qolmasa raund tugaydi.
function pass(s) {
  const who = circle(s, s.attacker).find((i) => i !== s.defender && !s.passed.includes(i) && addable(s, i).length);
  if (who === undefined) endRound(s);
  else s.turn = who;
}

function endRound(s) {
  const { attacker, defender, taking } = s;
  const cards = s.table.flatMap((p) => [p.a, p.b]).filter(Boolean);
  s.prev = { how: taking ? 'oldi' : 'bito', by: defender, table: s.table };
  if (taking) s.hands[defender] = [...s.hands[defender], ...cards];
  else s.out += cards.length;
  // Kartani avval hujumchi, keyin qolganlar, oxirida himoyachi oladi.
  const order = [...circle(s, attacker).filter((i) => i !== defender), defender].filter((i) => active(s, i));
  for (const i of order) {
    const need = Math.max(0, HAND - s.hands[i].length);
    s.hands[i] = [...s.hands[i], ...s.deck.slice(0, need)];
    s.deck = s.deck.slice(need);
  }
  s.places = [...s.places, ...order.filter((i) => !s.hands[i].length)];
  const left = circle(s, 0);
  if (left.length < 2) {
    s.over = { loser: left[0] ?? null };
    s.table = [];
    return;
  }
  round(s, !taking && active(s, defender) ? defender : next(s, defender));
}

// Odam oʻyindan chiqib ketdi: kartalari chiqitga, navbati keyingisiga. Yopayotgan boʻlsa, raund tugaydi.
function out(s, i) {
  s.plies++;
  s.out += s.hands[i].length;
  s.hands[i] = [];
  const left = circle(s, 0);
  if (left.length < 2) s.over = { loser: i };
  else if (i === s.defender) {
    s.taking = false;
    endRound(s);
  } else if (i === s.turn) {
    if (s.table.length) pass(s);
    else round(s, next(s, i));
  }
}

// Yurish oldindan legal() bilan tekshirilgan bo'lishi kerak.
function apply(s, id) {
  s.plies++;
  if (!s.table.length) s.prev = null;
  if (id === 'bito') {
    s.passed.push(s.turn);
    pass(s);
  } else if (id === 'oldi') {
    s.taking = true;
    s.passed = [];
    pass(s);
  } else {
    const i = s.turn;
    s.hands[i] = s.hands[i].filter((x) => x !== id);
    s.passed = [];
    if (i === s.defender) {
      s.table = [...s.table.slice(0, -1), { ...s.table.at(-1), b: id }];
      pass(s);
    } else {
      s.table = [...s.table, { a: id, b: null, by: i }];
      if (s.taking) pass(s);
      else s.turn = s.defender;
    }
  }
  if (!s.over && s.plies >= MAX_PLIES) s.over = { loser: null };
}

// Kompyuter o'yinchi: faqat o'z qo'li va stolga qaraydi.
function policy(s) {
  const cost = (x) => rank(x) + (x[1] === s.trump ? 10 : 0);
  const [best] = legal(s).filter((x) => x.length === 2).sort((x, y) => cost(x) - cost(y));
  if (s.turn === s.defender) return best && !(cost(best) >= 16 && s.deck.length > 4 && s.table.length === 1) ? best : 'oldi';
  if (!s.table.length) return best;
  return best && cost(best) < (s.taking ? 5 : s.deck.length ? 8 : 99) ? best : 'bito';
}

module.exports = { start, out, legal, apply, policy, circle, RANKS };
