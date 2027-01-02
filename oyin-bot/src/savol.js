// Videodagi savollar: Instagramdagi vaziyat botda ochiladi, odam javobini oʻzi yurib tekshiradi.
// Raqam - video raqami (src/manba.js), havolasi t.me/bot?start=v_42.
const db = require('./db');
const { create } = require('./rules');

const PRIZE = 50;
const HINT = 3; // shuncha xatodan keyin qaysi tosh yurishi aytiladi
const sq = (s) => (8 - Number(s[1])) * 8 + s.charCodeAt(0) - 97;
const path = (s) => s.split('-').map(sq);

// line - oq va qora yurishlari navbat bilan: oxirgisi yutuqni beradi.
const LIST = {
  42: {
    kind: 'chess', icon: '♟', name: 'Shaxmat: kim yutadi?',
    about: 'Qoralarda 2 ta ruh va fil ortiqcha. Lekin yurish oqlarniki va 3 yurishda mot bor.',
    fen: 'r4rk1/pb3Npp/1pn5/8/8/1Q6/P3qPPP/6K1 w - - 0 1', last: 'h5-e2',
    line: ['f7-h6', 'g8-h8', 'b3-g8', 'f8-g8', 'h6-f7'],
    hints: ['Oq ot bilan boshlang: shoh ikki tomondan bosilsin', 'Farzinni ayamang!', 'Ot bilan mot qiling'],
  },
  43: {
    kind: 'checkers', icon: '⚫', name: 'Shashka: kim yutadi?',
    about: 'Oqlar 5 ta, qoralar 7 ta. Lekin yurish oqlarniki va hamma qora toshni urib tugatish mumkin.',
    cells: '............b.b....b........b.b......b..w.w.w.b...........w...w.', last: 'b8-d6',
    line: ['g1-h2', 'f4-d2-b4', 'a3-c5', 'd6-b4', 'h2-f4-d6-f8-h6-d2-a5'],
    hints: ['Oʻng pastdagi oq tosh bilan boshlang va 2 ta tosh bering', 'Endi uring', 'Bitta yurishda 6 ta tosh ketadi!'],
  },
};
const has = (id) => Object.hasOwn(LIST, String(id));

function open(id) {
  if (!has(id)) return null;
  const q = LIST[id];
  const game = create(q.kind);
  if (q.fen) {
    game.chess.load(q.fen);
    game.last = path(q.last);
  } else game.load([...q.cells].map((c) => (c === '.' ? '' : c)), 'w', path(q.last));
  return { id: Number(id), q, game, step: 0, say: '' };
}

const find = (s, moves) => moves.find((m) => m.path.join('-') === path(s).join('-'));
// Boshqa yoʻl bilan ham darrov yutsa, javob toʻgʻri.
function wins(s, id) {
  const copy = open(s.id);
  for (const p of s.q.line.slice(0, s.step)) copy.game.play(find(p, copy.game.moves()).id);
  copy.game.play(id);
  return over(copy);
}
const over = (s) => s.game.over()?.winner === 'w';
// Natija: 'done' | 'ok' | 'no' | null (bunday yurish yoʻq yoki navbat emas).
function move(s, id) {
  if (s.step % 2 || over(s)) return null;
  const m = s.game.moves().find((x) => x.id === id);
  if (!m) return null;
  if (m !== find(s.q.line[s.step], [m]) && !wins(s, id)) return 'no';
  s.game.play(id);
  s.step++;
  return over(s) ? 'done' : 'ok';
}
function reply(s) {
  if (!(s.step % 2) || over(s)) return;
  s.game.play(find(s.q.line[s.step], s.game.moves()).id);
  s.step++;
}

const row = (userId, id) => db.one('SELECT tries, solved FROM oyin_savol WHERE user_id = ? AND id = ?', userId, id);
async function miss(userId, id) {
  await db.run('INSERT INTO oyin_savol (user_id, id, tries) VALUES (?, ?, 1) ON CONFLICT (user_id, id) DO UPDATE SET tries = tries + 1', userId, id);
  return (await row(userId, id)).tries;
}
// Tanga faqat birinchi yechganda beriladi.
async function solved(userId, id) {
  await db.run('INSERT OR IGNORE INTO oyin_savol (user_id, id) VALUES (?, ?)', userId, id);
  const [first] = await db.all('UPDATE oyin_savol SET solved = 1 WHERE user_id = ? AND id = ? AND solved = 0 RETURNING tries', userId, id);
  if (first) await db.run('UPDATE oyin_users SET coins = coins + ? WHERE id = ?', PRIZE, userId);
  return first ? PRIZE : 0;
}
const others = async (id) => (await db.one('SELECT COUNT(*) AS n FROM oyin_savol WHERE id = ? AND solved = 1', id)).n;

function view(s) {
  const { game, q } = s;
  const end = game.over();
  return {
    local: true, kind: q.kind, status: end ? 'done' : 'active', me: 'w', turn: game.turn, board: game.board(), last: game.last, check: game.check(),
    moves: end || s.step % 2 ? [] : game.moves(), winner: end?.winner ?? null, reason: end?.reason ?? null, history: [],
    savol: { id: s.id, about: q.about, say: s.say, coins: s.coins || 0, others: s.others || 0 },
  };
}

module.exports = { LIST, PRIZE, HINT, has, open, move, reply, miss, solved, others, view };
