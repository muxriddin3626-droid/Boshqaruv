const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 'p.db');
process.env.TURSO_DATABASE_URL = '';
process.env.PARTY_TURN_MS = '60';
const db = require('../src/db');
const party = require('../src/party');
const robot = require('../src/robot');
const ring = require('../src/ring');
const { ALL } = require('../src/durak');
const { shuffle } = require('../src/dice');

test.before(async () => {
  await db.ready;
  await robot.init();
});
const total = (s) => s.hands.flat().length + s.deck.length + s.out + s.table.flatMap((p) => [p.a, p.b]).filter(Boolean).length;

test('3-4 kishi: 36 karta saqlanadi, navbat va yakun toʻgʻri', () => {
  let durak = 0;
  for (let i = 0; i < 3000; i++) {
    const n = 2 + (i % 3);
    const s = ring.start(shuffle(`x${i}`, ALL), n);
    while (!s.over) {
      const legal = ring.legal(s);
      assert.ok(legal.length, 'yurish doim bor');
      assert.ok(!s.places.includes(s.turn), 'chiqqan odam yurmaydi');
      assert.notEqual(s.attacker, s.defender);
      assert.ok(s.table.length <= s.limit);
      if (s.turn !== s.defender) assert.ok(s.taking || s.table.every((p) => p.b));
      ring.apply(s, i % 2 ? legal[Math.floor(Math.random() * legal.length)] : ring.policy(s));
      assert.equal(total(s), 36);
    }
    if (s.over.loser !== null) {
      durak++;
      assert.equal(s.places.length, n - 1);
      assert.ok(!s.places.includes(s.over.loser));
    }
  }
  assert.ok(durak > 2700, `durak qolgan oʻyinlar: ${durak}`);
});

test('olgan odam navbatni oʻtkazadi, hamma tashlay oladi', () => {
  const s = ring.start(shuffle('navbat', ALL), 4);
  Object.assign(s, { trump: 's', attacker: 0, defender: 1, turn: 0, limit: 6, table: [], passed: [] });
  s.hands = [['6h', '9d', 'Td', 'Jd', 'Qd', 'Kd'], ['7h', '8c', '9c', 'Tc', 'Jc', 'Qc'], ['7d', '8d', 'Ac', 'Kc', 'Ad', '6c'], ['7c', '9h', 'Th', 'Jh', 'Qh', 'Kh']];
  ring.apply(s, '6h');
  assert.equal(s.turn, 1);
  ring.apply(s, '7h'); // yopdi: 0 da 6/7 yo'q, 2 da bor
  assert.equal(s.turn, 2);
  assert.deepEqual(ring.legal(s), ['7d', '6c', 'bito']);
  ring.apply(s, '7d');
  ring.apply(s, 'oldi');
  assert.equal(s.turn, 2, 'olayotganda ham tashlasa boʻladi');
  ring.apply(s, 'bito');
  assert.equal(s.turn, 3);
  ring.apply(s, '7c');
  // 2 yana tashlashi mumkin (6c)
  assert.equal(s.turn, 2);
  ring.apply(s, 'bito');
  assert.equal(s.hands[1].length, 5 + 4);
  assert.equal(s.attacker, 2, 'olgan odam oʻtkazib yuboradi');
  assert.equal(s.defender, 3);
});

test('ikki marta kechikkan odam stoldan chiqariladi, oʻrniga kompyuter yurmaydi', async () => {
  for (const id of [21, 22, 23]) await db.touchUser({ id, first_name: `U${id}` });
  const { table: t } = await party.create(21, 'rang', 3);
  await party.join(22, t.id);
  await party.join(23, t.id);
  const [warned, out] = [[], []];
  party.events.on('late', (x, i) => x === t && warned.push(t.seats[i]));
  party.events.on('idle', (x, id) => x === t && out.push(id));
  const lazy = t.seats[t.engine.turn];
  for (let k = 0; k < 600 && !out.length; k++) {
    const i = t.engine.turn;
    if (t.seats[i] !== lazy) party.move(t, i, party.KINDS.rang.policy(t.engine, i));
    await new Promise((r) => setTimeout(r, 3));
  }
  assert.deepEqual([warned, out, party.activeOf(lazy)], [[lazy], [lazy], null]);
  assert.ok(t.status === 'done' || (t.status === 'active' && t.engine.gone.length === 1), 'qolganlar davom etadi');
  for (const id of [21, 22, 23]) await party.leave(id);
  // Ikkalasi ham oʻynamasa, hech kim yutmaydi.
  const { table: b } = await party.create(21, 'bilimdon', 2);
  await party.join(22, b.id);
  for (let k = 0; k < 300 && b.status === 'active'; k++) await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual([b.status, b.win, party.activeOf(21), party.activeOf(22)], ['cancelled', undefined, null, null]);
});

