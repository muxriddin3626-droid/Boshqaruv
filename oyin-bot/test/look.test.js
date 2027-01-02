const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { Markup } = require('telegraf');
const look = require('../src/look');

test('tugma rangi maʼnosiga qarab beriladi, asl klaviatura oʻzgarmaydi', () => {
  const rows = Markup.inlineKeyboard([[Markup.button.callback('✅ Roziman', 'a'), Markup.button.callback('⛔️ Bloklash', 'b')], [Markup.button.webApp('Ochish', 'https://x.test'), Markup.button.callback('Hozir emas', 'c')]]).reply_markup;
  assert.deepEqual(look.paint(rows).inline_keyboard.flat().map((b) => b.style), ['success', 'danger', 'primary', undefined]);
  assert.ok(!rows.inline_keyboard.flat().some((b) => 'style' in b));
  const keys = look.paint(Markup.keyboard([['♟ Shaxmat', '♟ Kunlik jumboq'], ['💬 Tanishish', '👤 Profil']]).reply_markup).keyboard.flat();
  assert.deepEqual(keys, [{ text: '♟ Shaxmat', style: 'primary' }, { text: '♟ Kunlik jumboq', style: 'success' }, { text: '💬 Tanishish', style: 'danger' }, { text: '👤 Profil' }]);
  assert.equal(look.paint(undefined), undefined);
});

test('rasm va effekt: Telegram rad etsa, xabar baribir boradi', async () => {
  const plain = [];
  const calls = [];
  let broken = true;
  const run = (method) => async (...args) => {
    calls.push([method, ...args]);
    if (broken) throw new Error('Bad Request: MESSAGE_EFFECT_ID_INVALID, invalid effect');
    return { photo: [{ file_id: 'kichik' }, { file_id: 'katta' }] };
  };
  const bot = { telegram: { sendPhoto: run('photo'), sendMessage: run('message') } };
  const { picture, cheer } = look.setup(bot, { publicUrl: 'https://b.test', send: async (id, text) => plain.push(text), html: (x) => ({ parse_mode: 'HTML', ...x }) });
  await picture(1, 'salom', 'a');
  await cheer(1, 'b');
  await cheer(1, 'c');
  assert.deepEqual([plain, calls.length], [['a', 'b', 'c'], 2], 'tanilmagan effekt qayta yuborilmaydi');
  broken = false;
  await picture(1, 'salom', 'd');
  await picture(1, 'salom', 'e');
  assert.match(calls.at(-2)[2], /^https:\/\/b\.test\/app\/img\/salom\.jpg/);
  assert.equal(calls.at(-1)[2], 'katta', 'keyingi safar tayyor rasm');
  await picture(1, 'salom', 'x'.repeat(1100));
  assert.equal(plain.at(-1).length, 1100);
});

test('botda ishlatilgan har bir rasm bor', () => {
  const code = fs.readFileSync(path.join(__dirname, '../src/bot.js'), 'utf8');
  const names = [...code.matchAll(/picture\(ctx\.from\.id, '(\w+)'/g)].map((m) => m[1]);
  assert.ok(names.length >= 9);
  for (const n of names) assert.ok(fs.existsSync(path.join(__dirname, `../public/img/${n}.jpg`)), n);
});

test('oʻyinlarning umumiy nomli bezaklari bir-biriga tegmaydi', () => {
  const css = ['style.css', 'olam.css'].map((f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
  const rules = (text, cls) => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel]) => sel.split(',').some((x) => x.trim() === cls)).map(([, , body]) => body.trim());
  // Yangi karta (.deal) faqat uchib tushadi, oʻlchami oʻzgarmaydi.
  assert.ok(css.flatMap((t) => rules(t, '.deal')).every((b) => /^animation:[^;]*;$/.test(b)));
  // Harflar doirasi (.wheel) bitta joyda: poyga ruli boshqa nomda (.rul-ring).
  assert.equal(css.flatMap((t) => rules(t, '.wheel')).length, 1);
});
