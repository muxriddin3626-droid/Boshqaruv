// Robotning "miyasi": alfa-beta qidiruv, vaqt tugaguncha chuqurlashib boradi.
const { Chess } = require('chess.js');
const draughts = require('./draughts');
const four = require('./four');
const guess = require('./guess-brain');
const durak = require('./durak');
const domino = require('./domino');
const sea = require('./sea');
const gomoku = require('./gomoku');
const nardiBrain = require('./nardi-brain');

const LEVELS = {
  gentle: { chess: 1, checkers: 1, four: 1, ms: 200, random: 0.8 }, // yangi odam uchun: uni yutsa boʻladi
  easy: { chess: 1, checkers: 1, four: 1, ms: 200, random: 0.55 },
  medium: { chess: 2, checkers: 4, four: 4, ms: 500, random: 0 },
  hard: { chess: 6, checkers: 12, four: 20, ms: 1200, random: 0 },
};
// "Ustozlar yoʻli" (src/ustoz.js): y1 eng oddiysi, y20 eng kuchlisi. [chuqurlik: shaxmat, shashka, tasodifiy yurish ulushi]
[[1, 1, 0.8], [1, 1, 0.65], [1, 1, 0.5], [1, 1, 0.38], [1, 1, 0.26], [1, 1, 0.14], [2, 2, 0.24], [2, 2, 0.16], [2, 3, 0.1], [2, 3, 0.05],
  [2, 4, 0], [3, 4, 0.1], [3, 5, 0.06], [3, 5, 0.02], [3, 6, 0], [4, 6, 0.04], [4, 7, 0], [5, 8, 0], [5, 10, 0], [6, 12, 0],
].forEach(([chess, checkers, random], i) => (LEVELS[`y${i + 1}`] = { chess, checkers, random, ms: 200 + i * 50, mild: i < 2 }));
const WIN = 100000;
const TIMEOUT = Symbol('timeout');
const other = (c) => (c === 'w' ? 'b' : 'w');

// ---------- Shaxmat ----------
// Ildizdagi yurishlarni chess.js beradi (rokirovka, yo'lakay olish, pat - aniq).
// Ichkarida esa tezlik uchun soddalashtirilgan generator: shohni olish = yutuq.
const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const LINE = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const STEPS = { n: KNIGHT, b: DIAG, r: LINE, q: [...DIAG, ...LINE], k: [...DIAG, ...LINE] };
const centre = (sq) => 3.5 - Math.max(Math.abs((sq >> 3) - 3.5), Math.abs((sq & 7) - 3.5));

function chessMoves(b, side, capturesOnly) {
  const res = [];
  for (let from = 0; from < 64; from++) {
    const p = b[from];
    if (!p || p[0] !== side) continue;
    const row = from >> 3;
    const col = from & 7;
    const type = p[1];
    if (type === 'p') {
      const d = side === 'w' ? -8 : 8;
      const last = side === 'w' ? 0 : 7;
      const to = from + d;
      const promo = to >> 3 === last;
      for (const dc of [-1, 1]) {
        if (col + dc < 0 || col + dc > 7) continue;
        const t = b[to + dc];
        if (t && t[0] !== side) res.push([from, to + dc, promo]);
      }
      if (!b[to] && !capturesOnly) {
        res.push([from, to, promo]);
        if (row === (side === 'w' ? 6 : 1) && !b[to + d]) res.push([from, to + d, false]);
      }
      continue;
    }
    const slides = type !== 'n' && type !== 'k';
    for (const [dr, dc] of STEPS[type]) {
      let r = row + dr;
      let c = col + dc;
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const to = r * 8 + c;
        if (b[to]) {
          if (b[to][0] !== side) res.push([from, to, false]);
          break;
        }
        if (!capturesOnly) res.push([from, to, false]);
        if (!slides) break;
        r += dr;
        c += dc;
      }
    }
  }
  const gain = ([f, t, promo]) => (promo ? 800 : 0) + (b[t] ? (b[t][1] === 'k' ? WIN : 10 * VALUE[b[t][1]]) - VALUE[b[f][1]] + 1000 : 0);
  return res.map((m) => [gain(m), m]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
}

