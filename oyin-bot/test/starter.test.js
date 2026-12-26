// Yangi odamning dastlabki 3 oʻyini va "Keyingi oʻyin" navbati.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oyin-')), 't.db');
process.env.TURSO_DATABASE_URL = '';
const db = require('../src/db');
const daily = require('../src/daily');
const party = require('../src/party');
const starter = require('../src/starter');
const next = require('../src/next');

test('1-oʻyinga sovgʻa, 3-siga sandiq, keyin hech narsa', async () => {
  await db.ready;
  await db.touchUser({ id: 1, first_name: 'Yangi' });
  assert.match(await starter.played(1), /\+100 🪙! Yana 2 ta/);
  const res = await daily.played('xokkey', [{ id: 1, win: false }], true);
  assert.match(daily.text(res[1]), /Sandiqqa yana 1 ta/);
  const both = await Promise.all([starter.played(1), starter.played(1)]);
  assert.equal(both.filter(Boolean).length, 1, 'sandiq ikki marta berilmaydi');
  assert.equal((await db.getUser(1)).coins, 300);
  assert.equal(await starter.played(1), null);
});

test('eski va koʻp oʻynagan odamga berilmaydi', async () => {
  await db.touchUser({ id: 2, first_name: 'Eski' });
  await db.setUser(2, { created_at: Date.now() - 8 * 24 * 3600e3 });
  assert.equal(await starter.played(2), null);
  await db.touchUser({ id: 3, first_name: 'Faol' });
  await db.run('INSERT INTO oyin_tastes (user_id, kind, n) VALUES (3, ?, 9)', 'chess');
  assert.equal(await starter.played(3), null);
  assert.equal((await db.getUser(3)).coins, 0);
});

test('keyingi oʻyin: hammasi navbat bilan', () => {
  const seen = new Set();
  for (let kind = 'chess'; seen.size < next.LIST.length; ) {
    const n = next.after(kind);
    assert.ok(!seen.has(n.kind) && party.KINDS[n.kind].sizes.includes(n.size), n.kind);
    seen.add((kind = n.kind));
  }
});
