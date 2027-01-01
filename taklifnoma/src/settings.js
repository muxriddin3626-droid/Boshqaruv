// Narx, karta va aloqa: admin sahifasida o'zgartiriladi. Bazada yo'q bo'lsa, muhit sozlamalari ishlatiladi.
const db = require('./db');
const { str } = require('./validate');
const Cards = require('../public/cards.js');

let saved = {};
const load = async () => {
  for (const r of await db.all('SELECT key, value FROM settings')) saved[r.key] = r.value;
};
const get = () => ({
  price: Number(saved.price ?? process.env.PRICE) || 0,
  cardPrice: Number(saved.cardPrice ?? process.env.CARD_PRICE) || 10000, // «Sevgi va tabriklar» sahifasi
  oyinPrice: Number(saved.oyinPrice ?? process.env.OYIN_PRICE) || 15000, // ikki kishilik o'yinlar, MUDDAT kunga
  card: saved.card ?? (process.env.PAYMENT_CARD || ''),
  holder: saved.holder ?? (process.env.PAYMENT_HOLDER || ''),
  contact: saved.contact ?? (process.env.CONTACT || ''),
});
async function save(b) {
  const price = Number(String(b.price ?? '').replace(/\s/g, ''));
  const cardPrice = Number(String(b.cardPrice ?? get().cardPrice).replace(/\s/g, ''));
  const oyinPrice = Number(String(b.oyinPrice ?? get().oyinPrice).replace(/\s/g, ''));
  const digits = String(b.card || '').replace(/[\s-]/g, '');
  const holder = str(b.holder, 60);
  if (!Number.isInteger(price) || price < 1000 || price > 100_000_000) return { error: "Narxni so'mda, faqat raqam bilan yozing. Masalan: 50000" };
  if (!Number.isInteger(cardPrice) || cardPrice < 1000 || cardPrice > 100_000_000) return { error: "Tabrik narxini so'mda, faqat raqam bilan yozing. Masalan: 10000" };
  if (!Number.isInteger(oyinPrice) || oyinPrice < 1000 || oyinPrice > 100_000_000) return { error: "O'yin narxini so'mda, faqat raqam bilan yozing. Masalan: 15000" };
  if (!/^\d{16}$/.test(digits)) return { error: "Karta raqami 16 ta raqam bo'lishi kerak" };
  if (!holder) return { error: 'Karta egasining ismini yozing' };
  const next = { price: String(price), cardPrice: String(cardPrice), oyinPrice: String(oyinPrice), card: digits.match(/\d{4}/g).join(' '), holder, contact: str(b.contact, 60) };
  for (const [k, v] of Object.entries(next)) await db.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [k, v]);
  saved = next;
  return {};
}
// Render'da Turso'siz baza vaqtinchalik: admin ogohlantiriladi
const temporary = () => !!process.env.RENDER && !process.env.TURSO_DATABASE_URL;
// Buyurtma narxi turiga qarab
const MUDDAT = 15; // ikki kishilik o'yinlar shuncha kun ochiq turadi
const muddatli = (d) => d.kind === 'tabrik' && Cards.CARDS[d.theme].tur === 'taxta';
const priceOf = (d) => (muddatli(d) ? get().oyinPrice : d.kind === 'tabrik' ? get().cardPrice : get().price);
module.exports = { MUDDAT, muddatli, priceOf, reset: () => (saved = {}), load, get, save, temporary };
