// Moda bellashuvi matolari (3D): atlas, denim, trikotaj, gipyur, mo'yna, charm... Naqshlar shu yerda chiziladi.
import { picture } from './hajm.js';
import { dice } from './soch3.js';

const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
// t > 0 oqartiradi, t < 0 qoraytiradi
export const tint = (hex, t) => `#${rgb(hex).map((v) => Math.round(v + ((t > 0 ? 255 : 0) - v) * Math.abs(t)).toString(16).padStart(2, '0')).join('')}`;
const DARK = '#34304a';
const tiles = new Map(); // bir marta chizilgan naqsh qayta ishlatiladi
let owner = null;

// Takrorlanadigan naqsh. size - bitta katak necha dm.
function tile(T, name, size, W, H, draw) {
  if (owner !== T) tiles.clear();
  owner = T;
  if (!tiles.has(name)) {
    const t = picture(T, W, H, draw);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(1 / size, W / H / size);
    t.anisotropy = 8;
    tiles.set(name, t);
    if (tiles.size > 26) {
      const [old, x] = tiles.entries().next().value;
      x.dispose();
      tiles.delete(old);
    }
  }
  return tiles.get(name);
}
const flat = (T, name, size, W, H, draw) => {
  const t = tile(T, name, size, W, H, draw);
  t.colorSpace = '';
  return t;
};
const grain = (T) => flat(T, 'iplik', 0.5, 128, 128, (c) => {
  c.fillStyle = '#808080';
  c.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) {
    c.fillStyle = (x + y) % 8 ? '#959595' : '#6b6b6b';
    c.fillRect(x, y, 4, 4);
  }
});
const twill = (T) => flat(T, 'qiya', 0.4, 128, 128, (c) => {
  c.fillStyle = '#777';
  c.fillRect(0, 0, 128, 128);
  c.strokeStyle = '#aaa';
  c.lineWidth = 5;
  for (let k = -128; k < 256; k += 16) {
    c.beginPath();
    c.moveTo(k, 0);
    c.lineTo(k + 128, 128);
    c.stroke();
  }
});
const knit = (T) => flat(T, 'trikotaj', 0.62, 256, 256, (c) => {
  c.fillStyle = '#3c3c3c';
  c.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) for (let y = -16; y < 272; y += 21.333) for (const s of [-1, 1]) {
    const g = c.createLinearGradient(x + 16, 0, x + 16 + s * 15, 0);
    g.addColorStop(0, '#9a9a9a');
    g.addColorStop(0.55, '#fff');
    g.addColorStop(1, '#6a6a6a');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x + 16 + s * 7.5, y + 10, 6.6, 15, s * 0.5, 0, 7);
    c.fill();
  }
});
const rib = (T) => flat(T, 'rezinka', 0.5, 128, 32, (c) => {
  const g = c.createLinearGradient(0, 0, 32, 0);
  for (let x = 0; x < 128; x++) {
    const v = Math.round(90 + 165 * Math.abs(Math.sin((x / 32) * Math.PI)) ** 0.7);
    c.fillStyle = `rgb(${v},${v},${v})`;
    c.fillRect(x, 0, 1, 32);
  }
  return g;
});

