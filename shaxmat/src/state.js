import { Chess } from 'chess.js';

// Har bir o'yinchi ("h" - chaqirgan, "g" - mehmon) o'zining to'liq hujjatini yuboradi.
// Ikkala hujjatdan bitta o'yin holati yig'iladi, shu sabab yo'qolgan xabar xavfli emas.
export const other = r => (r === 'h' ? 'g' : 'h');
const flip = c => (c === 'w' ? 'b' : 'w');
export const newGame = n => ({ n, moves: [], end: null });
export const colorOf = (role, c0, n) => ((role === 'h') === (n % 2 === 1) ? c0 : flip(c0));

export function replay(moves) {
  const c = new Chess();
  try { for (const m of moves) c.move(m); } catch { return null; }
  return c;
}

export function result(game, c0) {
  if (game.end) return game.end.t === 'draw' ? { draw: 'Kelishuvga ko‘ra' }
    : { win: other(game.end.by), why: 'Raqib taslim bo‘ldi' };
  const c = replay(game.moves);
  if (c.isCheckmate()) return { win: colorOf('h', c0, game.n) === c.turn() ? 'g' : 'h', why: 'Mot' };
  if (c.isStalemate()) return { draw: 'Pat' };
  if (c.isInsufficientMaterial()) return { draw: 'Mot qilishga dona yetmaydi' };
  if (c.isThreefoldRepetition()) return { draw: 'Holat uch marta takrorlandi' };
  if (c.isDrawByFiftyMoves()) return { draw: '50 yurish qoidasi' };
  return null;
}

const isPrefix = (a, b) => a.length <= b.length && a.every((m, i) => m === b[i]);

// from: hujjat egasi; me: men kimman (null - tomoshabin); offered: men durang taklif qilganmanmi.
export function merge(cur, inc, { from, me, c0, offered }) {
  if (!inc || !Array.isArray(inc.moves) || !Number.isInteger(inc.n) || inc.n < cur.n) return cur;
  if (inc.n > cur.n) return replay(inc.moves) ? { n: inc.n, moves: inc.moves, end: inc.end || null } : cur;
  let { moves, end } = cur;
  if (inc.moves.length > moves.length && isPrefix(moves, inc.moves)) {
    // Raqib faqat o'z navbatidagi bitta yurishni qo'sha oladi (meniki bo'sh bo'lsa - holat tiklanmoqda).
    const extra = inc.moves.length - moves.length;
    const mover = moves.length % 2 ? 'b' : 'w';
    const ok = !me || from === me || !moves.length || (extra === 1 && mover === colorOf(from, c0, cur.n));
    if (ok && replay(inc.moves)) moves = inc.moves;
  } else if (!isPrefix(inc.moves, moves) && from === 'h' && replay(inc.moves)) {
    moves = inc.moves;
  }
  const e = inc.end;
  if (e) {
    const ok = !me || from === me || (e.t === 'resign' && e.by === from) || (e.t === 'draw' && offered);
    if (ok && (!end || from === 'h')) end = e;
  }
  return { n: cur.n, moves, end };
}

// Durang taklifi raqib keyingi yurishini qilguncha amal qiladi.
export function offerActive(doc, role, game, c0) {
  const o = doc?.offer;
  if (!o || o.n !== game.n || game.end) return false;
  const opp = colorOf(other(role), c0, game.n);
  return !game.moves.some((_, i) => i >= o.ply && (i % 2 ? 'b' : 'w') === opp);
}
