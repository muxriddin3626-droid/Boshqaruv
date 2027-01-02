// Moda bellashuvi foni (3D): har mavzuga o'z joyi (to'yxona, dengiz, qor, shahar...), supa, qor-yomg'ir va gulbarglar.
import { mesh, picture } from './hajm.js';
import { dice } from './soch3.js';

const mix = (a, b, k) => a + (b - a) * k;
// Mavzu raqami (src/davra/moda.js THEMES) -> [joy, supa rangi, chiroq rangi, yer rangi, havo]
const LOOKS = [
  ['zal', '#fff1e2', '#ffd58a', '#e9c9a8', 'konfetti'],
  ['dengiz', '#f7e3bd', '#fff3cf', '#ecd19c', ''],
  ['bahor', '#f3fbe9', '#ffe08a', '#a9d38a', 'gulbarg'],
  ['qor', '#f4f9ff', '#bfe4ff', '#e9f2fb', 'qor'],
  ['bino', '#f0ece6', '#ffe3a8', '#cbd3c0', ''],
  ['ofis', '#eef1f6', '#cfe2ff', '#c9cfda', ''],
  ['zal2', '#30364a', '#5fe0ff', '#4a5168', ''],
  ['bayram', '#fff0f7', '#ff9ec7', '#f6cfe2', 'konfetti'],
  ['saroy', '#fff6e0', '#ffd36b', '#e8cf9a', 'uchqun'],
  ['yomgir', '#8f9bb0', '#ffd9a0', '#6d788d', 'yomgir'],
  ['bahor', '#fff5fa', '#ffc4dc', '#b5d894', 'gulbarg'],
  ['gilam', '#c1172f', '#ffe08a', '#a31228', 'uchqun'],
  ['kafe', '#f3dfc6', '#ffc97a', '#b98a60', ''],
  ['lager', '#c9a87a', '#ffb45a', '#6f9150', 'uchqun'],
];
const [W, H] = [640, 960];
function sky(c, ...stops) {
  const g = c.createLinearGradient(0, 0, 0, H);
  stops.forEach((s, k) => g.addColorStop(k / (stops.length - 1), s));
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}
const disc = (c, x, y, r, color, ry = r) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, 7);
  c.fill();
};
const glow = (c, x, y, r, color) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, `${color.slice(0, 7)}00`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
// Orqadagi xira chiroqlar
const lights = (c, rnd, n, y0, y1, colors, r0 = 8, r1 = 30) => {
  for (let k = 0; k < n; k++) {
    const [x, y, r] = [rnd() * W, mix(y0, y1, rnd()), mix(r0, r1, rnd())];
    c.globalAlpha = 0.3 + rnd() * 0.35;
    disc(c, x, y, r, colors[Math.floor(rnd() * colors.length)]);
  }
  c.globalAlpha = 1;
};
const tree = (c, rnd, x, y, r, colors, trunk = '#6b4a35') => {
  c.fillStyle = trunk;
  c.fillRect(x - r * 0.09, y, r * 0.18, r * 1.7);
  for (let k = 0; k < 26; k++) disc(c, x + (rnd() - 0.5) * r * 1.7, y - r * 0.2 + (rnd() - 0.5) * r * 1.3, r * mix(0.2, 0.42, rnd()), colors[k % colors.length]);
};
const PLACES = {
  zal(c, rnd) {
    sky(c, '#6d3a4a', '#d99a86', '#f6d6b8', '#e9c9a8');
    for (let k = 0; k < 7; k++) {
      c.fillStyle = k % 2 ? '#f7dfcf' : '#e9bda9';
      c.fillRect(k * 96 - 10, 0, 70, 640);
    }
    for (const x of [130, 510]) for (let k = 0; k < 40; k++) disc(c, x + (rnd() - 0.5) * 150, 420 + (rnd() - 0.5) * 130, 20, ['#fff', '#ffc2d4', '#ff8fae', '#7fb58c'][k % 4]);
    for (const x of [130, 510]) { c.fillStyle = '#fff'; c.fillRect(x - 12, 480, 24, 170); }
    glow(c, 320, 130, 260, '#fff0c0e0');
    for (let k = 0; k < 40; k++) disc(c, 320 + (rnd() - 0.5) * 260, 90 + rnd() * 130, 7, '#fffbe6');
  },
  saroy(c, rnd) {
    sky(c, '#4b2a5e', '#a4638c', '#f0c79a', '#e8cf9a');
    for (const x of [40, 180, 420, 560]) {
      c.fillStyle = '#ffe9bd';
      c.fillRect(x, 60, 46, 620);
      c.fillStyle = '#d9a441';
      c.fillRect(x - 10, 50, 66, 22);
      c.fillRect(x - 10, 660, 66, 26);
    }
    for (const x of [320]) { c.fillStyle = '#8fb6ff'; c.beginPath(); c.arc(x, 330, 78, Math.PI, 0); c.lineTo(x + 78, 620); c.lineTo(x - 78, 620); c.fill(); }
    glow(c, 320, 150, 300, '#fff2b8ee');
    for (let k = 0; k < 60; k++) disc(c, 320 + (rnd() - 0.5) * 320, 80 + rnd() * 150, 7, '#fffbe6');
  },
  gilam(c, rnd) {
    sky(c, '#14101f', '#2c1b38', '#4a1f38', '#a31228');
    for (let k = 0; k < 6; k++) {
      c.fillStyle = 'rgba(255,240,200,.13)';
      c.beginPath();
      c.moveTo(60 + k * 105, 700);
      c.lineTo(k * 150 - 90, 0);
      c.lineTo(k * 150 + 30, 0);
      c.fill();
    }
    c.fillStyle = '#1a1424';
    for (let k = 0; k < 16; k++) disc(c, k * 44, 600 + rnd() * 40, 34, '#191222');
    lights(c, rnd, 34, 480, 640, ['#ffffff', '#ffe9b0', '#cfe2ff'], 5, 26);
  },
  dengiz(c, rnd) {
    sky(c, '#3aa3e8', '#a8def8', '#fdf0d2', '#ecd19c');
    glow(c, 470, 170, 220, '#fffbe0ff');
    c.fillStyle = '#1f9fc4';
    c.fillRect(0, 470, W, 170);
    for (let k = 0; k < 60; k++) { c.fillStyle = rnd() < 0.5 ? '#8fe3ee' : '#fff'; c.globalAlpha = 0.5; c.fillRect(rnd() * W, 480 + rnd() * 150, 30 + rnd() * 90, 4); }
    c.globalAlpha = 1;
    c.fillStyle = '#fff';
    c.fillRect(0, 630, W, 14);
    c.fillStyle = '#f0d8a4';
    c.fillRect(0, 642, W, 320);
    for (const [x, col] of [[90, '#ff6f6f'], [560, '#ffd24d']]) {
      c.fillStyle = '#fff'; c.fillRect(x - 4, 520, 8, 190);
      c.fillStyle = col; c.beginPath(); c.arc(x, 560, 95, Math.PI, 0); c.fill();
    }
    c.strokeStyle = '#7a5a38'; c.lineWidth = 20; c.beginPath(); c.moveTo(-10, 660); c.quadraticCurveTo(20, 380, 90, 250); c.stroke();
    c.strokeStyle = '#2f9a5a'; c.lineWidth = 22;
    for (let k = 0; k < 7; k++) { const a = -2.9 + k * 0.52; c.beginPath(); c.moveTo(90, 250); c.quadraticCurveTo(90 + Math.cos(a) * 90, 200 + Math.sin(a) * 90, 90 + Math.cos(a) * 170, 290 + Math.sin(a) * 90); c.stroke(); }
  },
  bahor(c, rnd) {
    sky(c, '#7cc8f2', '#d3effb', '#d8efc0', '#9acb78');
    c.fillStyle = '#c6d9ec';
    c.beginPath(); c.moveTo(0, 480); for (let k = 0; k <= 8; k++) c.lineTo(k * 80, 480 - (k % 2 ? 150 : 40) - rnd() * 50); c.lineTo(W, 620); c.lineTo(0, 620); c.fill();
    c.fillStyle = '#8fc56c'; c.fillRect(0, 560, W, 400);
    const pink = ['#ffc1d8', '#ff9fc2', '#ffe3ee', '#ffb0cc'];
    tree(c, rnd, 70, 370, 150, pink); tree(c, rnd, 575, 350, 165, pink); tree(c, rnd, 330, 480, 70, pink);
    for (let k = 0; k < 90; k++) disc(c, rnd() * W, 620 + rnd() * 330, 5 + rnd() * 8, ['#ff4d5e', '#ffd84d', '#fff', '#ff8fc0'][k % 4]);
  },
  qor(c, rnd) {
    sky(c, '#7fa9d8', '#cfe2f5', '#f3f8fd', '#e9f2fb');
    c.fillStyle = '#dbe8f6';
    c.beginPath(); c.moveTo(0, 460); for (let k = 0; k <= 8; k++) c.lineTo(k * 80, 460 - (k % 2 ? 190 : 50) - rnd() * 40); c.lineTo(W, 640); c.lineTo(0, 640); c.fill();
    for (const [x, y, s] of [[40, 420, 1.5], [150, 480, 1], [500, 470, 1.1], [600, 400, 1.6], [330, 520, 0.6]]) for (let k = 0; k < 4; k++) {
      for (const [d, col] of [[0, '#2f6a5a'], [-10, '#eef6fc']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + k * 45 * s + d); c.lineTo(x - (34 + k * 16) * s, y + 72 * s + k * 45 * s + d * 3); c.lineTo(x + (34 + k * 16) * s, y + 72 * s + k * 45 * s + d * 3); c.fill(); }
    }
    c.fillStyle = '#f7fbff'; c.beginPath(); c.moveTo(0, 660); c.quadraticCurveTo(300, 600, W, 680); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  },
  bino(c, rnd) {
    sky(c, '#79bdf0', '#d8edfb', '#e6e8da', '#b9c9a4');
    c.fillStyle = '#e8c79c'; c.fillRect(70, 230, 500, 400);
    c.fillStyle = '#c98f63'; c.beginPath(); c.moveTo(50, 235); c.lineTo(320, 110); c.lineTo(590, 235); c.fill();
    for (let k = 0; k < 6; k++) { c.fillStyle = '#fff6e6'; c.fillRect(100 + k * 82, 250, 24, 380); }
    for (let k = 0; k < 5; k++) for (const y of [300, 430]) { c.fillStyle = '#6fa3cc'; c.fillRect(134 + k * 82, y, 38, 80); }
    tree(c, rnd, 30, 420, 120, ['#5fa55a', '#7dbd69', '#4a8f4d']); tree(c, rnd, 615, 420, 120, ['#5fa55a', '#7dbd69', '#4a8f4d']);
    c.fillStyle = '#8fbf72'; c.fillRect(0, 630, W, 60);
  },
  ofis(c, rnd) {
    sky(c, '#e6edf6', '#dfe7f1', '#d3dbe7', '#b9c1cf');
    for (let k = 0; k < 5; k++) {
      c.fillStyle = '#a9d2f2'; c.fillRect(24 + k * 124, 60, 104, 480);
      for (let j = 0; j < 4; j++) { const h = 90 + rnd() * 250; c.fillStyle = ['#7fa6c9', '#94b7d6', '#6d94b8'][j % 3]; c.fillRect(24 + k * 124 + j * 26, 540 - h, 24, h); }
    }
    c.fillStyle = '#7b5a43'; c.fillRect(0, 600, 210, 30); c.fillRect(450, 600, 190, 30);
    c.fillStyle = '#2f3950'; c.fillRect(60, 520, 90, 62); c.fillRect(500, 520, 90, 62);
    tree(c, rnd, 330, 560, 50, ['#4f9a62', '#6fb57a'], '#d9d3c8');
  },
  zal2(c, rnd) {
    sky(c, '#232a3f', '#3d4866', '#5b6888', '#3c4458');
    for (let k = 0; k < 4; k++) { c.fillStyle = '#7fd9ff'; c.fillRect(40 + k * 160, 40, 90, 14); glow(c, 85 + k * 160, 50, 120, '#9fe6ffaa'); }
    c.fillStyle = '#8fa3c7'; c.fillRect(30, 240, 580, 260);
    for (const [x, y] of [[120, 580], [320, 590], [520, 580]]) { c.fillStyle = '#1b2030'; c.fillRect(x - 80, y, 160, 14); for (const s of [-1, 1]) { disc(c, x + s * 78, y + 7, 16, '#ff5a6e', 42); disc(c, x + s * 56, y + 7, 12, '#ffd24d', 32); } }
    lights(c, rnd, 14, 60, 240, ['#9fe6ff', '#ffffff'], 6, 20);
  },
  bayram(c, rnd) {
    sky(c, '#ffb8d6', '#ffd9e8', '#fff0f4', '#f6cfe2');
    const col = ['#ff5f8f', '#ffd24d', '#6fc8ff', '#b48cff', '#7fe0b0'];
    for (let k = 0; k < 26; k++) { const [x, y] = [(k % 2 ? rnd() * 190 : W - rnd() * 190), 70 + rnd() * 460]; c.strokeStyle = '#fff9'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 40); c.lineTo(x, y + 200); c.stroke(); disc(c, x, y, 40, col[k % 5], 48); disc(c, x - 13, y - 17, 9, '#fffc'); }
    for (let k = 0; k < 14; k++) { c.fillStyle = col[k % 5]; const x = k * 48; const y = 40 + 60 * Math.sin((k / 13) * Math.PI); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40, y + 4); c.lineTo(x + 20, y + 48); c.fill(); }
  },
  yomgir(c, rnd) {
    sky(c, '#3c4960', '#6a7a94', '#97a3b6', '#5d6779');
    for (let k = 0; k < 9; k++) { const h = 240 + rnd() * 260; c.fillStyle = ['#4a566e', '#566480', '#3f4a61'][k % 3]; c.fillRect(k * 74 - 10, 620 - h, 78, h); for (let j = 0; j < 9; j++) { c.fillStyle = rnd() < 0.55 ? '#ffd68a' : '#5d6c88'; c.fillRect(k * 74 + (j % 3) * 22, 640 - h + Math.floor(j / 3) * 52, 13, 24); } }
    lights(c, rnd, 30, 480, 680, ['#ffd08a', '#ff8a7a', '#8fd0ff', '#fff'], 8, 30);
    for (let k = 0; k < 26; k++) { c.globalAlpha = 0.4; c.fillStyle = ['#ffd08a', '#8fd0ff'][k % 2]; c.fillRect(rnd() * W, 690 + rnd() * 250, 8, 70); } c.globalAlpha = 1;
  },
  kafe(c, rnd) {
    sky(c, '#7a4a34', '#c98a5c', '#e6b98a', '#a9764f');
    c.fillStyle = '#f7dcae'; c.fillRect(60, 190, 210, 300); c.fillRect(370, 190, 210, 300);
    c.fillStyle = '#5b3524'; for (const x of [60, 160, 260, 370, 470, 570]) c.fillRect(x, 190, 12, 300);
    for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#fff' : '#e2455a'; c.fillRect(k * 107, 120, 107, 74); }
    for (let k = 0; k < 8; k++) { const x = 40 + k * 80; c.strokeStyle = '#3c241a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 60 + (k % 3) * 34); c.stroke(); glow(c, x, 74 + (k % 3) * 34, 60, '#ffe9a8ff'); disc(c, x, 74 + (k % 3) * 34, 13, '#fffbe0'); }
    for (const x of [110, 540]) { c.fillStyle = '#fff3e2'; c.fillRect(x - 70, 610, 140, 14); c.fillStyle = '#4b2e20'; c.fillRect(x - 5, 620, 10, 130); disc(c, x - 20, 598, 16, '#ffffff', 12); disc(c, x + 26, 590, 14, '#ff8fb0', 20); }
  },
  lager(c, rnd) {
    sky(c, '#253a6b', '#e0855f', '#ffd08a', '#5d8048');
    for (const [y, col] of [[430, '#6b7a8f'], [500, '#46675a']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, y); for (let k = 0; k <= 10; k++) c.lineTo(k * 64, y - (k % 2 ? 110 : 20) - rnd() * 40); c.lineTo(W, 660); c.lineTo(0, 660); c.fill(); }
    c.fillStyle = '#5b8a4a'; c.fillRect(0, 600, W, 360);
    for (const [x, col] of [[110, '#ff8a4d'], [545, '#4db8c9']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, 450); c.lineTo(x - 120, 650); c.lineTo(x + 120, 650); c.fill(); c.fillStyle = '#3a2c2a'; c.beginPath(); c.moveTo(x, 500); c.lineTo(x - 34, 650); c.lineTo(x + 34, 650); c.fill(); }
    glow(c, 330, 600, 150, '#ffb14dff'); disc(c, 330, 610, 22, '#ffe08a', 40);
    lights(c, rnd, 16, 60, 300, ['#fff', '#ffe9b0'], 2, 5);
  },
};

