// "Mashina poygasi" sahnasi: trassa, uning atrofi va poyga mashinalari.
// O'yin hisobi bu yerda yo'q: faqat berilgan joylar chiziladi.
import { paint, mesh, weld, picture, still } from './hajm.js';
import { halo, sparks, soft } from './muhit.js';
import { tiles, glowing, sky, painted, domed, cypress } from './sahna.js';

const HALF = 4.4; // yo'l enining yarmi
const [STEP, N, FAR] = [3, 80, 232]; // yo'l bo'lagi, ularning soni, ko'rinadigan masofa

// Poyga mashinasi. Bir xil bo'yoqli qismlar bitta shaklga yig'iladi: olti mashina ham telefonni sekinlatmaydi.
function motor(w, [light, dark], number) {
  const { T } = w;
  const g = new T.Group();
  const looks = {
    body: paint(T, light, 0.12, { metalness: 0.35, envMapIntensity: 2, emissive: light, emissiveIntensity: 0.12 }),
    side: paint(T, dark, 0.2, { metalness: 0.3, envMapIntensity: 1.6 }),
    deep: paint(T, '#12131f', 0.3, { metalness: 0.3 }),
    glass: paint(T, '#0a1024', 0.04, { metalness: 0.6, envMapIntensity: 2.4 }),
    white: paint(T, '#ffffff', 0.35, { emissive: '#ffffff', emissiveIntensity: 0.25 }),
    red: glowing(T, '#ff2a52'),
    lamp: glowing(T, '#eafcff'),
    steel: paint(T, '#cfd6e6', 0.15, { metalness: 0.8 }),
  };
  const parts = Object.fromEntries(Object.keys(looks).map((k) => [k, []]));
  const box = (look, a, b, c, r, at) => parts[look].push([new T.RoundedBoxGeometry(a, b, c, 2, r), at]);
  // Yon ko'rinishi chizib cho'ziladi: old tomoni -z.
  const side = (look, wide, draw, bevel = 0.09) => {
    const s = new T.Shape();
    draw(s);
    parts[look].push([new T.ExtrudeGeometry(s, { depth: wide - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 9 }).rotateY(-Math.PI / 2).translate(wide / 2 - bevel, 0, 0)]);
  };
  side('body', 1.98, (s) => {
    s.moveTo(-2.12, 0.3);
    s.bezierCurveTo(-2.2, 0.46, -1.75, 0.62, -0.95, 0.72);
    s.lineTo(1.2, 0.86);
    s.bezierCurveTo(1.75, 0.92, 2.05, 0.9, 2.1, 0.78);
    s.lineTo(2.02, 0.34);
    s.lineTo(-2.12, 0.3);
  });
  side('glass', 1.52, (s) => {
    s.moveTo(-0.95, 0.7);
    s.bezierCurveTo(-0.45, 1.02, -0.2, 1.2, 0.3, 1.2);
    s.bezierCurveTo(0.9, 1.2, 1.3, 1.0, 1.75, 0.84);
    s.lineTo(-0.95, 0.7);
  }, 0.12);
  side('body', 1.12, (s) => {
    s.moveTo(-0.12, 1.2);
    s.bezierCurveTo(0.3, 1.32, 0.7, 1.28, 1.0, 1.17);
    s.lineTo(-0.12, 1.2);
  }, 0.05);
  box('deep', 2.08, 0.16, 4.1, 0.07, [0, 0.27, 0]);
  box('deep', 1.5, 0.2, 0.14, 0.05, [0, 0.4, 2.1]);
  box('body', 2.05, 0.06, 0.42, 0.025, [0, 1.3, 1.95]);
  box('red', 1.74, 0.08, 0.06, 0.02, [0, 0.7, 2.17]);
  box('white', 0.3, 0.02, 1.5, 0.01, [0, 0.735, -1.2]);
  box('white', 0.3, 0.02, 0.8, 0.01, [0, 1.335, 0.42]);
  for (const x of [-0.36, 0, 0.36]) box('deep', 0.05, 0.22, 0.3, 0.02, [x, 0.36, 2.2]); // orqa diffuzor
  for (const k of [-1, 1]) {
    box('deep', 0.06, 0.42, 0.2, 0.02, [k * 0.62, 1.08, 1.93]);
    box('side', 0.05, 0.3, 0.5, 0.02, [k * 1.02, 1.28, 1.95]);
    box('side', 0.12, 0.14, 2.1, 0.05, [k * 1.02, 0.36, 0]);
    box('lamp', 0.44, 0.08, 0.1, 0.03, [k * 0.7, 0.53, -2.12]);
    box('body', 0.22, 0.12, 0.16, 0.04, [k * 0.98, 0.92, -0.45]); // oynacha
    parts.steel.push([new T.CylinderGeometry(0.11, 0.11, 0.12, 14).rotateX(Math.PI / 2), [k * 0.5, 0.42, 2.2]]);
  }
  const shell = new T.Group();
  for (const [k, list] of Object.entries(parts)) shell.add(mesh(T, weld(T, list), looks[k], [0, 0, 0], k === 'body' || k === 'deep'));
  const plate = picture(T, 128, 64, (c) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = dark;
    c.font = '900 56px Nunito, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(number, 64, 35);
  });
  shell.add(mesh(T, new T.PlaneGeometry(0.62, 0.3), new T.MeshBasicMaterial({ map: plate }), [0, 0.55, 2.2], false));
  shell.add(halo(w, '#ff2350', [2.4, 0.9], [0, 0.72, 2.3], 0.42));
  g.beams = [halo(w, light, [5.2, 7.6], [0, 0.04, 0], 0.7, true), halo(w, '#dff6ff', [3.4, 13], [0, 0.05, -9.5], 0.32, true)];
  g.add(shell, ...g.beams);
  const [tyres, discs] = [[], []];
  for (const x of [-0.92, 0.92]) for (const z of [-1.3, 1.28]) {
    tyres.push([new T.CylinderGeometry(0.42, 0.42, 0.42, 20).rotateZ(Math.PI / 2), [x, 0.4, z]]);
    discs.push([x, z]);
  }
  g.add(mesh(T, weld(T, tyres), paint(T, '#17171d', 0.85)));
  // Disklar o'qi bir xil: old va orqa juftlik alohida aylanadi.
  g.wheels = [-1.3, 1.28].map((z) => {
    const m = mesh(T, weld(T, discs.filter((d) => d[1] === z).map(([x]) => [new T.CylinderGeometry(0.27, 0.27, 0.44, 5).rotateZ(Math.PI / 2), [x, 0, 0]])), looks.steel, [0, 0.4, z], false);
    g.add(m);
    return m;
  });
  g.fire = new T.Group();
  g.fire.position.set(0, 0.42, 2.15);
  const cone = (r, long) => weld(T, [-0.5, 0.5].map((x) => [new T.ConeGeometry(r, long, 12).rotateX(Math.PI / 2).translate(0, 0, long / 2), [x, 0, 0]]));
  g.fire.add(mesh(T, cone(0.2, 1.5), glowing(T, '#ff7a1f', { transparent: true, opacity: 0.85 }), [0, 0, 0], false), mesh(T, cone(0.1, 0.9), glowing(T, '#fff3b0'), [0, 0, 0], false));
  g.add(g.fire);
  g.shell = shell;
  return g;
}

