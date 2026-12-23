// Domino: 28 tosh, 2 kishiga 7 tadan. Yurish topolmagan bozordan oladi (server o'zi beradi).
// Tosh: '63' - katta soni oldin. Yurish: '63L' yoki '63R' (chap yoki o'ng uchiga).
const ALL = Array.from({ length: 7 }, (_, a) => Array.from({ length: a + 1 }, (_, b) => `${a}${b}`)).flat();
const HAND = 7;

const other = (c) => (c === 'w' ? 'b' : 'w');
const pips = (hand) => hand.reduce((n, t) => n + Number(t[0]) + Number(t[1]), 0);

function start(tiles) {
  const s = { hands: { w: tiles.slice(0, HAND), b: tiles.slice(HAND, HAND * 2) }, stock: tiles.slice(HAND * 2), chain: [], start: 0, drew: null, passed: null, over: null };
  // Eng katta juft tosh boshlaydi, juft bo'lmasa - eng katta tosh.
  const weight = (t) => (t[0] === t[1] ? 100 : 0) + Number(t[0]) * 10 + Number(t[1]);
  const top = (c) => s.hands[c].slice().sort((x, y) => weight(y) - weight(x))[0];
  s.turn = weight(top('w')) > weight(top('b')) ? 'w' : 'b';
  s.first = top(s.turn);
  return s;
}

const left = (s) => s.chain[0]?.[0];
const right = (s) => s.chain.at(-1)?.[1];

function legal(s) {
  if (s.over) return [];
  if (!s.chain.length) return [`${s.first}R`];
  const [l, r] = [left(s), right(s)];
  return s.hands[s.turn].flatMap((t) => [
    ...(t.includes(r) ? [`${t}R`] : []),
    ...(l !== r && t.includes(l) ? [`${t}L`] : []),
  ]);
}

function apply(s, id) {
  const tile = id.slice(0, 2);
  const me = s.turn;
  s.hands[me] = s.hands[me].filter((t) => t !== tile);
  const flip = tile[1] + tile[0];
  if (id[2] === 'L') s.start++; // birinchi toshning zanjirdagi o'rni
  if (id[2] === 'L') s.chain = [tile[1] === left(s) ? tile : flip, ...s.chain];
  else s.chain = [...s.chain, !s.chain.length || tile[0] === right(s) ? tile : flip];
  s.last = id;
  s.drew = s.passed = null;
  if (!s.hands[me].length) {
    s.over = { winner: me, reason: 'toshsiz' };
    return;
  }
  s.turn = other(me);
  let n = 0;
  while (!legal(s).length && s.stock.length) {
    s.hands[s.turn] = [...s.hands[s.turn], s.stock[0]];
    s.stock = s.stock.slice(1);
    n++;
  }
  if (n) s.drew = { color: s.turn, n };
  if (legal(s).length) return;
  s.passed = s.turn;
  s.turn = me;
  if (legal(s).length) return;
  // Baliq: hech kim yurolmaydi, qo'lida ochkosi kam yutadi.
  const [w, b] = [pips(s.hands.w), pips(s.hands.b)];
  s.over = { winner: w === b ? null : w < b ? 'w' : 'b', reason: 'baliq' };
}

const clone = (s) => ({ ...s, hands: { ...s.hands } });

function known(s) {
  const { hands, stock, ...open } = s;
  return { ...open, hand: hands[s.turn], rivalCount: hands[other(s.turn)].length };
}

function sample(k, mix) {
  const seen = new Set([...k.hand, ...k.chain.map((t) => (t[0] < t[1] ? t[1] + t[0] : t))]);
  const rest = mix(ALL.filter((t) => !seen.has(t)));
  const { hand, rivalCount, ...open } = k;
  return { ...open, hands: { [k.turn]: hand, [other(k.turn)]: rest.slice(0, rivalCount) }, stock: rest.slice(rivalCount) };
}

// Og'ir va juft toshlardan qutuladi, qo'lida ko'p bo'lgan sonni uchiga qoldiradi.
function policy(s) {
  const hand = s.hands[s.turn];
  const value = (id) => {
    const t = id.slice(0, 2);
    const joined = id[2] === 'L' ? left(s) : right(s);
    const end = t[0] === joined ? t[1] : t[0];
    return pips([t]) + (t[0] === t[1] ? 5 : 0) + 2 * hand.filter((x) => x !== t && x.includes(end)).length;
  };
  return legal(s).sort((x, y) => value(y) - value(x))[0];
}

module.exports = { ALL, start, legal, apply, clone, known, sample, policy, pips };
