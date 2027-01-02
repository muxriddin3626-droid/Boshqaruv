// Kontra sahnasi: choʻl shaharchasi, jangchilar, qoʻldagi qurol, oʻt, chang va portlash.
// Xarita oʻlchami kontra-sim.js dan olinadi: koʻringan devor bilan oʻq tegadigan devor bitta.
import { paint, mesh, weld, picture, person, stride } from './hajm.js';
import { human, loaded, jog, idle, reach } from './odam.js';
import { tiles } from './sahna.js';
import { soil, clouds, tree } from './manzara.js';
import { soft } from './muhit.js';
import { gun } from './qurol3.js';

const rand = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
export const TEAM = [{ coat: '#8a3a2a', vest: '#5a4a30', pants: '#6a5638', head: '#8f2f22', dot: '#ff6a4d' }, { coat: '#31506e', vest: '#1d2733', pants: '#2c3a4a', head: '#27405a', dot: '#4db4ff' }];

// ---------- Rasmlar ----------
const speckle = (c, r, w, h, n, dark = 0.14, light = 0.14) => {
  for (let k = 0; k < n; k++) {
    c.fillStyle = r() < 0.5 ? `rgba(60,35,15,${r() * dark})` : `rgba(255,240,210,${r() * light})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
};
// Suvoq: 4x4 metr. Pastida nam dogʻ, joy-joyida gʻishti ochilib qolgan.
const plaster = (T, tone, seed, bricks) => tiles(T, 512, 512, (c) => {
  const r = rand(seed);
  c.fillStyle = tone;
  c.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 46; k++) {
    const [x, y, s] = [r() * 512, r() * 512, 30 + r() * 90];
    for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
      const a = k % 2 ? '90,55,25' : '255,235,200';
      g.addColorStop(0, `rgba(${a},.1)`);
      g.addColorStop(1, `rgba(${a},0)`);
      c.fillStyle = g;
      c.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
    }
  }
  for (let k = 0; k < bricks; k++) {
    const [x, y] = [30 + r() * 330, 40 + r() * 330];
    c.save();
    c.beginPath();
    const n = 11;
    for (let q = 0; q < n; q++) c.lineTo(x + 60 + Math.cos((q / n) * 6.28) * (40 + r() * 30), y + 45 + Math.sin((q / n) * 6.28) * (26 + r() * 24));
    c.closePath();
    c.fillStyle = '#8f6a48';
    c.fill();
    c.clip();
    for (let j = -1; j < 9; j++) for (let i = -1; i < 6; i++) {
      c.fillStyle = ['#b98355', '#a9744a', '#c08e60'][Math.floor(r() * 3)];
      c.fillRect(x - 10 + i * 30 + (j % 2) * 15, y - 20 + j * 15, 27, 12);
    }
    c.restore();
  }
  c.strokeStyle = 'rgba(70,40,20,.28)';
  for (let k = 0; k < 9; k++) {
    c.lineWidth = 0.8 + r();
    c.beginPath();
    let [x, y] = [r() * 512, r() * 400];
    c.moveTo(x, y);
    for (let q = 0; q < 7; q++) c.lineTo((x += (r() - 0.5) * 30), (y += 6 + r() * 14));
    c.stroke();
  }
  speckle(c, r, 512, 512, 5200);
});
// Toʻsin: 2 metr, tosh gʻisht.
const stone = (T, tone, gap) => tiles(T, 256, 256, (c) => {
  const r = rand(41);
  c.fillStyle = gap;
  c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) {
    c.fillStyle = tone;
    c.globalAlpha = 0.82 + r() * 0.18;
    c.beginPath();
    c.roundRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60, 5);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,245,220,.25)';
    c.fillRect(x * 128 + (y % 2) * 64 + 5, y * 64 + 3, 118, 2);
  }
  speckle(c, r, 256, 256, 1800);
});
const crate = (T, tone, dark, stamp) => picture(T, 256, 256, (c) => {
  const r = rand(stamp.length * 97 + 13);
  c.fillStyle = tone;
  c.fillRect(0, 0, 256, 256);
  const grain = (x, y, w, h, up) => {
    for (let k = 0; k < (w * h) / 130; k++) {
      c.fillStyle = `rgba(${r() < 0.6 ? '60,30,8' : '255,220,160'},${r() * 0.16})`;
      if (up) c.fillRect(x + r() * w, y + r() * h, 1, 8 + r() * 34);
      else c.fillRect(x + r() * w, y + r() * h, 8 + r() * 34, 1);
    }
  };
  for (let k = 0; k < 6; k++) {
    c.fillStyle = `rgba(0,0,0,${r() * 0.12})`;
    c.fillRect(28 + k * 33.4, 28, 33, 200);
    c.fillStyle = dark;
    c.fillRect(28 + k * 33.4, 28, 2, 200);
  }
  grain(28, 28, 200, 200, true);
  const plank = (draw) => {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.55)';
    c.shadowBlur = 7;
    c.fillStyle = tone;
    draw();
    c.restore();
  };
  plank(() => {
    c.beginPath();
    c.moveTo(28, 200);
    c.lineTo(200, 28);
    c.lineTo(228, 28);
    c.lineTo(228, 56);
    c.lineTo(56, 228);
    c.lineTo(28, 228);
    c.fill();
  });
  for (const [x, y, w, h] of [[0, 0, 256, 30], [0, 226, 256, 30], [0, 0, 30, 256], [226, 0, 30, 256]]) plank(() => c.fillRect(x, y, w, h));
  grain(0, 0, 256, 30);
  grain(0, 226, 256, 30);
  grain(0, 0, 30, 256, true);
  grain(226, 0, 30, 256, true);
  c.fillStyle = '#3b2a18';
  for (const x of [14, 242]) for (const y of [14, 242]) {
    c.beginPath();
    c.arc(x, y, 4, 0, 7);
    c.fill();
  }
  c.fillStyle = 'rgba(40,22,8,.62)';
  c.font = '900 34px Nunito, sans-serif';
  c.textAlign = 'center';
  c.save();
  c.translate(96, 88);
  c.rotate(-0.06);
  c.fillText(stamp, 0, 0);
  c.restore();
});
const facade = (T, draw, w = 256, h = 256) => new T.MeshStandardMaterial({ map: picture(T, w, h, draw), roughness: 0.85, metalness: 0, transparent: true, alphaTest: 0.4 });
// Panjarali deraza va eshiklar.
function shutter(c, r, x, y, w, h, tone) {
  c.fillStyle = tone;
  c.fillRect(x, y, w, h);
  for (let k = y + 7; k < y + h - 6; k += 9) {
    c.fillStyle = 'rgba(0,0,0,.34)';
    c.fillRect(x + 6, k, w - 12, 3);
    c.fillStyle = 'rgba(255,255,255,.16)';
    c.fillRect(x + 6, k + 3, w - 12, 1.5);
  }
  c.strokeStyle = 'rgba(0,0,0,.4)';
  c.lineWidth = 2;
  c.strokeRect(x + 1, y + 1, w - 2, h - 2);
}
const openings = {
  deraza(c, tone) {
    const r = rand(5);
    c.fillStyle = '#d9b98a';
    c.beginPath();
    c.moveTo(20, 250);
    c.lineTo(20, 100);
    c.quadraticCurveTo(20, 18, 128, 6);
    c.quadraticCurveTo(236, 18, 236, 100);
    c.lineTo(236, 250);
    c.fill();
    c.save();
    c.beginPath();
    c.moveTo(38, 236);
    c.lineTo(38, 104);
    c.quadraticCurveTo(40, 36, 128, 24);
    c.quadraticCurveTo(216, 36, 218, 104);
    c.lineTo(218, 236);
    c.clip();
    c.fillStyle = '#1d1712';
    c.fillRect(0, 0, 256, 256);
    shutter(c, r, 38, 24, 88, 214, tone);
    shutter(c, r, 130, 24, 88, 214, tone);
    c.restore();
  },
  eshik(c, tone) {
    c.fillStyle = '#c9a676';
    c.fillRect(8, 0, 240, 256);
    c.fillStyle = tone;
    c.fillRect(30, 20, 196, 236);
    for (const x of [30, 130]) for (const y of [34, 146]) {
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.fillRect(x + 12, y, 72, 92);
      c.fillStyle = 'rgba(255,255,255,.13)';
      c.fillRect(x + 16, y + 4, 64, 84);
    }
    c.fillStyle = 'rgba(0,0,0,.6)';
    c.fillRect(126, 20, 4, 236);
    c.fillStyle = '#d8b25a';
    for (const x of [116, 140]) {
      c.beginPath();
      c.arc(x, 138, 6, 0, 7);
      c.fill();
    }
  },
};
const letter = (T, name, color) => facade(T, (c) => {
  c.clearRect(0, 0, 256, 256);
  c.strokeStyle = c.fillStyle = color;
  c.globalAlpha = 0.86;
  c.lineWidth = 16;
  c.beginPath();
  c.arc(128, 128, 104, 0, 7);
  c.stroke();
  c.font = '900 168px Nunito, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(name, 128, 138);
  // Boʻyoq yeyilgan
  c.globalCompositeOperation = 'destination-out';
  const r = rand(name.charCodeAt(0));
  c.globalAlpha = 1;
  for (let k = 0; k < 620; k++) c.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 3);
});

// ---------- Shaharcha ----------
function town(w, sim) {
  const { T, scene } = w;
  const r = rand(2024);
  // Quti: rasmi metrga qarab takrorlanadi.
  const slab = (x, y, z, wide, high, deep, size) => {
    const g = new T.BoxGeometry(wide, high, deep);
    const [p, n, uv] = [g.attributes.position, g.attributes.normal, g.attributes.uv];
    for (let k = 0; k < p.count; k++) {
      const [a, b, c] = [p.getX(k) + x, p.getY(k) + y, p.getZ(k) + z];
      const [nx, ny] = [Math.abs(n.getX(k)), Math.abs(n.getY(k))];
      uv.setXY(k, (nx > 0.5 ? c : a) / size, (ny > 0.5 ? -c : b) / size);
    }
    return [g, [x, y, z]];
  };
  const put = (list, look, shade = true) => {
    if (!list.length) return null;
    const m = mesh(T, weld(T, list), look, [0, 0, 0], shade);
    scene.add(m);
    return m;
  };
  const tex = (map, rough = 0.95) => new T.MeshStandardMaterial({ map, roughness: rough, metalness: 0 });

  // Yer
  const sand = soil(T, '#c39a62', '#e3c48e');
  sand.repeat.set(11, 11);
  const land = mesh(T, new T.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), tex(sand), [sim.W / 2, -0.01, sim.D / 2], false);
  scene.add(land);
  const pave = stone(T, '#cdab7c', '#a07c50');
  put([[17, 20, 6, 20], [2, 17, 36, 2], [2, 27, 36, 2]].map(([x, z, a, b]) => slab(x + a / 2, 0, z + b / 2, a, 0.02, b, 1.3)), tex(pave), false);

  // Binolar: yonma-yon '#' lar bitta uyga yigʻiladi.
  const [COLS, ROWS] = [sim.PLAN[0].length, sim.PLAN.length];
  const used = new Set();
  const houses = [];
  const solid = (x, z) => sim.PLAN[z]?.[x] === '#' && !used.has(z * COLS + x);
  for (let z = 0; z < ROWS; z++) for (let x = 0; x < COLS; x++) {
    if (!solid(x, z)) continue;
    let [a, b] = [1, 1];
    const edge = x === 0 || x === COLS - 1 || z === 0 || z === ROWS - 1;
    const most = edge ? 5 : 9;
    if (!(x === 0 || x === COLS - 1)) while (a < most && solid(x + a, z)) a++;
    while (b < (edge ? 5 : 9) && Array.from({ length: a }, (_, k) => solid(x + k, z + b)).every(Boolean)) b++;
    for (let j = 0; j < b; j++) for (let k = 0; k < a; k++) used.add((z + j) * COLS + x + k);
    houses.push({ x: x * 2, z: z * 2, a: a * 2, b: b * 2, high: 4.6 + Math.round(r() * 5) * 0.45 + (edge ? 0.6 : 0) });
  }
  const walls = [[], [], []];
  const [trim, base] = [[], []];
  houses.forEach((h, k) => {
    walls[k % 3].push(slab(h.x + h.a / 2, h.high / 2, h.z + h.b / 2, h.a, h.high, h.b, 4));
    trim.push(slab(h.x + h.a / 2, h.high + 0.09, h.z + h.b / 2, h.a + 0.3, 0.26, h.b + 0.3, 2));
    base.push(slab(h.x + h.a / 2, 0.22, h.z + h.b / 2, h.a + 0.07, 0.44, h.b + 0.07, 2));
    // Tom chetidagi tishlar
    if (k % 2) for (let q = 0.5; q < h.a; q += 1.25) for (const side of [0, h.b]) trim.push(slab(h.x + q, h.high + 0.42, h.z + side + (side ? -0.15 : 0.15), 0.6, 0.42, 0.34, 2));
  });
  const tones = [['#dcb684', 3, 3], ['#cfa26c', 11, 4], ['#e4c79b', 23, 2]];
  walls.forEach((list, k) => put(list, tex(plaster(T, ...tones[k]))));
  put(trim, tex(stone(T, '#e6cb9d', '#b08a5a')));
  put(base, tex(stone(T, '#b98f5f', '#8a6640')));

  // Deraza va eshiklar: koʻchaga qaragan tomonlarga.
  const sheet = { ko: [], yashil: [], eshik: [] };
  const plane = (x, y, z, wide, high, turn) => [new T.PlaneGeometry(wide, high).rotateY(turn), [x, y, z]];
  const open = (x, z) => x > 1 && z > 1 && x < sim.W - 1 && z < sim.D - 1 && sim.cell(x, z) < 1;
  for (const h of houses) {
    const sides = [[h.a, (q) => [h.x + q, h.z - 0.03], Math.PI, [0, -0.5]], [h.a, (q) => [h.x + q, h.z + h.b + 0.03], 0, [0, 0.5]], [h.b, (q) => [h.x - 0.03, h.z + q], -Math.PI / 2, [-0.5, 0]], [h.b, (q) => [h.x + h.a + 0.03, h.z + q], Math.PI / 2, [0.5, 0]]];
    for (const [long, spot, turn, [ox, oz]] of sides) {
      for (let q = 1.5; q <= long - 1.4; q += 2.9) {
        const [x, z] = spot(q);
        if (!open(x + ox, z + oz)) continue;
        const pick = r();
        if (pick < 0.16) sheet.eshik.push(plane(x + Math.sign(ox) * 0.05, 1.16, z + Math.sign(oz) * 0.05, 1.35, 2.3, turn));
        else if (pick < 0.72) sheet[pick < 0.46 ? 'ko' : 'yashil'].push(plane(x, h.high > 5.4 && r() < 0.5 ? 3.9 : 3.1, z, 1.15, 1.35, turn));
      }
    }
  }
  put(sheet.ko, facade(T, (c) => openings.deraza(c, '#3f7d8c')), false);
  put(sheet.yashil, facade(T, (c) => openings.deraza(c, '#7d5230')), false);
  put(sheet.eshik, facade(T, (c) => openings.eshik(c, '#5f7f58')), false);

  // Yoʻlak ustidagi arklar
  const arch = (x, z, turn) => {
    const s = new T.Shape();
    s.moveTo(-2.3, 2.6);
    s.lineTo(-2.3, 4.4);
    s.lineTo(2.3, 4.4);
    s.lineTo(2.3, 2.6);
    s.quadraticCurveTo(1.5, 3.55, 0, 3.6);
    s.quadraticCurveTo(-1.5, 3.55, -2.3, 2.6);
    const g = new T.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false }).translate(0, 0, -0.45);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 2, uv.getY(k) / 2);
    return [g.rotateY(turn), [x, 0, z]];
  };
  put([arch(4, 18.6, 0), arch(36, 18.6, 0), arch(4, 25.4, 0), arch(36, 25.4, 0), arch(14.2, 17, Math.PI / 2), arch(25.8, 17, Math.PI / 2)], tex(stone(T, '#d9b886', '#a78153')));

  // Qutilar, bochkalar, pastki devorlar, supa va zinalar
  const boxes = [[], []];
  const [drums, low] = [[], []];
  for (const [x, z, a, b, h, kind] of sim.PROPS) {
    const [cx, cz] = [x + a / 2, z + b / 2];
    if (kind === 'quti') {
      const n = h > 1.5 ? 2 : 1;
      const from = sim.PROPS.some((p) => p[5] === 'supa' && cx > p[0] && cx < p[0] + p[2] && cz > p[1] && cz < p[1] + p[3]) ? 0.9 : 0;
      const each = from ? h - from : h / n;
      for (let k = 0; k < (from ? 1 : n); k++) boxes[(Math.round(x + z) + k) % 2].push([new T.BoxGeometry(a - 0.02 - k * 0.06, each - 0.01, b - 0.02 - k * 0.06), [cx, from + each * (k + 0.5), cz]]);
    } else if (kind === 'bochka') {
      for (const [dx, dz] of [[0, 0]]) {
        drums.push([new T.CylinderGeometry(a * 0.46, a * 0.46, h, 20), [cx + dx, h / 2, cz + dz]]);
        for (const y of [0.05, h * 0.36, h * 0.68, h - 0.04]) drums.push([new T.TorusGeometry(a * 0.46, 0.025, 6, 20).rotateX(Math.PI / 2), [cx, y, cz]]);
      }
    } else low.push(slab(cx, h / 2, cz, a, h, b, 1.6), ...(kind === 'devor' ? [slab(cx, h, cz, a + 0.12, 0.1, b + 0.12, 1.6)] : []));
  }
  put(boxes[0], tex(crate(T, '#b9854a', '#5b3a18', 'YUK 16'), 0.8));
  put(boxes[1], tex(crate(T, '#8f7b4c', '#453a1e', 'KARVON'), 0.8));
  put(drums, paint(T, '#3f6b74', 0.45, { metalness: 0.35 }));
  put(low, tex(stone(T, '#d2b07e', '#94714a')));

  // Maydoncha belgilari: yerda va devorda
  sim.SITES.forEach((s, k) => {
    const look = letter(T, s.name, k ? '#1f5f9c' : '#b5301f');
    const y = sim.ground(s.x, s.z) + 0.03;
    const mark = new T.Mesh(new T.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), look);
    mark.position.set(s.x, y, s.z);
    mark.receiveShadow = true;
    scene.add(mark);
    for (const [x, z, turn] of k ? [[37.96, 12, -Math.PI / 2], [30, 9.97, 0], [33, 27.97, 0]] : [[2.04, 13.5, Math.PI / 2], [10.03, 12.5, 0], [7, 27.97, 0]]) {
      if (turn === 0 && z < 12 && !k) continue;
      const sign = new T.Mesh(new T.PlaneGeometry(1.7, 1.7).rotateY(turn), look);
      sign.position.set(x, 2.3, z);
      if (sim.cell(x + Math.sin(turn) * 0.3, z + Math.cos(turn) * 0.3) < 1) scene.add(sign);
    }
  });

  // Soyabonlar: bozor matolari
  const cloth = (a, b) => tiles(T, 128, 32, (c) => {
    for (let k = 0; k < 4; k++) {
      c.fillStyle = k % 2 ? a : b;
      c.fillRect(k * 32, 0, 32, 32);
    }
  });
  const awning = (x, z, wide, turn) => [new T.BoxGeometry(wide, 0.05, 1.3).rotateX(0.38).rotateY(turn), [x, 2.75, z]];
  put([awning(20, 2.7, 4, 0), awning(8.6, 24, 3, Math.PI / 2), awning(25.7, 36.4, 3, 0)], new T.MeshStandardMaterial({ map: cloth('#b6402c', '#efe0c0'), roughness: 0.9, side: T.DoubleSide }));
  put([awning(31.4, 22, 3, -Math.PI / 2), awning(13.4, 36.4, 2.6, 0)], new T.MeshStandardMaterial({ map: cloth('#2c6c8c', '#efe0c0'), roughness: 0.9, side: T.DoubleSide }));

  // Devor ortida palma va minora
  const [shape, look] = tree(T, 'palm', '#fff3dd');
  for (const [x, z, s] of [[-2.5, 9, 1.5], [-3, 30, 1.3], [43, 12, 1.4], [42.5, 33, 1.5], [12, -3, 1.3], [29, -3.5, 1.5], [10, 47, 1.4], [32, 47, 1.3]]) {
    const t = new T.Mesh(shape, look);
    t.position.set(x, 0.5, z);
    t.scale.setScalar(s);
    scene.add(t);
  }
  put([[new T.CylinderGeometry(1.5, 1.9, 13, 20), [-5, 6.5, 3]], [new T.CylinderGeometry(2.05, 1.6, 0.9, 20), [-5, 13.2, 3]], [new T.CylinderGeometry(1.2, 1.25, 2.2, 16), [-5, 14.6, 3]]], tex(plaster(T, '#d3a873', 8, 0)), false);
  put([[new T.SphereGeometry(1.35, 20, 12, 0, 7, 0, 1.571), [-5, 15.6, 3]], [new T.ConeGeometry(0.1, 1, 8), [-5, 17.3, 3]], [new T.SphereGeometry(3.4, 28, 14, 0, 7, 0, 1.571), [46, 7.4, 20]]], paint(T, '#2f8f96', 0.35), false);
  put([[new T.CylinderGeometry(3.5, 3.7, 8, 28), [46, 3.5, 20]]], tex(plaster(T, '#dcb684', 4, 0)), false);
}
function sky(w, sim) {
  const { T, scene } = w;
  const map = picture(T, 1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    for (const [at, tone] of [[0, '#3d86c6'], [0.28, '#74b2dc'], [0.44, '#c8dfe2'], [0.5, '#f2e2bd'], [1, '#e3c793']]) g.addColorStop(at, tone);
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 512);
    c.save();
    c.translate(0, 90);
    clouds(c, '255,255,255', 91, 7);
    c.restore();
    const s = c.createRadialGradient(660, 120, 0, 660, 120, 120);
    s.addColorStop(0, '#fffdf0');
    s.addColorStop(0.14, '#fff6d8');
    s.addColorStop(0.2, 'rgba(255,240,200,.5)');
    s.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = s;
    c.fillRect(520, 0, 280, 260);
  });
  const dome = new T.Mesh(new T.SphereGeometry(110, 32, 20), new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, toneMapped: false }));
  dome.position.set(sim.W / 2, 0, sim.D / 2);
  scene.add(dome);
  scene.fog = new T.Fog('#ead3a4', 32, 130);
}

// ---------- Jangchi ----------
function fighter(T, team, seed) {
  const look = TEAM[team];
  const real = loaded();
  const root = new T.Group();
  const man = real ? human(T, { coat: look.coat, trim: look.vest, pants: look.pants, shoes: '#3a2c20', sole: '#1c1712', gloves: '#2a2622', top: 'uzun', bottom: 'shim', bald: true, skin: ['#cf9670', '#c08860', '#dba680'][seed % 3] }) : person(T, { coat: look.coat, pants: look.pants, gloves: '#2a2622', shoes: '#3a2c20' });
  root.add(man);
  const wear = (bone, shape, m, at, turn) => {
    const x = mesh(T, shape, m, at);
    if (turn) x.rotation.set(...turn);
    man.add(x);
    man.updateMatrixWorld(true);
    bone.attach(x);
    return x;
  };
  const [vest, strap] = [paint(T, look.vest, 0.85), paint(T, '#15130f', 0.7)];
  if (real) {
    wear(man.chest, new T.RoundedBoxGeometry(0.42, 0.44, 0.335, 4, 0.12), vest, [0, 1.235, 0.01]);
    for (const x of [-0.11, 0, 0.11]) wear(man.chest, new T.RoundedBoxGeometry(0.085, 0.12, 0.05, 2, 0.015), strap, [x, 1.12, 0.185]);
    wear(man.chest, new T.RoundedBoxGeometry(0.26, 0.3, 0.13, 3, 0.05), vest, [0, 1.27, -0.205]);
    wear(man.hips, new T.CylinderGeometry(0.175, 0.18, 0.055, 20).scale(1, 1, 0.75), strap, [0, 1.0, 0]);
    const top = man.high;
    if (team) {
      wear(man.head, new T.SphereGeometry(0.146, 24, 16, 0, 7, 0, 1.72).scale(0.96, 1.02, 1.1), paint(T, look.head, 0.6), [0, top - 0.1, -0.002], [-0.16, 0, 0]);
      wear(man.head, new T.RoundedBoxGeometry(0.17, 0.055, 0.04, 3, 0.018), paint(T, '#0c0e12', 0.12, { metalness: 0.6 }), [0, top - 0.072, 0.142]);
    } else {
      // Roʻmol: bosh va boʻyinga oʻralgan
      wear(man.head, new T.SphereGeometry(0.119, 20, 14, 0, 7, 0, 1.62).scale(0.95, 1.04, 1.1), paint(T, look.head, 0.95), [0, top - 0.1, 0.004], [-0.2, 0, 0]);
      wear(man.head, new T.TorusGeometry(0.103, 0.019, 8, 22).rotateX(Math.PI / 2).scale(0.95, 1, 1.12), paint(T, '#e7d3a8', 0.95), [0, top - 0.1, 0.006], [-0.16, 0, 0]);
    }
    wear(man.chest, new T.TorusGeometry(0.075, 0.034, 8, 18).rotateX(Math.PI / 2), paint(T, team ? '#20262e' : '#c9a66b', 0.95), [0, 1.47, 0.005], [0.15, 0, 0]);
  }
  // Qurolni ikki qoʻllab ushlash holati bir marta hisoblanadi.
  const hold = {};
  const arm = (kind) => {
    if (hold[kind]) return hold[kind];
    const g = gun(T, kind);
    g.traverse((m) => (m.castShadow = false));
    const at = g.small ? [-0.03, 1.36, 0.46] : [-0.1, 1.33, 0.27];
    if (!real) {
      g.position.set(-0.05, 1.2, 0.34);
      g.rotation.y = Math.PI;
      man.add(g);
      return (hold[kind] = { g });
    }
    const turn = root.rotation.y;
    const pos = root.position.clone();
    root.rotation.set(0, 0, 0);
    root.position.set(0, 0, 0);
    jog(man, 0, 0);
    man.rotation.set(0, 0, 0);
    g.position.set(...at);
    g.rotation.set(0, Math.PI - (g.small ? 0 : 0.05), 0);
    man.add(g);
    man.updateMatrixWorld(true);
    man.chest.attach(g);
    const spot = (v) => {
      const p = new T.Vector3(...v);
      g.updateWorldMatrix(true, false);
      return p.applyMatrix4(g.matrixWorld).toArray();
    };
    reach(T, man, 0, spot([0.005, -0.03, 0.035]), [-0.8, -1, -0.3]);
    reach(T, man, 1, spot(g.fore), [0.7, -1, 0]);
    const pose = man.arms.map(([a, b]) => [a.quaternion.clone(), b.rotation.x]);
    root.rotation.y = turn;
    root.position.copy(pos);
    return (hold[kind] = { g, pose });
  };
  const shadow = new T.Mesh(new T.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#2a1a08', map: soft(T), transparent: true, opacity: 0.5, depthWrite: false }));
  shadow.position.y = 0.035;
  root.add(shadow);
  const me = { root, phase: 0, k: 0, was: null, fell: 0, kind: null };
  // p: { x, y, z, yaw, pitch, alive, use, air, gun }
  me.pose = (p, dt, now, floor) => {
    root.visible = Boolean(p);
    if (!p) return void (me.was = null);
    const moved = me.was ? [p.x - me.was[0], p.z - me.was[1]] : [0, 0];
    me.was = [p.x, p.z];
    const speed = dt > 0 ? Math.min(6, Math.hypot(...moved) / dt) : 0;
    me.k += (Math.min(1, speed / 4.5) - me.k) * Math.min(1, dt * 10);
    const ahead = moved[0] * -Math.sin(p.yaw) + moved[1] * -Math.cos(p.yaw) < -0.001 ? -1 : 1;
    me.phase += dt * (4 + speed * 1.55) * ahead;
    root.position.set(p.x, p.y, p.z);
    root.rotation.y = p.yaw + Math.PI;
    shadow.position.y = floor - p.y + 0.035;
    for (const [kind, h] of Object.entries(hold)) h.g.visible = kind === p.gun;
    const h = arm(p.gun);
    h.g.visible = true;
    me.fell = p.alive ? 0 : Math.min(1, me.fell + dt * 2.4);
    if (real) {
      if (me.k > 0.06) jog(man, me.phase, me.k * 0.85);
      else idle(man, now, seed);
      h.pose.forEach(([q, x], k) => {
        man.arms[k][0].quaternion.copy(q);
        man.arms[k][1].rotation.set(x, 0, 0);
      });
      man.chest.rotation.set(0, 0, 0);
      man.belly.rotation.set(-p.pitch * 0.55 + 0.04, 0, 0);
      man.head.rotation.set(-p.pitch * 0.35 + 0.05, 0, 0);
      const bend = p.use ? 1 : 0;
      if (bend) for (const [thigh, shin] of man.legs) {
        thigh.rotation.x = -1.35;
        shin.rotation.x = 2;
      }
      man.position.y = bend ? -0.42 : 0;
    } else {
      stride(man, me.phase, me.k);
      for (const [a, b] of man.arms) {
        a.rotation.set(-1.1, 0, 0);
        b.rotation.x = -0.4;
      }
    }
    // Yiqilish: orqaga yotadi.
    const f = 1 - (1 - me.fell) ** 2;
    man.rotation.x = -f * 1.5;
    if (f) man.position.y = f * 0.16;
    shadow.visible = me.fell < 1;
  };
  me.tip = (v) => {
    const h = hold[me.kind || ''] || Object.values(hold).find((x) => x.g.visible);
    if (!h) return null;
    h.g.updateWorldMatrix(true, false);
    return v.set(...h.g.muzzle).applyMatrix4(h.g.matrixWorld);
  };
  return me;
}

// ---------- Sahna ----------
export function arena(w, sim, teams) {
  const { T, scene, camera, sun, out } = w;
  sky(w, sim);
  town(w, sim);
  camera.near = 0.02;
  camera.far = 240;
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  sun.color.set('#ffe7bd');
  sun.intensity = 3.1;
  sun.target.position.set(sim.W / 2, 0, sim.D / 2);
  sun.position.set(sim.W / 2 + 16, 34, sim.D / 2 - 20);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 2, far: 90 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  scene.environmentIntensity = 0.5;
  const sky2 = scene.children.find((x) => x.isHemisphereLight);
  sky2?.color.set('#cfe4f5');
  sky2?.groundColor.set('#c69a62');
  if (sky2) sky2.intensity = 0.95;
  // Shahar qimirlamaydi: soyasi bir marta chiziladi, telefon yengil ishlaydi.
  out.shadowMap.autoUpdate = false;
  out.shadowMap.needsUpdate = true;

  const men = teams.map(() => null);
  const spare = teams.map((team, i) => ({ team, i }));

  // Qoʻldagi qurol
  const hand = new T.Group();
  camera.add(hand);
  const guns = {};
  const glove = paint(T, '#2b2723', 0.8);
  const sleeves = ['#7d6a48', '#33485e'].map((c) => paint(T, c, 0.95));
  let arms = null;
  const view = (kind, team) => {
    guns[kind] ||= gun(T, kind);
    for (const [k, g] of Object.entries(guns)) {
      if (k === kind) hand.add(g);
      else hand.remove(g);
    }
    const g = guns[kind];
    if (arms) hand.remove(arms);
    arms = new T.Group();
    const limb = (to, from, flip) => {
      const [a, b] = [new T.Vector3(...to), new T.Vector3(...from)];
      const long = a.distanceTo(b);
      const s = new T.Mesh(new T.CylinderGeometry(0.031, 0.042, long, 14).translate(0, -long / 2 - 0.05, 0), sleeves[team]);
      const f = new T.Mesh(new T.SphereGeometry(0.037, 16, 12).scale(0.95, 1.15, 1.05), glove);
      const cuff = new T.Mesh(new T.CylinderGeometry(0.0315, 0.034, 0.05, 14).translate(0, -0.045, 0), glove);
      const thumb = new T.Mesh(new T.CapsuleGeometry(0.0125, 0.04, 4, 8).rotateX(1.3), glove);
      thumb.position.set(flip * 0.03, 0.024, -0.01);
      const x = new T.Group();
      x.add(s, f, cuff, thumb);
      // Barmoqlar
      for (let q = 0; q < 4; q++) {
        const p = new T.Mesh(new T.CapsuleGeometry(0.0115, 0.034, 4, 8).rotateZ(1.5), glove);
        p.position.set(flip * 0.008, 0.032 - q * 0.02, -0.036);
        x.add(p);
      }
      x.position.copy(a);
      x.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), b.sub(a).normalize());
      arms.add(x);
    };
    if (g.small) {
      limb([0.004, -0.045, 0.03], [0.1, -0.36, 0.36], -1);
      limb([-0.02, -0.06, 0.012], [-0.24, -0.36, 0.28], 1);
    } else {
      limb([0.006, -0.045, 0.028], [0.13, -0.28, 0.4], -1);
      limb([g.fore[0], g.fore[1] - 0.02, g.fore[2]], [-0.28, -0.34, 0.06], 1);
    }
    hand.add(arms);
    return g;
  };
  // Alanga, oʻq izi, chang, teshik
  const glow = (color, size) => {
    const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ color, map: soft(T), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    m.visible = false;
    return m;
  };
  const star = picture(T, 128, 128, (c) => {
    c.translate(64, 64);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 62);
    for (const [at, tone] of [[0, '#fff'], [0.25, '#ffe9a0'], [0.6, 'rgba(255,150,40,.7)'], [1, 'rgba(255,90,0,0)']]) g.addColorStop(at, tone);
    c.fillStyle = g;
    c.beginPath();
    for (let k = 0; k < 18; k++) c.lineTo(Math.cos((k / 18) * 6.283) * (k % 2 ? 20 : k % 4 ? 46 : 62), Math.sin((k / 18) * 6.283) * (k % 2 ? 20 : k % 4 ? 46 : 62));
    c.fill();
  });
  const flame = glow('#ffffff', 0.2);
  flame.material.map = star;
  hand.add(flame);
  const blazes = teams.map(() => {
    const m = glow('#ffffff', 0.55);
    m.material.map = star;
    scene.add(m);
    return m;
  });
  const lines = Array.from({ length: 14 }, () => {
    const m = new T.Mesh(new T.BoxGeometry(0.018, 0.018, 1), new T.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  const puffs = Array.from({ length: 26 }, () => {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#d8b684', map: soft(T), transparent: true, depthWrite: false }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  const holes = new T.InstancedMesh(new T.CircleGeometry(0.035, 9), new T.MeshBasicMaterial({ color: '#2a1c10', transparent: true, opacity: 0.8, depthWrite: false }), 60);
  holes.frustumCulled = false;
  holes.count = 0;
  scene.add(holes);
  let [line, puff, hole] = [0, 0, 0];
  const tmp = new T.Object3D();
  const v = new T.Vector3();
  const q = new T.Vector3();
  const smoke = (x, y, z, size, color, life, now, rise = 0.5) => {
    const m = puffs[puff++ % puffs.length];
    m.position.set(x, y, z);
    m.material.color.set(color);
    m.userData = { at: now, life, size, rise };
    m.visible = true;
  };
  const trace = (a, b, now) => {
    const m = lines[line++ % lines.length];
    m.userData = { a: a.clone(), b: b.clone(), at: now, long: a.distanceTo(b) };
    m.visible = true;
  };

  // Bomba
  const bomb = new T.Group();
  bomb.add(new T.Mesh(weld(T, [-0.07, 0, 0.07].map((x) => [new T.CylinderGeometry(0.036, 0.036, 0.3, 12).rotateX(Math.PI / 2), [x, 0.045, 0]])), paint(T, '#b6472f', 0.6)), new T.Mesh(new T.RoundedBoxGeometry(0.17, 0.045, 0.14, 2, 0.012), paint(T, '#20242a', 0.5)));
  bomb.children[1].position.y = 0.095;
  const lamp = new T.Mesh(new T.SphereGeometry(0.018, 10, 8), new T.MeshBasicMaterial({ color: '#ff2a1a' }));
  lamp.position.set(0.05, 0.125, 0.03);
  const red = glow('#ff3a20', 0.7);
  red.position.y = 0.2;
  bomb.add(lamp, red);
  bomb.visible = false;
  scene.add(bomb);
  const fire = [glow('#ffb04a', 1), glow('#ff6a1a', 1), glow('#fff2c0', 1)];
  fire.forEach((m) => scene.add(m));
  let boomAt = -1e9;

  let [shown, kickAt, swapAt, now0, bob] = ['', -1e9, -1e9, 0, 0];
  const api = {
    // s: { now, eye: [x, y, z], yaw, pitch, fov, team, gun, men: [...], walk 0..1, load 0..1, zoom, dead, bomb }
    show(s) {
      const dt = Math.min(0.08, (s.now - now0) / 1000) || 0;
      now0 = s.now;
      // Jangchilar bittadan quriladi: oʻyin ochilishida ekran qotmaydi.
      const next = spare.shift();
      if (next) {
        men[next.i] = fighter(T, next.team, next.i);
        men[next.i].root.visible = false;
        scene.add(men[next.i].root);
      }
      s.men.forEach((p, i) => men[i]?.pose(p, dt, s.now, p ? sim.ground(p.x, p.z, 0.15) : 0));
      const shake = Math.max(0, 1 - (s.now - boomAt) / 900) * 0.12;
      camera.position.set(s.eye[0] + (Math.random() - 0.5) * shake, s.eye[1] + (Math.random() - 0.5) * shake, s.eye[2]);
      camera.rotation.set(s.pitch, s.yaw, (Math.random() - 0.5) * shake * 0.3);
      if (Math.abs(camera.fov - s.fov) > 0.01) {
        camera.fov = s.fov;
        camera.updateProjectionMatrix();
      }
      // Qoʻldagi qurol: yurganda tebranadi, otganda orqaga tepadi, oʻqlaganda pastga tushadi.
      hand.visible = !s.dead && !s.zoom;
      const key = `${s.gun}${s.team}`;
      if (key !== shown) {
        api.held = view(s.gun, s.team);
        shown = key;
        swapAt = s.now;
      }
      bob += dt * (3 + s.walk * 8);
      const back = Math.max(0, 1 - (s.now - kickAt) / 130) ** 2;
      const rise = Math.max(0, 1 - (s.now - swapAt) / 320) ** 2;
      const load = s.load > 0 ? Math.sin(Math.min(1, s.load) * Math.PI) : 0;
      const wide = Math.min(1.25, camera.aspect);
      const small = api.held.small;
      const far = 0.3 + (wide < 0.8 ? 0.17 : 0);
      hand.scale.setScalar(0.32);
      hand.position.set((0.04 + wide * 0.085 + Math.sin(bob) * 0.008 * s.walk) * 0.32, (-0.165 - Math.abs(Math.cos(bob)) * 0.01 * s.walk - rise * 0.3 - load * 0.14 + Math.sin(s.now / 900) * 0.002) * 0.32, (-far - (small ? 0.1 : 0) + back * 0.055) * 0.32);
      hand.rotation.set(back * (small ? 0.16 : 0.05) - rise * 0.9 + load * 0.35, 0.05 + load * 0.25, load * 0.55);
      flame.visible = s.now - kickAt < 42 && !s.zoom;
      if (flame.visible) {
        flame.position.set(...api.held.muzzle);
        flame.position.z -= 0.06;
        flame.rotation.z = s.now * 3;
        flame.scale.setScalar(small ? 1.1 : 1.7);
      }
      for (const m of blazes) {
        m.visible = s.now - (m.userData.at ?? -1e9) < 55;
        m.quaternion.copy(camera.quaternion);
      }
      for (const m of lines) {
        if (!m.visible) continue;
        const { a, b, at, long } = m.userData;
        const k = (s.now - at) * 0.16;
        if (k > long) {
          m.visible = false;
          continue;
        }
        const size = Math.min(3.2, long * 0.5, long - k);
        m.position.copy(a).lerp(b, Math.min(1, (k + size / 2) / long));
        m.lookAt(b);
        m.scale.set(1, 1, size);
      }
      for (const m of puffs) {
        if (!m.visible) continue;
        const { at, life, size, rise: up } = m.userData;
        const k = (s.now - at) / life;
        if (k >= 1) {
          m.visible = false;
          continue;
        }
        m.quaternion.copy(camera.quaternion);
        m.scale.setScalar(size * (0.35 + Math.sqrt(k)));
        m.position.y += up * dt;
        m.material.opacity = 0.62 * (1 - k);
      }
      bomb.visible = Boolean(s.bomb);
      if (s.bomb) {
        bomb.position.set(...s.bomb.at);
        const on = !s.bomb.off && s.bomb.blink;
        lamp.material.color.set(s.bomb.off ? '#30d060' : on ? '#ff4a30' : '#5a0c06');
        red.visible = on;
        red.quaternion.copy(camera.quaternion);
      }
      const b = (s.now - boomAt) / 850;
      fire.forEach((m, k) => {
        m.visible = b >= 0 && b < 1;
        if (!m.visible) return;
        m.quaternion.copy(camera.quaternion);
        m.scale.setScalar([13, 20, 9][k] * (0.3 + Math.sqrt(b)));
        m.material.opacity = (1 - b) ** [1.2, 1.6, 3][k];
      });
    },
    // Oʻzim otdim: to - oʻq yetgan joy.
    shoot(now, to, hit, zoom) {
      kickAt = now;
      camera.updateMatrixWorld();
      if (zoom) v.copy(camera.position).y -= 0.12;
      else v.set(...api.held.muzzle).applyMatrix4(hand.matrixWorld);
      trace(v, q.set(...to), now);
      api.mark(now, to, hit);
    },
    // Boshqasi otdi
    other(now, i, from, to, hit) {
      const p = (men[i]?.root.visible && men[i].tip(v)) || v.set(...from);
      blazes[i].position.copy(p);
      blazes[i].userData.at = now;
      blazes[i].rotation.z = Math.random() * 6;
      trace(p, q.set(...to), now);
      api.mark(now, to, hit);
    },
    mark(now, to, hit) {
      if (hit) {
        for (let k = 0; k < 2; k++) smoke(to[0], to[1], to[2], 0.3 + k * 0.15, k ? '#fff0d0' : '#c9663a', 260, now, 0.2);
        return;
      }
      smoke(...to, 0.55, '#e0c090', 480, now);
      // Oʻq qaysi yuzaga tegdi: teshik shu yuzaga yopishadi.
      const [x, y, z] = to;
      const e = 0.06;
      const side = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].find(([a, , c]) => sim.cell(x + a * e, z + c * e) < y && sim.cell(x - a * e, z - c * e) >= y) || [0, 1, 0];
      tmp.position.set(x + side[0] * 0.03, y + side[1] * 0.045, z + side[2] * 0.03);
      tmp.lookAt(x + side[0], y + side[1] + 0.00001, z + side[2]);
      tmp.updateMatrix();
      holes.setMatrixAt(hole % 60, tmp.matrix);
      holes.count = Math.min(60, ++hole);
      holes.instanceMatrix.needsUpdate = true;
    },
    boom(now, at) {
      boomAt = now;
      fire.forEach((m) => m.position.set(at[0], at[1] + 1, at[2]));
      for (let k = 0; k < 14; k++) smoke(at[0] + (Math.random() - 0.5) * 5, at[1] + Math.random() * 2, at[2] + (Math.random() - 0.5) * 5, 4 + Math.random() * 3, k % 3 ? '#4a4038' : '#8a7458', 1500 + Math.random() * 900, now, 1.2);
    },
    fresh() {
      holes.count = hole = 0;
      boomAt = -1e9;
    },
  };
  return api;
}
