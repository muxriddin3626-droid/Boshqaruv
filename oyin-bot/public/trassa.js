// "Mashina poygasi" sahnasi: trassa, uning atrofi va poyga mashinalari.
// O'yin hisobi bu yerda yo'q: faqat berilgan joylar chiziladi.
import { paint, mesh, weld, picture, still } from './hajm.js';
import { halo, sparks, soft } from './muhit.js';
import { tiles, glowing, sky, painted, domed } from './sahna.js';
import { motor } from './mashina.js';
import { trackside } from './tomosha.js';
import { asphalt, soil, kerb, rail, tree, range, clouds, mirror } from './manzara.js';

const HALF = 4.4; // yo'l enining yarmi
const MIDS = [0.2, 0.42, 0.8]; // aylananing shu joylarida ham tribuna turadi
const [STEP, N, FAR] = [3, 80, 232]; // yo'l bo'lagi, ularning soni, ko'rinadigan masofa

// ---------- Uch xil joy ----------
const LOOKS = [
  { // tungi shahar
    sky: ['#02040c', '#0a1430', '#3b3a66'], fog: '#171d38', sun: ['#cfd9ff', 2.3], moon: ['#9db4ff', '#f2f5ff', 0.34], far: '#0c1020', soil: ['#10141f', '#1d2433'],
    road: ['#3a3c42', '#e9ebee'], wet: 0.42, light: 0.95, rail: '#8a93a8', dust: '#b9bccb', night: 1, ground: '#0d101a', shine: 1.9, board: ['TOSHKENT', 'YUNUSOBOD', 'CHILONZOR'],
    town(c) {
      for (const [tone, low, high, lamp] of [['#1c2444', 60, 90, 0.45], ['#0a0f22', 22, 84, 0.95]]) {
        for (let x = 0, k = 0; x < 1024; k++) {
          const a = 20 + ((k * 37) % 5) * 8;
          const h = low + ((k * 61) % 11) / 10 * high;
          c.fillStyle = tone;
          c.fillRect(x, 256 - h, a, h);
          for (let y = 256 - h + 5; y < 252; y += 6) for (let q = 3; q < a - 3; q += 5) {
            const on = Math.sin(k * 12.9 + y * 78.2 + q * 37.7) * 43758.5;
            if (on - Math.floor(on) > 0.36) continue;
            c.globalAlpha = lamp * (0.45 + (on * 7 - Math.floor(on * 7)) * 0.55);
            c.fillStyle = (k + q) % 5 ? '#ffdba0' : '#cfe3ff';
            c.fillRect(x + q, y, 2.4, 3);
          }
          c.globalAlpha = 1;
          x += a + 1;
        }
      }
      // Teleminora
      c.fillStyle = '#0a0f22';
      c.beginPath();
      for (const p of [[492, 256], [508, 125], [509.5, 20], [511.5, 20], [513, 125], [529, 256]]) c.lineTo(...p);
      c.fill();
      c.fillRect(500, 131, 21, 12);
      c.fillStyle = '#ff4a4a';
      for (const y of [30, 65, 100]) c.fillRect(508, y, 5, 3);
    },
    trees: (T) => [tree(T, 'broad', '#a7a2a8', 3), tree(T, 'broad', '#8f8f9c', 8)],
  },
  { // sahro
    sky: ['#2c67b4', '#8db9dc', '#f3dcb4'], fog: '#e3c39a', sun: ['#ffe6bd', 3.1], moon: ['#ffe2a8', '#fffbea', 0.75], far: '#c99a63', soil: ['#b98a55', '#dcb47e'],
    road: ['#6a6763', '#efeae0'], wet: 0.92, light: 0.85, rail: '#d8d2c6', dust: '#d3ac78', ground: '#b98c5a', shine: 1.7, board: ['BUXORO', 'SAMARQAND', 'XIVA'],
    town(c) {
      range(c, [{ base: 46, high: 84, scale: 5, light: '#d9a878', shade: '#8d6249', haze: 0.45, seed: 3 }, { base: 14, high: 74, scale: 8, light: '#d99a63', shade: '#7c4e34', haze: 0.16, seed: 11 }], '#e6c8a0');
      clouds(c, '255,250,240', 41, 9);
    },
    trees: (T) => [tree(T, 'palm', '#ffffff', 3), tree(T, 'bush', '#ffffff', 6)],
  },
  { // qorli tog'
    sky: ['#1f5cab', '#79b0e0', '#dcebf7'], fog: '#cfe0ee', sun: ['#fff4e2', 2.7], moon: ['#fff1cf', '#ffffff', 0.7], far: '#d3e0eb', soil: ['#c9d8e6', '#f4f8fc'],
    road: ['#54585f', '#f1f3f5'], wet: 0.7, light: 0.8, rail: '#cfd8e0', dust: '#ffffff', ground: '#c3d2df', shine: 1.6, board: ['CHIMYON', 'CHORVOQ', 'ZOMIN'],
    town(c) {
      range(c, [{ base: 44, high: 122, scale: 4, light: '#8fa6bd', shade: '#4a6078', haze: 0.32, snow: 1, seed: 5 }, { base: 12, high: 84, scale: 7, light: '#7c8b98', shade: '#33434f', haze: 0.1, snow: 1, seed: 17 }], '#d5e4f0');
      clouds(c, '255,255,255', 23, 9);
    },
    trees: (T) => [tree(T, 'pine*', '#ffffff', 3), tree(T, 'pine*', '#e8f0f7', 9)],
  },
];

