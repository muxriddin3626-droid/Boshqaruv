// Robot raqiblar. Hisoblash alohida oqimda (worker) - boshqa o'yinlar to'xtab qolmaydi.
const { Worker, isMainThread, parentPort } = require('worker_threads');

if (!isMainThread) {
  const { think } = require('./brain');
  parentPort.on('message', ({ n, kind, state, level }) => parentPort.postMessage({ n, id: think(kind, state, level) }));
} else {
  const db = require('./db');
  const games = require('./games');

  // Manfiy ID - Telegram foydalanuvchisi emas (qarang: games.isRobot).
  // Ismi bor, lekin 🤖 belgisi doim ko'rinadi: odamlar jonli odam bilan
  // o'ynayapman deb o'ylamasligi kerak. Tanishuv bo'limida qatnashmaydi.
  const ROBOTS = {
    easy: [{ id: -1, name: 'Malika 🤖', figure: 'f' }, { id: -2, name: 'Jasur 🤖', figure: 'm' }],
    medium: [{ id: -3, name: 'Nilufar 🤖', figure: 'f' }, { id: -4, name: 'Bekzod 🤖', figure: 'm' }],
    hard: [{ id: -5, name: 'Zarina 🤖', figure: 'f' }, { id: -6, name: 'Sardor 🤖', figure: 'm' }],
    // Faqat ko'p kishilik stollarda joy to'ldiradi.
    davra: [{ id: -7, name: 'Kamola 🤖', figure: 'f' }, { id: -8, name: 'Otabek 🤖', figure: 'm' }, { id: -9, name: 'Sevara 🤖', figure: 'f' }, { id: -10, name: 'Jamshid 🤖', figure: 'm' }],
  };
  const levelOf = (id) => Object.keys(ROBOTS).find((k) => ROBOTS[k].some((r) => r.id === id));
  const pick = (level) => ROBOTS[level][Math.floor(Math.random() * ROBOTS[level].length)].id;
  const DELAY_MS = 700;

  let worker = null;
  let counter = 0;
  const waiting = new Map();

  function getWorker() {
    if (worker) return worker;
    const w = new Worker(__filename);
    w.unref();
    w.on('message', ({ n, id }) => {
      waiting.get(n)?.(id);
      waiting.delete(n);
    });
    w.on('error', (e) => console.error('Robot xatosi:', e));
    w.on('exit', () => {
      worker = null;
      for (const done of waiting.values()) done(null);
      waiting.clear();
    });
    worker = w;
    return w;
  }

  function ask(g, level) {
    return new Promise((resolve) => {
      const n = ++counter;
      waiting.set(n, resolve);
      getWorker().postMessage({ n, kind: g.kind, state: g.engine.state(), level });
    });
  }

  async function play(g) {
    const color = g.engine.turn;
    const id = g.players[color];
    if (g.status !== 'active' || !games.isRobot(id) || g.thinking) return;
    g.thinking = true;
    await new Promise((r) => setTimeout(r, DELAY_MS));
    let move = g.status === 'active' && (await ask(g, levelOf(id)));
    // Worker qulab tushsa ham o'yin to'xtamasin.
    if (move === null) move = g.engine.moves()[0].id;
    g.thinking = false;
    if (move) games.move(g, color, move);
  }

  async function init() {
    for (const { id, name, figure } of Object.values(ROBOTS).flat()) {
      await db.touchUser({ id, first_name: name });
      await db.setUser(id, { figure });
    }
    games.events.on('update', (g) => play(g).catch((e) => console.error('Robot yurmadi:', e)));
  }

  // Kutib qolgan o'yinchiga reytingiga mos robot.
  const forRating = (rating) => pick(rating < 1150 ? 'easy' : rating < 1350 ? 'medium' : 'hard');

  module.exports = { init, pick, forRating };
}
