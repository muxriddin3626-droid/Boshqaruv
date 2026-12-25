const test = require('node:test');
const assert = require('node:assert/strict');
const { TelegramError } = require('telegraf');
const { patch, patient } = require('../src/net');

const make = (fn, wait) => {
  const proto = { n: 0, callApi: fn };
  patch(proto, wait);
  return proto;
};
const err = (code) => Object.assign(new Error(code || 'xato'), { code });

test('aloqa uzilsa qayta yuboriladi, 3 martadan keyin xato qaytadi', async () => {
  const twice = make(async function () { if (++this.n < 3) throw err('ECONNRESET'); return 'ok'; });
  assert.equal(await twice.callApi('sendPhoto', {}), 'ok');
  const dead = make(async function () { this.n++; throw err('ECONNRESET'); });
  await assert.rejects(dead.callApi('sendPhoto', {}), { code: 'ECONNRESET' });
  assert.equal(dead.n, 3);
});

test('Telegramning oʻz xatosi qaytarilmaydi, javob kelmasa kutish toʻxtaydi', async () => {
  const refused = make(async function () { this.n++; throw err(403); });
  await assert.rejects(refused.callApi('sendMessage', {}));
  assert.equal(refused.n, 1, 'bloklagan odamga takror yozilmaydi');
  const silent = make(function (m, p, { signal }) {
    this.n++;
    return new Promise((_, no) => signal.addEventListener('abort', () => no(err('ABORT'))));
  }, 30);
  await assert.rejects(silent.callApi('sendPhoto', {}), { code: 'ABORT' });
  assert.equal(silent.n, 1);
});

test('ishga tushishda Telegram javobi kutiladi, notoʻgʻri token esa darrov bildiriladi', async () => {
  let n = 0;
  assert.equal(await patient(async () => { if (++n < 5) throw err('ETIMEDOUT'); return 'men'; }, 10, 1), 'men');
  n = 0;
  await assert.rejects(patient(async () => { n++; throw new TelegramError({ error_code: 401, description: 'Unauthorized' }); }, 10, 1));
  assert.equal(n, 1);
  n = 0;
  await assert.rejects(patient(async () => { n++; throw err('ETIMEDOUT'); }, 3, 1));
  assert.equal(n, 3);
});

test('Telegram "sekinroq" desa (429) xabar yoʻqolmaydi', async () => {
  const slow = (sec) => Object.assign(err(429), { response: { error_code: 429, parameters: { retry_after: sec } } });
  const busy = make(async function () { if (++this.n < 2) throw slow(1); return 'ok'; });
  const at = Date.now();
  assert.equal(await busy.callApi('sendMessage', {}), 'ok');
  assert.ok(Date.now() - at >= 1000, 'aytilgan vaqt kutiladi');
  const long = make(async function () { this.n++; throw slow(600); });
  await assert.rejects(long.callApi('sendMessage', {}));
  assert.equal(long.n, 1, 'juda uzoq kutilmaydi');
});