// ---------- Uch xil joy ----------
// Uzoqdagi manzaralar. c - 2048 x 512 rasm, pasti ufq.
const ridge = (c, tone, base, high, step, seed, cap) => {
  const top = (k) => 512 - base - high * (0.35 + 0.65 * Math.abs(Math.sin(k * 1.7 + seed) * Math.cos(k * 0.9 + seed * 2)));
  const n = Math.round(2048 / step);
  step = 2048 / n;
  c.fillStyle = tone;
  c.beginPath();
  c.moveTo(0, 512);
  for (let k = 0; k <= n; k++) c.lineTo(k * step, top(k % n));
  c.lineTo(2048, 512);
  c.fill();
  if (!cap) return;
  c.fillStyle = cap;
  for (let k = 1; k < n; k++) {
    const y = top(k);
    if (y > top(k - 1) || y > top((k + 1) % n)) continue;
    const part = (q) => [k * step + q * step * 0.42, y + (top((k + q + n) % n) - y) * 0.42];
    c.beginPath();
    c.moveTo(k * step, y - 1);
    c.lineTo(...part(1));
    c.lineTo(k * step + step * 0.16, y + 26);
    c.lineTo(k * step, y + 44);
    c.lineTo(k * step - step * 0.18, y + 24);
    c.lineTo(...part(-1));
    c.fill();
  }
};
const dome = (c, x, r, wall, top) => {
  c.fillStyle = top;
  c.beginPath();
  c.arc(x, 512 - r * 2.2, r, Math.PI, 0);
  c.fill();
  c.fillStyle = wall;
  c.fillRect(x - r * 1.15, 512 - r * 2.2, r * 2.3, r * 2.2);
};
const LOOKS = [
  { // tungi shahar
    name: 'TUNGI SHAHAR', sky: ['#05061f', '#3a1480', '#ff4fa3'], fog: '#5a1f7c', sun: ['#d5d2ff', 1.9], sun2: ['#ffb7e6', '#fff0f8'], far: '#151238', ground: ['#17143c', '#1b1846'],
    road: ['#23233f', '#282848'], kerb: ['#38e8ff', '#ff1f8a'], arch: '#ff3fb0', dust: ['#8f86c9', '#5d5790'], streak: ['#7fe9ff', '#ff8fd0'], night: 1,
    town(c) {
      for (const [tone, low, high, lamp] of [['#3d1b72', 170, 210, 0.35], ['#1a0d42', 60, 190, 0.9]]) {
        let x = 0;
        for (let k = 0; x < 2048; k++) {
          const a = 46 + ((k * 37) % 5) * 15;
          const h = low + ((k * 61) % 11) / 10 * high;
          c.fillStyle = tone;
          c.fillRect(x, 512 - h, a, h);
          if (k % 4 === 1) c.fillRect(x + a / 2 - 2, 512 - h - 34, 4, 34);
          for (let y = 512 - h + 12; y < 506; y += 15) for (let q = 7; q < a - 8; q += 13) {
            if ((k * 7 + Math.round(y) * 3 + q * 5) % 7 > 2) continue;
            c.globalAlpha = lamp;
            c.fillStyle = ['#ffd98a', '#7fe6ff', '#ff9ad5'][(k + q) % 3];
            c.fillRect(x + q, y, 6, 7);
            c.globalAlpha = 1;
          }
          x += a + 3;
        }
      }
      // Teleminora
      c.fillStyle = '#12093a';
      c.beginPath();
      for (const p of [[985, 512], [1016, 250], [1019, 40], [1023, 40], [1026, 250], [1057, 512]]) c.lineTo(...p);
      c.fill();
      c.fillRect(1001, 262, 40, 24);
      c.fillStyle = '#ff5f8f';
      for (const y of [60, 130, 200]) c.fillRect(1016, y, 10, 7);
      for (const x of [420, 1500]) dome(c, x, 52, '#12093a', '#0e6f9a');
    },
    trees: (T) => [0, 1].map((k) => painted(T, cypress(T, k), 1.35, '#3a2340', k ? '#1d7a86' : '#2a9c8a')),
  },
  { // sahro
    name: 'SAHRO', sky: ['#2f6fd0', '#ffb36b', '#ffe3a1'], fog: '#f2b87c', sun: ['#ffe2b0', 3], sun2: ['#ffd27a', '#fff6d8'], far: '#d99a55', ground: ['#dca45c', '#e2ad67'],
    road: ['#5d5552', '#665d59'], kerb: ['#ffffff', '#e2382f'], arch: '#ffb01f', dust: ['#d9a765', '#a87f4b'], streak: ['#fff0cf', '#ffd79a'],
    town(c) {
      ridge(c, '#d98f63', 120, 150, 128, 1);
      ridge(c, '#b9683f', 50, 150, 64, 4);
      for (const [x, r] of [[300, 46], [420, 30], [1240, 54], [1370, 34], [1130, 34]]) dome(c, x, r, '#e8c58c', '#18a3bd');
      for (const x of [230, 1050, 1450]) {
        c.fillStyle = '#e8c58c';
        c.fillRect(x - 9, 300, 18, 212);
        c.fillStyle = '#18a3bd';
        c.fillRect(x - 12, 292, 24, 14);
      }
      ridge(c, '#e0a45f', 10, 60, 256, 2);
    },
    trees(T) {
      const palm = [[new T.CylinderGeometry(0.13, 0.24, 4.9, 8), [0, 2.45, 0]]];
      for (let k = 0; k < 6; k++) palm.push([new T.BoxGeometry(2.3, 0.07, 0.5).translate(1.05, 0, 0).rotateZ(-0.42).rotateY(k * 1.047), [0, 4.9, 0]]);
      const rock = [[new T.SphereGeometry(1.5, 6, 4).scale(1.3, 0.8, 1), [0, 0.5, 0]], [new T.SphereGeometry(0.9, 5, 4), [1.7, 0.3, 0.6]]];
      return [painted(T, weld(T, palm), 4.0, '#8a5a30', '#3f9a4a'), painted(T, weld(T, rock), 0.7, '#a9663a', '#d08a50')];
    },
  },
  { // qorli tog'
    name: 'QORLI TOGʻ', sky: ['#1e63c8', '#7fc1f5', '#e4f4ff'], fog: '#cfe6f7', sun: ['#fff6e6', 2.6], sun2: ['#fff3c4', '#ffffff'], far: '#dcebf6', ground: ['#e6f1fa', '#f2f8fd'],
    road: ['#46505f', '#4e5969'], kerb: ['#ffffff', '#1d6fe0'], arch: '#2f8dff', dust: ['#ffffff', '#cfe2f2'], streak: ['#ffffff', '#d7efff'],
    town(c) {
      ridge(c, '#7fa3cc', 150, 290, 170, 3, '#f4faff');
      ridge(c, '#4f76a6', 60, 230, 120, 6, '#ffffff');
      ridge(c, '#2c5a63', 18, 60, 26, 2);
    },
    trees: (T) => [0, 1].map((k) => painted(T, cypress(T, k), k ? 3.3 : 4.3, '#1f5f50', '#f4fbff')),
  },
];