export function place3(T, scene) {
  const views = new Map();
  const back = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ fog: false, depthWrite: false }));
  back.renderOrder = -10;
  scene.add(back);
  const disk = new T.Group();
  const side = new T.MeshStandardMaterial({ roughness: 0.35 });
  const V = (x, y) => new T.Vector2(x, y);
  disk.add(mesh(T, new T.LatheGeometry([V(0, 0), V(5.6, 0), V(5.75, -0.05), V(5.8, -0.18), V(5.8, -0.5)], 72), side));
  const neon = new T.MeshBasicMaterial();
  const ring = new T.Mesh(new T.TorusGeometry(5.86, 0.09, 8, 90), neon);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.36;
  disk.add(ring);
  const base = new T.Mesh(new T.CylinderGeometry(6.5, 6.7, 0.55, 72), side);
  base.position.y = -0.82;
  base.receiveShadow = true;
  scene.add(base);
  const soil = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: picture(T, 256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  }) });
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), soil);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.1;
  scene.add(floor);
  const shade = new T.Mesh(new T.PlaneGeometry(22, 22), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: picture(T, 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 30, 64, 64, 64);
    g.addColorStop(0, 'rgba(20,10,30,.55)');
    g.addColorStop(1, 'rgba(20,10,30,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }) }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -1.08;
  scene.add(shade);
  const way = new T.Vector3();
  return {
    disk,
    set(theme) {
      const [name, wood, light, ground] = LOOKS[theme] || LOOKS[0];
      if (!views.has(name)) views.set(name, picture(T, W, H, (c) => {
        // Uzoqdagi joy fotoapparatdagidek xira turadi: kichraytirib, bosqichma-bosqich kattalashtiriladi.
        let from = null;
        for (const k of [0.5, 0.25, 0.125, 0.0625, 0.125, 0.25, 0.5]) {
          const to = document.createElement('canvas');
          [to.width, to.height] = [W * k, H * k];
          const x = to.getContext('2d');
          x.imageSmoothingQuality = 'high';
          if (from) x.drawImage(from, 0, 0, to.width, to.height);
          else {
            x.scale(k, k);
            PLACES[name](x, dice(name.length * 7 + 3));
          }
          from = to;
        }
        c.imageSmoothingQuality = 'high';
        c.drawImage(from, 0, 0, W, H);
      }));
      back.material.map = views.get(name);
      back.material.needsUpdate = true;
      side.color.set(wood);
      neon.color.set(light);
      soil.color.set(ground);
    },
    // Fon doim kamera qarshisida, kamera burilsa sal suriladi.
    face(camera) {
      const far = 95;
      const tall = 2 * far * Math.tan((camera.fov * Math.PI) / 360) * 1.16;
      const wide = Math.max((tall * W) / H, tall * camera.aspect * 1.12);
      back.scale.set(wide, (wide * H) / W, 1);
      const turn = Math.atan2(camera.position.x, camera.position.z);
      way.set(Math.max(-1, Math.min(1, turn)) * tall * 0.035, 0, -far).applyMatrix4(camera.matrixWorld);
      back.position.copy(way);
      back.quaternion.copy(camera.quaternion);
    },
  };
}

// Havo: qor, yomg'ir, gulbarg, konfetti yoki yaltiroq zarralar.
export function weather(T, scene) {
  const MANY = 90;
  const look = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
  const all = new T.InstancedMesh(new T.PlaneGeometry(1, 1), look, MANY);
  all.frustumCulled = false;
  scene.add(all);
  const rnd = dice(33);
  const bits = Array.from({ length: MANY }, () => [(rnd() - 0.5) * 22, rnd() * 22, mix(-9, 8, rnd()), rnd() * 6.3, mix(0.6, 1.3, rnd())]);
  const soft = picture(T, 64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.5, 'rgba(255,255,255,.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const leaf = picture(T, 64, 64, (c) => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(32, 4);
    c.bezierCurveTo(62, 20, 52, 58, 32, 60);
    c.bezierCurveTo(12, 58, 2, 20, 32, 4);
    c.fill();
  });
  const o = new T.Object3D();
  const color = new T.Color();
  // [rasm, eni, bo'yi, tezligi, chayqalishi, aylanishi, ranglar]
  const KINDS = {
    qor: [soft, 0.2, 0.2, 1.7, 0.7, 0, ['#ffffff']],
    yomgir: [soft, 0.035, 1.1, 24, 0, 0, ['#dcebff']],
    gulbarg: [leaf, 0.26, 0.3, 1.3, 1.2, 1, ['#ffb3cf', '#ffd9e6', '#ff94ba']],
    konfetti: [null, 0.14, 0.24, 1.9, 0.6, 1, ['#ff5f8f', '#ffd24d', '#6fc8ff', '#b48cff', '#ffffff']],
    uchqun: [soft, 0.13, 0.13, -0.45, 0.5, 0, ['#fff0b8', '#ffffff', '#ffd98a']],
  };
  let kind = null;
  let old = 0;
  return {
    set(theme) {
      kind = KINDS[(LOOKS[theme] || LOOKS[0])[4]] || null;
      all.visible = Boolean(kind);
      if (!kind) return;
      look.map = kind[0];
      look.needsUpdate = true;
      bits.forEach((b, k) => all.setColorAt(k, color.set(kind[6][k % kind[6].length])));
      all.instanceColor.needsUpdate = true;
      all.count = kind === KINDS.konfetti || kind === KINDS.uchqun ? 46 : MANY;
    },
    move(now, dt) {
      if (!kind) return;
      old += dt / 1000;
      const [, w, h, fast, sway, flip] = kind;
      for (let k = 0; k < all.count; k++) {
        const [x, y, z, p, s] = bits[k];
        const high = (((y - old * fast * s) % 22) + 22) % 22;
        o.position.set(x + Math.sin(now / 900 + p) * sway, high - 0.6, z);
        o.rotation.set(flip * (now / 600 + p), flip * (now / 800 + p * 2), p * flip);
        o.scale.set(w * s, h * s, 1);
        o.updateMatrix();
        all.setMatrixAt(k, o.matrix);
      }
      all.instanceMatrix.needsUpdate = true;
    },
  };
}