function chessEval(b, side) {
  const sum = { w: 0, b: 0 };
  const force = { w: 0, b: 0 };
  const king = {};
  for (let sq = 0; sq < 64; sq++) {
    const p = b[sq];
    if (!p) continue;
    const [c, t] = p;
    if (t === 'k') {
      king[c] = sq;
      continue;
    }
    sum[c] += VALUE[t];
    if (t === 'p') {
      const gone = c === 'w' ? 6 - (sq >> 3) : (sq >> 3) - 1;
      sum[c] += gone * gone * 2 + centre(sq) * 4;
    } else {
      force[c] += VALUE[t];
      sum[c] += centre(sq) * (t === 'n' ? 12 : t === 'q' ? 2 : 6);
    }
  }
  for (const c of ['w', 'b']) {
    const o = other(c);
    if (force[o] > 1300) {
      sum[c] += (c === 'w' ? king[c] >> 3 : 7 - (king[c] >> 3)) * 12; // shoh orqada tursin
    } else if (!force[o] && force[c] >= 500) {
      // Yolg'iz shohni burchakka siqish.
      const gap = Math.max(Math.abs((king.w >> 3) - (king.b >> 3)), Math.abs((king.w & 7) - (king.b & 7)));
      sum[c] += (3 - centre(king[o])) * 30 + (7 - gap) * 12;
    } else {
      sum[c] += centre(king[c]) * 10;
    }
  }
  return sum[side] - sum[other(side)];
}

function chessSearch(b, side, depth, alpha, beta, ply, check) {
  check();
  if (depth <= 0) {
    const stand = chessEval(b, side);
    if (stand >= beta || depth < -6) return stand;
    if (stand > alpha) alpha = stand;
  }
  for (const [from, to, promo] of chessMoves(b, side, depth <= 0)) {
    const piece = b[from];
    const target = b[to];
    if (target && target[1] === 'k') return WIN - ply;
    b[from] = '';
    b[to] = promo ? `${side}q` : piece;
    let score;
    try {
      score = -chessSearch(b, other(side), depth - 1, -beta, -alpha, ply + 1, check);
    } finally {
      b[from] = piece;
      b[to] = target;
    }
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return alpha;
}

function chessRoots(fen) {
  const chess = new Chess(fen);
  const side = chess.turn();
  const sq = (n) => (8 - Number(n[1])) * 8 + n.charCodeAt(0) - 97;
  return chess.moves({ verbose: true }).map((m) => {
    chess.move(m.san);
    const fixed = chess.isCheckmate() ? WIN : chess.isDraw() ? 0 : null;
    const board = chess.board().flat().map((p) => (p ? p.color + p.type : ''));
    chess.undo();
    return {
      id: `${sq(m.from)}-${sq(m.to)}${m.promotion || ''}`,
      fixed,
      bonus: m.promotion === 'q' ? 60 : 0, // farzinga aylantirishni kechiktirmasin
      score: (depth, alpha, check) => -chessSearch(board, other(side), depth - 1, -WIN * 2, -alpha, 1, check),
    };
  });
}

// ---------- Shashka ----------

function draughtsEval(b, side) {
  let s = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = b[sq];
    if (!p) continue;
    const mine = p.toLowerCase() === side ? 1 : -1;
    const gone = p === 'w' ? 7 - (sq >> 3) : sq >> 3;
    s += mine * (draughts.isKing(p) ? 300 + centre(sq) * 4 : 100 + gone * 3 + centre(sq) * 2);
  }
  return s;
}

