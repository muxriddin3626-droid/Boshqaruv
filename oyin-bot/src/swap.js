// Kimdir raqib qidirsa, shu oʻyinni robot bilan oʻynab turgan odamga "jonli raqib keldi" deb soʻraladi.
// Rozi boʻlsa robot oʻyini yopiladi va ikkalasi yangi oʻyinni 0 dan boshlaydi. Oʻzicha hech qachon almashtirilmaydi.
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const party = require('./party');

const robotGame = (g) => g.robot && !g.tour && g.status === 'active';
const hostOf = (g) => (games.isRobot(g.players.w) ? 'b' : 'w');

function show(g, visitor) {
  g.visitor = visitor;
  games.events.emit('update', g);
}

// Doskasi ochiq turgan, hali "yoʻq" demagan odam. Yangi boshlaganlar oldinda: ular kam narsa yoʻqotadi.
async function invite(id, kind) {
  const list = games.running().filter((g) => g.kind === kind && robotGame(g) && !g.alone && !g.visitor && g.online?.(hostOf(g)));
  for (const g of list.sort((a, b) => a.moves.length - b.moves.length)) {
    const host = g.players[hostOf(g)];
    if (host === id || (await db.blocked(host, id))) continue;
    if (!(await lobby.hold(id, kind))) return; // qidiruv toʻxtadi yoki raqib topildi
    if (robotGame(g) && !g.visitor && !g.alone) return show(g, id);
  }
}

// Kelgan odam ketdi yoki boshqa oʻyinga tushdi.
function forget(ids) {
  for (const g of games.running()) if (g.visitor && ids.includes(g.visitor)) show(g, null);
}

// Natija: 'started' | 'late' (kelgan odam kutmagan) | null
async function answer(g, color, yes) {
  const guest = g.visitor;
  if (!guest || !robotGame(g) || hostOf(g) !== color) return null;
  if (!yes) {
    g.alone = true; // bu oʻyinda boshqa soʻralmaydi
    show(g, null);
    await invite(guest, g.kind); // balki boshqasi rozidir
    return null;
  }
  if (await lobby.swap(g, guest)) return 'started';
  if (g.visitor === guest) show(g, null);
  return 'late';
}

lobby.events.on('wait', (id, kind) => invite(id, kind).catch((e) => console.error('Jonli raqib taklif qilinmadi:', e.message)));
lobby.events.on('stop', (id) => forget([id]));
games.events.on('start', (g) => forget(Object.values(g.players)));

// ---------- Davra stollari ----------

function point(t, other) {
  t.visitor = other;
  party.events.emit('update', t);
}

// Ochiq stolda sahifasini ochib kutayotgan odam bor: shu oʻyinni robotlar bilan yolgʻiz oʻynayotganlardan biriga aytiladi.
// 3-4 kishilik stolda joylar soni boshqacha boʻlsa ham boʻladi: gap jonli raqibda.
async function inviteTable(other) {
  if (!other.open || other.status !== 'open' || other.asked) return;
  other.asked = true;
  for (const t of party.active()) {
    const free = () => t.kind === other.kind && party.alone(t) && !t.lonely && !t.visitor && t.online?.(party.seatOf(t, party.present(t)[0]));
    if (!free() || (await party.clash(other, party.present(t)[0])) || !free()) continue;
    if (!party.hold(other, 12000)) return;
    return point(t, other);
  }
  other.asked = false;
}

// Natija: yangi stol | 'late' | null
async function answerTable(t, i, yes) {
  const other = t.visitor;
  if (!other || t.status !== 'active' || party.present(t)[0] !== t.seats[i]) return null;
  if (!yes) {
    t.lonely = true;
    point(t, null);
    other.asked = false;
    await inviteTable(other);
    return null;
  }
  t.visitor = null;
  if (await party.merge(t, other)) return other;
  party.events.emit('update', t);
  return 'late';
}

party.events.on('here', (t) => inviteTable(t).catch((e) => console.error('Stolga jonli raqib taklif qilinmadi:', e.message)));
// Kutayotgan stol boshlandi, toʻldi yoki yopildi.
party.events.on('update', (other) => {
  if (other.asked && other.status !== 'open') for (const t of party.active()) if (t.visitor === other) point(t, null);
});

module.exports = { answer, answerTable };
