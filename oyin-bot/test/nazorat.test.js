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

test('bazaning oʻqish va yozish soni javobdan olinadi', async () => {
  const body = '{"results":[{"response":{"result":{"cols":[],"rows":[[{"type":"text","value":"\\"rows_read\\":9"}]],"affected_row_count":1,"rows_read":300,"rows_written":2}}},{"rows_read":5}]}';
  const db2 = http.createServer((req, res) => res.writeHead(200, { 'Content-Type': 'application/json' }).end(body));
  await new Promise((r) => db2.listen(0, r));
  const was = { ...nazorat.sum };
  const res = await nazorat.listen(`http://localhost:${db2.address().port}/`);
  assert.equal(await res.text(), body);
  assert.deepEqual([nazorat.sum.read - was.read, nazorat.sum.write - was.write], [305, 2]);
  db2.close();
});

test('oʻyin holatining faqat oʻzgargani ketadi, telefonda toʻliq yigʻiladi', async () => {
  const { pack } = require('../src/farq');
  const { unpack } = await import(`data:text/javascript,${encodeURIComponent(require('fs').readFileSync(path.join(__dirname, '../public/farq.js'), 'utf8'))}`);
  const ws = { thin: true };
  const list = [
    { t: 'party', g: { id: 'a', seats: [{ n: 1 }], step: 1, moves: ['x'], none: undefined } },
    { t: 'party', g: { id: 'a', seats: [{ n: 1 }], step: 2, moves: [] } },
    { t: 'frame', g: { step: 3, puck: { x: 1 } } },
    { t: 'party', came: 'Ali', g: { id: 'a', seats: [{ n: 2 }], step: 4 } },
    { t: 'frame', g: { step: 5, puck: { x: 1 }, goal: true } },
    { t: 'left' },
  ];
  for (const data of list) {
    const text = pack(ws, data);
    const got = unpack(text);
    const { f, x, ...rest } = got;
    assert.deepEqual(rest, JSON.parse(JSON.stringify(data)));
    if (got.g?.seats) got.g.seats[0].n = 99; // ekran oʻzgartirsa ham keyingisi toʻgʻri
  }
  assert.ok(!pack(ws, { t: 'party', g: { id: 'a', step: 4 } }).includes('"id"'));
  assert.equal(pack({}, list[0]), JSON.stringify(list[0])); // eski sahifa: toʻliq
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
