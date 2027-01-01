const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'taklif-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
process.env.TURSO_AUTH_TOKEN = '';
process.env.CREATE_PASSWORD = '';
process.env.PRICE = '50000';
process.env.ADMIN_SECRET = 'sinov-paroli-123';
const { server } = require('../src/server');
const db = require('../src/db');
const settings = require('../src/settings');
let base;
const call = async (method, p, body, headers = {}) => {
  const r = await fetch(base + p, { method, headers, body: body && JSON.stringify(body) });
  return { status: r.status, json: await r.json() };
};
before(async () => {
  await db.ready;
  await settings.load();
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

test('kirganlar: bir odam bir marta, noto\'g\'risi olinmaydi, faqat admin ko\'radi', async () => {
  const A = 'a'.repeat(16), B = 'b'.repeat(16), adm = { 'x-admin-secret': 'sinov-paroli-123' };
  const kir = async (id, page) => (await call('POST', '/api/kirish', { id, page })).status;
  for (const [id, p] of [[A, '/'], [A, '/'], [A, 'd:bordo'], [B, 'd:bordo'], [B, 'm:yulduz']]) assert.equal(await kir(id, p), 200);
  for (const [id, p] of [['x', '/'], [A, 'd:__proto__'], [A, 'd:yoqdizayn'], [A, '/admin'], [A, undefined]]) assert.equal(await kir(id, p), 400);
  assert.equal(await kir(A, 't:yoq-taklif'), 404);
  const c = (await call('POST', '/api/t', { groom: 'Ali', bride: 'Vali', date: '2027-05-15', time: '18:00', venue: 'Saroy' })).json;
  await kir(B, `t:${c.slug}`); // to'lanmagan: sanalmaydi
  await call('POST', `/api/admin/${c.slug}/status`, { status: 'paid' }, adm);
  await kir(A, `t:${c.slug}`);
  await db.run('INSERT INTO visits VALUES (?, ?, ?, 1, ?)', ['2020-01-01', '/', 'c'.repeat(16), 1]);
  assert.equal((await call('GET', '/api/admin/kirganlar')).status, 403);
  const k = (await call('GET', '/api/admin/kirganlar', null, adm)).json;
  assert.deepEqual([k.hozir, k.bugun, k.kecha, k.hafta, k.oy, k.jami, k.mehmon], [2, 2, 0, 2, 2, 3, 1]);
  assert.deepEqual([k.kunlar.length, k.kunlar[13].n, k.dizayn[0].n], [14, 2, 2]);
  assert.equal((await call('GET', '/api/admin', null, adm)).json[0].korgan, 1);
  assert.deepEqual(k.yol, { kirdi: 3, namuna: 2, yaratish: 0, yaratdi: 1, chek: 0 });
  // Sinov brauzeri (31-dekabr kechasi) hech qayerda sanalmaydi
  const s = Date.parse('2026-12-31T20:39:50Z');
  await db.run('INSERT INTO visits VALUES (?, ?, ?, 1, ?)', ['2027-01-01', 'm:tilsoz', 'd'.repeat(16), s]);
  const q = (await call('GET', '/api/admin/kirganlar', null, adm)).json;
  assert.deepEqual([q.jami, q.yol.namuna, q.dizayn.some((x) => x.nom === 'Ming tilda sevgi')], [3, 2, false]);
});
