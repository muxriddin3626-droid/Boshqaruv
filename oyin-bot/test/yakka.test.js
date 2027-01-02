// Bir kishilik o'yinlar: har bir bosqich yechiladimi, tanga va mushukcha hisobi to'g'rimi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'yakka-')), 'y.db');
const db = require('../src/db');
const sim = require('../public/yakka-sim');
const yakka = require('../src/yakka');

const DAY = 86400000;
const fail = (text) => {
  throw new Error(text);
};
const api = yakka.methods(fail);
// Brauzer moduli: loyiha CommonJS bo'lgani uchun matnidan o'qiladi.
const page = (name) => import(`data:text/javascript;base64,${fs.readFileSync(path.join(__dirname, '../public', name)).toString('base64')}`);
let last = 100;
async function person(coins = 0) {
  const id = ++last;
  await db.touchUser({ id, first_name: 'Malika' });
  await db.run('UPDATE oyin_users SET coins = ? WHERE id = ?', coins, id);
  return { id };
}
const coins = async (me) => (await db.getUser(me.id)).coins;
const slow = (me) => db.run('UPDATE oyin_solo SET updated = 0 WHERE user_id = ?', me.id);

test.before(() => db.ready);

test('rangli suvlar: har bosqich yechiladi va har rangdan 4 tadan', () => {
  for (let n = 1; n <= 60; n++) {
    let t = sim.suvLevel(n);
    const count = {};
    t.flat().forEach((c) => (count[c] = (count[c] || 0) + 1));
    assert.ok(Object.values(count).every((x) => x === sim.CAP), `${n}`);
    for (const [a, b] of sim.suvSolve(t)) t = sim.pour(t, a, b);
    assert.ok(sim.suvDone(t), `${n}-bosqich`);
  }
});

function playUchta(tiles, tray, path) {
  let rest = tiles.slice();
  let hand = tray.slice();
  for (const i of path) {
    const t = tiles[i];
    assert.ok(sim.isFree(rest, t));
    rest = rest.filter((x) => x !== t);
    hand.push(t.k);
    if (hand.filter((k) => k === t.k).length === 3) hand = hand.filter((k) => k !== t.k);
    assert.ok(hand.length < sim.TRAY);
  }
  return !rest.length && !hand.length;
}
test('uchtasini top: har bosqich yechiladi, har turdan 3 ga karrali', () => {
  for (let n = 1; n <= 80; n++) {
    const tiles = sim.uchtaLevel(n);
    const count = {};
    for (const t of tiles) {
      assert.ok(Number.isInteger(t.k) && t.k >= 0 && t.k < 18, `${n}-bosqichda rasmsiz tosh`);
      count[t.k] = (count[t.k] || 0) + 1;
    }
    assert.ok(Object.values(count).every((x) => x % 3 === 0), `${n}`);
    assert.ok(playUchta(tiles, [], tiles.path), `${n}-bosqich`);
  }
});
test('uchtasini top: aralashtirgandan keyin ham yechiladi', () => {
  for (let n = 2; n <= 40; n++) {
    const tiles = sim.uchtaLevel(n);
    const hand = [];
    let rest = tiles.slice();
    for (const i of tiles.path.slice(0, 5)) {
      rest = rest.filter((x) => x !== tiles[i]);
      hand.push(tiles[i].k);
    }
    const tray = hand.filter((k) => hand.filter((x) => x === k).length % 3);
    const mixed = sim.uchtaMix(rest, tray, sim.random(n));
    const all = [...mixed.map((t) => t.k), ...tray].sort().join();
    assert.strictEqual(all, [...rest.map((t) => t.k), ...tray].sort().join(), 'toshlar soni oʻzgarmaydi');
    assert.ok(playUchta(mixed, tray, mixed.path), `${n}`);
  }
});

test('avtobus: har bosqich berilgan tartibda yechiladi', () => {
  for (let n = 1; n <= 60; n++) {
    const l = sim.busLevel(n);
    const g = { w: l.w, h: l.h, cells: l.cells.slice() };
    let [bus, on] = [0, 0];
    const wait = [];
    const load = () => {
      while (bus < l.buses.length && on === sim.SEATS) {
        bus++;
        on = 0;
        for (let i = 0; i < wait.length;) {
          if (wait[i] === l.buses[bus] && on < sim.SEATS) {
            wait.splice(i, 1);
            on++;
          } else i++;
        }
      }
    };
    for (const i of l.order) {
      assert.ok(sim.busPath(g, i), `${n}`);
      const c = g.cells[i];
      g.cells[i] = null;
      if (c === l.buses[bus]) on++;
      else wait.push(c);
      assert.ok(wait.length <= sim.WAIT, `${n}`);
      load();
    }
    assert.strictEqual(bus, l.buses.length, `${n}-bosqich`);
  }
});

