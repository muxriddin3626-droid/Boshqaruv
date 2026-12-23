// Durak, domino, dengiz jangi va besh qator.
const test = require('node:test');
const assert = require('node:assert');
const rules = require('../src/rules');
const durak = require('../src/durak');
const domino = require('../src/domino');
const sea = require('../src/sea');
const { think } = require('../src/brain');

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function playOut(kind, seed, choose, each = () => {}) {
  const g = rules.create(kind, seed);
  const ids = [];
  while (!g.over()) {
    const id = choose(g);
    assert.ok(g.play(id), `${kind} ${id}`);
    ids.push(id);
    each(g);
    assert.ok(ids.length < 1000);
  }
  assert.deepEqual(g.moves(), []);
  return { g, ids };
}

test('durak: kartalar yoʻqolmaydi, oʻyin tugaydi va qayta tiklanadi', () => {
  const reasons = new Set();
  for (let i = 0; i < 200; i++) {
    const { g, ids } = playOut('durak', `d${i}`, (x) => pick(x.moves()).id, ({ s }) => {
      const all = [...s.hands.w, ...s.hands.b, ...s.deck, ...s.out, ...s.table.flatMap((p) => [p.a, p.b]).filter(Boolean)];
      assert.equal(new Set(all).size, 36);
      assert.equal(all.length, 36);
    });
    reasons.add(g.over().reason);
    const again = rules.create('durak', `d${i}`);
    for (const id of ids) assert.ok(again.play(id));
    assert.deepEqual(again.s, g.s);
  }
  assert.ok(reasons.has('durak'));
});

test('durak: yopish, tashlash, olish, bito va yakun', () => {
  const make = (w, b, deck = []) => ({
    hands: { w, b }, deck, trump: 's', trumpCard: '6s', table: [], out: [], known: { w: [], b: [] },
    attacker: 'w', turn: 'w', taking: false, limit: Math.min(6, b.length), plies: 0, prev: null, over: null,
  });
  let s = make(['7h', '9c', '9d'], ['9h', '6h', '8s', 'Ac'], ['Kd', 'Qd', 'Jd', 'Td']);
  assert.deepEqual(durak.legal(s), ['7h', '9c', '9d'], 'birinchi yurishda bito yoʻq');
  durak.apply(s, '7h');
  assert.deepEqual(durak.legal(s), ['9h', '8s', 'oldi']);
  durak.apply(s, '9h');
  assert.deepEqual(durak.legal(s), ['9c', '9d', 'bito'], 'faqat stoldagi darajalar');
  durak.apply(s, '9c');
  durak.apply(s, 'oldi');
  assert.deepEqual([s.turn, durak.legal(s)], ['w', ['9d', 'bito']], 'olayotganga yana tashlasa boʻladi');
  durak.apply(s, '9d');
  assert.deepEqual(s.known.b, ['7h', '9h', '9c', '9d']);
  assert.deepEqual([s.attacker, s.turn, s.hands.w.length, s.deck.length], ['w', 'w', 4, 0], 'olgan navbatini yoʻqotadi');

  s = make(['7h'], ['8h', '6c']);
  durak.apply(s, '7h');
  durak.apply(s, '8h');
  assert.deepEqual(s.over, { winner: 'w', reason: 'durak' });
  s = make(['7h'], ['8h']);
  durak.apply(s, '7h');
  durak.apply(s, '8h');
  assert.deepEqual(s.over, { winner: null, reason: 'durang' });
  // himoyachida bitta karta boʻlsa, ikkinchisini tashlab boʻlmaydi
  s = make(['7h', '7c', '8d'], ['8h']);
  durak.apply(s, '7h');
  durak.apply(s, '8h');
  assert.deepEqual(s.over, { winner: 'b', reason: 'durak' });
});

test('domino: zanjir toʻgʻri ulanadi, bozor va baliq', () => {
  const reasons = {};
  for (let i = 0; i < 300; i++) {
    const { g } = playOut('domino', `m${i}`, (x) => pick(x.moves()).id, ({ s }) => {
      for (let k = 1; k < s.chain.length; k++) assert.equal(s.chain[k - 1][1], s.chain[k][0]);
      assert.equal(s.hands.w.length + s.hands.b.length + s.stock.length + s.chain.length, 28);
    });
    const { winner, reason } = g.over();
    reasons[reason] = (reasons[reason] || 0) + 1;
    const p = g.extra('w', true).points;
    if (reason === 'baliq') assert.equal(winner, p.w === p.b ? null : p.w < p.b ? 'w' : 'b');
    else assert.equal(p[winner], 0);
  }
  assert.ok(reasons.toshsiz && reasons.baliq, JSON.stringify(reasons));
  const s = domino.start(domino.ALL.slice());
  assert.equal(domino.legal(s).length, 1, 'eng katta juft bilan boshlanadi');
});

