// Uzun nardi qoidalari. Har bir tomonning toshlari o'z yo'li bo'yicha sanaladi:
// 0 - bosh (15 ta tosh shu yerdan chiqadi), 18-23 - uy, undan keyin - tashqariga.
// Bir tomonning p xonasi raqib uchun (p + 12) % 24 xona.
//
// Holat: { w: [24], b: [24], off: { w, b }, turn, left: [qolgan zarlar], heads, limit }
const other = (c) => (c === 'w' ? 'b' : 'w');
const across = (p) => (p + 12) % 24;

function start() {
  const side = () => [15, ...Array(23).fill(0)];
  return { w: side(), b: side(), off: { w: 0, b: 0 }, turn: 'w', left: [], heads: 0, limit: 1 };
}

function withRoll(s, turn, [a, b]) {
  // Boshdan bir yurishda bitta tosh olinadi. Istisno: eng birinchi yurishda 3-3, 4-4, 6-6.
  const limit = s[turn][0] === 15 && a === b && [3, 4, 6].includes(a) ? 2 : 1;
  return { ...s, turn, left: a === b ? [a, a, a, a] : [a, b], heads: 0, limit };
}

// Oldida raqibning bironta ham toshi bo'lmasa, 6 xonali to'siq qurib bo'lmaydi.
function illegalBlock(me, opp, oppOff) {
  if (oppOff) return false;
  let run = 0;
  for (let o = 0; o < 24; o++) {
    run = me[across(o)] ? run + 1 : 0;
    if (run >= 6 && !opp.some((n, x) => n && x > o)) return true;
  }
  return false;
}

function apply(s, { p, d }) {
  const me = s[s.turn].slice();
  const off = { ...s.off };
  me[p]--;
  if (p + d < 24) me[p + d]++;
  else off[s.turn]++;
  const left = s.left.slice();
  left.splice(left.indexOf(d), 1);
  return { ...s, [s.turn]: me, off, left, heads: s.heads + (p === 0 ? 1 : 0) };
}

function canStep(s, p, d) {
  const me = s[s.turn];
  const opp = s[other(s.turn)];
  if (!me[p] || (p === 0 && s.heads >= s.limit)) return false;
  const to = p + d;
  if (to < 24) {
    if (opp[across(to)]) return false;
    return !illegalBlock(apply(s, { p, d })[s.turn], opp, s.off[other(s.turn)]);
  }
  // Tashqariga: hammasi uyda bo'lsa. Katta zar bilan faqat eng orqadagi tosh chiqadi.
  if (me.some((n, x) => n && x < 18)) return false;
  return to === 24 || !me.some((n, x) => n && x < p);
}

function steps(s) {
  const res = [];
  for (const d of new Set(s.left)) for (let p = 0; p < 24; p++) if (canStep(s, p, d)) res.push({ p, d });
  return res;
}

// Qolgan zarlardan ko'pi bilan nechtasini o'ynash mumkin.
function longest(s) {
  let best = 0;
  if (!s.left.length) return 0;
  for (const m of steps(s)) {
    best = Math.max(best, 1 + longest(apply(s, m)));
    if (best === s.left.length) break;
  }
  return best;
}

// Zarlarning imkon qadar ko'pini o'ynash shart; faqat bittasi mumkin bo'lsa - kattasini.
function legal(s) {
  const all = steps(s).map((m) => ({ m, n: 1 + longest(apply(s, m)) }));
  const best = Math.max(0, ...all.map((x) => x.n));
  let res = all.filter((x) => x.n === best).map((x) => x.m);
  if (best === 1 && s.left.length === 2 && s.left[0] !== s.left[1]) {
    const big = res.filter((m) => m.d === Math.max(...s.left));
    if (big.length) res = big;
  }
  return res;
}

module.exports = { start, withRoll, apply, legal, across, other };
