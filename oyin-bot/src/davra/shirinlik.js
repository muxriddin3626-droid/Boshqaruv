// Shirinliklar jangi: 3 ta bir xilini yonma-yon keltirish. Hammaga bir xil maydon va bir xil yangi shirinliklar tushadi.
const { shuffle } = require('../dice');
const { hmac } = require('../secret');
const { order, result, final, place, ending } = require('./hisob');

const W = 7;
const H = 8;
const KINDS = 6;
const MOVES = 20;
const MS = 120000;
// Katak: '0'-'5' shirinlik, ortida 'h' (qator), 'v' (ustun), 'b' (portlash) kuchi bo'lishi mumkin. '*' - kamalak.
const color = (c) => (c === '*' ? null : c[0]);
const power = (c) => (c === '*' ? '*' : c[1] || '');

function found(cells) {
  const runs = [];
  const scan = (len, lines, at, dir) => {
    for (let a = 0; a < lines; a++) {
      let from = 0;
      for (let b = 1; b <= len; b++) {
        const c = color(cells[at(a, from)]);
        if (b < len && c !== null && color(cells[at(a, b)]) === c) continue;
        if (b - from >= 3 && c !== null) runs.push({ dir, len: b - from, cells: Array.from({ length: b - from }, (_, k) => at(a, from + k)) });
        from = b;
      }
    }
  };
  scan(W, H, (r, c) => r * W + c, 'h');
  scan(H, W, (c, r) => r * W + c, 'v');
  // Kesishgan chiziqlar bitta to'p bo'ladi (burchak yoki T shakl).
  const groups = [];
  for (const run of runs) {
    const cross = groups.filter((g) => run.cells.some((x) => g.cells.has(x)));
    const joined = { cells: new Set(run.cells), len: run.len, dir: run.dir, corner: cross.length > 0 };
    for (const g of cross) {
      g.cells.forEach((x) => joined.cells.add(x));
      if (g.len > joined.len) Object.assign(joined, { len: g.len, dir: g.dir });
      groups.splice(groups.indexOf(g), 1);
    }
    groups.push(joined);
  }
  return groups;
}

const near = (a, b) => (Math.abs(a - b) === 1 ? Math.floor(a / W) === Math.floor(b / W) : Math.abs(a - b) === W);
const swapped = (cells, a, b) => {
  const next = cells.slice();
  [next[a], next[b]] = [next[b], next[a]];
  return next;
};
const works = (cells, a, b) => cells[a] === '*' || cells[b] === '*' || Boolean(power(cells[a]) && power(cells[b])) || (color(cells[a]) !== color(cells[b]) && found(swapped(cells, a, b)).length > 0);
function swaps(cells) {
  const res = [];
  for (let a = 0; a < W * H; a++) {
    for (const b of [a + 1, a + W]) if (b < W * H && near(a, b) && works(cells, a, b)) res.push(`${a}-${b}`);
  }
  return res;
}

// Kuchli shirinliklar portlaganda atrofini ham olib ketadi.
function blast(cells, seeds, rainbow = null) {
  const gone = new Set();
  const queue = [...seeds];
  const all = cells.map((_, k) => k);
  while (queue.length) {
    const at = queue.pop();
    if (gone.has(at)) continue;
    gone.add(at);
    const [r, c] = [Math.floor(at / W), at % W];
    const p = power(cells[at]);
    if (p === 'h') queue.push(...all.filter((x) => Math.floor(x / W) === r));
    if (p === 'v') queue.push(...all.filter((x) => x % W === c));
    if (p === 'b') queue.push(...all.filter((x) => Math.abs(Math.floor(x / W) - r) <= 1 && Math.abs((x % W) - c) <= 1));
    if (p === '*') {
      const count = {};
      for (const x of cells) if (color(x) !== null) count[color(x)] = (count[color(x)] || 0) + 1;
      const pick = rainbow ?? Object.keys(count).sort((x, y) => count[y] - count[x] || x - y)[0];
      queue.push(...all.filter((x) => color(cells[x]) === pick));
    }
  }
  return gone;
}

// Ustundagi navbatdagi shirinlik hammaga bir xil.
const drop = (s, col, k) => String(hmac(`shirinlik:${s.id}:${col}:${k}`)[0] % KINDS);

