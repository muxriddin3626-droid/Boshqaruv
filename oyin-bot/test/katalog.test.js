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
  for (const [key] of katalog.GROUPS) assert.ok(fs.existsSync(img(`tur-${key}`)), key);
});
