import { Chess } from 'chess.js';

// Har bir o'yin moves ro'yxatidan holat (pos) yasaydi. pos:
//   turn, last (oxirgi yurish yo'li), over ({win: rang, why} | {draw} | null),
//   get(sq) -> {color, cls, name}, list() -> [{path, str, taken?, promo?}]
// Yurishlar har doim navbatma-navbat: juft indeks - "w", toq indeks - "b".

const PN = { p: 'piyoda', n: 'ot', b: 'fil', r: 'rux', q: 'farzin', k: 'shoh' };
function chess(moves) {
  const c = new Chess();
  for (const m of moves) c.move(m);
  const l = c.history({ verbose: true }).at(-1);
  let over = null;
  if (c.isCheckmate()) over = { win: c.turn() === 'w' ? 'b' : 'w', why: 'Mot' };
  else if (c.isStalemate()) over = { draw: 'Pat' };
  else if (c.isInsufficientMaterial()) over = { draw: 'Mot qilishga dona yetmaydi' };
  else if (c.isThreefoldRepetition()) over = { draw: 'Holat uch marta takrorlandi' };
  else if (c.isDrawByFiftyMoves()) over = { draw: '50 yurish qoidasi' };
  return {
    turn: c.turn(), over, last: l ? [l.from, l.to] : [], captured: !!l?.captured, check: c.inCheck(),
    get(sq) { const p = c.get(sq); return p ? { color: p.color, type: p.type, cls: p.color + p.type, name: PN[p.type] } : null; },
    list: () => c.moves({ verbose: true }).map(m => ({ path: [m.from, m.to], str: m.san, promo: m.promotion })),
    pieces: () => c.board().flat().filter(Boolean),
  };
}

/* ---------- rus shashkasi ---------- */
const name = (x, y) => 'abcdefgh'[x] + (y + 1);
const DIRS = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
const inside = (x, y) => x >= 0 && y >= 0 && x < 8 && y < 8;
const xy = sq => ['abcdefgh'.indexOf(sq[0]), sq[1] - 1];

export function shashkaStart() {
  const b = new Map();
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++)
    if ((x + y) % 2 === 0 && (y < 3 || y > 4)) b.set(name(x, y), { color: y < 3 ? 'w' : 'b', king: false });
  return b;
}
const lastRank = (c, y) => y === (c === 'w' ? 7 : 0);