test('stol: joy olish, doʻstlar stoli, bloklangan bilan tushmaydi, robot bilan toʻldirish', async () => {
  for (let id = 1; id <= 9; id++) await db.touchUser({ id, first_name: `U${id}` });
  const a = await party.find(1, 'durak', 3);
  assert.equal(a.state, 'ok');
  assert.equal((await party.find(1, 'durak', 3)).state, 'seated');
  assert.equal((await party.find(2, 'durak', 4)).table === a.table, false, 'boshqa oʻlcham');
  await party.leave(2);
  assert.equal(party.activeOf(2), null);
  await db.block(1, 5);
  assert.notEqual((await party.find(5, 'durak', 3)).table, a.table);
  await party.leave(5);
  await Promise.all([party.find(2, 'durak', 3), party.find(3, 'durak', 3), party.find(4, 'durak', 3)]);
  assert.equal(a.table.status, 'active');
  assert.deepEqual([...a.table.seats].sort(), [1, 2, 3], 'bir vaqtda kelganda ham ortiqcha odam sigʻmaydi');
  assert.notEqual(party.activeOf(4), a.table);
  await party.leave(4);

  const mine = (await party.create(6, 'durak', 4)).table;
  assert.notEqual((await party.find(7, 'durak', 4)).table, mine, 'doʻstlar stoli ochiq qidiruvda chiqmaydi');
  await party.leave(7);
  assert.equal((await party.join(7, mine.id)).table, mine);
  assert.equal((await party.join(8, 'yoq')).state, 'gone');
  await party.fill(mine);
  assert.equal(mine.status, 'active');
  assert.equal(mine.seats.filter((id) => id < 0).length, 2);

  // boshqalarning kartasi hech qachon yuborilmaydi
  const v = party.view(mine, 0);
  const open = JSON.stringify({ ...v, hand: null, moves: null });
  const hidden = mine.engine.hands.flat().filter((c) => c !== mine.engine.trumpCard);
  assert.ok(hidden.every((c) => !open.includes(`"${c}"`)));

  // begona yurish o'tmaydi
  const i = mine.engine.turn;
  assert.equal(party.move(mine, (i + 1) % 4, mine.engine.hands[(i + 1) % 4][0]), false);
  assert.equal(party.move(mine, i, 'zzz'), false);
  await party.leave(6);
  await party.leave(7);
  assert.equal(party.get(mine.id), undefined, 'odam qolmasa stol yopiladi');
});

test('yakun: mukofot, chiqib ketganga berilmaydi', async () => {
  const t = party.activeOf(1);
  const quit = 3;
  await party.leave(quit);
  const ended = new Promise((r) => party.events.once('end', r));
  while (t.status === 'active') party.move(t, t.engine.turn, ring.legal(t.engine)[0]) || assert.fail('yurish oʻtmadi');
  await ended;
  // +100 - yangi odamning birinchi oʻyini uchun (src/starter.js)
  const coins = Object.fromEntries(await Promise.all([1, 2].map(async (id) => [id, (await db.getUser(id)).coins])));
  for (const id of [1, 2]) assert.ok([25, 12, 3].includes(coins[id] - 100), `${id}: ${coins[id]}`);
  assert.equal(party.activeOf(1), null);
  assert.ok(party.view(t, 0).seats.every((x) => Array.isArray(x.hand)), 'oxirida hammasi ochiladi');
  assert.equal((await db.one('SELECT status FROM oyin_parties WHERE id = ?', t.id)).status, 'done');
});