// Yurishni oxirigacha hisoblaydi. steps - telefon ko'rsatadigan bosqichlar.
function run(s, p, a, b) {
  let cells = swapped(p.cells, a, b);
  const used = p.used.slice();
  const steps = [];
  let gain = 0;
  for (let combo = 1; ; combo++) {
    const groups = found(cells);
    let seeds = groups.flatMap((g) => [...g.cells]);
    let rainbow = null;
    if (combo === 1) {
      const [x, y] = [cells[a], cells[b]];
      if (x === '*' && y === '*') seeds = cells.map((_, k) => k);
      else if (x === '*' || y === '*') {
        rainbow = color(x === '*' ? y : x);
        seeds.push(x === '*' ? a : b);
      } else if (power(x) && power(y)) seeds.push(a, b);
    }
    if (!seeds.length) break;
    const gone = blast(cells, seeds, rainbow);
    const made = [];
    for (const g of groups) {
      const p2 = g.len >= 5 ? '*' : g.corner ? 'b' : g.len === 4 ? g.dir : '';
      if (!p2) continue;
      const list = [...g.cells].sort((x, y) => x - y);
      const at = combo === 1 ? list.find((x) => x === a || x === b) ?? list[1] : list[1];
      made.push([at, p2 === '*' ? '*' : color(cells[at]) + p2]);
    }
    gain += gone.size * 10 * Math.min(combo, 5);
    const next = Array(W * H);
    const keep = new Map(made);
    for (let c = 0; c < W; c++) {
      let to = H - 1;
      for (let r = H - 1; r >= 0; r--) {
        const x = r * W + c;
        if (keep.has(x)) next[to-- * W + c] = keep.get(x);
        else if (!gone.has(x)) next[to-- * W + c] = cells[x];
      }
      while (to >= 0) next[to-- * W + c] = drop(s, c, used[c]++);
    }
    cells = next;
    steps.push({ gone: [...gone], made, cells: cells.join(',') });
    if (combo >= 30) break;
  }
  return { cells, used, steps, gain };
}

function start(id, n) {
  const s = { id, n, score: Array(n).fill(0), best: Array(n).fill(0), step: 0, over: null };
  // Boshlanishida tayyor uchlik bo'lmaydi va kamida 5 ta yurish bor.
  let cells;
  for (let k = 0; ; k++) {
    cells = shuffle(`${id}:maydon:${k}`, Array.from({ length: W * H }, (_, i) => String(i % KINDS)));
    for (let fix = 0; fix < 40 && found(cells).length; fix++) {
      const at = [...found(cells)[0].cells][1];
      cells[at] = String((Number(color(cells[at])) + 1 + (fix % (KINDS - 1))) % KINDS);
    }
    if (!found(cells).length && swaps(cells).length >= 5) break;
  }
  s.play = Array.from({ length: n }, () => ({ cells, used: Array(W).fill(0), left: MOVES, last: null, mixed: 0 }));
  return s;
}
const waiting = (s) => (s.over ? [] : s.score.map((_, i) => i).filter((i) => s.play[i].left > 0));
const legal = (s, i) => (waiting(s).includes(i) ? swaps(s.play[i].cells) : []);
function ok(s, i, id) {
  if (!waiting(s).includes(i)) return false;
  if (id === '-') return true;
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(id);
  return Boolean(m) && Number(m[1]) < Number(m[2]) && Number(m[2]) < W * H && near(Number(m[1]), Number(m[2])) && works(s.play[i].cells, Number(m[1]), Number(m[2]));
}
function apply(s, i, id) {
  const p = s.play[i];
  if (id === '-') p.left = 0; // vaqt tugadi
  else {
    const [a, b] = id.split('-').map(Number);
    const res = run(s, p, a, b);
    let mix = false;
    // Yurish qolmasa, maydon aralashtiriladi.
    while (!swaps(res.cells).length || found(res.cells).length) {
      res.cells = shuffle(`${s.id}:${i}:aralash:${p.mixed++}`, res.cells);
      mix = true;
    }
    Object.assign(p, { cells: res.cells, used: res.used, left: p.left - 1 });
    p.last = { id, steps: res.steps, gain: res.gain, mix };
    s.score[i] += res.gain;
    s.best[i] = Math.max(s.best[i], res.gain);
  }
  if (!waiting(s).length) {
    s.over = {};
    s.step++;
  }
}
function policy(s, i, easy) {
  const list = legal(s, i);
  const any = () => list[Math.floor(Math.random() * list.length)];
  const p = s.play[i];
  const gain = (id) => run(s, p, ...id.split('-').map(Number)).gain;
  return Array.from({ length: easy ? 1 : 3 }, any).map((id) => [gain(id), id]).sort((a, b) => b[0] - a[0])[easy || Math.random() < 0.6 ? 0 : 1][1];
}

module.exports = {
  name: 'Shirinliklar jangi', icon: '🍬', sizes: [2, 4], usual: 2, ms: MS, W, H, MOVES, found, swaps, run,
  about: `3 ta bir xil shirinlikni yonma-yon keltiring. Hammada ${MOVES} ta yurish, kim koʻp ochko yigʻsa yutadi.`,
  start, step: (s) => s.step, waiting, legal, ok, apply, policy, result, order,
  soft: () => true, // har kim oʻz maydonida oʻynaydi, oʻrniga hech kim yurmaydi
  late: () => '-',
  delay: () => 2500 + Math.random() * 2500,
  seat: (s, i, done) => ({ score: s.score[i], left: s.play[i].left, top: s.best[i], place: place(s, i, done) }),
  view: (s, me) => ({
    w: W, h: H, cells: s.play[me].cells, left: s.play[me].left, total: MOVES, last: s.play[me].last, step: s.step, ...ending(s, me),
  }),
  say: (s, i) => `${final(s, i)}\nEng zoʻr yurishingiz: ${s.best[i]} ochko`,
  mark: (s, i) => ` - ${s.score[i]} ochko`,
};
