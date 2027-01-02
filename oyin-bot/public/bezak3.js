// Moda bellashuvi bezaklari (3D): shlyapa, qalpoq, sumka, soyabon, guldasta, kitob, suv idishi, ko'zoynak, marjon.
import { mesh, paint, picture } from './hajm.js';
import { sheet, dice, curve, rose } from './soch3.js';

const mix = (a, b, k) => a + (b - a) * k;
const metal = (T, color, rough = 0.22) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 2.4 });
const two = (T, look) => new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.8, ...look });

// 3 - somon shlyapa, 4 - to'qilgan qalpoq. big - soch qalinligi.
export function headwear(T, head, kind, big) {
  const all = new T.Group();
  const rnd = dice(kind);
  if (kind === 3) {
    const straw = two(T, { roughness: 0.9, map: picture(T, 512, 512, (c, W) => {
      c.fillStyle = '#ecca86';
      c.fillRect(0, 0, W, W);
      for (let y = 0; y < W; y += 10) for (let x = 0; x < W; x += 16) {
        c.fillStyle = ((x / 16 + y / 10) | 0) % 2 ? '#f8e0a8' : '#d8ad62';
        c.globalAlpha = 0.45 + rnd() * 0.45;
        c.fillRect(x, y, 14, 8);
      }
      c.globalAlpha = 1;
    }) });
    const r = 0.86 + big * 0.9;
    all.add(sheet(T, 72, 30, (u, v) => {
      const a = u * Math.PI * 2;
      const q = curve([[0, 0], [0.22, 0.72], [0.34, 0.93], [0.55, 1], [0.62, 1.12], [1, 2.05]], v) * r;
      const y = curve([[0, 0.62], [0.22, 0.6], [0.34, 0.5], [0.55, 0], [0.62, -0.04], [1, -0.18]], v) - (v < 0.24 ? 0.07 * Math.cos(v * 13) * (1 - v * 3) : 0);
      const wave = v > 0.62 ? (v - 0.62) * 0.35 * Math.sin(a * 2 + 0.6) : 0;
      return [Math.sin(a) * q, y + wave, Math.cos(a) * q * 1.08];
    }, straw));
    const ribbon = two(T, { color: '#ff5f97', roughness: 0.4 });
    all.add(sheet(T, 60, 4, (u, v) => [Math.sin(u * 6.2832) * r * (1.025 + 0.012 * Math.sin(v * 3.1)), 0.03 + v * 0.2, Math.cos(u * 6.2832) * r * 1.105], ribbon));
    for (const s of [-1, 1]) {
      const bow = sheet(T, 12, 8, (u, v) => [r * 0.94 + 0.04 + Math.cos(u * 6.2832) * 0.05, 0.13 + Math.sin(u * 6.2832) * 0.12 * Math.sin(Math.PI * (0.15 + v * 0.8)), s * v * 0.36], ribbon);
      bow.rotation.y = 0.5;
      all.add(bow);
    }
    all.position.set(0, 0.62 + big * 0.5, 0.28);
    all.rotation.x = -0.16;
  }
  if (kind === 4) {
    const wool = two(T, { color: '#5fb4ea', roughness: 1, bumpScale: 4, bumpMap: picture(T, 512, 256, (c, W, H) => {
      c.fillStyle = '#333';
      c.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 16) for (let y = 0; y < H; y += 12) for (const s of [-1, 1]) {
        c.fillStyle = '#ddd';
        c.beginPath();
        c.ellipse(x + 8 + s * 3.6, y + 6, 3.2, 8, s * 0.5, 0, 7);
        c.fill();
      }
    }) });
    const over = (d, off) => {
      const r = head.skull(d) + off;
      return d.map((q, i) => head.C[i] + q * r);
    };
    const way = (a, e) => [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
    const low = (a) => 0.42 - 0.34 * ((1 - Math.cos(a)) / 2);
    all.add(sheet(T, 64, 22, (u, v) => {
      const a = u * Math.PI * 2;
      const e = mix(low(a), Math.PI / 2, v);
      const p = over(way(a, e), big + 0.1 + 0.05 * Math.sin(v * 3.1));
      p[1] += v * v * 0.16;
      return p;
    }, wool));
    const white = two(T, { color: '#ffffff', roughness: 1, bumpMap: wool.bumpMap, bumpScale: 4 });
    all.add(sheet(T, 72, 10, (u, v) => {
      const a = u * Math.PI * 2;
      const t = v * Math.PI;
      return over(way(a, low(a) - 0.1 + 0.26 * v), big + 0.1 + 0.12 * Math.sin(t) + 0.012 * Math.sin(a * 46));
    }, white));
    const pom = new T.SphereGeometry(0.34, 26, 20);
    const p = pom.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (rnd() - 0.5) * 0.24;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    pom.computeVertexNormals();
    all.add(mesh(T, pom, white, [0, head.C[1] + head.skull([0, 1, 0]) + big + 0.42, head.C[2]]));
  }
  return all;
}

