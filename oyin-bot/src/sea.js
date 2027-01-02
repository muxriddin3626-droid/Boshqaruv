// Dengiz jangi: 10x10, kemalar 4,3,3,2,2,2,1,1,1,1. Kemalar burchagi bilan ham tegmaydi.
const SIZE = 10;
const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];

const shipCells = (at, dir, len) => {
  const cells = Array.from({ length: len }, (_, i) => at + i * (dir === 'v' ? SIZE : 1));
  const fits = dir === 'v' ? Math.floor(at / SIZE) + len <= SIZE : (at % SIZE) + len <= SIZE;
  return fits ? cells : null;
};

// Katak va uning atrofidagi kataklar.
const around = Array.from({ length: SIZE * SIZE }, (_, at) => {
  const [r, c] = [Math.floor(at / SIZE), at % SIZE];
  const res = [];
  for (let y = Math.max(0, r - 1); y <= Math.min(SIZE - 1, r + 1); y++) {
    for (let x = Math.max(0, c - 1); x <= Math.min(SIZE - 1, c + 1); x++) res.push(y * SIZE + x);
  }
  return res;
});

// 'p' + har bir kema uchun joyi va yo'nalishi: p00h23v... Noto'g'ri bo'lsa null.
function parse(id) {
  if (!/^p(\d\d[hv]){10}$/.test(id)) return null;
  const taken = new Set();
  const ships = [];
  for (const [i, part] of id.slice(1).match(/.../g).entries()) {
    const cells = shipCells(Number(part.slice(0, 2)), part[2], FLEET[i]);
    if (!cells || cells.some((c) => around[c].some((x) => taken.has(x)))) return null;
    cells.forEach((c) => taken.add(c));
    ships.push(cells);
  }
  return ships;
}

function randomLayout() {
  for (;;) {
    const taken = new Set();
    let id = 'p';
    for (const len of FLEET) {
      const options = [];
      for (let at = 0; at < SIZE * SIZE; at++) {
        for (const dir of len > 1 ? ['h', 'v'] : ['h']) {
          const cells = shipCells(at, dir, len);
          if (cells?.every((c) => around[c].every((x) => !taken.has(x)))) options.push([at, dir, cells]);
        }
      }
      if (!options.length) break;
      const [at, dir, cells] = options[Math.floor(Math.random() * options.length)];
      cells.forEach((c) => taken.add(c));
      id += String(at).padStart(2, '0') + dir;
    }
    if (parse(id)) return id;
  }
}

// ---------- Robot ----------
// k: { marks: 100 ta '' | 'o' (bo'sh) | 'x' (tegdi) | 'X' (cho'kdi), left: [qolgan kema uzunliklari] }

function think(k, level) {
  if (k.stage === 'place') return randomLayout();
  const free = k.marks.flatMap((m, i) => (m ? [] : [i]));
  const any = () => free[Math.floor(Math.random() * free.length)];
  if (level === 'gentle' || (level === 'easy' && Math.random() < 0.85)) return String(any());
  const wounded = k.marks.includes('x');
  if (level !== 'hard' && !wounded) return String(any());
  // Har bir katakda qolgan kema turishi mumkin bo'lgan holatlar soni.
  const heat = Array(SIZE * SIZE).fill(0);
  for (const len of k.left) {
    for (let at = 0; at < SIZE * SIZE; at++) {
      for (const dir of ['h', 'v']) {
        const cells = shipCells(at, dir, len);
        if (!cells || cells.some((c) => k.marks[c] === 'o' || k.marks[c] === 'X')) continue;
        const hits = cells.filter((c) => k.marks[c] === 'x').length;
        if (wounded && !hits) continue;
        for (const c of cells) if (!k.marks[c]) heat[c] += wounded ? 50 ** hits : 1;
      }
    }
  }
  const top = Math.max(...free.map((c) => heat[c]));
  const best = free.filter((c) => heat[c] === top);
  return String(best[Math.floor(Math.random() * best.length)]);
}

module.exports = { SIZE, FLEET, around, parse, randomLayout, think };
