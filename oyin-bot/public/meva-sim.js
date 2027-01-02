// "Meva qo'shish" fizikasi. Telefon va server bir xil qadam yuritadi, shuning uchun natija ham aynan bir xil:
// faqat + - * / va ildiz ishlatiladi (sin, cos har telefonda ozgina boshqacha chiqishi mumkin).
(function (root) {
  const [W, H, LINE, TOP] = [100, 126, 22, 11]; // idish, xavf chizig'i va meva tashlanadigan balandlik
  const SIZES = [4, 5.4, 7, 8.4, 10, 12, 14.2, 16.4, 18.8, 21.4, 24.4];
  const STEP = 1000 / 60;
  const [END, COOL] = [7200, 33]; // qadamlarda: o'yin uzunligi va ikki tashlash orasi
  const [HIGH, LOSS] = [110, 50]; // chiziqdan shuncha qadam chiqib tursa, idish tozalanadi

  function dice(seed, n) {
    let t = (seed + Math.imul(n + 1, 0x6d2b79f5)) | 0;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const make = (seed) => ({ seed, t: 0, balls: [], drops: 0, last: -COOL, id: 0, score: 0, big: 0, high: 0, full: 0, merges: 0, news: [] });
  // Nechanchi tashlashda qaysi meva: hammaga bir xil.
  const fruit = (seed, n) => (n < 2 ? 0 : Math.floor(dice(seed, n) * 5));
  const limit = (k, x) => Math.max(SIZES[k], Math.min(W - SIZES[k], x));
  const worth = (k) => ((k + 1) * (k + 2)) / 2;

  function add(s, k, x, y) {
    s.balls.push({ id: ++s.id, k, x, y, px: x, py: y, a: 0 });
  }
  function drop(s, x) {
    const k = fruit(s.seed, s.drops++);
    s.last = s.t;
    add(s, k, limit(k, x), TOP);
  }
  function step(s) {
    s.t++;
    const { balls } = s;
    for (const b of balls) {
      let vx = (b.x - b.px) * 0.985;
      let vy = (b.y - b.py) * 0.995 + 0.07;
      const v = Math.sqrt(vx * vx + vy * vy);
      if (v > 2.6) [vx, vy] = [(vx / v) * 2.6, (vy / v) * 2.6];
      [b.px, b.py] = [b.x, b.y];
      b.x += vx;
      b.y += vy;
      b.a++;
    }
    const pairs = [];
    for (let turn = 0; turn < 5; turn++) {
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i];
        const ra = SIZES[a.k];
        for (let j = i + 1; j < balls.length; j++) {
          const b = balls[j];
          const all = ra + SIZES[b.k];
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          if (dy > all || dy < -all || dx > all || dx < -all) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= all * all) continue;
          if (a.k === b.k) {
            pairs.push([a, b]);
            continue;
          }
          const d = Math.sqrt(d2) || 0.01;
          const [ma, mb] = [ra * ra, SIZES[b.k] * SIZES[b.k]];
          const push = (all - d) / d / (ma + mb);
          a.x -= dx * push * mb;
          a.y -= dy * push * mb;
          b.x += dx * push * ma;
          b.y += dy * push * ma;
        }
      }
      for (const b of balls) {
        const r = SIZES[b.k];
        if (b.x < r) b.x = r;
        else if (b.x > W - r) b.x = W - r;
        if (b.y > H - r) {
          b.y = H - r;
          b.px += (b.x - b.px) * 0.12; // yerga ishqalanish
        }
      }
    }
    if (pairs.length) {
      const gone = new Set();
      for (const [a, b] of pairs) {
        if (gone.has(a) || gone.has(b)) continue;
        gone.add(a).add(b);
        s.score += worth(a.k + 1) + (a.k === SIZES.length - 1 ? 100 : 0);
        s.merges++;
        const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
        s.news.push([s.t, a.k + 1, x, y]);
        if (a.k + 1 < SIZES.length) {
          add(s, a.k + 1, limit(a.k + 1, x), y);
          s.big = Math.max(s.big, a.k + 1);
        }
      }
      s.balls = balls.filter((b) => !gone.has(b));
    }
    if (s.news.length > 12) s.news.splice(0, s.news.length - 12);
    s.high = s.balls.some((b) => b.a > 70 && b.y - SIZES[b.k] < LINE) ? s.high + 1 : 0;
    if (s.high > HIGH) {
      s.balls = [];
      s.high = 0;
      s.full++;
      s.score = Math.max(0, s.score - LOSS);
    }
  }
  function run(s, to) {
    while (s.t < Math.min(to, END)) step(s);
  }
  // [[qadam, x], ...] bo'yicha o'yinni boshidan tiklaydi.
  function replay(seed, drops) {
    const s = make(seed);
    for (const [t, x] of drops) {
      run(s, t);
      drop(s, x);
    }
    return s;
  }

  const api = { W, H, LINE, TOP, SIZES, STEP, END, COOL, LOSS, make, fruit, limit, drop, step, run, replay };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.mevaSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