// Qora ko'zoynak: quloqqa ilinadigan dastasi bilan.
export function glasses(T, [ex, ey, ez], head) {
  const all = new T.Group();
  const rim = paint(T, '#1b1620', 0.2, { envMapIntensity: 1.8 });
  const lens = new T.MeshStandardMaterial({ color: '#2b1f33', roughness: 0.04, metalness: 0.55, envMapIntensity: 2.8, transparent: true, opacity: 0.93 });
  const z = Math.max(ez + 0.32, head.front(0, ey) + 0.05);
  const eye = (r, up) => {
    const s = new T.Shape();
    s.moveTo(-r, up * 0.55);
    s.bezierCurveTo(-r * 0.6, up * 1.1, r * 0.7, up * 1.25, r * 1.12, up * 1.05);
    s.bezierCurveTo(r * 1.1, -up * 0.6, r * 0.5, -up * 1.15, -r * 0.05, -up * 1.1);
    s.bezierCurveTo(-r * 0.75, -up * 1.05, -r * 1.05, -up * 0.3, -r, up * 0.55);
    return s;
  };
  for (const s of [-1, 1]) {
    const one = new T.Group();
    const big = eye(0.265, 0.215);
    big.holes.push(eye(0.225, 0.175));
    one.add(mesh(T, new T.ExtrudeGeometry(big, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 12 }), rim, [0, 0, 0]));
    one.add(mesh(T, new T.ShapeGeometry(eye(0.235, 0.185), 14), lens, [0, 0, 0.018], false));
    one.position.set(s * (ex + 0.04), ey - 0.03, z - 0.03);
    one.scale.x = s;
    one.rotation.y = s * 0.17;
    all.add(one);
    const leg = mesh(T, new T.BoxGeometry(0.028, 0.055, 0.95), rim, [s * 0.665, ey + 0.1, z - 0.55], false);
    leg.rotation.y = s * -0.1;
    all.add(leg);
  }
  lens.side = T.DoubleSide;
  rim.side = T.DoubleSide;
  all.add(mesh(T, new T.CapsuleGeometry(0.017, 0.09, 4, 8).rotateZ(Math.PI / 2), rim, [0, ey + 0.05, z], false));
  return all;
}

// Marjon: ikki qator, kiyim ustida yotadi. far(burchak, balandlik) - o'sha joyda kiyim qancha tashqarida. O'qi - gavda.
export function beads(T, wear, far) {
  const all = new T.Group();
  const pearl = new T.MeshStandardMaterial({ color: '#fff6ee', roughness: 0.16, metalness: 0.12, envMapIntensity: 1.9 });
  const ruby = new T.MeshStandardMaterial({ color: '#ff2f6d', roughness: 0.06, metalness: 0.4, envMapIntensity: 2.6 });
  const [yb, yf] = [[13.5, 12.6], [13.5, 12.4], [13.5, 12.6], [13.55, 12.4], [13.75, 12.3], [13.7, 12.1], [13.7, 12.55], [13.75, 12.3]][wear];
  const list = [];
  let low = 0;
  for (const [row, r] of [[0, 0.085], [1, 0.068]]) {
    const n = row ? 50 : 40;
    const spot = Array.from({ length: n }, (_, k) => {
      const a = (k / n) * Math.PI * 2;
      const y = mix(yb, yf - row * 0.42, ((1 + Math.cos(a)) / 2) ** 2.2);
      return [a, y, far(a, y)];
    });
    spot.forEach(([a, y, q], k) => {
      // Qo'shni donalar bilan tekislanadi: marjon silliq osiladi.
      const wide = Math.max(q, (spot[(k + 1) % n][2] + spot[(k + n - 1) % n][2]) / 2) + r * 0.7;
      if (!k) low = wide;
      list.push(new T.SphereGeometry(r, 10, 8).translate(Math.sin(a) * wide, y, 0.1 + Math.cos(a) * wide));
    });
  }
  all.add(mesh(T, T.mergeGeometries(list), pearl));
  const at = [0, yf - 0.62, 0.14 + low];
  const drop = mesh(T, new T.SphereGeometry(0.12, 12, 10), ruby, at);
  drop.scale.set(0.85, 1.25, 0.6);
  const cup = mesh(T, new T.TorusGeometry(0.13, 0.025, 8, 20), metal(T, '#e8b24a'), at);
  cup.scale.set(0.85, 1.25, 1);
  all.add(drop, cup);
  return all;
}

