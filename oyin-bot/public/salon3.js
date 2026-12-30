// Makiyaj saloni sahnasi (3D): mijozning haqiqiyga o'xshash boshi, unga surtilgan makiyaj, qo'li, ko'zgu oldidagi chiroqlar.
// Yuz shakli: MakeHuman (CC0), teri, bo'yoq, soch va bezaklar o'zimizniki.
import { mesh, paint, picture, ease } from './hajm.js';
import { hairdo, hairline, earring, ornament, sheet, aim, dice, curve } from './soch3.js';
import { SHADOWS, LIPS, CHEEKS, NAILS, hairColors } from './yuzcha.js';

const FILE = 'makiyaj-1.bin';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const soft = (k) => k * k * (3 - 2 * k);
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
const CLIENTS = [
  ['#e2ab8d', '#3a2519', '#6b4022', {}],
  ['#d79a78', '#2a1b15', '#4a2c18', { yumaloq: 0.7 }],
  ['#ebb99d', '#5a3a26', '#5b7f4e', { uchburchak: 0.8 }],
  ['#e6b195', '#231917', '#46708f', { olmos: 0.8 }],
  ['#cc8c68', '#251812', '#5b3519', { olmos: 0.5, uchburchak: 0.4 }],
  ['#dfa585', '#33211a', '#6b4a2a', { yumaloq: 0.35, uchburchak: 0.5 }],
];

