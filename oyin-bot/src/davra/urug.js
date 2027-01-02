// O'yin raqamidan tasodifiy, lekin restartdan keyin ham o'sha chiqadigan son.
const { hmac } = require('../secret');
module.exports = (id, name) => hmac(`urugʻ:${id}:${name}`).readUInt32BE(0);
