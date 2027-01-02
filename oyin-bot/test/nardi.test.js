const test = require('node:test');
const assert = require('node:assert');
const nardi = require('../src/nardi');
const rules = require('../src/rules');
const { makeDice } = require('../src/dice');
const { think } = require('../src/brain');

// me/opp: { xona: soni } - har biri o'z yo'li bo'yicha
function pos(me, opp, roll, off = {}) {
  const arr = (o) => Array.from({ length: 24 }, (_, i) => o[i] || 0);
  return nardi.withRoll({ ...nardi.start(), w: arr(me), b: arr(opp), off: { w: 0, b: 0, ...off } }, 'w', roll);
}
const ids = (s) => nardi.legal(s).map((m) => `${m.p}/${m.d}`).sort();

test('nardi: boshdan bitta tosh, birinchi 6-6 da ikkita', () => {
  let s = nardi.withRoll(nardi.start(), 'w', [5, 3]);
  assert.deepEqual(ids(s), ['0/3', '0/5']);
  s = nardi.apply(s, { p: 0, d: 5 });
  assert.deepEqual(ids(s), ['5/3']);

  s = nardi.apply(nardi.withRoll(nardi.start(), 'w', [6, 6]), { p: 0, d: 6 });
  assert.deepEqual(ids(s), ['0/6']); // 12-xona raqibning boshi - band
  s = nardi.apply(s, { p: 0, d: 6 });
  assert.deepEqual(ids(s), []);
});

test('nardi: ikkala zarni oʻynash shart, boʻlmasa kattasini', () => {
  // 2/6 dan keyin 1 ni o'ynab bo'lmaydi (6 va 9-xonalar band), demak 2/6 taqiqlanadi
  assert.deepEqual(ids(pos({ 2: 1, 5: 1 }, { 21: 1, 18: 1, 0: 13 }, [1, 6])), ['2/1', '5/6']);
  // har biri alohida mumkin, ikkalasi birga yo'q (9 band) -> faqat kattasi
  assert.deepEqual(ids(pos({ 2: 1 }, { 21: 1, 0: 14 }, [1, 6])), ['2/6']);
});

test('nardi: uydan chiqarish qoidasi', () => {
  assert.deepEqual(ids(pos({ 17: 1, 20: 14 }, { 5: 15 }, [6, 4])).includes('20/4'), false);
  assert.deepEqual(ids(pos({ 20: 2, 22: 2 }, { 5: 15 }, [6, 5], { w: 11 })), ['20/5', '20/6']);
  assert.ok(!ids(pos({ 19: 1, 22: 2 }, { 5: 15 }, [3, 3], { w: 12 })).includes('22/3'));
});

test('nardi: oldida raqib boʻlmasa oltita toʻsiq mumkin emas', () => {
  const five = { 0: 5, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 }; // 1-xona olsa, olti ketma-ket
  assert.ok(!ids(pos(five, { 0: 15 }, [1, 1])).includes('0/1'));
  assert.ok(ids(pos(five, { 0: 14, 20: 1 }, [1, 1])).includes('0/1'));
  assert.ok(ids(pos(five, { 0: 14 }, [1, 1], { b: 1 })).includes('0/1'));
});

test('nardi: zarlar teng taqsimlangan va takrorlanadi', () => {
  const roll = makeDice('a');
  const count = Array(7).fill(0);
  for (let i = 0; i < 6000; i++) for (const d of roll(i)) count[d]++;
  for (let d = 1; d <= 6; d++) assert.ok(count[d] > 1800 && count[d] < 2200, String(count));
  assert.deepEqual(makeDice('a')(7), roll(7));
  assert.notDeepEqual([0, 1, 2, 3, 4, 5].map(makeDice('b')), [0, 1, 2, 3, 4, 5].map(roll));
});

test('nardi: tasodifiy oʻyinlar tugaydi, toshlar soni saqlanadi, yurishlar boʻyicha tiklanadi', () => {
  for (let i = 0; i < 40; i++) {
    const g = rules.create('nardi', `t${i}`);
    const log = [];
    while (!g.over()) {
      const ms = g.moves();
      assert.ok(ms.length);
      const { id } = ms[Math.floor(Math.random() * ms.length)];
      assert.ok(g.play(id));
      log.push(id);
      const { w, b, off } = g.state();
      assert.equal(w.reduce((x, y) => x + y) + off.w, 15);
      assert.equal(b.reduce((x, y) => x + y) + off.b, 15);
      assert.ok(w.every((n, p) => !n || !b[nardi.across(p)]), 'bir xonada ikki rang');
      assert.ok(log.length < 1000);
    }
    const again = rules.create('nardi', `t${i}`);
    for (const id of log) assert.ok(again.play(id));
    assert.deepEqual(again.over(), g.over());
  }
});

test('nardi: robot oʻrta darajada osondan kuchli', () => {
  let wins = 0;
  const N = 30;
  for (let i = 0; i < N; i++) {
    const g = rules.create('nardi', `m${i}`);
    const medium = i % 2 ? 'w' : 'b';
    while (!g.over()) assert.ok(g.play(think('nardi', g.state(), g.turn === medium ? 'medium' : 'easy')));
    if (g.over().winner === medium) wins++;
  }
  assert.ok(wins >= N * 0.6, `${wins}/${N}`);
});
