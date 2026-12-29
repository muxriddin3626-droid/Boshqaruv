// Trassa atrofi uchun chizilgan rasmlar: asfalt, yer, daraxtlar, tog'lar, bulutlar.
// Fayl yuklanmaydi: hammasi telefonning o'zida bir marta chiziladi.
import { weld, picture } from './hajm.js';
import { tiles } from './sahna.js';

const rand = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const hash = (x, y) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// Takrorlanadigan silliq shovqin: x bo'ylab har wrap birlikda boshiga ulanadi.
function noise(x, y, wrap) {
  const [a, b] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - a, y - b].map((t) => t * t * (3 - 2 * t));
  const p = (i, j) => hash((((a + i) % wrap) + wrap) % wrap, b + j);
  return (p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - v) + (p(0, 1) * (1 - u) + p(1, 1) * u) * v;
}
function layers(x, y, wrap, n = 4) {
  let [sum, amp, all] = [0, 1, 0];
  for (let k = 0; k < n; k++) {
    sum += noise(x * 2 ** k, y * 2 ** k + k * 19, wrap * 2 ** k) * amp;
    all += amp;
    amp *= 0.5;
  }
  return sum / all;
}
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

// Asfalt: 9.3 m eniga, 24 m bo'yiga. Chiziqlari, g'ildirak izi, yoriq va yamoqlari bilan.
export const asphalt = (T, tone, line) => tiles(T, 512, 1024, (c) => {
  const r = rand(77);
  c.fillStyle = tone;
  c.fillRect(0, 0, 512, 1024);
  // G'ildirak yurgan joylar to'qroq va silliqroq
  for (const x of [58, 128, 220, 292, 384, 454]) {
    const g = c.createLinearGradient(x - 30, 0, x + 30, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,.2)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - 30, 0, 60, 1024);
  }
  for (let k = 0; k < 15000; k++) {
    const v = r();
    c.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.06 + v * 0.24})` : `rgba(255,255,255,${(v - 0.5) * 0.3})`;
    c.fillRect(r() * 512, r() * 1024, 0.8 + r() * 1.2, 0.8 + r() * 1.8);
  }
  c.fillStyle = 'rgba(0,0,0,.1)'; // yamoqlar
  for (const [x, y, w, h] of [[190, 120, 92, 150], [26, 640, 110, 96]]) c.fillRect(x, y, w, h);
  c.strokeStyle = 'rgba(0,0,0,.2)';
  for (let k = 0; k < 7; k++) {
    c.lineWidth = 1 + r() * 1.4;
    c.beginPath();
    let [x, y] = [r() * 512, 60 + r() * 700];
    c.moveTo(x, y);
    for (let q = 0; q < 9; q++) c.lineTo((x += (r() - 0.5) * 38), (y += 10 + r() * 16));
    c.stroke();
  }
  const paintLine = (x, w, y, h) => {
    c.fillStyle = line;
    c.globalAlpha = 0.88;
    c.fillRect(x - w / 2, y, w, h);
    c.globalAlpha = 1;
    // Bo'yoq joy-joyida yeyilgan
    for (let k = 0; k < h / 2.4; k++) {
      c.fillStyle = tone;
      c.globalAlpha = 0.5;
      c.fillRect(x - w / 2 + r() * w, y + r() * h, 1 + r() * 2.4, 1 + r() * 4);
    }
    c.globalAlpha = 1;
  };
  for (const q of [-1, 1]) {
    paintLine(256 + q * 232, 9, 0, 1024);
    for (const y of [60, 572]) paintLine(256 + q * 77, 8, y, 210);
  }
});
// Yer: qum, qor yoki o't. Ranglar oralig'ida mayda dog'lar.
export const soil = (T, dark, light) => tiles(T, 256, 256, (c) => {
  const image = c.createImageData(256, 256);
  const [a, b] = [rgb(dark), rgb(light)];
  for (let k = 0; k < 65536; k++) {
    const [x, y] = [k % 256, k >> 8];
    // Ikki tomonga ham ulanishi uchun chetlari aralashtiriladi
    const v = layers(x / 32, y / 32, 8, 3) * (1 - y / 256) + layers(x / 32, y / 32 - 8, 8, 3) * (y / 256);
    const tone = mix(a, b, Math.min(1, Math.max(0, (v - 0.25) * 1.7 + (hash(x, y) - 0.5) * 0.35)));
    image.data.set([...tone, 255], k * 4);
  }
  c.putImageData(image, 0, 0);
});
export const kerb = (T) => tiles(T, 32, 128, (c) => {
  for (const [y, tone] of [[0, '#d9dcde'], [64, '#b3221f']]) {
    c.fillStyle = tone;
    c.fillRect(0, y, 32, 64);
  }
  const r = rand(9);
  for (let k = 0; k < 260; k++) {
    c.fillStyle = `rgba(20,20,20,${r() * 0.22})`;
    c.fillRect(r() * 32, r() * 128, 2 + r() * 5, 1 + r() * 7);
  }
});
// Temir to'siq: to'lqinli list, yuqoridan yorug' tushadi.
export const rail = (T) => tiles(T, 64, 64, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 64);
  for (const [at, tone] of [[0, '#e3e8ec'], [0.16, '#aab2b8'], [0.3, '#707980'], [0.46, '#c9d0d5'], [0.56, '#d5dbdf'], [0.7, '#7a838a'], [0.86, '#a3abb1'], [1, '#565e64']]) g.addColorStop(at, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = 'rgba(40,45,50,.5)';
  c.fillRect(0, 0, 1, 64);
});

// ---------- Daraxtlar ----------
const leafy = (c, r, cx, cy, rx, ry, tones, n) => {
  for (let k = 0; k < n; k++) {
    const a = r() * 6.283;
    const d = Math.sqrt(r());
    const [x, y] = [cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry];
    // Tepasi va chap tomoni yorug'roq
    const up = 0.5 - (y - cy) / ry / 2 - (x - cx) / rx / 5 + (r() - 0.5) * 0.45;
    c.fillStyle = tones[Math.max(0, Math.min(tones.length - 1, Math.floor(up * tones.length)))];
    c.beginPath();
    c.ellipse(x, y, 2.5 + r() * 4, 1.6 + r() * 2.6, r() * 3, 0, 7);
    c.fill();
  }
};
const drawn = {
  broad(c, seed) {
    const r = rand(seed);
    c.strokeStyle = '#3a2c20';
    for (const [w, x, y] of [[13, 128, 200], [7, 92, 150], [7, 166, 140]]) {
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(128, 380);
      c.quadraticCurveTo(128, 270, x, y);
      c.stroke();
    }
    const tones = ['#10220f', '#1b3618', '#2a4d22', '#3e682f', '#567f3d'];
    for (const [x, y, a, b] of [[128, 120, 92, 88], [78, 176, 66, 60], [180, 172, 66, 62], [128, 196, 88, 54]]) leafy(c, r, x, y, a, b, tones, 620);
  },
  pine(c, seed, snow) {
    const r = rand(seed);
    c.fillStyle = '#3b2a1e';
    c.fillRect(121, 320, 14, 64);
    const tones = ['#0d2420', '#15342b', '#1f4738', '#2d5c46'];
    for (let y = 14; y < 352; y += 5) {
      const layer = ((y * 1.0) % 46) / 46;
      const half = (y / 352) * 104 * (0.62 + layer * 0.42);
      for (let k = 0; k < 9 + half / 4; k++) {
        const x = (r() * 2 - 1) * half;
        const low = 9 + r() * 13;
        const white = snow && r() < 0.62 - layer * 0.52;
        c.strokeStyle = white ? ['#ffffff', '#e4eef6', '#c7d8e6'][Math.floor(r() * 3)] : tones[Math.min(3, Math.floor((1 - layer) * 2.4 + r() * 1.8 + (x < 0 ? 0.4 : 0)))];
        c.lineWidth = white ? 3.4 : 2.6;
        c.beginPath();
        c.moveTo(128 + x, y);
        c.lineTo(128 + x * 1.1 + Math.sign(x) * 4, y + low);
        c.stroke();
      }
    }
  },
  palm(c, seed) {
    const r = rand(seed);
    const lean = (r() - 0.5) * 46;
    for (let y = 384; y > 104; y -= 4) {
      const t = (384 - y) / 280;
      const x = 128 + lean * t * t;
      c.fillStyle = Math.floor(y / 4) % 3 ? '#8a6a48' : '#5e452d';
      c.fillRect(x - 8 + t * 3, y, 16 - t * 6, 5);
      c.fillStyle = 'rgba(0,0,0,.22)';
      c.fillRect(x + 1, y, 7 - t * 3, 5);
    }
    const [hx, hy] = [128 + lean, 106];
    for (let k = 0; k < 17; k++) {
      const a = -3.5 + (k / 16) * 3.86 + (r() - 0.5) * 0.15;
      const long = 84 + r() * 34;
      let [x, y, turn] = [hx, hy, a];
      const green = ['#2f5a25', '#41722e', '#5a8c3a', '#23471d'][k % 4];
      for (let q = 0; q < 26; q++) {
        const t = q / 26;
        turn += (Math.cos(turn) >= 0 ? 1 : -1) * 0.052;
        x += (Math.cos(turn) * long) / 26;
        y += (Math.sin(turn) * long) / 26;
        c.strokeStyle = green;
        c.lineWidth = 2.2;
        const leaf = 24 * Math.sin(Math.PI * (0.12 + t * 0.86));
        for (const s of [-1, 1]) {
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + Math.cos(turn + s * 1.0) * leaf, y + Math.sin(turn + s * 1.0) * leaf + 5);
          c.stroke();
        }
      }
    }
  },
  bush(c, seed) {
    const r = rand(seed);
    leafy(c, r, 128, 330, 104, 46, ['#4a4a2a', '#66653a', '#83804c', '#9d9a62'], 900);
  },
};
// Ikkita tik rasm krest qilib qo'yiladi: har tomondan hajmli ko'rinadi, uchburchagi esa to'rttagina.
export function tree(T, kind, tint, seed = 5) {
  const map = picture(T, 256, 384, (c) => drawn[kind.replace('*', '')](c, seed * 131 + 7, kind.endsWith('*')));
  const plane = (turn) => [new T.PlaneGeometry(4.6, 6.9).translate(0, 3.4, 0).rotateY(turn), [0, 0, 0]];
  return [weld(T, [plane(0.35), plane(0.35 + Math.PI / 2)]), new T.MeshBasicMaterial({ map, color: tint, alphaTest: 0.42, side: T.DoubleSide })];
}

// ---------- Ufq ----------
// Tog' tizmalari nuqtama-nuqta soyalanadi. list: [{ base, high, scale, light, shade, haze, snow, seed }], hammasi 1024 x 256 rasmda.
export function range(c, list, haze) {
  const [W, H] = [1024, 256];
  const image = c.getImageData(0, 0, W, H);
  const far = rgb(haze);
  for (const m of list) {
    const [light, dark, cap] = [rgb(m.light), rgb(m.shade), m.snow && rgb('#f7fbff')];
    for (let x = 0; x < W; x++) {
      const ridge = 1 - Math.abs(layers((x / W) * m.scale, m.seed, m.scale, 5) * 2 - 1);
      const top = Math.round(H - m.base - m.high * ridge ** 1.4);
      for (let y = Math.max(0, top); y < H; y++) {
        const [u, v] = [(x / W) * m.scale * 5, (y / H) * 9 + m.seed];
        const d = layers(u, v, m.scale * 5, 3) - layers(u + 0.32, v + 0.12, m.scale * 5, 3);
        let tone = mix(dark, light, Math.min(1, Math.max(0, 0.5 + d * 2.4)));
        if (cap) {
          const line = (y - top) / m.high + (noise(u * 3, v * 3, m.scale * 15) - 0.5) * 0.3;
          if (line < 0.34) tone = mix(tone, mix(cap, rgb('#8fb0d2'), Math.max(0, 0.4 - d * 3)), Math.min(1, (0.34 - line) * 7));
        }
        tone = mix(tone, far, Math.min(0.92, m.haze + ((y - H * 0.5) / H) * 0.9 * (y > H * 0.5)));
        image.data.set([...tone, 255], (y * W + x) * 4);
      }
    }
  }
  c.putImageData(image, 0, 0);
}
export function clouds(c, color, seed, n) {
  const r = rand(seed);
  for (let k = 0; k < n; k++) {
    const [x, y, size] = [120 + r() * 780, 46 + r() * 50, 22 + r() * 26];
    for (let q = 0; q < 26; q++) {
      const [a, b, s] = [x + (r() - 0.5) * size * 4.4, y - r() * size * 0.55 * Math.sin((q / 26) * 3.14), size * (0.25 + r() * 0.4)];
      const g = c.createRadialGradient(a, b, 0, a, b, s);
      g.addColorStop(0, `rgba(${color},.2)`);
      g.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = g;
      c.fillRect(a - s, b - s, s * 2, s * 2);
    }
  }
}
// Mashina bo'yog'ida aks etadigan osmon, ufq va yer.
export function mirror(w, [top, mid, low], earth, power) {
  const { T } = w;
  const room = new T.Scene();
  const map = picture(T, 512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    for (const [at, tone] of [[0, top], [0.32, mid], [0.49, low], [0.51, earth], [1, earth]]) g.addColorStop(at, tone);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    // Quyosh va yon chiroqlar bo'yoqda yaltirab ko'rinadi
    for (const [x, y, s] of [[150, 60, 34], [400, 82, 22]]) {
      const q = c.createRadialGradient(x, y, 0, x, y, s);
      q.addColorStop(0, '#fff');
      q.addColorStop(0.4, 'rgba(255,255,255,.8)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = q;
      c.fillRect(x - s, y - s, s * 2, s * 2);
    }
  });
  const ball = new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ map, side: T.BackSide, toneMapped: false }));
  ball.material.color.setScalar(power);
  room.add(ball);
  const maker = new T.PMREMGenerator(w.out);
  const { texture } = maker.fromScene(room, 0.01);
  maker.dispose();
  map.dispose();
  return texture;
}
