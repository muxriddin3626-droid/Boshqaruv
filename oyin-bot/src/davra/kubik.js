// Kubiklar jangi: shakllarni 8x8 maydonga qo'yib, qator va ustunlarni to'ldirish. Hammaga bir xil shakllar tushadi.
const { shuffle } = require('../dice');
const { order, result, final, place, ending } = require('./hisob');

const SIZE = 8;
const TIME = 120000;
const STUCK = 30;
// Shakllar: qatorlar "/" bilan ajratilgan, # - kubik. Ko'proq uchraydiganlari ro'yxatda takrorlanadi.
const SHAPES = [
  '#', '##', '#/#', '###', '#/#/#', '####', '#/#/#/#', '#####', '#/#/#/#/#', '##/##', '##/##', '###/###', '##/##/##', '###/###/###',
  '#./##', '.#/##', '##/#.', '##/.#', '#../###', '..#/###', '###/#..', '###/..#', '#./#./##', '.#/.#/##', '##/#./#.', '##/.#/.#',
  '#../#../###', '###/..#/..#', '.#./###', '###/.#.', '#./##/#.', '.#/##/.#', '##./.##', '.##/##.', '#./##/.#', '.#/##/#.',
].map((text) => text.split('/').flatMap((row, r) => [...row].flatMap((x, c) => (x === '#' ? [[r, c]] : []))));
const COLORS = 7;

const fits = (cells, shape, at) => shape.every(([r, c]) => {
  const [y, x] = [Math.floor(at / SIZE) + r, (at % SIZE) + c];
  return y < SIZE && x < SIZE && cells[y * SIZE + x] === '.';
});
const spots = (cells, shape) => cells.map((_, at) => at).filter((at) => fits(cells, shape, at));
// Uchta shakl: o'yinchi nechanchi uchlikda bo'lsa, o'sha chiqadi, shuning uchun hammada bir xil.
const deal = (id, batch) => shuffle(`${id}:uchlik:${batch}`, SHAPES.map((_, k) => k)).slice(0, 3).map((shape, k) => ({ shape, color: (batch * 3 + k) % COLORS }));

const fresh = () => Array(SIZE * SIZE).fill('.');
const start = (id, n) => ({
  id, n, play: Array.from({ length: n }, () => ({ cells: fresh(), hand: deal(id, 0), batch: 0, combo: 0, moves: 0, lines: 0, last: null, done: false })),
  score: Array(n).fill(0), step: 0, over: null,
});
const waiting = (s) => (s.over ? [] : s.play.map((_, i) => i).filter((i) => !s.play[i].done));
const parse = (id) => (/^[0-2]-\d{1,2}$/.test(id) ? id.split('-').map(Number) : null);
function ok(s, i, id) {
  if (!waiting(s).includes(i)) return false;
  if (id === '-') return true;
  const move = parse(id);
  const piece = move && s.play[i].hand[move[0]];
  return Boolean(piece && move[1] < SIZE * SIZE && fits(s.play[i].cells, SHAPES[piece.shape], move[1]));
}

function put(cells, shape, at, color) {
  const next = cells.slice();
  for (const [r, c] of shape) next[at + r * SIZE + c] = String(color);
  const nums = Array.from({ length: SIZE }, (_, k) => k);
  const full = [...nums.map((r) => nums.map((c) => r * SIZE + c)), ...nums.map((c) => nums.map((r) => r * SIZE + c))].filter((line) => line.every((x) => next[x] !== '.'));
  const gone = [...new Set(full.flat())];
  for (const x of gone) next[x] = '.';
  return { next, gone, lines: full.length };
}

function apply(s, i, id) {
  const p = s.play[i];
  if (id === '-') {
    p.done = true;
    if (!waiting(s).length) s.over = {};
    return;
  }
  const [k, at] = parse(id);
  const { shape, color } = p.hand[k];
  const { next, gone, lines } = put(p.cells, SHAPES[shape], at, color);
  p.combo = lines ? p.combo + 1 : 0;
  const gain = SHAPES[shape].length + 5 * lines * (lines + 1) * p.combo + (lines && next.every((x) => x === '.') ? 50 : 0);
  p.cells = next;
  p.hand[k] = null;
  p.moves++;
  p.lines += lines;
  if (p.hand.every((x) => !x)) p.hand = deal(s.id, ++p.batch);
  // Joy qolmasa, maydon tozalanadi: hech kim kutib o'tirmaydi.
  const stuck = p.hand.every((x) => !x || !spots(p.cells, SHAPES[x.shape]).length);
  if (stuck) p.cells = fresh();
  s.score[i] = Math.max(0, s.score[i] + gain - (stuck ? STUCK : 0));
  p.last = { gain, lines, gone, combo: p.combo, stuck };
}

function policy(s, i, easy) {
  const { cells, hand } = s.play[i];
  let best = null;
  hand.forEach((piece, k) => {
    if (!piece) return;
    const shape = SHAPES[piece.shape];
    for (const at of spots(cells, shape)) {
      const { next, lines } = put(cells, shape, at, 0);
      // Teshik kam qolsin: bo'sh katak yonidagi to'lalar soni.
      let rough = 0;
      next.forEach((x, n) => {
        if (n % SIZE < SIZE - 1 && (x === '.') !== (next[n + 1] === '.')) rough++;
        if (n + SIZE < next.length && (x === '.') !== (next[n + SIZE] === '.')) rough++;
      });
      const mark = lines * 9 - rough + Math.random() * (easy ? 48 : 9);
      if (!best || mark > best.mark) best = { mark, id: `${k}-${at}` };
    }
  });
  return best.id;
}

module.exports = {
  name: 'Kubiklar jangi', icon: '🟦', sizes: [2, 3, 4], usual: 2, ms: TIME, SIZE, SHAPES, fits, put,
  about: 'Shakllarni maydonga suring. Qator yoki ustun toʻlsa, portlaydi. 2 daqiqada kim koʻp ochko yigʻsa yutadi.',
  start, step: (s) => s.step, waiting, legal: () => [], ok, apply, policy, result, order,
  late: () => '-',
  delay: () => 2300 + Math.random() * 1900,
  seat: (s, i, done) => ({ score: s.score[i], cells: s.play[i].cells.join(''), lines: s.play[i].lines, place: place(s, i, done) }),
  view: (s, me) => {
    const p = s.play[me];
    return { hand: p.hand.map((x) => x && { cells: SHAPES[x.shape], color: x.color }), n: p.moves, last: p.last, step: s.step, ...ending(s, me) };
  },
  say: (s, i) => `${final(s, i)}\nPortlatgan qatorlaringiz: ${s.play[i].lines}`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
