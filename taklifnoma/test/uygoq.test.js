const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { start } = require('../src/uygoq.js');

test("sayt o'zini uyg'oq tutadi va muddati tugasa to'xtaydi", async () => {
  let n = 0;
  const s = http.createServer((q, r) => (n++, r.end())).listen(0);
  await new Promise((ok) => s.once('listening', ok));
  const env = { RENDER_EXTERNAL_URL: `http://localhost:${s.address().port}/`, UYGOQ_GACHA: '2030-01-01' };
  let now = Date.parse('2029-12-31');
  start(env, 20, () => now);
  await new Promise((ok) => setTimeout(ok, 200));
  assert.ok(n >= 2);
  now = Date.parse('2030-01-02');
  await new Promise((ok) => setTimeout(ok, 60));
  const k = n;
  await new Promise((ok) => setTimeout(ok, 100));
  assert.equal(n, k);
  s.close();
  assert.equal(start({}), null); // Render'da emas
  assert.equal(start({ ...env, UYGOQ_GACHA: '0' }), null);
});
