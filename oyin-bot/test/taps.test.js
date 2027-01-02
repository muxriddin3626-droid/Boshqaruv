// Stiker va iboralar: bir o'yinda 5 martadan, qizlarga cheksiz; yigitning xabari qiz ruxsati bilan boradi.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const games = require('../src/games');
const party = require('../src/party');
const subs = require('../src/subs');

const person = async (id, gender) => {
  await db.touchUser({ id, first_name: `U${id}` });
  await db.setUser(id, { gender, ...db.ageFields(25) });
};
const open = async (kind, a, b) => {
  const g = await games.create(kind, a, b);
  return [g, games.colorOf(g, a), games.colorOf(g, b)];
};
test.before(async () => {
  await db.ready;
  await require('../src/robot').init();
  for (const [id, x] of [[1, 'm'], [2, 'f'], [3, 'm'], [4, 'm']]) await person(id, x);
});

test('har stiker va ibora 5 martadan, yangi oʻyinda yana, obuna bilan cheksiz', async () => {
  let [g, me] = await open('checkers', 1, 3);
  for (let k = 0; k < 5; k++) assert.equal(await games.react(g, me, '😂'), 'ok');
  assert.equal(await games.react(g, me, '😂'), 'limit');
  assert.equal(await games.react(g, me, '🔥'), 'ok', 'boshqa stiker alohida sanaladi');
  for (let k = 0; k < 5; k++) assert.equal(await games.say(g, me, 'Omad! 🍀'), 'ok');
  assert.equal(await games.say(g, me, 'Omad! 🍀'), 'limit');
  const { left } = games.view(g, me);
  assert.deepEqual([left['😂'], left['🔥'], left['Omad! 🍀'], left['Salom! 👋']], [0, 4, 0, 5]);
  assert.equal((await db.getUser(1)).msgs_used, 0, 'ibora bepul xabarni sarflamaydi');
  await subs.extend(1, 30);
  assert.equal(await games.react(g, me, '😂'), 'ok', 'obuna oʻyin ichida ham ishlaydi');
  assert.equal(games.view(g, me).left, null);
  await subs.extend(1, 0);
  games.resign(g, me);
  await g.saving;
  [g, me] = await open('checkers', 1, 3);
  assert.equal(games.view(g, me).left['😂'], 5);
  games.resign(g, me);
  await g.saving;
});

test('yigit qizga yozsa qiz ruxsat beradi, qizga cheklov yoʻq', async () => {
  let [g, boy, girl] = await open('checkers', 1, 2);
  assert.equal(await games.say(g, boy, 'Salom! 👋'), 'held');
  assert.deepEqual([g.chat.length, games.view(g, girl).asks, games.view(g, boy).held], [0, true, 'Salom! 👋']);
  assert.ok(!JSON.stringify(games.view(g, girl).chat).includes('Salom'));
  await games.permit(g, boy, true);
  assert.equal(g.chat.length, 0, 'oʻziga oʻzi ruxsat bera olmaydi');
  await games.permit(g, girl, true);
  assert.deepEqual([g.chat.map((m) => m.text), games.view(g, girl).asks], [['Salom! 👋'], false]);
  assert.equal(await games.say(g, boy, 'erkin gap'), null, 'erkin gap faqat obuna bilan');
  assert.equal(games.view(g, boy).canWrite, false);
  for (let k = 0; k < 9; k++) assert.equal(await games.react(g, girl, '❤️'), 'ok');
  assert.equal(games.view(g, girl).left, null);
  games.resign(g, boy);
  await g.saving;

  [g, boy, girl] = await open('checkers', 1, 2);
  const { msgs_used: before } = await db.getUser(1);
  assert.equal(await games.say(g, boy, 'Omad! 🍀'), 'held', 'har oʻyinda qayta soʻraladi');
  await games.permit(g, girl, false);
  assert.equal(await games.say(g, boy, 'yana'), null);
  assert.deepEqual([g.chat.length, games.view(g, boy).refused, (await db.getUser(1)).msgs_used], [0, true, before]);
  await games.say(g, girl, 'Salom! 👋');
  assert.equal(await games.say(g, boy, 'Omad! 🍀'), 'ok', 'qiz oʻzi yozsa, javob ochiladi');
  assert.equal(await games.say(g, boy, 'rahmat'), null, 'erkin javob ham obuna bilan');
  games.resign(g, boy);
  await g.saving;
});

test('yigit qizga stikerni faqat obuna bilan yuboradi', async () => {
  let [g, boy, girl] = await open('checkers', 1, 2);
  assert.equal(await games.react(g, boy, '😂'), 'limit');
  const { left } = games.view(g, boy);
  assert.deepEqual([left['😂'], left['Salom! 👋']], [0, 5], 'iboralar 5 tadan qoladi');
  assert.equal(await games.react(g, girl, '😂'), 'ok');
  await subs.extend(1, 30);
  assert.equal(await games.react(g, boy, '😂'), 'ok');
  await subs.extend(1, 0);
  games.resign(g, boy);
  await g.saving;
  // Qiz figurali robotga stiker pullik emas.
  [g, boy] = await open('checkers', 1, -1);
  assert.equal(games.view(g, boy).left['😂'], 5);
  assert.equal(await games.react(g, boy, '😂'), 'ok');
  games.resign(g, boy);
  await g.saving;
  // Davra stoli: qiz chiqib ketsa, cheklov ham ketadi.
  const { table: t } = await party.create(3, 'ludo', 3);
  await party.join(2, t.id);
  await party.fill(t);
  const i = party.seatOf(t, 3);
  assert.equal(await party.react(t, i, '👏'), 'limit');
  await party.leave(2);
  assert.equal(await party.react(t, i, '👏'), 'ok');
  await party.leave(3);
});

test('anketasiz qiz ismi yoki figurasidan taniladi', async () => {
  for (const [id, first_name, figure] of [[7, 'Malika'], [8, 'Yulduzcha', 'f']]) {
    await db.touchUser({ id, first_name });
    if (figure) await db.setUser(id, { figure });
    const [g, boy, girl] = await open('checkers', 1, id);
    assert.equal(await games.react(g, boy, '😂'), 'limit', first_name);
    for (let k = 0; k < 7; k++) assert.equal(await games.react(g, girl, '😂'), 'ok');
    assert.equal(games.view(g, girl).left, null);
    assert.equal(subs.girl(await db.getUser(id)), false, 'erkin xabar uchun anketa kerak');
    games.resign(g, boy);
    await g.saving;
  }
});

test('davra stolida ham 5 martadan, obuna darrov ochadi', async () => {
  const { table: t } = await party.create(4, 'penalti', 2);
  await party.fill(t);
  const i = party.seatOf(t, 4);
  for (let k = 0; k < 5; k++) assert.equal(await party.react(t, i, '👏'), 'ok');
  assert.equal(await party.react(t, i, '👏'), 'limit');
  assert.equal(party.view(t, i).left['👏'], 0);
  await subs.extend(4, 30);
  await games.refresh(4);
  assert.equal(party.view(t, i).left, null);
  await party.leave(4);
  setTimeout(() => process.exit(), 200).unref();
});
