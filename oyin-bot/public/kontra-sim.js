// Kontra: xarita, yurish, o'q yo'li va qurollar. Telefon ham, server ham aynan shu hisobdan foydalanadi.
// Birlik - metr. y yuqoriga. Burchak: yaw 0 - shimolga (-z), pitch musbat - tepaga.
(function (root) {
  const TICK = 50;
  const CELL = 0.5;
  const [RED, BLUE] = [0, 1]; // qizil bomba qo'yadi, ko'k himoya qiladi
  // Har belgi 2x2 metr: # - bino. Ikki maydoncha: A (gʻarb) va B (sharq).
  const PLAN = [
    '####################',
    '#######......#######',
    '#######......#######',
    '#..................#',
    '#..................#',
    '#....###....###....#',
    '#....###....###....#',
    '#....###....###....#',
    '#..................#',
    '#..#####....#####..#',
    '#..#####....#####..#',
    '#..#####.##.#####..#',
    '#..#####.##.#####..#',
    '#..................#',
    '#...####....####...#',
    '#...####....####...#',
    '#...####....####...#',
    '#..................#',
    '#..................#',
    '#######......#######',
    '#######......#######',
    '####################',
  ];
  const [W, D] = [PLAN[0].length * 2, PLAN.length * 2];
  const WALL = 5;
  // [x, z, en, bo'y, balandlik, tur]. Pastki quti 1.1 m: sakrab chiqsa bo'ladi.
  const PROPS = [
    // A maydoncha: supa va zinalari
    [2, 10, 5, 5, 0.9, 'supa'], [7, 11, 0.5, 3, 0.6, 'zina'], [7.5, 11, 0.5, 3, 0.3, 'zina'], [3, 15, 3, 0.5, 0.6, 'zina'], [3, 15.5, 3, 0.5, 0.3, 'zina'],
    [2, 10, 1.5, 1.5, 2.1, 'quti'], [5.5, 13.5, 1.5, 1.5, 2, 'quti'], [8.5, 8.5, 1.5, 1.5, 1.1, 'quti'],
    // B maydoncha
    [31.5, 11, 1.5, 1.5, 1.1, 'quti'], [33, 11, 1.5, 1.5, 2.2, 'quti'], [36.5, 13.5, 1.5, 1.5, 1.1, 'quti'], [30.5, 15, 1, 1, 1.1, 'bochka'], [36.5, 7, 1.5, 1.5, 2.2, 'quti'],
    // Koʻklar tomoni
    [14.5, 6.5, 3, 0.5, 1.1, 'devor'], [23, 8, 1.5, 1.5, 2.2, 'quti'], [24.5, 8.5, 1, 1, 1.1, 'quti'], [8.5, 6, 1, 1, 1.1, 'bochka'], [28.5, 6, 1.5, 1.5, 1.1, 'quti'],
    // Oʻrta
    [16, 14.5, 1.5, 1.5, 2.2, 'quti'], [17.5, 15, 1, 1, 1.1, 'quti'], [22, 18.5, 2, 1.5, 1.1, 'quti'], [16, 20, 1, 1, 1.1, 'bochka'], [19, 27, 2, 1, 1.1, 'devor'],
    // Yon yoʻllar
    [2, 20.5, 1.5, 1.5, 1.1, 'quti'], [4.5, 25, 1.5, 1, 2.2, 'quti'], [36.5, 20, 1.5, 1.5, 2.2, 'quti'], [34, 24, 1, 1, 1.1, 'bochka'], [10, 26, 1.5, 1.5, 1.1, 'quti'], [28.5, 26.5, 1.5, 1.5, 2.2, 'quti'],
    // Qizillar tomoni
    [16.5, 31, 1.5, 1.5, 2.2, 'quti'], [22, 30, 1.5, 1.5, 1.1, 'quti'], [7, 33.5, 1.5, 1.5, 1.1, 'quti'], [2, 30, 1.5, 1.5, 1.1, 'quti'], [31, 34.5, 1.5, 1.5, 2.2, 'quti'], [36.5, 29.5, 1, 1, 1.1, 'bochka'], [14, 35.5, 3, 0.5, 1.1, 'devor'], [23.5, 35, 2.5, 0.5, 1.1, 'devor'],
  ];
  const SITES = [{ name: 'A', x: 4.5, z: 12.5, r: 2.4 }, { name: 'B', x: 34, z: 14.6, r: 2.4 }];
  const SPAWN = [[[20, 40.5], [17, 40.5], [23, 40.5]], [[20, 3.4], [17, 3.4], [23, 3.4]]];
  const [NX, NZ] = [W / CELL, D / CELL];
  const high = new Float32Array(NX * NZ);
  for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) if (PLAN[Math.floor((z * CELL) / 2)][Math.floor((x * CELL) / 2)] === '#') high[z * NX + x] = WALL;
  for (const [x, z, w, d, h] of PROPS) {
    for (let k = z / CELL; k < (z + d) / CELL; k++) for (let j = x / CELL; j < (x + w) / CELL; j++) high[k * NX + j] = Math.max(high[k * NX + j], h);
  }
  const cell = (x, z) => (x < 0 || z < 0 || x >= W || z >= D ? WALL : high[Math.floor(z / CELL) * NX + Math.floor(x / CELL)]);

  const MAN = { r: 0.34, eye: 1.6, head: 1.62, high: 1.8, low: 0.52 }; // low - choʻkkalaganda shuncha pasayadi
  const [STEP, GRAV, JUMP, RUN] = [0.36, 15, 5.5, 4.9];
  // Oyoq tagidagi eng baland joy.
  function ground(x, z, r = MAN.r) {
    let h = 0;
    const [x1, z1] = [Math.floor((x + r) / CELL), Math.floor((z + r) / CELL)];
    for (let k = Math.floor((z - r) / CELL); k <= z1; k++) for (let j = Math.floor((x - r) / CELL); j <= x1; j++) h = Math.max(h, k < 0 || j < 0 || k >= NZ || j >= NX ? WALL : high[k * NX + j]);
    return h;
  }
  // m: { x, y, z, vy }. dx, dz - shu qadamda qancha yurmoqchi. Devorga tegsa yonlab sirpanadi.
  function walk(m, dx, dz, dt, jump) {
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
    for (let k = 0; k < parts; k++) {
      if (ground(m.x + dx / parts, m.z) <= m.y + STEP) m.x += dx / parts;
      if (ground(m.x, m.z + dz / parts) <= m.y + STEP) m.z += dz / parts;
    }
    const floor = ground(m.x, m.z);
    const on = m.y <= floor + 0.02 && m.vy <= 0;
    if (on && jump) m.vy = JUMP;
    if (m.y < floor) m.y = Math.min(floor, m.y + 6 * dt); // zinaga silliq chiqadi
    if (!on || jump) {
      m.vy -= GRAV * dt;
      m.y += m.vy * dt;
      if (m.y <= floor && m.vy <= 0) [m.y, m.vy] = [floor, 0];
    } else m.vy = 0;
    m.air = m.y > floor + 0.05;
    return m;
  }

  const aim = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const look = (dx, dy, dz) => [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))];
  // Nur xaritaning qayeriga uriladi: masofa.
  function ray([x, y, z], [dx, dy, dz], most = 90) {
    let [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    const [sx, sz] = [Math.sign(dx), Math.sign(dz)];
    let tx = sx ? ((cx + (sx > 0 ? 1 : 0)) * CELL - x) / dx : Infinity;
    let tz = sz ? ((cz + (sz > 0 ? 1 : 0)) * CELL - z) / dz : Infinity;
    const [ax, az] = [sx ? CELL / Math.abs(dx) : Infinity, sz ? CELL / Math.abs(dz) : Infinity];
    let t = 0;
    while (t < most) {
      const next = Math.min(tx, tz, most);
      const h = cx < 0 || cz < 0 || cx >= NX || cz >= NZ ? WALL : high[cz * NX + cx];
      if (y + dy * t < h) return t;
      if (y + dy * next < h) return (h - y) / dy;
      t = next;
      if (tx < tz) [cx, tx] = [cx + sx, tx + ax];
      else [cz, tz] = [cz + sz, tz + az];
    }
    return most;
  }
  // Nur odamga tegadimi: { t, part }. grow - moʻljal yordami uchun gavda biroz kattaroq olinadi.
  function body([x, y, z], [dx, dy, dz], m, grow = 0) {
    const [ox, oz] = [x - m.x, z - m.z];
    const sink = m.low ? MAN.low : 0;
    const oy = y - m.y - MAN.head + sink;
    const r = 0.155 + grow;
    const b = ox * dx + oy * dy + oz * dz;
    const c = ox * ox + oy * oy + oz * oz - r * r;
    let best = null;
    if (b * b - c > 0 && -b > 0) best = { t: -b - Math.sqrt(b * b - c), part: 'bosh' };
    const flat = dx * dx + dz * dz;
    for (const [low, top, wide, part] of [[0.78 - sink * 0.6, 1.47 - sink, 0.27, 'tana'], [0, 0.78 - sink * 0.6, m.low ? 0.26 : 0.2, 'oyoq']]) {
      if (flat < 1e-6) break;
      const q = (ox * dx + oz * dz) / flat;
      const e = (ox * ox + oz * oz - (wide + grow) ** 2) / flat;
      if (q * q - e <= 0) continue;
      const t = -q - Math.sqrt(q * q - e);
      const at = y + dy * t - m.y;
      if (t > 0 && at >= low - grow && at <= top + grow && (!best || t < best.t)) best = { t, part };
    }
    return best;
  }
  const clear = (a, b) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const far = Math.hypot(...d);
    return far < 0.01 || ray(a, d.map((v) => v / far), far) >= far - 0.02;
  };
  const eye = (m) => [m.x, m.y + MAN.eye - (m.low ? MAN.low : 0), m.z];

  // gap - ikki oʻq orasi (ms), load - qayta oʻqlash, wide - sochilish, kick - silkinish, pierce - zirhdan oʻtishi, many - bir otishda nechta sochma.
  const GUNS = {
    pichoq: { name: 'Pichoq', type: 'pichoq', dmg: 48, head: 1.5, gap: 520, mag: 1, load: 0, wide: 0, kick: 0, pierce: 0.85, run: 1.08, reach: 1.9, auto: true },
    usp: { name: 'Toʻpponcha', type: 'pistol', dmg: 28, head: 3, gap: 200, mag: 12, load: 1900, wide: 0.006, kick: 0.012, pierce: 0.6, run: 1 },
    mini: { name: 'Glok avtomat', type: 'pistol', dmg: 21, head: 3, gap: 95, mag: 20, load: 2000, wide: 0.02, kick: 0.01, pierce: 0.5, run: 1, auto: true, price: 500 },
    deagle: { name: 'Digl', type: 'pistol', dmg: 50, gap: 320, mag: 7, load: 2000, wide: 0.008, kick: 0.035, pierce: 0.8, run: 1, price: 700 },
    pompa: { name: 'Pompa drobovik', type: 'drob', dmg: 15, head: 1.8, gap: 900, mag: 8, load: 2800, wide: 0.062, kick: 0.05, pierce: 0.6, run: 0.95, many: 9, fade: 16, price: 1700 },
    spas: { name: 'Avtomat drobovik', type: 'drob', dmg: 11, head: 1.8, gap: 330, mag: 7, load: 3000, wide: 0.07, kick: 0.032, pierce: 0.6, run: 0.93, many: 8, fade: 15, auto: true, price: 3000 },
    uzi: { name: 'Uzi', type: 'smg', dmg: 19, gap: 68, mag: 30, load: 2000, wide: 0.022, kick: 0.007, pierce: 0.5, run: 1, auto: true, price: 1200 },
    mp5: { name: 'MP5', type: 'smg', dmg: 24, gap: 90, mag: 30, load: 2200, wide: 0.014, kick: 0.007, pierce: 0.6, run: 1, auto: true, price: 1500 },
    p90: { name: 'P90', type: 'smg', dmg: 22, gap: 72, mag: 50, load: 2900, wide: 0.016, kick: 0.006, pierce: 0.65, run: 0.97, auto: true, price: 2300 },
    famas: { name: 'Famas', type: 'avtomat', dmg: 29, gap: 92, mag: 25, load: 2700, wide: 0.011, kick: 0.01, pierce: 0.7, run: 0.95, auto: true, price: 2200 },
    ak: { name: 'AK-47', type: 'avtomat', dmg: 35, gap: 105, mag: 30, load: 2400, wide: 0.01, kick: 0.013, pierce: 0.8, run: 0.93, auto: true, price: 2700 },
    m4: { name: 'M4A1', type: 'avtomat', dmg: 31, gap: 95, mag: 30, load: 2600, wide: 0.008, kick: 0.01, pierce: 0.75, run: 0.94, auto: true, price: 2900 },
    aug: { name: 'AUG', type: 'avtomat', dmg: 31, gap: 92, mag: 30, load: 2800, wide: 0.007, kick: 0.009, pierce: 0.88, run: 0.92, auto: true, price: 3400 },
    skaut: { name: 'Skaut', type: 'snayper', dmg: 76, gap: 1150, mag: 10, load: 2200, wide: 0.0006, kick: 0.035, pierce: 0.85, run: 1, zoom: true, price: 2000 },
    awp: { name: 'AWP', type: 'snayper', dmg: 112, gap: 1350, mag: 5, load: 3000, wide: 0.0005, kick: 0.05, pierce: 0.97, run: 0.84, zoom: true, price: 4500 },
    m249: { name: 'M249', type: 'pulemyot', dmg: 32, gap: 78, mag: 100, load: 4200, wide: 0.017, kick: 0.01, pierce: 0.78, run: 0.85, auto: true, price: 5000 },
  };
  const GOODS = {
    zirh: { name: 'Zirh va kaska', price: 900 }, granata: { name: 'Granata', price: 300, most: 1 }, yorug: { name: 'Koʻr qiluvchi', price: 200, most: 2 },
    tutun: { name: 'Tutun', price: 300, most: 1 }, dori: { name: 'Aptechka', price: 600, most: 1 },
  };
  const TYPES = [['pistol', 'Toʻpponchalar'], ['drob', 'Droboviklar'], ['smg', 'Kichik avtomatlar'], ['avtomat', 'Avtomatlar'], ['snayper', 'Snayperlar'], ['pulemyot', 'Pulemyot'], ['jihoz', 'Jihozlar']];
  const SHOP = [...Object.keys(GUNS).filter((id) => GUNS[id].price), ...Object.keys(GOODS)];
  const priceOf = (id) => (GOODS[id] || GUNS[id]).price;
  const sideArm = (id) => GUNS[id]?.type === 'pistol';

  // ---------- Granata ----------
  const FUSE = { granata: 1700, yorug: 1500, tutun: 1700 };
  const BLOW = 6.5; // portlash shuncha metrga yetadi
  const CLOUD = { r: 2.7, ms: 14000 };
  const hurl = (m, yaw, pitch) => {
    const [x, y, z] = eye(m);
    const d = aim(yaw, Math.min(1.3, pitch + 0.14));
    return { x: x + d[0] * 0.3, y: y - 0.1, z: z + d[2] * 0.3, vx: d[0] * 14, vy: d[1] * 14 + 1, vz: d[2] * 14 };
  };
  // Uchib borayotgan granata: devor va yerdan sakraydi.
  function toss(b, dt) {
    b.vy -= GRAV * dt;
    if (cell(b.x + b.vx * dt, b.z) > b.y) b.vx *= -0.42;
    else b.x += b.vx * dt;
    if (cell(b.x, b.z + b.vz * dt) > b.y) b.vz *= -0.42;
    else b.z += b.vz * dt;
    b.y += b.vy * dt;
    const floor = cell(b.x, b.z) + 0.05;
    if (b.y < floor) {
      b.y = floor;
      b.hit = b.vy < -1.5;
      b.vy = b.vy < -1.5 ? -b.vy * 0.38 : 0;
      b.vx *= 0.62;
      b.vz *= 0.62;
    } else b.hit = false;
    return b;
  }
  // Ikki nuqta orasida tutun bormi. list: [[x, y, z, radius]]
  const fogged = (list, a, b) => list.some(([x, y, z, r]) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const long = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
    const k = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y + 1.1 - a[1]) * d[1] + (z - a[2]) * d[2]) / long));
    return Math.hypot(a[0] + d[0] * k - x, a[1] + d[1] * k - y - 1.1, a[2] + d[2] * k - z) < r * 0.86;
  });
  // Oʻq qancha ogʻadi: n - nechanchi oʻq (ikki tomonda ham bir xil chiqadi), move - yurish tezligi 0..1, heat - ketma-ket otish 0..1.
  const rough = (n) => {
    const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return v - Math.floor(v);
  };
  function spread(gun, n, move, heat, zoomed, low) {
    const g = GUNS[gun];
    const wide = g.zoom && !zoomed ? 0.06 : g.wide * (g.many ? 1 : (1 + move * 2.2 + heat * 1.6) * (low ? 0.65 : 1));
    const [a, r] = [rough(n) * 6.283, Math.sqrt(rough(n + 0.37)) * wide];
    return [Math.cos(a) * r, Math.sin(a) * r];
  }
  // Bir otishdagi hamma sochmalar (oddiy qurolda bitta).
  const pellets = (gun, n, ...rest) => Array.from({ length: GUNS[gun].many || 1 }, (_, k) => spread(gun, GUNS[gun].many ? n * 17 + k : n, ...rest));
  const hurt = (gun, part, far, vest) => {
    const g = GUNS[gun];
    return Math.round(g.dmg * (part === 'bosh' ? g.head || 4 : part === 'oyoq' ? 0.75 : 1) * (g.fade ? Math.max(0.08, 1 - far / g.fade) : 1 - Math.min(0.3, far / 130)) * (vest && part !== 'oyoq' ? g.pierce : 1));
  };
  const siteAt = (m) => SITES.findIndex((s) => Math.abs(m.x - s.x) < s.r && Math.abs(m.z - s.z) < s.r);

  const api = { TICK, CELL, RED, BLUE, PLAN, W, D, WALL, PROPS, SITES, SPAWN, NX, NZ, high, cell, MAN, STEP, RUN, GUNS, GOODS, TYPES, SHOP, sideArm, FUSE, BLOW, CLOUD, hurl, toss, fogged, pellets, priceOf, ground, walk, aim, look, ray, body, clear, eye, spread, hurt, siteAt };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.kontraSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
