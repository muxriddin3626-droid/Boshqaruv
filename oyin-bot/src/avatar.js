// Doskadagi rasm: o'yinchi qo'ygan rasm yoki odamcha / qizcha.
const db = require('./db');
const { hmac } = require('./secret');

// Rasm faqat ikkala o'yinchi ham 18+ bo'lsa ko'rinadi (erkin chat bilan bir xil qoida).
function photoOf(g, color) {
  const u = g.users[color];
  if (!g.freeChat || !db.isAdult(u)) return null;
  return u.avatar || (u.visible ? u.photo : null);
}

const sign = (gameId, color) => hmac(`rasm:${gameId}:${color}`).toString('hex').slice(0, 32);

const view = (g, color) => ({
  figure: (g.users[color].figure || g.users[color].gender) === 'f' ? 'f' : 'm',
  photo: photoOf(g, color) ? `photo/${g.id}/${color}/${sign(g.id, color)}` : null,
});

module.exports = { photoOf, sign, view };
