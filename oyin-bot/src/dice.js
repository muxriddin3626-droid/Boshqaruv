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

// Xuddi shunday maxfiy va takrorlanadigan aralashtirish (karta, domino).
function shuffle(seed, items) {
  const res = items.slice();
  for (let i = res.length - 1; i > 0; i--) {
    const j = hmac(`aralash:${seed}:${i}`).readUIntBE(0, 6) % (i + 1);
    [res[i], res[j]] = [res[j], res[i]];
  }
  return res;
}

module.exports = { makeDice, shuffle };
