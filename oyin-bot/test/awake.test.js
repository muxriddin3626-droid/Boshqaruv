const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { busy, ping } = require('../src/awake');

test('bot kunduzi oʻzini uygʻoq tutadi, kechasi yoʻq', async () => {
  const at = (h, m = 0) => Date.UTC(2026, 11, 24, h - 5, m); // Toshkent vaqti
  assert.deepEqual([at(8, 59), at(9), at(20, 30), at(23, 59), at(24), at(27)].map(busy), [false, true, true, true, false, false]);
  let hits = 0;
  const server = http.createServer((_, res) => (hits++, res.end('ok'))).listen(0);
  const url = `http://localhost:${server.address().port}`;
  assert.equal(await ping(url, at(12)), true);
  await ping(url, at(3));
  assert.equal(hits, 1);
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  assert.equal(await ping(url, at(12)), undefined, 'xato botni toʻxtatmaydi');
});
