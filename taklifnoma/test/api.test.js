const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'taklif-'));
process.env.DB_PATH = path.join(dir, 't.db');
process.env.TURSO_DATABASE_URL = '';
process.env.TURSO_AUTH_TOKEN = '';
process.env.CREATE_PASSWORD = '';
const { server, slugPart } = require('../src/server');
const db = require('../src/db');

let base;
const call = async (method, p, body, key) => {
  const r = await fetch(base + p, { method, headers: key ? { 'x-edit-key': key } : {}, body: body && JSON.stringify(body) });
  const t = await r.text();
  let json;
  try { json = JSON.parse(t); } catch {}
  return { status: r.status, json, text: t, headers: r.headers };
};
const INV = { groom: "O'tkir", bride: 'Мадина', date: '2027-05-15', time: '18:00', venue: 'Saroy', prefs: ['Choy', 'Qahva'], mapUrl: 'javascript:alert(1)' };

before(async () => {
  await db.ready;
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

test('slug lotin va kirill ismlardan tuziladi', () => {
  assert.equal(slugPart("G'ayrat"), 'gayrat');
  assert.equal(slugPart('Шаҳзод'), 'shahzod');
  assert.equal(slugPart('💍'), 'toy');
});

test('yaratish, tahrirlash va kalit', async () => {
  const c = await call('POST', '/api/t', INV);
  assert.equal(c.status, 201);
  assert.match(c.json.slug, /^otkir-madina-[0-9a-f]{6}$/);
  const u = `/api/t/${c.json.slug}`;
  const g = await call('GET', u);
  assert.equal(g.json.mapUrl, '');
  assert.ok(!g.text.includes(c.json.key) && !('key_hash' in g.json));
  for (const k of [undefined, 'boshqa']) assert.equal((await call('PUT', u, INV, k)).status, 403);
  const e = await call('PUT', u, { ...INV, venue: 'Yangi', photo: 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a0000000000', 'hex').toString('base64') }, c.json.key);
  assert.equal(e.json.venue, 'Yangi');
  assert.equal((await call('GET', e.json.photo)).headers.get('content-type'), 'image/png');
  assert.equal((await call('PUT', u, { ...INV, photo: 'data:image/png;base64,PHNjcmlwdD5hbGVydDwvc2NyaXB0Pg==' }, c.json.key)).status, 400);
  assert.equal((await call('PUT', u, INV, c.json.key)).json.photo, e.json.photo.replace(/v=\d+/, (await call('GET', u)).json.photo.match(/v=\d+/)[0]));
  assert.equal((await call('PUT', u, { ...INV, photo: null }, c.json.key)).json.photo, '');
});

test('anketa faqat egasiga, tilaklar hammaga ko\'rinadi', async () => {
  const { json: c } = await call('POST', '/api/t', INV);
  const u = `/api/t/${c.slug}`;
  assert.equal((await call('POST', `${u}/rsvp`, { name: 'Ali', phone: '+99890', attend: true, prefs: ['Choy', 'Soxta'] })).status, 201);
  assert.equal((await call('POST', `${u}/rsvp`, { name: 'Ali' })).status, 400);
  assert.equal((await call('GET', `${u}/rsvp`)).status, 403);
  const l = await call('GET', `${u}/rsvp`, null, c.key);
  assert.deepEqual([l.json.length, l.json[0].name, l.json[0].attend, l.json[0].prefs], [1, 'Ali', true, ['Choy']]);
  assert.equal((await call('POST', `${u}/wishes`, { name: 'Vali', text: 'Baxtli bo\'ling' })).status, 201);
  const w = await call('GET', `${u}/wishes`);
  assert.equal(w.json[0].text, "Baxtli bo'ling");
  assert.equal((await call('DELETE', `${u}/wishes/${w.json[0].id}`)).status, 403);
  await call('DELETE', `${u}/wishes/${w.json[0].id}`, null, c.key);
  assert.equal((await call('GET', `${u}/wishes`)).json.length, 0);
});

test('noto\'g\'ri so\'rovlar', async () => {
  for (const bad of [{ groom: '' }, { date: '2027-02-31' }, { time: '25:00' }, { venue: '' }]) assert.equal((await call('POST', '/api/t', { ...INV, ...bad })).status, 400);
  assert.equal((await call('POST', '/api/t/yoq/wishes', { name: 'a', text: 'b' })).status, 404);
  assert.equal((await call('GET', '/..%2fsrc%2fserver.js')).status, 404);
  assert.equal((await call('GET', '/%E0%A4%A')).status, 400);
  assert.equal((await call('GET', '/t/yoq')).status, 404);
});

test('sahifa sarlavhasida HTML ekranlanadi', async () => {
  const { json: c } = await call('POST', '/api/t', { ...INV, groom: '<img src=x>' });
  const p = await call('GET', `/t/${c.slug}`);
  assert.equal(p.status, 200);
  assert.ok(!p.text.includes('<img src=x>'));
});

test('parol qo\'yilsa, usiz yaratib bo\'lmaydi', async () => {
  process.env.CREATE_PASSWORD = 'sir';
  assert.equal((await call('POST', '/api/t', INV)).status, 403);
  assert.equal((await call('POST', '/api/t', { ...INV, password: 'sir' })).status, 201);
  process.env.CREATE_PASSWORD = '';
});
