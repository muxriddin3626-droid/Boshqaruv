const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'topish-')), 't.db');
for (const k of ['TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN', 'CREATE_PASSWORD']) process.env[k] = '';
const { server } = require('../src/server');
const db = require('../src/db');

let base;
before(async () => {
  await db.ready;
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

test("so'z topish, rasm va 4 ta yurak qoidalari", () => {
  const T = require('../public/topish.js'), { soz, rasm, yurak4 } = T.OYIN;
  assert.deepEqual(T.harflar("sog‘inch"), ['S', 'O', "G'", 'I', 'N', 'CH']);
  assert.equal(T.harflar('привет'), null);
  let y = soz.qosh([], { s: "choy", m: 'issiq' }, 0);
  assert.equal(soz.navbat(y), 1);
  for (const h of ['CH', 'O', 'Y']) y = soz.qosh(y, h, 1);
  assert.deepEqual(soz.holat(y), { g: 1 });
  y = soz.qosh([], { s: 'non' }, 0);
  for (const h of ['A', 'B', 'D', 'E', 'F', 'G', 'H']) y = soz.qosh(y, h, 1);
  assert.deepEqual(soz.holat(y), { g: 0 });
  assert.equal(typeof soz.qosh([], { s: 'a' }, 0), 'string');
  assert.equal(typeof soz.qosh(soz.qosh([], { s: 'non' }, 0), 'N', 0), 'string');
  for (const [s] of T.SOZLAR) assert.ok(Array.isArray(soz.qosh([], { s }, 0)), s);
  for (const s of T.RASMLAR) assert.ok(Array.isArray(rasm.qosh([], { s }, 0)), s);
  for (const [s, c] of Object.entries(T.CHIZMA)) assert.ok(Array.isArray(rasm.qosh([{ s }], c, 0)), s);
  for (const q of [[{ c: 9, w: 0, p: [1, 1] }], [{ c: 0, w: 0, p: [1] }], [{ c: 0, w: 0, p: [1, 2000] }], [], 'x', [null]]) assert.equal(typeof rasm.qosh([{ s: 'uy' }], q, 0), 'string');
  assert.deepEqual([T.yaqinlik('Ўрдак!', "o'rdak"), T.yaqinlik('quyos', 'quyosh'), T.yaqinlik('oy', 'uy')], [2, 1, 0]);
  const yut = (Y) => yurak4.holat(Y);
  assert.equal(yut([0, 1, 0, 1, 0, 1, 0]).g, 0);
  assert.equal(yut([6, 0, 0, 1, 1, 2, 2, 3]).g, 1);
  assert.equal(yut([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]).g, 0);
  assert.equal(yut([4, 5, 6, 0, 1, 0, 5]), null); // chetdan o'tib ulanmaydi
  assert.equal(typeof yurak4.qosh([0, 0, 0, 0, 0, 0], 0, 0), 'string');
  assert.equal(T.oylaTort([0, 1, 0, 1, 0, 1], 4), 0); // yutishni ko'radi
  assert.equal(T.oylaTort([6, 1, 6, 1, 0, 1], 4), 1); // to'sadi
});

test("so'z va rasm uzoqdan: javob topuvchiga ko'rinmaydi, taxmin serverda tekshiriladi", async () => {
  const post = (u, b, headers) => fetch(base + u, { method: 'POST', headers, body: JSON.stringify(b) });
  const yarat = async (theme) => { const q = await (await post('/api/t', { kind: 'tabrik', theme, groom: 'Madina', from: 'Sardor', text: 'Salom' })).json(); const H = { 'X-Edit-Key': q.key }; return { q, M: (b, s = '') => (b ? post(`/api/t/${q.slug}/oyin${s}`, b) : fetch(`${base}/api/t/${q.slug}/oyin${s}`)), S: (b, s = '') => (b ? post(`/api/t/${q.slug}/oyin${s}`, b, H) : fetch(`${base}/api/t/${q.slug}/oyin${s}`, { headers: H })) }; };
  const A = await yarat('soz');
  assert.equal((await A.S({ partiya: 1, y: { s: 'olma' } })).status, 409); // birinchi bo'lib oluvchi yashiradi
  assert.equal((await A.M({ partiya: 1, y: { s: '12' } })).status, 400);
  assert.equal((await A.M({ partiya: 1, y: { s: 'olma', m: 'meva' } })).status, 200);
  const k = await (await A.S()).text();
  assert.ok(!/olma/i.test(k) && k.includes('meva'));
  assert.equal((await A.M({ partiya: 1, y: 'O' })).status, 409);
  for (const h of ['O', 'L', 'M', 'A']) assert.equal((await A.S({ partiya: 1, y: h })).status, 200);
  const t = await (await A.S()).json();
  assert.deepEqual([t.tugadi, t.bosh.s, t.navbat], [{ g: 1 }, 'OLMA', null]);
  const y2 = await (await A.M({ partiya: 1, yangi: true })).json();
  assert.deepEqual([y2.partiya, y2.navbat, y2.n], [2, 0, 0]);

  const B = await yarat('rasm'), ch = (x) => ({ c: 1, w: 1, p: [x, 10, 20, 30] });
  await B.M({ partiya: 1, y: { s: 'Quyosh' } });
  await Promise.all([1, 2, 3].map((x) => B.M({ partiya: 1, y: [ch(x)] }))); // birga kelgan bo'laklar yo'qolmaydi
  const r = await (await B.S()).json();
  assert.equal(r.n, 4);
  assert.ok(!JSON.stringify(r).includes('uyosh'));
  const q = await (await B.S(null, '?p=1&n=3')).json();
  assert.deepEqual([q.dan, q.y.length], [3, 1]);
  assert.equal((await B.S({ partiya: 1, y: [ch(5)] })).status, 409);
  assert.equal((await (await B.S({ xat: 'quyos' })).json()).yaqin, 1);
  assert.equal((await (await B.M({ xat: 'quyosh' })).json()).tugadi, null); // chizuvchining o'zi yozsa hisob emas
  const z = await (await B.S({ xat: 'Қуёш' })).json();
  assert.deepEqual([z.tugadi, z.bosh.s], [{ g: 1 }, 'quyosh']);
  const C2 = await yarat('yurak4');
  for (const [p, u] of [['M', 3], ['S', 2], ['M', 3], ['S', 2], ['M', 3], ['S', 2], ['M', 3]]) assert.equal((await C2[p]({ partiya: 1, y: u })).status, 200);
  assert.equal((await (await C2.S()).json()).tugadi.g, 0);
});
