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
const { server, slugPart, configError } = require('../src/server');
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
  assert.equal(e.json.photoCut, true); // shaffof surat: odam dalaga qo'yiladi
  assert.equal((await call('PUT', u, { ...INV, photo: 'data:image/png;base64,PHNjcmlwdD5hbGVydDwvc2NyaXB0Pg==' }, c.json.key)).status, 400);
  assert.equal((await call('PUT', u, INV, c.json.key)).json.photo, e.json.photo.replace(/v=\d+/, (await call('GET', u)).json.photo.match(/v=\d+/)[0]));
  assert.equal((await call('PUT', u, { ...INV, photo: null }, c.json.key)).json.photo, '');
});

test('anketa faqat egasiga, tilaklar hammaga ko\'rinadi', async () => {
  const { json: c } = await call('POST', '/api/t', INV);
  const u = `/api/t/${c.slug}`;
  assert.equal((await call('POST', `${u}/rsvp`, { name: 'Ali', phone: '+99890', attend: true, guests: 99, prefs: ['Choy', 'Soxta'] })).status, 201);
  assert.equal((await call('POST', `${u}/rsvp`, { name: 'Ali' })).status, 400);
  assert.equal((await call('GET', `${u}/rsvp`)).status, 403);
  const l = await call('GET', `${u}/rsvp`, null, c.key);
  assert.deepEqual([l.json.length, l.json[0].name, l.json[0].attend, l.json[0].guests, l.json[0].prefs], [1, 'Ali', true, 5, ['Choy']]);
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

test("tug'ilgan kun: bitta ism va yosh", async () => {
  const B = { ...INV, theme: 'kosmos', groom: 'Amir', bride: 'Ortiqcha', age: '7' };
  const c = await call('POST', '/api/t', B);
  assert.match(c.json.slug, /^amir-tugilgan-[0-9a-f]{6}$/);
  const d = (await call('GET', `/api/t/${c.json.slug}`)).json;
  assert.deepEqual([d.groom, d.bride, d.age], ['Amir', '', 7]);
  const page = (await call('GET', `/t/${c.json.slug}`)).text;
  assert.ok(page.includes('<title>Amir — tug&#39;ilgan kunga taklifnoma') && !/\{\{|nikoh/.test(page.split('<body')[0]));
  for (const [age, want] of [['<b>', ''], [0, ''], [500, ''], [50, 50]]) assert.equal((await call('PUT', `/api/t/${c.json.slug}`, { ...B, age }, c.json.key)).json.age, want);
  assert.equal((await call('PUT', `/api/t/${c.json.slug}`, { ...B, theme: 'beshik' }, c.json.key)).json.age, ''); // chaqaloqda yosh yo'q
  assert.equal((await call('POST', '/api/t', { ...B, groom: '' })).status, 400);
  assert.equal((await call('POST', '/api/t', { ...INV, bride: '' })).status, 400); // nikohda ikki ism shart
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

test("savdo: to'lovsiz faol emas, chek va admin tasdig'i", async () => {
  process.env.ADMIN_SECRET = 'qisqa';
  assert.match((await call('GET', '/api/admin')).json.error, /ADMIN_SECRET/);
  Object.assign(process.env, { PRICE: '99000', PAYMENT_CARD: '8600 0000', ADMIN_SECRET: 'juda-uzun-parol' });
  try {
    const { json: c } = await call('POST', '/api/t', { ...INV, theme: 'tun' });
    const u = `/api/t/${c.slug}`;
    assert.equal((await call('GET', u)).status, 402); // havolani bilgan odam ham ocholmaydi
    assert.equal((await call('GET', u, null, 'boshqa')).status, 403);
    const g = await call('GET', u, null, c.key);
    assert.deepEqual([g.json.active, g.json.theme], [false, 'tun']);
    const wish = () => call('POST', `${u}/wishes`, { name: 'a', text: 'b' });
    assert.equal((await wish()).status, 402);
    assert.equal((await call('POST', `${u}/rsvp`, { name: 'a', attend: true })).status, 402);
    const receipt = 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a0000000000', 'hex').toString('base64');
    assert.equal((await call('GET', `${u}/order`)).status, 403);
    assert.equal((await call('POST', `${u}/order`, { contact: '+998', receipt })).status, 403);
    assert.equal((await call('POST', `${u}/order`, { contact: '+998' }, c.key)).status, 400);
    assert.equal((await call('POST', `${u}/order`, { contact: '+998', receipt }, c.key)).json.active, true);
    assert.equal((await wish()).status, 201); // chek yuborilishi bilan ochiladi
    const { json: c2 } = await call('POST', '/api/t', INV);
    assert.equal((await call('POST', `/api/t/${c2.slug}/order`, { contact: 'x', receipt }, c2.key)).status, 409); // birovning cheki
    assert.equal((await call('GET', `/api/t/${c2.slug}`)).status, 402);
    const adm = (p, body, s = process.env.ADMIN_SECRET) => fetch(`${base}/api/admin${p}`, { method: body ? 'POST' : 'GET', headers: { 'x-admin-secret': s }, body: body && JSON.stringify(body) });
    assert.equal((await adm(`/${c.slug}/status`, { status: 'paid' }, c.key)).status, 403);
    assert.equal((await adm(`/${c.slug}/receipt`, null, '')).status, 403);
    const [first] = await (await adm('')).json();
    assert.deepEqual([first.slug, first.status, first.contact], [c.slug, 'pending', '+998']);
    assert.equal((await adm(`/${c.slug}/receipt`)).headers.get('content-type'), 'image/png');
    assert.equal((await adm(`/${c.slug}/status`, { status: 'paid' })).status, 200);
    assert.equal((await wish()).status, 201);
    assert.equal((await call('POST', `${u}/order`, { contact: '+998', receipt }, c.key)).status, 409);
    assert.equal((await adm(`/${c.slug}/status`, { status: 'rejected' })).status, 200);
    assert.equal((await call('GET', u)).status, 402);
    // Karta va narx admin sahifasidan
    const S = { card: '8600123412341234', holder: 'EGA', price: '60 000', contact: '@ega' };
    for (const bad of [{ card: '8600' }, { price: '0' }, { price: 'abc' }, { holder: '' }]) assert.equal((await adm('/settings', { ...S, ...bad })).status, 400);
    assert.equal((await adm('/settings', S)).status, 200);
    process.env.ADMIN_SECRET = ' Пароль@#100% $uzun\n'; // belgilar, kirill va chetidagi bo'sh joy
    assert.equal((await adm('', null, encodeURIComponent('Пароль@#100% $uzun'))).status, 200);
    process.env.ADMIN_SECRET = 'juda-uzun-parol';
    const o = (await call('GET', `${u}/order`, null, c.key)).json;
    assert.deepEqual([o.card, o.holder, o.price, o.active], ['8600 1234 1234 1234', 'EGA', 60000, false]);
    assert.equal((await call('GET', '/api/config')).json.price, 60000);
    assert.equal((await adm('/settings', S, 'x')).status, 403);
    for (let i = 0; i < 7; i++) assert.equal((await adm('', null, 'x')).status, 403);
    assert.equal((await adm('', null, 'x')).status, 429);
  } finally {
    await db.run('DELETE FROM settings');
    require('../src/settings').reset();
    Object.assign(process.env, { PRICE: '', PAYMENT_CARD: '', ADMIN_SECRET: '' });
  }
});

test("narx noto'g'ri bo'lsa server ishga tushmaydi; karta yo'q bo'lsa, chek qabul qilinmaydi", async () => {
  assert.equal(configError(), undefined);
  process.env.PRICE = '99 ming';
  assert.match(configError(), /PRICE/);
  process.env.PRICE = '50000';
  assert.equal(configError(), undefined);
  const { json: c } = await call('POST', '/api/t', INV);
  const receipt = 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a0000000009', 'hex').toString('base64');
  assert.equal((await call('POST', `/api/t/${c.slug}/order`, { contact: 'x', receipt }, c.key)).status, 409);
  process.env.PRICE = '';
});

test('har dizaynning rasmlari va animatsiyasi bor', () => {
  const T = require('../public/themes.js');
  const img = path.join(__dirname, '..', 'public', 'img');
  const fxSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'fx.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'designs.css'), 'utf8');
  assert.equal(Object.keys(T).length, 182);
  for (const [id, t] of Object.entries(T)) {
    for (const f of [`thumb-${id}.webp`, t.seal, t.scene && `scene-${id}.svg`].filter(Boolean)) assert.ok(fs.existsSync(path.join(img, f)), f);
    if (t.sehr) for (const f of (css.match(new RegExp(`sz-${id}-[a-d]\\.webp`, 'g')) || ['yo\'q'])) assert.ok(fs.existsSync(path.join(img, f)), f);
    if (t.och) assert.match(fs.readFileSync(path.join(__dirname, '..', 'public', 'bayram.js'), 'utf8'), new RegExp(`^    ${t.och.split(':')[0]}: \\{`, 'm'), id);
    if (t.wow) for (const f of [`img/wow-${id}-0.webp`, `img/wow-${id}-1.webp`, `video/${id}.mp4`, `video/${id}.webm`]) assert.ok(fs.existsSync(path.join(img, '..', f)), f);
    assert.ok(t.colors.length === 4 && t.fx.colors.length, id);
    assert.match(fxSrc, new RegExp(`^    ${t.fx.kind}: \\{ n:`, 'm'), id);
  }
});

test("o'z qo'shig'i: kalit, huquq, tekshiruv, Range", async () => {
  const MP3 = require('../public/mp3.js');
  const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'music', 'vals.mp3'));
  const list = MP3.frames(src);
  assert.ok(Math.abs(MP3.length(list) - 45) < 1.5);
  const p = MP3.cut(src, list, 10, 20, MP3.MAX_BYTES);
  assert.ok(Math.abs(p.sec - 20) < 0.1);
  assert.ok(Math.abs(MP3.length(MP3.frames(p.bytes)) - 20) < 0.1);
  assert.ok(MP3.cut(src, list, 0, 90, 50000).bytes.length <= 50000);

  const { json: c } = await call('POST', '/api/t', { ...INV, theme: 'atlas', music: 'own' });
  const u = `/api/t/${c.slug}`;
  assert.equal((await call('GET', u)).json.musicUrl, '/music/dutor.mp3'); // hali yuklanmagan
  const put = (body, h) => fetch(`${base}${u}/music`, { method: 'PUT', headers: h, body });
  const ok = { 'x-edit-key': c.key, 'x-music-rights': '1' };
  assert.equal((await put(p.bytes, { 'x-music-rights': '1' })).status, 403);
  assert.equal((await put(p.bytes, { 'x-edit-key': c.key })).status, 400);
  assert.equal((await put(Buffer.from('<html>'.repeat(500)), ok)).status, 400);
  assert.equal((await put(p.bytes, ok)).status, 200);
  const url = (await call('GET', u)).json.musicUrl;
  assert.match(url, /\/music\?v=\d+$/);
  for (const [range, status, len] of [[undefined, 200, p.bytes.length], ['bytes=0-1', 206, 2], ['bytes=100-', 206, p.bytes.length - 100], ['bytes=-10', 206, 10], ['bytes=99999999-', 416, 0]]) {
    const r = await fetch(base + url, { headers: range ? { range } : {} });
    assert.deepEqual([r.status, (await r.arrayBuffer()).byteLength], [status, len], range);
  }
  assert.equal((await call('PUT', u, { ...INV, music: 'none' }, c.key)).json.musicUrl, '');
  assert.equal((await call('PUT', u, { ...INV, music: 'nay' }, c.key)).json.musicUrl, '/music/nay.mp3');
  assert.equal((await call('PUT', u, { ...INV, music: '../x', theme: 'qish' }, c.key)).json.musicUrl, '/music/qish.mp3');
});

test('har kuyning fayli bor', () => {
  const tunes = Object.keys(require('../public/tunes.js'));
  for (const t of tunes) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'music', `${t}.mp3`)), t);
  for (const [id, t] of Object.entries(require('../public/themes.js'))) assert.ok(tunes.includes(t.music), id);
});

test("orqa foni olingan surat joyi: Bantikdan boshqa har bir dizaynda bor", () => {
  const T = require('../public/themes.js');
  assert.deepEqual(Object.keys(T).filter((id) => !['dala', 'sahna', 'ramka'].includes(T[id].cut)), ['bantik']);
});

test("aloqa: @nom Telegramni, raqam qo'ng'iroqni ochadi", () => {
  const { href, parts } = require('../public/contact.js');
  assert.deepEqual(parts('@Muxr1ddin05 +998 200006349'), [['@Muxr1ddin05', 'https://t.me/Muxr1ddin05'], [' ', ''], ['+998 200006349', 'tel:+998200006349']]);
  assert.deepEqual(parts('Ali aka'), [['Ali aka', '']]);
  for (const [s, url] of [['@Muxr1ddin05', 'https://t.me/Muxr1ddin05'], ['t.me/Muxr1ddin05', 'https://t.me/Muxr1ddin05'], ['20 000 63 49', 'tel:+998200006349'], ['+998 (20) 000-63-49', 'tel:+998200006349'], ['998200006349', 'tel:+998200006349'], ['javascript:alert(1)', ''], ['Ali aka', '']]) assert.equal(href(s), url, s);
});
