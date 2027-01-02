// Kontra: birinchi shaxsdan otishma, ikki jamoa. Qizillar A yoki B ga bomba qo'yadi, ko'klar himoya qiladi.
// Jonli o'yin. Odam o'z telefonida yuradi, server tezlik va devorni tekshiradi; o'q tegdimi - faqat server hal qiladi.
const sim = require('../../public/kontra-sim');

const { TICK, RED, BLUE, GUNS, GOODS, FUSE, BLOW, CLOUD, SITES, SPAWN, NX, NZ, CELL, RUN, MAN } = sim;
const ticks = (ms) => Math.round(ms / TICK);
const WIN = 4; // shuncha raund yutgan jamoa g'olib
const SWAP = 3; // shuncha raunddan keyin tomonlar almashadi
const [BUY, ROUND, SHOW, BOMB, LATE] = [13000, 75000, 4200, 30000, 12000].map(ticks); // LATE - raund boshlangach ham shuncha vaqt sotib olsa bo'ladi
const [PLANT, DEFUSE] = [2600, 4500];
const CASH = { start: 3000, win: 3500, loss: 2600, kill: 300, knife: 1000, plant: 400, most: 16000 };
const PAST = 14; // o'q otilgan paytdagi joylar: sekin internetda ham nishonga tegadi
const KEEP = ticks(900); // voqealar shuncha vaqt yuborib turiladi
const BLAST = 9;

const team = (i) => i % 2; // 0 - birinchi jamoa, 1 - ikkinchi
const sideOf = (s, i) => (s.q < SWAP ? team(i) : 1 - team(i));
const start = (id, n) => {
  const s = { id, n, q: 0, score: [0, 0], kills: Array(n).fill(0), deaths: Array(n).fill(0), bots: [], step: 0, over: null, note: 0, events: [], won: null, fly: [], fog: [] };
  s.men = Array.from({ length: n }, () => ({ cash: CASH.start, side: 'usp', main: null, vest: 0, bag: {}, alive: true, fix: 0, n: 0 }));
  return round(s);
};
function round(s) {
  Object.assign(s, { phase: 'buy', wait: BUY, t: 0, bomb: null, won: null, ready: [], past: [], events: [], fly: [], fog: [] });
  const count = [0, 0];
  s.men.forEach((m, i) => {
    const side = sideOf(s, i);
    const [x, z] = SPAWN[side][count[side]++];
    if (!m.alive) Object.assign(m, { side: 'usp', main: null, vest: 0, bag: {} }); // o'lgan odam quroli yo'qoladi
    if (s.q === SWAP) Object.assign(m, { side: 'usp', main: null, vest: 0, bag: {}, cash: CASH.start });
    Object.assign(m, { x, y: 0, z, vy: 0, yaw: side === RED ? 0 : Math.PI, pitch: 0, hp: 100, alive: !s.gone?.includes(i), use: false, work: 0, go: 0, air: 0, pace: 0, heat: 0, load: 0, cool: 0, blind: 0, low: false, toss: 0, seen: {}, brain: {} });
    m.mags = Object.fromEntries(Object.entries(GUNS).map(([id, g]) => [id, g.mag]));
    m.hand = m.main ? 1 : 0;
    place(m);
  });
  return s;
}
const gunOf = (m) => (m.hand === 2 ? 'pichoq' : m.hand && m.main ? m.main : m.side);
// Server telefonni shu joyga qaytaradi.
const place = (m) => Object.assign(m, { fix: m.fix + 1, spot: [m.x, m.y, m.z, m.yaw] });
const tell = (s, what, ...rest) => s.events.push({ at: s.step, e: [++s.note, what, ...rest] });
const cm = (v) => Math.round(v * 100);

// ---------- Sotib olish ----------
const canBuy = (s, i) => s.men[i].alive && (s.phase === 'buy' || (s.phase === 'run' && s.t < LATE && Math.hypot(s.men[i].x - 20, s.men[i].z - SPAWN[sideOf(s, i)][0][1]) < 7));
function buy(s, i, id) {
  const m = s.men[i];
  if (!canBuy(s, i) || !sim.SHOP.includes(id) || m.cash < sim.priceOf(id)) return false;
  if (id === 'zirh' ? m.vest >= 100 : GOODS[id] ? (m.bag[id] || 0) >= GOODS[id].most : [m.side, m.main].includes(id)) return false;
  m.cash -= sim.priceOf(id);
  if (id === 'zirh') m.vest = 100;
  else if (GOODS[id]) m.bag[id] = (m.bag[id] || 0) + 1;
  else {
    const small = sim.sideArm(id);
    m[small ? 'side' : 'main'] = id;
    m.mags[id] = GUNS[id].mag;
    m.hand = small ? (m.main ? m.hand : 0) : 1;
    Object.assign(m, { load: 0, cool: 300 });
  }
  return true;
}