function draughtsSearch(b, side, depth, alpha, beta, ply, check) {
  check();
  const moves = draughts.legalMoves(b, side);
  if (!moves.length) return ply - WIN;
  // Urish bor joyda to'xtab baholash xato - oxirigacha hisoblanadi.
  if (depth <= 0 && !moves[0].taken.length) return draughtsEval(b, side);
  for (const m of moves) {
    const score = -draughtsSearch(draughts.applyMove(b, m), other(side), depth - 1, -beta, -alpha, ply + 1, check);
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return alpha;
}

const draughtsRoots = ({ cells, turn }) =>
  draughts.legalMoves(cells, turn).map((m) => ({
    id: m.path.join('-'),
    fixed: null,
    bonus: 0,
    score: (depth, alpha, check) =>
      -draughtsSearch(draughts.applyMove(cells, m), other(turn), depth - 1, -WIN * 2, -alpha, 1, check),
  }));

// ---------- To'rtta qator ----------
const ORDER = [3, 2, 4, 1, 5, 0, 6]; // markaz kuchliroq
const LINE_VALUE = [0, 1, 8, 40];

function fourEval(b, side) {
  let s = 0;
  for (const line of four.LINES) {
    let mine = 0;
    let theirs = 0;
    for (const sq of line) {
      if (b[sq] === side) mine++;
      else if (b[sq]) theirs++;
    }
    if (!theirs) s += LINE_VALUE[mine];
    else if (!mine) s -= LINE_VALUE[theirs];
  }
  return s;
}

function fourSearch(b, side, depth, alpha, beta, ply, check) {
  check();
  if (b.every(Boolean)) return 0;
  if (depth <= 0) return fourEval(b, side);
  for (const col of ORDER) {
    const sq = four.drop(b, col);
    if (sq < 0) continue;
    b[sq] = side;
    let score;
    try {
      score = four.winLine(b, sq) ? WIN - ply : -fourSearch(b, other(side), depth - 1, -beta, -alpha, ply + 1, check);
    } finally {
      b[sq] = '';
    }
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return alpha;
}

const fourRoots = ({ cells, turn }) =>
  ORDER.filter((col) => four.drop(cells, col) >= 0).map((col) => {
    const b = cells.slice();
    const sq = four.drop(b, col);
    b[sq] = turn;
    return {
      id: String(col),
      fixed: four.winLine(b, sq) ? WIN : null,
      bonus: 0,
      score: (depth, alpha, check) => -fourSearch(b, other(turn), depth - 1, -WIN * 2, -alpha, 1, check),
    };
  });

// ---------- Umumiy ----------

const ROOTS = { chess: chessRoots, checkers: draughtsRoots, four: fourRoots };

function think(kind, state, level) {
  if (kind === 'nardi') return nardiBrain.think(state, level);
  if (kind === 'durak') return guess.think(durak, state, level);
  if (kind === 'domino') return guess.think(domino, state, level);
  if (kind === 'sea') return sea.think(state, level);
  if (kind === 'gomoku') return gomoku.think(state, level);
  const cfg = LEVELS[level];
  let roots = ROOTS[kind](state);
  // Teng yurishlar orasidan har safar har xil tanlansin.
  roots = roots.map((r) => [Math.random(), r]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // Yengil robot tayyor yutuqni olmaydi.
  if ((level === 'gentle' || cfg.mild) && roots.some((r) => r.fixed !== WIN)) roots = roots.filter((r) => r.fixed !== WIN);
  if (roots.length === 1 || Math.random() < cfg.random) return roots[0].id;

  const deadline = Date.now() + cfg.ms;
  let nodes = 0;
  let best = roots[0];
  for (let depth = 1; depth <= cfg[kind]; depth++) {
    // Birinchi qavat doim oxirigacha hisoblanadi.
    const check = () => {
      if (depth > 1 && (++nodes & 255) === 0 && Date.now() > deadline) throw TIMEOUT;
    };
    let top = -WIN * 2;
    let choice = best;
    try {
      for (const r of roots) {
        const s = r.fixed ?? r.score(depth, top - r.bonus, check) + r.bonus;
        if (s > top) {
          top = s;
          choice = r;
        }
      }
    } catch (e) {
      if (e !== TIMEOUT) throw e;
      break;
    }
    best = choice;
    if (top > WIN - 100) break;
    roots = [best, ...roots.filter((r) => r !== best)];
  }
  return best.id;
}

// Yengil robot shaxmatda katta farq bilan yutqazayotgan boʻlsa taslim boʻladi: yangi odam mot qilolmay qiynalmasin.
function hopeless(fen) {
  const [board, turn] = fen.split(' ');
  let gap = 0;
  for (const ch of board) {
    const v = VALUE[ch.toLowerCase()];
    if (v) gap += (ch === ch.toLowerCase()) === (turn === 'b') ? v : -v;
  }
  return gap <= -900;
}

module.exports = { think, hopeless, LEVELS };
