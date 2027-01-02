// Bitta telefonda ikki kishi: server faqat qoidalarni tekshiradi, yurishlar
// ro'yxati telefonning o'zida saqlanadi. Reyting va vaqt hisoblanmaydi.
const rules = require('./rules');

const MAX_MOVES = 1000;

function open(kind, moves, seed) {
  // Qo'li yashirin o'yinni bitta telefonda o'ynab bo'lmaydi.
  if (!Object.hasOwn(rules.KINDS, kind) || rules.KINDS[kind].hidden) return null;
  const l = { kind, engine: rules.create(kind, `local:${String(seed).slice(0, 64)}`), moves: [], over: null };
  for (const id of Array.isArray(moves) ? moves.slice(0, MAX_MOVES) : []) if (!move(l, id)) break;
  return l;
}

function move(l, id) {
  if (l.over || l.moves.length >= MAX_MOVES || !l.engine.play(id)) return false;
  l.moves.push(id);
  l.over = l.engine.over();
  return true;
}

function view(l) {
  const { engine, over } = l;
  return {
    local: true, kind: l.kind, status: over ? 'done' : 'active', me: engine.turn, turn: engine.turn,
    board: engine.board(), last: engine.last, check: engine.check(), moves: over ? [] : engine.moves(),
    extra: engine.extra?.(), winner: over?.winner ?? null, reason: over?.reason ?? null, history: l.moves,
  };
}

module.exports = { open, move, view };
