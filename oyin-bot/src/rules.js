// Shaxmat va shashka uchun bir xil interfeys:
//   turn    - 'w' | 'b'
//   board() - 64 katak: '' yoki 'wk', 'bp' ... (shashkada 'wm' - tosh, 'wd' - damka)
//   moves() - [{ id, path: [katak, ...], promo? }]
//   play(id) - yurish qonuniy bo'lsa true
//   over()  - null yoki { winner: 'w' | 'b' | null, reason }
const { Chess } = require('chess.js');
const draughts = require('./draughts');

const toSq = (name) => (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;
const other = (color) => (color === 'w' ? 'b' : 'w');

class ChessGame {
  constructor() {
    this.chess = new Chess();
    this.last = null;
  }

  get turn() {
    return this.chess.turn();
  }

  // Robot uchun joriy holat.
  state() {
    return this.chess.fen();
  }

  board() {
    return this.chess.board().flat().map((p) => (p ? p.color + p.type : ''));
  }

  #list() {
    return this.chess.moves({ verbose: true }).map((m) => {
      const path = [toSq(m.from), toSq(m.to)];
      return { id: path.join('-') + (m.promotion || ''), path, promo: m.promotion, san: m.san };
    });
  }

  moves() {
    return this.#list().map(({ id, path, promo }) => ({ id, path, promo }));
  }

  play(id) {
    const move = this.#list().find((m) => m.id === id);
    if (!move) return false;
    this.chess.move(move.san);
    this.last = move.path;
    return true;
  }

  check() {
    if (!this.chess.inCheck()) return -1;
    return this.board().indexOf(`${this.turn}k`);
  }

  over() {
    if (this.chess.isCheckmate()) return { winner: other(this.turn), reason: 'mat' };
    if (this.chess.isStalemate()) return { winner: null, reason: 'pat' };
    if (this.chess.isThreefoldRepetition()) return { winner: null, reason: 'takror' };
    if (this.chess.isDraw()) return { winner: null, reason: 'durang' };
    return null;
  }

  // Vaqti tugagan o'yinchining raqibida yolg'iz shoh qolgan bo'lsa, u yuta olmaydi.
  canWin(color) {
    return this.board().some((p) => p[0] === color && p[1] !== 'k');
  }
}

class DraughtsGame {
  constructor() {
    this.cells = draughts.startBoard();
    this.turn = 'w';
    this.last = null;
    this.kingPlies = 0;
    this.seen = new Map();
    this.#update();
  }

  #update() {
    this.legal = draughts.legalMoves(this.cells, this.turn);
    const key = this.turn + this.cells.map((c) => c || '.').join('');
    this.repeats = (this.seen.get(key) || 0) + 1;
    this.seen.set(key, this.repeats);
  }

  state() {
    return { cells: this.cells, turn: this.turn };
  }

  board() {
    return this.cells.map((p) => (p ? p.toLowerCase() + (draughts.isKing(p) ? 'd' : 'm') : ''));
  }

  moves() {
    return this.legal.map((m) => ({ id: m.path.join('-'), path: m.path }));
  }

  play(id) {
    const move = this.legal.find((m) => m.path.join('-') === id);
    if (!move) return false;
    const quietKing = draughts.isKing(this.cells[move.path[0]]) && !move.taken.length;
    this.kingPlies = quietKing ? this.kingPlies + 1 : 0;
    this.cells = draughts.applyMove(this.cells, move);
    this.last = move.path;
    this.turn = other(this.turn);
    this.#update();
    return true;
  }

  check() {
    return -1;
  }

  over() {
    if (!this.legal.length) return { winner: other(this.turn), reason: 'yutuq' };
    if (this.repeats >= 3) return { winner: null, reason: 'takror' };
    if (this.kingPlies >= 30) return { winner: null, reason: 'durang' };
    return null;
  }

  canWin() {
    return true;
  }
}

const KINDS = { chess: ChessGame, checkers: DraughtsGame };

module.exports = { create: (kind) => new KINDS[kind](), other, KINDS };
