// Ludo (tez turi): har kimda 4 tosh, bittasi yo'lda boshlaydi, ikkitasini uyga birinchi olib kirgan yutadi.
// Joy: -1 - bazada, 0..50 - umumiy yo'l (o'z boshidan), 51..55 - o'z yo'lagi, 56 - uy.
const { makeDice } = require('../dice');

const HOME = 56;
const NEED = 2;
const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const MAX_PLIES = 1200;
const cell = (color, pos) => (pos >= 0 && pos <= 50 ? (color * 13 + pos) % 52 : null);

function start(id, n) {
  return {
    id, n, colors: n === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, n), tokens: Array.from({ length: n }, () => [0, -1, -1, -1]),
    turn: 0, die: null, sixes: 0, rolls: 0, plies: 0, last: null, over: null,
  };
}
const can = (s, i) => s.tokens[i].flatMap((p, k) => ((p === -1 ? s.die === 6 : p + s.die <= HOME) && p !== HOME ? [k] : []));
const legal = (s, i) => (s.over || i !== s.turn ? [] : s.die === null ? ['zar'] : can(s, i).map((k) => `t${k}`));

function pass(s) {
  do s.turn = (s.turn + 1) % s.n; while (s.gone?.includes(s.turn));
  Object.assign(s, { die: null, sixes: 0 });
}

function go(s, i, k) {
  const from = s.tokens[i][k];
  const to = from === -1 ? 0 : from + s.die;
  s.tokens[i][k] = to;
  const at = cell(s.colors[i], to);
  const hit = [];
  if (at !== null && !SAFE.includes(at)) {
    s.tokens.forEach((list, j) => j !== i && list.forEach((p, m) => {
      if (cell(s.colors[j], p) !== at) return;
      hit.push({ i: j, k: m, from: p });
      list[m] = -1;
    }));
  }
  Object.assign(s.last, { k, from, to, hit });
  if (s.tokens[i].filter((p) => p === HOME).length >= NEED) s.over = { winner: i };
  else if (s.die === 6 || hit.length || to === HOME) s.die = null;
  else pass(s);
}

function apply(s, i, id) {
  s.plies++;
  if (id === 'zar') {
    // Kalitdan yasalgan zar: restartdan keyin ham o'sha son chiqadi.
    s.die = makeDice(s.id)(s.rolls++)[0];
    s.sixes = s.die === 6 ? s.sixes + 1 : 0;
    s.last = { by: i, die: s.die };
    const list = can(s, i);
    if (s.sixes === 3) {
      s.last.three = true;
      pass(s);
    } else if (!list.length) {
      if (s.die === 6) s.die = null;
      else pass(s);
    } else if (new Set(list.map((k) => s.tokens[i][k])).size === 1) go(s, i, list[0]); // tanlov yo'q
  } else go(s, i, Number(id[1]));
  if (!s.over && s.plies >= MAX_PLIES) s.over = { winner: order(s)[0] };
}

const far = (s, i) => s.tokens[i].slice().sort((a, b) => b - a);
const score = (s, i) => far(s, i).reduce((a, p, k) => a + (p === HOME ? 1000 : k < NEED ? p : p / 100), 0);
const order = (s) => s.tokens.map((_, i) => i).sort((a, b) => !!s.gone?.includes(a) - !!s.gone?.includes(b) || score(s, b) - score(s, a));
function out(s, i) {
  s.plies++;
  s.tokens[i] = [-1, -1, -1, -1];
  if (s.last?.by === i) s.last = null;
  if (s.turn === i) pass(s);
}

function policy(s, i) {
  if (s.die === null) return 'zar';
  const color = s.colors[i];
  // Orqasida 6 katak ichida raqib bormi?
  const risk = (pos) => {
    const at = cell(color, pos);
    if (at === null || SAFE.includes(at)) return 0;
    return s.tokens.flatMap((list, j) => (j === i ? [] : list.map((p) => cell(s.colors[j], p)))).filter((c) => c !== null && (at - c + 52) % 52 <= 6 && c !== at).length;
  };
  const worth = (k) => {
    const from = s.tokens[i][k];
    const to = from === -1 ? 0 : from + s.die;
    const at = cell(color, to);
    const hit = at !== null && !SAFE.includes(at) && s.tokens.some((list, j) => j !== i && list.some((p) => cell(s.colors[j], p) === at));
    return (hit ? 60 : 0) + (to === HOME ? 50 : 0) + (from === -1 ? 25 : 0) + (risk(from) - risk(to)) * 15 + (to > 50 && from <= 50 ? 20 : 0) + from / 10;
  };
  return `t${can(s, i).sort((a, b) => worth(b) - worth(a))[0]}`;
}

module.exports = {
  blunder: true,
  name: 'Ludo', icon: '🎲', sizes: [2, 3, 4], ms: 20000, HOME, SAFE, cell,
  about: 'Zar tashlang, toshlaringizni aylantirib uyga olib kiring, raqibnikini urib qaytaring. Ikkita toshini birinchi kiritgan yutadi.',
  start, out, step: (s) => s.plies, waiting: (s) => [s.turn], legal, apply, policy,
  delay: (s) => (s.last?.k === undefined ? 1000 : 1500), // tosh yurib bo'lsin
  seat: (s, i, done) => ({ color: s.colors[i], home: s.tokens[i].filter((p) => p === HOME).length, place: done ? order(s).indexOf(i) + 1 : 0 }),
  view: (s) => ({ tokens: s.tokens, turn: s.turn, die: s.die, last: s.last, plies: s.plies, need: NEED, winner: s.over?.winner ?? null }),
  result: (s) => s.tokens.map((_, i) => (i === s.over.winner ? 'first' : i === order(s).at(-1) || s.gone?.includes(i) ? 'loser' : 'safe')),
  order,
  say: (s, i) => (i === s.over.winner ? '🏆 Siz yutdingiz!' : '😔 Bu safar raqib oldin yetib bordi'),
  mark: (s, i) => ` - uyda ${s.tokens[i].filter((p) => p === HOME).length} ta`,
};
