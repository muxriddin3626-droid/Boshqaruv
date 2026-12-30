// "Tanklar jangi" sahnasi: tirik dala, haqiqiyga oʻxshash tanklar va tepada har bir komandirning jonli oynasi.
// Jang chizigʻi z = 0 tekisligida: undagi har bir nuqta tekis canvasdagi hisob bilan aynan mos tushadi.
import { paint, mesh, weld, picture, still } from './hajm.js';
import { tiles } from './sahna.js';
import { soft, halo, sparks } from './muhit.js';
import { tree, range, clouds } from './manzara.js';
import { living } from './tirik3.js';

export const TALL = 262; // maydonning koʻrinadigan balandligi, hisob birligida
export const CREW = 92; // tepadagi komandirlar qatori
const U = 20; // hisob birligi -> sahna
const [FAR, UP] = [26, 2.1]; // koʻz uzoqligi va balandligi
const FOG = '#e6b48c';
const PAINTS = ['#7fc05c', '#d8503f', '#eab03a', '#4f93cc'];
const BIG = 1.36; // tank koʻzga yaxshi tashlansin
const mix = (a, b, k) => a + (b - a) * k;
const clip = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k));
const flow = (k) => ((k = clip(k)), k * k * (3 - 2 * k));
const hash = (a, b = 0) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const lit = (T, color, more) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });

