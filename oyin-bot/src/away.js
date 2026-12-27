// Oʻyin oynasini X bilan yopib ketganlar: oʻyin orqasidan yurib ketavermaydi.
// Robot bilan oʻyin jim yopiladi, odam bilan oʻyinda qaytmagan yutqazadi, davra stolida oʻrniga kompyuter qoladi.
// Aloqa uzilib qolgan boʻlishi ham mumkin, shuning uchun qaytishga vaqt beriladi va bot bir marta yozadi.
const games = require('./games');
const party = require('./party');

const WARN_MS = 5 * 1000; // sahifa qayta ulanib olsa, xabar bormaydi
const ROBOT_MS = 30 * 1000;
const HUMAN_MS = 60 * 1000;

const gone = new Map(); // `${id}:${stol}` -> { room, id, at, told, message }
let say = { warn: async () => null, over: () => {} };

const isTable = (r) => Array.isArray(r.seats);
const seatOf = (r, id) => (isTable(r) ? party.seatOf(r, id) : games.colorOf(r, id));
const activeOf = (id) => games.activeOf(id) || party.activeOf(id);
// Yolgʻiz odam va robotlar. Turnirda raqib robot boʻlsa ham oddiy magʻlubiyat.
const solo = (r) => (isTable(r) ? party.present(r).length < 2 : r.robot && !r.tour);
const limit = (r) => (solo(r) ? ROBOT_MS : HUMAN_MS);

function left(room, id, now = Date.now()) {
  if (room && id > 0 && ['open', 'waiting', 'active'].includes(room.status)) gone.set(`${id}:${room.id}`, { room, id, at: now, told: false, message: null });
}
const isAway = (room, id) => gone.has(`${id}:${room.id}`);

// Oʻyindan chiqish. Natija: 'closed' (yopildi) | 'lost' (yutqazdi) | 'left' (oʻrniga kompyuter) | null
async function quit(room, id) {
  if (activeOf(id) !== room) return null;
  const alone = solo(room);
  if (isTable(room)) {
    await party.leave(id);
    return alone ? 'closed' : 'left';
  }
  if (alone) {
    await games.drop(room);
    return 'closed';
  }
  await games.quit(room, games.colorOf(room, id));
  return 'lost';
}

async function tick(now = Date.now()) {
  for (const [key, x] of [...gone]) {
    const { room, id } = x;
    if (activeOf(id) !== room || room.online?.(seatOf(room, id))) {
      gone.delete(key);
      continue;
    }
    if (room.status !== 'active') { // hali boshlanmagan: vaqt boshlanganidan sanaladi, u haqda botning oʻz xabari bor
      Object.assign(x, { at: now, told: true });
      continue;
    }
    if (now - x.at >= limit(room)) {
      gone.delete(key);
      const how = await quit(room, id);
      if (how) say.over(id, room, how, x.message);
    } else if (!x.told && now - x.at >= WARN_MS) {
      x.told = true;
      x.message = (await say.warn(id, room, Math.round((limit(room) - (now - x.at)) / 1000)))?.message_id || null;
    }
  }
}

module.exports = { left, isAway, quit, solo, tick: (now) => tick(now).catch((e) => console.error('Chiqib ketgan odam oʻyini yopilmadi:', e.message)), setSay: (x) => (say = x) };
