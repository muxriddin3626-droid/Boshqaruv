const test = require('node:test');
const assert = require('node:assert');
const d = require('../src/draughts');
const rules = require('../src/rules');

const sq = (n) => (8 - Number(n[1])) * 8 + n.charCodeAt(0) - 97;
const setup = (pieces) => {
  const b = Array(64).fill('');
  for (const [n, p] of Object.entries(pieces)) b[sq(n)] = p;
  return b;
};
const paths = (b, turn) =>
  d.legalMoves(b, turn)
    .map((m) => m.path.map((s) => 'abcdefgh'[s & 7] + (8 - (s >> 3))).join(':'))
    .sort();

function perft(b, turn, depth) {
  if (!depth) return 1;
  return d.legalMoves(b, turn).reduce((n, m) => n + perft(d.applyMove(b, m), rules.other(turn), depth - 1), 0);
}

test("shashka: boshlang'ich holatdan yurishlar soni", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((n) => perft(d.startBoard(), 'w', n)), [7, 49, 302, 1469, 7482, 37986]);
});

test('shashka: urish majburiy va orqaga ham uriladi', () => {
  assert.deepEqual(paths(setup({ e5: 'w', d4: 'b', a1: 'w' }), 'w'), ['e5:c3']);
});

test("shashka: urishda damka bo'lib davom etadi", () => {
  // f6xd8 (e7), so'ng d8 dan damka sifatida b6 ni uradi va a5 ga tushadi
  assert.deepEqual(paths(setup({ f6: 'w', e7: 'b', b6: 'b' }), 'w'), ['f6:d8:a5']);
});

test("shashka: damka davom etadigan katakka tushishi shart", () => {
  // c3 urilgach d4, e5, g7, h8 ham bo'sh, lekin g5 faqat f6 dan uriladi
  assert.deepEqual(paths(setup({ a1: 'W', c3: 'b', g5: 'b' }), 'w'), ['a1:f6:h4']);
});

test('shashka: bir toshni ikki marta sakrab bo‘lmaydi (turk zarbasi)', () => {
  for (const m of d.legalMoves(setup({ a1: 'W', c3: 'b', e7: 'b', c7: 'b', g5: 'b' }), 'w')) {
    assert.equal(new Set(m.taken).size, m.taken.length);
  }
});

test('shashka: tasodifiy o‘yinlar doim yakunlanadi', () => {
  for (let i = 0; i < 100; i++) {
    const g = rules.create('checkers');
    let n = 0;
    while (!g.over()) {
      const ms = g.moves();
      assert.ok(g.play(ms[Math.floor(Math.random() * ms.length)].id));
      assert.ok(++n < 2000);
    }
  }
});

test('shaxmat: bolalar mati va piyodani aylantirish', () => {
  const g = rules.create('chess');
  const play = (a, b, p = '') => g.play(`${sq(a)}-${sq(b)}${p}`);
  assert.equal(play('e2', 'e5'), false);
  for (const [a, b] of [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['b8', 'c6'], ['d1', 'h5'], ['g8', 'f6'], ['h5', 'f7']]) {
    assert.ok(play(a, b));
  }
  assert.deepEqual(g.over(), { winner: 'w', reason: 'mat' });

  const p = rules.create('chess');
  const go = (a, b, x = '') => p.play(`${sq(a)}-${sq(b)}${x}`);
  for (const [a, b] of [['a2', 'a4'], ['b7', 'b5'], ['a4', 'b5'], ['a7', 'a6'], ['b5', 'a6'], ['c8', 'b7'], ['a6', 'b7'], ['h7', 'h6']]) assert.ok(go(a, b));
  assert.equal(go('b7', 'a8'), false);
  assert.ok(go('b7', 'a8', 'n'));
  assert.equal(p.board()[0], 'wn');
});

test("to'rtta qator: to'rt yo'nalishda yutuq, to'la ustun va durang", () => {
  const play = (ids) => {
    const g = rules.create('four');
    for (const id of ids) assert.ok(g.play(id), id);
    return g;
  };
  assert.equal(play('0011223').over().winner, 'w');
  assert.equal(play('0101010').over().winner, 'w');
  assert.equal(play('01123223633').over()?.winner, 'w');
  assert.equal(play('65543443033').over()?.winner, 'w');
  assert.deepEqual(play('0011223').last, [35, 36, 37, 38]);
  assert.equal(play('0011223').play('5'), false);
  const full = play('000000');
  assert.equal(full.play('0'), false);
  assert.equal(full.play('7'), false);
  assert.equal(full.moves().length, 6);

  // chekkadan o'tib ketadigan "qator" yutuq emas
  const wrap = rules.create('four');
  wrap.cells[34] = wrap.cells[33] = wrap.cells[32] = 'w';
  for (const sq of [39, 40, 41, 35, 36]) wrap.cells[sq] = 'b';
  assert.ok(wrap.play('0'));
  assert.equal(wrap.over(), null);

  let draws = 0;
  for (let i = 0; i < 3000; i++) {
    const g = rules.create('four');
    while (!g.over()) {
      const ms = g.moves();
      g.play(ms[Math.floor(Math.random() * ms.length)].id);
    }
    if (!g.over().winner) draws++;
  }
  assert.ok(draws > 0);
});
