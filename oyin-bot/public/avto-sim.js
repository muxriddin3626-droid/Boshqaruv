// Mashina poygasi fizikasi: server yurgizadi, telefon shu fayl bilan oldindan chizadi.
// z - yo'l bo'ylab masofa, x - yo'lning eni bo'yicha joy: -1 chap chet, 1 o'ng chet.
(function (root) {
  const [LAP, LAPS, TICK, SUB] = [1800, 3, 50, 10]; // SUB - fizika bo'lagi, ms
  const LONG = LAP * LAPS;
  const [TOP, FAST, GRASS] = [66, 98, 30]; // eng katta tezlik: oddiy, nitro bilan, yo'ldan chiqqanda
  const START = 9; // start turbosi: shu masofagacha bosishga ulgurish kerak
  const [TANK, AIR, DRIFT] = [3, 0.85, 0.9]; // nitro sig'imi, tramplindan uchish va driftdan turbo olish vaqti, s
  // Shuncha yaqin kelsa tegadi: nitro, konus, ko'lmak, turbo yo'lak, tramplin.
  const REACH = { n: 0.33, k: 0.3, p: 0.32, s: 0.34, r: 0.34 };
  const LANES = [-0.62, 0, 0.62];
  const WORLDS = 3; // tungi shahar, sahro, qorli tog'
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
    const [one, items] = [[], []];
    const world = Math.floor(rand() * WORLDS);
    const main = rand() < 0.5 ? -1 : 1; // trassa aylana bo'lgani uchun burilishlar ko'proq shu tomonga
    for (let z = 190; z < LAP - 230;) {
      const long = Math.min(LAP - 60 - z, 170 + rand() * 200);
      one.push({ z, long, c: main * (one.length % 3 === 2 ? -1 : 1) * (0.55 + rand() * 0.6) });
      z += long + 40 + rand() * 110;
    }
    const bends = [];
    for (let lap = 0; lap < LAPS; lap++) {
      for (const b of one) bends.push({ ...b, z: b.z + lap * LAP });
      for (let z = lap * LAP + (lap ? 60 : 170); z < (lap + 1) * LAP - 60; z += 46 + rand() * 24) {
        const at = Math.round(z);
        const lane = Math.floor(rand() * 3);
        const what = rand();
        const lay = (t, x = LANES[lane], up = 0) => items.push({ z: at + up, x, t });
        if (what < 0.17) lay('n');
        else if (what < 0.31) lay('p');
        else if (what < 0.45) lay('s');
        else if (what < 0.57) {
          // Tramplin: ortidagi to'siq ustidan uchib o'tiladi.
          lay('r');
          lay('k', LANES[lane], 24);
          lay('k', LANES[(lane + 1) % 3], 24);
          z += 30;
        } else if (what < 0.77) lay('k');
        else {
          // Ikki yo'lak yopiq, ochig'ida ba'zan nitro bor.
          LANES.forEach((x, k) => k !== lane && lay('k', x));
          if (what > 0.93) lay('n');
        }
      }
    }
    return { world, bends, items };
  }
  function turn(road, z) {
    const b = road.bends.find((q) => z >= q.z && z < q.z + q.long);
    return b ? b.c * Math.sin((Math.PI * (z - b.z)) / b.long) : 0;
  }
  // k - navbatdagi buyum raqami, used - ishlatilgan nitro soni, air - havoda qolgan vaqt, skid - drift, tow - raqib izida,
  // gift - tekin turbolar soni, bang - to'qnashuvdan keyingi tanaffus, taps - to'qnashuvlar.
  const car = (x, z = 0) => ({ z, x, v: 0, boost: 0, slip: 0, tank: 1, used: 0, k: 0, hits: 0, air: 0, skid: 0, tow: 0, gift: 0, bang: 0, taps: 0 });

  function free(c, long) {
    c.boost = Math.max(c.boost, long);
    c.gift++;
  }
  function touch(c, item) {
    if (Math.abs(c.x - item.x) > REACH[item.t]) return;
    if (item.t === 'n') c.tank = Math.min(TANK, c.tank + 1);
    else if (c.air > 0) return; // ustidan uchib o'tdi
    else if (item.t === 's') free(c, 0.9);
    else if (item.t === 'r') {
      c.air = AIR;
      c.v = Math.max(c.v, TOP * 0.8);
    } else {
      c.hits++;
      c.skid = 0;
      if (item.t === 'k') c.v *= 0.45;
      else c.slip = 0.8;
    }
  }
  // Boshqa mashinalar: izidan yurish tezlashtiradi, urilish sekinlatadi yoki yonga suradi. others: [[z, x, v]]
  function meet(c, others, gone, dt) {
    let near = false;
    for (const [z, x, v] of others) {
      if (v < 15 || z >= LONG) continue;
      const ahead = z + v * gone - c.z;
      const apart = c.x - x;
      if (ahead > 4.5 && ahead < 30 && Math.abs(apart) < 0.24) near = true;
      if (Math.abs(ahead) > 4.1 || Math.abs(apart) > 0.47) continue;
      if (!c.bang) c.taps++;
      c.bang = 0.5;
      if (ahead > 2.9 && c.v > v) c.v = v * 0.94;
      else c.x += (apart < 0 ? -1 : 1) * 1.5 * dt;
    }
    c.tow = clamp(c.tow + (near ? dt / 0.8 : -dt * 1.6), 0, 1);
  }
  // to - mo'ljal x, uses - nitro necha marta bosilgani, more - tezlik ko'paytmasi.
  function step(c, road, to, uses, ms, more = 1, others = []) {
    if (uses > c.used) {
      c.used = uses;
      // Chiroq yashil bo'lgan zahoti bosilsa, nitro sarflanmaydi.
      if (c.z < START) free(c, 1.7);
      else if (c.tank > 0 && c.z < LONG) {
        c.tank--;
        c.boost = 1.7;
      }
    }
    for (let left = ms; left > 0; left -= SUB) {
      const dt = Math.min(SUB, left) / 1000;
      const over = c.z >= LONG;
      const fly = c.air > 0;
      const bend = turn(road, c.z);
      const top = over ? 20 : (Math.abs(c.x) > 1.02 && !fly ? GRASS : c.boost > 0 ? FAST : c.slip > 0 ? 44 : TOP + c.tow * 9) * more;
      c.v = c.v < top ? Math.min(top, c.v + (c.boost > 0 ? 75 : 30) * dt) : Math.max(top, c.v - 65 * dt);
      // Tez ketayotganda burilish mashinani tashqariga suradi.
      const side = 2 * Math.min(1, c.v / 25) * (c.slip > 0 || fly ? 0.3 : 1) * dt;
      c.x += clamp(to - c.x, -side, side) - bend * (c.v / TOP) ** 2 * (fly ? 0.3 : 0.85) * dt;
      if (!over && c.v > 15) meet(c, others, (ms - left) / 1000, dt);
      c.x = clamp(c.x, -1.35, 1.35);
      // Drift: burilishning ichki tomonini ushlab turgan mashina chiqishda turbo oladi.
      const hold = Math.abs(bend) > 0.35 && c.x * Math.sign(bend) > 0.12 && Math.abs(c.x) < 1.02 && c.v > TOP * 0.7 && !fly && !c.slip;
      if (hold) c.skid += dt;
      else if (c.skid) {
        if (c.skid >= DRIFT && !c.slip) free(c, Math.min(1.3, 0.5 + (c.skid - DRIFT) * 0.45));
        c.skid = 0;
      }
      c.z += c.v * dt;
      for (const key of ['boost', 'slip', 'air', 'bang']) c[key] = Math.max(0, c[key] - dt);
      while (c.k < road.items.length && road.items[c.k].z <= c.z) touch(c, road.items[c.k++]);
    }
  }
  // Orqada qolgan ozgina tezroq yuradi: poyga oxirigacha qiziq bo'ladi.
  const chase = (z, lead) => 1 + clamp((lead - z) / 1800, 0, 0.07);

  const api = { START, LAP, LAPS, LONG, TICK, TOP, FAST, TANK, AIR, DRIFT, LANES, WORLDS, track, turn, car, step, chase };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.avtoSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