function umbrella(T) {
  const all = new T.Group();
  const wood = paint(T, '#6b4a2b', 0.45);
  const silver = metal(T, '#dfe4ee', 0.3);
  const top = new T.Group();
  const H = 6.1;
  top.add(mesh(T, new T.CylinderGeometry(0.045, 0.045, H + 0.9, 10), silver, [0, (H - 0.9) / 2 + 0.2, 0]));
  top.add(mesh(T, new T.CylinderGeometry(0.085, 0.085, 0.85, 12), wood, [0, -0.05, 0]));
  const hook = mesh(T, new T.TorusGeometry(0.2, 0.075, 10, 18, Math.PI), wood, [0.2, -0.62, 0]);
  hook.rotation.z = Math.PI;
  top.add(hook, mesh(T, new T.CylinderGeometry(0.075, 0.075, 0.25, 10), wood, [0, -0.52, 0]));
  const silk = two(T, { roughness: 0.5, map: picture(T, 1024, 128, (c, W, h) => {
    for (let k = 0; k < 8; k++) {
      c.fillStyle = k % 2 ? '#ffffff' : '#ff6fa5';
      c.fillRect((k * W) / 8, 0, W / 8 + 1, h);
    }
    c.fillStyle = 'rgba(0,0,0,.12)';
    for (let k = 0; k < 8; k++) c.fillRect((k * W) / 8 - 2, 0, 4, h);
  }) });
  const R = 3.5;
  top.add(sheet(T, 96, 16, (u, v) => {
    const a = u * Math.PI * 2;
    const rib = Math.abs(((u * 8) % 1) - 0.5) * 2; // 1 - qovurg'ada
    const q = Math.sin(v * 1.42) / Math.sin(1.42);
    const r = R * q * mix(1 - 0.085 * v, 1, rib ** 1.4);
    return [Math.sin(a) * r, H + 0.1 - 1.55 * (1 - Math.cos(v * 1.42)) / (1 - Math.cos(1.42)) + (1 - rib) * 0.12 * v, Math.cos(a) * r];
  }, silk));
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const s = mesh(T, new T.CylinderGeometry(0.02, 0.02, 1.9, 5), silver, [Math.sin(a) * 0.86, H - 0.9, Math.cos(a) * 0.86], false);
    s.rotation.set(Math.PI / 2 - 0.42, 0, 0);
    const g = new T.Group();
    s.position.set(0, H - 0.82, 0.86);
    s.rotation.set(1.18, 0, 0);
    g.add(s);
    g.rotation.y = a;
    top.add(g);
  }
  top.add(mesh(T, new T.ConeGeometry(0.06, 0.4, 10), silver, [0, H + 0.3, 0]));
  all.add(top);
  // Soyabon bosh ustiga egilib turadi.
  all.pose = (now, swing) => top.rotation.set(-0.05 + 0.015 * Math.sin(now / 1300), now / 9000, 0.2 + 0.02 * Math.sin(now / 1700) + swing[2]);
  return all;
}
function bag(T) {
  const all = new T.Group();
  const top = new T.Group();
  const skin = new T.MeshStandardMaterial({ color: '#d9632f', roughness: 0.34, envMapIntensity: 1.5 });
  const deep = new T.MeshStandardMaterial({ color: '#a8431b', roughness: 0.36, envMapIntensity: 1.5, side: T.DoubleSide });
  const gold = metal(T, '#eec05c');
  const body = new T.RoundedBoxGeometry(2, 1.4, 0.72, 5, 0.18);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 - (p.getY(i) + 0.7) * 0.11;
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * (1 - (p.getY(i) + 0.7) * 0.2) * (1 + 0.08 * Math.cos(p.getX(i) * 1.6)));
  }
  body.computeVertexNormals();
  top.add(mesh(T, body, skin, [0, -2.0, 0]));
  top.add(sheet(T, 24, 10, (u, v) => {
    const x = (u - 0.5) * 2;
    const y = -1.3 - v * 0.75 * (1 - 0.28 * x * x);
    return [x * 0.95 * (1 + 0.05 * v), y, 0.29 + 0.1 * Math.sin(Math.min(1, v * 3) * 1.57) + v * 0.045];
  }, deep));
  top.add(mesh(T, new T.CylinderGeometry(0.1, 0.1, 0.08, 18).rotateX(Math.PI / 2), gold, [0, -1.95, 0.47]));
  for (const z of [-0.2, 0.2]) {
    const h = mesh(T, new T.TorusGeometry(0.62, 0.055, 10, 34, Math.PI), deep, [0, -1.22, z]);
    h.scale.y = 1.9;
    top.add(h);
    for (const s of [-1, 1]) top.add(mesh(T, new T.SphereGeometry(0.075, 12, 8), gold, [s * 0.62, -1.24, z * 1.4]));
  }
  top.rotation.y = 1.15;
  all.add(top);
  all.pose = (now, swing) => (all.rotation.set(swing[1] * 0.6 + 0.03 * Math.sin(now / 900), 0, swing[1] * 0.5));
  return all;
}
function flowers(T) {
  const all = new T.Group();
  const rnd = dice(5);
  const paper = two(T, { color: '#fff3ea', roughness: 0.7 });
  const mint = two(T, { color: '#bfe8cf', roughness: 0.7 });
  const cone = (look, r, h, n, turn) => sheet(T, 60, 10, (u, v) => {
    const a = u * Math.PI * 2 + turn;
    const q = mix(0.16, r, v ** 1.25) * (1 + 0.06 * v * Math.sin(a * n));
    return [Math.sin(a) * q, -0.75 + v * (h + 0.16 * Math.sin(a * n + 1)), Math.cos(a) * q];
  }, look);
  all.add(cone(paper, 1.18, 1.7, 9, 0), cone(mint, 1.02, 1.85, 7, 1));
  const colors = ['#ff4f86', '#fff1f4', '#ffb0cb', '#ff7d5c', '#c79bff', '#fff1f4', '#ff4f86', '#ffcf6b', '#ffb0cb'];
  colors.forEach((c, k) => {
    const a = k * 2.4;
    const r = k ? 0.32 + 0.55 * Math.sqrt(k / 9) : 0;
    const f = rose(T, k % 3 === 2 ? 0.34 : 0.42, c, rnd);
    f.position.set(Math.cos(a) * r, 1.02 - r * 0.36, Math.sin(a) * r);
    f.lookAt(Math.cos(a) * r * 3, 5, Math.sin(a) * r * 3 + 1.5);
    all.add(f);
  });
  const leaf = two(T, { color: '#3f9a5c', roughness: 0.6 });
  for (let k = 0; k < 9; k++) {
    const l = sheet(T, 5, 7, (u, v) => [(u - 0.5) * 0.36 * Math.sin(Math.PI * Math.min(1, v + 0.06)), v * 0.85, 0.12 * Math.sin(v * 3) + Math.abs(u - 0.5) * 0.12], leaf);
    const g = new T.Group();
    l.position.set(0, 0.55, 0.62);
    l.rotation.x = 0.75;
    g.add(l);
    g.rotation.y = k * 0.7;
    all.add(g);
  }
  const satin = two(T, { color: '#ff5f97', roughness: 0.32 });
  all.add(sheet(T, 30, 4, (u, v) => [Math.sin(u * 6.2832) * (0.27 + 0.03 * Math.sin(v * 3.1)), -0.45 + v * 0.2, Math.cos(u * 6.2832) * (0.27 + 0.03 * Math.sin(v * 3.1))], satin));
  for (const s of [-1, 1]) all.add(sheet(T, 6, 10, (u, v) => [s * (0.05 + v * 0.22 + (u - 0.5) * 0.14), -0.42 - v * 0.95, 0.3 + 0.06 * Math.sin(v * 5)], satin));
  const tip = new T.Group();
  tip.add(...all.children);
  tip.rotation.set(0.42, 0, 0);
  all.add(tip);
  return all;
}
function book(T) {
  const all = new T.Group();
  const top = new T.Group();
  const cover = paint(T, '#2f6fe0', 0.42);
  const front = paint(T, '#ffffff', 0.45);
  front.map = picture(T, 256, 360, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#3d86ff');
    g.addColorStop(1, '#1f4fb8');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#ffe08a';
    c.lineWidth = 7;
    c.strokeRect(20, 20, W - 40, H - 40);
    c.fillStyle = '#ffe08a';
    c.beginPath();
    for (let k = 0; k < 10; k++) c.lineTo(W / 2 + Math.sin((k * Math.PI) / 5) * (k % 2 ? 24 : 58), 142 - Math.cos((k * Math.PI) / 5) * (k % 2 ? 24 : 58));
    c.fill();
    c.fillRect(64, 236, W - 128, 13);
    c.fillRect(84, 264, W - 168, 10);
  });
  top.add(mesh(T, new T.BoxGeometry(1.42, 1.98, 0.3), paint(T, '#fffaf0', 0.9), [0.03, 0, 0]));
  for (const s of [-1, 1]) top.add(mesh(T, new T.BoxGeometry(1.56, 2.12, 0.05), cover, [0, 0, s * 0.18]));
  top.add(mesh(T, new T.BoxGeometry(0.06, 2.12, 0.4), cover, [-0.76, 0, 0]), mesh(T, new T.PlaneGeometry(1.54, 2.1), front, [0, 0, 0.208]));
  top.position.set(-0.25, 0.55, 0.28);
  top.rotation.set(-0.1, 0.12, 0.16);
  all.add(top);
  return all;
}
function bottle(T) {
  const all = new T.Group();
  const V = (x, y) => new T.Vector2(x, y);
  const glass = new T.MeshStandardMaterial({ color: '#46c6ee', roughness: 0.1, metalness: 0.1, envMapIntensity: 1.9, transparent: true, opacity: 0.88 });
  all.add(mesh(T, new T.LatheGeometry([V(0, -0.95), V(0.3, -0.95), V(0.34, -0.9), V(0.34, 0.35), V(0.33, 0.5), V(0.2, 0.72), V(0.18, 0.8)], 28), glass));
  const band = new T.MeshStandardMaterial({ map: picture(T, 512, 128, (c, W, H) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#ff6fa5';
    c.fillRect(0, 0, W, 14);
    c.fillRect(0, H - 14, W, 14);
    c.fillStyle = '#46c6ee';
    for (let k = 0; k < 6; k++) {
      c.beginPath();
      c.moveTo(42 + k * 85, 30);
      c.bezierCurveTo(80 + k * 85, 76, 66 + k * 85, 98, 42 + k * 85, 98);
      c.bezierCurveTo(18 + k * 85, 98, 4 + k * 85, 76, 42 + k * 85, 30);
      c.fill();
    }
  }), roughness: 0.5 });
  all.add(mesh(T, new T.CylinderGeometry(0.35, 0.35, 0.46, 28, 1, true), band, [0, 0.12, 0]));
  all.add(mesh(T, new T.CylinderGeometry(0.21, 0.22, 0.28, 20), paint(T, '#ff6fa5', 0.4), [0, 0.92, 0]), mesh(T, new T.CylinderGeometry(0.08, 0.1, 0.16, 12), paint(T, '#ffffff', 0.4), [0, 1.13, 0]));
  return all;
}
export const held = (T, kind) => [null, bag, umbrella, flowers, book, bottle][kind](T);