test('kosinka: 52 karta, yurish kartani yoʻqotmaydi, 2048 toʻgʻri qoʻshadi', () => {
  for (let n = 1; n <= 20; n++) {
    let g = sim.kosLevel(n);
    const all = (x) => [...x.s, ...x.w, ...x.f.flat(), ...x.t.flat()];
    assert.strictEqual(new Set(all(g)).size, 52);
    for (let i = 0; i < 200; i++) {
      const m = sim.kosHint(g);
      g = m ? sim.kosMove(g, ...m) : sim.kosDraw(g);
      if (!g) break;
      assert.strictEqual(new Set(all(g)).size, 52);
    }
  }
  const at = (list) => list.map((v, i) => (v ? { id: i + 1, v } : null));
  const m = sim.slide(at([2, 2, 2, 2, ...Array(12).fill(0)]), 3);
  assert.deepStrictEqual(m.cells.slice(0, 4).map((c) => c?.v || 0), [4, 4, 0, 0]);
  assert.strictEqual(m.gain, 8);
  assert.strictEqual(sim.slide(at([2, 4, 8, 16, ...Array(12).fill(0)]), 3), null);
});

test('bloklar: toʻlgan qator va ustun birga yoʻqoladi, berilgan shakl sigʻadi', () => {
  const { N } = sim;
  const b = Array(N * N).fill(0);
  for (let i = 0; i < N; i++) b[2 * N + i] = b[i * N + 3] = 1;
  b[2 * N + 3] = 0;
  const one = sim.SHAPES.findIndex((s) => s.length === 1);
  if (one >= 0) {
    const r = sim.blokPut(b, one, 2, 3, 1);
    assert.strictEqual(r.n, 2);
    assert.ok(r.b.every((x) => !x));
  }
  for (let i = 0; i < 200; i++) assert.ok(sim.blokHand(Array(64).fill(0), sim.random(i)).every((p) => sim.blokSpots(Array(64).fill(0), p.s).length));
});

test('rasmlar: 36 ta, hamma rang ishlatilgan', async () => {
  const { PICS, SIDE, cellsOf } = await page('rasmlar.js');
  assert.strictEqual(PICS.length, 36);
  for (const p of PICS) {
    const cells = [...cellsOf(p)];
    assert.strictEqual(cells.length, SIDE * SIDE);
    const colors = p[1].split(' ').length;
    for (let c = 1; c <= colors; c++) assert.ok(cells.includes(c), p[0]);
    assert.ok(Math.max(...cells) <= colors, p[0]);
  }
});

test('bosqich: tanga bir marta, tez yutib boʻlmaydi, kunlik chegara bor', async () => {
  const me = await person();
  let r = await api.yakkawin(me, { kind: 'suv', level: 1 });
  assert.deepStrictEqual(r.got, { level: 2, coins: 5 });
  assert.strictEqual((await api.yakkawin(me, { kind: 'suv', level: 1 })).got, null);
  assert.strictEqual((await api.yakkawin(me, { kind: 'suv', level: 2 })).got, null, 'juda tez');
  await slow(me);
  assert.strictEqual((await api.yakkawin(me, { kind: 'suv', level: 7 })).got, null, 'sakrab boʻlmaydi');
  for (let n = 2; n <= 30; n++) {
    await slow(me);
    r = await api.yakkawin(me, { kind: 'suv', level: n });
    assert.strictEqual(r.got.level, n + 1);
  }
  assert.strictEqual(await coins(me), yakka.DAILY);
  assert.strictEqual(r.games.suv.level, 31);
  await assert.rejects(api.yakkawin(me, { kind: 'son', level: 1 }));
  await assert.rejects(api.yakkawin(me, { kind: 'suv', level: '1' }));
});

