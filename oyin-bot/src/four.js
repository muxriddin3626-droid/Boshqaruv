// To'rtta qator: 7 ustun, 6 qator. 0 = chap yuqori katak, 41 = o'ng pastki.
const COLS = 7;
const ROWS = 6;

// Barcha 69 ta to'rttalik chiziq va har bir katakdan o'tadiganlari.
const LINES = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const er = r + 3 * dr;
      const ec = c + 3 * dc;
      if (er >= ROWS || ec < 0 || ec >= COLS) continue;
      LINES.push([0, 1, 2, 3].map((i) => (r + i * dr) * COLS + c + i * dc));
    }
  }
}
const THROUGH = Array.from({ length: COLS * ROWS }, (_, sq) => LINES.filter((l) => l.includes(sq)));

// Ustunga tashlangan tosh tushadigan katak (-1 - ustun to'la).
function drop(cells, col) {
  for (let sq = (ROWS - 1) * COLS + col; sq >= 0; sq -= COLS) if (!cells[sq]) return sq;
  return -1;
}

const winLine = (cells, sq) => THROUGH[sq].find((l) => l.every((x) => cells[x] === cells[sq])) || null;

module.exports = { COLS, ROWS, LINES, drop, winLine };
