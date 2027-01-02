// Bir kishilik o'yinlar hisobi: bosqichlarni yasash va qoidalar. Bosqich raqami bir xil bo'lsa, hammaga bir xil chiqadi.
// Yasalgan har bir bosqich yechiladi: buni shu yerning o'zi tekshiradi.
(function (root) {
  function random(seed) {
    let a = Math.imul(seed + 1, 0x9e3779b1) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const int = (rnd, n) => Math.floor(rnd() * n);
  function shuffle(rnd, list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = int(rnd, i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  // ---------- Rangli suvlar: idish - pastdan tepaga ranglar ----------

  const CAP = 4;
  function pourable(t, a, b) {
    const [from, to] = [t[a], t[b]];
    if (a === b || !from.length || to.length === CAP) return 0;
    const c = from.at(-1);
    if (to.length && to.at(-1) !== c) return 0;
    let n = 1;
    while (n < from.length && from[from.length - 1 - n] === c) n++;
    return Math.min(n, CAP - to.length);
  }
  function pour(t, a, b) {
    const n = pourable(t, a, b);
    if (!n) return null;
    const next = t.map((x) => x.slice());
    next[b].push(...next[a].splice(-n));
    return next;
  }
  const pure = (x) => x.every((c) => c === x[0]);
  const full = (x) => x.length === CAP && pure(x);
  const suvDone = (t) => t.every((x) => !x.length || full(x));
  // Yechim: [[a, b], ...] yoki null.
  function suvSolve(start, limit = 20000) {
    const seen = new Set();
    const path = [];
    let left = limit;
    const go = (t) => {
      if (suvDone(t)) return true;
      const key = t.map((x) => x.join()).sort().join('|');
      if (seen.has(key) || left-- <= 0) return false;
      seen.add(key);
      const moves = [];
      for (let a = 0; a < t.length; a++) {
        if (!t[a].length || full(t[a])) continue;
        let empty = false;
        for (let b = 0; b < t.length; b++) {
          const n = pourable(t, a, b);
          if (!n) continue;
          if (!t[b].length) {
            if (empty || pure(t[a])) continue;
            empty = true;
          }
          moves.push([t[b].length ? n : -1, a, b]);
        }
      }
      moves.sort((x, y) => y[0] - x[0]);
      for (const [, a, b] of moves) {
        path.push([a, b]);
        if (go(pour(t, a, b))) return true;
        path.pop();
      }
      return false;
    };
    return go(start) ? path : null;
  }
  const suvColors = (n) => (n === 1 ? 2 : n === 2 ? 3 : Math.min(11, 3 + Math.floor((n + 1) / 4)));
  function suvLevel(n) {
    const colors = suvColors(n);
    for (let k = 0; ; k++) {
      const mix = shuffle(random(n * 1000 + k), range(colors * CAP).map((i) => i % colors));
      const t = [...range(colors).map((i) => mix.slice(i * CAP, i * CAP + CAP)), ...(n === 1 ? [[]] : [[], []])];
      if (!t.some((x) => x.length && full(x)) && suvSolve(t)) return t;
    }
  }

  // ---------- Uchtasini top: toshlar ustma-ust, {x, y, z, k}. Tosh 2x2 birlik ----------

  const TRAY = 7;
  const over = (a, b) => a.z > b.z && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
  const isFree = (tiles, t) => !tiles.some((o) => o !== t && over(o, t));
  // Turlarni shunday tarqatadiki, toshlarni olishning kamida bitta to'g'ri tartibi bo'ladi. tray - qo'lda turganlar.
  function uchtaDeal(tiles, triples, tray, rnd) {
    let rest = tiles.slice();
    const path = [];
    const need = new Map(); // tur -> yana nechta tosh kerak (boshlangan uchliklar)
    for (const k of tray) need.set(k, (need.get(k) || 3) - 1);
    const queue = triples.slice();
    while (rest.length) {
      const free = rest.filter((t) => isFree(rest, t));
      const t = free[int(rnd, free.length)];
      const has = [...need.keys()].sort((a, b) => need.get(a) - need.get(b));
      const fresh = queue.length && need.size < 3 && (!has.length || rnd() < 0.45);
      const k = fresh ? queue.pop() : need.size > 2 && tray.length ? has[0] : has[int(rnd, has.length)];
      t.k = k;
      path.push(tiles.indexOf(t));
      const left = (need.get(k) || 0) + (fresh ? 3 : 0) - 1;
      if (left) need.set(k, left);
      else need.delete(k);
      rest = rest.filter((x) => x !== t);
    }
    tiles.path = path; // olish tartibi (tekshirish uchun)
    return tiles;
  }
  const uchtaSize = (n) => ({ triples: n === 1 ? 4 : n === 2 ? 6 : Math.min(28, 6 + n), kinds: n === 1 ? 3 : Math.min(18, 4 + Math.floor(n / 1.5)), layers: n === 1 ? 2 : Math.min(6, 2 + Math.ceil(n / 5)) });
  function uchtaLevel(n) {
    const { triples, kinds, layers } = uchtaSize(n);
    const rnd = random(n * 77 + 5);
    const want = triples * 3;
    const tiles = [];
    const [W, H] = [n < 3 ? 5 : 7, n < 3 ? 5 : 8];
    // Har qavat chapga-o'ngga simmetrik, yuqori qavatlar kichikroq va yarim toshga surilgan.
    for (let z = 0; tiles.length < want; z++) {
      const half = z % 2;
      const [w, h] = [W - half, H - half];
      const share = z === layers - 1 ? want : Math.ceil((want - tiles.length) / Math.max(1, layers - z));
      const cells = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < Math.ceil(w / 2); x++) cells.push([x, y, Math.hypot((x - (w - 1) / 2) / w, (y - (h - 1) / 2) / h) + rnd() * 0.35]);
      cells.sort((a, b) => a[2] - b[2]);
      let put = 0;
      for (const [x, y] of cells) {
        for (const cx of new Set([x, w - 1 - x])) {
          if (put >= share || tiles.length >= want) break;
          tiles.push({ x: cx * 2 + half, y: y * 2 + half, z, k: 0 });
          put++;
        }
      }
    }
    const order = shuffle(rnd, range(18)).slice(0, Math.min(kinds, triples));
    const bag = shuffle(rnd, range(triples).map((i) => order[i % order.length]));
    return uchtaDeal(tiles.map((t, id) => ({ ...t, id })), bag, [], rnd);
  }
  // Aralashtirish: qolgan toshlar turi almashadi, yo'l esa yana topiladi.
  function uchtaMix(tiles, tray, rnd) {
    const count = new Map();
    for (const k of [...tiles.map((t) => t.k), ...tray]) count.set(k, (count.get(k) || 0) + 1);
    const bag = [];
    for (const [k, n] of count) for (let i = tray.includes(k) ? 1 : 0; i < n / 3; i++) bag.push(k);
    return uchtaDeal(tiles.map((t) => ({ ...t })), shuffle(rnd, bag), tray, rnd);
  }

  // ---------- Avtobus bekati: odamlar tepadagi yo'lga chiqadi ----------

  const [SEATS, WAIT] = [3, 5];
  // Odamning yo'li: bo'sh kataklardan birinchi qatorgacha. Natija - kataklar yoki null.
  function busPath(g, at) {
    const from = new Map([[at, -1]]);
    const line = [at];
    for (const i of line) {
      if (i < g.w) {
        const path = [];
        for (let k = i; k !== -1; k = from.get(k)) path.unshift(k);
        return path;
      }
      const x = i % g.w;
      for (const j of [i - g.w, x ? i - 1 : -1, x < g.w - 1 ? i + 1 : -1, i + g.w]) {
        if (j < 0 || j >= g.w * g.h || from.has(j) || g.cells[j] !== null) continue;
        from.set(j, i);
        line.push(j);
      }
    }
    return null;
  }
  function busSize(n) {
    const w = n < 3 ? 4 : n < 8 ? 5 : n < 20 ? 6 : 7;
    const h = n === 1 ? 3 : Math.min(9, 3 + Math.ceil(n / 4));
    return { w, h, colors: n === 1 ? 2 : Math.min(8, 3 + Math.floor(n / 4)), walls: n < 5 ? 0 : Math.min(7, Math.floor(n / 4)), hold: n === 1 ? 0 : Math.min(4, 1 + Math.floor(n / 4)) };
  }
  function busLevel(n) {
    const { w, h, colors, walls, hold } = busSize(n);
    for (let k = 0; ; k++) {
      const rnd = random(n * 501 + k * 7919);
      const cells = Array(w * h).fill(0);
      const spots = shuffle(rnd, range(w * h).slice(w));
      spots.slice(0, walls).forEach((i) => (cells[i] = 'x'));
      for (let extra = (w * h - walls) % SEATS, i = walls; extra > 0; extra--, i++) cells[spots[i]] = null;
      const people = cells.filter((c) => c === 0).length;
      const g = { w, h, cells: cells.slice() };
      const order = [];
      while (order.length < people) {
        const can = range(w * h).filter((i) => g.cells[i] === 0 && busPath(g, i));
        if (!can.length) break;
        const i = can[int(rnd, can.length)];
        order.push(i);
        g.cells[i] = null;
      }
      if (order.length < people) continue;
      const buses = shuffle(rnd, range(people / SEATS).map((i) => i % colors));
      // Yuradigan bitta to'g'ri tartib: ba'zilar kutish joyida turadi, lekin u hech qachon to'lmaydi.
      const quota = Array(colors).fill(0);
      buses.forEach((c) => (quota[c] += SEATS));
      const wait = [];
      let [b, on] = [0, 0];
      for (const i of order) {
        const later = range(colors).filter((c) => c !== buses[b] && quota[c] > 0);
        const keep = wait.length < hold && later.length && rnd() < 0.4;
        const c = keep ? later[int(rnd, later.length)] : buses[b];
        quota[c]--;
        cells[i] = c;
        if (keep) wait.push(c);
        else on++;
        while (on === SEATS && b < buses.length - 1) {
          b++;
          on = 0;
          for (let q = wait.length - 1; q >= 0; q--) if (wait[q] === buses[b] && on < SEATS) {
            wait.splice(q, 1);
            on++;
          }
        }
      }
      return { w, h, cells, buses, order };
    }
  }

  // ---------- Kosinka: s - yopiq dasta, w - ochilgan, f - 4 ta uy, t - 7 ustun, d - ustundagi yopiqlar soni ----------

  const RANKS = 'A23456789TJQK';
  const SUITS = 'shdc';
  const rank = (c) => RANKS.indexOf(c[0]);
  const red = (c) => c[1] === 'h' || c[1] === 'd';
  function kosDeal(seed) {
    const deck = shuffle(random(seed), [...SUITS].flatMap((s) => [...RANKS].map((r) => r + s)));
    const t = range(7).map((i) => deck.splice(0, i + 1));
    return { s: deck, w: [], f: [[], [], [], []], t, d: range(7) };
  }
  const kosCopy = (g) => ({ s: g.s.slice(), w: g.w.slice(), f: g.f.map((x) => x.slice()), t: g.t.map((x) => x.slice()), d: g.d.slice() });
  // Joylar: 'w', 'f0'..'f3', 't0'..'t6'. n - ustundan nechta karta.
  const kosPile = (g, at) => (at === 'w' ? g.w : g[at[0]][at[1]]);
  function kosCan(g, from, to, n = 1) {
    if (from === to || to === 'w') return false;
    const a = kosPile(g, from);
    if (n < 1 || n > a.length || (from[0] !== 't' && n > 1) || (from[0] === 't' && a.length - n < g.d[from[1]])) return false;
    const c = a[a.length - n];
    const b = kosPile(g, to);
    if (to[0] === 'f') return n === 1 && (b.length ? b[0][1] === c[1] && rank(c) === b.length : c[0] === 'A');
    return b.length ? red(b.at(-1)) !== red(c) && rank(b.at(-1)) === rank(c) + 1 : c[0] === 'K';
  }
  function kosMove(g, from, to, n = 1) {
    if (!kosCan(g, from, to, n)) return null;
    const next = kosCopy(g);
    const a = kosPile(next, from);
    kosPile(next, to).push(...a.splice(a.length - n));
    if (from[0] === 't' && a.length && next.d[from[1]] >= a.length) next.d[from[1]] = a.length - 1;
    return next;
  }
  function kosDraw(g) {
    const next = kosCopy(g);
    if (next.s.length) next.w.push(next.s.pop());
    else [next.s, next.w] = [next.w.reverse(), []];
    return next;
  }
  const kosDone = (g) => g.f.every((x) => x.length === 13);
  const kosOpen = (g) => !g.s.length && !g.w.length && g.d.every((d) => !d);
  // Eng foydali yurish yoki null (dastadan olish kerak).
  function kosHint(g, rnd) {
    const best = [];
    const add = (v, from, to, n = 1) => best.push([v + (rnd ? rnd() * 3 : 0), from, to, n]);
    const low = Math.min(...g.f.map((x) => x.length));
    for (const from of ['w', ...range(7).map((i) => `t${i}`)]) {
      const pile = kosPile(g, from);
      if (!pile.length) continue;
      for (let i = 0; i < 4; i++) if (kosCan(g, from, `f${i}`)) {
        add(rank(pile.at(-1)) <= low + 1 ? 20 : from[0] === 't' && g.d[from[1]] === pile.length - 1 && pile.length > 1 ? 9 : 3, from, `f${i}`);
        break;
      }
      const n = from === 'w' ? 1 : pile.length - g.d[from[1]];
      for (let i = 0; i < 7; i++) {
        if (!kosCan(g, from, `t${i}`, n)) continue;
        if (from === 'w') add(5, from, `t${i}`);
        else if (g.d[from[1]]) add(10 + g.d[from[1]] / 2, from, `t${i}`, n);
        else if (g.t[i].length && [...g.w, ...g.s].some((c) => c[0] === 'K')) add(4, from, `t${i}`, n);
      }
    }
    best.sort((a, b) => b[0] - a[0]);
    return best[0] ? best[0].slice(1) : null;
  }
  function kosPlay(g, rnd) {
    let idle = 0;
    for (let k = 0; k < 400; k++) {
      if (kosDone(g) || kosOpen(g)) return true;
      const m = kosHint(g, rnd);
      if (m) {
        g = kosMove(g, ...m);
        idle = 0;
      } else {
        if (++idle > g.s.length + g.w.length + 1) return false;
        g = kosDraw(g);
      }
    }
    return false;
  }
  function kosLevel(n) {
    for (let k = 0; ; k++) {
      const g = kosDeal(n * 300 + k);
      for (let i = 0; i < 3; i++) if (kosPlay(g, random(n * 31 + i))) return g;
    }
  }

  // ---------- Bloklar: 8x8, bo'sh katak - 0 ----------

  const N = 8;
  const SHAPES = [
    ['1'], ['11'], ['1', '1'], ['111'], ['1', '1', '1'], ['1111'], ['1', '1', '1', '1'], ['11111'], ['1', '1', '1', '1', '1'], ['11', '11'], ['111', '111'], ['11', '11', '11'], ['111', '111', '111'],
    ['10', '11'], ['01', '11'], ['11', '10'], ['11', '01'], ['100', '111'], ['001', '111'], ['111', '100'], ['111', '001'], ['10', '10', '11'], ['01', '01', '11'], ['11', '10', '10'], ['11', '01', '01'],
    ['100', '100', '111'], ['001', '001', '111'], ['111', '100', '100'], ['111', '001', '001'], ['010', '111'], ['111', '010'], ['10', '11', '10'], ['01', '11', '01'], ['110', '011'], ['011', '110'], ['10', '11', '01'], ['01', '11', '10'],
  ].map((rows) => rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '1' ? [[y, x]] : []))));
  const blokFits = (b, s, y, x) => SHAPES[s].every(([r, c]) => y + r >= 0 && x + c >= 0 && y + r < N && x + c < N && !b[(y + r) * N + x + c]);
  function blokSpots(b, s) {
    const res = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (blokFits(b, s, y, x)) res.push([y, x]);
    return res;
  }
  // Natija: { b, lines: yo'qolgan kataklar, n: nechta qator }
  function blokPut(b, s, y, x, color) {
    const next = b.slice();
    for (const [r, c] of SHAPES[s]) next[(y + r) * N + x + c] = color;
    const gone = new Set();
    let n = 0;
    for (let i = 0; i < N; i++) {
      for (const line of [range(N).map((k) => i * N + k), range(N).map((k) => k * N + i)]) if (line.every((k) => next[k])) {
        n++;
        line.forEach((k) => gone.add(k));
      }
    }
    for (const k of gone) next[k] = 0;
    return { b: next, lines: [...gone], n };
  }
  // Uchta shakl. Imkon bo'lsa, uchalasi ham ketma-ket sig'adigani tanlanadi.
  function blokHand(b, rnd) {
    let hand;
    for (let k = 0; k < 40; k++) {
      hand = range(3).map(() => ({ s: int(rnd, SHAPES.length), c: 1 + int(rnd, 7) }));
      let now = b;
      const ok = hand.every(({ s }) => {
        const spots = blokSpots(now, s);
        if (!spots.length) return false;
        const best = spots.map(([y, x]) => blokPut(now, s, y, x, 1)).sort((p, q) => q.n - p.n)[0];
        now = best.b;
        return true;
      });
      if (ok) return hand;
    }
    return hand;
  }
  const blokScore = (s, n, combo) => SHAPES[s].length + (n ? 10 * n * (n + 1) / 2 * Math.min(8, combo + 1) : 0);

  // ---------- 2048: 4x4, tomonlar 0 tepa, 1 o'ng, 2 past, 3 chap ----------

  // cells - [{ id, v } | null]. Natija: { cells, gain, moved, gone: [[id, qayerga]] , made: [id] } yoki null.
  function slide(cells, dir) {
    const next = Array(16).fill(null);
    const [gone, made] = [[], []];
    let [gain, moved] = [0, false];
    for (let i = 0; i < 4; i++) {
      const line = range(4).map((k) => [i + 4 * k, 4 * i + 3 - k, i + 4 * (3 - k), 4 * i + k][dir]);
      let at = 0;
      let last = null;
      for (const p of line) {
        const c = cells[p];
        if (!c) continue;
        if (last && last.v === c.v && !made.includes(last.id)) {
          const to = line[at - 1];
          next[to] = { id: last.id, v: c.v * 2 };
          made.push(last.id);
          gone.push([c.id, to]);
          gain += c.v * 2;
          last = next[to];
          moved = true;
        } else {
          const to = line[at++];
          next[to] = { ...c };
          last = c;
          if (to !== p) moved = true;
        }
      }
    }
    return moved ? { cells: next, gain, gone, made } : null;
  }
  const stuck = (cells) => [0, 1, 2, 3].every((d) => !slide(cells, d));

  const api = {
    random, int, shuffle, CAP, pourable, pour, full, suvDone, suvSolve, suvLevel, TRAY, isFree, uchtaLevel, uchtaMix, SEATS, WAIT, busPath, busLevel,
    rank, red, kosDeal, kosCan, kosMove, kosDraw, kosDone, kosOpen, kosHint, kosLevel, kosPile, N, SHAPES, blokFits, blokSpots, blokPut, blokHand, blokScore, slide, stuck,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.yakkaSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
