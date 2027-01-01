// "Ustozlar yoʻli": 20 ta kompyuter raqib, eng oddiysidan eng kuchlisigacha. Shaxmat va shashkada alohida yoʻl.
// Hammasi 🤖 belgili (src/robot.js), yutgan odam keyingi bosqichga oʻtadi.
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const rewards = require('./rewards');
const robot = require('./robot');

const KINDS = { chess: ['♟', 'Shaxmat'], checkers: ['⚫', 'Shashka'] };
const MASTERS = robot.LADDER;
const STEPS = MASTERS.length;
const prize = (step) => 10 + step * 5 + (step % 5 ? 0 : 50);
const LAST = ['frame', 'usta']; // oxirgi ustozni yengganga, sotilmaydi

const at = async (userId, kind) => (await db.one('SELECT step FROM oyin_ustoz WHERE user_id = ? AND kind = ?', userId, kind))?.step || 0;

// Natija: 'started' | 'playing'. step - qaysi ustoz; berilmasa navbatdagisi, oʻtilganini qayta oʻynasa ham boʻladi.
async function play(userId, kind, step) {
  const done = await at(userId, kind);
  const n = Number.isInteger(step) && step >= 1 && step <= done ? step : Math.min(done + 1, STEPS);
  return lobby.against(userId, kind, MASTERS[n - 1].id);
}

// Tugagan oʻyin. Natija: { step, coins, item, last } - yangi bosqich oʻtildi, boʻlmasa null.
async function ended(g) {
  const c = games.isRobot(g.players.w) ? 'b' : 'w';
  const step = robot.stepOf(g.players[c === 'w' ? 'b' : 'w']);
  if (!step || g.status !== 'done' || g.winner !== c) return null;
  const id = g.players[c];
  await db.run('INSERT OR IGNORE INTO oyin_ustoz (user_id, kind, step) VALUES (?, ?, 0)', id, g.kind);
  // Bosqich faqat navbati bilan va bir marta oʻtiladi.
  const [row] = await db.all('UPDATE oyin_ustoz SET step = ? WHERE user_id = ? AND kind = ? AND step = ? RETURNING step', step, id, g.kind, step - 1);
  if (!row) return null;
  const coins = prize(step);
  await db.run('UPDATE oyin_users SET coins = coins + ? WHERE id = ?', coins, id);
  const last = step === STEPS;
  return { step, coins, last, item: last && (await rewards.give(id, ...LAST)) ? rewards.nameOf(...LAST) : null };
}

const text = (r) => (r ? `🏅 ${r.step}-bosqich oʻtildi: +${r.coins} 🪙${r.item ? ` va ${r.item}` : ''}` : '');

function methods(fail) {
  return {
    async ustoz(me) {
      return {
        steps: { chess: await at(me.id, 'chess'), checkers: await at(me.id, 'checkers') }, kinds: KINDS,
        list: MASTERS.map(({ name, figure }, i) => ({ name, figure, coins: prize(i + 1) })), last: rewards.nameOf(...LAST),
      };
    },
    async ustozplay(me, { kind, step }) {
      if (!Object.hasOwn(KINDS, kind)) fail('Oʻyinni tanlang.');
      await play(me.id, kind, step);
      return { game: games.activeOf(me.id)?.id || fail('Sizda boshqa oʻyin ketyapti. Avval uni tugating.') };
    },
  };
}

module.exports = { KINDS, STEPS, LAST, prize, at, play, ended, text, methods };
