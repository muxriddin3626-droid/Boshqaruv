// Kunlik jumboq: hammaga bir xil, bir yurishda mot. Holatlar - Lichess ochiq bazasidan (CC0).
const db = require('./db');
const { create } = require('./rules');
const { dayOf, DAY_MS } = require('./rewards');
const BANK = require('./jumboqlar.json');

const PRIZE = [30, 15, 5]; // birinchi, ikkinchi, keyingi urinishlar uchun
const WEEK = 50; // har 7 kun ketma-ketlikka
const HINT = 3; // shuncha xatodan keyin qaysi tosh yurishi ko'rsatiladi

const number = (day) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
const pick = (day) => BANK[number(day) % BANK.length];
const sq = (s) => (8 - Number(s[1])) * 8 + s.charCodeAt(0) - 97;

function open(day) {
  const [fen, was] = pick(day);
  const g = create('chess');
  g.chess.load(`${fen} 0 1`);
  g.last = [sq(was), sq(was.slice(2))];
  return g;
}
let solved = {};
function answer(day) {
  if (solved.day === day) return solved.move;
  const move = open(day).moves().find(({ id }) => {
    const g = open(day);
    g.play(id);
    return g.over()?.reason === 'mat';
  });
  solved = { day, move };
  return move;
}

const row = (id, day) => db.one('SELECT * FROM oyin_puzzles WHERE user_id = ? AND day = ?', id, day);

// Ketma-ket yechilgan kunlar. Bugungisi hali yechilmagan bo'lsa ham, kechagisi uzilmaydi.
async function streak(id, now = Date.now()) {
  const days = new Set((await db.all('SELECT day FROM oyin_puzzles WHERE user_id = ? AND solved = 1 ORDER BY day DESC LIMIT 400', id)).map((r) => r.day));
  let n = 0;
  for (let at = days.has(dayOf(now)) ? now : now - DAY_MS; days.has(dayOf(at)); at -= DAY_MS) n++;
  return n;
}

async function view(id, now = Date.now()) {
  const day = dayOf(now);
  const mine = await row(id, day);
  const { n } = await db.one('SELECT COUNT(*) AS n FROM oyin_puzzles WHERE day = ? AND solved = 1', day);
  const g = open(day);
  const turn = g.turn;
  const best = answer(day);
  if (mine?.solved) g.play(best.id);
  return {
    day, turn, board: g.board(), last: g.last, tries: mine?.tries || 0, solved: Boolean(mine?.solved), streak: await streak(id, now), others: n,
    moves: mine?.solved ? [] : g.moves(), hint: !mine?.solved && mine?.tries >= HINT ? best.path[0] : null, prize: PRIZE, week: WEEK,
  };
}

// Natija: { ok, coins, bonus, why } yoki null (yurish noto'g'ri yoki bugun yechilgan).
async function solve(id, move, now = Date.now()) {
  const day = dayOf(now);
  const g = open(day);
  if (!g.play(String(move))) return null;
  const ok = g.over()?.reason === 'mat';
  await db.run('INSERT OR IGNORE INTO oyin_puzzles (user_id, day) VALUES (?, ?)', id, day);
  const [done] = await db.all('UPDATE oyin_puzzles SET tries = tries + 1, solved = ? WHERE user_id = ? AND day = ? AND solved = 0 RETURNING tries', ok ? 1 : 0, id, day);
  if (!done) return null;
  if (!ok) return { ok, why: g.check() >= 0 ? 'Shoh bor, lekin raqib qutulib ketadi.' : 'Bu yurishda shohga hujum ham yoʻq.' };
  const n = await streak(id, now);
  const coins = PRIZE[Math.min(done.tries, PRIZE.length) - 1];
  const bonus = n % 7 === 0 ? WEEK : 0;
  await db.run('UPDATE oyin_users SET coins = coins + ? WHERE id = ?', coins + bonus, id);
  return { ok, coins, bonus };
}

const methods = (fail) => ({
  puzzle: (me) => view(me.id),
  async solve(me, { move }) {
    const got = (await solve(me.id, move)) || fail('Bugungi jumboq yechilgan. Ertaga yangisi chiqadi!');
    return { got, puzzle: await view(me.id), total: (await db.getUser(me.id)).coins };
  },
});

module.exports = { BANK, pick, open, answer, view, solve, streak, methods };