// ---------- Odamning buyruqlari ----------
const N = '(-?\\d{1,5})';
const FORM = new RegExp(`^(?:p${N},${N},${N},${N},${N}|f(\\d{1,7}),([01]),${N},${N},${N},${N},${N},(\\d{1,8})|b(${sim.SHOP.join('|')})|[rkd]|g[012]|[uc][01]|t(granata|yorug|tutun),${N},${N},${N},${N},${N})$`);
function travel(s, m, [x, y, z]) {
  if (s.phase !== 'run' || m.use) return;
  const far = Math.hypot(x - m.x, z - m.z);
  if (far < 0.005 && Math.abs(y - m.y) < 0.02) return;
  const floor = sim.ground(x, z, MAN.r - 0.04);
  // Tezlikdan oshmasin, devordan o'tmasin, havoda uchib yurmasin.
  const path = far < 0.4 || sim.clear([m.x, Math.max(m.y, y) + 1.2, m.z], [x, Math.max(m.y, y) + 1.2, z]);
  if (far > m.go + 0.25 || y < floor - 0.4 || y > floor + 2.6 || floor > Math.max(m.y, y) + 0.5 || y > m.y + 1.3 || !path || m.air > 26) {
    m.y = Math.min(m.y, sim.ground(m.x, m.z, MAN.r - 0.04) + 0.02);
    m.air = 0;
    place(m);
    return;
  }
  m.go -= far;
  m.pace = Math.min(1, m.pace + far);
  Object.assign(m, { x, y: Math.max(y, floor), z });
}
const turn = (m, yaw, pitch) => Object.assign(m, { yaw: yaw / 1000, pitch: Math.max(-1.5, Math.min(1.5, pitch / 1000)) });
function steer(s, i, id) {
  const m = s.men[i];
  if (id === 'k') return void (s.phase === 'buy' && !s.ready.includes(i) && s.ready.push(i));
  if (!m.alive || s.phase === 'show') return;
  const a = FORM.exec(id);
  if (id[0] === 'b') return void buy(s, i, a[14]);
  if (id === 'r') return reload(m);
  if (id[0] === 'g') return swap(m, Number(id[1]));
  if (id[0] === 'c') return void (m.low = id === 'c1');
  if (id === 'd') return heal(s, i);
  if (id[0] === 't') return lob(s, i, a[15], a.slice(16, 21).map(Number));
  if (id[0] === 'u') return void (m.use = id === 'u1' && s.phase === 'run' && Boolean(task(s, i)));
  const at = id[0] === 'p' ? a.slice(1, 6).map(Number) : a.slice(8, 13).map(Number);
  travel(s, m, at.slice(0, 3).map((v) => v / 100));
  turn(m, at[3], at[4]);
  if (id[0] !== 'f') return;
  m.n = Number(a[6]);
  fire(s, i, m.n, a[7] === '1', Number(a[13]) / 10);
}
function reload(m) {
  const gun = gunOf(m);
  if (m.load || gun === 'pichoq' || m.mags[gun] >= GUNS[gun].mag) return;
  m.load = GUNS[gun].load;
}
function swap(m, hand) {
  if (m.hand === hand || (hand === 1 && !m.main)) return;
  Object.assign(m, { hand, load: 0, cool: 350 });
}