test('rasm: bitta rasm uchun bir marta, yordam tanga oladi, rekord saqlanadi', async () => {
  const me = await person(20);
  let r = await api.yakkawin(me, { kind: 'rasm', level: 1, pic: 4 });
  assert.deepStrictEqual(r.games.rasm.done, [4]);
  await slow(me);
  r = await api.yakkawin(me, { kind: 'rasm', level: 2, pic: 4 });
  assert.strictEqual(r.got, null);
  await assert.rejects(api.yakkawin(me, { kind: 'rasm', level: 2 }));
  assert.strictEqual((await api.yakkahelp(me)).coins, 10);
  await assert.rejects(api.yakkahelp(me), /yetmadi/);
  assert.strictEqual(await coins(me), 10);
  r = await api.yakkascore(me, { kind: 'blok', points: 500 });
  assert.deepStrictEqual(r.got, { record: true, coins: 5 });
  r = await api.yakkascore(me, { kind: 'blok', points: 400 });
  assert.deepStrictEqual(r.got, { record: false, coins: 0 });
  assert.strictEqual(r.games.blok.best, 500);
  for (const points of [-1, 1.5, '9', 1e9]) await assert.rejects(api.yakkascore(me, { kind: 'son', points }));
});

test('mushukcha: ochiqadi, boqiladi, uxlaydi, kiyinadi va oʻlmaydi', async () => {
  const me = await person(100);
  assert.strictEqual((await api.cat(me)).cat, null);
  await assert.rejects(api.catact(me, { act: 'feed' }));
  await assert.rejects(api.catnew(me, { name: '  ', coat: 0 }));
  let r = await api.catnew(me, { name: '<b>Momiq</b>', coat: 2 });
  assert.strictEqual(r.cat.name, 'bMomiq/b');
  for (let i = 0; i < 3; i++) r = await api.catact(me, { act: 'feed' });
  assert.ok(r.cat.needs.food >= 96);
  r = await api.catact(me, { act: 'wash' });
  r = await api.catact(me, { act: 'play' });
  assert.strictEqual(r.got.coins, 0);
  r = await api.catact(me, { act: 'stroke' });
  await api.catact(me, { act: 'sleep' });
  await assert.rejects(api.catact(me, { act: 'feed' }), /uxlayapti/);
  // Bir soat uxlaydi: uyqusi to'ladi.
  const data = JSON.parse((await db.one("SELECT data FROM oyin_solo WHERE user_id = ? AND kind = 'mushuk'", me.id)).data);
  const later = yakka.live(data, Date.now() + 3600000);
  assert.strictEqual(later.rest, 100);
  const old = yakka.live({ ...data, sleep: 0 }, Date.now() + 90 * DAY);
  assert.ok(['food', 'clean', 'joy', 'rest'].every((k) => old[k] > 0));
  await api.catact(me, { act: 'sleep' });
  // Hammasi yaxshi bo'lsa kunlik sovg'a, lekin bir marta.
  await db.run("UPDATE oyin_solo SET data = ? WHERE user_id = ? AND kind = 'mushuk'", JSON.stringify({ ...data, sleep: 0, at: Date.now(), food: 90, clean: 90, joy: 80, rest: 90 }), me.id);
  r = await api.catact(me, { act: 'stroke' });
  assert.strictEqual(r.got.coins, yakka.CARE);
  assert.ok(r.cat.cared);
  r = await api.catact(me, { act: 'stroke' });
  assert.strictEqual(r.got.coins, 0);
  assert.strictEqual(r.coins, 120);
  r = await api.catwear(me, { key: 'bant' });
  assert.strictEqual(r.coins, 60);
  assert.strictEqual(r.cat.wear.head, 'bant');
  r = await api.catwear(me, { key: 'bant' });
  assert.strictEqual(r.cat.wear.head, '');
  assert.strictEqual(r.coins, 60, 'yechish tekin');
  await assert.rejects(api.catwear(me, { key: 'toj' }), /yetmadi/);
  await assert.rejects(api.catwear(me, { key: 'constructor' }));
  assert.strictEqual((await api.yakka(me)).games.mushuk.name, 'bMomiq/b');
});

test('mushukcha kiyimlari doʻkondagi bilan bir xil', async () => {
  const { WEAR } = await page('mushukcha.js');
  assert.deepStrictEqual(Object.keys(WEAR).sort(), Object.entries(yakka.SHOP).filter(([, x]) => x[0] === 'wear').map(([k]) => k).sort());
});
