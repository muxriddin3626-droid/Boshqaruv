// Aeroxokkey fizikasi: server yurgizadi, telefon shu fayl bilan oldindan chizadi (internet kechikishi sezilmasin).
// Stol W x H. 0-o'yinchi darvozasi pastda (y = H), 1-o'yinchiniki tepada.
(function (root) {
  const [W, H, R, P] = [100, 160, 5, 8]; // R - shayba, P - bita radiusi
  const [LEFT, RIGHT] = [31, 69]; // darvoza og'zi
  const [TICK, SUB] = [40, 8]; // ms: server qadami va fizika bo'lagi
  const [FAST, HAND] = [210, 420]; // birlik/s: shayba va bitaning eng katta tezligi
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Bita faqat o'z yarmida yuradi.
  const home = (i, x, y) => [clamp(x, P, W - P), i ? clamp(y, P, H / 2 - P / 2) : clamp(y, H / 2 + P / 2, H - P)];

  function walls(p) {
    const mouth = p.x > LEFT && p.x < RIGHT;
    if (p.x < R || p.x > W - R) {
      p.x = clamp(p.x, R, W - R);
      p.vx *= -0.9;
      if (Math.abs(p.vx) < 2) p.vx = p.x < W / 2 ? 2 : -2;
    }
    if (!mouth && (p.y < R || p.y > H - R)) {
      p.y = clamp(p.y, R, H - R);
      p.vy *= -0.9;
      if (Math.abs(p.vy) < 2) p.vy = p.y < H / 2 ? 2 : -2;
    }
  }

  // Natija: gol urgan o'yinchi yoki -1. to - [x, y] mo'ljallar, live - shayba harakatdami.
  function step(s, to, ms, live = true) {
    const p = s.puck;
    for (let left = ms; left > 0; left -= SUB) {
      const dt = Math.min(SUB, left) / 1000;
      const moved = s.pads.map((a, i) => {
        const [tx, ty] = home(i, ...(to[i] || [a.x, a.y]));
        const far = Math.hypot(tx - a.x, ty - a.y);
        const k = far ? Math.min(1, (HAND * dt) / far) : 0;
        const [dx, dy] = [(tx - a.x) * k, (ty - a.y) * k];
        a.x += dx;
        a.y += dy;
        return [dx / dt, dy / dt];
      });
      if (!live) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const slow = Math.exp(-0.28 * dt);
      p.vx *= slow;
      p.vy *= slow;
      if (p.y < -R) return 0;
      if (p.y > H + R) return 1;
      walls(p);
      s.pads.forEach((a, i) => {
        const [dx, dy] = [p.x - a.x, p.y - a.y];
        const far = Math.hypot(dx, dy);
        if (far >= R + P) return;
        const [nx, ny] = far ? [dx / far, dy / far] : [0, i ? 1 : -1];
        const [ux, uy] = moved[i].map((v) => clamp(v, -170, 170));
        const speed = (p.vx - ux) * nx + (p.vy - uy) * ny;
        if (speed < 0) {
          p.vx -= 1.85 * speed * nx;
          p.vy -= 1.85 * speed * ny;
          if (speed < -14) s.hits = (s.hits || 0) + 1; // shunchaki tegib turish urish emas
        }
        p.x = a.x + nx * (R + P);
        p.y = a.y + ny * (R + P);
        const all = Math.hypot(p.vx, p.vy);
        if (all > FAST) [p.vx, p.vy] = [(p.vx / all) * FAST, (p.vy / all) * FAST];
        walls(p);
        // Shayba devor bilan bita orasida qolsa, bita chekinadi.
        const [bx, by] = [p.x - a.x, p.y - a.y];
        const now = Math.hypot(bx, by);
        if (now < R + P - 0.01) [a.x, a.y] = home(i, p.x - (bx / (now || 1)) * (R + P), p.y - (by / (now || 1)) * (R + P));
      });
    }
    return -1;
  }

  const api = { W, H, R, P, LEFT, RIGHT, TICK, home, step };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.xokkeySim = api;
})(typeof globalThis === 'object' ? globalThis : this);
