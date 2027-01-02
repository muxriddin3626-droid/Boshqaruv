// Rasmli menyu: hech bir o'yin tushib qolmaydi, har birining rasmi va izohi bor.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'katalog-')), 't.db');
const katalog = require('../src/katalog');
const { KINDS } = require('../src/rules');
const davra = require('../src/davra');
const yakka = require('../src/yakka');

test('hamma oʻyin bir martadan, rasmi, izohi va turi bilan', () => {
  const games = katalog.LIST.flatMap((g) => g.games);
  const want = [...Object.keys(KINDS), ...Object.keys(davra).map((k) => `p:${k}`), ...yakka.KINDS.map((k) => `y:${k}`)];
  assert.deepEqual(games.map((g) => g.id).sort(), want.sort());
  const img = (name) => path.join(__dirname, '..', 'public', 'img', `${name}.jpg`);
  for (const g of games) {
    assert.ok(g.what && g.what.length <= 26, `${g.id}: ${g.what}`);
    assert.ok(g.icon && g.name && g.about, g.id);
    assert.ok(fs.statSync(img(g.img)).size > 3000, g.img);
  }
  assert.equal(new Set(katalog.TOP.games.map((g) => g?.id)).size, 9);
  assert.equal(katalog.TOP.games[0].id, 'p:kontra');
  assert.ok(katalog.TOP.games.every((g) => games.includes(g)), 'tepadagilar oʻz boʻlimida ham bor');
  for (const key of ['top', ...katalog.GROUPS.map(([k]) => k)]) assert.ok(fs.existsSync(img(`tur-${key}`)), key);
});

test('rasm almashsa manzili ham almashadi', async () => {
  const { version, setup } = require('../src/look');
  assert.match(version('o-chess'), /^[0-9a-f]{8}$/);
  assert.notEqual(version('o-chess'), version('o-checkers'));
  const sent = [];
  const { picture } = setup({ telegram: { sendPhoto: async (id, url) => sent.push(url) && {} } }, { publicUrl: 'https://x', send: () => {}, html: (x) => x });
  await picture(1, 'o-chess', 'a', {});
  assert.equal(sent[0], `https://x/app/img/o-chess.jpg?v=${version('o-chess')}`);
});
