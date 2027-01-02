// Basketbol fizikasi: otish kuchidan to'pning butun yo'li chiqadi. Server ham, telefon ham shu bilan hisoblaydi.
// Maydon W x H, y pastga qarab o'sadi. Savat - { x, y }: halqa markazi, from - to'p turgan joy.
(function (root) {
  const [W, H, FLOOR, R] = [100, 130, 118, 5];
  const [RING, WEIGHT, MOST] = [9, 150, 230]; // halqa yarim eni, tortishish, eng katta kuch
  const [BOARD, TALL] = [13, 25]; // shit halqa markazidan qancha o'ngda va bo'yi
  const DT = 1 / 240;
  const LAST = 3.4; // soniya
  const START = FLOOR - 14;

  function fly(hoop, vx, vy) {
    const p = { x: hoop.from, y: START, vx, vy };
    const path = [[p.x, p.y]];
    let [touch, got, at] = [false, false, 0];
    const bangs = [];
    const bump = (nx, ny, keep, t) => {
      const speed = p.vx * nx + p.vy * ny;
      if (speed >= 0) return;
      p.vx -= (1 + keep) * speed * nx;
      p.vy -= (1 + keep) * speed * ny;
      if (speed < -12) bangs.push(t);
    };
    for (let k = 1; k * DT < LAST; k++) {
      const was = p.y;
      p.vy += WEIGHT * DT;
      p.x += p.vx * DT;
      p.y += p.vy * DT;
      if (!got && was < hoop.y && p.y >= hoop.y && Math.abs(p.x - hoop.x) < RING - 1) {
        got = true;
        at = k * DT;
        p.vx *= 0.2;
        p.vy *= 0.45;
      }
      if (!got) {
        for (const side of [-RING, RING]) {
          const [dx, dy] = [p.x - hoop.x - side, p.y - hoop.y];
          const far = Math.hypot(dx, dy);
          if (far >= R || !far) continue;
          touch = true;
          bump(dx / far, dy / far, 0.5, k * DT);
          p.x = hoop.x + side + (dx / far) * R;
          p.y = hoop.y + (dy / far) * R;
        }
        const wall = hoop.x + BOARD;
        if (p.y > hoop.y - TALL && p.y < hoop.y + 4 && p.x + R > wall && p.x < wall && p.vx > 0) {
          touch = true;
          p.x = wall - R;
          bump(-1, 0, 0.62, k * DT);
        }
      }
      if (p.y > FLOOR - R) {
        p.y = FLOOR - R;
        bump(0, -1, 0.6, k * DT);
      }
      if (k % 4 === 0) path.push([p.x, p.y]);
      if (p.x < -20 || p.x > W + 20) break;
    }
    // Hech narsaga tegmay tushsa - 3 ochko.
    return { path, bangs, at, clean: got && !touch, gain: got ? (touch ? 2 : 3) : 0 };
  }
  // Halqa markaziga tushadigan kuch: high - to'p halqadan qancha baland chiqishi.
  function aim(hoop, high) {
    const top = START - hoop.y + high;
    const vy = Math.sqrt(2 * WEIGHT * top);
    return [(hoop.x - hoop.from) / (vy / WEIGHT + Math.sqrt((2 * high) / WEIGHT)), -vy];
  }

  const api = { W, H, FLOOR, R, RING, BOARD, TALL, START, MOST, STEP: 4 * DT, fly, aim };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.basketSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