// ---------- Otish ----------
function fire(s, i, n, zoomed, when = s.step) {
  const m = s.men[i];
  const gun = gunOf(m);
  // Ikki tomon soati biroz farq qiladi: 60 ms oldin otilgani ham qabul qilinadi.
  if (s.phase !== 'run' || !m.alive || m.load || m.use || m.cool > 60 || m.mags[gun] < 1) return false;
  const g = GUNS[gun];
  if (!g.reach) m.mags[gun]--;
  m.cool = Math.max(0, m.cool) + GUNS[gun].gap;
  const from = sim.eye(m);
  const rays = sim.pellets(gun, n, Math.min(1, m.pace * 2.5), m.heat, zoomed, m.low);
  m.heat = Math.min(1, m.heat + g.gap / 900);
  const old = s.past[Math.max(0, Math.min(s.past.length - 1, s.past.length - 1 - Math.round(s.step - when)))] || null;
  const marks = new Map(); // kimga necha zarar
  let shown = null;
  for (const [ox, oy] of rays) {
    const way = sim.aim(m.yaw + ox, m.pitch + oy);
    const wall = Math.min(g.reach || 99, sim.ray(from, way));
    let hit = null;
    s.men.forEach((x, j) => {
      if (j === i || !x.alive || team(j) === team(i)) return;
      const h = sim.body(from, way, old && when < s.step ? { x: old[j][0], y: old[j][1], z: old[j][2], low: old[j][3] } : x, g.reach ? 0.16 : 0);
      if (h && h.t < wall && (!hit || h.t < hit.t)) hit = { ...h, j };
    });
    if (!shown || (hit && !shown.hit)) shown = { hit: Boolean(hit), at: from.map((v, k) => cm(v + way[k] * (hit ? hit.t : wall))) };
    if (!hit) continue;
    const x = s.men[hit.j];
    // Pichoq orqadan ursa, ikki barobar kuchli.
    const back = g.reach && Math.cos(x.yaw - m.yaw) > 0.5 ? 2.2 : 1;
    const q = marks.get(hit.j) || { loss: 0, head: false };
    q.loss += sim.hurt(gun, hit.part, hit.t, x.vest > 0) * back;
    q.head ||= hit.part === 'bosh';
    q.body ||= hit.part !== 'oyoq';
    marks.set(hit.j, q);
  }
  tell(s, 's', i, gun, ...shown.at, shown.hit ? 1 : 0);
  const weak = s.easy && s.bots.includes(i) ? 0.6 : 1;
  for (const [j, q] of marks) {
    const x = s.men[j];
    const loss = Math.min(x.hp, Math.max(1, Math.round(q.loss * weak)));
    if (x.vest && q.body) x.vest = Math.max(0, x.vest - Math.round(loss * 0.5));
    x.brain.hurt = i;
    wound(s, j, loss, i, gun, q.head);
  }
  return true;
}

// ---------- Granata va aptechka ----------
function lob(s, i, kind, [, , , yaw, pitch]) {
  const m = s.men[i];
  if (s.phase !== 'run' || !m.bag[kind] || m.toss > 0 || m.use) return;
  m.bag[kind]--;
  m.toss = 700;
  turn(m, yaw, pitch);
  s.fly.push({ kind, by: i, left: FUSE[kind], id: ++s.note, ...sim.hurl(m, m.yaw, m.pitch) });
}
function heal(s, i) {
  const m = s.men[i];
  if (!m.bag.dori || m.hp >= 100 || s.phase !== 'run') return;
  m.bag.dori--;
  m.hp = Math.min(100, m.hp + 60);
}
function burst(s, b) {
  const at = [b.x, b.y + 0.4, b.z];
  tell(s, 'g', b.kind, cm(b.x), cm(b.y), cm(b.z));
  if (b.kind === 'tutun') return void s.fog.push({ x: b.x, y: b.y, z: b.z, left: CLOUD.ms, id: b.id });
  s.men.forEach((m, j) => {
    if (!m.alive || (team(j) === team(b.by) && j !== b.by)) return;
    const eye = sim.eye(m);
    const far = Math.hypot(m.x - b.x, m.y + 0.9 - b.y, m.z - b.z);
    if (b.kind === 'granata') {
      if (far > BLOW || (far > 1.2 && !sim.clear(at, [m.x, m.y + 0.9, m.z]) && !sim.clear(at, eye))) return;
      const loss = Math.min(m.hp, Math.max(1, Math.round(105 * (1 - far / BLOW) * (m.vest ? 0.7 : 1))));
      wound(s, j, loss, b.by, 'granata', false);
    } else if (far < 24 && sim.clear(at, eye)) {
      const [yaw] = sim.look(b.x - m.x, 0, b.z - m.z);
      const front = Math.cos(yaw - m.yaw) > 0.25;
      m.blind = Math.max(m.blind, Math.round((front ? 3400 : 1000) * (1 - far / 32)));
    }
  });
}
const clouds = (s) => s.fog.map((f) => [f.x, f.y, f.z, CLOUD.r * Math.min(1, (CLOUD.ms - f.left) / 900 + 0.2)]);
function things(s) {
  for (const b of s.fly) {
    sim.toss(b, TICK / 1000);
    b.left -= TICK;
  }
  for (const b of s.fly) if (b.left <= 0) burst(s, b);
  s.fly = s.fly.filter((b) => b.left > 0);
  for (const f of s.fog) f.left -= TICK;
  s.fog = s.fog.filter((f) => f.left > 0);
  s.mist = clouds(s);
}
function wound(s, j, loss, by, gun, head) {
  const x = s.men[j];
  x.hp -= loss;
  tell(s, 'h', by, j, loss, head ? 1 : 0);
  if (x.hp > 0) return;
  Object.assign(x, { hp: 0, alive: false, use: false, work: 0 });
  s.deaths[j]++;
  if (by >= 0 && team(by) !== team(j)) {
    s.kills[by]++;
    s.men[by].cash = Math.min(CASH.most, s.men[by].cash + (gun === 'pichoq' ? CASH.knife : CASH.kill));
  }
  tell(s, 'k', by, j, gun, head ? 1 : 0);
}