test('hamma davra oʻyinlari: sir saqlanadi, saqlangan yurishlardan tiklanadi, mukofot beriladi', async () => {
  let id = 100;
  for (const [kind, rules] of Object.entries(party.KINDS)) {
    for (const size of rules.sizes) {
      const users = Array.from({ length: Math.min(size, 3) }, () => ++id);
      for (const u of users) await db.touchUser({ id: u, first_name: `U${u}` });
      const { table: t } = await party.create(users[0], kind, size);
      for (const u of users.slice(1)) await party.join(u, t.id);
      if (t.status === 'open') await party.fill(t);
      assert.equal(t.status, 'active');
      const ended = new Promise((r) => party.events.on('end', (x) => x === t && r()));
      for (let k = 0; t.status === 'active' && k < 4000; k++) {
        const s = t.engine;
        const wait = rules.waiting(s);
        for (let me = 0; me < size; me++) {
          const v = party.view(t, me);
          if (!wait.includes(me)) assert.deepEqual([v.moves, v.mine], [[], false], `${kind}: navbatsizga yurish yuborilmaydi`);
          if (s.hands && kind === 'durak') {
            const open = JSON.stringify({ ...v, hand: 0, moves: 0, prev: 0 }); // prev - hamma koʻrgan, olingan kartalar
            assert.ok(s.hands.every((h, i) => i === me || h.every((c) => c === s.trumpCard || !open.includes(`"${c}"`))));
          }
          for (const secret of ['qs', 'roles', 'hands', 'acts', 'checks', 'healed', 'answers', 'sets', 'truths', 'dares', 'key']) assert.ok(!(secret in v), `${kind}: ${secret}`);
        }
        if (k === 25) {
          await t.saving;
          const row = await db.one('SELECT * FROM oyin_parties WHERE id = ?', t.id);
          const again = rules.start(t.id, size);
          for (const m of row.moves.split(' ').filter(Boolean)) rules.apply(again, Number(m.slice(0, m.indexOf(':'))), m.slice(m.indexOf(':') + 1));
          if (rules.live) assert.equal(row.moves, '', `${kind}: jonli oʻyin qadamlari bazaga yozilmaydi`);
          else assert.equal(rules.step(again), rules.step(t.engine), `${kind}: bazadan tiklanadi`);
        }
        const i = wait[k % (wait.length || 1)];
        // Jonli o'yin minglab qadam: boshini stolning o'zi yurgizadi, qolgani tezlatiladi.
        if (rules.live && k > 60) for (let n = 0; n < 20 && !s.over; n++) rules.apply(s, -1, 'davom');
        if (i === undefined || !party.move(t, i, rules.policy(s, i))) await new Promise((r) => setTimeout(r, 1));
      }
      await ended;
      assert.equal(t.status, 'done');
      const real = users.filter((u) => !t.auto.has(party.seatOf(t, u)));
      for (const u of real) assert.ok((await db.getUser(u)).coins > 0, `${kind} ${size}: mukofot`);
    }
  }
});

test('rasm: faqat chizuvchi chizadi, kompyuter oʻzi chizadi, begonalar stoli 18+', async () => {
  for (const id of [501, 502, 503, 504]) await db.touchUser({ id, first_name: `R${id}` });
  assert.equal((await party.find(501, 'krokodil', 3)).state, 'adult');
  await db.setUser(502, { ...db.ageFields(20) });
  const open = await party.find(502, 'krokodil', 3);
  assert.equal(open.state, 'ok');
  await party.leave(502);
  const t = (await party.create(501, 'krokodil', 3)).table;
  await party.join(503, t.id);
  const got = [];
  party.events.on('ink', (x, i, op) => x === t && got.push([i, op]));
  await party.fill(t);
  const human = [501, 503].map((id) => party.seatOf(t, id));
  let robot = false;
  let person = false;
  const wait = () => new Promise((r) => setTimeout(r, 1));
  for (let k = 0; t.status === 'active' && k < 4000; k++) {
    const { phase, drawer } = t.engine;
    if (phase === 'draw' && human.includes(drawer) && !person) {
      assert.deepEqual(t.ink, []);
      const other = (drawer + 1) % 3;
      assert.equal(party.draw(t, other, ['+', 1, 1, 5, 5]), false);
      for (const bad of [null, ['+', 9, 1, 5, 5], ['+', 1, 1, 5], ['+', 1, 1, 5, 2000], ['+', 1, 1, 5.5, 2], ['?'], ['.', 5]]) assert.equal(party.draw(t, drawer, bad), false, JSON.stringify(bad));
      assert.ok(party.draw(t, drawer, ['+', 1, 1, 5, 5]) && party.draw(t, drawer, ['.', 9, 9]));
      assert.deepEqual(t.ink, [[1, 1, 5, 5, 9, 9]]);
      assert.ok(party.draw(t, drawer, ['u']));
      assert.deepEqual(t.ink, []);
      person = true;
    }
    if (phase === 'draw' && !human.includes(drawer) && t.ink.length) robot = true;
    await wait();
  }
  assert.ok(robot && person, 'ikkalasi ham chizdi');
  assert.ok(got.some(([, op]) => op[0] === 'x'));
});

