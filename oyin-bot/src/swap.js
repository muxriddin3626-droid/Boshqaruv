// Doska oʻyinlari: kimdir raqib qidirsa, shu oʻyinni robot bilan oʻynab turgan odamga "jonli raqib keldi" deb soʻraladi.
// Rozi boʻlsa robot oʻyini yopiladi va ikkalasi yangi oʻyinni 0 dan boshlaydi. Oʻzicha hech qachon almashtirilmaydi.
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');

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
    return null;
  }
  if (await lobby.swap(g, guest)) return 'started';
  if (g.visitor === guest) show(g, null);
  return 'late';
}

lobby.events.on('wait', (id, kind) => invite(id, kind).catch((e) => console.error('Jonli raqib taklif qilinmadi:', e.message)));
lobby.events.on('stop', (id) => forget([id]));
games.events.on('start', (g) => forget(Object.values(g.players)));

module.exports = { answer };
