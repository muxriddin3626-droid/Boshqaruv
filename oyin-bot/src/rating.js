// Oʻyinlar reytingi: har oʻyinda eng kuchli 5 kishi. Jonli odam bilan oʻynaganlargina chiqadi.
// Har odam uchun oʻyinlar jadvali qayta oʻqilmaydi: avval oʻynaganlar bir marta yigʻiladi (Turso oʻqilgan qatorni sanaydi).
const db = require('./db');

const KEEP_MS = Number(process.env.RATING_MS ?? 10 * 60 * 1000);
let kept = null; // { at, list }

async function load(kinds) {
  const [players, users] = await Promise.all([
    db.all("SELECT DISTINCT kind, white, black FROM oyin_games WHERE status = 'done' AND white > 0 AND black > 0"),
    db.all(`SELECT id, name, ${kinds.join(', ')} FROM oyin_users WHERE id > 0 AND banned = 0`),
  ]);
  const who = new Map(kinds.map((k) => [k, new Set()]));
  for (const r of players) who.get(r.kind)?.add(r.white).add(r.black);
  return Object.fromEntries(kinds.map((k) => [
    k, users.filter((u) => who.get(k).has(u.id)).sort((a, b) => b[k] - a[k]).slice(0, 5).map((u) => ({ name: u.name, r: u[k] })),
  ]));
}

// Natija: { chess: [{ name, r }], ... }. Koʻp kishi birdan bossa ham baza bir marta oʻqiladi.
function top(kinds, now = Date.now()) {
  if (!kept || now - kept.at >= KEEP_MS) {
    const mine = { at: now, list: load(kinds) };
    mine.list.catch(() => kept === mine && (kept = null));
    kept = mine;
  }
  return kept.list;
}

module.exports = { top };
