const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'maktub-'));
process.env.DB_PATH = path.join(dir, 't.db');
process.env.TURSO_DATABASE_URL = '';
process.env.TURSO_AUTH_TOKEN = '';
process.env.CREATE_PASSWORD = '';
const { server } = require('../src/server');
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

test('sevgi va tabriklar: maktub, javob, narx va turi', async () => {
  const Cards = require('../public/cards.js');
  const pub = path.join(__dirname, '..', 'public');
  const js = ['tabrik.js', 'tabrik-och.js', 'tabrik-zarra.js', 'tabrik-jilva.js', 'tabrik-oyin.js'].map((f) => fs.readFileSync(path.join(pub, f), 'utf8')).join('\n');
  const TUNES = require('../public/tunes.js');
  assert.equal(Object.keys(Cards.CARDS).length, 58);
  for (const [id, c] of Object.entries(Cards.CARDS)) {
    for (const x of [`img/tb-${id}-fon.webp`, `img/thumb-tb-${id}.webp`, `music/${c.music}.mp3`]) assert.ok(fs.existsSync(path.join(pub, x)), x);
    assert.ok(Object.hasOwn(TUNES, c.music) && Cards.TURLAR[c.tur], id);
    assert.match(js, new RegExp(`^    ${id}\\(b\\) \\{`, 'm'));
  }
  const M = { kind: 'tabrik', theme: 'qahva', groom: 'Shahlo', from: 'Temur', text: 'Salom' };
  for (const bad of [{ groom: '' }, { text: ' ' }, { theme: 'constructor' }, { theme: 'bordo' }]) assert.equal((await call('POST', '/api/t', { ...M, ...bad })).status, 400);
  const { json: c } = await call('POST', '/api/t', M);
  assert.match(c.slug, /^shahlo-maktub-[0-9a-f]{6}$/);
  const u = `/api/t/${c.slug}`;
  assert.equal((await call('GET', u)).json.musicUrl, '/music/pianino.mp3');
  const page = await call('GET', `/t/${c.slug}`);
  assert.ok(page.text.includes('tabrik.js') && page.text.includes('Shahlo, sizga maktub bor'));
  assert.equal((await call('GET', '/tabrik/namuna')).status, 200);
  assert.equal((await call('GET', '/tabrik')).status, 200);
  assert.equal((await call('GET', '/tabrik.html')).status, 404);
  for (let i = 0; i < 2; i++) assert.equal((await call('POST', `${u}/ochildi`, {})).status, 201);
  assert.equal((await call('POST', `${u}/javob`, { javob: 'soxta' })).status, 400);
  assert.equal((await call('POST', `${u}/javob`, { javob: 'Ha, boraman!', kun: '2027-02-14', vaqt: '18:30', joy: 'Kino 🎬', matn: 'Kutaman' })).status, 201);
  assert.equal((await call('GET', `${u}/rsvp`)).status, 403);
  const l = (await call('GET', `${u}/rsvp`, null, c.key)).json;
  assert.deepEqual(l.map((r) => [r.attend, r.prefs]), [[true, ['Ha, boraman!', '14.02.2027, 18:30', 'Kino 🎬', '«Kutaman»']], [false, []]]); // ochilgani bir marta yoziladi
  // O'yin: savollar tozalanadi, natija yuborganga boradi
  const O = { ...M, theme: 'bilasan', oyin: { savollar: [{ s: 'Kim?', v: ['Sen', 'Men'], t: 1 }, { s: "Noto'g'ri", v: ['bitta'], t: 0 }, { s: 'x', v: ['a', 'b'], t: 5 }, null] } };
  const { json: o } = await call('POST', '/api/t', O);
  const ou = `/api/t/${o.slug}`;
  assert.deepEqual((await call('GET', ou)).json.oyin.savollar, [{ s: 'Kim?', v: ['Sen', 'Men'], t: 1 }]);
  assert.equal((await call('POST', '/api/t', { ...O, oyin: { savollar: [{ s: '', v: [], t: 0 }] } })).status, 400);
  assert.equal((await call('POST', '/api/t', { ...M, theme: 'gildirak', oyin: { sovgalar: ['Gul', ' '] } })).status, 400);
  assert.equal((await call('POST', `${ou}/javob`, { natija: '4 / 5' })).status, 201);
  assert.equal((await call('POST', `${u}/javob`, { natija: 'maktubda natija yo\'q' })).status, 400);
  assert.deepEqual((await call('GET', `${ou}/rsvp`, null, o.key)).json.map((r) => r.prefs), [['🎮 4 / 5']]);
  assert.ok((await call('GET', `/t/${o.slug}`)).text.includes("senga o'yin bor") || (await call('GET', `/t/${o.slug}`)).text.includes('senga o&#39;yin bor'));
  // Arzon maktubni taklifnomaga aylantirib bo'lmaydi
  assert.equal((await call('PUT', u, INV, c.key)).status, 400);
  assert.equal((await call('PUT', u, { ...M, text: 'Yangi' }, c.key)).json.text, 'Yangi');
  const { json: t } = await call('POST', '/api/t', INV);
  assert.equal((await call('PUT', `/api/t/${t.slug}`, M, t.key)).status, 400);
  assert.equal((await call('POST', `/api/t/${t.slug}/javob`, { matn: 'a' })).status, 404);
  process.env.PRICE = '50000';
  try {
    assert.equal((await call('GET', `${u}/order`, null, c.key)).json.price, 10000);
    assert.equal((await call('GET', `/api/t/${t.slug}/order`, null, t.key)).json.price, 50000);
    assert.equal((await call('POST', `${u}/javob`, { matn: 'a' })).status, 402);
    assert.equal((await call('GET', '/api/config')).json.cardPrice, 10000);
  } finally {
    process.env.PRICE = '';
  }
});
