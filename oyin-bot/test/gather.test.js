// "Birga oʻynaymiz": kuniga bitta xabar, javob bermaganga toʻxtaydi, stol odamlarni uzoqroq kutadi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const party = require('../src/party');
const gather = require('../src/gather');

const at = (day, time) => Date.parse(`${day}T${time}:00+05:00`);
const got = [];
const say = async (id, ...game) => (got.push([id, ...game]), { message_id: 1 });

test('vaqtida, kuniga bir marta va faqat rozi odamlarga', async () => {
  await db.ready;
  for (const id of [1, 2, 3, 4, 5]) await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(2, { call_off: 1 });
  await db.setUser(3, { gone: 5 });
  await db.setUser(4, { banned: 1 });
  assert.equal(await gather.tick(say, at('2030-01-01', '19:59'), 0), null);
  assert.equal(await gather.tick(say, at('2030-01-01', '20:00'), 0), 2);
  assert.deepEqual(got.map(([id]) => id), [1, 5]);
  assert.equal(await gather.tick(say, at('2030-01-01', '20:05'), 0), null, 'ikkinchi marta yozilmaydi');
  assert.equal(await gather.tick(say, at('2030-01-02', '20:30'), 0), null, 'kechikib yozilmaydi');
});

test('3 marta javobsiz qolganga bormaydi, oʻyin har kuni boshqa', async () => {
  await gather.tick(say, at('2030-01-02', '20:00'), 0);
  await db.setUser(5, { gather_miss: 0 }); // botga yozdi
  await gather.tick(say, at('2030-01-03', '20:00'), 0);
  got.length = 0;
  assert.equal(await gather.tick(say, at('2030-01-04', '20:00'), 0), 1);
  assert.deepEqual(got.map(([id]) => id), [5]);
  const days = [1, 2, 3, 4, 5, 6].map((d) => gather.gameOf(`2030-01-0${d}`));
  assert.equal(new Set(days.map(String)).size, 6);
  for (const [kind, size] of days) assert.ok(party.KINDS[kind].sizes.includes(size), kind);
  assert.equal(gather.now(at('2030-01-04', '20:40')), null);
  assert.deepEqual(gather.now(at('2030-01-04', '20:20')), gather.gameOf('2030-01-04'));
});

test('3 kun kirmaganga bir marta "sizsiz zerikdik", sovgʻasi ham bir marta', async () => {
  const seen = [];
  const tell = async (id, kind, size, more) => (seen.push([id, more]), { message_id: 1 });
  await db.setUser(1, { last_seen: at('2030-02-01', '12:00'), gather_miss: 3 });
  await db.setUser(5, { last_seen: at('2030-02-03', '12:00'), gather_miss: 0, streak: 3, gift_day: '2030-02-03' });
  await gather.tick(tell, at('2030-02-04', '20:00'), 0);
  assert.deepEqual(seen.map(([id, m]) => [id, m.back]), [[1, true], [5, false]]);
  assert.deepEqual(seen[1][1].gift, { days: 3, coins: 50 });
  seen.length = 0;
  await gather.tick(tell, at('2030-02-05', '20:00'), 0);
  assert.deepEqual(seen.map(([id]) => id), [5], 'ikkinchi marta yozilmaydi');
  const { coins } = await db.getUser(1);
  assert.equal(await gather.welcome(1), 50);
  assert.equal(await gather.welcome(1), null);
  assert.equal(await gather.welcome(5), null, 'xabar bormaganga berilmaydi');
  assert.equal((await db.getUser(1)).coins, coins + 50);
});
