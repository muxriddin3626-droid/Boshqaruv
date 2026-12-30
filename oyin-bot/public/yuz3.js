// Haqiqiyga o'xshash qiz yuzi (3D): bosh shakli, teri, makiyaj, ko'z va kiprik. Makiyaj saloni va Moda bellashuvida ishlaydi.
// Yuz shakli: MakeHuman (CC0), teri va bo'yoq o'zimizniki.
import { mesh, picture } from './hajm.js';
import { hairline, aim, dice } from './soch3.js';
import { SHADOWS, LIPS, CHEEKS } from './yuzcha.js';

const FILE = 'makiyaj-1.bin';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const soft = (k) => k * k * (3 - 2 * k);
let data = null;
let ready = null;

async function fetchHead() {
  const raw = await fetch(FILE).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`salon ${r.status}`))));
  const long = new DataView(raw).getUint32(0, true);
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long)));
  const base = 4 + long;
  const parts = {};
  for (const [name, p] of Object.entries(info.parts)) {
    let at = base + p.at;
    const take = (Kind, count) => {
      const a = new Kind(raw, at, count);
      at += Math.ceil(a.byteLength / 4) * 4;
      return a;
    };
    const part = { n: p.n, pos: Float32Array.from(take(Int16Array, p.n * 3), (v) => (v / 32767) * 4), nor: Float32Array.from(take(Int16Array, p.n * 3), (v) => v / 32767), uv: Float32Array.from(take(Uint16Array, p.n * 2), (v) => v / 65535), tri: take(Uint16Array, p.f * 3), morph: {} };
    for (const [key, count, from] of p.m) {
      at = base + from;
      part.morph[key] = { at: take(Uint16Array, count), move: Float32Array.from(take(Int16Array, count * 3), (v) => (v / 32767) * 1.2) };
    }
    parts[name] = part;
  }
  data = { info, parts };
}
export const face3 = () => (ready ||= fetchHead().catch(() => new Promise((r) => setTimeout(r, 1500)).then(fetchHead)).then(() => true, () => {
  ready = null;
  return false;
}));

// Mijozlar: har birining yuzi, terisi va ko'zi boshqacha. [teri, qosh, ko'z, yuz shakli]
export const CLIENTS = [
  ['#e2ab8d', '#3a2519', '#6b4022', {}],
  ['#d79a78', '#2a1b15', '#4a2c18', { yumaloq: 0.7 }],
  ['#ebb99d', '#5a3a26', '#5b7f4e', { uchburchak: 0.8 }],
  ['#e6b195', '#231917', '#46708f', { olmos: 0.8 }],
  ['#cc8c68', '#251812', '#5b3519', { olmos: 0.5, uchburchak: 0.4 }],
  ['#dfa585', '#33211a', '#6b4a2a', { yumaloq: 0.35, uchburchak: 0.5 }],
];

// Shakl chetini yumshatish: kichik rasmga chizib, kattalashtiriladi (hamma telefonda ishlaydi).
const pads = {};
export function blur(c, size, by, alpha, draw) {
  const s = Math.max(48, Math.round(size / by));
  const [a, b] = [0, 1].map((k) => {
    const pad = (pads[`${k}${s}`] ||= document.createElement('canvas'));
    pad.width = pad.height = k ? Math.max(24, s >> 1) : s;
    return pad;
  });
  const x = a.getContext('2d');
  x.setTransform(s / size, 0, 0, s / size, 0, 0);
  draw(x);
  const y = b.getContext('2d');
  y.imageSmoothingQuality = 'high';
  y.drawImage(a, 0, 0, b.width, b.height);
  c.save();
  c.globalAlpha *= alpha;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(b, 0, 0, size, size);
  c.restore();
}
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const shade = (hex, k) => `rgb(${rgb(hex).map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))).join()})`;
export const headData = () => data;

