// Bot tokenidan hosil qilinadigan maxfiy kalit (zarlar, rasm havolalari, yopiq ID lar uchun).
const crypto = require('crypto');

const key = process.env.BOT_TOKEN || crypto.randomBytes(16).toString('hex');
const hmac = (text) => crypto.createHmac('sha256', key).update(text).digest();

// Ilovada odamlarning Telegram ID si ko'rinmasin: o'rniga shifrlangan ID beriladi.
const idKey = hmac('yopiq-id').subarray(0, 16);

function seal(id) {
  const block = Buffer.alloc(16);
  block.writeBigInt64BE(BigInt(id), 8);
  const c = crypto.createCipheriv('aes-128-ecb', idKey, null).setAutoPadding(false);
  return Buffer.concat([c.update(block), c.final()]).toString('hex');
}

function unseal(text) {
  if (!/^[0-9a-f]{32}$/.test(String(text))) return null;
  const d = crypto.createDecipheriv('aes-128-ecb', idKey, null).setAutoPadding(false);
  const block = Buffer.concat([d.update(Buffer.from(text, 'hex')), d.final()]);
  return block.readBigInt64BE(0) === 0n ? Number(block.readBigInt64BE(8)) : null;
}

module.exports = { hmac, seal, unseal };
