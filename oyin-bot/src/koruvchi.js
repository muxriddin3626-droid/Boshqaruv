// Jonli oʻyinni tomosha qilish. Faqat hamma narsasi ochiq doskalar: karta, domino va kemalar koʻrsatilmaydi.
const db = require('./db');
const games = require('./games');
const gender = require('./gender');
const daily = require('./daily');

const KINDS = ['chess', 'checkers', 'four', 'nardi', 'gomoku'];
const CHEERS = ['👏', '😮', '😂', '🔥']; // yurak va gul yoʻq: ular oʻyinchilarning oʻzi uchun
const MOST = 10; // bir oʻyinda bir odam bosadigan stiker

const can = (g) => Boolean(g && g.status === 'active' && KINDS.includes(g.kind) && g.moves.length);

// Tomoshabinga beriladigan holat: ism, odamcha va doska. Rasm, suhbat va ID yoʻq.
function view(g, eyes) {
  const me = games.isRobot(g.players.w) ? 'b' : 'w';
  const v = games.view(g, me);
  const person = (c) => ({ name: g.users[c].name, figure: gender.figure(g.users[c]), photo: null, level: v.players[c].level, rating: v.players[c].rating, frame: v.players[c].frame });
  return {
    watch: true, eyes, kind: g.kind, status: g.status, me, turn: v.turn, board: v.board, last: v.last, check: v.check, extra: v.extra, moves: [],
    clock: v.clock, players: { w: person('w'), b: person('b') }, winner: g.winner, reason: g.reason, robot: g.robot, reactions: CHEERS,
  };
}

// Avval ikki odam oʻynayotgani, keyin koʻproq yurilgani. Oʻzi oʻynayotgani va bloklashganlar chiqmaydi.
async function list(userId) {
  const open = games.running().filter((g) => can(g) && !games.colorOf(g, userId)).sort((a, b) => a.robot - b.robot || b.moves.length - a.moves.length).slice(0, 30);
  const people = [...new Set(open.flatMap((g) => Object.values(g.players)).filter((id) => !games.isRobot(id)))];
  const shut = new Set();
  if (people.length) {
    const marks = people.map(() => '?').join(',');
    for (const r of await db.all(`SELECT from_id, to_id FROM oyin_blocks WHERE (from_id = ? AND to_id IN (${marks})) OR (to_id = ? AND from_id IN (${marks}))`, userId, ...people, userId, ...people)) shut.add(r.from_id === userId ? r.to_id : r.from_id);
  }
  return open.filter((g) => !Object.values(g.players).some((id) => shut.has(id)));
}

const card = (g) => {
  const [icon, name] = daily.GAMES[g.kind];
  return { id: g.id, icon, name, robot: g.robot, moves: g.moves.length, who: ['w', 'b'].map((c) => g.users[c].name) };
};
const methods = () => ({ jonli: async (me) => ({ games: (await list(me.id)).slice(0, 12).map(card) }) });

module.exports = { KINDS, CHEERS, MOST, can, view, list, methods };
