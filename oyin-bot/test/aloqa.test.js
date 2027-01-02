const test = require('node:test');
const assert = require('node:assert');
const { contact, leaks } = require('../src/aloqa');
const { PHRASES } = require('../src/games');
const { OPENERS } = require('../src/match');

test('raqam, nik va havola ushlanadi', () => {
  for (const x of [
    '+998 90 123 45 67', '901234567', '90-123-45-67', '90.123.45.67', '(90) 123 45 67', '1234567', '123-45-67', '9️⃣0️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣', '９０１２３４５６７',
    '9 0 1 2 3 4 5 6 7', 'nomerim 9O 123 45 67', 'toʻqson bir yuz yigirma uch qirq besh oltmish yetti', "to'qson uch 123 qirq besh 67", '90:123:45:67', '90 1234567 ga tel qil',
    '@sardor', '@ sardor_99', 'ali@mail.ru', 't.me/sardor', 'https://x.y', 'instagram.com/ali', 'ali_valiyev', 'insta: madina', 'инстаграм: madina', 'tg sardorbek', 'тг sardor99',
    'telegramim bu sardor.uz1', 'instam madina.2003', 'nikim ali2003', 'sardor2003', 'telegram nikim: sardor',
  ]) assert.ok(contact(x), x);
});

test('oddiy gap toʻxtamaydi', () => {
  for (const x of [
    'Salom! Qalaysiz?', '😍😍', 'Yoshim 24 da', '2003 yilda tugʻilganman', '12.12.2026 kuni 18:30 da', 'Soat 18:30 da koʻrishamiz', '15 000 soʻm', '1 000 000 soʻm', '1 500 000 kerak',
    'Telegramda oʻtirasizmi?', 'telegram bormi', 'tg yoʻqmi', 'insta bor', 'Instagramda koʻp video koʻraman', 'Shaxmatda 3:2 yutdim', 'bir ikki uch', 'Nikoh haqida nima deysiz', 'Ha.Men ham', 'Xop...keyin', 'OK', 'imo ishlatasizmi',
    'yuz marta aytdim', 'uch toʻrt kun oldin', 'Tort yaxshi koʻraman', '100% toʻgʻri', 'Toshkent 2026', ...PHRASES, ...OPENERS,
  ]) assert.ok(!contact(x), x);
});

test('boʻlib yuborilgan raqam ham ushlanadi', () => {
  assert.deepEqual(['90', '123', '45', '67'].map((x) => leaks('a:b', x, 1000)), [false, false, false, true]);
  assert.equal(leaks('a:b', '67', 2000), true, 'qayta urinish ham oʻtmaydi');
  assert.deepEqual(['90', 'salom', '1234', '567'].map((x) => leaks('c:d', x, 1000)), [false, false, false, false]);
  assert.deepEqual(['90123', '4567'].map((x, i) => leaks('e:f', x, 1000 + i * 10 * 60000)), [false, false], 'eskisi unutiladi');
});