export function race(w, sim, colors) {
  const { T, scene, camera } = w;
  const ground = mesh(T, new T.PlaneGeometry(900, 520).rotateX(-Math.PI / 2), new T.MeshBasicMaterial(), [0, -7, -170], false);
  const wall = new T.Mesh(new T.CylinderGeometry(262, 262, 92, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76), new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, side: T.BackSide, fog: false, toneMapped: false }));
  wall.position.set(0, 41, 0);
  const glow = halo(w, '#fff', 92, [-46, 80, -282], 0.6);
  const disc = mesh(T, new T.CircleGeometry(8, 40), new T.MeshBasicMaterial({ fog: false, toneMapped: false }), [-46, 80, -280], false);
  scene.add(ground, wall, glow, disc);

  // Lentalar har kadrda egilish va balandlikka qarab qayta teriladi: yo'l, uning ikki yon yeri, bordyur va temir to'siq.
  const ribbon = (bands, look, side = 0) => {
    const count = N * bands * 6;
    const [pos, uv] = [new Float32Array(count * 3), new Float32Array(count * 2)];
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.BufferAttribute(pos, 3));
    shape.setAttribute('uv', new T.BufferAttribute(uv, 2));
    shape.setAttribute('normal', new T.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, k) => (k % 3 === 1 && !side ? 1 : 0)), 3));
    const m = mesh(T, shape, look, [0, 0, 0], false);
    m.frustumCulled = false;
    scene.add(m);
    return { pos, uv, shape, look, i: 0 };
  };
  const way = ribbon(1, paint(T, '#fff', 0.9));
  const land = ribbon(2, new T.MeshBasicMaterial()); // yorug'lik hisoblanmaydi: ekranning yarmi shu, tez chizilsin
  const verge = ribbon(2, new T.MeshBasicMaterial({ color: '#a39d94' })); // yo'l chetidagi shag'al
  const edge = ribbon(2, paint(T, '#fff', 0.7, { map: kerb(T) }));
  const fence = ribbon(2, new T.MeshBasicMaterial({ map: rail(T), side: T.DoubleSide }), 1);
  const mark = ribbon(3, new T.MeshBasicMaterial({ color: '#e9ebee' }));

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
  const tint = () => paint(T, '#fff', 0.9, { vertexColors: true });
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
  const posts = many(new T.BoxGeometry(0.1, 0.8, 0.14).translate(0, 0.4, 0), paint(T, '#8b9298', 0.6, { metalness: 0.5 }), 60, false);
  const marks = many(new T.PlaneGeometry(0.3, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0b0b12', transparent: true, opacity: 0.3, depthWrite: false }), 120, false);
  const tracks = [];

  const show = trackside(w, many, put);

  // Shu joyga xos daraxt, uy va chiroqlar.
  let world = -1;
  let look = LOOKS[0];
  let woods, homes, flats, poles, bulbs, puddles, lamps, town;
  const kept = []; // har joyning rasmlari: qayta kirilsa yana chizilmaydi
  const lit = (base, seed) => picture(T, 128, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 6; x++) {
      const on = (x * 7 + y * 13 + seed * 5 + x * y) % 5;
      c.fillStyle = on < 2 ? ['#ffe0a6', '#ffd08a', '#dcebff'][(x + y + seed) % 3] : '#0c1122';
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
    show.dress(k);
    // Kunduzi chiroq va mashina ostidagi yog'du deyarli ko'rinmaydi.
    for (const m of cars) m.beams.forEach((b, q) => (b.material.opacity = look.night ? [0.16, 0.6][q] : 0));
    for (const m of sets) {
      scene.remove(m);
      m.geometry.dispose();
      if (m.material !== glowPic) m.material.dispose();
    }
    scene.background?.dispose?.();
    sky(T, scene, look.sky, look.fog, 60, FAR);
    kept[k] ||= { road: asphalt(T, ...look.road), soil: soil(T, ...look.soil), town: tiles(T, 1024, 256, look.town), mirror: mirror(w, look.sky, look.ground, look.shine), trees: look.trees(T) };
    const own = kept[k];
    scene.environment = own.mirror;
    scene.environmentIntensity = look.light;
    w.sun.color.set(look.sun[0]);
    w.sun.intensity = look.sun[1];
    glow.material.color.set(look.moon[0]);
    glow.material.opacity = look.moon[2];
    disc.material.color.set(look.moon[1]);
    ground.material.color.set(look.far);
    way.look.map = own.road;
    way.look.roughness = look.wet;
    land.look.map = verge.look.map = own.soil;
    for (const r of [way, land, verge]) r.look.needsUpdate = true;
    fence.look.color.set(look.rail);
    mark.look.color.set(look.night ? '#9aa0ab' : '#e9ebee');
    town = own.town;
    town.repeat.set(-2, 1);
    town.wrapT = T.ClampToEdgeWrapping;
    wall.material.map = town;
    wall.material.needsUpdate = true;
    way.look.color.set('#ffffff');
    woods = own.trees.map(([shape, m]) => many(shape.clone(), m.clone(), 60, false));
    homes = many(k === 2
      ? painted(T, weld(T, [[new T.BoxGeometry(4.6, 2.8, 4.6), [0, 1.4, 0]], [new T.ConeGeometry(4.3, 2.7, 4).rotateY(Math.PI / 4), [0, 4.1, 0]]]), 2.82, '#6b4630', '#eef4f9')
      : domed(T), tint(), 14, false);
    flats = look.night ? ['#141a30', '#191d33', '#10172c'].map((base, q) => many(new T.BoxGeometry(7, 16 + q * 7, 7).translate(0, 8 + q * 3.5, 0), new T.MeshBasicMaterial({ map: lit(base, q) }), 26, false)) : [];
    poles = many(weld(T, [[new T.CylinderGeometry(0.06, 0.1, 6.4, 8), [0, 3.2, 0]], [new T.BoxGeometry(2.1, 0.07, 0.09), [-1, 6.4, 0]]]), paint(T, '#767d86', 0.5, { metalness: 0.5 }), 24, false);
    bulbs = many(new T.BoxGeometry(0.7, 0.08, 0.22).translate(-1.8, 6.34, 0), look.night ? glowing(T, '#fff0cf') : paint(T, '#dfe3e8', 0.4), 24, false);
    puddles = many(new T.PlaneGeometry(9, 12).rotateX(-Math.PI / 2), glowPic, 24, false);
    lamps = many(new T.PlaneGeometry(2.2, 2.2), glowPic, 24, false);
    sets = [...woods, homes, ...flats, poles, bulbs, puddles, lamps];
    // Yo'l ustidagi katta ko'rsatkich
    guide.material.map?.dispose();
    guide.material.map = picture(T, 1024, 256, (c) => {
      c.fillStyle = '#0b6b3a';
      c.fillRect(0, 0, 1024, 256);
      c.strokeStyle = '#fff';
      c.lineWidth = 8;
      c.strokeRect(12, 12, 1000, 232);
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      look.board.forEach((name, q) => {
        c.font = '800 46px Nunito, sans-serif';
        c.fillText(name, 180 + q * 332, 78, 300);
        c.font = '900 92px Nunito, sans-serif';
        c.fillText(['↖', '↑', '↗'][q], 180 + q * 332, 172);
      });
    });
    guide.material.color.set(look.night ? '#b8bcc4' : '#ffffff');
    guide.material.needsUpdate = true;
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
  const arch = new T.Group();
  const iron = paint(T, '#8a9199', 0.5, { metalness: 0.6 });
  const guide = mesh(T, new T.PlaneGeometry(9.6, 2.4), new T.MeshBasicMaterial(), [0, 6.6, 0.12], false);
  arch.add(guide, mesh(T, new T.BoxGeometry(14.4, 0.22, 0.22), iron, [0, 5.4, 0], false), mesh(T, new T.BoxGeometry(14.4, 0.22, 0.22), iron, [0, 7.7, 0], false), ...[-1, 1].map((q) => mesh(T, new T.CylinderGeometry(0.16, 0.2, 7.8, 10), iron, [q * 7.1, 3.9, 0], false)));
  scene.add(arch);
  const cars = colors.map((c, k) => motor(w, c, k + 1));
  scene.add(...cars);

  // Tik ekranda ko'rish burchagi kengayadi (yo'l eni sig'sin), rasm esa tugmalar balandligiga qarab yuqoriga suriladi.
  let open = 1;
  let shift = '';
  let slim = 0; // tor va baland ekran: kamera orqaroqda va mashina ortidan ko'proq suriladi
  w.frame = (W, H, low) => {
    const key = `${W},${H},${low}`;
    if (key === shift) return;
    shift = key;
    open = Math.max(0.8, Math.min(1.42, (0.78 * H) / W));
    slim = H > W * 1.4 ? 1 : 0;
    if (low && H > W) camera.setViewOffset(W, H, 0, Math.round(low * 0.62), W, H);
    else camera.clearViewOffset();
  };
  camera.fov = 58;
  let [pan, rush, jolt] = [0, 0, 0];
  const FIRST = 46;
  const WAVE = (2 * Math.PI) / sim.LAP;
  const hill = (z) => Math.sin(z * WAVE * 5) * 2.6 + Math.sin(z * WAVE * 11 + 1) * 0.9;
  // s: { z0, x0, road, passed, foes: [[z, x, belgilar]], me, fire, air (0..1), skid, tow, v, lean, sky, bump, home (marradagi o'rnim yoki 0), now }
  w.show = (s) => {
    const { z0, x0, road, now } = s;
    if (world !== road.world) dress(road.world);
    const eye = z0 - (fin > 0.9 ? 110 : 13); // kamera joyi yo'lda; marradan keyin kamera orqaga qaraydi, u yer ham chizilsin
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
    // a, b - chap va o'ng chet (yo'l yarmi birligida), ya, yb - balandliklari, long - rasm necha metrda takrorlanadi.
    const quad = (r, a, b, z1, z2, m1, m2, ya, yb, long, u1 = 0, u2 = 1, flip = 0) => {
      const [h1, h2] = [hill(z1) - zero, hill(z2) - zero];
      const [v1, v2] = [(z1 % (long * 64)) / long, (z1 % (long * 64)) / long + (z2 - z1) / long];
      for (const [x, y, z, u, v] of [[m1 + a * HALF, ya + h1, z1, u1, v1], [m1 + b * HALF, yb + h1, z1, u2, v1], [m2 + b * HALF, yb + h2, z2, u2, v2], [m1 + a * HALF, ya + h1, z1, u1, v1], [m2 + b * HALF, yb + h2, z2, u2, v2], [m2 + a * HALF, ya + h2, z2, u1, v2]]) {
        r.pos.set([x, y, z0 - z], r.i * 3);
        r.uv.set(flip ? [v, u] : [u, v], r.i * 2);
        r.i++;
      }
    };
    const strips = [way, land, verge, edge, fence, mark];
    for (const r of strips) r.i = 0;
    for (let k = 0; k < N; k++) {
      const [z1, z2, m1, m2] = [base + k * STEP, base + (k + 1) * STEP, mid[k], mid[k + 1]];
      quad(way, -1.06, 1.06, z1, z2, m1, m2, 0, 0, 24);
      quad(land, -26, -1.4, z1, z2, m1, m2, -0.08, -0.05, 9, 0, 12);
      quad(land, 1.4, 26, z1, z2, m1, m2, -0.05, -0.08, 9, 0, 12);
      quad(verge, -1.42, -1.05, z1, z2, m1, m2, -0.045, -0.01, 3, 0, 0.5);
      quad(verge, 1.05, 1.42, z1, z2, m1, m2, -0.01, -0.045, 3, 0, 0.5);
      const bend = sim.turn(road, z1);
      if (Math.abs(bend) > 0.3) for (const q of [-1, 1]) quad(edge, Math.min(q * 1.02, q * 1.14), Math.max(q * 1.02, q * 1.14), z1, z2, m1, m2, q < 0 ? 0.05 : 0.012, q < 0 ? 0.012 : 0.05, 3);
      for (const q of [-1.36, 1.36]) quad(fence, q, q, z1, z2, m1, m2, 0.42, 0.76, 4, 0, 1, 1);
      const lap = Math.round((z1 + STEP / 2) / sim.LAP) * sim.LAP;
      if (z1 <= lap && z2 > lap) for (const q of [-0.68, 0, 0.68]) quad(mark, q - 0.17, q + 0.17, z1, z2, m1, m2, 0.014, 0.014, 3);
    }
    for (const r of strips) {
      r.shape.setDrawRange(0, r.i);
      r.shape.attributes.position.needsUpdate = r.shape.attributes.uv.needsUpdate = true;
    }
    const all = [...sets, cones, belts, pools, tanks, halos, pads, ramps, decks, ...signs, posts, marks, ...show.list(), puffs];
    for (const m of all) m.userData.n = 0;
    const last = z0 + FAR - 6;
    for (let k = Math.floor((eye + FAR) / 11); k * 11 > eye; k--) for (const q of [-1, 1]) {
      const z = k * 11;
      const inLap = ((z % sim.LAP) + sim.LAP) % sim.LAP;
      const near = Math.min(inLap, sim.LAP - inLap); // aylana chizig'igacha
      const r = Math.abs((k * 31 + (q > 0 ? 17 : 0)) % 23);
      const c = center(z);
      const x = c + q * (HALF * 1.36 + 3.4 + (r % 7) * 1.1);
      if (k % 4 === (q > 0 ? 0 : 2)) {
        const px = c + q * HALF * 1.5;
        put(poles, px, 0, z0 - z, 1, q > 0 ? 0 : Math.PI);
        put(bulbs, px, 0, z0 - z, 1, q > 0 ? 0 : Math.PI);
        if (look.night) {
          put(puddles, px - q * 2.6, 0.03, z0 - z);
          put(lamps, px - q * 1.8, 6.3, z0 - z + 0.2);
        }
      }
      if (near < 45 || (z > 0 && z < FIRST + 38)) {
        show.flag(c + q * HALF * 1.5, z0 - z - 3, k + q, now);
        continue; // bu yerda tribuna turadi
      }
      if (MIDS.some((m) => Math.abs(inLap - sim.LAP * m) < 17)) {
        show.flag(c + q * HALF * 1.5, z0 - z - 3, k + q, now);
        continue;
      }
      // Yo'l bo'yidagi muxlislar: joyi har aylanada bir xil.
      if (z < z0 + 150 && (Math.round(inLap / 11) * 7 + (q > 0 ? 3 : 0)) % 5 < 2) show.fans(c + q * (HALF * 1.36 + 1.5), z0 - z - 4, q, r, now);
      if (flats.length && r % 2) put(flats[r % 3], x + q * (13 + (r % 4) * 3), 0, z0 - z, 1, (r % 3) * 0.1);
      if (!flats.length && r % 9 === 2) put(homes, x + q * 9, 0, z0 - z, 1.1, -q * 0.5);
      const size = 0.95 + (r % 5) * 0.14;
      if (world === 1 && r % 3) put(woods[1], x + q * (r % 6), 0, z0 - z, 0.45 + (r % 5) * 0.12, r);
      else put(woods[r % 2 && world !== 1 ? 1 : 0], x, 0, z0 - z, size, r);
      if (world === 2 || r % 3 === 0) put(woods[(r + 1) % 2], x + q * (5 + (r % 6)), 0, z0 - z - 5, world === 1 ? 0.7 : 1.3, r * 2);
      if (world === 2) put(woods[r % 2], x + q * (13 + (r % 5)), 0, z0 - z - 2, 1.6, r * 3);
    }
    for (let k = Math.floor(eye / 5.5) + 1; k * 5.5 < z0 + 120; k++) for (const q of [-1, 1]) put(posts, center(k * 5.5) + q * HALF * 1.375, 0, z0 - k * 5.5);
    for (let k = Math.floor(eye / 14); k * 14 < last; k++) {
      const z = k * 14;
      const bend = sim.turn(road, z);
      if (z > eye && Math.abs(bend) > 0.4) put(signs[bend > 0 ? 1 : 0], center(z) - Math.sign(bend) * HALF * 1.55, 0, z0 - z, 1, Math.sign(bend) * 0.25);
    }
    const board = (Math.floor((eye - sim.LAP * 0.6) / sim.LAP) + 1) * sim.LAP + sim.LAP * 0.6;
    arch.visible = board < last;
    arch.position.set(center(board), high(z0 - board), z0 - board);
    const lap = eye < FIRST ? 0 : Math.max(1, Math.min(sim.LAPS, Math.ceil((eye - 4) / sim.LAP)));
    const line = lap ? lap * sim.LAP : FIRST;
    gate.visible = line > eye - 4 && line < last;
    if (gate.visible) {
      words.material = boards[lap];
      gate.position.set(center(line), high(z0 - line), z0 - line);
      for (const q of [-1, 1]) for (const d of [-16, 14]) show.stand(center(line + d) + q * HALF * 1.85, z0 - line - d, q, now);
    }
    const places = [line];
    for (const m of MIDS) {
      const at = (Math.floor((eye - 14 - sim.LAP * m) / sim.LAP) + 1) * sim.LAP + sim.LAP * m;
      if (at < last && at < sim.LONG) {
        places.push(at);
        for (const q of [-1, 1]) show.stand(center(at) + q * HALF * 1.85, z0 - at, q, now);
      }
    }
    const beside = places.reduce((a, b) => (Math.abs(b - z0) < Math.abs(a - z0) ? b : a));
    w.cheer = Math.max(0, 1 - Math.max(0, Math.abs(beside - z0) - 25) / 110); // muxlislar qanchalik yaqin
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
      const c = mine ? [z0, x0, (s.fire ? 1 : 0) + (s.skid ? 4 : 0) + (s.brake ? 8 : 0)] : s.foes[k];
      // Ortimdan kelayotgan mashina kamerani to'smasin: uni pastdagi belgi ko'rsatadi.
      m.visible = Boolean(c) && c[0] > z0 - 4 && c[0] < z0 + FAR - 20;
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
      for (const q of m.wheels) q.rotation.x = -c[0] / 0.37;
      m.fire.visible = Boolean(c[2] & 1) || (mine && s.shift);
      // Tormoz bosilganda orqa chiroq yarqiraydi.
      m.stop.material.opacity = c[2] & 8 ? 0.95 : 0.34;
      m.stop.scale.set(c[2] & 8 ? 3.1 : 2.5, c[2] & 8 ? 1.3 : 0.7, 1);
      m.fire.scale.z = still ? 1 : 0.95 + Math.sin(now / 28) * 0.2 + Math.random() * 0.25;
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
    puffs.material.color.set(look.dust);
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
      m.material.opacity = still ? 0 : Math.min(0.75, Math.max(0, (s.v - 60) / 200) + rush * 0.45 + s.tow * 0.2);
    });
    if (s.bump && !hot) {
      jolt = 1;
      spark.emit([own.position.x, 0.6, -1.6], { n: 18, colors: ['#ffb14a', '#ffd9a0', '#ff4a3a'], power: 7, up: 5, life: 0.7 });
    }
    if (!still && s.fire && Math.random() < 0.5) spark.emit([own.position.x, own.position.y + 0.4, 2.4], { n: 3, colors: ['#7fb0ff', '#ffd9a0'], power: 1.5, up: 1.6, life: 0.5 });
    // Drift qancha uzoq bo'lsa, uchqun shuncha issiq: turbo tayyor bo'lgani shundan bilinadi.
    if (!still && s.skid && Math.random() < 0.7) spark.emit([own.position.x + Math.sign(own.swing) * 0.9, 0.2, 1.4], { n: 2, colors: s.skid >= sim.DRIFT ? ['#ff9a1f', '#ffe27a'] : ['#7fd8ff', '#ffffff'], power: 2.4, up: 2.4, life: 0.4 });
    if (!still && Math.abs(x0) > 1.05 && s.v > 12) spark.emit([own.position.x + Math.sign(x0) * 1, 0.55, 0.2], { n: 3, colors: ['#ffd9a0', '#ffb14a', '#ffffff'], power: 3.2, up: 3.4, life: 0.45 });
    hot = s.bump;
    spark.step(now);
    pan += (x0 * HALF * (slim ? 0.84 : 0.72) - pan) * 0.25;
    rush += ((s.fire ? 1 : 0) - rush) * 0.08;
    jolt *= 0.88;
    const shake = still ? 0 : jolt * 0.3 + rush * 0.035;
    const fov = (Math.atan(Math.tan(((58 + Math.max(0, s.v - 45) * 0.08 + rush * 11) * Math.PI) / 360) * open) * 360) / Math.PI;
    if (Math.abs(fov - camera.fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(pan + Math.sin(now / 23) * shake, 2.95 - rush * 0.5 + own.position.y * 0.45 + Math.max(0, high(8.4)) + Math.sin(now / 17) * shake, 7.4 + slim * 0.9 + rush * 0.6);
    camera.lookAt(pan * 0.92 + center(z0 + 22) * 0.35, 1.05 + high(-20) * 0.6 + own.position.y * 0.3, -12);
    camera.rotation.z += s.lean * 0.012 + own.swing * 0.06;
    // Marradan keyin kamera mashinani aylanib o'tadi, g'olibga qog'oz salyut otiladi.
    fin = s.home ? fin + Math.min(0.05, Math.max(0, now - was) / 1000) : 0;
    was = now;
    if (fin) {
      const k = Math.min(1, fin / 1.6);
      const turn = (x0 > 0 ? -1 : 1) * k * k * (3 - 2 * k) * 2.5 + (still ? 0 : Math.sin(fin * 0.4) * 0.25);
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
    show.step({ now, z0, sky: s.sky, v: s.v, pan, near: Math.abs(beside - z0) < 170 ? z0 - beside : null });
    w.sun.target.position.set(pan, 0, -6);
    w.sun.position.set(pan - 12, 20, 2);
  };
  // Raqib ismi yoziladigan joy.
  w.tag = (k, W, H) => {
    const m = cars[k];
    return m.visible && w.screen(m.position.x, m.position.y + 2.2, m.position.z, W, H);
  };
}
