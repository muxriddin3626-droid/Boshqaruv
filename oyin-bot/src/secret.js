// Bot tokenidan hosil qilinadigan maxfiy imzo (zarlar va rasm havolalari uchun).
const crypto = require('crypto');

const key = process.env.BOT_TOKEN || crypto.randomBytes(16).toString('hex');
module.exports = { hmac: (text) => crypto.createHmac('sha256', key).update(text).digest() };
