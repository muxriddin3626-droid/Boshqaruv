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
  const js = ['tabrik.js', 'tabrik-och.js', 'tabrik-zarra.js', 'tabrik-jilva.js', 'tabrik-oyin.js', 'tabrik-taxta.js', 'tabrik-topish.js'].map((f) => fs.readFileSync(path.join(pub, f), 'utf8')).join('\n');
  const TUNES = require('../public/tunes.js');
  assert.equal(Object.keys(Cards.CARDS).length, 63);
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

test("shashka va shaxmat qoidalari: ma'lum pozitsiyalar soni to'g'ri chiqadi", () => {
  const T = require('../public/taxta.js');
  const { shaxmat: C, shashka: D } = T.OYIN;
  const fen = (f) => {
    const [p, n, q, e] = f.split(' ');
    return { t: [...p.replace(/\//g, '').replace(/\d/g, (x) => '.'.repeat(x))], n: n === 'b' ? 1 : 0, q: q === '-' ? '' : q, e: e === '-' ? null : 'abcdefgh'.indexOf(e[0]) + 8 * (8 - e[1]), j: 0, r: new Map() };
  };
  const son = (O, s, d) => { const Y = O.yurishlar(s); return d === 1 ? Y.length : Y.reduce((a, m) => a + son(O, O.qil(s, m, true), d - 1), 0); };
  assert.equal(son(C, C.boshi(), 3), 8902);
  assert.equal(son(C, fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 3), 97862); // rokirovka, yo'l-yo'lakay urish
  assert.equal(son(C, fen('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -'), 3), 9467); // piyodaning aylanishi
  assert.equal(son(D, D.boshi(), 6), 37986);
  // Mot, pat, takror
  assert.deepEqual(C.holat(T.tikla('shaxmat', ['f2f3', 'e7e5', 'g2g4', 'd8h4']).s), { g: 1, sabab: 'mot' });
  assert.equal(C.holat(fen('7k/5Q2/6K1/8/8/8/8/8 b - -')).sabab, 'pat');
  assert.equal(C.holat(T.tikla('shaxmat', ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']).s).sabab, 'durang');
  assert.equal(T.tikla('shaxmat', ['e2e5']), null);
  for (const g of ['shashka', 'shaxmat']) { const s = T.OYIN[g].boshi(), y = T.yozuv(T.oyla(g, s, 30)); assert.ok(T.OYIN[g].yurishlar(s).some((m) => T.yozuv(m) === y)); }
});

test('uzoqdan shaxmat: navbat, tomon, taslim va yangi partiya serverda tekshiriladi', async () => {
  const { json: c } = await call('POST', '/api/t', { kind: 'tabrik', theme: 'shaxmat', groom: 'Lola', from: 'Anvar', text: 'Salom' });
  const u = `/api/t/${c.slug}/oyin`;
  const g = (await call('GET', u)).json;
  assert.deepEqual([g.partiya, g.oq, g.siz, g.y, g.taslim], [1, 1, 1, [], null]);
  const k = (await call('GET', u, null, c.key)).json;
  assert.deepEqual([k.siz, k.bor], [0, true]);
  assert.equal((await call('GET', u, null, 'soxta')).status, 403);
  const yur = (n, y, key, partiya = 1) => call('POST', u, { partiya, n, y }, key);
  assert.equal((await yur(0, 'e2e4', c.key)).status, 409); // oluvchi oq, birinchi u yuradi
  assert.equal((await yur(0, 'e2e5')).status, 400);
  assert.equal((await call('POST', u, { partiya: 1, taslim: true })).status, 409);
  const ikki = await Promise.all([yur(0, 'f2f3'), yur(0, 'e2e4')]); // bir vaqtda ikkita: bittasi o'tadi
  assert.deepEqual(ikki.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await yur(1, 'e7e5')).status, 409); // navbat yuborganda
  assert.equal((await yur(1, 'e7e5', c.key)).status, 200);
  assert.equal((await call('POST', u, { partiya: 1, yangi: true })).status, 409);
  // Yozishma: ikkala tomonning xabari, faqat yangilari qaytadi
  assert.equal((await call('POST', u, { xat: '  ' })).status, 400);
  assert.deepEqual((await call('POST', u, { xat: ' Salom! ' })).json.xatlar.map((x) => x.slice(1, 3)), [[1, 'Salom!']]);
  const [x1] = (await call('GET', u)).json.xatlar;
  assert.deepEqual((await call('POST', `${u}?x=${x1[0]}`, { xat: 'x'.repeat(400) }, c.key)).json.xatlar.map((x) => [x[1], x[2].length]), [[0, 300]]);
  assert.equal((await call('GET', u)).json.xatlar.length, 2);
  assert.equal((await call('POST', u, { partiya: 1, taslim: true }, c.key)).json.taslim, 0);
  assert.equal((await yur(2, 'g1f3')).status, 409);
  const y = (await call('POST', u, { partiya: 1, yangi: true })).json;
  assert.deepEqual([y.partiya, y.oq, y.y, y.taslim], [2, 0, [], null]);
  assert.equal((await yur(0, 'e2e4', c.key, 2)).status, 200);
  assert.deepEqual((await call('GET', `/api/t/${c.slug}/rsvp`, null, c.key)).json.map((r) => r.prefs[0]), ['🎮 Shaxmat: Lola yutdi', '🎮 Shaxmat: Lola birinchi yurdi, navbat sizda']);
  // Dizayn shashkaga almashtirilsa, o'yin boshidan
  await call('PUT', `/api/t/${c.slug}`, { kind: 'tabrik', theme: 'shashka', groom: 'Lola', from: 'Anvar', text: 'Salom' }, c.key);
  assert.deepEqual((await call('GET', u)).json.y, []);
  assert.equal((await yur(0, 'c3d4')).status, 200);
  await call('PUT', `/api/t/${c.slug}`, { kind: 'tabrik', theme: 'qahva', groom: 'Lola', text: 'Salom' }, c.key);
  assert.equal((await call('GET', u)).status, 404);
  process.env.PRICE = '50000';
  try { await call('PUT', `/api/t/${c.slug}`, { kind: 'tabrik', theme: 'shashka', groom: 'Lola', text: 'Salom' }, c.key); assert.equal((await call('GET', u)).status, 402); } finally { process.env.PRICE = ''; }
});

test("har o'yinning o'z musiqasi bor va u boshqa dizaynlarda takrorlanmaydi", () => {
  const Cards = require('../public/cards.js');
  const C = Object.values(Cards.CARDS), O = C.filter((c) => c.tur === 'oyin' || c.tur === 'taxta').map((c) => c.music);
  assert.equal(O.length, 11);
  for (const m of O) assert.equal(C.filter((c) => c.music === m).length, 1, m);
});

test("shashka va shaxmat 15 kunga ochiladi: muddat, uzaytirish va narxi", async () => {
  const db = require('../src/db.js');
  const G = { kind: 'tabrik', theme: 'shashka', groom: 'Lola', from: 'Anvar', text: 'Salom' };
  Object.assign(process.env, { PRICE: '50000', PAYMENT_CARD: '8600 0000', ADMIN_SECRET: 'juda-uzun-parol' });
  const adm = (slug, status) => fetch(`${base}/api/admin/${slug}/status`, { method: 'POST', headers: { 'X-Admin-Secret': 'juda-uzun-parol' }, body: JSON.stringify({ status }) });
  const chek = (n) => `data:image/png;base64,${Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from(`chek-${n}-${'x'.repeat(40)}`)]).toString('base64')}`;
  const KUN = 864e5;
  try {
    const { json: c } = await call('POST', '/api/t', G);
    const u = `/api/t/${c.slug}`;
    const order = async () => (await call('GET', `${u}/order`, null, c.key)).json;
    const tola = (n) => call('POST', `${u}/order`, { contact: '@lola', receipt: chek(n) }, c.key);
    const eskir = () => db.run('UPDATE invitations SET muddat = ? WHERE slug = ?', [Date.now() - 1000, c.slug]);
    let o = await order();
    assert.deepEqual([o.price, o.kun, o.muddat, o.active], [15000, 15, null, false]);
    assert.deepEqual([(await call('GET', '/api/config')).json.oyinPrice, (await call('GET', '/api/config')).json.oyinKun], [15000, 15]);
    assert.equal((await tola(1)).status, 200);
    o = await order();
    assert.ok(o.active && Math.abs(o.muddat - Date.now() - 15 * KUN) < 5000);
    const m = o.muddat;
    await adm(c.slug, 'paid'); // tasdiq muddatni cho'zmaydi
    assert.equal((await order()).muddat, m);
    assert.equal((await tola(2)).status, 409);
    assert.equal((await call('POST', `${u}/oyin`, { partiya: 1, n: 0, y: 'c3d4' })).status, 200);
    assert.equal((await call('PUT', u, { ...G, theme: 'qahva' }, c.key)).status, 400); // narxi boshqa turga almashmaydi
    assert.equal((await call('PUT', u, { ...G, groom: 'Laylo' }, c.key)).status, 200);
    await eskir();
    const y = await call('GET', `${u}/oyin`);
    assert.equal(y.status, 402);
    assert.match(y.json.error, /muddati tugadi/);
    assert.equal((await call('GET', u)).status, 402);
    assert.equal((await call('GET', u, null, c.key)).json.tugagan, true);
    assert.equal((await tola(1)).status, 409); // eski chek o'tmaydi
    assert.equal((await tola(3)).json.active, true); // oldin to'lagan: darrov ochiladi
    assert.deepEqual((await call('GET', `${u}/oyin`)).json.y, ['c3d4']); // qolgan joyidan
    await eskir(); // ikkinchi to'lovi tasdiqlanmagan edi: endi avval admin ko'radi
    assert.deepEqual((await tola(4)).json, { status: 'review', active: false });
    await adm(c.slug, 'paid');
    assert.ok((await order()).muddat > Date.now() + 14.9 * KUN);
    await eskir();
    await adm(c.slug, 'paid'); // admin o'zi ham uzaytira oladi
    assert.equal((await order()).active, true);
    // Maktub muddatsiz
    const { json: q } = await call('POST', '/api/t', { ...G, theme: 'qahva' });
    await adm(q.slug, 'paid');
    const qo = (await call('GET', `/api/t/${q.slug}/order`, null, q.key)).json;
    assert.deepEqual([qo.price, qo.kun, qo.muddat, qo.active], [10000, 0, null, true]);
  } finally { Object.assign(process.env, { PRICE: '', PAYMENT_CARD: '', ADMIN_SECRET: '' }); }
});