// Atlas (ikat): cheti yoyilgan romb va bodom naqshlari.
const ikat = (T, color) => tile(T, `atlas${color}`, 2.02, 512, 768, (c, W, H) => {
  const gold = '#ffd23f';
  const rich = color === '#f7f3ff' ? '#e0344c' : color === DARK ? '#e0344c' : color === '#ffc533' ? '#d92e4a' : tint(color, -0.5);
  const lite = tint(color, 0.82);
  c.fillStyle = color;
  c.fillRect(0, 0, W, H);
  const rnd = dice(9);
  // Har ustun ingichka iplardan: naqsh cheti tishli chiqadi.
  const band = (x0, wide, top, col, half) => {
    c.fillStyle = col;
    for (let x = -wide; x <= wide; x += 2) {
      const h = half(Math.abs(x) / wide);
      if (h <= 0) continue;
      const j = (rnd() - 0.5) * 26;
      const y = top - h + j;
      for (const [dx, dy] of [[0, 0], [W, 0], [-W, 0], [0, H], [0, -H]]) c.fillRect(x0 + x + dx, y + dy, 2.2, h * 2 + (rnd() - 0.5) * 16);
    }
  };
  const motif = (x, y, k) => {
    band(x, 104 * k, y, lite, (t) => 178 * k * (1 - t));
    band(x, 82 * k, y, rich, (t) => 146 * k * (1 - t));
    band(x, 56 * k, y, gold, (t) => 104 * k * (1 - t));
    band(x, 32 * k, y, color, (t) => 66 * k * (1 - t));
    band(x, 13 * k, y, lite, (t) => 34 * k * (1 - t));
  };
  motif(128, 192, 1);
  motif(384, 576, 1);
  for (const [x, y] of [[384, 192], [128, 576]]) {
    band(x, 40, y, gold, (t) => 120 * Math.sqrt(1 - t));
    band(x, 28, y, rich, (t) => 100 * Math.sqrt(1 - t));
    band(x, 11, y, lite, (t) => 74 * Math.sqrt(1 - t));
    for (const s of [-1, 1]) {
      band(x + s * 72, 17, y - 60, lite, (t) => 40 * Math.sqrt(1 - t));
      band(x + s * 72, 17, y + 60, rich, (t) => 40 * Math.sqrt(1 - t));
    }
  }
  c.globalAlpha = 0.06;
  c.fillStyle = '#000';
  for (let x = 0; x < W; x += 4) c.fillRect(x, 0, 1.5, H);
  c.globalAlpha = 1;
});
const lace = (T) => tile(T, 'gipyur', 0.95, 512, 512, (c, W) => {
  c.fillStyle = '#c9c9c9';
  c.fillRect(0, 0, W, W);
  c.strokeStyle = 'rgba(255,255,255,.6)';
  c.lineWidth = 2;
  for (let k = -W; k < W * 2; k += 16) for (const s of [1, -1]) {
    c.beginPath();
    c.moveTo(k, 0);
    c.lineTo(k + s * W, W);
    c.stroke();
  }
  c.strokeStyle = c.fillStyle = '#fff';
  const rose = (x, y, r) => {
    for (let k = 0; k < 6; k++) {
      c.save();
      c.translate(x, y);
      c.rotate((k * Math.PI) / 3);
      c.beginPath();
      c.ellipse(0, -r * 0.58, r * 0.3, r * 0.44, 0, 0, 7);
      c.fill();
      c.restore();
    }
    c.fillStyle = '#d9d9d9';
    c.beginPath();
    c.arc(x, y, r * 0.2, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
  };
  for (const [x, y, r] of [[128, 128, 84], [384, 384, 84], [384, 128, 48], [128, 384, 48]]) rose(x, y, r);
  c.lineWidth = 7;
  for (const [x, y] of [[0, 0], [256, 256], [0, 256], [256, 0]]) {
    c.beginPath();
    c.arc(x + 128, y + 128, 104, 0.3, 2.4);
    c.stroke();
  }
});
const glitter = (T) => tile(T, 'yaltir', 1.5, 512, 512, (c, W) => {
  c.fillStyle = 'rgba(255,255,255,.34)';
  c.fillRect(0, 0, W, W);
  const rnd = dice(4);
  for (let k = 0; k < 420; k++) {
    const r = 1.2 + rnd() ** 3 * 5;
    c.fillStyle = `rgba(255,${240 + rnd() * 15},${215 + rnd() * 40},${0.55 + rnd() * 0.45})`;
    c.beginPath();
    c.arc(rnd() * W, rnd() * W, r, 0, 7);
    c.fill();
  }
});
const dots = (T, color) => tile(T, `nuqta${color}`, 0.95, 256, 256, (c, W) => {
  c.fillStyle = color;
  c.fillRect(0, 0, W, W);
  c.fillStyle = color === '#f7f3ff' ? '#ff6fa5' : '#fff';
  for (const [x, y] of [[64, 64], [192, 192]]) {
    c.beginPath();
    c.arc(x, y, 23, 0, 7);
    c.fill();
  }
});
const denim = (T) => tile(T, 'jinsi', 0.9, 512, 512, (c, W) => {
  c.fillStyle = '#4a74b4';
  c.fillRect(0, 0, W, W);
  const rnd = dice(6);
  for (let k = 0; k < 9000; k++) {
    c.fillStyle = rnd() < 0.5 ? 'rgba(225,236,255,.16)' : 'rgba(16,30,70,.2)';
    c.fillRect(rnd() * W, rnd() * W, 1.6, 4 + rnd() * 12);
  }
  c.strokeStyle = 'rgba(20,40,85,.16)';
  for (let k = -W; k < W; k += 6) {
    c.beginPath();
    c.moveTo(k, 0);
    c.lineTo(k + W, W);
    c.stroke();
  }
});
const plaid = (T, base) => tile(T, `katak${base}`, 1.15, 512, 512, (c, W) => {
  c.fillStyle = base;
  c.fillRect(0, 0, W, W);
  for (const [at, w, col] of [[0, 150, tint(base, -0.4)], [220, 26, tint(base, 0.6)], [300, 70, tint(base, 0.24)], [420, 16, '#ffd98a']]) {
    c.globalAlpha = 0.5;
    c.fillStyle = col;
    c.fillRect(at, 0, w, W);
    c.fillRect(0, at, W, w);
  }
  c.globalAlpha = 1;
});
const plush = (T) => flat(T, 'moyna', 0.8, 256, 256, (c, W) => {
  c.fillStyle = '#888';
  c.fillRect(0, 0, W, W);
  const rnd = dice(12);
  for (let k = 0; k < 2600; k++) {
    const v = Math.round(60 + rnd() * 195);
    c.strokeStyle = `rgb(${v},${v},${v})`;
    c.lineWidth = 1.5;
    const [x, y, a] = [rnd() * W, rnd() * W, rnd() * 6.3];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
    c.stroke();
  }
});
// Kiyimga bosilgan bitta rasm (yurak, zanjir).
const print = (T, name, W, H, draw) => {
  const t = tile(T, name, 1, W, H, draw);
  t.repeat.set(1, 1);
  return t;
};

const std = (T, color, rough, more) => new T.MeshStandardMaterial({ color, roughness: rough, vertexColors: true, side: T.DoubleSide, ...more });
const gold = (T) => std(T, '#e9b850', 0.24, { metalness: 1, envMapIntensity: 2.4 });

// Kiyim qismlari: raqami - kiyim.py dagi zona.
export function fabrics(T, kind, color) {
  const night = color === DARK;
  const d = tint(color, night ? 0.22 : -0.24);
  const cotton = (c, rough = 0.85) => std(T, c, rough, { bumpMap: grain(T), bumpScale: 0.35 });
  switch (kind) {
    case 0: {
      const shine = { envMapIntensity: 1.35, metalness: 0.12 };
      return [
        std(T, color, 0.34, shine), std(T, tint(color, 0.18), 0.7, { map: lace(T) }), std(T, color, 0.36, shine),
        std(T, tint(color, 0.62), 0.35, { map: glitter(T), transparent: true, depthWrite: false, envMapIntensity: 1.6 }), gold(T),
        std(T, '#f4fbff', 0.05, { metalness: 0.4, envMapIntensity: 3 }),
      ];
    }
    case 1: return [std(T, '#fff', 0.38, { map: ikat(T, color), envMapIntensity: 1.3 }), std(T, '#f0b93a', 0.42, { metalness: 0.45, envMapIntensity: 1.5 }), std(T, '#ffd84d', 0.45), std(T, '#d98f1f', 0.5, { metalness: 0.3 })];
    case 2: return [std(T, '#fff', 0.72, { map: dots(T, color) }), std(T, color === '#f7f3ff' ? '#ffb3cf' : tint(color, 0.55), 0.75), std(T, color === '#f7f3ff' ? '#ff6fa5' : d, 0.4)];
    case 3: return [cotton(color), cotton(d), std(T, '#fff', 0.88, { map: denim(T), bumpMap: twill(T), bumpScale: 0.3 }), std(T, '#c5d8f6', 0.9, { map: denim(T) }), std(T, '#fff', 0.7, { transparent: true, map: print(T, `yurak${color}`, 256, 256, (c) => {
      c.fillStyle = color === '#f7f3ff' ? '#ff5d94' : '#fff';
      c.beginPath();
      c.moveTo(128, 214);
      c.bezierCurveTo(-14, 118, 42, 24, 128, 84);
      c.bezierCurveTo(214, 24, 270, 118, 128, 214);
      c.fill();
    }) })];
    case 4: {
      const pants = night ? '#5a5276' : '#2d2a3d';
      return [cotton(color, 0.62), std(T, d, 0.8, { bumpMap: rib(T), bumpScale: 1.4 }), cotton('#f7f7fb', 0.6), cotton(pants, 0.75), std(T, '#fff', 0.5, { transparent: true, map: print(T, `zanjir${color}`, 64, 1024, (c, W, H) => {
        c.fillStyle = d;
        c.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 12) {
          c.fillStyle = '#e9ebf2';
          c.fillRect(20, y, 13, 6);
          c.fillRect(31, y + 6, 13, 6);
        }
        c.fillStyle = '#cfd3de';
        c.fillRect(22, 20, 20, 46);
      }) })];
    }
    case 5: return [std(T, color, 0.95, { bumpMap: twill(T), bumpScale: 0.7 }), std(T, '#fffaf4', 1, { bumpMap: plush(T), bumpScale: 2.2 }), std(T, night ? '#8a7fae' : tint(color, -0.52), 0.42), gold(T), gold(T), std(T, d, 0.9)];
    case 6: return [std(T, color, 0.8, { bumpMap: twill(T), bumpScale: 0.35 }), std(T, '#ffffff', 0.6), std(T, d, 0.45), std(T, color, 0.8, { bumpMap: twill(T), bumpScale: 0.35 }), gold(T)];
    default: {
      const k = night ? '#d13a55' : '#4a4270';
      return [std(T, color, 0.95, { bumpMap: knit(T), bumpScale: 3 }), std(T, d, 0.95, { bumpMap: rib(T), bumpScale: 2 }), std(T, '#fff', 0.85, { map: plaid(T, k) })];
    }
  }
}
export function soles(T, kind, color) {
  const skin = { envMapIntensity: 1.4 };
  const dark = std(T, '#2a2230', 0.7);
  switch (kind) {
    case 0: return [std(T, color, 0.5, skin), std(T, '#ffffff', 0.6), std(T, tint(color, 0.6), 0.5), std(T, '#ffffff', 0.8)];
    case 1: return [std(T, color, 0.12, { envMapIntensity: 1.9 }), dark];
    case 2: return [std(T, color, 0.36, skin), dark, std(T, tint(color, 0.35), 0.6)];
    case 3: return [std(T, color, 0.35, skin), std(T, '#c99a62', 0.75), gold(T)];
    default: return [std(T, color, 0.42, skin), std(T, '#6b4a3a', 0.8), std(T, tint(color, 0.5), 0.35)];
  }
}
