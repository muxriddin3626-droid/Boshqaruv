// Mashina poygasi fizikasi: server yurgizadi, telefon shu fayl bilan oldindan chizadi.
// z - yo'l bo'ylab masofa, x - yo'lning eni bo'yicha joy: -1 chap chet, 1 o'ng chet.
(function (root) {
  const [LONG, TICK, SUB] = [5000, 50, 10]; // SUB - fizika bo'lagi, ms
  const [TOP, FAST, GRASS] = [62, 92, 30]; // eng katta tezlik: oddiy, nitro bilan, o't ustida
  const TANK = 3;
  const REACH = { n: 0.33, k: 0.3, p: 0.32 }; // nitro, konus, ko'lmak: shuncha yaqin kelsa tegadi
  const LANES = [-0.62, 0, 0.62];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function dice(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Yo'l raqamdan quriladi: serverda ham, telefonda ham bir xil chiqadi.
  function track(seed) {
    const rand = dice(seed);
    const [bends, items] = [[], []];
    for (let z = 260; z < LONG - 200;) {
      const long = 180 + rand() * 220;
      bends.push({ z, long, c: (rand() < 0.5 ? -1 : 1) * (0.35 + rand() * 0.65) });
      z += long + 40 + rand() * 160;
    }
    for (let z = 170; z < LONG - 60; z += 46 + rand() * 22) {
      const at = Math.round(z);
      const lane = Math.floor(rand() * 3);
      const what = rand();
      if (what < 0.2) items.push({ z: at, x: LANES[lane], t: 'n' });
      else if (what < 0.45) items.push({ z: at, x: LANES[lane], t: 'p' });
      else if (what < 0.72) items.push({ z: at, x: LANES[lane], t: 'k' });
      else {
        // Ikki yo'lak yopiq, ochig'ida ba'zan nitro bor.
        LANES.forEach((x, k) => k !== lane && items.push({ z: at, x, t: 'k' }));
        if (what > 0.93) items.push({ z: at, x: LANES[lane], t: 'n' });
      }
    }
    return { bends, items };
  }
  function turn(road, z) {
    const b = road.bends.find((q) => z >= q.z && z < q.z + q.long);
    return b ? b.c * Math.sin((Math.PI * (z - b.z)) / b.long) : 0;
  }
  // k - navbatdagi buyum raqami, used - ishlatilgan nitro soni.
  const car = (x) => ({ z: 0, x, v: 0, boost: 0, slip: 0, tank: 1, used: 0, k: 0, hits: 0 });

  function touch(c, item) {
    if (Math.abs(c.x - item.x) > REACH[item.t]) return;
    if (item.t === 'n') c.tank = Math.min(TANK, c.tank + 1);
    else {
      c.hits++;
      if (item.t === 'k') c.v *= 0.4;
      else c.slip = 0.8;
    }
  }
  // to - mo'ljal x, uses - nitro necha marta bosilgani, more - tezlik ko'paytmasi.
  function step(c, road, to, uses, ms, more = 1) {
    if (uses > c.used) {
      c.used = uses;
      if (c.tank > 0 && c.z < LONG) {
        c.tank--;
        c.boost = 1.7;
      }
    }
    for (let left = ms; left > 0; left -= SUB) {
      const dt = Math.min(SUB, left) / 1000;
      const over = c.z >= LONG;
      const top = over ? 20 : (Math.abs(c.x) > 1.02 ? GRASS : c.boost > 0 ? FAST : c.slip > 0 ? 44 : TOP) * more;
      c.v = c.v < top ? Math.min(top, c.v + (c.boost > 0 ? 75 : 30) * dt) : Math.max(top, c.v - 65 * dt);
      // Tez ketayotganda burilish mashinani tashqariga suradi.
      const side = 2 * Math.min(1, c.v / 25) * (c.slip > 0 ? 0.3 : 1) * dt;
      c.x += clamp(to - c.x, -side, side) - turn(road, c.z) * (c.v / TOP) ** 2 * 0.95 * dt;
      c.x = clamp(c.x, -1.35, 1.35);
      c.z += c.v * dt;
      c.boost = Math.max(0, c.boost - dt);
      c.slip = Math.max(0, c.slip - dt);
      while (c.k < road.items.length && road.items[c.k].z <= c.z) touch(c, road.items[c.k++]);
    }
  }
  // Orqada qolgan ozgina tezroq yuradi: poyga oxirigacha qiziq bo'ladi.
  const chase = (z, lead) => 1 + clamp((lead - z) / 1800, 0, 0.07);

  const api = { LONG, TICK, TOP, FAST, TANK, LANES, track, turn, car, step, chase };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.avtoSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
