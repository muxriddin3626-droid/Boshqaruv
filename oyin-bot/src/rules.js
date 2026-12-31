// Barcha o'yinlar uchun bir xil interfeys:
//   turn    - 'w' | 'b'
//   board() - 64 katak: '' yoki 'wk', 'bp' ... (shashkada 'wm' - tosh, 'wd' - damka);
//             to'rtta qatorda 42 katak: 'wf' - qizil, 'bf' - sariq;
//             nardida 24 xona + 2 ta chiqqanlar soni: 'w3' - uchta oq tosh
//   moves() - [{ id, path: [katak, ...], promo? }]
//   play(id) - yurish qonuniy bo'lsa true
//   extra(rang, ochiqmi) - o'yinga xos ma'lumot. Yashirin o'yinlarda (hidden) raqibning
//             qo'li faqat o'yin tugagach (ochiqmi = true) beriladi
//   state() - robotga beriladigan holat, yashirin narsalarsiz
//   over()  - null yoki { winner: 'w' | 'b' | null, reason }
const { Chess } = require('chess.js');
const draughts = require('./draughts');
const four = require('./four');
const nardi = require('./nardi');
const durak = require('./durak');
const domino = require('./domino');
const sea = require('./sea');
const gomoku = require('./gomoku');
const { makeDice, shuffle } = require('./dice');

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

  // Tayyor vaziyatdan boshlash (src/savol.js).
  load(cells, turn, last) {
    Object.assign(this, { cells, turn, last, kingPlies: 0, seen: new Map() });
    this.#update();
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

class FourGame {
  constructor() {
    this.cells = Array(four.COLS * four.ROWS).fill('');
    this.turn = 'w';
    this.last = null;
    this.line = null;
  }

  state() {
    return { cells: this.cells, turn: this.turn };
  }

  board() {
    return this.cells.map((c) => (c ? `${c}f` : ''));
  }

  moves() {
    if (this.line) return [];
    return Array.from({ length: four.COLS }, (_, col) => ({ id: String(col), path: [four.drop(this.cells, col)] })).filter(
      (m) => m.path[0] >= 0
    );
  }

  play(id) {
    const move = this.moves().find((m) => m.id === id);
    if (!move) return false;
    const [sq] = move.path;
    this.cells = this.cells.slice();
    this.cells[sq] = this.turn;
    this.line = four.winLine(this.cells, sq);
    this.last = this.line || [sq]; // yutuqda to'rttala tosh belgilanadi
    this.turn = other(this.turn);
    return true;
  }

  check() {
    return -1;
  }

  over() {
    if (this.line) return { winner: other(this.turn), reason: 'tort' };
    if (this.cells.every(Boolean)) return { winner: null, reason: 'toldi' };
    return null;
  }

  canWin() {
    return true;
  }
}

class NardiGame {
  constructor(seed) {
    this.roll = makeDice(seed);
    this.rolls = 0;
    this.s = nardi.start();
    this.last = null;
    this.dice = null;
    this.prev = null; // oldingi yurish zarlari
    this.passed = null; // yurish topolmay navbatni o'tkazgan tomon
    this.stuck = false;
    this.#begin('w');
  }

  get turn() {
    return this.s.turn;
  }

  #begin(turn) {
    // Yurish bo'lmasa navbat o'zi o'tadi. Chegara - faqat cheksiz aylanishdan himoya.
    for (let i = 0; i < 1000; i++) {
      if (this.dice) this.prev = { color: this.s.turn, dice: this.dice };
      this.dice = this.roll(this.rolls++);
      this.s = nardi.withRoll(this.s, turn, this.dice);
      this.legal = nardi.legal(this.s);
      this.fresh = true;
      if (this.legal.length) return;
      this.passed = { color: turn, dice: this.dice };
      turn = other(turn);
    }
    this.stuck = true;
  }

  // Oqning yo'li doskadagi raqamlash bilan bir xil, qora 12 xona siljigan.
  #abs(p) {
    return p > 23 ? 24 : this.turn === 'w' ? p : nardi.across(p);
  }

  state() {
    return this.s;
  }

  board() {
    const { w, b, off } = this.s;
    const points = w.map((n, p) => (n ? `w${n}` : b[nardi.across(p)] ? `b${b[nardi.across(p)]}` : ''));
    return [...points, `w${off.w}`, `b${off.b}`];
  }

  moves() {
    if (this.over()) return [];
    const seen = new Set();
    return this.legal
      .slice()
      .sort((x, y) => x.d - y.d)
      .map(({ p, d }) => ({ id: `${p}/${d}`, path: [this.#abs(p), this.#abs(p + d)] }))
      .filter((m) => !seen.has(String(m.path)) && seen.add(String(m.path)));
  }

  play(id) {
    const move = !this.over() && this.legal.find((m) => `${m.p}/${m.d}` === id);
    if (!move) return false;
    const path = [this.#abs(move.p), this.#abs(move.p + move.d)];
    this.last = this.fresh || !this.last ? path : [...this.last, ...path];
    this.fresh = false;
    this.passed = null;
    this.s = nardi.apply(this.s, move);
    if (this.over()) return true;
    this.legal = this.s.left.length ? nardi.legal(this.s) : [];
    if (!this.legal.length) this.#begin(other(this.turn));
    return true;
  }

  extra() {
    return { dice: this.dice, left: this.s.left, prev: this.prev, passed: this.passed };
  }

  check() {
    return -1;
  }

  over() {
    for (const c of ['w', 'b']) {
      if (this.s.off[c] === 15) return { winner: c, reason: this.s.off[other(c)] ? 'chiqdi' : 'mars' };
    }
    return this.stuck ? { winner: null, reason: 'durang' } : null;
  }

  canWin() {
    return true;
  }
}

class GomokuGame {
  constructor() {
    this.cells = Array(gomoku.CELLS).fill('');
    this.turn = 'w';
    this.last = null;
    this.line = null;
  }

  state() {
    return { cells: this.cells, turn: this.turn };
  }

  board() {
    return this.cells.map((c) => c && c + (c === 'w' ? 'x' : 'o'));
  }

  moves() {
    return this.line ? [] : this.cells.flatMap((c, sq) => (c ? [] : [{ id: String(sq), path: [sq] }]));
  }

  play(id) {
    const move = this.moves().find((m) => m.id === id);
    if (!move) return false;
    const [sq] = move.path;
    this.cells = this.cells.slice();
    this.cells[sq] = this.turn;
    this.line = gomoku.winLine(this.cells, sq);
    this.last = this.line || [sq];
    this.turn = other(this.turn);
    return true;
  }

  check() {
    return -1;
  }

  over() {
    if (this.line) return { winner: other(this.turn), reason: 'besh' };
    return this.cells.every(Boolean) ? { winner: null, reason: 'toldi' } : null;
  }

  canWin() {
    return true;
  }
}

// Yashirin o'yinlarda umumiy doska yo'q: hammasi extra() orqali, har kimga o'ziniki.
class HiddenGame {
  static hidden = true;
  last = null;

  board() {
    return [];
  }

  check() {
    return -1;
  }

  canWin() {
    return true;
  }
}

// Durak va domino: qoidasi core da, bu yerda faqat umumiy interfeys.
class CardGame extends HiddenGame {
  constructor(core, seed) {
    super();
    this.core = core;
    this.s = core.start(shuffle(seed, core.ALL));
  }

  get turn() {
    return this.s.turn;
  }

  state() {
    return this.core.known(this.s);
  }

  moves() {
    return this.core.legal(this.s).map((id) => ({ id, path: [] }));
  }

  play(id) {
    if (!this.core.legal(this.s).includes(id)) return false;
    this.core.apply(this.s, id);
    return true;
  }

  over() {
    return this.s.over;
  }

  hands(color, open) {
    const rival = other(color);
    return {
      hand: this.s.hands[color],
      rival: open ? this.s.hands[rival] : null,
      counts: { w: this.s.hands.w.length, b: this.s.hands.b.length },
    };
  }
}

class DurakGame extends CardGame {
  constructor(seed) {
    super(durak, seed);
  }

  extra(color, open) {
    const { table, trump, trumpCard, attacker, taking, prev, deck, out } = this.s;
    return { ...this.hands(color, open), table, trump, trumpCard, attacker, taking, prev, deck: deck.length, out: out.length };
  }
}

class DominoGame extends CardGame {
  constructor(seed) {
    super(domino, seed);
  }

  extra(color, open) {
    const { chain, start, stock, drew, passed, last, over } = this.s;
    const points = over && { w: domino.pips(this.s.hands.w), b: domino.pips(this.s.hands.b) };
    return { ...this.hands(color, open), chain, start, stock: stock.length, drew, passed, lastTile: last, points };
  }
}

class SeaGame extends HiddenGame {
  constructor() {
    super();
    this.turn = 'w';
    this.ships = { w: null, b: null };
    this.marks = { w: Array(100).fill(''), b: Array(100).fill('') }; // shu tomonning dengiziga otilganlar
    this.shot = null;
  }

  get stage() {
    return this.ships.b ? 'fight' : 'place';
  }

  #left(color) {
    return this.ships[color]?.filter((cells) => cells.some((c) => !this.marks[color][c])).map((cells) => cells.length) ?? sea.FLEET;
  }

  state() {
    const rival = other(this.turn);
    return { stage: this.stage, marks: this.marks[rival], left: this.#left(rival) };
  }

  // Joylashtirishda bitta tayyor namuna beriladi, o'yinchi o'zinikini ham yuborishi mumkin.
  moves() {
    if (this.over()) return [];
    if (this.stage === 'place') return [{ id: sea.randomLayout(), path: [] }];
    return this.marks[other(this.turn)].flatMap((m, i) => (m ? [] : [{ id: String(i), path: [i] }]));
  }

  play(id) {
    if (typeof id !== 'string' || this.over()) return false;
    const rival = other(this.turn);
    if (this.stage === 'place') {
      const ships = sea.parse(id);
      if (!ships) return false;
      this.ships[this.turn] = ships;
      this.turn = rival;
      return true;
    }
    const at = Number(id);
    const marks = this.marks[rival];
    if (!/^\d{1,2}$/.test(id) || id !== String(at) || marks[at]) return false;
    const ship = this.ships[rival].find((cells) => cells.includes(at));
    marks[at] = ship ? 'x' : 'o';
    const sunk = Boolean(ship?.every((c) => marks[c]));
    if (sunk) {
      for (const c of ship) for (const x of sea.around[c]) marks[x] ||= 'o'; // atrofi aniq bo'sh
      for (const c of ship) marks[c] = 'X';
    }
    this.shot = { by: this.turn, at, how: sunk ? 'choktirdi' : ship ? 'tegdi' : 'otmadi' };
    if (!ship) this.turn = rival; // tekkizgan yana otadi
    return true;
  }

  over() {
    for (const c of ['w', 'b']) if (this.stage === 'fight' && !this.#left(c).length) return { winner: other(c), reason: 'flot' };
    return null;
  }

  extra(color, open) {
    const rival = other(color);
    return {
      stage: this.stage, placed: { w: Boolean(this.ships.w), b: Boolean(this.ships.b) }, shot: this.shot,
      mine: { ships: this.ships[color], marks: this.marks[color], left: this.#left(color) },
      rival: { ships: open ? this.ships[rival] : null, marks: this.marks[rival], left: this.#left(rival) },
    };
  }
}

const KINDS = {
  chess: ChessGame, checkers: DraughtsGame, four: FourGame, nardi: NardiGame,
  durak: DurakGame, domino: DominoGame, sea: SeaGame, gomoku: GomokuGame,
};

module.exports = { create: (kind, seed) => new KINDS[kind](seed), other, KINDS };
