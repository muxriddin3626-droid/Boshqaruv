// O'yindagi stiker va tayyor iboralar: har biri bir o'yinda 5 martadan bepul, yangi o'yinda yana 5 tadan.
// Qizlarga va obunachilarga cheklanmagan.
const db = require('./db');
const subs = require('./subs');

const FREE = 5;
const key = (seat, what) => `${seat}:${what}`;
const used = (t, seat, what) => t.taps?.get(key(seat, what)) || 0;

// Qolgani: { '😂': 5, ... } yoki null - cheklanmagan.
const left = (t, seat, list) =>
  subs.writesFree(t.users[seat]) ? null : Object.fromEntries(list.map((what) => [what, Math.max(0, FREE - used(t, seat, what))]));

// Bitta bosishni sarflaydi. false - bepuli tugagan.
async function take(t, seat, what) {
  if (subs.writesFree(t.users[seat])) return true;
  if (used(t, seat, what) >= FREE) {
    // O'yin davomida obuna olgan bo'lishi mumkin.
    const user = await db.getUser(t.users[seat].id);
    if (!subs.writesFree(user)) return false;
    t.users[seat] = user;
    return true;
  }
  t.taps ||= new Map();
  t.taps.set(key(seat, what), used(t, seat, what) + 1);
  return true;
}

module.exports = { FREE, left, take, used };