// ---------- Rasmlar ----------
const grass = (T) => tiles(T, 512, 512, (c) => {
  c.fillStyle = '#b4b0a0';
  c.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 9000; k++) {
    const [x, y, s] = [hash(k) * 512, hash(k, 7) * 512, 5 + hash(k, 3) * 13];
    const v = Math.round(105 + hash(k, 5) * 150);
    c.strokeStyle = `rgba(${v}, ${v}, ${v - 22}, .5)`;
    c.lineWidth = 1 + hash(k, 9) * 1.4;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (hash(k, 4) - 0.5) * 8, y - s);
    c.stroke();
  }
});
const tuft = (T) => picture(T, 128, 96, (c) => {
  for (let k = 0; k < 46; k++) {
    const x = 18 + hash(k) * 92;
    const v = hash(k, 2);
    c.strokeStyle = `rgb(${130 + v * 100}, ${130 + v * 90}, ${70 + v * 60})`;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(x, 98);
    c.quadraticCurveTo(x + (hash(k, 5) - 0.5) * 12, 60, x + (hash(k, 3) - 0.5) * 50, 10 + hash(k, 4) * 52);
    c.stroke();
  }
});
// Boʻyoq: dogʻli rang, chang, chizilgan joylar. Hammasi kulrang - rangi bilan koʻpaytiriladi.
const camo = (T) => tiles(T, 256, 256, (c) => {
  c.fillStyle = '#d6d6d0';
  c.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 16; k++) {
    c.fillStyle = k % 2 ? 'rgba(70, 66, 52, .5)' : 'rgba(250, 244, 214, .5)';
    const [x, y] = [hash(k) * 256, hash(k, 2) * 256];
    for (const [a, b] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
      c.beginPath();
      for (let q = 0; q < 9; q++) c.lineTo(x + a + Math.cos(q * 0.7) * (22 + hash(k, q) * 34), y + b + Math.sin(q * 0.7) * (12 + hash(q, k) * 22));
      c.fill();
    }
  }
  for (let k = 0; k < 260; k++) {
    c.fillStyle = `rgba(${hash(k) > 0.5 ? '40, 32, 24' : '255, 246, 226'}, ${0.1 + hash(k, 3) * 0.2})`;
    c.fillRect(hash(k, 1) * 256, hash(k, 2) * 256, 1 + hash(k, 5) * 7, 1 + hash(k, 6) * 2);
  }
}, [1.6, 1.6]);
const puffs = (T) => picture(T, 128, 128, (c) => {
  for (let k = 0; k < 26; k++) {
    const [a, r] = [hash(k) * 6.283, hash(k, 2) * 34];
    const [x, y, s] = [64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 14 + hash(k, 3) * 16];
    const g = c.createRadialGradient(x, y, 0, x, y, s);
    const v = Math.round(195 + hash(k, 4) * 60);
    g.addColorStop(0, `rgba(${v}, ${v}, ${v}, .5)`);
    g.addColorStop(1, `rgba(${v}, ${v}, ${v}, 0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }
});
const dusk = (T) => picture(T, 1024, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  for (const [at, tone] of [[0, '#3d6799'], [0.4, '#8aa3b8'], [0.68, '#edc39c'], [0.84, '#ffd9a0'], [1, '#f0bf92']]) g.addColorStop(at, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, 512);
  const s = c.createRadialGradient(700, 330, 0, 700, 330, 300);
  s.addColorStop(0, 'rgba(255, 250, 220, 1)');
  s.addColorStop(0.07, 'rgba(255, 238, 185, .95)');
  s.addColorStop(0.16, 'rgba(255, 214, 140, .5)');
  s.addColorStop(1, 'rgba(255, 200, 130, 0)');
  c.fillStyle = s;
  c.fillRect(0, 0, 1024, 512);
  for (const [y, color, seed, n] of [[40, '255,244,230', 9, 6], [130, '255,226,196', 21, 8], [210, '236,170,140', 35, 6]]) {
    c.save();
    c.translate(0, y);
    c.scale(1, 0.8);
    clouds(c, color, seed, n);
    c.restore();
  }
});

// ---------- Tank ----------
// Zanjir yoʻli (pastidan oldinga) va uning ustidagi istalgan nuqta.
const BELT = [[-0.6, 0.0], [0.46, 0.0], [0.66, 0.09], [0.7, 0.17], [0.62, 0.23], [-0.64, 0.23], [-0.72, 0.17], [-0.7, 0.08]];
const LEGS = BELT.map(([x, y], q) => {
  const [a, b] = BELT[(q + 1) % BELT.length];
  return { x, y, a, b, long: Math.hypot(a - x, b - y), turn: Math.atan2(b - y, a - x) };
});
const LOOP = LEGS.reduce((s, l) => s + l.long, 0);
const TEETH = Math.round(LOOP / 0.066);
const HUBS = [[-0.47, 0.1, 1], [-0.27, 0.1, 1], [-0.07, 0.1, 1], [0.13, 0.1, 1], [0.33, 0.1, 1], [-0.62, 0.155, 0.72], [0.6, 0.155, 0.72]];
// Uzunligi 1.5, oldi +x tomonda, tagi y = 0. Oʻq chiqadigan oʻq: y = 0.4.
function plates(T) {
  const side = (list, wide, z = 0) => {
    const s = new T.Shape();
    list.forEach(([x, y], k) => (k ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return [new T.ExtrudeGeometry(s, { depth: wide, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), [0, 0, z - wide / 2]];
  };
  const tube = (a, b, long) => new T.CylinderGeometry(a, b, long, 14).rotateZ(-Math.PI / 2);
  const wheel = (r, wide) => new T.CylinderGeometry(r, r, wide, 16).rotateX(Math.PI / 2);
  const both = (fn) => [-1, 1].flatMap(fn);
  return {
    hull: weld(T, [
      side([[-0.68, 0.13], [-0.72, 0.27], [-0.62, 0.32], [0.38, 0.32], [0.74, 0.2], [0.6, 0.1]], 0.42),
      ...both((k) => [side([[-0.74, 0.25], [-0.72, 0.285], [0.56, 0.285], [0.76, 0.22], [0.76, 0.2], [0.55, 0.25]], 0.17, k * 0.3)]), // qanotlari
      ...both((k) => [-0.45, -0.15, 0.15, 0.42].map((x) => [new T.BoxGeometry(0.27, 0.085, 0.014), [x, 0.225, k * 0.392]])), // yon zirhlari
      [new T.BoxGeometry(0.2, 0.06, 0.12), [-0.45, 0.315, 0.29]], [new T.BoxGeometry(0.26, 0.06, 0.12), [-0.4, 0.315, -0.29]],
    ]),
    track: weld(T, both((k) => {
      const [r, wide] = [0.115, 0.15];
      const s = new T.Shape();
      const dots = BELT;
      dots.forEach(([x, y], q) => (q ? s.lineTo(x, y) : s.moveTo(x, y)));
      const band = [new T.ExtrudeGeometry(s, { depth: wide, bevelEnabled: false }), [0, 0, k * 0.3 - wide / 2]];
      return r && [band];
    })),
    tooth: new T.BoxGeometry(0.036, 0.024, 0.162),
    wheels: weld(T, both((k) => [...[-0.47, -0.27, -0.07, 0.13, 0.33].map((x) => [wheel(0.085, 0.03), [x, 0.1, k * 0.385]]), [wheel(0.06, 0.03), [-0.62, 0.155, k * 0.385]], [wheel(0.06, 0.03), [0.6, 0.155, k * 0.385]]])),
    // Gʻildirak qopqogʻi: kegay va boltlari bor, aylanayotgani bilinadi
    hub: weld(T, [[wheel(0.032, 0.034)], ...[0, 1, 2, 3, 4].map((q) => [new T.BoxGeometry(0.05, 0.013, 0.02).translate(0.045, 0, 0), [0, 0, 0], [0, 0, q * 1.2566]])]),
    drums: weld(T, both((k) => [[tube(0.06, 0.06, 0.24).rotateY(Math.PI / 2), [-0.76, 0.31, k * 0.14]]])),
    turret: weld(T, [
      [new T.CylinderGeometry(0.21, 0.3, 0.13, 10, 1).scale(1.18, 1, 0.92), [-0.06, 0.385, 0]], [new T.CylinderGeometry(0.15, 0.21, 0.035, 10, 1).scale(1.18, 1, 0.92), [-0.06, 0.467, 0]],
      [new T.BoxGeometry(0.17, 0.1, 0.36), [-0.36, 0.39, 0]], // orqa quti
      [new T.CylinderGeometry(0.085, 0.09, 0.05, 16), [-0.1, 0.5, 0.05]],
      ...both((k) => [0, 1, 2].map((q) => [new T.CylinderGeometry(0.018, 0.018, 0.08, 8), [0.1 - q * 0.045, 0.42, k * (0.225 + q * 0.012)], [k * 0.6, 0, -0.9]])), // tutun otgichlar
    ]),
    lid: weld(T, [[new T.CylinderGeometry(0.078, 0.078, 0.016, 16), [0, 0, 0]], [new T.BoxGeometry(0.05, 0.014, 0.03), [0, 0.012, 0]]]),
    gun: weld(T, [[tube(0.05, 0.062, 0.14), [0.2, 0, 0]], [tube(0.026, 0.034, 0.62), [0.56, 0, 0]], [tube(0.036, 0.036, 0.13), [0.62, 0, 0]], [tube(0.041, 0.041, 0.1), [0.9, 0, 0]], [tube(0.03, 0.03, 0.03), [0.965, 0, 0]]]),
    lamp: weld(T, both((k) => [[new T.SphereGeometry(0.028, 10, 8), [0.66, 0.265, k * 0.22]]])),
    pole: weld(T, [[new T.CylinderGeometry(0.005, 0.008, 0.62, 6), [-0.34, 0.74, -0.13]]]),
    flag: new T.PlaneGeometry(0.3, 0.17, 10, 1).translate(0.15, 0, 0),
  };
}
const HAIR = ['#1f1613', '#3b1f14', '#15110f', '#4a2817'];
// Dala ichidagi komandir: uzoqdan koʻrinadigan kichik nusxasi (yaqindan tepadagi oynada).
function crewman(T, girl, seat) {
  const box = new T.Group();
  const [skin, hair, coat] = [paint(T, girl ? '#e3ae8c' : '#cf9670', 0.7), paint(T, HAIR[seat % 4], 0.8), paint(T, girl ? ['#e2557f', '#0f8b7d', '#8d4fc4', '#d9663f'][seat % 4] : ['#2b3a67', '#2f6b4f', '#7a2e2e', '#4b4f63'][seat % 4], 0.8)];
  box.head = new T.Group();
  box.head.position.y = 0.17;
  box.head.add(mesh(T, new T.SphereGeometry(0.05, 14, 12).scale(0.9, 1.1, 0.95), skin), mesh(T, new T.SphereGeometry(0.056, 14, 10, 0, 7, 0, 1.7).scale(0.95, 1.08, 1), hair, [-0.004, 0.006, 0]), mesh(T, new T.TorusGeometry(0.058, 0.009, 6, 18, Math.PI), paint(T, '#20242c', 0.5)));
  for (const k of [-1, 1]) box.head.add(mesh(T, new T.CylinderGeometry(0.021, 0.021, 0.018, 10).rotateX(Math.PI / 2), paint(T, '#20242c', 0.5), [0, 0, k * 0.052]));
  if (girl) box.head.add(mesh(T, new T.CapsuleGeometry(0.02, 0.09, 4, 8), hair, [-0.058, -0.03, 0]));
  box.arms = [-1, 1].map((k) => {
    const arm = new T.Group();
    arm.position.set(0, 0.095, k * 0.062);
    arm.add(mesh(T, new T.CapsuleGeometry(0.019, 0.075, 4, 8), coat, [0, -0.045, 0]), mesh(T, new T.SphereGeometry(0.02, 8, 8), skin, [0, -0.1, 0]));
    return arm;
  });
  box.add(mesh(T, new T.CapsuleGeometry(0.05, 0.09, 4, 12).scale(0.8, 1, 1.1), coat, [0, 0.03, 0]), box.head, ...box.arms);
  return box;
}

// ---------- Sahna ----------
// people: [{ girl }] - oʻrinlar tartibida. order - tepadagi oynalar tartibi.
export function battle(w, sim, people, order) {
  const { T, scene, camera, out, sun } = w;
  const { W, STEP, N, level } = sim;
  const n = people.length;
  const [X, Y] = [(x) => (x - W / 2) / U, (y) => (y - TALL / 2) / U];
  const wide = W / U;
  scene.fog = new T.Fog(FOG, 30, 92);
  scene.environmentIntensity = 0.34;
  sun.color.set('#ffdfae');
  sun.intensity = 2.9;
  sun.position.set(9, 9, 8);

  // Osmon, togʻlar
  const sky = dusk(T);
  scene.add(mesh(T, new T.PlaneGeometry(116, 64), lit(T, '#fff', { map: sky, fog: false }), [0, 23, -64], false));
  const hills = picture(T, 1024, 256, (c) => range(c, [
    { base: 60, high: 130, scale: 4, light: '#c9a59a', shade: '#7d7089', haze: 0.42, snow: 1, seed: 5 }, { base: 22, high: 78, scale: 7, light: '#a98f6d', shade: '#5d5a5e', haze: 0.24, seed: 14 },
  ], '#e9b98f'));
  scene.add(mesh(T, new T.PlaneGeometry(76, 15), lit(T, '#fff', { map: hills, transparent: true, fog: false }), [0, 4, -58], false));

  // ---------- Yer ----------
  const deep = [9.5, 7, 5, 3.6, 2.6, 1.8, 1.15, 0.6, 0.25, 0, -0.3, -0.65, -1.1, -1.7, -2.5, -3.6, -5.2, -7.5, -11, -16, -23, -32, -44];
  const EDGE = 12; // ikki yondagi qoʻshimcha ustunlar (kamera qimirlaganda chet koʻrinmasin)
  const cols = N + EDGE * 2;
  const pos = new Float32Array(cols * deep.length * 3);
  const hue = new Float32Array(cols * deep.length * 3);
  const uv = new Float32Array(cols * deep.length * 2);
  const index = [];
  for (let r = 0; r < deep.length - 1; r++) for (let k = 0; k < cols - 1; k++) {
    const a = r * cols + k;
    index.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
  }
  const soil = new T.BufferGeometry();
  soil.setIndex(index);
  for (const [name, list, size] of [['position', pos, 3], ['color', hue, 3], ['uv', uv, 2]]) soil.setAttribute(name, new T.BufferAttribute(list, size));
  const ground = mesh(T, soil, paint(T, new T.Color(1.5, 1.5, 1.42), 0.96, { vertexColors: true, map: grass(T) }));
  ground.frustumCulled = false;
  scene.add(ground);
  let [base, wave, now0, burn] = [null, null, null, new Float32Array(cols)];
  const rut = new Float32Array(cols); // zanjir izi
  // Ustunlar koʻzdan chiqqan nurlar boʻylab yotadi: oldingi doʻnglik hech qachon tankni toʻsmaydi.
  const fan = (z) => (FAR - z) / FAR;
  const colX = (k, z) => X((k - EDGE) * STEP) * fan(z) * (z < -4 ? 1 + (-z - 4) * 0.004 : 1);
  const land = (k) => clip(k - EDGE, 0, N - 1);
  const field = (x, z) => -2.7 + Math.sin(x * 0.31 + z * 0.16) * 0.34 + Math.sin(x * 0.12 - z * 0.23 + 2) * 0.45 + flow((-z - 9) / 34) * 1.7;
  const high = (k, z, x) => {
    const [L, B, S] = [Y(now0[land(k)]), Y(base[land(k)]), Y(wave[land(k)])];
    if (z >= 0) return Math.min(mix(B, S, flow(z / 1.9)) - 0.42 * z + Math.sin(k * 0.33 + z * 2.1) * 0.05 * flow(z), L - 0.2 * z);
    return mix(mix(L, B, flow((-z - 0.35) / 1.5)) + Math.sin(k * 0.27 - z * 1.7) * 0.05 * flow(-z), field(x, z), flow((-z - 0.9) / 6.5));
  };
  const tint = new T.Color();
  const [green, dry, mud, ash, crop, straw] = ['#7fa544', '#a7a152', '#8a6440', '#2b231d', '#6d8b43', '#cdb267'].map((s) => new T.Color(s));
  function plough() {
    deep.forEach((z, r) => {
      for (let k = 0; k < cols; k++) {
        const at = r * cols + k;
        const x = colX(k, z);
        const y = high(k, z, x);
        pos.set([x, y, z], at * 3);
        uv.set([x / 3.2, (z > 0 ? z - y * 0.8 : z) / 3.2], at * 2);
        const steep = Math.abs(now0[clip(land(k) + 2, 0, N - 1)] - now0[clip(land(k) - 2, 0, N - 1)]) / 8;
        const patch = Math.sin(x * 0.9 + z * 0.7) * 0.5 + Math.sin(x * 2.3 - z * 1.1 + 1) * 0.3 + hash(k, r) * 0.35;
        tint.copy(green).lerp(dry, clip(0.42 + patch * 0.5));
        if (z < -5) tint.lerp(hash(Math.floor(x / 5.5 + z * 0.02), r >> 1) > 0.5 ? crop : straw, 0.6 * flow((-z - 5) / 6));
        const near = 1 - flow((Math.abs(z) - 0.5) / 2.6);
        tint.lerp(mud, clip(steep * 1.1 - 0.35) * 0.75 * near + (now0[land(k)] < 12 ? 0.6 * near : 0));
        if (rut[k] && z < 0.9 && z > -0.9) tint.lerp(mud, rut[k] * (Math.abs(z) < 0.5 ? 0.62 : 0.3));
        const black = clip(burn[k]) * (z > 0 ? 1 - flow((z - 0.6) / 3.4) : 1 - flow((-z - 0.5) / 1.2));
        tint.lerp(mud, clip(black * 2)).lerp(ash, black * (0.62 + hash(k, r + 50) * 0.25));
        tint.toArray(hue, at * 3);
      }
    });
    for (const name of ['position', 'color', 'uv']) soil.attributes[name].needsUpdate = true;
    soil.computeVertexNormals();
    sow();
  }
  // Yer ustidagi istalgan nuqta balandligi (daraxt, tosh va maysa uchun).
  const spotY = (x, z) => {
    const k = clip(Math.round((x / fan(z) * U + W / 2) / STEP) + EDGE, 0, cols - 1);
    return [high(k, z, x), burn[k], k];
  };

  // ---------- Maysa, tosh, daraxt ----------
  const dummy = new T.Object3D();
  const many = (shape, look, list, shade = false) => {
    const m = new T.InstancedMesh(shape, look, list.length);
    m.castShadow = shade;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.list = list;
    scene.add(m);
    return m;
  };
  const spread = (count, seed, z0, z1, pad = 1) => Array.from({ length: count }, (_, k) => {
    const z = mix(z0, z1, hash(k, seed));
    return { x: (hash(k, seed + 1) - 0.5) * wide * fan(z) * pad, z, s: 0.6 + hash(k, seed + 2) * 0.7, a: hash(k, seed + 3) * 6.28 };
  });
  const blades = many(weld(T, [0, 1.9].map((a) => [new T.PlaneGeometry(0.42, 0.3).translate(0, 0.13, 0).rotateY(a)])), new T.MeshStandardMaterial({ map: tuft(T), alphaTest: 0.4, side: T.DoubleSide, roughness: 1, color: '#b9cf78' }), spread(230, 3, 4.6, -3.4));
  const stones = many(new T.SphereGeometry(0.16, 7, 5), paint(T, '#8e8578', 0.95), spread(26, 11, 4.4, -4), true);
  const woods = [['broad', '#d8cfa4', 4, 15, 0.42], ['broad', '#c4bf8c', 9, 14, 0.36], ['bush', '#d3cda0', 6, 14, 0.3]].map(([kind, color, seed, count, size]) => {
    const m = many(...tree(T, kind, new T.Color(color).multiplyScalar(1.7), seed), spread(count, seed * 5, -4.2, -26, 1.05), true);
    m.size = size;
    return m;
  });
  // Tankka qarshi temir toʻsiqlar va eski devor
  const bar = (turn) => [new T.BoxGeometry(0.62, 0.05, 0.05), [0, 0.2, 0], turn];
  const spikes = many(weld(T, [bar([0, 0, 0.78]), bar([0, 1.57, 0.6]), bar([0.7, 0.5, -0.78])]), paint(T, '#5b4a40', 0.7), [{ x: -6.4, z: -2.2, s: 1, a: 0.4 }, { x: -0.6, z: -2.6, s: 1.1, a: 1.5 }, { x: 0.7, z: -3.1, s: 0.9, a: 0.2 }, { x: 6.6, z: -2.4, s: 1, a: 1 }], true);
  const bricks = weld(T, [[0, 0, 5], [0, 1, 5], [0, 2, 4], [0, 3, 2], [0, 4, 1]].flatMap(([, row, count]) => Array.from({ length: count }, (_, k) => [new T.BoxGeometry(0.44, 0.2, 0.24), [k * 0.46 + (row % 2) * 0.2, row * 0.21 + 0.06, 0], [0, (hash(k, row) - 0.5) * 0.08, 0]])));
  const walls = many(bricks, paint(T, '#b08d6c', 0.95), [{ x: -4.2, z: -4.6, s: 1, a: 0.35 }, { x: 3.4, z: -5.4, s: 1.15, a: -0.5 }], true);
  function sow() {
    const place = (m, tall = 1) => {
      m.list.forEach((q, k) => {
        const [y, hot] = spotY(q.x, q.z);
        const gone = q.z > -1.4 && hot > 0.2 ? 0 : 1;
        dummy.position.set(q.x, y - 0.03, q.z);
        dummy.rotation.set(0, q.a, 0);
        dummy.scale.setScalar(Math.max(0.0001, q.s * tall * gone));
        dummy.updateMatrix();
        m.setMatrixAt(k, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    };
    [blades, stones, spikes, walls].forEach((m) => place(m));
    woods.forEach((m) => place(m, m.size));
  }

  // ---------- Tanklar ----------
  const parts = plates(T);
  const skin = camo(T);
  const [chain, rubber, steel, black, glow] = [paint(T, '#4a443e', 0.6), paint(T, '#2d2a28', 0.95), paint(T, '#6f6a60', 0.7), paint(T, '#1e1d1c', 0.9), lit(T, '#fff3c4')];
  const tanks = people.map(({ girl }, i) => {
    const color = PAINTS[i];
    const look = paint(T, color, 0.62, { map: skin });
    const box = new T.Group();
    const hull = new T.Group();
    const top = new T.Group();
    const gun = new T.Group();
    gun.position.y = 0.4;
    gun.add(mesh(T, parts.gun, look));
    const [teeth, hubs] = [[parts.tooth, chain, TEETH], [parts.hub, steel, HUBS.length]].map(([shape, paintOf, count]) => {
      const m = new T.InstancedMesh(shape, paintOf, count * 2);
      m.frustumCulled = false;
      m.receiveShadow = true;
      return m;
    });
    hull.add(mesh(T, parts.hull, look), mesh(T, parts.track, rubber), mesh(T, parts.wheels, look), hubs, mesh(T, parts.drums, look), mesh(T, parts.lamp, glow, [0, 0, 0], false));
    hull.add(teeth);
    const man = crewman(T, girl, i);
    man.position.set(-0.1, 0.5, 0.05);
    const lid = mesh(T, parts.lid, look, [-0.21, 0.56, 0.05]);
    lid.rotation.z = 1.25;
    const flag = mesh(T, parts.flag.clone(), paint(T, color, 0.8, { side: T.DoubleSide }), [-0.34, 0.95, -0.13]);
    top.add(mesh(T, parts.turret, look), lid, gun, man, mesh(T, parts.pole, black), flag);
    box.add(hull, top);
    box.scale.setScalar(BIG);
    box.visible = false;
    scene.add(box);
    return { teeth, hubs, gone: 0, was: null, v: 0, nod: 0, dust: 0, box, hull, top, gun, man, look, flag, lid, color, yaw: null, y: null, vy: 0, kick: 0, jolt: 0, duck: 0, dead: false, next: 0, cheer: 0 };
  });

  // Zanjir tishlari va gʻildiraklar: gone - tank oldinga yurgan masofa.
  const rail = (m) => {
    for (let k = 0; k < TEETH; k++) {
      let s = ((((k / TEETH) * LOOP - m.gone) % LOOP) + LOOP) % LOOP;
      let leg = 0;
      while (s > LEGS[leg].long && leg < LEGS.length - 1) s -= LEGS[leg++].long;
      const { x, y, a, b, long, turn } = LEGS[leg];
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, turn);
      for (const q of [0, 1]) {
        dummy.position.set(mix(x, a, s / long), mix(y, b, s / long), q ? 0.3 : -0.3);
        dummy.updateMatrix();
        m.teeth.setMatrixAt(k * 2 + q, dummy.matrix);
      }
    }
    HUBS.forEach(([x, y, size], k) => {
      dummy.scale.setScalar(size);
      dummy.rotation.set(0, 0, -m.gone / (0.085 * size) + k);
      for (const q of [0, 1]) {
        dummy.position.set(x, y, q ? 0.402 : -0.402);
        dummy.updateMatrix();
        m.hubs.setMatrixAt(k * 2 + q, dummy.matrix);
      }
    });
    m.teeth.instanceMatrix.needsUpdate = m.hubs.instanceMatrix.needsUpdate = true;
  };
  tanks.forEach(rail);

  // ---------- Tutun, olov, tuproq ----------
  const cloud = puffs(T);
  const pool = Array.from({ length: 60 }, () => {
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: cloud, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    m.visible = false;
    m.renderOrder = 4;
    scene.add(m);
    return { m, life: 0, t: 9 };
  });
  let turnOf = 0;
  // from -> to rang, s - boshlanish oʻlchami, grow - kattalashishi
  const puff = ({ x, y, z = 0.1, vx = 0, vy = 0.4, vz = 0, s = 0.3, grow = 1, life = 1.2, from = '#8b8178', to = from, dark = 0.7, drag = 1.4 }) => {
    const p = pool[(turnOf = (turnOf + 1) % pool.length)];
    Object.assign(p, { x, y, z, vx, vy, vz, s, grow, life, t: 0, from: tint.set(from).clone(), to: tint.set(to).clone(), dark, drag, spin: hash(turnOf, performance.now()) * 6 });
  };
  // Uchqunlar yer sathini 0 deb biladi, bu dalada esa yer pastroq: guruh pastga surilgan.
  const DROP = 30;
  const low = new T.Group();
  low.position.y = -DROP;
  scene.add(low);
  const embers = sparks({ T, camera, scene: low }, { max: 110, size: 0.2, fall: 8 });
  const spark = { emit: ([x, y, z], more) => embers.emit([x, y + DROP, z], more), step: embers.step };
  const clods = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.08, 0.09), paint(T, '#4a3524', 0.95), 60);
  clods.frustumCulled = false;
  clods.count = 0;
  scene.add(clods);
  const lumps = [];
  const flash = Array.from({ length: 4 }, () => {
    const m = halo(w, '#ffd48a', 1, [0, 0, 0.5], 0);
    m.renderOrder = 6;
    m.visible = false;
    return { m, t: 9, life: 0.2, size: 1 };
  });
  w.extra = []; // portlash yorugʻi bezak emas, sekin telefonda ham koʻrinadi
  let blink = 0;
  const bang = (x, y, size, life) => {
    const f = flash[(blink = (blink + 1) % flash.length)];
    Object.assign(f, { t: 0, life, size });
    f.m.position.set(x, y, 0.5);
  };
  const shells = Array.from({ length: 3 }, () => {
    const m = mesh(T, weld(T, [[new T.CylinderGeometry(0.045, 0.045, 0.15, 12).rotateZ(Math.PI / 2)], [new T.ConeGeometry(0.045, 0.12, 12).rotateZ(-Math.PI / 2), [0.13, 0, 0]]]), paint(T, '#c9a14b', 0.35));
    m.glow = halo(w, '#ffb04a', 0.55, [-0.1, 0, 0], 0.8);
    m.add(m.glow);
    m.visible = false;
    scene.add(m);
    return m;
  });
  w.extra = [];
  // Shamol olib ketayotgan xas va barglar
  const leaves = new T.InstancedMesh(new T.PlaneGeometry(0.1, 0.05), new T.MeshBasicMaterial({ color: '#d9c078', side: T.DoubleSide }), 34);
  leaves.frustumCulled = false;
  scene.add(leaves);
  const drift = Array.from({ length: 34 }, (_, k) => ({ x: (hash(k, 71) - 0.5) * wide * 1.2, y: -4 + hash(k, 72) * 7, z: 3 - hash(k, 73) * 9, s: 0.5 + hash(k, 74) }));

  // ---------- Komandirlar ----------
  const cells = order.map((i, slot) => {
    const s = new T.Scene();
    s.environment = scene.environment;
    s.environmentIntensity = 0.55;
    const key = new T.DirectionalLight('#ffe2b4', 2.3);
    key.position.set(1.6, 2.6, 2.2);
    const rim = new T.DirectionalLight('#8fb7ff', 0.9);
    rim.position.set(-2, 1.4, -1.4);
    const air = new T.HemisphereLight('#ffe9cf', '#5a4636', 0.75);
    s.add(key, key.target, rim, rim.target, air);
    const me = living(T, { girl: people[i].girl, seat: i, sit: false });
    const { desk } = me;
    s.add(me.box);
    const back = mesh(T, new T.PlaneGeometry(9, 4.5), lit(T, '#f3e4d6', { map: sky }), [slot % 2 ? -0.9 : 0.9, desk + 1.1, -2.6], false);
    const ridge = mesh(T, new T.PlaneGeometry(6, 1.3), lit(T, '#e6d6cc', { map: hills, transparent: true }), [0, desk + 0.42, -2.4], false);
    const look = paint(T, PAINTS[i], 0.6, { map: skin });
    // Minora tomi: lyuk halqasi, ochiq qopqoq, durbinlar, boltlar
    const roof = [
      [new T.CylinderGeometry(1.15, 1.3, 0.5, 10).scale(1, 1, 0.62), [0, desk - 0.27, -0.02]],
      [new T.CylinderGeometry(0.42, 0.45, 0.07, 32, 1, true), [0, desk, 0]], [new T.TorusGeometry(0.42, 0.03, 8, 36).rotateX(Math.PI / 2), [0, desk + 0.035, 0]],
      ...[-0.85, -0.45, 0, 0.45, 0.85].map((a) => [new T.BoxGeometry(0.12, 0.09, 0.07), [Math.sin(a) * 0.52, desk + 0.025, Math.cos(a) * 0.52 - 0.02], [0, a, 0]]),
    ];
    s.add(mesh(T, weld(T, roof), look, [0, 0, 0], false));
    s.add(mesh(T, weld(T, [-0.85, -0.45, 0, 0.45, 0.85].map((a) => [new T.BoxGeometry(0.095, 0.05, 0.01), [Math.sin(a) * 0.556, desk + 0.03, Math.cos(a) * 0.556 - 0.02], [0, a, 0]])), paint(T, '#16222e', 0.12), [0, 0, 0], false));
    const lid = mesh(T, weld(T, [[new T.CylinderGeometry(0.4, 0.4, 0.05, 28)], [new T.TorusGeometry(0.33, 0.015, 6, 28).rotateX(Math.PI / 2), [0, 0.03, 0]], [new T.BoxGeometry(0.2, 0.03, 0.05), [0, 0.045, 0]]]), look, [0, desk + 0.36, -0.6], false);
    lid.rotation.x = 1.35;
    s.add(back, ridge, lid);
    // Quloqchin va mikrofon
    const phones = new T.Group();
    const size = people[i].girl ? 0.95 : 1;
    const dark = paint(T, '#23272f', 0.45);
    phones.add(mesh(T, new T.TorusGeometry(0.112, 0.011, 8, 28, Math.PI), dark, [0, 0, 0], false));
    for (const k of [-1, 1]) phones.add(mesh(T, new T.CylinderGeometry(0.036, 0.04, 0.03, 18).rotateZ(Math.PI / 2), dark, [k * 0.1, -0.008, 0], false), mesh(T, new T.CylinderGeometry(0.022, 0.022, 0.034, 14).rotateZ(Math.PI / 2), paint(T, PAINTS[i], 0.4), [k * 0.102, -0.008, 0], false));
    phones.add(mesh(T, new T.CapsuleGeometry(0.004, 0.13, 3, 6).rotateX(Math.PI / 2 + 0.72), dark, [-0.09, -0.066, 0.05], false), mesh(T, new T.SphereGeometry(0.011, 8, 8), dark, [-0.084, -0.115, 0.102], false));
    phones.scale.setScalar(size);
    me.man.head.add(phones);
    const fume = [0, 1, 2, 3].map((k) => {
      const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: cloud, color: '#2a2522', transparent: true, opacity: 0, depthWrite: false }));
      m.renderOrder = 5;
      m.at = k * 0.25;
      s.add(m);
      return m;
    });
    const fire = new T.Mesh(new T.PlaneGeometry(3.4, 2.6), new T.MeshBasicMaterial({ map: soft(T), color: '#ff9a3c', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, toneMapped: false }));
    fire.position.set(0, desk + 0.2, 0.7);
    fire.renderOrder = 7;
    s.add(fire);
    const eye = new T.PerspectiveCamera(30, 1, 0.1, 30);
    return { i, slot, s, me, eye, phones, fume, fire, key, air, desk, hot: 0, shake: 0, dead: false, idle: 0 };
  });
  const cellOf = (i) => cells.find((c) => c.i === i);
  cells.forEach((c) => c.phones.position.set(0, people[c.i].girl ? 0.095 : 0.1, 0.012));

  // ---------- Voqealar ----------
  const spots = [];
  w.mood = (i, name) => {
    cellOf(i)?.me.mood(name);
    if (tanks[i]) tanks[i].cheer = ['shod', 'chapak'].includes(name) ? 1.8 : 0;
  };
  w.fire = (i) => {
    const t = tanks[i];
    if (!t) return;
    t.kick = 1;
    const { x, y } = t.box.position;
    const a = t.aim;
    const [tx, ty] = [x + Math.cos(a) * BIG, y + 0.4 * BIG + Math.sin(a) * BIG];
    bang(tx, ty, 2.6, 0.16);
    spark.emit([tx, ty, 0.1], { n: 12, colors: ['#ffd76a', '#ff9b3d', '#fff2c0'], power: 1.6, up: 1.5, life: 0.35 });
    for (let k = 0; k < 6; k++) puff({ x: tx, y: ty, vx: Math.cos(a) * (2.4 - k * 0.3) + (Math.random() - 0.5) * 0.5, vy: Math.sin(a) * (2.2 - k * 0.3) + 0.2, s: 0.22, grow: 0.9, life: 0.9 + k * 0.1, from: k < 2 ? '#ffcf8a' : '#e9e0d2', to: '#a59c90', dark: 0.75, drag: 3 });
    // Otganda tagidan chang koʻtariladi
    for (const k of [-1, 1]) puff({ x: x + k * 0.8, y: y + 0.08, z: 0.5, vx: k * 1.2, vy: 0.25, s: 0.3, grow: 0.9, life: 0.9, from: '#d2b48a', dark: 0.5, drag: 2.6 });
    const c = cellOf(i);
    if (c) Object.assign(c, { shake: 0.6, hot: 0.55 });
  };
  w.boom = (px, py, r) => {
    const [x, y, k] = [X(px), Y(py), r / 20];
    bang(x, y + 0.2, 8 * k, 0.5);
    bang(x, y + 0.2, 4 * k, 0.75);
    spark.emit([x, y + 0.2, 0.2], { n: 34, colors: ['#ffe28a', '#ff9b3d', '#ff6a2b', '#fff6d8'], power: 4.2 * k, up: 5.5 * Math.sqrt(k), life: 0.8, wide: 0.3 });
    for (let q = 0; q < 9; q++) {
      const a = Math.random() * Math.PI;
      const v = (0.5 + Math.random() * 1.7) * k;
      puff({ x: x + Math.cos(a) * 0.15, y: y + 0.15, z: 0.15 + Math.random() * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 1.5 + 0.6, s: 0.9 * k, grow: 1.9 * k, life: 1 + Math.random() * 0.8, from: '#5d4c3c', to: '#7d7164', dark: 0.95, drag: 2.4 });
    }
    // Olov shari tutunning ustida chiqadi
    for (let q = 0; q < 8; q++) puff({ x: x + (Math.random() - 0.5) * 0.7 * k, y: y + 0.1 + Math.random() * 0.5 * k, z: 0.7, vx: (Math.random() - 0.5) * 2 * k, vy: 0.6 + Math.random() * 1.6 * k, s: 0.75 * k, grow: 1.3 * k, life: 0.55 + Math.random() * 0.45, from: q % 2 ? '#fff0a0' : '#ffa02e', to: '#e8701c', dark: 1, drag: 2 });
    for (const q of [-1, 1]) puff({ x: x + q * 0.4 * k, y: y + 0.1, z: 0.5, vx: q * 2.1 * k, vy: 0.3, s: 0.5 * k, grow: 1.3 * k, life: 1.1, from: '#c0a27c', dark: 0.6, drag: 2.2 });
    for (let q = 0; q < 16 + 10 * k; q++) {
      if (lumps.length > 58) lumps.shift();
      const a = Math.random() * 6.28;
      lumps.push({ x, y: y + 0.1, z: 0.2, vx: Math.cos(a) * (1 + Math.random() * 2.6) * k, vz: Math.sin(a) * 1.6, vy: (3 + Math.random() * 4.4) * Math.sqrt(k), s: 0.5 + Math.random() * 1.1, t: 0, a });
    }
    spots.push([px, r]);
    if (!still) jar = Math.max(jar, 0.24 * k);
  };
  w.hurt = (i, dead) => {
    const [t, c] = [tanks[i], cellOf(i)];
    Object.assign(t, { jolt: 1, duck: 1.3 });
    if (c) Object.assign(c, { shake: 1, hot: 1 });
    c?.me.mood(dead ? 'xafa' : 'dod');
  };

  // ---------- Kadr ----------
  let jar = 0;
  let last = 0;
  let sway = 0;
  const look = [0, 0, 0];
  // view: { x, y, k } - ekranda koʻrinadigan qism (hisob birligida). Flat canvas ham shu bilan hisoblaydi.
  w.show = ({ land: soilNow, tanks: list, shells: fly, view, turn, wind, end, now }) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const t = now / 1000;
    if (now0 !== soilNow) {
      if (!base) {
        base = soilNow.slice();
        wave = base.map((_, k) => {
          let sum = 0;
          for (let q = -16; q <= 16; q++) sum += base[clip(k + q, 0, N - 1)];
          return sum / 33;
        });
      } else if (now0) for (let k = 0; k < cols; k++) {
        const gone = now0[land(k)] - soilNow[land(k)];
        const near = spots.reduce((s, [x, r]) => Math.max(s, 1 - Math.abs((k - EDGE) * STEP - x) / (r * 1.25)), 0);
        burn[k] = Math.max(burn[k], gone > 0.4 ? 0.95 : 0, near > 0 ? Math.min(0.9, near * 3) : 0);
      }
      spots.length = 0;
      now0 = soilNow;
      plough();
    }
    const target = fly.length ? fly[fly.length - 1] : null;
    tanks.forEach((m, i) => {
      const q = list[i];
      const x = X(q.x);
      const floorY = Y(level(soilNow, q.x));
      m.box.visible = true;
      if (m.y === null) m.y = floorY;
      // Yurish: zanjir aylanadi, tumshugʻi tezlanganda koʻtariladi, tormozda choʻkadi, orqasidan chang va tutun chiqadi.
      const step = m.was === null || Math.abs(x - m.was) > 1.2 ? 0 : x - m.was;
      m.was = x;
      const v = m.v + (step / dt - m.v) * (1 - Math.exp(-dt * 12));
      m.nod += (clip((v - m.v) / dt, -4, 4) * 0.03 - m.nod) * (1 - Math.exp(-dt * 7));
      m.v = Math.abs(v) < 0.004 ? 0 : v;
      if (step) {
        m.gone += (step * Math.cos(m.face ?? 0)) / Math.abs(Math.cos(0.3)) / BIG;
        rail(m);
        m.dust += Math.abs(step);
        m.rut = true;
        const at = Math.round(q.x / STEP) + EDGE;
        for (let k = at - 7; k <= at + 7; k++) if (rut[k] !== undefined) rut[k] = Math.min(1, rut[k] + 0.12);
        if (m.dust > 0.13 && !still) {
          m.dust = 0;
          const back = -Math.sign(step);
          puff({ x: x + back * (0.75 + Math.random() * 0.2), y: floorY + 0.06, z: Math.random() * 0.9 - 0.1, vx: back * 0.5, vy: 0.3 + Math.random() * 0.3, s: 0.24, grow: 0.95, life: 0.9 + Math.random() * 0.5, from: '#d6b88c', to: '#c7ae8a', dark: 0.5, drag: 1.8 });
          const rear = Math.cos(m.face ?? 0) > 0 ? -1 : 1;
          if (Math.random() < 0.55) puff({ x: x + rear * 1.05, y: m.y + 0.45, z: -0.2, vx: rear * 0.5 + wind * 0.02, vy: 0.55, s: 0.13, grow: 0.5, life: 0.8, from: '#4a4440', to: '#77706a', dark: 0.5 });
          if (Math.random() < 0.35 && lumps.length < 50) lumps.push({ x: x + back * 0.8, y: floorY + 0.1, z: 0.35, vx: back * (0.6 + Math.random()), vz: 0.3, vy: 1 + Math.random() * 1.3, s: 0.35 + Math.random() * 0.4, t: 0, a: Math.random() * 6 });
        }
        const c = cellOf(i);
        if (c) c.shake = Math.max(c.shake, 0.16);
      } else if (m.rut && !m.v) {
        m.rut = false;
        plough(); // iz faqat toʻxtaganda chiziladi: yurish silliq qolsin
      }
      if (step && m.y - floorY < 0.35) {
        m.y = floorY;
        m.vy = 0;
      }
      // Tagidagi yer oʻyilsa, tank tushib ketadi va silkinadi.
      if (m.y > floorY + 0.002) {
        m.vy -= 14 * dt;
        m.y = Math.max(floorY, m.y + m.vy * dt);
        if (m.y === floorY) {
          if (m.vy < -1.5) {
            m.jolt = Math.max(m.jolt, 0.5);
            for (const k of [-1, 1]) puff({ x: x + k * 0.8, y: floorY + 0.08, z: 0.4, vx: k * 0.9, s: 0.3, grow: 0.8, life: 0.8, from: '#b79a74', dark: 0.5 });
          }
          m.vy = 0;
        }
      } else m.y = floorY;
      const slope = clip(Math.atan2(level(soilNow, q.x + 11) - level(soilNow, q.x - 11), 22), -0.8, 0.8);
      m.tilt = (m.tilt ?? slope) + (slope - (m.tilt ?? slope)) * (1 - Math.exp(-dt * 9));
      const right = q.angle <= 90;
      const yaw = right ? 0 : -Math.PI;
      if (m.yaw === null) {
        m.yaw = yaw;
        m.face = right ? -0.3 : Math.PI + 0.3;
      }
      m.yaw += (yaw - m.yaw) * (1 - Math.exp(-dt * 10));
      m.aim = (q.angle * Math.PI) / 180;
      const lift = right ? m.aim : Math.PI - m.aim;
      m.lift = (m.lift ?? lift) + (lift - (m.lift ?? lift)) * (1 - Math.exp(-dt * 16));
      m.kick *= Math.exp(-dt * 5);
      m.jolt *= Math.exp(-dt * 4);
      const shiver = m.jolt * Math.sin(t * 46) * 0.05;
      const way = right ? 1 : -1;
      const hum = m.dead ? 0 : Math.sin(t * 34 + i) * 0.0022; // motor titrashi
      const bump = Math.min(1, Math.abs(m.v)) * (Math.sin(x * 11 + i) * 0.012 + Math.sin(x * 23) * 0.007);
      m.box.position.set(x - Math.cos(m.aim) * m.kick * 0.09, m.y - 0.05 + hum + bump + Math.abs(shiver), 0);
      m.box.rotation.z = m.tilt + m.nod + bump * 1.2 + shiver + Math.cos(m.aim) * m.kick * 0.09;
      m.hull.rotation.y = m.face;
      m.top.rotation.y = m.yaw + (m.dead ? 0.5 : 0);
      m.gun.rotation.z = m.dead ? -0.16 : m.lift - way * m.box.rotation.z;
      m.gun.position.set(0, 0.4, 0);
      m.gun.children[0].position.x = -m.kick * 0.2;
      // Bayroqcha shamolga qarab hilpiraydi.
      const p = m.flag.geometry.attributes.position;
      const power = 0.25 + Math.abs(wind) / 40;
      for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(t * (6 + Math.abs(wind) * 0.3) - p.getX(k) * 16 + i) * p.getX(k) * 0.28);
      p.needsUpdate = true;
      const blow = wind >= 0 ? 0 : Math.PI;
      m.flag.rotation.set(0, blow - m.top.rotation.y, 0);
      m.flag.rotation.z = -(1 - Math.min(1, power * 1.6)) * 0.9;
      if (q.dead && !m.dead) {
        m.dead = true;
        m.look.color.set('#39332f');
        m.look.roughness = 1;
        m.hull.children[5].visible = false;
        m.lid.rotation.z = 0;
        m.lid.position.set(-0.1, 0.535, 0.05);
        m.flag.visible = false;
        if (now0 && m.seen) {
          bang(x, m.y + 0.5, 5, 0.4);
          spark.emit([x, m.y + 0.6, 0.2], { n: 26, colors: ['#ffe28a', '#ff7a2b'], power: 2.6, up: 6, life: 1 });
        }
      }
      m.seen = true;
      // Komandir: qaraydi, otayotganda qoʻlini tushiradi, oʻq yaqinlashsa yashirinadi, quvonsa qoʻl koʻtaradi.
      const { man } = m;
      man.visible = !m.dead;
      const close = target && turn !== i && Math.hypot(target[0] - q.x, target[1] - level(soilNow, q.x)) < 60;
      m.duck = close ? 0.35 : Math.max(0, m.duck - dt);
      m.cheer = Math.max(0, m.cheer - dt);
      const dip = m.duck > 0 ? -0.15 : Math.sin(t * 1.5 + i) * 0.004;
      man.position.y += (0.5 + dip - man.position.y) * (1 - Math.exp(-dt * 12));
      man.rotation.y = -m.top.rotation.y + (right ? -0.35 : Math.PI + 0.35) + Math.sin(t * 0.7 + i * 2) * 0.35;
      man.arms.forEach((arm, k) => {
        const up = m.cheer ? 2.7 + Math.sin(t * 11 + k) * 0.25 : turn === i && k ? 1.5 : 0.5;
        arm.rotation.z += (up - arm.rotation.z) * (1 - Math.exp(-dt * 9));
        arm.rotation.x = (k ? -1 : 1) * (m.cheer ? 0.35 : 0.1);
      });
      if (still) return;
      if (m.dead && t > m.next) {
        // Yonayotgan tank: qora tutun va alanga
        m.next = t + 0.13;
        puff({ x: x + (Math.random() - 0.5) * 0.25, y: m.y + 0.62, z: -0.05, vx: wind / 40 + (Math.random() - 0.5) * 0.2, vy: 1 + Math.random() * 0.4, s: 0.26, grow: 0.75, life: 1.9, from: Math.random() < 0.35 ? '#ff8b2e' : '#2f2a27', to: '#4b4541', dark: 0.75, drag: 0.4 });
        if (Math.random() < 0.3) spark.emit([x, m.y + 0.5, 0.1], { n: 1, colors: ['#ffb14a'], power: 0.5, up: 2, life: 0.8 });
      } else if (!m.dead && t > m.next) {
        // Motor tutuni
        m.next = t + 0.5 + Math.random() * 0.3;
        puff({ x: x - Math.cos(m.face) * 1.06, y: m.y + 0.4, z: -0.1, vx: -Math.cos(m.face) * 0.35 + wind / 50, vy: 0.35, s: 0.08, grow: 0.3, life: 1, from: '#8a857e', dark: 0.35 });
      }
    });
    shells.forEach((m, k) => {
      const s = fly[k];
      m.visible = Boolean(s);
      if (!s) {
        m.old = null;
        return;
      }
      const [x, y] = [X(s[0]), Y(s[1])];
      if (m.old) {
        m.rotation.z = Math.atan2(y - m.old[1], x - m.old[0]);
        if (!still) puff({ x: m.old[0], y: m.old[1], z: -0.05, vx: 0, vy: 0.08, s: 0.1, grow: 0.28, life: 0.75, from: '#f1e6d6', to: '#a8a097', dark: 0.55 });
      }
      m.old = [x, y];
      m.position.set(x, y, 0);
    });
    // Zarralar
    for (const p of pool) {
      p.t += dt;
      const k = p.t / p.life;
      p.m.visible = k < 1 && p.life > 0;
      if (!p.m.visible) continue;
      const slow = Math.exp(-dt * p.drag);
      [p.vx, p.vy, p.vz] = [p.vx * slow + (wind / 60) * dt, p.vy * slow + 0.1 * dt, p.vz * slow];
      [p.x, p.y, p.z] = [p.x + p.vx * dt, p.y + p.vy * dt, p.z + p.vz * dt];
      p.m.position.set(p.x, p.y, p.z);
      p.m.rotation.z = p.spin + p.t * 0.5;
      p.m.scale.setScalar(p.s + p.grow * Math.sqrt(k));
      p.m.material.color.copy(p.from).lerp(p.to, clip(k * 1.8));
      p.m.material.opacity = clip(p.dark * 1.5 * (1 - k)) * clip(p.t * 20);
    }
    for (const f of flash) {
      f.t += dt;
      const k = f.t / f.life;
      f.m.visible = k < 1;
      if (k >= 1) continue;
      f.m.scale.setScalar(f.size * (0.6 + k * 0.7));
      f.m.material.opacity = (1 - k) ** 1.5;
    }
    for (let k = lumps.length - 1; k >= 0; k--) {
      const q = lumps[k];
      q.t += dt;
      q.vy -= 11 * dt;
      [q.x, q.y, q.z] = [q.x + q.vx * dt, q.y + q.vy * dt, q.z + q.vz * dt];
      if (q.t > 1.8 || (q.vy < 0 && q.y < spotY(q.x, q.z)[0])) lumps.splice(k, 1);
    }
    lumps.forEach((q, k) => {
      dummy.position.set(q.x, q.y, q.z);
      dummy.rotation.set(q.t * 9, q.a, q.t * 7);
      dummy.scale.setScalar(q.s);
      dummy.updateMatrix();
      clods.setMatrixAt(k, dummy.matrix);
    });
    clods.count = lumps.length;
    clods.instanceMatrix.needsUpdate = true;
    spark.step(now);
    if (!still) {
      drift.forEach((q, k) => {
        q.x += (wind / 9) * q.s * dt;
        const half = wide * 0.62;
        if (q.x > half) q.x -= half * 2;
        if (q.x < -half) q.x += half * 2;
        dummy.position.set(q.x, q.y + Math.sin(t * 1.3 * q.s + k) * 0.3, q.z);
        dummy.rotation.set(t * 2 * q.s + k, t * 1.4 + k, 0);
        dummy.scale.setScalar(Math.min(1, Math.abs(wind) / 8) * q.s + 0.0001);
        dummy.updateMatrix();
        leaves.setMatrixAt(k, dummy.matrix);
      });
      leaves.instanceMatrix.needsUpdate = true;
      sway = Math.sin(t * 0.32) * 0.9;
    }
    jar *= Math.exp(-dt * 5);
    // Koʻz joyi oʻzgarsa ham z = 0 dagi nuqtalar oʻrnida qoladi, faqat orqa va old hajmli siljiydi.
    const [cx, cy] = [X(view.x) + Math.sin(t * 61) * jar, Y(view.y) + Math.cos(t * 53) * jar];
    const [hw, hh] = [wide / 2 / view.k, TALL / U / 2 / view.k];
    camera.position.set(sway, UP, FAR);
    camera.rotation.set(0, 0, 0);
    const f = 2 / FAR;
    camera.projectionMatrix.makePerspective((cx - hw - sway) * f, (cx + hw - sway) * f, (cy + hh - UP) * f, (cy - hh - UP) * f, 2, 140);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    w.jar = [(-(cx - X(view.x)) * U), (cy - Y(view.y)) * U];

    for (const c of cells) {
      const q = list[c.i];
      const dead = q.dead;
      c.hot *= Math.exp(-dt * 3.4);
      c.shake *= Math.exp(-dt * 4);
      // Raqiblar tomonga (yoki uchayotgan oʻqqa) qaraydi, navbati boʻlmasa goh sizga qarab qoʻyadi.
      const foe = turn === c.i || turn === null ? list.find((s, k) => k !== c.i && !s.dead) : list[turn];
      const side = foe ? Math.sign(foe.x - q.x) : 1;
      if (target) [look[0], look[1], look[2]] = [clip((target[0] - q.x) / 60, -2, 2), c.desk + 0.5 + clip((target[1] - 90) / 110, -0.2, 1.4), 1.3];
      else if (Math.sin(t * 0.55 + c.i * 2.1) > 0.35) [look[0], look[1], look[2]] = [0, c.desk + 0.45, 3];
      else [look[0], look[1], look[2]] = [side * 1.5, c.desk + 0.35, 1.5];
      if (end && !still && now > c.idle) {
        c.idle = now + 2600 + c.slot * 300;
        c.me.mood(end[c.i] === 'first' ? 'shod' : end[c.i] === 'loser' ? 'xafa' : 'bosh');
      } else if (!end && turn === c.i && !target && !still && now > c.idle && c.me.act() === undefined) {
        c.idle = now + 5200;
        c.me.mood('korsat', [side * 3, c.desk + 0.9, 1.6]);
      }
      c.me.step(now, dt, { pose: dead ? 'xafa' : turn === c.i && !target ? 'oyla' : '', look });
      c.key.intensity = dead ? 0.8 : 2.3 + c.hot * 2;
      c.air.intensity = dead ? 0.4 : 0.75;
      c.fire.material.opacity = clip(c.hot * 1.1 - 0.12) * (0.75 + Math.sin(t * 40) * 0.25);
      const smoky = dead ? 0.62 : clip(c.hot * 1.4) * 0.6;
      c.fume.forEach((m, k) => {
        const s = (t * 0.42 + m.at) % 1;
        m.visible = smoky > 0.02;
        m.position.set(-0.5 + k * 0.34 + Math.sin(t + k * 2) * 0.08, c.desk - 0.1 + s * 1.1, k % 2 ? -0.5 : 0.42);
        m.scale.setScalar(0.5 + s * 0.7);
        m.rotation.z = k + t * 0.3;
        m.material.opacity = smoky * Math.sin(Math.PI * s) * (k % 2 ? 1 : 0.6);
      });
      const j = still ? 0 : c.shake * 0.05;
      c.eye.position.set(Math.sin(t * 0.4 + c.slot) * 0.06 + Math.sin(t * 57) * j, c.desk + 0.5 + Math.cos(t * 49) * j, 2.12);
      c.eye.lookAt(Math.sin(t * 53) * j, c.desk + 0.33, 0);
    }
  };
  w.sized = () => {};
  // Pastda jang maydoni, tepada komandirlar qatori. Hammasi bitta canvasda.
  w.draw = (x, y) => {
    w.resize(x, y);
    const strip = Math.round((x / W) * CREW);
    const field = y - strip;
    out.setScissorTest(true);
    out.setViewport(0, 0, x, field);
    out.setScissor(0, 0, x, field);
    camera.updateMatrixWorld();
    out.render(scene, camera);
    const each = x / cells.length;
    cells.forEach((c, k) => {
      const [l, r] = [Math.round(k * each), Math.round((k + 1) * each)];
      out.setViewport(l, field, r - l, strip);
      out.setScissor(l, field, r - l, strip);
      c.eye.aspect = (r - l) / strip;
      c.eye.fov = c.eye.aspect < 1 ? 28 + (1 - c.eye.aspect) * 14 : 28;
      c.eye.updateProjectionMatrix();
      out.render(c.s, c.eye);
    });
    out.setScissorTest(false);
  };
}