// Bitta sakrashlar. Olingan tosh yurish tugaguncha taxtada turadi va ikki marta olinmaydi.
function jumps(b, x, y, color, king, taken) {
  const out = [];
  for (const [dx, dy] of DIRS) {
    let i = x + dx, j = y + dy;
    if (king) while (inside(i, j) && !b.has(name(i, j))) { i += dx; j += dy; }
    if (!inside(i, j)) continue;
    const v = name(i, j), p = b.get(v);
    if (!p || p.color === color || taken.includes(v)) continue;
    const land = [];
    for (i += dx, j += dy; inside(i, j) && !b.has(name(i, j)); i += dx, j += dy) { land.push([i, j]); if (!king) break; }
    // Damka olishni davom ettira oladigan katak bo'lsa, faqat o'shandaylariga tushadi.
    const more = king ? land.filter(([a, c]) => jumps(b, a, c, color, true, [...taken, v]).length) : [];
    for (const [a, c] of more.length ? more : land) out.push({ x: a, y: c, over: v });
  }
  return out;
}
export function shashkaMoves(b, color) {
  const caps = [], quiet = [];
  for (const [sq, p] of b) {
    if (p.color !== color) continue;
    const [x, y] = xy(sq), rest = new Map(b);
    rest.delete(sq);
    (function go(x, y, king, path, taken) {
      const js = jumps(rest, x, y, color, king, taken);
      if (!js.length && taken.length) caps.push({ path, taken, king, str: path.join(':') });
      for (const j of js) go(j.x, j.y, king || lastRank(color, j.y), [...path, name(j.x, j.y)], [...taken, j.over]);
    })(x, y, p.king, [sq], []);
    if (caps.length) continue;
    for (const [dx, dy] of DIRS) {
      if (!p.king && dy !== (color === 'w' ? 1 : -1)) continue;
      for (let i = x + dx, j = y + dy; inside(i, j) && !b.has(name(i, j)); i += dx, j += dy) {
        const to = name(i, j);
        quiet.push({ path: [sq, to], taken: [], king: p.king || lastRank(color, j), str: `${sq}-${to}` });
        if (!p.king) break;
      }
    }
  }
  return caps.length ? caps : quiet;
}
export function shashkaPlay(b, m) {
  const n = new Map(b), color = b.get(m.path[0]).color;
  n.delete(m.path[0]);
  for (const t of m.taken) n.delete(t);
  n.set(m.path.at(-1), { color, king: m.king });
  return n;
}
function shashka(moves) {
  let b = shashkaStart(), turn = 'w', quietKings = 0, last = null;
  const seen = {};
  const note = () => { const k = turn + [...b].map(([s, p]) => s + p.color + +p.king).sort().join(); return (seen[k] = (seen[k] || 0) + 1); };
  let rep = note(), legal = shashkaMoves(b, turn);
  for (const s of moves) {
    const m = legal.find(m => m.str === s);
    if (!m) throw new Error('illegal');
    quietKings = !m.taken.length && b.get(m.path[0]).king ? quietKings + 1 : 0;
    b = shashkaPlay(b, m); last = m; turn = turn === 'w' ? 'b' : 'w';
    rep = note(); legal = shashkaMoves(b, turn);
  }
  const left = c => [...b.values()].filter(p => p.color === c).length;
  let over = null;
  if (!legal.length) over = { win: turn === 'w' ? 'b' : 'w', why: left(turn) ? 'Yurish qolmadi' : 'Barcha toshlar olindi' };
  else if (rep >= 3) over = { draw: 'Holat uch marta takrorlandi' };
  else if (quietKings >= 30) over = { draw: '15 yurish davomida faqat damkalar yurdi' };
  return {
    turn, over, last: last?.path || [], captured: !!last?.taken.length, must: !!legal[0]?.taken.length,
    get(sq) { const p = b.get(sq); return p ? { color: p.color, cls: p.color + (p.king ? 'dam' : 'man'), name: p.king ? 'damka' : 'tosh' } : null; },
    list: () => legal, left,
  };
}

/* ---------- X va O, besh qator ---------- */
export const XO = 15;
function xo(moves) {
  const b = new Map();
  let line = null;
  moves.forEach((s, n) => {
    const m = /^([a-o])([1-9]|1[0-5])$/.exec(s);
    if (!m || b.has(s) || line) throw new Error('illegal');
    const c = n % 2 ? 'b' : 'w', x = s.charCodeAt(0), y = +m[2];
    b.set(s, c);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const run = [s];
      for (const k of [1, -1]) for (let i = k; ; i += k) {
        const q = String.fromCharCode(x + dx * i) + (y + dy * i);
        if (b.get(q) !== c) break;
        run.push(q);
      }
      if (run.length >= 5) line = [...(line || []), ...run];
    }
  });
  const turn = moves.length % 2 ? 'b' : 'w';
  return {
    turn, last: moves.slice(-1), line,
    over: line ? { win: turn === 'w' ? 'b' : 'w', why: 'Besh qator' } : moves.length === XO * XO ? { draw: 'Maydon to‘ldi' } : null,
    get(sq) { const c = b.get(sq); return c ? { color: c, cls: c === 'w' ? 'x' : 'o', name: c === 'w' ? 'X' : 'O' } : null; },
    list() {
      const out = [];
      if (!this.over) for (let y = 1; y <= XO; y++) for (const f of 'abcdefghijklmno') if (!b.has(f + y)) out.push({ path: [f + y], str: f + y });
      return out;
    },
  };
}

export const GAMES = {
  chess: { make: chess, title: 'shaxmat', size: 8, side: { w: 'Oq', b: 'Qora' }, icon: { w: 'wk', b: 'bk', r: 'wn' } },
  shashka: { make: shashka, title: 'shashka', size: 8, side: { w: 'Oq', b: 'Qora' }, icon: { w: 'wman', b: 'bman', r: 'wdam' } },
  xo: { make: xo, title: 'X va O', size: XO, side: { w: 'X', b: 'O' }, icon: { w: 'x', b: 'o', r: 'xo' } },
};
