// Juftini top: navbat bilan ikkita karta ochiladi, bir xil chiqsa olinadi va yana yuriladi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const PICS = 18; // rasmlar: public/p-juft.js
const PAIRS = 12;
const LIMIT = { pick: 20000, show: 1600 };

function start(id, n) {
  const pics = shuffle(`${id}:rasm`, Array.from({ length: PICS }, (_, k) => k)).slice(0, PAIRS);
  return {
    id, n, deck: shuffle(`${id}:karta`, [...pics, ...pics]), owner: Array(PAIRS * 2).fill(null), open: [], turn: 0, phase: 'pick',
    seen: {}, score: Array(n).fill(0), row: 0, step: 0, over: null,
  };
}
const waiting = (s) => (s.over || s.phase === 'show' ? [] : [s.turn]);
const closed = (s) => s.deck.map((_, k) => k).filter((k) => s.owner[k] === null && !s.open.includes(k));
const legal = (s, i) => (waiting(s).includes(i) ? closed(s).map(String) : []);

function skip(s) {
  Object.assign(s, { open: [], phase: 'pick', row: 0 });
  do s.turn = (s.turn + 1) % s.n; while (s.gone?.includes(s.turn));
}
function out(s, i) {
  s.step++;
  if (s.turn === i) skip(s);
}
function apply(s, i, id) {
  s.step++;
  if (s.phase === 'show') {
    skip(s);
    return;
  }
  const at = Number(id);
  if (s.open.length === 2) s.open = []; // topilgan juftlik ochiq turgan edi
  s.open.push(at);
  s.seen[at] = s.step;
  if (s.open.length < 2) return;
  if (s.deck[s.open[0]] !== s.deck[at]) {
    s.phase = 'show';
    return;
  }
  for (const k of s.open) s.owner[k] = i;
  s.score[i]++;
  s.row++;
  if (s.owner.every((x) => x !== null)) s.over = {};
}
// Kompyuter faqat ochilgan kartalarni "eslaydi", ba'zilarini unutadi.
function policy(s, i, easy) {
  const free = closed(s);
  const any = (list) => String(list[Math.floor(Math.random() * list.length)]);
  const known = free.filter((k) => k in s.seen && Math.random() < Math.max(0.25, 0.85 - (s.step - s.seen[k]) * 0.03) * (easy ? 0.12 : 1));
  if (s.open.length === 1) {
    const pair = known.find((k) => s.deck[k] === s.deck[s.open[0]]);
    const fresh = free.filter((k) => !(k in s.seen));
    return pair !== undefined ? String(pair) : any(fresh.length ? fresh : free);
  }
  const first = known.find((k) => known.some((j) => j !== k && s.deck[j] === s.deck[k]));
  const fresh = free.filter((k) => !(k in s.seen));
  return first !== undefined ? String(first) : any(fresh.length ? fresh : free);
}

module.exports = {
  name: 'Juftini top', icon: '🎀', sizes: [2, 3, 4], usual: 2, ms: LIMIT.pick, PAIRS,
  about: 'Kartalar ostidan bir xil rasmlarni toping. Topsangiz, yana siz ochasiz. Kim koʻp juft topsa yutadi.',
  start, out, step: (s) => s.step, waiting, legal, ok: (s, i, id) => legal(s, i).includes(id), apply, policy, result, order,
  limit: (s) => LIMIT[s.phase],
  delay: () => 1100 + Math.random() * 900,
  seat: (s, i, done) => ({ score: s.score[i], place: place(s, i, done) }),
  view: (s, me) => ({
    // Yopiq kartada nima borligi yuborilmaydi.
    cards: s.deck.map((pic, k) => (s.owner[k] !== null || s.open.includes(k) ? pic : null)), owner: s.owner, open: s.open,
    phase: s.phase, turn: s.over ? -1 : s.turn, row: s.row, step: s.step, total: PAIRS, ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nTopgan juftlaringiz: ${s.score[i]} / ${PAIRS}`,
  mark: (s, i) => ` - ${s.score[i]} juft`,
};
