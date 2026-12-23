const test = require('node:test');
const assert = require('node:assert');
const { think } = require('../src/brain');
const rules = require('../src/rules');

test('robot: bir yurishda mat, piyodani aylantirish, tekin donani olish', () => {
  for (const level of ['medium', 'hard']) {
    assert.equal(think('chess', 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', level), '31-13');
    assert.equal(think('chess', '8/P6k/8/8/8/8/8/K7 w - - 0 1', level), '8-0q');
    assert.equal(think('chess', '4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1', level), '36-27');
  }
});

test("robot: to'rtta qatorda yutadi va raqibni to'sadi", () => {
  const after = (ids) => {
    const g = rules.create('four');
    for (const id of ids) assert.ok(g.play(id));
    return g.state();
  };
  for (const level of ['medium', 'hard']) {
    assert.equal(think('four', after(['0', '1', '0', '1', '0', '1']), level), '0');
    assert.equal(think('four', after(['0', '1', '0', '6', '0']), level), '0');
  }
});

function match(kind, white, black) {
  const g = rules.create(kind);
  let n = 0;
  while (!g.over() && n++ < 300) assert.ok(g.play(think(kind, g.state(), g.turn === 'w' ? white : black)));
  return g.over()?.winner ?? null;
}

test('robot: qonuniy yuradi va oʻrta daraja osondan kuchli', () => {
  for (const kind of ['chess', 'checkers', 'four']) {
    let points = 0;
    for (let i = 0; i < 6; i++) {
      const w = i % 2 ? 'easy' : 'medium';
      const winner = match(kind, w, w === 'easy' ? 'medium' : 'easy');
      if (winner) points += (winner === 'w') === (w === 'medium') ? 1 : -1;
    }
    assert.ok(points >= 3, `${kind}: ${points}`);
  }
});
