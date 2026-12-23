// Rus shashkasi qoidalari (8x8): oddiy tosh orqaga ham uradi, damka uzoqqa
// yuradi, urish majburiy, urish paytida oxirgi qatorga yetgan tosh darhol
// damka bo'lib urishni davom ettiradi, urilgan toshlar yurish tugagach olinadi.
//
// Doska - 64 katak, 0 = a8, 63 = h1. 'w'/'b' - tosh, 'W'/'B' - damka, '' - bo'sh.
const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

function startBoard() {
  return Array.from({ length: 64 }, (_, sq) => {
    const row = sq >> 3;
    if ((row + (sq & 7)) % 2 === 0) return '';
    return row < 3 ? 'b' : row > 4 ? 'w' : '';
  });
}

function step(sq, [dr, dc]) {
  const r = (sq >> 3) + dr;
  const c = (sq & 7) + dc;
  return r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c;
}

const colorOf = (piece) => piece.toLowerCase();
const isKing = (piece) => piece === 'W' || piece === 'B';
const promotes = (piece, sq) => (piece === 'w' && sq < 8) || (piece === 'b' && sq > 55);
const landed = (piece, sq) => (promotes(piece, sq) ? piece.toUpperCase() : piece);

// Bitta urish qadamlari: [{ over, lands: [...] }]
function jumps(board, sq, piece, taken) {
  const res = [];
  for (const dir of DIRS) {
    let over = step(sq, dir);
    if (isKing(piece)) while (over >= 0 && !board[over]) over = step(over, dir);
    if (over < 0 || !board[over] || taken.includes(over)) continue;
    if (colorOf(board[over]) === colorOf(piece)) continue;
    const lands = [];
    let land = step(over, dir);
    while (land >= 0 && !board[land]) {
      lands.push(land);
      if (!isKing(piece)) break;
      land = step(land, dir);
    }
    if (lands.length) res.push({ over, lands });
  }
  return res;
}

function capturesFrom(board, from) {
  const piece = board[from];
  const work = board.slice();
  work[from] = '';
  const res = [];
  const walk = (sq, pc, path, taken) => {
    const options = jumps(work, sq, pc, taken);
    if (!options.length) {
      if (taken.length) res.push({ path, taken, piece: pc });
      return;
    }
    for (const { over, lands } of options) {
      const nextTaken = [...taken, over];
      // Damka urishni davom ettira oladigan katak bo'lsa, aynan o'shanga tushishi shart.
      const going = lands.filter((l) => jumps(work, l, landed(pc, l), nextTaken).length);
      for (const land of going.length ? going : lands) {
        walk(land, landed(pc, land), [...path, land], nextTaken);
      }
    }
  };
  walk(from, piece, [from], []);
  return res;
}

function quietFrom(board, from) {
  const piece = board[from];
  const res = [];
  for (const dir of DIRS) {
    if (!isKing(piece) && dir[0] !== (piece === 'w' ? -1 : 1)) continue;
    let to = step(from, dir);
    while (to >= 0 && !board[to]) {
      res.push({ path: [from, to], taken: [], piece: landed(piece, to) });
      if (!isKing(piece)) break;
      to = step(to, dir);
    }
  }
  return res;
}

function legalMoves(board, turn) {
  const own = [];
  board.forEach((p, sq) => p && colorOf(p) === turn && own.push(sq));
  const captures = own.flatMap((sq) => capturesFrom(board, sq));
  return captures.length ? captures : own.flatMap((sq) => quietFrom(board, sq));
}

function applyMove(board, move) {
  const next = board.slice();
  next[move.path[0]] = '';
  for (const sq of move.taken) next[sq] = '';
  next[move.path.at(-1)] = move.piece;
  return next;
}

module.exports = { startBoard, legalMoves, applyMove, isKing };