test('kech kelgan odam robotning joyiga oʻtiradi: ochguncha kompyuter yuradi, begona stolga va odam joyiga oʻtmaydi', async () => {
  for (const id of [601, 602, 603, 604]) await db.touchUser({ id, first_name: `K${id}` });
  const { table: t } = await party.find(601, 'xokkey', 2);
  assert.equal((await party.replace(602, t.id)).state, 'gone', 'hali boshlanmagan stolga oddiy yoʻl bilan kiradi');
  await party.fill(t);
  party.back(t, party.seatOf(t, 601));
  const joined = [];
  party.events.on('joined', (x, i, reset) => joined.push([x, i, reset]));
  t.engine.score = [6, 1];
  await db.block(603, 601);
  assert.equal((await party.replace(603, t.id)).state, 'gone', 'bloklaganlar uchrashmaydi');
  const r = await party.replace(602, t.id);
  assert.equal(r.state, 'ok');
  const i = party.seatOf(t, 602);
  assert.equal(t.users[i].name, 'K602');
  assert.equal(party.activeOf(602), t);
  await new Promise((done) => setTimeout(done, 30));
  assert.ok(t.engine.bots.includes(i), 'ochguncha kompyuter yuradi');
  assert.equal(joined.length, 0);
  party.back(t, i);
  assert.deepEqual(joined, [[t, i, true]]);
  assert.deepEqual([t.engine.score, t.moves], [[0, 0], ['@1']], 'odam bilan 0 dan');
  await new Promise((done) => setTimeout(done, 30));
  assert.ok(!t.engine.bots.includes(i), 'endi oʻzi yuradi');
  party.back(t, i);
  assert.equal(joined.length, 1, 'qayta ochsa xabar takrorlanmaydi');
  assert.equal((await party.replace(604, t.id)).state, 'gone', 'odamning joyi olinmaydi');
  await party.leave(602);
  await party.leave(601);
  // Doʻstlar stoliga (yopiq) ham kirilmaydi.
  const { table: shut } = await party.create(601, 'xokkey', 2);
  await party.fill(shut);
  assert.equal((await party.replace(602, shut.id)).state, 'gone');
  await party.leave(601);
});

test('robotdan odamga: kartalar qayta tarqatiladi, restartdan keyin ham saqlanadi; ikki odam oʻynayotgan stol buzilmaydi', async () => {
  for (const id of [611, 612, 613]) await db.touchUser({ id, first_name: `Q${id}` });
  const { table: t } = await party.find(611, 'durak', 4);
  await party.fill(t);
  const hands = JSON.stringify(t.engine.hands);
  party.back(t, party.seatOf(t, 611));
  assert.equal((await party.replace(612, t.id)).state, 'ok');
  party.back(t, party.seatOf(t, 612));
  assert.equal(t.round, 1);
  assert.notEqual(JSON.stringify(t.engine.hands), hands, 'raqib kartasi oldindan maʼlum boʻlmasin');
  await new Promise((done) => setTimeout(done, 5));
  await t.saving;
  const state = JSON.stringify(t.engine);
  const { moves } = await db.one('SELECT moves FROM oyin_parties WHERE id = ?', t.id);
  assert.equal(moves, t.moves.join(' '));
  await party.restore();
  assert.equal(JSON.stringify(party.get(t.id).engine), state, 'restartdan keyin oʻsha holat');
  const now = party.get(t.id);
  assert.equal((await party.replace(613, t.id)).state, 'ok');
  party.back(now, party.seatOf(now, 613));
  assert.equal(now.round, 1, 'ikki odam oʻynayotgan edi: davom etadi');
  for (const id of [611, 612, 613]) await party.leave(id);
});
