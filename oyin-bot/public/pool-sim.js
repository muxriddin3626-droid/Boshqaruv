// Billiard fizikasi: serverda ham, telefonda ham aynan shu fayl ishlaydi.
// Faqat + - * / va sqrt ishlatiladi, shuning uchun hamma joyda natija bir xil.
(function (root) {
  const W = 1000;
  const H = 500;
  const R = 17;
  const DT = 1 / 400;
  const SLOW = 420; // dumalash qarshiligi
  const MAX = 2700;
  const POCKETS = [[-3, -3, 39], [W / 2, -13, 35], [W + 3, -3, 39], [-3, H + 3, 39], [W / 2, H + 13, 35], [W + 3, H + 3, 39]];

  // balls: [{ n, x, y }], shot: { dx, dy, p } (p - 1..100)
  function run(balls, shot) {
    const list = balls.map((b) => ({ n: b.n, x: b.x, y: b.y, vx: 0, vy: 0 }));
    const cue = list.find((b) => b.n === 0);
    const len = Math.sqrt(shot.dx * shot.dx + shot.dy * shot.dy);
    const v = (MAX * (6 + 0.94 * shot.p)) / 100;
    cue.vx = (shot.dx / len) * v;
    cue.vy = (shot.dy / len) * v;
    const sim = { balls: list, potted: [], first: null, steps: 0, hits: 0, done: false, step };

    function step() {
      let moving = false;
      sim.steps++;
      for (const b of list) {
        const s = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (!s) continue;
        const k = Math.max(0, s - (SLOW + s * 0.12) * DT) / s;
        b.vx *= k;
        b.vy *= k;
        b.x += b.vx * DT;
        b.y += b.vy * DT;
        if (k) moving = true;
      }
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          const x = b.x - a.x;
          const y = b.y - a.y;
          const d2 = x * x + y * y;
          if (d2 >= 4 * R * R || !d2) continue;
          const d = Math.sqrt(d2);
          const nx = x / d;
          const ny = y / d;
          const push = (2 * R - d) / 2;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel <= 0) continue;
          const f = rel * 0.975;
          a.vx -= nx * f;
          a.vy -= ny * f;
          b.vx += nx * f;
          b.vy += ny * f;
          moving = true;
          if (rel > 30) sim.hits++;
          if (sim.first === null && (a.n === 0 || b.n === 0)) sim.first = a.n || b.n;
        }
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        const inPocket = POCKETS.some(([x, y, r]) => (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) < r * r);
        if (inPocket || b.x < -6 || b.y < -6 || b.x > W + 6 || b.y > H + 6) {
          sim.potted.push(b.n);
          list.splice(i, 1);
          continue;
        }
        const nearX = b.x < 38 || b.x > W - 38 || Math.abs(b.x - W / 2) < 29;
        const nearY = b.y < 38 || b.y > H - 38;
        if (!nearY) {
          if (b.x < R && b.vx < 0) bounce(b, 'x', R);
          if (b.x > W - R && b.vx > 0) bounce(b, 'x', W - R);
        }
        if (!nearX) {
          if (b.y < R && b.vy < 0) bounce(b, 'y', R);
          if (b.y > H - R && b.vy > 0) bounce(b, 'y', H - R);
        }
      }
      if (!moving || sim.steps > 8000) sim.done = true;
      return !sim.done;
    }
    return sim;
  }
  function bounce(b, axis, at) {
    b[axis] = at;
    b[`v${axis}`] *= -0.78;
  }
  function finish(sim) {
    while (sim.step());
    return sim;
  }
  // Zarba yo'li: birinchi tegadigan shar yoki bort. Mo'ljal chizig'i uchun.
  function aim(balls, x, y, dx, dy) {
    const len = Math.sqrt(dx * dx + dy * dy);
    const ux = dx / len;
    const uy = dy / len;
    let best = Infinity;
    let hit = null;
    for (const b of balls) {
      if (b.n === 0) continue;
      const t = (b.x - x) * ux + (b.y - y) * uy;
      const off = (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) - t * t;
      if (t <= 0 || off >= 4 * R * R) continue;
      const at = t - Math.sqrt(4 * R * R - off);
      if (at < best) [best, hit] = [at, b];
    }
    const wall = Math.min(ux > 0 ? (W - R - x) / ux : ux < 0 ? (R - x) / ux : Infinity, uy > 0 ? (H - R - y) / uy : uy < 0 ? (R - y) / uy : Infinity);
    if (wall < best) [best, hit] = [wall, null];
    return { x: x + ux * best, y: y + uy * best, hit, d: best };
  }
  const free = (balls, x, y) =>
    x >= R && y >= R && x <= W - R && y <= H - R && balls.every((b) => b.n === 0 || (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) >= 4 * R * R);

  const api = { W, H, R, DT, POCKETS, run, finish, aim, free };
  if (typeof module !== 'undefined') module.exports = api;
  else root.PoolSim = api;
})(typeof globalThis === 'undefined' ? this : globalThis);