// ---------- Bomba ----------
function task(s, i) {
  const m = s.men[i];
  if (!m.alive || s.phase !== 'run' || m.air) return null;
  if (sideOf(s, i) === RED) return !s.bomb && sim.siteAt(m) >= 0 ? 'plant' : null;
  return s.bomb && !s.bomb.off && Math.hypot(m.x - s.bomb.x, m.z - s.bomb.z) < 1.7 ? 'defuse' : null;
}
function toil(s, i) {
  const m = s.men[i];
  const job = m.use && task(s, i);
  if (!job) return void Object.assign(m, { use: false, work: 0 });
  m.work += TICK;
  if (m.work < (job === 'plant' ? PLANT : DEFUSE)) return;
  Object.assign(m, { use: false, work: 0 });
  if (job === 'plant') {
    s.bomb = { x: m.x, y: m.y, z: m.z, left: BOMB, site: sim.siteAt(m), off: false };
    m.cash = Math.min(CASH.most, m.cash + CASH.plant);
    tell(s, 'b', i, s.bomb.site);
  } else {
    s.bomb.off = true;
    m.cash = Math.min(CASH.most, m.cash + CASH.plant);
    tell(s, 'd', i);
  }
}

// ---------- Robot ----------
// Yo'l xaritasi: har nuqtadan maqsadgacha necha qadam. Bir marta hisoblanadi.
const floor = Float32Array.from({ length: NX * NZ }, (_, k) => sim.ground(((k % NX) + 0.5) * CELL, (Math.floor(k / NX) + 0.5) * CELL, 0.3));
const at = (x, z) => Math.floor(z / CELL) * NX + Math.floor(x / CELL);
const fields = new Map();
function field(x, z) {
  const goal = at(x, z);
  if (fields.has(goal)) return fields.get(goal);
  const far = new Uint16Array(NX * NZ).fill(65535);
  far[goal] = 0;
  const list = [goal];
  for (const k of list) {
    for (const d of [-NX, 1, NX, -1]) {
      const c = k + d;
      // Teskari yuriladi: c dan k ga chiqib bo'lsin.
      if (far[c] !== 65535 || !(floor[c] < 3) || floor[k] > floor[c] + sim.STEP - 0.02) continue;
      far[c] = far[k] + 1;
      list.push(c);
    }
  }
  fields.set(goal, far);
  return far;
}
const ROUTES = {
  A: [[3.5, 27], [4.5, 18.2]], B: [[35.5, 27.5], [35.5, 18.5]], mid: [[20, 29], [18.8, 21]],
};
const GUARD = [[[8.5, 15], [4.5, 7.5], [9, 17.2], [3, 17]], [[31, 17.2], [34, 8.5], [35.5, 17], [31.5, 8.5]], [[20, 17], [20.5, 13], [18, 17]]];
const any = (list) => list[Math.floor(Math.random() * list.length)];
const arc = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function shopping(s, i) {
  const m = s.men[i];
  if (!m.main) {
    const can = Object.keys(GUNS).filter((id) => !sim.sideArm(id) && GUNS[id].price <= m.cash && !GUNS[id].zoom);
    if (can.length) buy(s, i, any(can));
  }
  if (Math.random() < 0.5) buy(s, i, 'zirh');
  if (Math.random() < 0.3) buy(s, i, 'granata');
}
function plan(s, i) {
  const { brain: b } = s.men[i];
  if (s.bomb && !s.bomb.off) {
    b.list = [sideOf(s, i) === BLUE ? [s.bomb.x, s.bomb.z] : any(GUARD[s.bomb.site])];
    b.hold = sideOf(s, i) === BLUE ? 0 : ticks(6000);
  } else if (sideOf(s, i) === RED) {
    const mates = s.men.find((x, j) => j !== i && team(j) === team(i) && x.brain.site !== undefined);
    b.site ??= mates && Math.random() < 0.7 ? mates.brain.site : Math.floor(Math.random() * 2);
    const door = b.site ? 'B' : 'A';
    b.list = s.t < 40 ? [...(Math.random() < 0.35 ? ROUTES.mid : ROUTES[door]), [SITES[b.site].x, SITES[b.site].z]] : [[SITES[b.site].x, SITES[b.site].z]];
    b.hold = 0;
  } else {
    b.list = [any(GUARD[s.t < 40 ? (i >> 1) % 2 : Math.floor(Math.random() * 3)])];
    b.hold = ticks(5000 + Math.random() * 7000);
  }
}
function think(s, i) {
  const m = s.men[i];
  const b = m.brain;
  const easy = s.easy;
  const from = sim.eye(m);
  if (m.blind > 400) return void (m.use = false); // ko'zi qamashgan
  // Kimni ko'ryapti: oldidagi yoki juda yaqin raqib.
  if ((s.step + i) % 3 === 0 || b.foe === undefined) {
    let best = null;
    s.men.forEach((x, j) => {
      if (!x.alive || team(j) === team(i)) return;
      const far = Math.hypot(x.x - m.x, x.z - m.z);
      const side = Math.abs(arc(sim.look(x.x - m.x, 0, x.z - m.z)[0] - m.yaw));
      if (side > 1.05 && far > 3 && b.hurt !== j) return;
      if (best && far >= best.far) return;
      if (sim.fogged(s.mist || [], from, [x.x, x.y + 1.1, x.z])) return;
      if (sim.clear(from, [x.x, x.y + 1.0, x.z]) || sim.clear(from, [x.x, x.y + 1.6, x.z])) best = { j, far };
    });
    if ((best?.j ?? null) !== b.foe) b.saw = 0;
    b.foe = best?.j ?? null;
  }
  const rate = (easy ? 3.2 : 6) * (TICK / 1000);
  const face = (yaw, pitch, k = rate) => {
    m.yaw = arc(m.yaw + Math.max(-k, Math.min(k, arc(yaw - m.yaw))));
    m.pitch += Math.max(-k, Math.min(k, pitch - m.pitch));
  };
  const foe = b.foe !== null && s.men[b.foe]?.alive ? s.men[b.foe] : null;
  if (foe) {
    b.saw += TICK;
    b.hurt = null;
    if (b.saw === TICK) b.react = (easy ? 650 : 300) + Math.random() * 500;
    if (!(b.shake > s.step)) {
      b.shake = s.step + ticks(300);
      const wide = (easy ? 0.1 : 0.04) * (b.saw > 2500 ? 0.7 : 1);
      b.off = [(Math.random() - 0.5) * 2 * wide, (Math.random() - 0.5) * wide];
      b.strafe = Math.random() < 0.45 ? 0 : Math.random() < 0.5 ? -1 : 1;
    }
    const [yaw, pitch] = sim.look(foe.x - m.x, foe.y + (foe.low ? 0.75 : 1.15) - m.y - MAN.eye, foe.z - m.z);
    face(yaw + b.off[0], pitch + b.off[1]);
    m.use = false;
    const away = Math.hypot(foe.x - m.x, foe.z - m.z);
    if (m.bag.granata && b.saw > 900 && away > 7 && away < 17) lob(s, i, 'granata', [0, 0, 0, m.yaw * 1000, (away - 9) * 30]);
    if (b.saw > b.react && Math.abs(arc(yaw - m.yaw)) < 0.16) {
      b.burst = (b.burst ?? 0) + TICK;
      const gun = GUNS[gunOf(m)];
      if (b.burst < (gun.auto ? 330 : 900)) {
        if (m.cool <= 0) fire(s, i, ++m.n, true);
      } else if (b.burst > (easy ? 1200 : 700)) b.burst = 0;
    }
    const pace = RUN * 0.42 * (TICK / 1000) * (b.strafe || 0);
    step(m, Math.cos(m.yaw) * pace, -Math.sin(m.yaw) * pace);
  } else {
    if (b.hurt !== null && b.hurt !== undefined) {
      const x = s.men[b.hurt];
      const [yaw] = sim.look(x.x - m.x, 0, x.z - m.z);
      face(yaw, 0);
      if (Math.abs(arc(yaw - m.yaw)) < 0.1) b.hurt = null;
      return;
    }
    roam(s, i, face);
  }
  if (m.mags[gunOf(m)] < (foe ? 1 : 8)) reload(m);
}
function step(m, dx, dz) {
  const [x, z] = [m.x, m.z];
  sim.walk(m, dx, dz, TICK / 1000, false);
  const far = Math.hypot(m.x - x, m.z - z);
  m.pace = Math.min(1, m.pace + far);
  return far;
}
// Gavda shu joygacha hech narsaga tegmay sigʻadimi.
const wide = (m, x, z) => [0.25, 0.5, 0.75, 1].every((k) => sim.ground(m.x + (x - m.x) * k, m.z + (z - m.z) * k) <= m.y + sim.STEP);
function roam(s, i, face) {
  const m = s.men[i];
  const b = m.brain;
  const key = s.bomb ? 'bomba' : 'yur';
  if (!b.list || b.key !== key || (!b.list.length && b.hold-- <= 0)) {
    b.key = key;
    plan(s, i);
  }
  // Ish bor bo'lsa (bomba), to'xtab bajaradi.
  if (task(s, i) && (sideOf(s, i) === BLUE || !b.list.length || b.list.length === 1)) {
    m.use = true;
    face(m.yaw, -0.6);
    return;
  }
  if (!b.list.length) {
    if (!(b.glance > s.step)) {
      b.glance = s.step + ticks(1200 + Math.random() * 1500);
      b.to = b.to === undefined ? m.yaw : sim.look(20 - m.x + (Math.random() - 0.5) * 22, 0, (sideOf(s, i) === BLUE ? 30 : 8) - m.z)[0];
    }
    face(b.to, 0, 0.1);
    return;
  }
  const far = field(...b.list[0]);
  let k = at(m.x, m.z);
  if (far[k] === 65535) {
    // Quti yonidagi tor joyga kirib qolgan: yaqin va maqsadga qaragan ochiq katakdan davom etadi.
    let best = null;
    for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) {
      const c = k + z * NX + x;
      const away = Math.hypot(((c % NX) + 0.5) * CELL - m.x, (Math.floor(c / NX) + 0.5) * CELL - m.z) * 2 + far[c];
      if (far[c] < 65535 && floor[c] <= m.y + sim.STEP && (!best || away < best.away)) best = { c, away };
    }
    if (best) k = best.c;
  }
  if (far[k] <= 2 || far[k] === 65535) {
    b.list.shift();
    return;
  }
  const lost = k !== at(m.x, m.z);
  // Uch katak oldinga qarab yuradi: yo'li silliq chiqadi.
  for (let n = 0; n < 3 && !lost; n++) {
    let best = k;
    for (const d of [-NX, 1, NX, -1]) if (floor[k + d] <= m.y + sim.STEP && (far[k + d] < far[best] || (!n && best === k && floor[k] > m.y + sim.STEP))) best = k + d;
    if (n && !wide(m, ((best % NX) + 0.5) * CELL, (Math.floor(best / NX) + 0.5) * CELL)) break;
    k = best;
  }
  const [dx, dz] = [((k % NX) + 0.5) * CELL - m.x, (Math.floor(k / NX) + 0.5) * CELL - m.z];
  const long = Math.hypot(dx, dz) || 1;
  const pace = RUN * (s.easy ? 0.72 : 0.9) * (TICK / 1000);
  const went = step(m, (dx / long) * pace, (dz / long) * pace);
  face(sim.look(dx, 0, dz)[0], 0, 0.2);
  b.stuck = went < pace * 0.2 ? (b.stuck || 0) + 1 : 0;
  if (b.stuck > 12) {
    // Burchakka tiqilib qolsa, katak o'rtasiga suriladi.
    const c = at(m.x, m.z);
    step(m, (((c % NX) + 0.5) * CELL - m.x) * 0.5, ((Math.floor(c / NX) + 0.5) * CELL - m.z) * 0.5);
    if (b.stuck > 40) {
      b.stuck = 0;
      b.list = null;
    }
  }
}

