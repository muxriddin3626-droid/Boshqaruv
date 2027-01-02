// Natijani ulashish: telefonda chizilgan rasm qisqa vaqt shu serverda turadi, Telegram uni shu yerdan oladi.
const crypto = require('crypto');
const { seal } = require('./secret');
const { KINDS } = require('./rules');

const KEEP_MS = 60 * 60 * 1000;
const MAX = 60; // xotirada bir vaqtda shuncha rasm
const SIZE = 400 * 1024;
const cards = new Map(); // nom -> { buf, by, until }

function put(by, buf) {
  const now = Date.now();
  for (const [name, c] of cards) if (c.until < now) cards.delete(name);
  // Har kimning faqat oxirgi ikki rasmi turadi.
  const mine = [...cards].filter(([, c]) => c.by === by);
  if (mine.length > 1) cards.delete(mine[0][0]);
  if (cards.size >= MAX) cards.delete(cards.keys().next().value);
  const name = crypto.randomBytes(12).toString('hex');
  cards.set(name, { buf, by, until: now + KEEP_MS });
  return name;
}
const get = (name) => {
  const c = cards.get(name);
  return c && c.until > Date.now() ? c.buf : null;
};

// Ikki kishilik o'yinda havola chaqiruv bo'ladi, qolganida - oddiy taklif.
const payload = (id, kind) => (Object.hasOwn(KINDS, kind) ? `c_${seal(id)}_${kind}` : `r_${seal(id)}`);

const methods = (fail, social) => ({
  sharelink: async (me, { kind }) => ({ link: social.link(payload(me.id, String(kind || ''))) }),
  async card(me, buffer, headers) {
    if (buffer.length < 100 || buffer.length > SIZE || buffer.readUIntBE(0, 3) !== 0xffd8ff) fail('Rasm tayyor boʻlmadi, qayta urinib koʻring.');
    const link = social.link(payload(me.id, String(headers['x-kind'] || '')));
    const photo = social.cardUrl(put(me.id, buffer));
    const story = headers['x-story'] === '1';
    return { link, photo, prepared: story ? null : await social.prepareCard(me.id, photo, link) };
  },
});

module.exports = { put, get, payload, methods, SIZE };
