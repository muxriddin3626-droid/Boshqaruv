// Ruxsat qoʻshilishidan oldingi suhbatlar ochiq qoladi, yangilari esa soʻraladi.
const test = require('node:test');
const assert = require('node:assert');
const os = require('os');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

test('eski suhbatlar bir marta ochiq deb belgilanadi', () => {
  const DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ruxsat-')), 'x.db');
  const run = (code) => JSON.parse(execFileSync('node', ['-e', `(async()=>{const db=require('./src/db');await db.ready;${code}})().then((x)=>{console.log(JSON.stringify(x ?? null));process.exit()})`], {
    cwd: path.join(__dirname, '..'), env: { ...process.env, DB_PATH, TURSO_DATABASE_URL: '', BOT_TOKEN: '1:T' },
  }).toString().trim().split('\n').at(-1));
  const say = (a, b) => `await db.run("INSERT INTO oyin_messages (a,b,from_id,kind,text,created_at) VALUES (${a},${b},${a},'text','x',1)");`;
  const rows = "return (await db.all('SELECT user_id, peer_id FROM oyin_allows ORDER BY 1')).map((r) => [r.user_id, r.peer_id]);";
  // Birinchi ishga tushish belgini qoʻyadi: eski bazaga oʻxshashi uchun olib tashlaymiz.
  run(`${say(1, 2)}${say(1, 2)}await db.run("DELETE FROM oyin_settings WHERE key = 'allow_old'");`);
  assert.deepEqual(run(`${say(3, 4)}${rows}`), [[1, 2], [2, 1]]);
  assert.deepEqual(run(rows), [[1, 2], [2, 1]], 'keyingi safar yangi yozuvlar qoʻshilmaydi');
});
