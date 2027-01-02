// O'yindagi stiker va tayyor iboralar: har biri bir o'yinda 5 martadan bepul, yangi o'yinda yana 5 tadan.
// Raqib (yoki stoldosh) haqiqiy qiz bola bo'lsa, unga stiker faqat obuna bilan boradi.
// Qizlarga va obunachilarga cheklanmagan.
const db = require('./db');
const subs = require('./subs');
const { isGirl } = require('./gender');

const FREE = 5;
// Anketasi yo'q qiz ham figurasi yoki ismidan taniladi. Erkin xabar uchun esa anketa kerak (subs.girl).
const open = (u) => subs.writesFree(u) || (!u.gender && !u.was_m && isGirl(u));
const key = (seat, what) => `${seat}:${what}`;
const used = (t, seat, what) => t.taps?.get(key(seat, what)) || 0;
const sticker = (what) => !/\p{L}/u.test(what); // iborada harf bo'ladi

// Yonida qiz bola bormi? Robotlar sanalmaydi: ularning jinsi yo'q, faqat rasmi bor.
const withGirl = (t, seat) =>
  Object.entries(t.users).some(([i, u]) => i !== String(seat) && u?.id > 0 && !t.left?.has(u.id) && isGirl(u));
const free = (t, seat, what) => (sticker(what) && withGirl(t, seat) ? 0 : FREE);

// Qolgani: { '😂': 5, ... } yoki null - cheklanmagan.
const left = (t, seat, list) =>
  open(t.users[seat]) ? null : Object.fromEntries(list.map((what) => [what, Math.max(0, free(t, seat, what) - used(t, seat, what))]));

// Bitta bosishni sarflaydi. false - bepuli tugagan.
async function take(t, seat, what) {
  if (open(t.users[seat])) return true;
  if (used(t, seat, what) >= free(t, seat, what)) {
    // O'yin davomida obuna olgan bo'lishi mumkin.
    const user = await db.getUser(t.users[seat].id);
    if (!open(user)) return false;
    t.users[seat] = user;
    return true;
  }
  t.taps ||= new Map();
  t.taps.set(key(seat, what), used(t, seat, what) + 1);
  return true;
}

module.exports = { FREE, left, take, used, withGirl };
