// "Pufakchalar jangi": to'pning yo'li va maydon hisobi. Server hisoblaydi, telefon mo'ljal chizig'ini shu bilan chizadi.
// Maydon qatorlardan iborat, har ikkinchi qator yarim pufak surilgan. odd - eng tepadagi qator surilganmi.
(function (root) {
  const [COLS, ROWS] = [9, 12]; // ROWS - shu qatorga yetsa maydon to'lgan
  const [W, TALL] = [18, Math.sqrt(3)]; // pufak radiusi 1
  const [GX, GY] = [9, 1 + 12.7 * TALL]; // otadigan joy
  const moved = (odd, r) => (r + (odd ? 1 : 0)) % 2;
  const long = (odd, r) => COLS - moved(odd, r);
  const spot = (odd, r, c) => [1 + 2 * c + moved(odd, r), 1 + r * TALL];
  function around(odd, r, c) {
    const m = moved(odd, r);
    return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + m], [r - 1, c + m], [r + 1, c - 1 + m], [r + 1, c + m]].filter(([y, x]) => y >= 0 && x >= 0 && x < long(odd, y));
  }
  const at = (rows, r, c) => rows[r]?.[c] ?? -1;

  // rows[r][c] - rang yoki -1. Natija: qayerga yopishadi va bosib o'tgan yo'li.
  function fly(rows, odd, dx, dy) {
    const far = Math.sqrt(dx * dx + dy * dy) || 1;
    let [x, y, vx] = [GX, GY, (dx / far) * 0.2];
    const vy = (-Math.abs(dy) / far) * 0.2;
    const path = [[x, y]];
    for (let k = 0; k < 900; k++) {
      x += vx;
      y += vy;
      if (x < 1 || x > W - 1) {
        x = x < 1 ? 2 - x : 2 * (W - 1) - x;
        vx = -vx;
      }
      path.push([x, y]);
      let hit = y <= 1;
      const near = Math.round((y - 1) / TALL);
      for (let r = Math.max(0, near - 1); r <= near + 1 && !hit; r++) {
        for (let c = 0; c < long(odd, r); c++) {
          if (at(rows, r, c) < 0) continue;
          const [bx, by] = spot(odd, r, c);
          if ((bx - x) * (bx - x) + (by - y) * (by - y) < 3) {
            hit = true;
            break;
          }
        }
      }
      if (!hit) continue;
      let best = null;
      for (let r = Math.max(0, near - 1); r <= near + 1; r++) {
        for (let c = 0; c < long(odd, r); c++) {
          if (at(rows, r, c) >= 0) continue;
          const [bx, by] = spot(odd, r, c);
          const d = (bx - x) * (bx - x) + (by - y) * (by - y);
          if (!best || d < best.d) best = { r, c, d };
        }
      }
      return { cell: [best.r, best.c], path };
    }
    return { cell: [0, 0], path };
  }
  function group(rows, odd, r, c, same) {
    const seen = new Set([`${r},${c}`]);
    const list = [[r, c]];
    for (const [y, x] of list) {
      for (const [ny, nx] of around(odd, y, x)) {
        const key = `${ny},${nx}`;
        const v = at(rows, ny, nx);
        if (v < 0 || seen.has(key) || (same && v !== rows[r][c])) continue;
        seen.add(key);
        list.push([ny, nx]);
      }
    }
    return list;
  }
  // Pufak yopishgach: 3 ta bir xil rang yoriladi, tepaga ulanmay qolganlari tushib ketadi. rows o'zgaradi.
  function land(rows, odd, [r, c], color) {
    while (rows.length <= r) rows.push(Array(long(odd, rows.length)).fill(-1));
    rows[r][c] = color;
    const pop = group(rows, odd, r, c, true);
    if (pop.length < 3) return { pop: [], fall: [] };
    const gone = pop.map(([y, x]) => [y, x, rows[y][x]]);
    for (const [y, x] of pop) rows[y][x] = -1;
    const held = new Set();
    rows[0].forEach((v, x) => v >= 0 && !held.has(`0,${x}`) && group(rows, odd, 0, x, false).forEach(([y, z]) => held.add(`${y},${z}`)));
    const fall = [];
    rows.forEach((row, y) => row.forEach((v, x) => v >= 0 && !held.has(`${y},${x}`) && fall.push([y, x, v])));
    for (const [y, x] of fall) rows[y][x] = -1;
    while (rows.length > 1 && rows[rows.length - 1].every((v) => v < 0)) rows.pop();
    return { pop: gone, fall };
  }

  const api = { COLS, ROWS, W, TALL, GX, GY, long, spot, fly, land };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.pufakSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