// Qaytadi: bosh haqida ma'lumot, teri bo'yoqlari va ko'z-kiprik guruhi (inside, bosh o'qida).
export function yuz(T, size = 2048) {
  const { info, parts } = data;
  const src = parts.bosh;
  const [ex, ey, ez, er] = info.eye;
  const inside = new T.Group();

  // ---------- Bosh shakli haqida ma'lumot ----------
  const C = [0, 0.2, 0.35];
  const [AZ, EL] = [48, 25];
  const grid = new Float32Array(AZ * EL);
  {
    const list = [];
    for (let i = 0; i < src.n; i++) {
      const p = [src.pos[i * 3] - C[0], src.pos[i * 3 + 1] - C[1], src.pos[i * 3 + 2] - C[2]];
      const r = Math.hypot(...p);
      // Quloq, og'iz ichi va bo'yin hisobga kirmaydi.
      if (src.pos[i * 3 + 1] < -1.02 || (Math.abs(p[0]) > 0.7 && p[2] < 0.35 && p[1] < 0.3) || r < 0.6) continue;
      list.push([p[0] / r, p[1] / r, p[2] / r, r]);
    }
    for (let e = 0; e < EL; e++) for (let a = 0; a < AZ; a++) {
      const d = aim((a / AZ) * 360, (e / (EL - 1)) * 180 - 90);
      let [sum, all, near, best] = [0, 0, -2, 1];
      for (const q of list) {
        const k = q[0] * d[0] + q[1] * d[1] + q[2] * d[2];
        if (k > near) [near, best] = [k, q[3]];
        if (k < 0.985) continue;
        const f = Math.exp((k - 1) * 260);
        sum += f * q[3];
        all += f;
      }
      grid[e * AZ + a] = all > 0.02 ? sum / all : best;
    }
  }
  const skull = (d) => {
    const a = (((Math.atan2(d[0], d[2]) / Math.PI / 2 + 1) % 1) * AZ);
    const e = clamp((Math.asin(clamp(d[1], -1, 1)) / Math.PI + 0.5) * (EL - 1), 0, EL - 1.001);
    const [a0, e0] = [Math.floor(a) % AZ, Math.floor(e)];
    const [fa, fe] = [a - Math.floor(a), e - e0];
    const at = (x, y) => grid[y * AZ + (x % AZ)];
    return mix(mix(at(a0, e0), at(a0 + 1, e0), fa), mix(at(a0, e0 + 1), at(a0 + 1, e0 + 1), fa), fe);
  };
  // Shu x, y da yuz (yoki ko'krak) qancha oldinda.
  const front = (x, y) => {
    let [sum, all] = [0, 0];
    let top = -9;
    const near = [];
    for (let i = 0; i < src.n; i++) {
      const d = Math.hypot(src.pos[i * 3] - x, src.pos[i * 3 + 1] - y);
      if (d < 0.13 && src.nor[i * 3 + 2] > 0) near.push([d, src.pos[i * 3 + 2]]);
    }
    for (const n of near) top = Math.max(top, n[1]);
    for (const [d, z] of near) if (z > top - 0.16) {
      const f = Math.exp((-d * d) / 0.0016);
      sum += z * f;
      all += f;
    }
    return all ? sum / all : 0.6;
  };
  const head = { C, skull, front };

  // ---------- Teri va bo'yoq rasmi ----------
  const N = size;
  const U = (u, v) => [(u / 100) * N, (1 - v / 100) * N];
  const px = N / 100;
  const make = (n = N) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    return c;
  };
  const skin = make();
  const bare = make(); // makiyajsiz teri
  const wet = make(N / 2); // yaltiroqlik
  const tex = (c, color) => {
    const t = new T.CanvasTexture(c);
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const skinMap = tex(skin, true);
  const wetMap = tex(wet);
  const flesh = new T.MeshStandardMaterial({ map: skinMap, roughnessMap: wetMap, bumpMap: wetMap, bumpScale: 0.5, roughness: 1, metalness: 0, envMapIntensity: 1.15 });
  // Terining ichidan qizg'ish nur: soya joylar kulrang bo'lib qolmaydi.
  flesh.emissive = new T.Color('#ff7a55');
  flesh.emissiveMap = skinMap;
  flesh.emissiveIntensity = 0.075;
  const handSkin = new T.MeshStandardMaterial({ color: '#fff', roughness: 0.52, emissive: new T.Color('#ff7a55'), emissiveIntensity: 0.035 });

  const toUV = ([x, y, z]) => [50 + (Math.atan2(x, z) / 2.9) * 100, ((y + 1.45) / 2.6) * 100];
  // Yumilgan ko'z qovog'ining cheti (o'ng tomoni, u > 50).
  const lid = info['2'].map((p, k) => toUV(p.map((v, q) => v + info.y2[k][q])));
  const [inn, out] = [lid[0], lid[lid.length - 1]];
  const sides = (c, draw) => {
    for (const s of [1, -1]) {
      c.save();
      if (s < 0) {
        c.translate(N, 0);
        c.scale(-1, 1);
      }
      draw(s);
      c.restore();
    }
  };
  const line = (c, list) => list.forEach(([u, v], k) => c[k ? 'lineTo' : 'moveTo'](...U(u, v)));

  function strokes(c, color, people) {
    // Qosh: tuk-tuk.
    const rnd = dice(11 + people);
    blur(c, N, 26, 0.72, (x) => sides(x, () => {
      x.strokeStyle = color;
      x.lineWidth = px * 1.15;
      x.lineCap = 'round';
      x.beginPath();
      line(x, [[53.6, 63.4], [56.5, 64.8], [59.5, 65.5], [62.5, 64.6]]);
      x.stroke();
    }));
    sides(c, () => {
      c.strokeStyle = color;
      c.lineCap = 'round';
      for (let k = 0; k < 760; k++) {
        const t = rnd();
        const u = 53 + t * 12.4;
        const mid = 63.2 + 2.6 * Math.sin(Math.min(1, t * 1.18) * 2.3) - 2.6 * Math.max(0, t - 0.55);
        const th = 1.05 * (1 - t ** 1.9) * Math.min(1, 0.6 + t * 2) + 0.12;
        const v = mid + (rnd() * 2 - 1) * th;
        const a = (mix(74, -14, t ** 0.7) + (rnd() - 0.5) * 22) * (Math.PI / 180);
        const l = mix(0.9, 1.7, rnd());
        c.globalAlpha = mix(0.3, 0.8, rnd()) * Math.min(1, 0.5 + t * 3);
        c.lineWidth = px * mix(0.05, 0.095, rnd());
        c.beginPath();
        c.moveTo(...U(u, v));
        c.quadraticCurveTo(...U(u + Math.cos(a) * l * 0.6, v + Math.sin(a) * l * 0.7), ...U(u + Math.cos(a - 0.35) * l, v + Math.sin(a - 0.35) * l));
        c.stroke();
      }
      c.globalAlpha = 1;
    });
  }
  const spot = (x, u, v, ru, rv, color, turn = 0) => {
    x.save();
    x.translate(...U(u, v));
    x.rotate(turn);
    x.scale(1, rv / ru);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, ru * px);
    const [r, gg, b] = color.startsWith('#') ? rgb(color) : color.match(/\d+/g).map(Number);
    for (const [k, a] of [[0, 1], [0.35, 0.8], [0.7, 0.3], [1, 0]]) g.addColorStop(k, `rgba(${r},${gg},${b},${a})`);
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, ru * px, 0, 7);
    x.fill();
    x.restore();
  };
  function paintSkin(people) {
    const [tone, brow] = CLIENTS[people];
    const c = bare.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.fillStyle = tone;
    c.fillRect(0, 0, N, N);
    const rnd = dice(people * 9 + 1);
    // Teri tekis rang emas: dog'-dug', teshikcha va qizg'ish joylar.
    for (let k = 0; k < 900; k++) {
      c.globalAlpha = 0.035;
      spot(c, rnd() * 100, rnd() * 100, mix(1, 4, rnd()), mix(1, 4, rnd()), rnd() < 0.5 ? shade(tone, 0.45) : '#b5523f');
    }
    c.globalAlpha = 0.34;
    for (const u of [36.5, 63.5]) spot(c, u, 42, 9, 9, '#d9705c');
    c.globalAlpha = 0.3;
    spot(c, 50, 42.5, 5, 5, '#d0634f');
    spot(c, 50, 23, 7, 5, '#d47a63');
    c.globalAlpha = 0.24;
    for (const u of [42, 58]) spot(c, u, 51, 6, 3, '#a4586a');
    for (const u of [42.5, 57.5]) spot(c, u, 58.5, 6.5, 4, '#a8604e');
    c.globalAlpha = 0.28;
    spot(c, 50, 74, 15, 11, shade(tone, 0.5));
    spot(c, 50, 50, 1.7, 12, shade(tone, 0.6));
    c.globalAlpha = 1;
    for (let k = 0; k < 15000; k++) {
      const v = rnd();
      c.fillStyle = v < 0.55 ? 'rgba(120,55,40,.07)' : 'rgba(255,240,225,.075)';
      const s = mix(0.6, 1.9, rnd()) * (N / 2048);
      c.fillRect(rnd() * N, rnd() * N, s, s);
    }
    // Xol va sepkil.
    if (people === 2) for (let k = 0; k < 70; k++) {
      c.globalAlpha = mix(0.1, 0.32, rnd());
      spot(c, 50 + (rnd() - 0.5) * 34, 46 + (rnd() - 0.5) * 10, 0.28, 0.24, '#8a4a2c');
    }
    c.globalAlpha = 0.8;
    if (people % 2) spot(c, people === 1 ? 57.6 : 41, people === 1 ? 37 : 40, 0.42, 0.42, '#3a1f17');
    c.globalAlpha = 1;
    strokes(c, brow, people);
    const own = rgb(tone);
    handSkin.color.set(`rgb(${own.join()})`);
  }

  const lipPath = (x) => {
    const at = (u, v) => U(u, v);
    x.beginPath();
    x.moveTo(...at(44, 32.7));
    x.bezierCurveTo(...at(45.6, 34), ...at(47.3, 36.3), ...at(48.6, 36.6));
    x.bezierCurveTo(...at(49.3, 36.7), ...at(49.6, 36), ...at(50, 35.95));
    x.bezierCurveTo(...at(50.4, 36), ...at(50.7, 36.7), ...at(51.4, 36.6));
    x.bezierCurveTo(...at(52.7, 36.3), ...at(54.4, 34), ...at(56, 32.7));
    x.bezierCurveTo(...at(54.2, 30.4), ...at(52.7, 27.4), ...at(50, 27.3));
    x.bezierCurveTo(...at(47.3, 27.4), ...at(45.8, 30.4), ...at(44, 32.7));
    x.closePath();
  };

  // Terining o'z yaltirashi: bir marta chiziladi.
  let plain = null;
  function dull() {
    if (plain) return plain;
    plain = make(N / 2);
    const g = plain.getContext('2d');
    g.setTransform(0.5, 0, 0, 0.5, 0, 0);
    g.fillStyle = 'rgb(134,134,134)';
    g.fillRect(0, 0, N, N);
    // Peshona, burun, iyak va yonoq uchi salgina yaltiraydi.
    g.globalAlpha = 0.5;
    for (const [u, v, a, b] of [[50, 74, 13, 9], [50, 50, 2.4, 12], [50, 23.5, 5, 4], [36, 46, 6, 4], [64, 46, 6, 4]]) spot(g, u, v, a, b, 'rgb(98,98,98)');
    g.globalAlpha = 1;
    const rnd = dice(5);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(110,110,110,.35)' : 'rgba(165,165,165,.35)';
      g.fillRect(rnd() * N, rnd() * N, 3.4, 3.4);
    }
    return plain;
  }

  // k - har qism qancha surtilgani (0..1), shunda bo'yoq cho'tka ostida asta chiqadi.
  function make_up(look, hair, k = {}) {
    const [shadow, lash, lip, cheek, , style] = look;
    const c = skin.getContext('2d');
    const g = wet.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(bare, 0, 0);
    g.setTransform(0.5, 0, 0, 0.5, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(dull(), 0, 0, N, N);
    const p = (key) => soft(clamp(k[key] ?? 1));

    // Soch o'sgan joy: teriga asta qo'shilib ketadi.
    if (style !== 7) blur(c, N, 34, 0.75, (x) => {
      x.fillStyle = shade(hair, -0.45);
      x.beginPath();
      x.moveTo(0, 0);
      for (let az = -86; az <= 86; az += 4) {
        const d = aim(az, hairline(az) + 1);
        const r = skull(d);
        x.lineTo(...U(...toUV(d.map((v, i) => C[i] + v * r))));
      }
      x.lineTo(N, 0);
      x.fill();
    });

    // Yonoq
    const rouge = cheek ? CHEEKS[cheek] : '#e58a78';
    c.globalAlpha = cheek ? 0.37 * p('cheek') : 0.12;
    sides(c, () => {
      spot(c, 64.5, 44.5, 8.6, 5, rouge, -0.42);
      spot(c, 68.5, 47.5, 8, 3.4, rouge, -0.5);
    });
    c.globalAlpha = 1;
    if (cheek) {
      // Yonoq suyagidagi yog'du
      c.globalAlpha = 0.34 * p('cheek');
      sides(c, () => spot(c, 65, 51, 7, 2, '#fff0e2', -0.4));
      c.globalAlpha = 1;
    }

    // Ko'z soyasi
    if (shadow) {
      const color = SHADOWS[shadow];
      const a = p('shadow');
      const lidTop = [[inn[0] - 0.6, inn[1] + 0.6], [54.6, 57.6], [56.6, 59.6], [59.4, 60.2], [62.4, 59.4], [64.6, 57.4], [out[0] + 1.6, out[1] + 1]];
      blur(c, N, 34, 0.62 * a, (x) => sides(x, () => {
        x.fillStyle = color;
        x.beginPath();
        line(x, [...lid, [66, 57.4], [66.4, 60.4], [63, 62.3], [59, 62.4], [55.6, 60.6], [inn[0] - 0.8, inn[1] + 1.4]]);
        x.fill();
      }));
      blur(c, N, 15, 0.88 * a, (x) => sides(x, () => {
        x.fillStyle = color;
        x.beginPath();
        line(x, [...lid, ...lidTop.reverse()]);
        x.fill();
      }));
      // Tashqi burchak va burma to'qroq, ichki burchak yorug'.
      blur(c, N, 22, 0.6 * a, (x) => sides(x, () => {
        x.strokeStyle = shade(color, shadow === 7 ? -0.6 : -0.55);
        x.lineCap = 'round';
        x.lineWidth = px * 1.6;
        x.beginPath();
        line(x, [[55.6, 58.6], [58, 59.7], [61, 59.4], [63.4, 57.6], [64.4, 55.9]]);
        x.stroke();
      }));
      c.globalAlpha = 0.7 * a;
      sides(c, () => {
        spot(c, 58, 57.2, 2.7, 1.5, shade(color, shadow === 7 ? 0.35 : 0.62));
        spot(c, inn[0] + 0.3, inn[1] + 0.7, 1.7, 1.2, '#fff3e2');
        spot(c, 61.5, 63, 3.4, 0.8, '#fff0e0', 0.1);
        spot(c, 60, 52.4, 4.6, 0.9, color, 0.08);
      });
      c.globalAlpha = 1;
      const shine = shadow === 5 ? 520 : shadow === 6 || shadow === 7 ? 170 : 300;
      const r2 = dice(shadow);
      sides(c, () => {
        for (let i = 0; i < shine * a; i++) {
          const u = mix(53.8, 64.6, r2());
          const v = 55.2 + 4.2 * Math.sin(((u - 53) / 12.4) * Math.PI) * r2();
          c.fillStyle = `rgba(255,${shadow === 5 ? 243 : 250},${shadow === 5 ? 190 : 250},${mix(0.25, 0.95, r2())})`;
          const s = mix(0.7, 2.5, r2() ** 2) * (N / 2048);
          c.fillRect(...U(u, v), s, s);
        }
      });
      g.globalAlpha = 0.85 * a;
      sides(g, () => spot(g, 58.5, 57, 6, 3.4, `rgb(${shadow === 6 ? '110,110,110' : '62,62,62'})`));
      g.globalAlpha = 1;
    }

    // Kiprik chizig'i va strelka
    const ink = lash ? p('lash') : 1;
    sides(c, () => {
      const wing = lash === 3 ? 3.6 : lash === 1 ? 1.6 : 0;
      c.fillStyle = lash ? '#130b0d' : '#3b211b';
      c.globalAlpha = (lash ? 0.96 : 0.6) * ink;
      const fat = [0.26, 0.62, 0.42, 0.85][lash];
      const top = lid.map(([u, v], i) => [u, v + fat * mix(0.3, 1.25, i / (lid.length - 1))]);
      c.beginPath();
      line(c, [...lid.map(([u, v]) => [u, v + 0.12]), ...(wing ? [[out[0] + wing, out[1] + wing * 0.62]] : [[out[0] + 0.3, out[1]]]), ...top.reverse()]);
      c.fill();
      c.globalAlpha = 1;
    });
    blur(c, N, 40, 0.42, (x) => sides(x, () => {
      x.strokeStyle = lash > 1 ? '#23110f' : '#6b3a2e';
      x.lineWidth = px * 0.5;
      x.beginPath();
      line(x, info['1'].map(toUV).map(([u, v]) => [u, v - 0.35]));
      x.stroke();
    }));

    // Lab
    const paintLip = lip > 0;
    const color = paintLip ? LIPS[lip] : '#c4675f';
    const a = paintLip ? p('lips') : 1;
    if (paintLip && a < 1) lipFill(c, '#c4675f', 0.5);
    lipFill(c, color, paintLip ? 0.93 * a : 0.55);
    // Og'iz chizig'i
    c.strokeStyle = shade(color, -0.72);
    c.lineWidth = px * 0.34;
    c.lineCap = 'round';
    c.globalAlpha = 0.85;
    c.beginPath();
    c.moveTo(...U(44.2, 32.75));
    c.bezierCurveTo(...U(46.5, 32.7), ...U(48.4, 32), ...U(50, 32.1));
    c.bezierCurveTo(...U(51.6, 32), ...U(53.5, 32.7), ...U(55.8, 32.75));
    c.stroke();
    c.globalAlpha = 1;
    // Og'iz burchagi ichkarisi qorong'i.
    sides(c, () => {
      c.fillStyle = shade(color, -0.8);
      c.globalAlpha = 0.8;
      c.beginPath();
      c.moveTo(...U(56.3, 33));
      c.quadraticCurveTo(...U(54.6, 33.15), ...U(52.8, 32.5));
      c.quadraticCurveTo(...U(54.6, 32), ...U(56.3, 32.5));
      c.fill();
      c.globalAlpha = 1;
    });
    g.save();
    lipPath(g);
    g.clip();
    g.globalAlpha = paintLip ? a : 0.5;
    g.fillStyle = `rgb(${paintLip ? (lip === 6 ? '92,92,92' : '58,58,58') : '105,105,105'})`;
    g.fillRect(0, 0, N, N);
    const r3 = dice(2);
    for (let i = 0; i < 90; i++) {
      const u = mix(44, 56, r3());
      g.strokeStyle = r3() < 0.6 ? 'rgba(30,30,30,.5)' : 'rgba(120,120,120,.4)';
      g.lineWidth = px * 0.09;
      g.beginPath();
      g.moveTo(...U(u, mix(33, 36, r3())));
      g.lineTo(...U(u + (u - 50) * 0.06, mix(27.5, 31.5, r3())));
      g.stroke();
    }
    g.restore();

    skinMap.needsUpdate = true;
    wetMap.needsUpdate = true;
  }
  function lipFill(c, color, a) {
    blur(c, N, 9, a, (x) => {
      x.fillStyle = color;
      lipPath(x);
      x.fill();
    });
    c.save();
    lipPath(c);
    c.clip();
    c.globalAlpha = a * 0.75;
    spot(c, 50, 29.8, 4.2, 1.7, shade(color, 0.28));
    for (const u of [48.4, 51.6]) spot(c, u, 35, 1.9, 0.9, shade(color, 0.2));
    for (const u of [44.6, 55.4]) spot(c, u, 32, 3.2, 3.6, shade(color, -0.35));
    spot(c, 50, 27, 6, 1, shade(color, -0.28));
    const rnd = dice(4);
    c.lineWidth = px * 0.06;
    for (let i = 0; i < 110; i++) {
      const u = mix(44, 56, rnd());
      const low = rnd() < 0.6;
      c.globalAlpha = a * mix(0.08, 0.26, rnd());
      c.strokeStyle = rnd() < 0.6 ? shade(color, -0.5) : shade(color, 0.5);
      c.beginPath();
      c.moveTo(...U(u, low ? 31.6 : 36));
      c.lineTo(...U(u + (u - 50) * (low ? -0.05 : 0.05), low ? mix(27.6, 30, rnd()) : 33));
      c.stroke();
    }
    c.restore();
  }

  // Ko'zlar
  const eyes = [1, -1].map((s) => {
    const m = mesh(T, new T.SphereGeometry(er * 0.985, 32, 24), new T.MeshStandardMaterial({ roughness: 0.05, envMapIntensity: 1.1 }), [ex * s, ey, ez], false);
    const p = m.geometry.attributes.position;
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getX(i) / er) * 0.49 * (p.getZ(i) < 0 ? 2 : 1), 0.5 + (p.getY(i) / er) * 0.49);
    inside.add(m);
    // Halqa chiroqning ko'zdagi aksi
    const star = new T.Group();
    const glow = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92 });
    const ring = new T.Mesh(new T.RingGeometry(er * 0.13, er * 0.19, 24), glow);
    const dotty = new T.Mesh(new T.CircleGeometry(er * 0.05, 12), glow);
    ring.position.set(-0.026, 0.036, er * 1.02);
    dotty.position.set(0.034, -0.03, er * 1.02);
    star.add(ring, dotty);
    star.position.set(ex * s, ey, ez);
    inside.add(star);
    return m;
  });
  function iris(color) {
    const t = picture(T, 512, 512, (c, W) => {
      const m = W / 2;
      c.fillStyle = '#f4ece8';
      c.fillRect(0, 0, W, W);
      let q = c.createRadialGradient(m, m, W * 0.2, m, m, m);
      q.addColorStop(0, 'rgba(235,205,198,0)');
      q.addColorStop(1, 'rgba(190,120,110,.75)');
      c.fillStyle = q;
      c.fillRect(0, 0, W, W);
      const rnd = dice(8);
      c.strokeStyle = 'rgba(200,80,70,.22)';
      for (let k = 0; k < 26; k++) {
        const a = rnd() * 6.3;
        c.lineWidth = rnd() * 1.6;
        c.beginPath();
        c.moveTo(m + Math.cos(a) * m, m + Math.sin(a) * m);
        c.quadraticCurveTo(m + Math.cos(a + 0.2) * m * 0.75, m + Math.sin(a + 0.2) * m * 0.75, m + Math.cos(a + 0.05) * m * 0.55, m + Math.sin(a + 0.05) * m * 0.55);
        c.stroke();
      }
      const R = W * 0.235;
      q = c.createRadialGradient(m, m + R * 0.25, R * 0.2, m, m, R);
      q.addColorStop(0, shade(color, 0.42));
      q.addColorStop(0.6, color);
      q.addColorStop(0.86, shade(color, -0.45));
      q.addColorStop(1, shade(color, -0.8));
      c.fillStyle = q;
      c.beginPath();
      c.arc(m, m, R, 0, 7);
      c.fill();
      for (let k = 0; k < 150; k++) {
        const a = rnd() * 6.3;
        c.strokeStyle = rnd() < 0.5 ? 'rgba(255,235,200,.2)' : 'rgba(20,8,4,.25)';
        c.lineWidth = 1 + rnd() * 1.6;
        c.beginPath();
        c.moveTo(m + Math.cos(a) * R * 0.38, m + Math.sin(a) * R * 0.38);
        c.lineTo(m + Math.cos(a + 0.05) * R * mix(0.7, 0.95, rnd()), m + Math.sin(a + 0.05) * R * mix(0.7, 0.95, rnd()));
        c.stroke();
      }
      c.fillStyle = '#0a0607';
      c.beginPath();
      c.arc(m, m, R * 0.42, 0, 7);
      c.fill();
      // Yuqori qovoq soyasi
      q = c.createLinearGradient(0, m - R * 1.25, 0, m + R * 0.1);
      q.addColorStop(0, 'rgba(50,20,20,.75)');
      q.addColorStop(1, 'rgba(50,20,20,0)');
      c.fillStyle = q;
      c.fillRect(0, 0, W, W);
    });
    for (const e of eyes) {
      e.material.map?.dispose();
      e.material.map = t;
      e.material.needsUpdate = true;
    }
  }

  // Kipriklar: har biri egilgan ingichka tuk. Ko'z yumilganda birga tushadi.
  const LASH = 34;
  const lashGeo = new T.BufferGeometry();
  lashGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(2 * 2 * LASH * 7 * 3), 3));
  {
    const tri = [];
    for (let k = 0; k < 4 * LASH; k++) for (let q = 0; q < 3; q++) {
      const i = k * 7 + q * 2;
      tri.push(i, i + 1, i + 2);
      if (q < 2) tri.push(i + 1, i + 3, i + 2);
    }
    lashGeo.setIndex(tri);
  }
  const hairs = new T.Mesh(lashGeo, new T.MeshBasicMaterial({ color: '#120a0a', side: T.DoubleSide }));
  hairs.frustumCulled = false;
  inside.add(hairs);
  const along = (list, t) => {
    const x = t * (list.length - 1);
    const k = Math.min(list.length - 2, Math.floor(x));
    return list[k].map((v, q) => mix(v, list[k + 1][q], x - k));
  };
  const api = { lash: [0, 1] }; // qanday kiprik va qancha o'sgani
  function lashes(shut) {
    const p = lashGeo.attributes.position;
    const [kind, grow] = api.lash;
    const long = mix(0.05, [0.05, 0.07, 0.118, 0.098][kind], grow);
    const many = [22, 26, 34, 32][kind];
    let i = 0;
    const rnd = dice(3);
    for (const s of [1, -1]) for (const low of [0, 1]) for (let k = 0; k < LASH; k++) {
      const skip = k >= (low ? many * 0.7 : many);
      const t = clamp((k + 0.5 + (rnd() - 0.5) * 0.5) / (low ? many * 0.7 : many));
      const key = low ? '1' : '2';
      const b = along(info[key], mix(0.1, 1, t));
      const d = along(info[`y${key}`], mix(0.1, 1, t));
      const at = b.map((v, q) => v + d[q] * shut);
      at[2] += 0.004;
      const l = skip ? 0 : long * (low ? 0.4 : 1) * mix(0.62, kind === 3 ? 1.5 : 1.1, t ** (kind === 3 ? 2 : 0.8)) * mix(0.82, 1.1, rnd());
      const out3 = mix(-0.35, kind === 3 ? 1.25 : 0.85, t) + (rnd() - 0.5) * 0.12;
      const up = low ? -0.75 : mix(0.95, -0.5, shut);
      const wide = skip ? 0 : [0.0026, 0.0032, 0.0042, 0.004][kind];
      for (let q = 0; q < 4; q++) {
        const v = q / 3;
        const x = (at[0] + out3 * l * v * 0.75) * s;
        const y = at[1] + l * (up * v * v * 0.9 + (low ? -0.1 : 0.05) * v);
        const z = at[2] + l * (0.95 * v - 0.3 * v * v);
        if (q < 3) {
          const r = wide * (low ? 0.5 : 1) * (1 - v * 0.7);
          p.setXYZ(i++, x - r, y, z);
          p.setXYZ(i++, x + r, y, z);
        } else p.setXYZ(i++, x, y, z);
      }
    }
    p.needsUpdate = true;
  }

  return Object.assign(api, { head, flesh, handSkin, paintSkin, make_up, inside, eyes, iris, lashes });
}
