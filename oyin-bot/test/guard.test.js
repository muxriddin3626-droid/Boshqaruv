const test = require('node:test');
const assert = require('node:assert');
const { limiter } = require('../src/guard');

test('chegara har kimga alohida, vaqti oʻtsa qayta ochiladi', async () => {
  const ok = limiter(3, 60);
  assert.deepEqual([ok(1), ok(1), ok(1), ok(1), ok(2)], [1, 2, 3, 0, 1]);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(ok(1), 1);
});
