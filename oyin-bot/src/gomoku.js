// Besh qator: 11x11 doska, beshta belgini qator (tik, yotiq, qiya) qilgan yutadi.
const SIZE = 11;
const CELLS = SIZE * SIZE;

const LINES = [];
for (let r = 0; r < SIZE; r++) {
  for (let c = 0; c < SIZE; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const [er, ec] = [r + 4 * dr, c + 4 * dc];
      if (er < SIZE && ec >= 0 && ec < SIZE) LINES.push([0, 1, 2, 3, 4].map((i) => (r + i * dr) * SIZE + c + i * dc));
    }
  }
}
const THROUGH = Array.from({ length: CELLS }, (_, sq) => LINES.filter((l) => l.includes(sq)));

const winLine = (cells, sq) => THROUGH[sq].find((l) => l.every((x) => cells[x] === cells[sq])) || null;

// ---------- Robot ----------

const WEIGHT = [0, 1, 12, 150, 2000, 0];
const WIN = 1e7;
const TIMEOUT = Symbol('vaqt');

// Chiziqdagi belgilar: faqat bir tomonniki bo'lsa soni (+me, -raqib), aralash yoki bo'sh bo'lsa 0.
function count(cells, line, me) {
  let n = 0;
  for (const sq of line) {
    const c = cells[sq];
    if (!c) continue;
    if (c === me) {
      if (n < 0) return 0;
      n++;
    } else {
      if (n > 0) return 0;
      n--;
    }
  }
  return n;
}

// Shu katakka yurish qanchalik foydali: o'z hujumi va raqibni to'sish.
function value(cells, sq, me) {
  let v = 0;
  for (const line of THROUGH[sq]) {
    const n = count(cells, line, me);
    if (n === 4) v += WIN;
    else if (n === -4) v += WIN / 100;
    else if (n >= 0) v += WEIGHT[n + 1];
    else v += WEIGHT[1 - n] * 0.9;
  }
  return v;
}

function candidates(cells, me, limit) {
  const res = [];
  for (let sq = 0; sq < CELLS; sq++) if (!cells[sq]) res.push([value(cells, sq, me), sq]);
  return res.sort((a, b) => b[0] - a[0]).slice(0, limit);
}

function search(cells, me, depth, alpha, beta, deadline) {
  const rival = me === 'w' ? 'b' : 'w';
  if (Date.now() > deadline) throw TIMEOUT;
  const list = candidates(cells, me, 7);
  if (!list.length) return 0;
  if (list[0][0] >= WIN) return WIN + depth;
  if (depth === 0) {
    let v = 0;
    for (const line of LINES) {
      const n = count(cells, line, me);
      v += n > 0 ? WEIGHT[n] * 1.3 : -WEIGHT[-n];
    }
    return v;
  }
  for (const [, sq] of list) {
    cells[sq] = me;
    const v = -search(cells, rival, depth - 1, -beta, -alpha, deadline);
    cells[sq] = '';
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return alpha;
}

function think({ cells, turn }, level) {
  if (!cells.some(Boolean)) return String((CELLS - 1) / 2);
  const board = cells.slice();
  const list = candidates(board, turn, 10).map(([v, sq]) => [v * (1 + Math.random() * 0.01), sq]).sort((a, b) => b[0] - a[0]);
  // O'rta daraja ba'zan adashadi, lekin tayyor yutuq va xavfni ko'radi.
  const calm = list[0][0] < WIN / 100;
  if ((level === 'gentle' && Math.random() < 0.85) || (level === 'easy' && Math.random() < 0.65) || (level === 'medium' && calm && Math.random() < 0.2)) return String(list[Math.floor(Math.random() * list.length)][1]);
  if (level !== 'hard' || list[0][0] >= WIN) return String(list[0][1]);
  const deadline = Date.now() + 700;
  const rival = turn === 'w' ? 'b' : 'w';
  let order = list.map((x) => x[1]);
  let best = order[0];
  for (let depth = 1; depth <= 9; depth += 2) {
    const trial = board.slice(); // vaqt tugasa, chala hisob tashlab yuboriladi
    let alpha = -Infinity;
    let top = order[0];
    try {
      for (const sq of order) {
        trial[sq] = turn;
        const v = -search(trial, rival, depth, -Infinity, -alpha, deadline);
        trial[sq] = '';
        if (v > alpha) [alpha, top] = [v, sq];
      }
    } catch (e) {
      if (e !== TIMEOUT) throw e;
      break;
    }
    best = top;
    order = [best, ...order.filter((x) => x !== best)];
    if (Math.abs(alpha) >= WIN) break;
  }
  return String(best);
}

module.exports = { SIZE, CELLS, winLine, think };
