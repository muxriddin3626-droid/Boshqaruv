const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { tr, D } = require('../public/i18n.js');
const THEMES = require('../public/themes.js');
const { EVENTS } = require('../public/events.js');

test('sahifadagi har bir matnning tarjimasi bor', () => {
  const html = fs.readFileSync(path.join(__dirname, '../public/invite.html'), 'utf8').split('<body')[1].replace(/<script[^]*?<\/script>/g, '');
  const own = [...html.matchAll(/>([^<]*\p{L}[^<]*)</gu)].map((m) => m[1].trim());
  const attrs = [...html.matchAll(/(?:placeholder|aria-label)="([^"]+)"/g)].map((m) => m[1]);
  const skip = ['Taklif uz'];
  for (const s of [...own, ...attrs]) if (!skip.includes(s)) assert.ok(Object.hasOwn(D, s), s);
  for (const [k, v] of Object.entries(D)) assert.ok(v.length === 2 && v.every(Boolean), k);
  for (const e of Object.values(EVENTS)) for (const s of [e.inv, e.wish, e.welcome, e.now, e.past, ...e.schedule.map((r) => r.text)]) assert.ok(Object.hasOwn(D, s), s);
  assert.deepEqual([1, 3, 11, 25].map((n) => tr(`${n} yosh`, 'ru')), ['1 год', '3 года', '11 лет', '25 лет']);
  for (const t of Object.values(THEMES)) for (const l of ['ru', 'en']) assert.ok(!/liboslar/.test(tr(t.dress, l)), t.dress);
});

test('kirill yozuvi, ismlar va sanalar', () => {
  assert.equal(tr("Ko'k choy, Yo'ldosh, e'lon, yetti, Shahzod", 'kr'), 'Кўк чой, Йўлдош, эълон, етти, Шаҳзод');
  assert.equal(tr("G‘ayrat va O‘g‘iloy", 'ru', ['G‘ayrat', 'O‘g‘iloy']), 'Гайрат и Угилой');
  assert.equal(tr('Sentabr 2026', 'ru'), 'Сентябрь 2026');
  assert.equal(tr('5 / may / 2027', 'ru'), '5 / мая / 2027');
  assert.equal(tr('Ishtirokingizni 5-maygacha tasdiqlang', 'en'), 'Please reply by 5 May');
  assert.equal(tr("Egasi o'zi yozgan matn", 'ru'), "Egasi o'zi yozgan matn");
  assert.equal(tr('constructor', 'ru'), 'constructor');
});
