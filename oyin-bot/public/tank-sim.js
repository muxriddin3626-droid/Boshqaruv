// Tanklar jangi: yer shakli va o'q yo'li. Server hisoblaydi, telefon aynan shu yo'lni chizadi. y yuqoriga qarab o'sadi.
(function (root) {
  const [W, H, STEP, N] = [320, 300, 2, 161]; // yer har 2 birlikda bitta balandlik
  const [GRAV, DT, BASE] = [100, 1 / 60, 8];
  const FUEL = 40; // bir navbatda shuncha birlik yursa boʻladi
  const rolling = (far) => (far ? 500 + Math.abs(far) * 42 : 0); // shuncha masofani necha ms da yuradi
  const GUNS = {
    oddiy: { icon: '💣', name: 'Oddiy', r: 20, dmg: 34 },
    katta: { icon: '💥', name: 'Katta', r: 36, dmg: 50 },
    uch: { icon: '🎇', name: 'Uchta', r: 16, dmg: 24, fan: [-6, 0, 6] },
  };
  const level = (land, x) => {
    const k = Math.max(0, Math.min(N - 1.001, x / STEP));
    const a = Math.floor(k);
    return land[a] + (land[a + 1] - land[a]) * (k - a);
  };
  const top = (land, x) => level(land, x) + 5; // tank o'rtasi

  // Tank dx birlik yurmoqchi: chetda, tik jarda yoki boshqa tank oldida toʻxtaydi. Yangi joyini qaytaradi.
  function drive(land, tanks, by, dx) {
    let { x } = tanks[by];
    const way = Math.sign(dx);
    for (let left = Math.abs(dx); left > 0; left--) {
      const next = x + way * Math.min(1, left);
      if (next < 12 || next > W - 12) break;
      if (level(land, next + way * 9) - level(land, next + way * 3) > 11) break;
      if (tanks.some((t, i) => i !== by && Math.abs(t.x - next) < 26 && Math.abs(t.x - next) < Math.abs(t.x - x))) break;
      x = next;
    }
    return x;
  }

  // Bitta o'q yo'li: nuqtalar va qayerga tushgani. tanks - [{x, hp}], by - otgan tank (chiqishda o'ziga tegmaydi).
  function fly(land, tanks, by, angle, power, wind) {
    const a = (angle * Math.PI) / 180;
    let [x, y] = [tanks[by].x + Math.cos(a) * 11, top(land, tanks[by].x) + 3 + Math.sin(a) * 11];
    let [vx, vy] = [Math.cos(a) * power * 2.35, Math.sin(a) * power * 2.35];
    const path = [[x, y]];
    for (let k = 0; k < 720; k++) {
      vx += wind * DT;
      vy -= GRAV * DT;
      x += vx * DT;
      y += vy * DT;
      path.push([x, y]);
      if (x < -40 || x > W + 40) return { path, hit: null };
      const own = k < 12 ? by : -1;
      if (tanks.some((t, i) => i !== own && t.hp > 0 && Math.hypot(x - t.x, y - top(land, t.x)) < 7)) return { path, hit: [x, y] };
      if (x >= 0 && x <= W && y <= level(land, x)) return { path, hit: [x, level(land, x)] };
      if (y < 0) return { path, hit: null };
    }
    return { path, hit: null };
  }
  function crater(land, x, y, r) {
    for (let k = 0; k < N; k++) {
      const dx = k * STEP - x;
      if (Math.abs(dx) >= r) continue;
      const half = Math.sqrt(r * r - dx * dx);
      const gone = Math.min(land[k], y + half) - Math.max(BASE, y - half);
      if (gone > 0) land[k] = Math.max(BASE, land[k] - gone);
    }
  }
  // Butun zarba: har bir o'q yo'li, portlash va zarar. land va tanks o'zgaradi.
  function shoot(land, tanks, { by, angle, power, gun, wind, move = 0 }) {
    const from = tanks[by].x;
    if (move) tanks[by].x = drive(land, tanks, by, move); // avval yuradi, keyin otadi
    const way = rolling(tanks[by].x - from);
    const { r, dmg, fan = [0] } = GUNS[gun];
    const shots = fan.map((d) => fly(land, tanks, by, angle + d, power, wind));
    const loss = tanks.map(() => 0);
    for (const { hit } of shots) {
      if (!hit) continue;
      tanks.forEach((t, i) => {
        if (t.hp <= 0) return;
        const far = Math.max(0, Math.hypot(hit[0] - t.x, hit[1] - top(land, t.x)) - 6);
        if (far < r) loss[i] += Math.round(dmg * (1 - (far / r) * 0.75));
      });
    }
    for (const { hit } of shots) if (hit) crater(land, ...hit, r);
    tanks.forEach((t, i) => {
      loss[i] = Math.min(t.hp, loss[i]);
      t.hp -= loss[i];
    });
    return { shots, loss, way, ms: Math.round(way + (Math.max(...shots.map((s) => s.path.length)) * DT * 1000) / 1.35) };
  }

  const api = { W, H, STEP, N, GUNS, FUEL, level, top, fly, drive, shoot };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.tankSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
