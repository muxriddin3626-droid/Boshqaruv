const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(os.tmpdir(), `nazorat-${process.pid}.db`);
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const nazorat = require('../src/nazorat');
const { createServer } = require('../src/web');

const calm = { read: 1e6, write: 1000, size: 1e6, out: 1e9, cpu: 0.1, ram: 1e8, busy: 0 };

test('ogohlantirish faqat limitga yaqinlashganda chiqadi', () => {
  assert.deepEqual(nazorat.signs(calm), []);
  const keys = (x) => nazorat.signs({ ...calm, ...x }).map(([k]) => k);
  assert.deepEqual(keys({ read: 260e6 }), ['read:0.5']);
  assert.deepEqual(keys({ write: 9.6e6 }), ['write:0.95']);
  assert.deepEqual(keys({ size: 4.2 * 1024 ** 3 }), ['size:0.8']);
  assert.deepEqual(keys({ out: 21 * 1024 ** 3 }), ['out:20']);
  assert.deepEqual(keys({ busy: 2, cpu: 0.9, ram: 500e6 }), ['cpu', 'ram']);
});

test('server band boʻlsa siqish oʻchadi, boʻshaganda qayta yonadi', () => {
  assert.deepEqual([nazorat.next(false, 0.5), nazorat.next(false, 0.7), nazorat.next(true, 0.4), nazorat.next(true, 0.2)], [false, true, true, false]);
});

test('bir ogohlantirish oyda bir marta, yetib bormasa qayta yuboriladi', async () => {
  await db.ready;
  const got = [];
  let works = false;
  const one = nazorat.create(db, async (t) => (works ? got.push(t) > 0 : false));
  nazorat.sum.read = 420e6;
  const ms = Date.UTC(2027, 0, 5);
  await one.tick(ms);
  works = true;
  await one.tick(ms + 3e5);
  await one.tick(ms + 6e5);
  assert.equal(got.length, 1);
  assert.match(got[0], /Turso/);
  // Bot qayta yondi: hisob saqlangan, takror yozilmaydi.
  nazorat.sum.read = 0;
  await nazorat.create(db, async (t) => got.push(t) > 0).tick(ms + 9e5);
  assert.equal(got.length, 1);
  assert.ok(nazorat.sum.read >= 420e6);
  // Yangi oy 0 dan boshlanadi.
  await one.tick(Date.UTC(2027, 1, 1));
  assert.equal(nazorat.sum.read, 0);
});

test('bazaning oʻqish va yozish soni javobdan olinadi', () => {
  const dir = path.dirname(require.resolve('@libsql/hrana-client'));
  const { StmtResult } = require(path.join(dir, 'shared', 'protobuf_decode.js'));
  const { readProtobufMessage } = require('@libsql/hrana-client/../encoding/protobuf/decode.js'.replace('@libsql/hrana-client/..', dir));
  const was = { ...nazorat.sum };
  // 3-maydon = 1, 6-maydon (oʻqilgan) = 300, 7-maydon (yozilgan) = 2
  const res = readProtobufMessage(Uint8Array.from([0x18, 1, 0x30, 0xac, 0x02, 0x38, 2]), StmtResult);
  assert.equal(res.affectedRowCount, 1);
  assert.deepEqual([nazorat.sum.read - was.read, nazorat.sum.write - was.write], [300, 2]);
});

test('fayl siqib yuboriladi, oʻzgarmagan boʻlsa qayta yuborilmaydi', async () => {
  const server = createServer({ token: '1:T', webhook: () => {}, loadPhoto: () => {}, social: {} });
  await new Promise((r) => server.listen(0, r));
  const get = (url, headers) => new Promise((r) => http.get({ port: server.address().port, path: url, headers, agent: false }, (res) => {
    let n = 0;
    res.on('data', (d) => (n += d.length)).on('end', () => r({ code: res.statusCode, n, h: res.headers }));
  }));
  const plain = await get('/app/style.css', {});
  const small = await get('/app/style.css', { 'accept-encoding': 'gzip, br' });
  assert.equal(small.h['content-encoding'], 'br');
  assert.ok(small.n < plain.n / 3);
  const again = await get('/app/style.css', { 'if-none-match': `W/${small.h.etag}` });
  assert.deepEqual([again.code, again.n], [304, 0]);
  assert.equal((await get('/app/style.css', { 'if-none-match': '"boshqa"' })).code, 200);
  assert.ok(nazorat.sum.out > 0);
  server.close();
});
