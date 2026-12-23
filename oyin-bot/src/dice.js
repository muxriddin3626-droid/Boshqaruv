// Zarlar: o'yin urug'i va tashlash raqamidan maxfiy kalit bilan hisoblanadi.
// Shuning uchun restartdan keyin ham aynan o'sha zarlar chiqadi, lekin o'yinchi
// ularni oldindan bila olmaydi.
const { hmac } = require('./secret');

const makeDice = (seed) => (n) => {
  const res = [];
  for (let block = 0; res.length < 2; block++) {
    for (const byte of hmac(`zar:${seed}:${n}:${block}`)) {
      if (byte < 252 && res.length < 2) res.push((byte % 6) + 1); // 252 = 6 * 42, taqsimot teng
    }
  }
  return res;
};

module.exports = { makeDice };
