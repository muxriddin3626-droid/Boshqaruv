const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'taklif-bot-'));
Object.assign(process.env, {
  DB_PATH: path.join(dir, 't.db'), TURSO_DATABASE_URL: '', TURSO_AUTH_TOKEN: '', CREATE_PASSWORD: '', CONTACT: '@ega',
  PRICE: '50000', PAYMENT_CARD: '8600 0000', ADMIN_SECRET: 'juda-uzun-parol', TELEGRAM_BOT_TOKEN: '1:SIR', TELEGRAM_ADMIN_IDS: '7', SITE_URL: 'https://taklif.test/',
});
const { server } = require('../src/server');
const bot = require('../src/bot');
const db = require('../src/db');

// Soxta Telegram: kelgan so'rovlarni yig'adi
let sent = [];
let fail = {};
const tg = http.createServer(async (req, res) => {
  const parts = [];
  for await (const c of req) parts.push(c);
  const raw = Buffer.concat(parts).toString('latin1');
  const method = req.url.split('/').pop();
  const json = /json/.test(req.headers['content-type']);
  sent.push({ method, body: json ? JSON.parse(Buffer.concat(parts)) : Buffer.concat(parts).toString(), raw });
  const err = fail[method];
  res.end(JSON.stringify(err ? { ok: false, error_code: err, description: 'xato' } : { ok: true, result: method === 'getMe' ? { username: 'taklif_bot' } : {} }));
});
let base, secret;
const call = async (method, p, body, headers = {}) => {
  const r = await fetch(base + p, { method, headers, body: body && JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null), headers: r.headers };
};
const say = (chat, text, type = 'private') => call('POST', '/api/bot', { message: { chat: { id: chat, type }, text } }, { 'x-telegram-bot-api-secret-token': secret });
const press = (from, data) => call('POST', '/api/bot', { callback_query: { id: 'q', from: { id: from }, data, message: { chat: { id: from }, message_id: 5, caption: 'Buyurtma' } } }, { 'x-telegram-bot-api-secret-token': secret });
const wait = async (method) => {
  for (let i = 0; i < 100; i++) {
    const m = sent.find((s) => s.method === method);
    if (m) return m;
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.fail(`${method} yuborilmadi`);
};
const png = (n) => 'data:image/png;base64,' + Buffer.from(`89504e470d0a1a0a000000${n}`, 'hex').toString('base64');
// Eng uzun ismlar: havola va tugma 64 belgidan oshmasligi kerak
const make = async () => (await call('POST', '/api/t', { groom: 'Щ'.repeat(40), bride: 'Ж'.repeat(40), date: '2027-05-15', time: '18:00', venue: 'Saroy', prefs: ['Choy'], theme: 'multfilm' })).json;
const order = (c, n) => call('POST', `/api/t/${c.slug}/order`, { contact: '@mijoz', receipt: png(n) }, { 'x-edit-key': c.key });
const status = async (c) => (await db.get('SELECT status FROM invitations WHERE slug = ?', [c.slug])).status;
const data = (m, kind) => new RegExp(`${kind}:[\\w:-]+`).exec(m.body)[0];

before(async () => {
  await db.ready;
  await Promise.all([new Promise((r) => server.listen(0, r)), new Promise((r) => tg.listen(0, r))]);
  base = `http://localhost:${server.address().port}`;
  process.env.TELEGRAM_API = `http://localhost:${tg.address().port}`;
  await bot.start();
  const hook = sent.find((s) => s.method === 'setWebhook').body;
  assert.equal(hook.url, 'https://taklif.test/api/bot');
  secret = hook.secret_token;
  sent = [];
});
after(() => {
  server.close();
  tg.close();
});

test("webhook: maxfiy kalitsiz qabul qilinmaydi", async () => {
  for (const h of [{}, { 'x-telegram-bot-api-secret-token': 'x' }, { 'x-telegram-bot-api-secret-token': 'x'.repeat(32) }]) assert.equal((await call('POST', '/api/bot', { message: {} }, h)).status, 403);
});

test('buyurtma: ulash, chek, tasdiq, mijozga havola, mehmon javobi', async () => {
  const c = await make();
  const own = { 'x-edit-key': c.key };
  const url = new URL((await call('GET', `/api/t/${c.slug}/order`, null, own)).json.bot);
  const code = url.searchParams.get('start');
  assert.equal(url.host + url.pathname, 't.me/taklif_bot');
  assert.match(code, /^[\w-]{1,64}$/);
  sent = [];
  await say(50, `/start ${code.slice(0, -1)}${code.endsWith('A') ? 'B' : 'A'}`);
  assert.equal((await db.all('SELECT * FROM bot_chats')).length, 0);
  sent = [];
  await say(50, `/start ${code}`);
  await say(50, `/start ${code}`);
  assert.equal((await db.all('SELECT * FROM bot_chats')).length, 1);
  // Bot bergan tahrirlash havolasi ishlaydi, lekin faqat shu taklifnomaga
  assert.equal(sent[0].body.reply_markup.inline_keyboard.length, 1); // to'lamaguncha mehmon havolasi berilmaydi
  const edit = sent[0].body.reply_markup.inline_keyboard[0][0].url.split('#')[1].split('.');
  assert.equal(edit[0], c.slug);
  assert.equal((await call('GET', `/api/t/${c.slug}/rsvp`, null, { 'x-edit-key': edit[1] })).status, 200);
  assert.equal((await call('GET', `/api/t/${(await make()).slug}/rsvp`, null, { 'x-edit-key': edit[1] })).status, 403);

  sent = [];
  assert.equal((await order(c, '0000')).status, 200);
  const first = await wait('sendPhoto');
  assert.ok(first.raw.includes('\x89PNG') && first.body.includes('@mijoz') && first.body.includes('Multfilm'));
  for (const k of ['paid', 'rejected']) assert.ok(data(first, k).length <= 64);
  const ready = await wait('sendMessage'); // chek yuborilishi bilan mijozga havola boradi
  assert.ok(ready.body.text.includes(`https://taklif.test/t/${c.slug}`));
  assert.equal((await call('GET', `/api/t/${c.slug}`)).status, 200);
  await press(8, data(first, 'paid')); // begona odam
  assert.equal(await status(c), 'pending');
  sent = [];
  await order(c, '0001');
  const second = await wait('sendPhoto');
  await press(7, data(first, 'paid')); // eski chekdagi tugma
  assert.equal(await status(c), 'pending');
  sent = [];
  await press(7, data(second, 'paid'));
  assert.equal(await status(c), 'paid');
  const m = await wait('sendMessage');
  assert.equal(m.body.chat_id, '50');
  assert.ok(m.body.text.includes(`https://taklif.test/t/${c.slug}`));
  assert.match((await wait('editMessageCaption')).body.caption, /Tasdiqlandi/);
  await press(7, data(second, 'rejected')); // tasdiqdan keyin eski tugma o'zgartirmaydi
  assert.equal(await status(c), 'paid');

  sent = [];
  await call('POST', `/api/t/${c.slug}/rsvp`, { name: 'Ali', phone: '+99890', attend: true, guests: 3, prefs: ['Choy'] });
  assert.match((await wait('sendMessage')).body.text, /Ali keladi, 3 kishi/);
  await say(50, '/stop');
  assert.equal((await db.all('SELECT * FROM bot_chats')).length, 0);
});

test('rad etish, admin sahifasi va /buyurtmalar', async () => {
  const c = await make();
  const code = new URL((await call('GET', `/api/t/${c.slug}/order`, null, { 'x-edit-key': c.key })).json.bot).searchParams.get('start');
  await say(51, `/start ${code}`);
  fail = { sendPhoto: 400 }; // surat o'tmasa, fayl bo'lib boradi
  sent = [];
  await order(c, '0002');
  const m = await wait('sendDocument');
  fail = {};
  sent = [];
  await press(7, data(m, 'rejected'));
  assert.equal(await status(c), 'rejected');
  assert.equal((await call('GET', `/api/t/${c.slug}`)).status, 402);
  assert.match((await wait('sendMessage')).body.text, /to'xtatildi[^]*@ega/);
  assert.deepEqual((await order(c, '0003')).json, { status: 'review', active: false }); // qayta yuborilgan chek o'zi ochmaydi
  await wait('sendPhoto');
  sent = [];
  await say(51, '/buyurtmalar');
  assert.ok(!sent.some((s) => s.method === 'sendPhoto')); // begonaga chek ko'rinmaydi
  await say(7, '/buyurtmalar');
  await wait('sendPhoto');
  sent = [];
  fail = { sendMessage: 403 }; // mijoz botni bloklagan
  assert.equal((await call('POST', `/api/admin/${c.slug}/status`, { status: 'paid' }, { 'x-admin-secret': process.env.ADMIN_SECRET })).status, 200);
  await wait('sendMessage');
  for (let i = 0; i < 50 && (await db.all('SELECT * FROM bot_chats')).length; i++) await new Promise((r) => setTimeout(r, 20));
  assert.equal((await db.all('SELECT * FROM bot_chats')).length, 0);
  fail = {};
});

test('/id, guruh va Telegram ishlamay qolganda', async () => {
  sent = [];
  await say(-100, '/id', 'supergroup');
  assert.equal(sent.length, 0);
  await say(77, '/id');
  assert.match(sent[0].body.text, /77/);
  const c = await make();
  const api = process.env.TELEGRAM_API;
  process.env.TELEGRAM_API = 'http://localhost:1';
  assert.equal((await order(c, '0004')).status, 200);
  assert.equal((await say(77, '/id')).status, 200);
  process.env.TELEGRAM_API = api;
});

test("Telegram Web faqat ochiq sahifalarni ichida ko'rsata oladi; botsiz hech narsa o'zgarmaydi", async () => {
  const csp = async (p) => (await fetch(base + p)).headers;
  for (const p of ['/', '/yangi', '/t/namuna']) assert.match((await csp(p)).get('content-security-policy'), /web\.telegram\.org$/);
  assert.equal((await csp('/admin')).get('x-frame-options'), 'SAMEORIGIN');
  assert.ok(!(await csp('/admin')).get('content-security-policy').includes('telegram'));
  const c = await make();
  process.env.TELEGRAM_BOT_TOKEN = '';
  assert.equal((await csp('/')).get('x-frame-options'), 'SAMEORIGIN');
  assert.equal((await call('GET', `/api/t/${c.slug}/order`, null, { 'x-edit-key': c.key })).json.bot, '');
  assert.equal((await call('POST', '/api/bot', {}, { 'x-telegram-bot-api-secret-token': secret })).status, 403);
  process.env.TELEGRAM_BOT_TOKEN = '1:SIR';
});
