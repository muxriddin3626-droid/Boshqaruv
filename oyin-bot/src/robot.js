// Robot raqiblar. Hisoblash alohida oqimda (worker) - boshqa o'yinlar to'xtab qolmaydi.
const { Worker, isMainThread, parentPort } = require('worker_threads');

if (!isMainThread) {
  const { think } = require('./brain');
  parentPort.on('message', ({ n, kind, state, level }) => parentPort.postMessage({ n, id: think(kind, state, level) }));
} else {
  const db = require('./db');
  const games = require('./games');
  const starter = require('./starter');
  const { hopeless } = require('./brain');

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
  // Odam ko'payguncha yordam beradi: raqib topilmaganda va davra stollarida o'ynaydi.
  // Admin bo'limidan o'chiriladi. Kuchi o'zgaruvchan (qarang: levelFor).
  const EXTRA = [
    { id: -11, name: 'Dilnoza 🤖', figure: 'f' }, { id: -12, name: 'Aziza 🤖', figure: 'f' }, { id: -13, name: 'Shahzoda 🤖', figure: 'f' },
    { id: -14, name: 'Bobur 🤖', figure: 'm' }, { id: -15, name: 'Doston 🤖', figure: 'm' }, { id: -16, name: 'Sherzod 🤖', figure: 'm' },
  ];
  // "Ustozlar yoʻli" (src/ustoz.js): 20 ta raqib, kuchi tartib raqami bilan oʻsadi. Boshqa joyda oʻynamaydi.
  const LADDER = ['Shogird Anvar m', 'Quvnoq Lola f', 'Chaqqon Temur m', 'Sinchkov Gulnoza f', 'Botir polvon m', 'Dono Feruza f', 'Epchil Ravshan m', 'Ziyrak Munisa f', 'Sobir aka m', 'Zukko Oydin f',
    'Toʻlqin sarkarda m', 'Hushyor Barno f', 'Matonatli Islom m', 'Farosatli Zilola f', 'Chempion Rustam m', 'Malika Nodira f', 'Ustoz Karim m', 'Ustoz Saodat f', 'Katta ustoz Hamid m', 'Buyuk ustoz Alpomish m',
  ].map((x, i) => ({ id: -21 - i, name: `${x.slice(0, -2)} 🤖`, figure: x.at(-1) }));
  const stepOf = (id) => (id <= -21 && id > -21 - LADDER.length ? -20 - id : 0);
  const SETTING = 'extra_robots';
  let extra = true;
  const levelOf = (id) => Object.keys(ROBOTS).find((k) => ROBOTS[k].some((r) => r.id === id));
  const pick = (level) => ROBOTS[level][Math.floor(Math.random() * ROBOTS[level].length)].id;
  // Har yurishga 10 soniyacha. Nardida bitta navbatda bir necha tosh suriladi, shuning uchun u tezroq.
  // Soati kamaysa tezlashadi: robot vaqtdan yutqazib qoʻymasin.
  const SPEED = Number(process.env.ROBOT_PACE) || 1; // testlar uchun
  const delayOf = (g, color) => Math.min(g.kind === 'nardi' ? 4000 + Math.random() * 1000 : 9000 + Math.random() * 1000, g.clock[color] / 12) * SPEED;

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

  // Robotlar ataylab kuchsiz: odam zerikib yoki xafa boʻlib ketmasin. "Oʻrta" va "Kuchli"ni odam oʻzi tanlaydi.
  const OWN = { medium: 'easy', hard: 'medium' };
  const STREAK = 3;

  // Ketma-ket shuncha marta robotni yutgan odamga keyingisi sal qiyinroq, qolganlarga eng yengili.
  async function fairLevel(g) {
    const me = Object.values(g.players).find((id) => !games.isRobot(id));
    const last = await db.all(
      `SELECT white, winner FROM oyin_games WHERE kind = ? AND status = 'done' AND id != ?
         AND ((white = ? AND black < 0) OR (black = ? AND white < 0)) ORDER BY created_at DESC LIMIT ?`,
      g.kind, g.id, me, me, STREAK
    );
    return last.length === STREAK && last.every((x) => x.winner === (x.white === me ? 'w' : 'b')) ? 'easy' : 'gentle';
  }

  async function levelFor(g, id) {
    if (stepOf(id)) return `y${stepOf(id)}`;
    const own = OWN[levelOf(id)];
    if (own) return own;
    const me = Object.values(g.players).find((x) => !games.isRobot(x));
    return me && starter.soft(await db.getUser(me)) ? 'gentle' : fairLevel(g);
  }

  async function play(g) {
    const color = g.engine.turn;
    const id = g.players[color];
    if (g.status !== 'active' || !games.isRobot(id) || g.thinking) return;
    g.thinking = true;
    await new Promise((r) => setTimeout(r, delayOf(g, color)));
    g.level ||= await levelFor(g, id).catch(() => 'gentle');
    if (g.status === 'active' && (g.level === 'gentle' || stepOf(id)) && g.kind === 'chess' && hopeless(g.engine.state())) {
      g.thinking = false;
      return games.resign(g, color);
    }
    let move = g.status === 'active' && (await ask(g, g.level));
    // Worker qulab tushsa ham o'yin to'xtamasin.
    if (move === null) move = g.engine.moves()[0].id;
    g.thinking = false;
    if (move) games.move(g, color, move);
  }

  async function init() {
    for (const { id, name, figure } of [...Object.values(ROBOTS).flat(), ...EXTRA, ...LADDER]) {
      await db.touchUser({ id, first_name: name });
      await db.setUser(id, { figure });
    }
    extra = (await db.one('SELECT value FROM oyin_settings WHERE key = ?', SETTING))?.value !== '0';
    games.events.on('update', (g) => play(g).catch((e) => console.error('Robot yurmadi:', e)));
  }

  // Kutib qolgan o'yinchiga reytingiga mos robot.
  const forRating = (rating) => pick(rating < 1150 ? 'easy' : rating < 1350 ? 'medium' : 'hard');

  // Raqib topilmaganda: qo'shimcha robotlar yoqilgan bo'lsa, o'shalardan biri.
  const forQueue = (rating) => (extra ? EXTRA[Math.floor(Math.random() * EXTRA.length)].id : forRating(rating));
  // Davra stollarida bo'sh joyga o'tiradiganlar.
  const seats = () => [...Object.values(ROBOTS).flat(), ...(extra ? EXTRA : [])].map((r) => r.id);

  async function setExtra(on) {
    await db.run('INSERT OR REPLACE INTO oyin_settings (key, value) VALUES (?, ?)', SETTING, on ? '1' : '0');
    extra = on;
  }

  module.exports = { LADDER, stepOf, init, pick, forRating, forQueue, seats, fairLevel, levelFor, setExtra, extraOn: () => extra, EXTRA: EXTRA.map((r) => r.id) };
}