// ---------- Qadam ----------
// Raqib ko'rinmasa, joyi telefonga yuborilmaydi: devor ortini ko'rib bo'lmaydi.
function watch(s) {
  s.men.forEach((m, i) => {
    if (!m.alive) return;
    s.men.forEach((x, j) => {
      if (!x.alive || team(j) === team(i) || (s.step + i + j) % 2) return;
      const [dx, dz] = [x.x - m.x, x.z - m.z];
      const far = Math.hypot(dx, dz) || 1;
      const [px, pz] = [(-dz / far) * 0.75, (dx / far) * 0.75];
      const near = far < 9 && x.pace > 0.1; // qadam tovushi
      const fog = sim.fogged(s.mist || [], sim.eye(m), [x.x, x.y + 1.1, x.z]);
      const open = near || (!fog && [0, 1, -1].some((a) => [0, 1, -1].some((b) => sim.clear([m.x + px * a, m.y + MAN.eye, m.z + pz * a], [x.x + px * b * 0.7, x.y + (x.low ? 1 : 1.5), x.z + pz * b * 0.7]))));
      if (open) m.seen[j] = s.step + 8;
    });
  });
}
function finish(s, won, why) {
  if (s.won) return;
  s.won = { team: won, why };
  s.score[won]++;
  s.phase = 'show';
  s.wait = SHOW;
  s.men.forEach((m, i) => (m.cash = Math.min(CASH.most, m.cash + (team(i) === won ? CASH.win : CASH.loss))));
}
const teamOf = (s, side) => (s.q < SWAP ? side : 1 - side);
function run(s) {
  s.t++;
  for (const m of s.men) {
    m.go = Math.min(RUN * 0.6, m.go + RUN * 1.12 * (TICK / 1000));
    m.pace *= 0.72;
    m.heat = Math.max(0, m.heat - TICK / 700);
    m.cool = Math.max(-TICK, m.cool - TICK);
    m.toss = Math.max(0, m.toss - TICK);
    m.blind = Math.max(0, m.blind - TICK);
    m.air = m.y > sim.ground(m.x, m.z, MAN.r - 0.04) + 0.06 ? m.air + 1 : 0;
    if (m.load && (m.load -= TICK) <= 0) {
      m.load = 0;
      m.mags[gunOf(m)] = GUNS[gunOf(m)].mag;
    }
  }
  s.men.forEach((m, i) => {
    if (m.alive && s.bots.includes(i)) think(s, i);
  });
  s.men.forEach((m, i) => m.alive && toil(s, i));
  things(s);
  s.past.push(s.men.map((m) => [m.x, m.y, m.z, m.low]));
  if (s.past.length > PAST) s.past.shift();
  watch(s);
  const live = (side) => s.men.filter((m, i) => m.alive && sideOf(s, i) === side).length;
  if (s.bomb?.off) return finish(s, teamOf(s, BLUE), 'defuse');
  if (s.bomb && --s.bomb.left <= 0) {
    tell(s, 'x');
    s.men.forEach((m, j) => {
      const far = Math.hypot(m.x - s.bomb.x, m.z - s.bomb.z);
      if (m.alive && far < BLAST) wound(s, j, Math.min(m.hp, Math.round(160 * (1 - far / BLAST))), -1, 'bomba', false);
    });
    return finish(s, teamOf(s, RED), 'bomb');
  }
  if (!live(BLUE)) return finish(s, teamOf(s, RED), 'kill');
  if (!live(RED) && !s.bomb) return finish(s, teamOf(s, BLUE), 'kill');
  if (s.t >= ROUND && !s.bomb) return finish(s, teamOf(s, BLUE), 'time');
  return undefined;
}
function apply(s) {
  s.step++;
  s.events = s.events.filter((x) => s.step - x.at < KEEP);
  if (s.phase === 'run') return run(s);
  if (s.phase === 'show') things(s);
  if (s.phase === 'buy') {
    if (s.wait === BUY - 10) for (const i of s.bots) shopping(s, i);
    // Hamma odam tayyor bo'lsa, kutilmaydi.
    const people = s.men.map((_, i) => i).filter((i) => !s.bots.includes(i) && !s.gone?.includes(i));
    if (people.length && people.every((i) => s.ready.includes(i))) s.wait = Math.min(s.wait, 8);
  }
  if (--s.wait > 0) return undefined;
  if (s.phase === 'buy') s.phase = 'run';
  else if (Math.max(...s.score) >= WIN) s.over = {};
  else {
    s.q++;
    round(s);
  }
  return undefined;
}
function out(s, i) {
  s.men[i].alive = false;
  s.men[i].hp = 0;
  const rest = (t) => s.men.some((_, j) => team(j) === t && j !== i && !s.gone?.includes(j));
  if (!rest(team(i))) {
    s.score[1 - team(i)] = WIN;
    s.over = {};
  }
}