// Shakl chetini yumshatish: kichik rasmga chizib, kattalashtiriladi (hamma telefonda ishlaydi).
const pads = {};
function blur(c, size, by, alpha, draw) {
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

// w - hajm.js dagi sahna.
export function bust(T, w, { size = 2048 } = {}) {
  const { info, parts } = data;
  const src = parts.bosh;
  const { scene, camera, sun } = w;
  const [ex, ey, ez, er] = info.eye;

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

  // ---------- Sahna ----------
  const client = new T.Group(); // butun gavda
  const top = new T.Group(); // bosh bilan birga qimirlaydigan narsalar
  const PIVOT = [0, -1.15, 0.2];
  top.position.set(...PIVOT);
  const inside = new T.Group();
  inside.position.set(...PIVOT.map((v) => -v));
  top.add(inside);
  client.add(top);
  scene.add(client);

  const rest = Float32Array.from(src.pos);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(src.pos), 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(src.nor), 3));
  g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(src.uv, (v) => clamp(v, 0.004, 0.996)), 2));
  g.setIndex(new T.BufferAttribute(src.tri, 1));
  const body = mesh(T, g, flesh);
  body.frustumCulled = false;
  client.add(body);
  const bend = Float32Array.from({ length: src.n }, (_, i) => soft(clamp((src.pos[i * 3 + 1] + 1.62) / 0.72)));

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
  let lashKind = [0, 1];
  function lashes(shut) {
    const p = lashGeo.attributes.position;
    const [kind, grow] = lashKind;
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

  // Xalat: atlas, yoqasi o'ralgan.
  const satin = new T.MeshStandardMaterial({ color: '#ffd4e3', roughness: 0.42, side: T.DoubleSide, envMapIntensity: 0.9, alphaTest: 0.5 });
  {
    // Yoqa chizig'i: orqa bo'yindan ko'krak o'rtasigacha.
    const rimAt = (q) => [curve([[0, 0], [0.3, 0.27], [0.62, 0.52], [0.85, 0.6], [1, 0.5]], q), curve([[0, -2.2], [0.3, -1.86], [0.62, -1.52], [0.85, -1.32], [1, -1.22]], q)];
    const [X, Y] = [(x) => ((x + 2.2) / 4.4) * 512, (y) => 512 - ((y + 3.5) / 2.5) * 512];
    satin.map = picture(T, 512, 512, (c) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 512, 512);
      c.globalCompositeOperation = 'destination-out';
      c.beginPath();
      for (let k = -40; k <= 40; k++) {
        const [x, y] = rimAt(Math.abs(k) / 40);
        c.lineTo(X(Math.sign(k) * x), Y(y));
      }
      c.lineTo(X(0.6), 0);
      c.lineTo(X(-0.6), 0);
      c.fill();
    });
    const robe = new T.BufferGeometry();
    const [at, uv, tri] = [[], [], []];
    const map = new Map();
    const add = (i) => {
      if (map.has(i)) return map.get(i);
      const [x, y, z] = [0, 1, 2].map((q) => src.pos[i * 3 + q]);
      const low = clamp((-1.3 - y) / 0.9);
      const fold = Math.sin(x * 11 + y * 4) * 0.016 + Math.sin(y * 13 - x * 5) * 0.012;
      at.push(...[x, y, z].map((v, q) => v + src.nor[i * 3 + q] * (0.055 + low * (0.07 + fold))));
      uv.push(X(x) / 512, 1 - Y(y) / 512);
      map.set(i, at.length / 3 - 1);
      return at.length / 3 - 1;
    };
    for (let k = 0; k < src.tri.length; k += 3) {
      const f = [src.tri[k], src.tri[k + 1], src.tri[k + 2]];
      if (f.every((i) => src.pos[i * 3 + 1] < -1.12)) tri.push(...f.map(add));
    }
    robe.setAttribute('position', new T.BufferAttribute(new Float32Array(at), 3));
    robe.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    robe.setIndex(tri);
    robe.computeVertexNormals();
    client.add(mesh(T, robe, satin));
    const fur = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: T.DoubleSide });
    const deep = Array.from({ length: 31 }, (_, k) => {
      const [x, y] = rimAt(k / 30);
      return k < 23 ? front(x, y) : mix(front(...rimAt(22 / 30)), -0.32, (k - 22) / 8);
    });
    client.add(sheet(T, 100, 10, (u, v) => {
      const s = u < 0.5 ? -1 : 1;
      const q = Math.abs(u - 0.5) * 2;
      const [x, y] = rimAt(q);
      const k = Math.min(28.99, q * 29);
      const z = mix(deep[Math.floor(k)], deep[Math.floor(k) + 1], k % 1);
      const a = v * Math.PI;
      const wide = 0.17 * Math.min(1, 0.35 + q * 3);
      const w = (1 - Math.cos(a)) / 2;
      return [s * (x + w * wide * 0.85) + (s > 0 ? 0 : 0.03), y - w * wide * (q > 0.7 ? 0.25 : 0.55), z + 0.1 + Math.sin(a) * 0.075 - w * wide * (q > 0.5 ? 0.35 : 0)];
    }, fur));
  }

  // Qo'l va tirnoqlar
  const palm = new T.Group();
  {
    const q = parts.qol;
    const hg = new T.BufferGeometry();
    hg.setAttribute('position', new T.BufferAttribute(q.pos, 3));
    hg.setAttribute('normal', new T.BufferAttribute(q.nor, 3));
    hg.setIndex(new T.BufferAttribute(q.tri, 1));
    palm.add(mesh(T, hg, handSkin));
    const cuff = new T.LatheGeometry([[0.3, -0.62], [0.36, -0.7], [0.42, -1], [0.5, -1.6]].map(([x, y]) => new T.Vector2(x, y)), 28);
    palm.add(mesh(T, cuff, satin));
  }
  const varnish = new T.MeshStandardMaterial({ roughness: 0.08, envMapIntensity: 1.7 });
  info.nails.forEach(([a, b], k) => {
    const m = mesh(T, new T.SphereGeometry(1, 20, 14), varnish);
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    dir.normalize();
    const face = new T.Vector3(k ? 0 : -0.75, 0, 1);
    face.addScaledVector(dir, -face.dot(dir)).normalize();
    const side = new T.Vector3().crossVectors(dir, face);
    m.matrixAutoUpdate = false;
    const r = [0.062, 0.056, 0.06, 0.056, 0.047][k];
    const at = new T.Vector3(...a).addScaledVector(dir, len * 0.93).addScaledVector(face, [0.06, 0.052, 0.054, 0.052, 0.045][k]);
    m.matrix.makeBasis(side.multiplyScalar(r), dir.multiplyScalar(r * 1.95), face.multiplyScalar(r * 0.42)).setPosition(at);
    palm.add(m);
  });
  palm.scale.setScalar(0.92);
  client.add(palm);

  // Orqa fon: ko'zguda ko'ringan salon, xira chiroqlar.
  const wall = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshBasicMaterial({ map: picture(T, 1024, 1024, (c, W, H) => {
    let q = c.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#f7cfd9');
    q.addColorStop(0.55, '#eeb0c4');
    q.addColorStop(1, '#a65f86');
    c.fillStyle = q;
    c.fillRect(0, 0, W, H);
    const rnd = dice(21);
    blur(c, W, 9, 1, (x) => {
      // Tokchadagi idishlar, oyna va gul
      for (const y of [430, 560]) {
        x.fillStyle = '#fff2ee';
        x.fillRect(250, y, 190, 9);
        x.fillRect(600, y, 190, 9);
        for (const x0 of [256, 606]) for (let k = 0; k < 8; k++) {
          const h = mix(26, 62, rnd());
          x.fillStyle = ['#ff7fa8', '#ffe0b0', '#c89bf0', '#ffffff', '#f0466f', '#9fd8d0'][Math.floor(rnd() * 6)];
          x.fillRect(x0 + k * 22, y - h, 15, h);
          x.fillStyle = '#d9a24c';
          x.fillRect(x0 + 3 + k * 22, y - h - 9, 9, 10);
        }
      }
      x.fillStyle = '#5fa877';
      for (let k = 0; k < 26; k++) {
        x.beginPath();
        x.ellipse(830 + rnd() * 80, 560 + rnd() * 110, 11, 36, rnd() * 3, 0, 7);
        x.fill();
      }
    });
    for (let k = 0; k < 46; k++) {
      const [x, y, r] = [rnd() * W, 210 + rnd() * 560, mix(9, 34, rnd())];
      q = c.createRadialGradient(x, y, 0, x, y, r);
      const col = rnd() < 0.6 ? '255,236,190' : '255,190,220';
      q.addColorStop(0, `rgba(${col},.62)`);
      q.addColorStop(0.75, `rgba(${col},.42)`);
      q.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = q;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  }), fog: false }));
  wall.position.set(0, -0.5, -8);
  scene.add(wall);

  // Yorug'lik: oldindan yumshoq, orqadan soch chetini yoritadi.
  sun.position.set(-2.6, 3.4, 6);
  sun.target.position.set(0, -0.5, 0.4);
  sun.intensity = 1.75;
  sun.color.set('#fff0e2');
  sun.shadow.radius = 4;
  const fill = new T.DirectionalLight('#ffd7e4', 0.75);
  fill.position.set(4, 0.5, 5);
  const rim = new T.DirectionalLight('#fff3df', 1.7);
  rim.position.set(3, 3.5, -4.5);
  scene.add(fill, rim);
  scene.environmentIntensity = 0.5;
  // Soya har uchinchi kadrda yangilanadi.
  w.out.shadowMap.autoUpdate = false;
  let count = 0;

  // ---------- Asboblar: cho'tka, lab bo'yog'i, taroq ----------
  const tools = {};
  const gold = new T.MeshStandardMaterial({ color: '#e7b45a', metalness: 1, roughness: 0.22, envMapIntensity: 2 });
  const black = paint(T, '#2a1b28', 0.25);
  const wand = (tipShape, tipLook, thick = 0.035, long = 0.9) => {
    const x = new T.Group();
    x.add(mesh(T, tipShape, tipLook, [0, 0, 0], false));
    x.add(mesh(T, new T.CylinderGeometry(thick * 0.8, thick * 0.7, 0.2, 14), gold, [0, 0.18, 0], false));
    x.add(mesh(T, new T.CylinderGeometry(thick * 0.7, thick, long, 14), black, [0, 0.28 + long / 2, 0], false));
    x.visible = false;
    client.add(x);
    return x;
  };
  const tipOf = (look) => new T.MeshStandardMaterial({ color: '#fff', roughness: 0.7, ...look });
  tools.shadow = wand(new T.SphereGeometry(0.045, 14, 10).scale(1, 2.1, 0.55), tipOf());
  tools.lash = wand(new T.CapsuleGeometry(0.022, 0.16, 4, 10), paint(T, '#120b10', 0.8), 0.03, 0.7);
  tools.lips = wand(new T.CylinderGeometry(0.055, 0.06, 0.2, 18), tipOf({ roughness: 0.25 }), 0.085, 0.42);
  tools.cheek = wand(new T.SphereGeometry(0.13, 18, 12).scale(1, 1.15, 0.8), tipOf({ roughness: 0.95 }), 0.05, 0.8);
  tools.nails = wand(new T.SphereGeometry(0.028, 10, 8).scale(1, 2.6, 0.6), tipOf({ roughness: 0.2 }), 0.045, 0.45);

  // Uchqunlar
  const spark = new T.Group();
  const star = picture(T, 64, 64, (c) => {
    const q = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, '#fff');
    q.addColorStop(0.25, 'rgba(255,240,200,.75)');
    q.addColorStop(1, 'rgba(255,220,160,0)');
    c.fillStyle = q;
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#fff';
    c.beginPath();
    for (let k = 0; k < 8; k++) c.lineTo(32 + Math.cos((k * Math.PI) / 4) * (k % 2 ? 5 : 31), 32 + Math.sin((k * Math.PI) / 4) * (k % 2 ? 5 : 31));
    c.fill();
  });
  for (let k = 0; k < 16; k++) {
    const m = new T.Mesh(new T.PlaneGeometry(0.16, 0.16), new T.MeshBasicMaterial({ map: star, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    m.visible = false;
    spark.add(m);
  }
  scene.add(spark);
  let sparkAt = -1e9;
  let sparkFrom = [0, 0, 0, 1];

  // ---------- Holat ----------
  let look = null;
  let people = -1;
  let shape = {};
  let hair = null;
  let rings = [];
  let decor = null;
  let act = null; // hozir surtilayotgan narsa
  const mood = { shut: 0, smile: 0, brow: 0, turn: 0, nod: 0, tilt: 0, gx: 0, gy: 0 };
  const DROP = (x) => {
    if (!x) return;
    x.parent?.remove(x);
    x.traverse((m) => {
      m.geometry?.dispose();
    });
  };
  function sculpt() {
    // Mijozning o'z yuzi: asosiy shaklga qo'shimcha.
    rest.set(src.pos);
    for (const [key, k] of Object.entries(shape)) {
      const m = src.morph[key];
      m.at.forEach((i, j) => {
        for (let q = 0; q < 3; q++) rest[i * 3 + q] += m.move[j * 3 + q] * k;
      });
    }
  }
  const lob = [0.715, -0.3, 0.27];
  function dress(next, theme, fresh) {
    const was = look;
    look = next;
    const who = theme % CLIENTS.length;
    if (who !== people) {
      people = who;
      shape = CLIENTS[who][3];
      sculpt();
      paintSkin(who);
      iris(CLIENTS[who][2]);
      satin.color.set(['#f7a3c2', '#b9aef0', '#93d3c9', '#f6c08f'][theme % 4]);
      fresh = true;
    }
    const color = hairColors(next[5])[next[6]];
    const diff = (k) => fresh || !was || was[k] !== next[k];
    if (diff(5) || diff(6)) {
      DROP(hair);
      hair = hairdo(T, head, next[5], color);
      inside.add(hair);
    }
    if (diff(7) || diff(5)) {
      rings.forEach(DROP);
      rings = next[7] ? [1, -1].map((s) => {
        const e = earring(T, next[7]);
        const loose = [0, 1, 2, 6].includes(next[5]);
        const wide = next[5] === 7 ? 0.1 : loose ? 0.15 : 0.02;
        e.position.set(s * (lob[0] + wide), lob[1] - (next[5] === 7 ? 0.12 : 0), lob[2] + (next[5] === 7 ? 0.3 : loose ? 0.22 : [4, 5].includes(next[5]) ? 0.06 : 0));
        e.scale.x = s;
        inside.add(e);
        return e;
      }) : [];
    }
    if (diff(8) || diff(5)) {
      DROP(decor);
      decor = next[8] ? ornament(T, head, next[8], next[5], [0.09, 0.12, 0.12, 0.07, 0.09, 0.09, 0.24, 0.13][next[5]]) : null;
      if (decor) inside.add(decor);
    }
    if (hair?.bun) hair.visible = true;
    if (diff(4)) {
      const c = NAILS[next[4]];
      varnish.color.set(next[4] ? c : '#eab6a2');
      varnish.metalness = next[4] === 5 ? 0.7 : 0;
    }
    lashKind = [next[1], 1];
    make_up(next, color);
  }

  // Kamera qayerga yaqinlashadi: [qaragan nuqta, uzoqlik, yondan burchak, tepadan]
  const VIEWS = {
    all: [[0, -0.14, 0.4], 7.1, 0, 0.03],
    photo: [[0, -0.12, 0.4], 6.9, 0.14, 0.03],
    shadow: [[0.02, 0, 1], 2.35, 0.14, 0.05],
    lash: [[0.16, 0, 1], 1.8, 0.24, 0.02],
    lips: [[0, -0.6, 1], 1.75, -0.08, 0],
    cheek: [[0.05, -0.3, 0.9], 2.3, 0.3, 0.02],
    nails: [[0.62, -1.28, 1.4], 2.9, 0.06, 0.05],
    hair: [[0, -0.42, 0.4], 7, 0.26, 0.05],
    ear: [[0.42, -0.38, 0.5], 3.7, 0.5, 0],
    decor: [[0, 0.5, 0.5], 4.6, 0.2, 0.1],
  };
  let view = 'all';
  let cam = [...VIEWS.all[0], ...VIEWS.all.slice(1)];
  let drag = 0;
  let away = 0;
  // Fon doim kamera qarshisida turadi.
  const backdrop = () => {
    camera.updateMatrixWorld();
    wall.quaternion.copy(camera.quaternion);
    wall.position.set(-camera.position.x * 0.12, -0.5, -14).applyMatrix4(camera.matrixWorld);
  };
  function place(c, spin = 0) {
    const a = c[4] + spin;
    // Baland-tor maydonda yelkalar sig'ishi uchun uzoqroq turadi.
    const far = c[3] * (camera.aspect < 0.95 ? 0.95 / camera.aspect : 1);
    camera.position.set(c[0] + Math.sin(a) * far, c[1] + Math.sin(c[5]) * far, c[2] + Math.cos(a) * far);
    camera.lookAt(c[0], c[1], c[2]);
  }

  const v3 = new T.Vector3();
  const nrm = g.attributes.normal;
  const pos = g.attributes.position;
  const work = new Float32Array(rest.length);
  let lastPose = '';
  function pose(now) {
    top.rotation.set(mood.nod, mood.turn, mood.tilt, 'YXZ');
    top.updateMatrix();
    const m = top.matrix.elements;
    const breath = Math.sin(now / 1500) * 0.012;
    // Shakl o'zgarganda (ko'z yumish, jilmayish) yuz qaytadan hisoblanadi.
    const key = [mood.shut, mood.smile, mood.brow].map((v) => v.toFixed(2)).join();
    const moved = key !== lastPose;
    if (moved || !work[0]) {
      lastPose = key;
      work.set(rest);
      for (const [name, k] of [['yum', mood.shut], ['kul', mood.smile], ['qosh', mood.brow]]) {
        if (!k) continue;
        const q = src.morph[name];
        for (let j = 0; j < q.at.length; j++) {
          const i = q.at[j] * 3;
          work[i] += q.move[j * 3] * k;
          work[i + 1] += q.move[j * 3 + 1] * k;
          work[i + 2] += q.move[j * 3 + 2] * k;
        }
      }
      lashes(mood.shut);
    }
    const a = pos.array;
    for (let i = 0; i < bend.length; i++) {
      const j = i * 3;
      const [x, y, z] = [work[j], work[j + 1], work[j + 2]];
      const b = bend[i];
      const lift = y < -1.5 ? breath * Math.min(1, (-1.5 - y) * 1.5) : 0;
      if (!b) {
        a[j] = x;
        a[j + 1] = y + lift;
        a[j + 2] = z + lift;
        continue;
      }
      const [px0, py0, pz0] = [x - PIVOT[0], y - PIVOT[1], z - PIVOT[2]];
      a[j] = mix(x, m[0] * px0 + m[4] * py0 + m[8] * pz0 + PIVOT[0], b);
      a[j + 1] = mix(y, m[1] * px0 + m[5] * py0 + m[9] * pz0 + PIVOT[1], b);
      a[j + 2] = mix(z, m[2] * px0 + m[6] * py0 + m[10] * pz0 + PIVOT[2], b);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    nrm.needsUpdate = true;
    for (const e of eyes) e.rotation.set(-mood.gy, mood.gx, 0);
  }
  function hand(k, now = 0) {
    // k: 0 - ko'krak yonida, 1 - tirnoq bo'yash uchun yaqinroq
    palm.position.set(mix(0.92, 0.72, k), mix(-2.5, -1.98, k) + Math.sin(now / 1500) * 0.012, mix(1.22, 1.3, k));
    palm.rotation.set(mix(-0.2, -0.12, k), mix(-0.1, 0.05, k), mix(0.36, 0.16, k));
  }
  hand(0);
  let near = 0;

  // Asbob yuradigan yo'l: chap va o'ng tomon.
  const PATH = {
    shadow: (t) => {
      const s = t < 0.5 ? 1 : -1;
      const q = (t * 2) % 1;
      const x = 0.3 + 0.12 * Math.sin(q * 19);
      return [s * x, ey + 0.1, front(x, ey + 0.1) + 0.05, s];
    },
    lash: (t) => {
      const s = t < 0.5 ? 1 : -1;
      const q = (t * 6) % 1;
      return [s * 0.32, ey + 0.02 + q * 0.12, ez + er + 0.08 + 0.03 * Math.sin(q * 3), s];
    },
    lips: (t) => {
      const x = 0.19 * Math.sin(t * 12);
      const y = -0.6 - 0.045 * Math.cos(t * 6);
      return [x, y, front(x, y) + 0.08, 1];
    },
    cheek: (t) => {
      const s = t < 0.5 ? 1 : -1;
      const q = t * 2 * 14;
      const x = 0.47 + 0.08 * Math.cos(q);
      const y = -0.3 + 0.07 * Math.sin(q);
      return [s * x, y, front(x, y) + 0.12, s];
    },
    nails: (t) => {
      const k = Math.min(4, Math.floor(t * 5));
      const [a, b] = info.nails[[1, 2, 3, 4, 0][k]];
      v3.set(b[0], b[1] + 0.05 - ((t * 5) % 1) * 0.12, b[2] + 0.12);
      palm.updateMatrix();
      v3.applyMatrix4(palm.matrix);
      return [v3.x, v3.y, v3.z, 1];
    },
  };
  const LONG = { shadow: 1100, lash: 1100, lips: 1000, cheek: 1100, nails: 1200 };
  const SLOT = { shadow: 0, lash: 1, lips: 2, cheek: 3, nails: 4 };
  const spots = { shadow: [0, 0.02, 1.35, 0.6], lash: [0, 0, 1.35, 0.6], lips: [0, -0.6, 1.5, 0.35], cheek: [0, -0.3, 1.35, 0.8], nails: [0.62, -1.1, 1.5, 0.45], hair: [0, 0.3, 0.9, 1.2], ear: [0, -0.4, 0.7, 1], decor: [0, 0.95, 0.9, 0.8] };

  let blinkAt = 2000;
  let lookAt = [0, 0];
  let lookTime = 0;
  let joy = 0;
  let proud = false;
  let before = 0;
  const flash = (key, now) => {
    sparkAt = now;
    sparkFrom = spots[key];
  };
  const api = {
    head,
    look: () => look,
    // Bo'lim tanlandi: kamera o'sha joyga yaqinlashadi.
    focus(key) {
      view = VIEWS[key] ? key : 'all';
      away = performance.now();
    },
    proud(on) {
      proud = on;
    },
    turn(x) {
      drag = clamp(drag + x, -1.25, 1.25);
      away = performance.now();
    },
    busy: () => Boolean(act),
    // Ko'zguda mijoz bezaladi. key - hozir o'zgargan bo'lim.
    wear(text, theme, key) {
      const next = text.split('.').map(Number);
      const now = performance.now();
      const same = look && people === theme % CLIENTS.length;
      if (!same || !key) {
        act = null;
        Object.values(tools).forEach((t) => (t.visible = false));
        dress(next, theme, !same);
        return;
      }
      if (look.join('.') === text) return;
      const slot = SLOT[key];
      if (slot !== undefined && next[slot] && next[slot] !== look[slot]) {
        const old = look;
        if (act) Object.values(tools).forEach((t) => (t.visible = false));
        dress(next, theme);
        act = { key, at: now, old, theme };
        const c = { shadow: SHADOWS, lips: LIPS, cheek: CHEEKS, nails: NAILS }[key];
        if (c) tools[key].children[0].material.color.set(c[next[slot]]);
        if (key === 'nails') act.to = varnish.color.clone();
        step(now);
      } else {
        dress(next, theme);
        if (next.some((v, k) => k > 4 && v)) flash(key, now);
        joy = now;
      }
    },
    frame(now) {
      if (count++ % 3 === 0) w.out.shadowMap.needsUpdate = true;
      const dt = clamp(now - before, 0, 60);
      before = now;
      step(now);
      const slow = 1 - Math.exp(-dt / 260);
      // Ko'z yumish: soya surtilganda yumib turadi, bo'lmasa oddiy pirpiratish.
      let shut = 0;
      if (act?.key === 'shadow' || (view === 'shadow' && !act && now % 5200 < 2300)) shut = 1;
      else if (act?.key === 'lash') shut = 0.25;
      if (now > blinkAt) blinkAt = now + 2200 + Math.random() * 3200;
      const b = blinkAt - now;
      if (b < 170) shut = Math.max(shut, Math.sin((b / 170) * Math.PI));
      mood.shut = Math.abs(shut - mood.shut) < 0.02 ? shut : mood.shut + (shut - mood.shut) * (1 - Math.exp(-dt / (b < 170 ? 22 : 90)));
      const glad = proud ? 0.62 : clamp(1 - (now - joy - 1400) / 700) * (now - joy < 2100 ? 0.6 : 0);
      const want = act?.key === 'lips' ? 0 : Math.max(0.14, glad);
      mood.smile = Math.abs(want - mood.smile) < 0.01 ? want : mood.smile + (want - mood.smile) * slow;
      const brow = glad > 0.3 ? 0.35 : 0;
      mood.brow = Math.abs(brow - mood.brow) < 0.01 ? brow : mood.brow + (brow - mood.brow) * slow;
      if (now > lookTime) {
        lookTime = now + 1300 + Math.random() * 2600;
        lookAt = Math.random() < 0.55 ? [0, 0] : [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.2];
      }
      const quick = 1 - Math.exp(-dt / 70);
      mood.gx += (lookAt[0] - mood.turn * 0.6 - mood.gx) * quick;
      mood.gy += (lookAt[1] - mood.gy) * quick;
      const calm = view === 'all' || view === 'hair' || view === 'decor' || view === 'ear' ? 1 : 0.25;
      const sway = Math.sin(now / 1700) * 0.035 + lookAt[0] * 0.28;
      mood.turn += ((proud ? Math.sin(now / 1300) * 0.24 : sway * calm) - mood.turn) * slow * 0.6;
      mood.nod += (Math.sin(now / 2300) * 0.02 * calm - mood.nod) * slow;
      mood.tilt += ((glad > 0.3 ? 0.055 : Math.sin(now / 3100) * 0.018 * calm) - mood.tilt) * slow * 0.7;
      near += ((view === 'nails' ? 1 : 0) - near) * slow;
      hand(soft(clamp(near)), now);
      palm.visible = !['shadow', 'lash', 'lips', 'cheek', 'ear', 'decor'].includes(view) || near > 0.02;
      pose(now);
      rings.forEach((e, k) => {
        e.rotation.x = Math.sin(now / 420 + k) * 0.07 - mood.nod;
        e.rotation.z = Math.sin(now / 510 + k * 2) * 0.05 - mood.tilt;
      });
      decor?.move?.(now);
      const t = VIEWS[view];
      const goal = [...t[0], ...t.slice(1)];
      cam = cam.map((v, k) => v + (goal[k] - v) * (1 - Math.exp(-dt / 240)));
      if (now - away > 2600) drag *= Math.exp(-dt / 500);
      place(cam, drag);
      backdrop();
      const q = (now - sparkAt) / 900;
      spark.children.forEach((m, k) => {
        m.visible = q >= 0 && q < 1;
        if (!m.visible) return;
        const a = k * 2.4;
        const r = sparkFrom[3] * (0.35 + 0.65 * ease(q)) * (0.6 + (k % 4) * 0.16);
        m.position.set(sparkFrom[0] + Math.cos(a) * r, sparkFrom[1] + Math.sin(a) * r * 0.8 + q * 0.12, sparkFrom[2] + 0.2);
        m.quaternion.copy(camera.quaternion);
        m.scale.setScalar(Math.sin(Math.PI * q) * (0.5 + (k % 3) * 0.4) * Math.min(1, cam[3] / 3));
      });
    },
    // Tayyor suratga tushirish: ovoz berish va natija uchun.
    photo(text, theme, x, y) {
      const keep = { look, people, cam, mood: { ...mood }, view };
      act = null;
      Object.values(tools).forEach((t) => (t.visible = false));
      dress(text.split('.').map(Number), theme, false);
      Object.assign(mood, { shut: 0, smile: 0.5, brow: 0.15, turn: 0.05, nod: 0, tilt: 0.05, gx: 0.06, gy: 0 });
      spark.children.forEach((m) => (m.visible = false));
      lastPose = '';
      hand(0.55);
      palm.visible = true;
      pose(0);
      decor?.move?.(300);
      w.resize(x, y);
      const t = VIEWS.photo;
      place([...t[0], ...t.slice(1)]);
      backdrop();
      w.out.shadowMap.needsUpdate = true;
      w.render(x, y);
      const c = document.createElement('canvas');
      const k = w.gl.width / x;
      [c.width, c.height] = [Math.round(x * k), Math.round(y * k)];
      c.getContext('2d').drawImage(w.gl, 0, 0);
      Object.assign(mood, keep.mood);
      lastPose = '';
      return c;
    },
  };
  function step(now) {
    if (!act) return;
    const t = (now - act.at) / LONG[act.key];
    const tool = tools[act.key];
    if (t >= 1) {
      tool.visible = false;
      lashKind = [look[1], 1];
      make_up(look, hairColors(look[5])[look[6]]);
      if (act.to) varnish.color.copy(act.to);
      flash(act.key, now);
      joy = now;
      lastPose = '';
      act = null;
      return;
    }
    const [x, y, z, s] = PATH[act.key](clamp(t));
    tool.visible = true;
    tool.position.set(x, y, z);
    tool.rotation.set(act.key === 'lips' ? 1.9 : 1.25, 0, -s * (act.key === 'nails' ? 0.2 : 0.75) + 0.12 * Math.sin(now / 70));
    if (act.key === 'nails') {
      varnish.color.set(NAILS[act.old[4]]).lerp(act.to, soft(clamp(t)));
    } else if (act.key === 'lash') lashKind = [look[1], clamp(t)];
    // Rasm qayta chizilishi og'ir: bir surtishda bir necha marta yetadi.
    const n = Math.floor(t * 4);
    if (act.key !== 'nails' && n !== act.n) {
      act.n = n;
      if (act.key === 'lash') lastPose = '';
      make_up(look, hairColors(look[5])[look[6]], { [act.key]: t });
    }
  }
  return api;
}