export function race(w, sim, colors) {
  const { T, scene, camera } = w;
  const ground = mesh(T, new T.PlaneGeometry(900, 520).rotateX(-Math.PI / 2), paint(T, '#fff', 1), [0, -7, -170], false);
  const wall = new T.Mesh(new T.CylinderGeometry(262, 262, 92, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76), new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, side: T.BackSide, fog: false, toneMapped: false }));
  wall.position.set(0, 41, 0);
  const glow = halo(w, '#fff', 92, [-46, 62, -250], 0.6);
  const disc = mesh(T, new T.CircleGeometry(14, 40), new T.MeshBasicMaterial({ fog: false, toneMapped: false }), [-46, 62, -248], false);
  scene.add(ground, wall, glow, disc);

  // Lentalar har kadrda egilish va balandlikka qarab qayta teriladi: yo'l va uning ikki yon yeri.
  const ribbon = (bands, look) => {
    const count = N * bands * 6;
    const [pos, col] = [new Float32Array(count * 3), new Float32Array(count * 3)];
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.BufferAttribute(pos, 3));
    shape.setAttribute('color', new T.BufferAttribute(col, 3));
    shape.setAttribute('normal', new T.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, k) => (k % 3 === 1 ? 1 : 0)), 3));
    const m = mesh(T, shape, look, [0, 0, 0], false);
    m.frustumCulled = false;
    scene.add(m);
    return { pos, col, shape, i: 0 };
  };
  const way = ribbon(6, paint(T, '#fff', 0.42, { vertexColors: true, envMapIntensity: 1.4 }));
  const land = ribbon(2, paint(T, '#fff', 1, { vertexColors: true, envMapIntensity: 0.6 }));

  const spot = new T.Object3D();
  let high = () => 0; // yo'lning shu joydagi balandligi (mashinamga nisbatan)
  let sets = [];
  const many = (shape, look, size, shade = true) => {
    const m = new T.InstancedMesh(shape, look, size);
    m.castShadow = shade;
    m.frustumCulled = false;
    m.userData.n = 0;
    scene.add(m);
    return m;
  };
  const put = (m, x, y, z, s = 1, turn = 0) => {
    if (m.userData.n >= m.instanceMatrix.count) return;
    spot.position.set(x, y + high(z), z);
    spot.scale.setScalar(s);
    spot.rotation.set(0, turn, 0);
    spot.updateMatrix();
    m.setMatrixAt(m.userData.n++, spot.matrix);
  };
  const tint = () => paint(T, '#fff', 0.85, { vertexColors: true });
  const cones = many(weld(T, [[new T.BoxGeometry(0.95, 0.09, 0.95), [0, 0.045, 0]], [new T.CylinderGeometry(0.07, 0.36, 1.15, 16), [0, 0.63, 0]]]), paint(T, '#ff6a13', 0.4, { emissive: '#ff4a00', emissiveIntensity: 0.55 }), 60);
  const belts = many(new T.CylinderGeometry(0.185, 0.27, 0.28, 16).translate(0, 0.68, 0), paint(T, '#fff', 0.4), 60, false);
  const pools = many(new T.CylinderGeometry(1.25, 1.25, 0.03, 26).scale(1, 1, 0.75), paint(T, '#16233c', 0.05, { metalness: 0.5 }), 20, false);
  const tanks = many(weld(T, [[new T.CylinderGeometry(0.34, 0.34, 0.95, 18), [0, 0, 0]], [new T.SphereGeometry(0.34, 16, 8, 0, 7, 0, 1.571), [0, 0.475, 0]], [new T.CylinderGeometry(0.12, 0.12, 0.3, 10), [0, 0.9, 0]]]), paint(T, '#1391ea', 0.2, { emissive: '#0a5fd0', emissiveIntensity: 0.6 }), 20);
  const halos = many(new T.TorusGeometry(0.72, 0.055, 8, 28), glowing(T, '#6ff3ff'), 20, false);
  const arrows = (color, back) => tiles(T, 128, 128, (c) => {
    c.fillStyle = back;
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = color;
    c.lineWidth = 17;
    for (const y of [30, 72, 114]) {
      c.beginPath();
      c.moveTo(20, y + 14);
      c.lineTo(64, y - 18);
      c.lineTo(108, y + 14);
      c.stroke();
    }
  });
  const boost = arrows('#ffffff', '#00b7ff'); // turbo yo'lak: o'qlar oldinga oqadi
  const pads = many(new T.PlaneGeometry(2.5, 5.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: boost, toneMapped: false }), 14, false);
  const wedge = new T.Shape();
  wedge.moveTo(-2, 0);
  wedge.lineTo(2, 0);
  wedge.lineTo(-2, 0.95);
  const lift = arrows('#1d1547', '#ffc51f');
  const ramps = many(new T.ExtrudeGeometry(wedge, { depth: 2.7, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(1.35, 0, 0), paint(T, '#ff8a1f', 0.5), 14);
  // Tramplin ustidagi o'qlar
  const slope = Math.atan2(0.95, 4);
  const decks = many(new T.PlaneGeometry(2.6, 4.05).rotateX(-Math.PI / 2 + slope).translate(0, 0.49, 0), new T.MeshBasicMaterial({ map: lift, toneMapped: false }), 14, false);
  // Burilish belgilari: tashqi chetda turib, qayoqqa burilishni ko'rsatadi.
  const sign = (q) => picture(T, 128, 128, (c) => {
    c.fillStyle = '#ffd21f';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#14121f';
    c.lineWidth = 24;
    for (const x of [38, 82]) {
      c.beginPath();
      c.moveTo(64 + (x - 64 - 16) * q, 18);
      c.lineTo(64 + (x - 64 + 18) * q, 64);
      c.lineTo(64 + (x - 64 - 16) * q, 110);
      c.stroke();
    }
  });
  const signs = [-1, 1].map((q) => many(new T.BoxGeometry(1.7, 1.7, 0.1).translate(0, 1.5, 0), new T.MeshBasicMaterial({ map: sign(q) }), 24, false));
  const hoops = many(new T.TorusGeometry(6.1, 0.17, 6, 26, Math.PI), glowing(T, '#fff'), 22, false);
  const marks = many(new T.PlaneGeometry(0.3, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0b0b12', transparent: true, opacity: 0.3, depthWrite: false }), 120, false);
  const tracks = [];

  // Tribuna: muxlislar rasmi pog'onalarga yopishtiriladi.
  const fans = picture(T, 512, 128, (c) => {
    c.fillStyle = '#2b2750';
    c.fillRect(0, 0, 512, 128);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 30; x++) {
      const k = (x * 7 + y * 13) % 11;
      c.fillStyle = ['#ff5a6e', '#ffd23f', '#38e8ff', '#7dff9a', '#ffffff', '#ff8fd0'][k % 6];
      c.fillRect(x * 17 + 3, y * 25 + 12 - (k % 3) * 2, 12, 14);
      c.fillStyle = ['#f3c39c', '#d99a6c', '#8a5a3a'][k % 3];
      c.beginPath();
      c.arc(x * 17 + 9, y * 25 + 7 - (k % 3) * 2, 5, 0, 7);
      c.fill();
    }
  });
  const stands = many(new T.PlaneGeometry(26, 6.4).rotateX(-0.75).rotateY(-Math.PI / 2).translate(0, 2.7, 0), new T.MeshBasicMaterial({ map: fans, side: T.DoubleSide }), 8, false);
  const flags = many(weld(T, [[new T.CylinderGeometry(0.05, 0.05, 5, 6), [0, 2.5, 0]], [new T.BoxGeometry(0.06, 1.1, 1.7), [0, 4.4, 0.85]]]), paint(T, '#ff3f6a', 0.5, { emissive: '#ff3f6a', emissiveIntensity: 0.4 }), 20, false);

  // Shu joyga xos daraxt, uy va chiroqlar.
  let world = -1;
  let look = LOOKS[0];
  let tone = {};
  let woods, homes, flats, poles, bulbs, puddles, lamps, town;
  const lit = (base, seed) => picture(T, 128, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 6; x++) {
      const on = (x * 7 + y * 13 + seed * 5 + x * y) % 5;
      c.fillStyle = on < 2 ? ['#ffe09a', '#8fe9ff', '#ffa8dc'][(x + y + seed) % 3] : '#1b1746';
      c.fillRect(x * 21 + 5, y * 18 + 5, 13, 10);
    }
  });
  const glowPic = halo(w, '#ffd08a', 1, [0, 0, 0], 0.55).material;
  const dash = Array.from({ length: 22 }, () => {
    const m = halo(w, '#fff', [0.05, 1], [0, 0, 0], 0, true);
    scene.add(m);
    return m;
  });
  function dress(k) {
    world = k;
    look = LOOKS[k];
    // Kunduzi chiroq va mashina ostidagi yog'du deyarli ko'rinmaydi.
    for (const m of cars) m.beams.forEach((b, q) => (b.material.opacity = look.night ? [0.7, 0.32][q] : [0.16, 0][q]));
    for (const m of sets) {
      scene.remove(m);
      m.geometry.dispose();
      if (m.material !== glowPic) m.material.dispose();
    }
    town?.dispose();
    scene.background?.dispose?.();
    sky(T, scene, look.sky, look.fog, 70, FAR);
    w.sun.color.set(look.sun[0]);
    w.sun.intensity = look.sun[1];
    glow.material.color.set(look.sun2[0]);
    disc.material.color.set(look.sun2[1]);
    ground.material.color.set(look.far);
    town = tiles(T, 2048, 512, look.town);
    town.repeat.set(-2, 1);
    town.wrapT = T.ClampToEdgeWrapping;
    wall.material.map = town;
    wall.material.needsUpdate = true;
    hoops.material.color.set(look.arch);
    dash.forEach((m, q) => m.material.color.set(look.streak[q % 2]));
    const [a, b] = look.road;
    tone = Object.fromEntries(Object.entries({ white: look.kerb[0], red: look.kerb[1], a, b, line: '#ffffff', black: '#101018', g1: look.ground[0], g2: look.ground[1] }).map(([q, v]) => [q, new T.Color(v)]));
    woods = look.trees(T).map((shape) => many(shape, tint(), 46));
    homes = many(k === 2
      ? painted(T, weld(T, [[new T.BoxGeometry(4.6, 2.8, 4.6), [0, 1.4, 0]], [new T.ConeGeometry(4.3, 2.7, 4).rotateY(Math.PI / 4), [0, 4.1, 0]]]), 2.82, '#8a5632', '#f7fcff')
      : domed(T), tint(), 14);
    flats = look.night ? ['#2a2160', '#381a5c', '#1c2a66'].map((base, q) => many(new T.BoxGeometry(6, 14 + q * 5, 6).translate(0, 7 + q * 2.5, 0), new T.MeshBasicMaterial({ map: lit(base, q) }), 26, false)) : [];
    poles = many(weld(T, [[new T.CylinderGeometry(0.07, 0.1, 5.4, 8), [0, 2.7, 0]], [new T.BoxGeometry(1.7, 0.08, 0.12), [-0.8, 5.4, 0]]]), paint(T, '#6a6f9c', 0.4), 46, false);
    bulbs = many(new T.BoxGeometry(0.7, 0.09, 0.24).translate(-1.4, 5.33, 0), glowing(T, '#fff0c4'), 46, false);
    puddles = many(new T.PlaneGeometry(7.5, 8).rotateX(-Math.PI / 2), glowPic, 46, false);
    lamps = many(new T.PlaneGeometry(2.4, 2.4), glowPic, 46, false);
    sets = [...woods, homes, ...flats, poles, bulbs, puddles, lamps];
  }

  const spark = sparks(w, { max: 110, size: 0.5 });
  // Tutun yorug' joyda ham ko'rinsin: qo'shilmaydigan, oddiy yarim shaffof bulut.
  const puffs = many(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ map: soft(T), transparent: true, opacity: 0.6, depthWrite: false }), 40, false);
  const smoke = [];
  const paper = sparks(w, { max: 120, size: 0.26, glow: false });
  let [hot, fin, was, shot] = [0, 0, 0, 0];
  // Aylana boshidagi darvoza. Yozuvi: oddiy aylana, oxirgi aylana, marra.
  const board = (text, back, ink) => new T.MeshBasicMaterial({ map: picture(T, 1024, 160, (c) => {
    c.fillStyle = back;
    c.fillRect(0, 0, 1024, 160);
    for (let k = 0; k < 32; k++) for (const y of [0, 136]) {
      c.fillStyle = (k + (y ? 1 : 0)) % 2 ? '#111' : '#fff';
      c.fillRect(k * 32, y, 32, 24);
    }
    c.fillStyle = ink;
    c.font = '900 98px Nunito, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 512, 84);
  }) });
  const boards = [board('START', '#ffd21f', '#1d1547'), ...Array.from({ length: sim.LAPS - 1 }, (_, k) => (k === sim.LAPS - 2 ? board('OXIRGI AYLANA', '#ff2f6e', '#ffffff') : board(`${k + 2}-AYLANA`, '#19e0ff', '#1d1547'))), board('MARRA', '#3ad17d', '#ffffff')];
  const gate = new T.Group();
  const purple = paint(T, '#5b2370', 0.4);
  for (const k of [-1, 1]) gate.add(mesh(T, new T.CylinderGeometry(0.22, 0.26, 6.4, 14), purple, [k * 5.3, 3.2, 0]));
  const words = mesh(T, new T.BoxGeometry(11, 1.7, 0.3), boards[0], [0, 6, 0]);
  gate.add(words);
  scene.add(gate);
  const cars = colors.map((c, k) => motor(w, c, String(k + 1)));
  scene.add(...cars);

  w.sized = () => camera.updateProjectionMatrix();
  camera.fov = 58;
  let [pan, rush, jolt] = [0, 0, 0];
  const FIRST = 46;
  const WAVE = (2 * Math.PI) / sim.LAP;
  const hill = (z) => Math.sin(z * WAVE * 5) * 2.6 + Math.sin(z * WAVE * 11 + 1) * 0.9;
  // s: { z0, x0, road, passed, foes: [[z, x, belgilar]], me, fire, air (0..1), skid, tow, v, lean, sky, bump, home (marradagi o'rnim yoki 0), now }
  w.show = (s) => {
    const { z0, x0, road, now } = s;
    if (world !== road.world) dress(road.world);
    const eye = z0 - 13; // kamera joyi yo'lda
    const base = Math.floor(eye / STEP) * STEP;
    const mid = [];
    let [off, bent] = [0, 0];
    for (let k = 0; k <= N; k++) {
      mid.push(off * HALF);
      const z = base + k * STEP;
      if (z > z0 - 2) {
        bent += sim.turn(road, z) * 0.021;
        off += bent * STEP * 0.11;
      }
    }
    const zero = hill(z0);
    high = (z) => hill(z0 - z) - zero;
    const center = (z) => {
      const t = Math.max(0, Math.min(N - 0.001, (z - base) / STEP));
      const k = Math.floor(t);
      return mid[k] + (mid[k + 1] - mid[k]) * (t - k);
    };
    const quad = (r, a, b, k, y, color) => {
      const [z1, z2] = [base + k * STEP, base + (k + 1) * STEP];
      const [y1, y2] = [y + hill(z1) - zero, y + hill(z2) - zero];
      const [m1, m2] = [mid[k], mid[k + 1]];
      for (const [x, q, z] of [[m1 + a * HALF, y1, z1], [m1 + b * HALF, y1, z1], [m2 + b * HALF, y2, z2], [m1 + a * HALF, y1, z1], [m2 + b * HALF, y2, z2], [m2 + a * HALF, y2, z2]]) {
        const at = r.i++ * 3;
        r.pos[at] = x;
        r.pos[at + 1] = q;
        r.pos[at + 2] = z0 - z;
        color.toArray(r.col, at);
      }
    };
    way.i = land.i = 0;
    for (let k = 0; k < N; k++) {
      const z1 = base + k * STEP;
      const even = Math.floor(z1 / 9) % 2 === 0;
      const lap = Math.round((z1 + STEP / 2) / sim.LAP) * sim.LAP;
      const end = z1 <= lap && z1 + STEP > lap;
      quad(land, -26, -1.13, k, -0.05, even ? tone.g1 : tone.g2);
      quad(land, 1.13, 26, k, -0.05, even ? tone.g1 : tone.g2);
      for (const q of [-1, 1]) quad(way, Math.min(q * 1.02, q * 1.16), Math.max(q * 1.02, q * 1.16), k, 0.012, even ? tone.white : tone.red);
      quad(way, -1.02, 1.02, k, 0, end ? tone.line : even ? tone.a : tone.b);
      // Chiziqlar oralatib tortiladi, marrada esa qora kataklar.
      if (end) for (const q of [-0.75, 0, 0.75]) quad(way, q - 0.18, q + 0.18, k, 0.015, tone.black);
      else if (even) for (const q of [-0.32, 0.32]) quad(way, q - 0.013, q + 0.013, k, 0.015, tone.line);
    }
    for (const r of [way, land]) {
      r.pos.fill(0, r.i * 3);
      r.shape.attributes.position.needsUpdate = r.shape.attributes.color.needsUpdate = true;
    }
    const all = [...sets, cones, belts, pools, tanks, halos, pads, ramps, decks, ...signs, hoops, marks, stands, flags, puffs];
    for (const m of all) m.userData.n = 0;
    const last = z0 + FAR - 6;
    for (let k = Math.floor((eye + FAR) / 11); k * 11 > eye; k--) for (const q of [-1, 1]) {
      const z = k * 11;
      const inLap = ((z % sim.LAP) + sim.LAP) % sim.LAP;
      const near = Math.min(inLap, sim.LAP - inLap); // aylana chizig'igacha
      const r = Math.abs((k * 31 + (q > 0 ? 17 : 0)) % 23);
      const c = center(z);
      const x = c + q * (HALF * 1.14 + 3.2 + (r % 7) * 0.9);
      if (k % 2 === (q > 0 ? 0 : 1)) {
        const px = c + q * HALF * 1.26;
        put(poles, px, 0, z0 - z, 1, q > 0 ? 0 : Math.PI);
        put(bulbs, px, 0, z0 - z, 1, q > 0 ? 0 : Math.PI);
        if (look.night) {
          put(puddles, px - q * 1.9, 0.03, z0 - z);
          put(lamps, px - q * 1.4, 5.3, z0 - z + 0.2);
        }
      }
      if (near < 45 || (z > 0 && z < FIRST + 38)) {
        put(flags, c + q * HALF * 1.3, 0, z0 - z - 3);
        continue; // bu yerda tribuna turadi
      }
      if (flats.length && r % 2) put(flats[r % 3], x + q * (10 + (r % 4) * 2.5), 0, z0 - z, 1, (r % 3) * 0.1);
      else if (!flats.length && r % 4 === 1) put(woods[1], x + q * (12 + r), 0, z0 - z, 2.2 + (r % 3) * 0.6, r);
      if (r % 9 === 2) put(homes, x + q * 4, 0, z0 - z, 1, -q * 0.5);
      else put(woods[r % 2], x, 0, z0 - z, 0.85 + (r % 5) * 0.12, r);
      if (r % 5 === 0) put(woods[(r + 1) % 2], x + q * 5, 0, z0 - z - 4, 1.25, r * 2);
    }
    for (let k = Math.floor(eye / 14); k * 14 < last; k++) {
      const z = k * 14;
      const bend = sim.turn(road, z);
      if (z > eye && Math.abs(bend) > 0.4) put(signs[bend > 0 ? 1 : 0], center(z) - Math.sign(bend) * HALF * 1.5, 0, z0 - z, 1, Math.sign(bend) * 0.25);
      // Neon darvozalar yo'lagi: har aylanada bir marta tezlik hissini beradi.
      const inLap = ((z % sim.LAP) + sim.LAP) % sim.LAP;
      if (z > eye && inLap > sim.LAP * 0.55 && inLap < sim.LAP * 0.66) put(hoops, center(z), 0, z0 - z);
    }
    // START darvozasi saflardan oldinda turadi, shunda u birinchi ekranda to'liq ko'rinadi.
    const lap = eye < FIRST ? 0 : Math.max(1, Math.min(sim.LAPS, Math.ceil((eye - 4) / sim.LAP)));
    const line = lap ? lap * sim.LAP : FIRST;
    gate.visible = line > eye - 4 && line < last;
    if (gate.visible) {
      words.material = boards[lap];
      gate.position.set(center(line), high(z0 - line), z0 - line);
      for (const q of [-1, 1]) for (const d of [-16, 14]) put(stands, center(line + d) + q * HALF * 2.1, 0, z0 - line - d, 1, q > 0 ? 0 : Math.PI);
    }
    road.items.forEach((a, k) => {
      if (a.z < eye || a.z > last - 9 || (k < s.passed && a.t !== 's' && a.t !== 'r' && Math.abs(a.x - x0) < 0.45 && !(s.air && a.t === 'k'))) return;
      const [x, z] = [center(a.z) + a.x * HALF, z0 - a.z];
      if (a.t === 'p') put(pools, x, 0.03, z);
      else if (a.t === 's') put(pads, x, 0.04, z);
      else if (a.t === 'r') {
        put(ramps, x, 0, z);
        put(decks, x, 0, z);
      } else if (a.t === 'k') for (const q of [-0.62, 0.62]) {
        put(cones, x + q, 0, z);
        put(belts, x + q, 0, z);
      } else {
        const y = 1.0 + (still ? 0 : Math.sin(now / 190) * 0.12);
        put(tanks, x, y, z, 1, now / 400);
        put(halos, x, y, z, 1, still ? 0 : now / 500);
      }
    });
    if (!still) boost.offset.y = -((now / 420) % 1);

    const slant = (z) => Math.atan2(center(z + 3) - center(z), 3);
    cars.forEach((m, k) => {
      const mine = k === s.me;
      const c = mine ? [z0, x0, (s.fire ? 1 : 0) + (s.skid ? 4 : 0)] : s.foes[k];
      // Ortimdan kelayotgan mashina kamerani to'smasin: uni pastdagi belgi ko'rsatadi.
      m.visible = Boolean(c) && c[0] > z0 - 5.4 && c[0] < z0 + FAR - 20;
      if (!m.visible) return;
      const z = z0 - c[0];
      // Boshqalar havoda ekani faqat belgi bilan keladi, balandligi shu yerda silliqlanadi.
      const up = mine ? Math.sin(Math.PI * s.air) * 1.9 : (m.leap = (m.leap || 0) + ((c[2] & 2 ? 1.5 : 0) - (m.leap || 0)) * 0.12);
      m.position.set(center(c[0]) + c[1] * HALF + (mine ? s.bump * 0.12 : 0), high(z) + up, z);
      const drift = c[2] & 4 ? Math.sign(sim.turn(road, c[0]) || 1) : 0;
      m.swing = (m.swing || 0) + (drift * 0.42 - (m.swing || 0)) * 0.12;
      m.rotation.set(Math.atan2(hill(c[0] + 2) - hill(c[0] - 2), 4) + (mine && s.air ? Math.cos(Math.PI * s.air) * 0.3 : 0), -slant(c[0]) - (mine ? s.lean * 0.16 : 0) - m.swing, 0, 'YXZ');
      m.shell.rotation.z = (mine ? s.lean * 0.06 : 0) + m.swing * 0.12;
      m.shell.position.y = still ? 0 : Math.sin(now / 45 + k) * 0.012;
      for (const q of m.wheels) q.rotation.x = -c[0] / 0.4;
      m.fire.visible = Boolean(c[2] & 1);
      m.fire.scale.z = still ? 1 : 0.95 + Math.sin(now / 28) * 0.3;
      if (drift && !still && z > -60) {
        if (Math.abs(c[0] - (m.trail || 0)) > 1.5) {
          m.trail = c[0];
          for (const q of [-0.9, 0.9]) tracks.push([c[0] - 1.2, c[1] + q / HALF, -slant(c[0])]);
        }
        if (tracks.length > 120) tracks.splice(0, 2);
        if (Math.random() < 0.6 && smoke.length < 40) smoke.push({ z: c[0] - 2, x: c[1] * HALF + (Math.random() < 0.5 ? -0.9 : 0.9), t: now, s: 0.7 + Math.random() * 0.6 });
      }
    });
    for (const [z, x, turn] of tracks) if (z > eye && z < last) put(marks, center(z) + x * HALF, 0.022, z0 - z, 1, turn);
    for (let k = smoke.length - 1; k >= 0; k--) {
      const [q, age] = [smoke[k], (now - smoke[k].t) / 650];
      if (age >= 1 || age < 0 || q.z < eye + 6) smoke.splice(k, 1);
      else put(puffs, center(q.z) + q.x, 0.3 + age * 1.1, z0 - q.z, q.s * (0.7 + age * 1.5) * (1 - age * age));
    }
    puffs.material.color.set(look.dust[0]);
    for (const m of all) {
      m.count = m.userData.n;
      m.instanceMatrix.needsUpdate = true;
    }
    town.offset.x = (s.sky * 0.0006) % 1;
    const own = cars[s.me];
    // Tezlik chiziqlari va uchqunlar
    dash.forEach((m, k) => {
      const [far, q] = [((k * 13.7 - z0 * 1.5) % 60 + 60) % 60, k % 2 ? 1 : -1];
      m.position.set(pan + q * (5.4 + (k % 5) * 1.3), 0.6 + (k % 6) * 0.75, 6 - (60 - far));
      m.scale.set(0.09, 5 + rush * 9, 1);
      m.material.opacity = still ? 0 : Math.min(0.75, Math.max(0, (s.v - 40) / 90) + rush * 0.6 + s.tow * 0.3);
    });
    if (s.bump && !hot) {
      jolt = 1;
      spark.emit([own.position.x, 0.6, -1.6], { n: 18, colors: ['#ffb14a', '#ffd9a0', '#ff4a3a'], power: 7, up: 5, life: 0.7 });
    }
    if (!still && s.fire && Math.random() < 0.5) spark.emit([own.position.x, own.position.y + 0.4, 2.4], { n: 3, colors: ['#ff9a3c', '#8ff3ff'], power: 1.5, up: 1.6, life: 0.5 });
    // Drift qancha uzoq bo'lsa, uchqun shuncha issiq: turbo tayyor bo'lgani shundan bilinadi.
    if (!still && s.skid && Math.random() < 0.7) spark.emit([own.position.x + Math.sign(own.swing) * 0.9, 0.2, 1.4], { n: 2, colors: s.skid >= sim.DRIFT ? ['#ff9a1f', '#ffe27a'] : ['#7fd8ff', '#ffffff'], power: 2.4, up: 2.4, life: 0.4 });
    hot = s.bump;
    spark.step(now);
    pan += (x0 * HALF * 0.72 - pan) * 0.25;
    rush += ((s.fire ? 1 : 0) - rush) * 0.08;
    jolt *= 0.88;
    const shake = still ? 0 : jolt * 0.3 + rush * 0.035;
    const fov = 58 + Math.max(0, s.v - 45) * 0.08 + rush * 11;
    if (Math.abs(fov - camera.fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(pan + Math.sin(now / 23) * shake, 3.5 - rush * 0.5 + own.position.y * 0.45 + Math.max(0, high(8.4)) + Math.sin(now / 17) * shake, 8.2 + rush * 0.6);
    camera.lookAt(pan * 0.92 + center(z0 + 22) * 0.35, 1.2 + high(-20) * 0.6 + own.position.y * 0.3, -12);
    camera.rotation.z += s.lean * 0.012 + own.swing * 0.06;
    // Marradan keyin kamera mashinani aylanib o'tadi, g'olibga qog'oz salyut otiladi.
    fin = s.home ? fin + Math.min(0.05, Math.max(0, now - was) / 1000) : 0;
    was = now;
    if (fin) {
      const k = Math.min(1, fin / 1.6);
      const turn = k * k * (3 - 2 * k) * 2.5 + (still ? 0 : Math.sin(fin * 0.4) * 0.25);
      const far = 8.2 - k * 1.7;
      const { x, y, z } = own.position;
      camera.position.set(x * k + camera.position.x * (1 - k) + Math.sin(turn) * far, y + 3.5 - k * 1.5, z + Math.cos(turn) * far);
      camera.lookAt(x, y + 0.9, z - 6 * (1 - k));
      if (s.home === 1 && now - shot > 420 && fin < 9) {
        shot = now;
        paper.emit([x + (Math.random() - 0.5) * 7, y + 1, z + (Math.random() - 0.5) * 6], { n: 16, colors: ['#ff4d6d', '#ffd23f', '#38e8ff', '#7dff9a', '#ffffff'], power: 3, up: 9, life: 2.4 });
      }
    }
    paper.step(now);
    w.sun.target.position.set(pan, 0, -6);
    w.sun.position.set(pan - 12, 20, 2);
  };
  // Raqib ismi yoziladigan joy.
  w.tag = (k, W, H) => {
    const m = cars[k];
    return m.visible && w.screen(m.position.x, m.position.y + 2.2, m.position.z, W, H);
  };
}
