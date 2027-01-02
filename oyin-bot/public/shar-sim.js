// Sharlar poygasi yo'li va fizikasi: server yurgizadi, telefon yo'lni shu fayldan chizadi. y pastga qarab o'sadi.
(function (root) {
  const [R, W, G, H, MAX] = [0.4, 4.6, 16, 1 / 240, 12];
  const [LINE, SPOKE, PUSH] = [0.12, 0.14, 7];

  // Bir xil urug'dan doim bir xil sonlar.
  function dice(seed) {
    let h = 2166136261;
    for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5;
      const x = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
    };
  }

  // Bo'laklar: t - yo'l, y - bo'lak boshi, s - qaysi tomondan (1 yoki -1). Natija - bo'lak balandligi.
  const PARTS = {
    ustun(t, y) {
      for (const [x, dy] of [[-3, 1], [0, 1], [3, 1], [-1.5, 3.4], [1.5, 3.4], [-3, 5.8], [0, 5.8], [3, 5.8]]) t.peg.push([x, y + dy, 0.55, 1.1]);
      return 7.4;
    },
    parrak(t, y, s) {
      t.spin.push([-2.9, y + 1.6, 1.15, 2.2 * s], [0, y + 2.1, 1.15, -2.2 * s], [2.9, y + 1.6, 1.15, 2.2 * s]);
      return 4.8;
    },
    qiya(t, y, s) {
      for (let k = 0; k < 3; k++) {
        const e = k % 2 ? -s : s;
        t.seg.push([e * W, y + k * 3, -e * 2.4, y + 2 + k * 3]);
      }
      return 9.4;
    },
    voronka(t, y) {
      t.seg.push([-W, y, -1.5, y + 3], [W, y, 1.5, y + 3]);
      return 4.8;
    },
    qoziq(t, y) {
      for (let r = 0; r < 4; r++) for (let i = 0; i < (r % 2 ? 4 : 3); i++) t.peg.push([(i - (r % 2 ? 1.5 : 1)) * 2.1, y + 0.8 + r * 1.6, 0.2, 0.5]);
      return 7;
    },
    tegirmon(t, y, s) {
      t.spin.push([-2.3, y + 2.2, 1.7, -2.5 * s], [2.3, y + 2.2, 1.7, 2.5 * s]);
      return 5.6;
    },
    batut(t, y, s) {
      t.peg.push([0, y + 1.8, 1.2, 1.5], [s * 3.1, y + 4.2, 0.7, 1.4], [-s * 2.4, y + 5, 0.7, 1.4]);
      return 6.6;
    },
  };

  // seg [x1, y1, x2, y2], peg [x, y, r, sakratish], spin [x, y, uzunlik, tezlik]
  function track(seed) {
    const next = dice(seed);
    const t = { seg: [], peg: [], spin: [], zone: [], end: 0 };
    const names = Object.keys(PARTS);
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    let y = 3;
    for (const name of names) {
      t.zone.push(y);
      y += PARTS[name](t, y, next() < 0.5 ? 1 : -1);
    }
    t.end = y + 1.5;
    return t;
  }

  const place = (n, next) => Array.from({ length: n }, (_, i) => {
    const line = Math.min(4, n - Math.floor(i / 4) * 4);
    return { x: ((i % 4) - (line - 1) / 2) * 1.9 + (next() - 0.5) * 0.2, y: -0.52 - Math.floor(i / 4), vx: (next() - 0.5) * 0.6, vy: 0, a: 0, w: 0, at: 0 };
  });

  // Shar devorga (n - normal, d - kirib qolgani, e - sakrash, sx sy - devor tezligi) urildi.
  function hit(o, nx, ny, d, e, sx, sy) {
    o.x += nx * d;
    o.y += ny * d;
    const [vx, vy] = [o.vx - sx, o.vy - sy];
    const vn = vx * nx + vy * ny;
    if (vn >= 0) return;
    const j = -(1 + (vn < -0.6 ? e : 0)) * vn;
    o.vx += j * nx;
    o.vy += j * ny;
    const slip = -vx * ny + vy * nx + o.w * R;
    const f = Math.max(-0.25 * j, Math.min(0.25 * j, -slip / 3.5));
    o.vx -= f * ny;
    o.vy += f * nx;
    o.w += (f * 2.5) / R;
  }
  function line(o, x1, y1, x2, y2, r, e, cx, cy, w) {
    const [dx, dy] = [x2 - x1, y2 - y1];
    const k = Math.max(0, Math.min(1, ((o.x - x1) * dx + (o.y - y1) * dy) / (dx * dx + dy * dy)));
    const [px, py] = [x1 + dx * k, y1 + dy * k];
    const d = Math.hypot(o.x - px, o.y - py) || 1e-6;
    if (d < R + r) hit(o, (o.x - px) / d, (o.y - py) / d, R + r - d, e, -(py - cy) * w, (px - cx) * w);
  }
  const near = (list, y, top, low) => list.filter((q) => y > top(q) - 1.5 && y < low(q) + 1.5);

  // time - poyga boshidan soniya. Marraga yetgan sharga at yoziladi.
  function step(t, balls, time) {
    for (const o of balls) {
      o.vy += G * H;
      const v = Math.hypot(o.vx, o.vy);
      if (v > MAX) {
        o.vx *= MAX / v;
        o.vy *= MAX / v;
      }
      o.x += o.vx * H;
      o.y += o.vy * H;
      o.a += o.w * H;
      o.w *= 0.999;
      if (o.x < R - W) hit(o, 1, 0, R - W - o.x, 0.35, 0, 0);
      if (o.x > W - R) hit(o, -1, 0, o.x - W + R, 0.35, 0, 0);
      for (const q of near(t.seg, o.y, (x) => x[1], (x) => x[3])) line(o, ...q, LINE, 0.35, 0, 0, 0);
      for (const [x, y, r, e] of t.peg) {
        const d = Math.hypot(o.x - x, o.y - y) || 1e-6;
        if (d < R + r) hit(o, (o.x - x) / d, (o.y - y) / d, R + r - d, e, 0, 0);
      }
      for (const [x, y, len, w] of t.spin) {
        if (Math.abs(o.y - y) > len + 1) continue;
        for (let k = 0; k < 2; k++) {
          const a = w * time + (k * Math.PI) / 2;
          const [c, s] = [Math.cos(a) * len, Math.sin(a) * len];
          line(o, x - c, y - s, x + c, y + s, SPOKE, 0.3, x, y, w);
        }
      }
      if (!o.at && o.y > t.end) o.at = time;
      const floor = t.end + 3.2;
      if (o.y > floor) hit(o, 0, -1, o.y - floor, 0.3, 0, 0);
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const [a, b] = [balls[i], balls[j]];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6;
      if (d >= 2 * R) continue;
      const [nx, ny, c] = [(b.x - a.x) / d, (b.y - a.y) / d, (2 * R - d) / 2];
      a.x -= nx * c;
      a.y -= ny * c;
      b.x += nx * c;
      b.y += ny * c;
      const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (v >= 0) continue;
      a.vx += 0.7 * v * nx;
      a.vy += 0.7 * v * ny;
      b.vx -= 0.7 * v * nx;
      b.vy -= 0.7 * v * ny;
    }
  }
  // Turtish: 1 o'ngga, 2 pastga, 3 chapga.
  function push(o, dir) {
    if (dir === 2) o.vy = Math.max(o.vy, 0) + PUSH;
    else {
      o.vx = (dir === 1 ? 1 : -1) * (Math.max(0, dir === 1 ? o.vx : -o.vx) + PUSH);
      o.vy -= 1.5;
    }
  }

  const api = { R, W, H, LINE, SPOKE, dice, track, place, step, push };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.sharSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
