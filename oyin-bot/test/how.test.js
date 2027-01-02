// Har bir o'yinning rasmli qo'llanmasi bor va brauzerga beriladigan fayllar to'liq.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { KINDS } = require('../src/rules');
const PARTY = require('../src/davra');
const web = fs.readFileSync(path.join(__dirname, '../src/web.js'), 'utf8');

test('hamma oʻyinda qoʻllanma bor', async (t) => {
  // public/ dagi fayllar ES modul, loyiha esa CommonJS: vaqtincha papkadan yuklanadi.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'how-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  for (const f of ['how.js', 'cards.js', 'pieces.js', 'doll.js', 'sweets.js', 'xona.js', 'yuz.js', 'yuzcha.js', 'mushukcha.js']) fs.copyFileSync(path.join(__dirname, '../public', f), path.join(dir, f));
  const { GUIDE } = await import(pathToFileURL(path.join(dir, 'how.js')));
  for (const kind of new Set([...Object.keys(KINDS), ...Object.keys(PARTY)])) {
    assert.ok(GUIDE[kind], `${kind}: qoʻllanma yoʻq`);
    const [name, goal, steps] = GUIDE[kind];
    assert.ok(name && goal && steps.length >= 2, kind);
    for (const [pic, text] of steps) {
      assert.ok(pic && text.length > 20, kind);
      assert.doesNotMatch(pic + text, /undefined|NaN/, kind);
      assert.equal((text.match(/<b>/g) || []).length, (text.match(/<\/b>/g) || []).length, `${kind}: <b> yopilmagan`);
    }
  }
});

test('ekranlar chaqiradigan hamma fayl serverda bor', () => {
  const dir = path.join(__dirname, '../public');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    for (const [, name] of fs.readFileSync(path.join(dir, file), 'utf8').matchAll(/from '\.\/([\w-]+\.js)'/g)) assert.ok(web.includes(`'/app/${name}'`), `${file} -> ${name}`);
  }
});