// ---------- Natija va ko'rinish ----------
const best = (s) => (s.score[0] >= s.score[1] ? 0 : 1);
const order = (s) => s.men.map((_, i) => i).sort((a, b) => (team(a) === best(s) ? 0 : 1) - (team(b) === best(s) ? 0 : 1) || s.kills[b] - s.kills[a] || s.deaths[a] - s.deaths[b]);
const result = (s) => s.men.map((_, i) => (s.score[0] === s.score[1] ? 'safe' : team(i) === best(s) ? 'first' : 'loser'));
function view(s, me) {
  const m = s.men[me];
  const gun = gunOf(m);
  const mates = (i) => team(i) === team(me);
  const open = (x, j) => j === me || mates(j) || !x.alive || s.phase === 'show' || (m.alive ? m.seen[j] > s.step : s.men.some((y, k) => y.alive && mates(k) && y.seen[j] > s.step));
  return {
    phase: s.phase, wait: s.wait * TICK, step: s.step, q: s.q, rounds: [s.score[team(me)], s.score[1 - team(me)]], need: WIN, side: sideOf(s, me), swap: s.q === SWAP && s.phase === 'buy',
    clock: s.phase === 'buy' ? s.wait * TICK : s.bomb ? s.bomb.left * TICK : Math.max(0, ROUND - s.t) * TICK,
    men: s.men.map((x, j) => (open(x, j) ? [cm(x.x), cm(x.y), cm(x.z), cm(x.yaw), cm(x.pitch), (x.alive ? 1 : 0) + (x.vest ? 2 : 0) + (x.load ? 4 : 0) + (x.use ? 8 : 0) + (x.low ? 16 : 0), gunOf(x)] : null)),
    hp: m.hp, vest: m.vest, cash: m.cash, hand: m.hand, guns: [m.side, m.main], bag: ['granata', 'yorug', 'tutun', 'dori'].map((x) => m.bag[x] || 0), blind: m.blind, fly: s.fly.map((b) => [b.id, b.kind, cm(b.x), cm(b.y), cm(b.z)]), fog: s.fog.map((f) => [f.id, cm(f.x), cm(f.y), cm(f.z), f.left]), ammo: m.mags[gun], load: m.load, ack: m.n, fix: [m.fix, ...m.spot.map((v) => Math.round(v * 1000) / 1000)],
    use: m.use ? m.work / (sideOf(s, me) === RED ? PLANT : DEFUSE) : 0, job: task(s, me), shop: canBuy(s, me), ready: s.ready.includes(me),
    bomb: s.bomb && [cm(s.bomb.x), cm(s.bomb.y), cm(s.bomb.z), s.bomb.site, s.bomb.off ? 1 : 0],
    won: s.won && { mine: s.won.team === team(me), why: s.won.why },
    // Ko'rinmagan raqibning o'qi ham eshitiladi, lekin aniq joyi aytilmaydi.
    events: s.events.filter(({ e }) => e[1] !== 'h' || e[2] === me || e[3] === me).map(({ e }) => (e[1] === 's' && !mates(e[2]) ? [...e, ...[s.men[e[2]].x, s.men[e[2]].z].map((v) => (open(s.men[e[2]], e[2]) ? cm(v) : Math.round(v / 4) * 400))] : e)),
    how: s.over ? result(s)[me] : null,
  };
}

module.exports = {
  name: 'Kontra', icon: '🔫', sizes: [2, 4, 6], usual: 2, ms: TICK, live: true, WIN, SWAP, sim, steer, fire, field, sideOf, buy,
  about: 'Ikki jamoa otishmasi: qurol oling, bomba qoʻying yoki zararsizlantiring. 4 ta raund yutgan jamoa gʻolib.',
  start, out, step: (s) => s.step, waiting: () => [], legal: () => [], ok: (s, i, id) => !s.over && FORM.test(id), apply, policy: () => 'k', result, order, limit: () => TICK,
  seat: (s, i, done) => ({ score: s.kills[i], deaths: s.deaths[i], alive: s.men[i].alive, team: team(i), place: done ? order(s).indexOf(i) + 1 : 0 }),
  view,
  say: (s, i) => `${{ first: '🏆 Jamoangiz yutdi!', loser: '😔 Bu safar raqib jamoa kuchli chiqdi', safe: '🤝 Durang' }[result(s)[i]]}\nRaundlar: ${s.score[team(i)]} : ${s.score[1 - team(i)]}\nSiz ${s.kills[i]} ta raqibni yengdingiz`,
  mark: (s, i) => ` - 🎯 ${s.kills[i]}`,
};