test('dengiz jangi: joylashtirish, otish, choʻktirish', () => {
  for (let i = 0; i < 100; i++) assert.ok(sea.parse(sea.randomLayout()));
  const good = 'p00h20h25h40h43h46h60h62h64h66h';
  assert.ok(sea.parse(good));
  assert.equal(sea.parse(good.replace('20h', '10h')), null, 'tegib turibdi');
  assert.equal(sea.parse(good.replace('00h', '08h')), null, 'chetdan chiqib ketdi');
  const g = rules.create('sea');
  assert.equal(g.play('5'), false);
  assert.ok(g.play(good));
  assert.ok(g.play(good));
  for (const bad of ['100', '-1', '05', '1.5', '', 5, null]) assert.equal(g.play(bad), false);
  assert.ok(g.play('60'));
  assert.deepEqual([g.turn, g.shot.how], ['w', 'choktirdi']);
  assert.equal(g.extra('w').rival.marks[61], 'o', 'atrofi ochiladi');
  assert.equal(g.play('60'), false);
  assert.ok(g.play('0'));
  assert.equal(g.shot.how, 'tegdi');
  assert.ok(g.play('99'));
  assert.equal(g.turn, 'b');
  const { g: end } = playOut('sea', '', (x) => pick(x.moves()).id);
  assert.equal(end.over().reason, 'flot');
});

test('yashirin oʻyinlar: raqibning qoʻli na oʻyinchiga, na robotga koʻrinmaydi', () => {
  for (const kind of ['durak', 'domino']) {
    const { g } = { g: rules.create(kind, 'sir') };
    for (let i = 0; i < 6 && !g.over(); i++) {
      for (const c of ['w', 'b']) {
        const open = new Set([...g.s.known?.[rules.other(c)] || [], g.s.trumpCard]);
        const text = JSON.stringify(g.extra(c));
        for (const card of g.s.hands[rules.other(c)]) if (!open.has(card)) assert.ok(!text.includes(`"${card}"`), `${kind} ${card}`);
        for (const card of (g.s.deck || g.s.stock)) if (!open.has(card)) assert.ok(!text.includes(`"${card}"`));
      }
      const robot = JSON.stringify(g.state());
      for (const card of g.s.hands[rules.other(g.turn)]) if (!(g.s.known?.[rules.other(g.turn)] || []).includes(card) && card !== g.s.trumpCard) assert.ok(!robot.includes(`"${card}"`));
      g.play(g.moves()[0].id);
    }
  }
  const g = rules.create('sea');
  g.play(sea.randomLayout());
  g.play(sea.randomLayout());
  assert.equal(g.extra('w').rival.ships, null);
  assert.ok(!JSON.stringify(g.state()).includes('ships'));
  assert.equal(g.extra('w', true).rival.ships.length, 10);
});

test('besh qator: yutuq chizigʻi', () => {
  const g = rules.create('gomoku');
  for (const id of ['0', '11', '1', '12', '2', '13', '3', '14', '4']) assert.ok(g.play(id));
  assert.deepEqual([g.over(), g.last], [{ winner: 'w', reason: 'besh' }, [0, 1, 2, 3, 4]]);
  assert.equal(g.play('50'), false);
});

function duel(kind, n, strong, weak) {
  let points = 0;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 'w' : 'b';
    const { g } = playOut(kind, `r${i}-${Math.random()}`, (x) => think(kind, x.state(), x.turn === side ? strong : weak));
    const { winner } = g.over();
    if (winner) points += winner === side ? 1 : -1;
  }
  return points;
}

test('robotlar: oʻrta osondan, kuchli oʻrtadan yaxshi oʻynaydi', () => {
  const res = {
    durak: duel('durak', 200, 'medium', 'easy'), domino: duel('domino', 600, 'medium', 'easy'),
    sea: duel('sea', 100, 'medium', 'easy'), gomoku: duel('gomoku', 20, 'medium', 'easy'),
    seaHard: duel('sea', 100, 'hard', 'medium'),
  };
  for (const [k, v] of Object.entries(res)) assert.ok(v > 0, JSON.stringify(res));
  console.log(JSON.stringify(res));
});

test('robot: beshinchini qoʻyadi va toʻrttani toʻsadi', () => {
  const after = (ids) => {
    const g = rules.create('gomoku');
    for (const id of ids) assert.ok(g.play(id));
    return g.state();
  };
  for (const level of ['medium', 'hard']) {
    assert.equal(think('gomoku', after(['0', '30', '1', '45', '2', '60', '3', '99']), level), '4');
    assert.equal(think('gomoku', after(['0', '30', '1', '45', '2', '60', '3']), level), '4');
  }
});
