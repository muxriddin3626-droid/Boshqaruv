// Makiyaj saloni uchun soch, ro'mol, sirg'a va bezaklar (3D). Hammasi shu yerda chiziladi, tayyor fayl yo'q.
// head: { C, skull(dir) } - bosh markazi va shu yo'nalishda teri qancha uzoqdaligi (salon3.js hisoblaydi).
import { mesh, paint, picture } from './hajm.js';

const RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const soften = (k) => k * k * (3 - 2 * k);
const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// az: 0 - oldi, 90 - chap yon; el - balandlik burchagi.
export const aim = (az, el) => [Math.cos(el * RAD) * Math.sin(az * RAD), Math.sin(el * RAD), Math.cos(el * RAD) * Math.cos(az * RAD)];
export function curve(list, x) {
  let k = 0;
  while (k < list.length - 2 && x > list[k + 1][0]) k++;
  const [[a, p], [b, q]] = [list[k], list[k + 1]];
  return mix(p, q, clamp((x - a) / (b - a)));
}
// Soch qayerdan boshlanadi: peshona, chakka, quloq orqasi, ensa.
const LINE = [[0, 33], [25, 32], [42, 26], [56, 13], [66, 3], [84, 3], [100, -14], [130, -34], [180, -40]];
export const hairline = (az) => curve(LINE, Math.abs(az));

// Bir xil "tasodif": rasm har safar bir xil chiqadi.
export function dice(seed) {
  let s = seed + 1;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
// Ikki o'lchovli sirt: fn(u, v) -> [x, y, z].
export function sheet(T, cols, rows, fn, look, shade = true) {
  const g = new T.PlaneGeometry(1, 1, cols, rows);
  const p = g.attributes.position;
  for (let r = 0, i = 0; r <= rows; r++) for (let c = 0; c <= cols; c++, i++) p.setXYZ(i, ...fn(c / cols, r / rows));
  g.computeVertexNormals();
  return mesh(T, g, look, [0, 0, 0], shade);
}

let strands = null;
// Soch tolalari rasmi: to'rtta tutam, chetlari va uchi siyrak.
function fibre(T) {
  strands ||= picture(T, 512, 512, (c, w, h) => {
    const rnd = dice(7);
    for (let k = 0; k < 4; k++) {
      const x0 = (k * w) / 4;
      c.save();
      c.beginPath();
      c.rect(x0, 0, w / 4, h);
      c.clip();
      for (let j = 0; j < 210; j++) {
        const t = (rnd() + rnd()) / 2;
        const x = x0 + 5 + t * (w / 4 - 10);
        const edge = Math.abs(t - 0.5) * 2;
        const v = Math.round(mix(120, 255, rnd() ** 0.8));
        c.strokeStyle = `rgba(${v},${v},${v},${mix(0.95, 0.6, edge)})`;
        c.lineWidth = mix(4.2, 1.4, edge) * mix(0.6, 1.2, rnd());
        const end = h * mix(1.02, 0.72, edge * rnd());
        c.beginPath();
        c.moveTo(x, -4);
        c.bezierCurveTo(x + (rnd() - 0.5) * 10, h * 0.3, x + (rnd() - 0.5) * 12, h * 0.7, mix(x, x0 + w / 8, 0.12) + (rnd() - 0.5) * 6, end);
        c.stroke();
      }
      c.restore();
    }
  });
  return strands;
}

// Tutamlar yig'uvchisi: hammasi bitta shakl bo'lib chiziladi.
function locks(T, rnd) {
  const out = { pos: [], nor: [], col: [], uv: [], tri: [] };
  let n = 0;
  return {
    // pts - tutam yo'li, w - yarim eni, mid - tutam qaysi nuqtadan tashqariga qarab turadi, tone - yorug'ligi, tube - yumaloq tutam
    add(pts, w, { mid = [0, 0.2, 0.35], tone = 1, tube = false, tip = 0.25, root = 0.5, flat = 0.4, look = null } = {}) {
      const cols = tube ? 9 : 4;
      const rows = pts.length;
      const tile = Math.floor(rnd() * 4);
      const own = tone * mix(0.82, 1.2, rnd());
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1);
        const p = pts[r];
        const t = unit(pts[Math.min(rows - 1, r + 1)].map((x, q) => x - pts[Math.max(0, r - 1)][q]));
        let o = look ? look(p) : [p[0] - mid[0], (p[1] - mid[1]) * (p[1] > mid[1] ? 1 : 0.15), p[2] - mid[2]];
        const along = dot(o, t);
        o = unit([o[0] - t[0] * along, o[1] - t[1] * along, o[2] - t[2] * along]);
        const b = cross(t, o);
        const wide = w * Math.min(1, root + v * 5) * mix(1, tip, clamp((v - 0.55) / 0.45) ** 1.6);
        const glow = own * mix(0.72, 1, clamp(v * 4)) * mix(1, 1.1, v);
        for (let c = 0; c < cols; c++) {
          const a = tube ? (c / (cols - 1)) * Math.PI * 2 : 0;
          const x = tube ? -Math.cos(a) : (c / (cols - 1)) * 2 - 1;
          const up = tube ? Math.sin(a) * 0.8 : -x * x * flat;
          const lift = tube ? Math.sin(a) : 1;
          out.pos.push(...p.map((q, i) => q + b[i] * x * wide + o[i] * up * wide));
          out.nor.push(...unit(o.map((q, i) => q * lift + b[i] * x * (tube ? 1 : 0.55))));
          out.col.push(glow, glow, glow);
          out.uv.push((tile + 0.04 + (tube ? Math.abs((c / (cols - 1)) * 2 - 1) : (x + 1) / 2) * 0.92) / 4, tube ? 0.5 - v * 0.02 + (v * 3) % 0.4 : 1 - v);
          if (r && c) out.tri.push(n - cols - 1, n - cols, n - 1, n - 1, n - cols, n);
          n++;
        }
      }
    },
    done(color, more) {
      const g = new T.BufferGeometry();
      for (const [name, list, size] of [['position', out.pos, 3], ['normal', out.nor, 3], ['color', out.col, 3], ['uv', out.uv, 2]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(list), size));
      g.setIndex(out.tri);
      return mesh(T, g, new T.MeshStandardMaterial({ color, map: fibre(T), vertexColors: true, roughness: 0.42, metalness: 0.08, side: T.DoubleSide, alphaTest: 0.3, ...more }));
    },
  };
}

// Yelka va ko'krak ustidan tushgan soch qayerda turadi.
const DRAPE = [[-2.7, 1.26], [-2.2, 1.06], [-1.9, 0.86], [-1.6, 0.66], [-1.2, 0.5], [-0.6, 0.42], [0, 0.4]];

export function hairdo(T, head, kind, color) {
  const all = new T.Group();
  if (kind === 7) {
    all.add(scarf(T, head, color));
    return all;
  }
  const rnd = dice(kind * 31 + 5);
  const set = locks(T, rnd);
  const on = (d, off) => {
    const r = head.skull(d) + off;
    return [head.C[0] + d[0] * r, head.C[1] + d[1] * r, head.C[2] + d[2] * r];
  };
  // Bosh ustidan sirg'alib o'tadigan yo'l.
  const over = (from, to, off0, off1, n, lift = 0, puff = 0) => Array.from({ length: n }, (_, k) => {
    const t = k / (n - 1);
    const d = unit(mix3(from, to, t).map((x, i) => x + (i === 1 ? lift * Math.sin(Math.PI * t) : 0)));
    return on(d, mix(off0, off1, t) + puff * Math.sin(Math.PI * t));
  });

  // O'rtadan farqlangan, yelkaga tushgan soch.
  function down({ end, wave = 0, curl = 0, wide = 0.12, puff = 0.03, far = 0, turn = 0, many = 30, layers = 3, front = 80, part = 0 }) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < layers; j++) {
        for (let i = 0; i < many; i++) {
          const t = clamp((i + rnd() * 0.8) / many);
          const phi = mix(34, 158, t) * RAD;
          const root = unit([s * (0.03 + part * s), Math.sin(phi), Math.cos(phi)]);
          const az = mix(front, 182, t ** 0.9);
          const el = -10 - 6 * rnd();
          const off = 0.035 + j * 0.032 + rnd() * 0.02;
          const top = over(root, aim(s * az, el), off * 0.7 + 0.012, off + 0.02, curl ? 16 : 10, 0.2, puff);
          const p0 = top[top.length - 1];
          const forward = az < 118;
          const last = end - (rnd() - 0.5) * 0.22 - (forward ? 0 : 0.1);
          const x1 = s * mix(forward ? 0.62 : 0.72, forward ? 1.02 : 0.1, forward ? (az - front) / (118 - front) : (az - 118) / 64) + s * far;
          const steps = curl ? 27 : 15;
          const own = rnd() * 6.3;
          const freq = mix(11, 19, rnd());
          if (curl) top.forEach((p, k) => {
            const r = curl * clamp((k - 3) / 6) * 0.8;
            p[0] += Math.cos(k * 1.15 + own) * r;
            p[1] += Math.sin(k * 1.15 + own) * r;
            p[2] += Math.sin(k * 1.15 + own) * r;
          });
          const phase = i * 0.5 + j * 1.3 + own * 0.12;
          for (let k = 1; k <= steps; k++) {
            const q = k / steps;
            const y = mix(p0[1], last, q);
            const z1 = forward ? curve(DRAPE, y) + j * 0.03 : mix(p0[2], -0.72, Math.min(1, q * 1.5));
            const e = q * q * (3 - 2 * q);
            const a = wave * Math.min(1, q * 2.2);
            const inn = turn * Math.max(0, q - 0.45) ** 2 * 3.3;
            const r = curl * Math.min(1, q * 3 + 0.4);
            top.push([
              mix(p0[0], x1, e) + s * Math.sin(y * 5.2 + phase) * a - s * inn + Math.cos(y * freq + own) * r,
              y,
              mix(p0[2], z1, forward ? clamp(q * 1.2) : e) + Math.cos(y * 5.2 + phase) * a * 0.7 + (forward ? inn * 0.35 : 0) + Math.sin(y * freq + own) * r,
            ]);
          }
          set.add(top, wide * mix(0.75, 1.15, rnd()), { tone: mix(0.6, 1, (j + 1) / layers), tip: curl ? 0.6 : 0.3 });
        }
      }
    }
  }
  // Peshonadan orqaga tortilgan soch: hammasi to nuqtaga yig'iladi.
  function back(to, { side = 0, many = 46, off = 0.05, from = 0, till = 180 } = {}) {
    for (let j = 0; j < 2; j++) for (let i = 0; i < many; i++) {
      const az = mix(from, till, (i + rnd() * 0.7) / many);
      for (const s of side ? [side] : [-1, 1]) {
        const el = hairline(az) + j * 9;
        set.add(over(aim(s * az, el), to, 0.004 + j * 0.02, off, 13, 0.06, 0.035 + j * 0.012), 0.085, { tone: j ? 1 : 0.8, tip: 0.55, root: 0.75 });
      }
    }
  }
  const tie = (at, r, c, turn) => {
    const t = mesh(T, new T.TorusGeometry(r, r * 0.32, 10, 22), paint(T, c, 0.45), at);
    t.rotation.set(...turn);
    all.add(t);
  };
  const strayed = (s, end) => {
    for (let k = 0; k < 3; k++) {
      const top = over(aim(s * (30 + k * 5), 34), aim(s * (68 + k * 3), 0), 0.03, 0.05, 8, 0.12, 0.03);
      const p = top[7];
      for (let q = 1; q <= 12; q++) top.push([p[0] + s * (0.05 * Math.sin(q * 0.75) + 0.02 + k * 0.012), mix(p[1], end + k * 0.08, q / 12), p[2] + 0.05 * Math.cos(q * 0.75) + k * 0.012]);
      set.add(top, 0.045, { tip: 0.3 });
    }
  };

  if (kind === 0) down({ end: -2.45, wide: 0.12, many: 32 });
  if (kind === 1) down({ end: -2.3, wave: 0.085, wide: 0.12, puff: 0.07, far: 0.1, many: 32 });
  if (kind === 2) {
    down({ end: -0.92, turn: 0.32, wide: 0.13, puff: 0.06, many: 30, front: 72 });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 24; i++) {
      const az = mix(-54, 54, (i + rnd() * 0.6) / 24);
      const low = 13 - Math.abs(az) * 0.12 + rnd() * 2.5;
      set.add(over(aim(az * 0.7, 74), aim(az, low), 0.05, 0.05 + j * 0.02, 13, 0, 0.05), 0.085, { tip: 0.6, tone: j ? 1 : 0.8 });
    }
  }
  if (kind === 6) {
    down({ end: -1.3, curl: 0.058, wide: 0.066, puff: 0.2, far: 0.3, many: 42, layers: 3, front: 66 });
  }
  if (kind === 3) {
    back(aim(180, 66), { many: 48 });
    strayed(1, -0.85);
    strayed(-1, -0.85);
    const knot = set;
    const [bx, by, bz] = [0, 1.34, 0.12];
    for (let k = 0; k < 26; k++) {
      const e0 = mix(-0.75, 1.25, k / 25);
      const a0 = rnd() * 6.3;
      const pts = Array.from({ length: 16 }, (_, q) => {
        const a = a0 + (q / 15) * 3.6;
        const e = e0 + Math.sin((q / 15) * Math.PI) * 0.22;
        const r = 0.33 + 0.02 * Math.sin(q + k);
        return [bx + Math.cos(e) * Math.cos(a) * r * 1.12, by + Math.sin(e) * r * 0.86, bz + Math.cos(e) * Math.sin(a) * r];
      });
      knot.add(pts, 0.1, { mid: [bx, by, bz], tip: 0.7, root: 0.7, look: (p) => [p[0] - bx, p[1] - by, p[2] - bz] });
    }
    const core = mesh(T, new T.SphereGeometry(0.3, 18, 14), paint(T, color, 0.7), [bx, by, bz]);
    core.scale.set(1.08, 0.84, 1);
    all.add(core);
    all.bun = core;
  }
  // 8 - bitta dumcha (yelkadan oldinga tushadi), 9 - ensadagi turmak (bosh kiyim ostida ham turadi).
  if (kind === 8) {
    const to = aim(150, 34);
    back(to, { many: 50 });
    strayed(1, -0.8);
    strayed(-1, -0.8);
    const p = on(to, 0.12);
    tie([p[0], p[1], p[2]], 0.12, '#ff4d8d', [0.5, 0.9, 0]);
    for (let i = 0; i < 74; i++) {
      const a = rnd() * 6.3;
      const r = Math.sqrt(rnd());
      const end = mix(-2.75, -2.1, r) + rnd() * 0.2;
      const pts = Array.from({ length: 22 }, (_, k) => {
        const q = k / 21;
        const fat = (0.05 + 0.25 * Math.sin(Math.PI * Math.min(1, q * 1.05 + 0.06)) ** 0.7) * r;
        const y = mix(p[1], end, q ** 1.3) + 0.24 * Math.sin(Math.PI * Math.min(1, q * 3));
        // Ensadan chap yelka ustiga aylanib o'tadi.
        const turn = soften(clamp(q * 1.55));
        return [
          mix(p[0], 0.86, turn) + 0.3 * Math.sin(Math.PI * clamp(q * 1.5)) + Math.cos(a) * fat,
          y,
          mix(p[2] - 0.22 * Math.sin(Math.PI * clamp(q * 2.4)), y < -1.3 ? curve(DRAPE, y) + 0.12 : 0.46, turn) + Math.sin(a) * fat + 0.03 * Math.sin(q * 7 + a),
        ];
      });
      set.add(pts, 0.08, { mid: [0.8, 0, 0.3], tone: mix(0.6, 1.08, r), tip: 0.35, look: () => [Math.cos(a) * 0.9, 0.05, Math.sin(a) * 0.9 + 0.15] });
    }
  }
  if (kind === 9) {
    const [bx, by, bz] = [0, -0.28, -1.0];
    back(aim(180, -14), { many: 50 });
    strayed(1, -0.8);
    strayed(-1, -0.8);
    for (let k = 0; k < 28; k++) {
      const e0 = mix(-1.2, 1.2, k / 27);
      const a0 = rnd() * 6.3;
      const pts = Array.from({ length: 16 }, (_, q) => {
        const a = a0 + (q / 15) * 3.6;
        const e = e0 + Math.sin((q / 15) * Math.PI) * 0.22;
        return [bx + Math.cos(e) * Math.cos(a) * 0.36, by + Math.cos(e) * Math.sin(a) * 0.33, bz - Math.sin(e) * 0.24];
      });
      set.add(pts, 0.1, { mid: [bx, by, bz], tip: 0.7, root: 0.7, look: (p) => [p[0] - bx, p[1] - by, p[2] - bz] });
    }
    const core = mesh(T, new T.SphereGeometry(0.3, 18, 14), paint(T, color, 0.7), [bx, by, bz]);
    core.scale.set(1.08, 1, 0.75);
    all.add(core);
  }
  if (kind === 4 || kind === 5) {
    const braid = kind === 5;
    for (const s of [-1, 1]) {
      const to = braid ? aim(s * 112, -22) : aim(s * 104, 16);
      // Har tomon o'z tuguniga tortiladi: farq o'rtada.
      back(to, { side: s, many: 30, till: 178 });
      for (let i = 0; i < 26; i++) {
        const phi = mix(35, 165, i / 25) * RAD;
        set.add(over(unit([s * 0.03, Math.sin(phi), Math.cos(phi)]), to, 0.035, 0.06, 13, 0.05, 0.05), 0.09, { tip: 0.5, root: 0.7 });
      }
      const p = on(to, 0.1);
      const band = ['#ff5d9a', '#ff4d6e'][kind - 4];
      if (!braid) {
        tie([p[0] + s * 0.03, p[1], p[2]], 0.1, band, [0, Math.PI / 2, 0]);
        for (let i = 0; i < 46; i++) {
          const a = rnd() * 6.3;
          const r = Math.sqrt(rnd());
          const end = mix(-1.75, -1.35, r) + rnd() * 0.15;
          const pts = Array.from({ length: 17 }, (_, k) => {
            const q = k / 16;
            const fat = (0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, q * 1.15 + 0.05)) ** 0.8) * r;
            return [
              p[0] + s * (0.05 + 0.3 * Math.sin(Math.min(1, q * 2.1) * 1.57) - 0.08 * q) + Math.cos(a) * fat,
              mix(p[1], end, q ** 1.35) + 0.12 * Math.sin(Math.PI * Math.min(1, q * 2.6)),
              mix(p[2], 0.5, q) + Math.sin(a) * fat + 0.03 * Math.sin(q * 7 + a),
            ];
          });
          set.add(pts, 0.07, { mid: [p[0] + s * 0.28, p[1], p[2] + 0.1], tone: mix(0.6, 1.08, r), tip: 0.35, look: (v) => [Math.cos(a) * 0.8 + s * 0.2, 0.1, Math.sin(a) * 0.8 + 0.3] });
        }
      } else {
        // Kokil: uch tutam bir-birining ustidan o'tadi.
        const line = (q) => {
          const y = mix(p[1], -2.5, q);
          return [s * mix(Math.abs(p[0]), 0.62, clamp(q * 1.6)), y, mix(p[2], curve(DRAPE, y) + 0.05, clamp(q * 2.2))];
        };
        for (let m = 0; m < 3; m++) {
          const pts = Array.from({ length: 72 }, (_, k) => {
            const q = k / 71;
            const a = q * 23 + (m * Math.PI * 2) / 3;
            const c = line(q);
            const fat = mix(0.1, 0.06, q);
            return [c[0] + Math.sin(a) * fat, c[1], c[2] + Math.sin(a * 2) * fat * 0.55];
          });
          set.add(pts, 0.085, { tube: true, tip: 0.55, root: 0.8, look: () => [0, 0, 1] });
        }
        const e = line(1);
        tie(e, 0.055, band, [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 12; i++) {
          const a = i * 0.55;
          set.add(Array.from({ length: 6 }, (_, k) => [e[0] + Math.cos(a) * 0.05 * Math.sin(k * 0.6), e[1] - k * 0.055, e[2] + 0.02 + Math.sin(a) * 0.05 * Math.sin(k * 0.6)]), 0.04, { tip: 0.4, look: () => [Math.cos(a), 0, 1] });
        }
      }
    }
  }
  all.add(set.done(color), cap(T, head, color));
  return all;
}

// Soch tagidagi to'q qatlam: tutamlar orasidan teri ko'rinmasin.
function cap(T, head, color) {
  const g = new T.BufferGeometry();
  const list = [];
  const [COLS, ROWS] = [72, 18];
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
    const az = (c / COLS) * 360 - 180;
    const el = mix(hairline(az) + 2.5, 90, r / ROWS);
    const d = aim(az, el);
    const q = head.skull(d) + mix(0.004, 0.024, clamp(r / 3));
    list.push(...d.map((x, i) => head.C[i] + x * q));
  }
  const tri = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * (COLS + 1) + c;
    tri.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1);
  }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(list), 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  return mesh(T, g, new T.MeshStandardMaterial({ color: new T.Color(color).multiplyScalar(0.55), roughness: 0.75 }));
}

// Ro'mol: yuz ochiq, iyak ostidan o'ralgan, yelkada burma.
function scarf(T, head, color) {
  const all = new T.Group();
  const silk = new T.MeshStandardMaterial({ color, roughness: 0.46, side: T.DoubleSide, bumpScale: 0.6 });
  silk.map = picture(T, 512, 512, (c, w, h) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    const rnd = dice(3);
    c.strokeStyle = 'rgba(0,0,0,.05)';
    for (let k = 0; k < 500; k++) {
      const y = rnd() * h;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y + rnd() * 6);
      c.stroke();
    }
  });
  const pole = unit([0, 0.1, -1]);
  const edge = (a) => unit([Math.sin(a) * 1.72, -0.38 + 1.06 * Math.cos(a), 1]);
  all.add(sheet(T, 90, 34, (u, v) => {
    const a = u * Math.PI * 2;
    const d = unit(mix3(edge(a), pole, v ** 1.05 * 0.999));
    // Pastki qismi yumshoq burmali, tepasi tekis.
    const low = clamp(-d[1] * 1.6 + 0.2);
    const fold = Math.sin(v * 26 + Math.cos(a) * 3) * 0.012 * (0.35 + low) + Math.sin(v * 11 + a * 2) * 0.012;
    const lip = v < 0.03 ? -0.03 : 0;
    const r = head.skull(d) + 0.055 + 0.07 * Math.sin(Math.min(1, v * 1.6) * 1.57) + fold + lip;
    return d.map((x, i) => head.C[i] + x * r);
  }, silk));
  const rx = [[-2.45, 1.42], [-2.1, 1.2], [-1.75, 0.98], [-1.45, 0.76], [-1.15, 0.72], [-0.8, 0.8], [-0.45, 0.84]];
  const zf = [[-2.45, 1.36], [-2.1, 1.22], [-1.75, 1.06], [-1.45, 0.98], [-1.15, 1.06], [-0.95, 1.12]];
  all.add(sheet(T, 90, 40, (u, v) => {
    const a = u * Math.PI * 2 + Math.PI;
    const y0 = mix(-0.5 - 0.42 * Math.max(0, Math.cos(a)) ** 0.7, -2.35 - 0.1 * Math.cos(a), v);
    // Burmalar bir yelkadan ikkinchisiga qiyshaygan.
    const y = y0 + Math.sin(a) * 0.12 * v;
    const f = Math.sin(v * 24 + a * 1.4 + Math.sin(a * 2)) * 0.034 + Math.sin(v * 11 - a * 2) * 0.02;
    const front = Math.cos(a) > 0;
    const x = (curve(rx, y) + f) * Math.sin(a);
    const z = front ? 0.1 + (curve(zf, y) - 0.1 + f) * Math.cos(a) : 0.1 + (0.72 + 0.12 * v + f) * Math.cos(a);
    return [x, y, z];
  }, silk));
  return all;
}

const metal = (T, color, rough = 0.2) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 2.6 });
const gem = (T, color) => new T.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.04, envMapIntensity: 3.2, flatShading: true });
const stone = (T, r) => new T.SphereGeometry(r, 7, 5);

// Chap quloq sirg'asi: ilingan joyi 0 nuqtada, o'zi pastga osiladi.
export function earring(T, kind) {
  const all = new T.Group();
  const gold = metal(T, '#e8b24a');
  const add = (g, m, at, turn) => {
    const x = mesh(T, g, m, at);
    if (turn) x.rotation.set(...turn);
    all.add(x);
    return x;
  };
  if (kind === 1) {
    add(new T.SphereGeometry(0.022, 10, 8), gold, [0, 0, 0]);
    add(new T.SphereGeometry(0.066, 24, 18), new T.MeshStandardMaterial({ color: '#fff4ea', roughness: 0.16, metalness: 0.15, envMapIntensity: 1.8 }), [0, -0.085, 0]);
  }
  if (kind === 2) add(new T.TorusGeometry(0.15, 0.017, 10, 40), gold, [0, -0.15, 0], [0, 0.5, 0]);
  if (kind === 3) {
    const silver = metal(T, '#f2f6ff', 0.12);
    add(stone(T, 0.032), gem(T, '#f4fbff'), [0, 0, 0]);
    add(new T.CapsuleGeometry(0.006, 0.09, 3, 6), silver, [0, -0.08, 0]);
    add(stone(T, 0.03), gem(T, '#dff3ff'), [0, -0.12, 0]);
    add(new T.ConeGeometry(0.052, 0.13, 7), gem(T, '#d2efff'), [0, -0.19, 0]);
    add(new T.ConeGeometry(0.052, 0.05, 7), gem(T, '#eefaff'), [0, -0.28, 0], [Math.PI, 0, 0]);
  }
  if (kind === 4) {
    add(new T.SphereGeometry(0.02, 10, 8), gold, [0, 0, 0]);
    const s = new T.Shape();
    s.moveTo(0, -0.08);
    s.bezierCurveTo(-0.13, 0.01, -0.075, 0.1, 0, 0.045);
    s.bezierCurveTo(0.075, 0.1, 0.13, 0.01, 0, -0.08);
    add(new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 4, curveSegments: 14 }), new T.MeshStandardMaterial({ color: '#e2123f', roughness: 0.12, envMapIntensity: 1.8 }), [0, -0.11, -0.01], [0, 0.35, 0]);
  }
  if (kind === 5) {
    const ruby = new T.MeshStandardMaterial({ color: '#c4122e', roughness: 0.1, envMapIntensity: 2 });
    const teal = new T.MeshStandardMaterial({ color: '#14a596', roughness: 0.2, envMapIntensity: 1.6 });
    add(new T.SphereGeometry(0.03, 12, 10), ruby, [0, 0, 0.01]);
    add(new T.TorusGeometry(0.036, 0.009, 8, 20), gold, [0, 0, 0]);
    // Yarim oy va osilgan tangachalar.
    add(new T.TorusGeometry(0.095, 0.02, 8, 24, Math.PI), gold, [0, -0.055, 0], [0, 0, Math.PI]);
    add(new T.SphereGeometry(0.026, 12, 10), teal, [0, -0.09, 0.012]);
    for (let k = -2; k <= 2; k++) {
      const y = -0.155 + Math.abs(k) * 0.022;
      add(new T.SphereGeometry(0.009, 8, 6), gold, [k * 0.04, y, 0]);
      add(new T.SphereGeometry(0.012, 8, 6), k % 2 ? ruby : teal, [k * 0.04, y - 0.028, 0]);
      add(new T.CylinderGeometry(0.019, 0.019, 0.006, 14), gold, [k * 0.04, y - 0.062, 0], [Math.PI / 2, 0, 0]);
    }
  }
  return all;
}

export function rose(T, size, color, rnd) {
  const all = new T.Group();
  const look = new T.MeshStandardMaterial({ color, roughness: 0.62, side: T.DoubleSide });
  for (let ring = 0; ring < 4; ring++) {
    const n = 3 + ring * 2;
    for (let k = 0; k < n; k++) {
      const open = 0.25 + ring * 0.34;
      const a0 = (k / n) * 6.283 + ring * 0.7 + rnd() * 0.2;
      const len = size * (0.55 + ring * 0.16);
      const half = 1.5 / (ring + 1.6);
      all.add(sheet(T, 6, 5, (u, v) => {
        const a = a0 + (u - 0.5) * 2 * half * Math.sin(Math.PI * (0.18 + v * 0.62));
        const e = open * Math.sin(v * 1.5) ** 1.3 * 1.25;
        const r = size * 0.05 + len * v * Math.sin(e);
        const back = v > 0.8 ? (v - 0.8) * size * 0.35 * ring * 0.5 : 0;
        return [Math.cos(a) * (r + back), Math.sin(a) * (r + back), len * v * Math.cos(e) - back * 0.6 + size * 0.05 * Math.sin(u * 6.3)];
      }, look));
    }
  }
  const petals = all.children.map((m) => m.geometry);
  return new T.Group().add(mesh(T, T.mergeGeometries(petals), look));
}

// Bezaklar. Qaytgan guruhda move(now) bo'lsa har kadrda chaqiriladi (kapalak qanot qoqadi). big - soch qalinligi.
export function ornament(T, head, kind, hair, big) {
  const all = new T.Group();
  const rnd = dice(kind * 17 + 2);
  const gold = metal(T, '#efbd55', 0.18);
  // Bosh ustiga o'tqazish: obyektning z o'qi boshdan tashqariga qaraydi.
  const sit = (x, az, el, off = 0) => {
    const d = aim(az, el);
    const r = head.skull(d) + big + off;
    x.position.set(...d.map((q, i) => head.C[i] + q * r));
    x.lookAt(x.position.x + d[0], x.position.y + d[1], x.position.z + d[2]);
    all.add(x);
    return x;
  };
  if (kind === 1) {
    const r0 = 0.72 + big;
    const band = (a) => [Math.sin(a) * r0, 0, Math.cos(a) * r0 * 0.98];
    const crown = new T.Group();
    const put = (g, m, at, turn) => {
      const x = mesh(T, g, m, at);
      if (turn) x.rotation.set(...turn);
      crown.add(x);
    };
    const ring = new T.TorusGeometry(r0, 0.018, 8, 60, Math.PI);
    put(ring, gold, [0, 0, 0], [-Math.PI / 2, 0, 0]);
    put(new T.TorusGeometry(r0, 0.012, 8, 60, Math.PI), gold, [0, 0.07, 0], [-Math.PI / 2, 0, 0]);
    for (let k = -8; k <= 8; k++) {
      const a = k * 0.17;
      const [x, , z] = band(a);
      put(stone(T, 0.021), gem(T, '#f6fbff'), [x * 1.01, 0.035, z * 1.01]);
    }
    for (let k = -4; k <= 4; k++) {
      const a = k * 0.3;
      const [x, , z] = band(a);
      const tall = 0.42 * Math.cos(k * 0.3) + 0.06;
      const arch = new T.TorusGeometry(0.1, 0.012, 8, 20, Math.PI);
      arch.scale(1, tall / 0.1, 1);
      put(arch, gold, [x, 0.07, z], [0, a, 0]);
      put(new T.SphereGeometry(k ? 0.026 : 0.036, 14, 10), new T.MeshStandardMaterial({ color: '#fff6ee', roughness: 0.15, envMapIntensity: 1.8 }), [x, 0.09 + tall, z]);
      const drop = new T.SphereGeometry(k ? 0.03 : 0.048, 8, 6);
      drop.scale(0.8, 1.35, 0.6);
      put(drop, gem(T, k % 2 ? '#ffd3e6' : k ? '#e9f6ff' : '#ff2f63'), [x, 0.07 + tall * 0.45, z]);
    }
    crown.position.set(0, hair === 7 ? 0.84 : 0.8, 0.36);
    crown.rotation.x = -0.34;
    all.add(crown);
  }
  if (kind === 2) {
    [['#ff5f97', 0.21, -42, 45], ['#fff3f1', 0.17, -58, 36], ['#ffa7c8', 0.18, -30, 57], ['#ff8d6e', 0.13, -68, 25], ['#fff3f1', 0.12, -20, 68]].forEach(([c, s, az, el]) => sit(rose(T, s, c, rnd), az, el, 0));
    const leaf = new T.MeshStandardMaterial({ color: '#3f9a5c', roughness: 0.6, side: T.DoubleSide });
    for (const [az, el, turn] of [[-46, 28, 2.4], [-30, 38, -0.6], [-70, 40, 1.4], [-16, 58, -0.4]]) {
      const x = sit(new T.Group(), az, el, 0.01);
      const l = sheet(T, 6, 8, (u, v) => [(u - 0.5) * 0.15 * Math.sin(Math.PI * v), v * 0.26, 0.05 * Math.sin(Math.PI * v) + Math.abs(u - 0.5) * 0.05], leaf);
      l.rotation.z = turn;
      x.add(l);
    }
  }
  if (kind === 3) {
    const satin = new T.MeshStandardMaterial({ color: '#f5337a', roughness: 0.32, side: T.DoubleSide, envMapIntensity: 1.5 });
    const bow = new T.Group();
    for (const s of [-1, 1]) {
      bow.add(sheet(T, 20, 14, (u, v) => {
        const a = u * Math.PI * 2;
        const w = Math.sin(Math.min(1, v * 1.1) * 1.9);
        return [s * v * 0.44, Math.sin(a) * (0.03 + 0.21 * w) + v * 0.05, Math.cos(a) * (0.03 + 0.1 * w) + 0.012 * Math.sin(a * 5) * (1 - v)];
      }, satin));
      const tail = sheet(T, 8, 12, (u, v) => [s * (0.03 + v * 0.2 + (u - 0.5) * (0.07 + v * 0.13)), -0.03 - v * 0.42 - (v === 1 ? Math.abs(u - 0.5) * 0.12 : 0), 0.03 + 0.05 * Math.sin(v * 5) + 0.02 * Math.sin(u * 9)], satin);
      bow.add(tail);
    }
    const knot = mesh(T, new T.SphereGeometry(0.075, 16, 12), satin, [0, 0, 0.03]);
    knot.scale.set(0.8, 1.05, 0.9);
    bow.add(knot);
    sit(bow, 38, 50, 0.09).rotateZ(-0.35);
  }
  if (kind === 4) {
    // Yuzdagi yaltiroq toshlar: ko'z tagi, chakka va peshona.
    const spots = [[0, 0.56, 0.036], [0, 0.65, 0.022], [0, 0.48, 0.02]];
    for (const s of [-1, 1]) spots.push([s * 0.5, 0.12, 0.024], [s * 0.565, 0.05, 0.021], [s * 0.45, -0.17, 0.019], [s * 0.385, -0.205, 0.023], [s * 0.315, -0.215, 0.018], [s * 0.52, -0.1, 0.022]);
    spots.forEach(([x, y, r], k) => {
      const m = mesh(T, stone(T, r), gem(T, ['#f3fbff', '#ffd6ea', '#d9f1ff'][k % 3]), [x, y, head.front(x, y) + 0.004], false);
      m.scale.z = 0.6;
      m.rotation.set(rnd() * 3, rnd() * 3, 0);
      all.add(m);
    });
    all.move = (now) => all.children.forEach((m, k) => (m.rotation.z = Math.sin(now / 420 + k * 1.7) * 0.5));
  }
  if (kind === 5) {
    // Do'ppi: to'rt burchakli, qora baxmalda oq bodom va gulli hoshiya.
    const look = new T.MeshStandardMaterial({ roughness: 0.85, side: T.DoubleSide, map: picture(T, 1024, 512, (c, w, h) => {
      c.fillStyle = '#14131c';
      c.fillRect(0, 0, w, h);
      const almond = (x, y, s, turn) => {
        c.save();
        c.translate(x, y);
        c.rotate(turn);
        c.scale(s, s);
        for (const [k, col] of [[1, '#fff'], [0.72, '#14131c'], [0.46, '#fff']]) {
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(0, -46 * k);
          c.bezierCurveTo(34 * k, -14 * k, 30 * k, 34 * k, 0, 36 * k);
          c.bezierCurveTo(-30 * k, 34 * k, -28 * k, -4 * k, 0, -46 * k);
          c.fill();
        }
        c.strokeStyle = '#fff';
        c.lineWidth = 2.5;
        for (let a = -2.4; a <= 2.4; a += 0.48) {
          c.beginPath();
          c.moveTo(Math.sin(a) * 36, 6 + Math.cos(a) * 36);
          c.lineTo(Math.sin(a) * 45, 6 + Math.cos(a) * 45);
          c.stroke();
        }
        c.restore();
      };
      for (let k = 0; k < 4; k++) almond((k + 0.5) * 256, 150, 1.75, Math.PI);
      c.fillStyle = '#b3152f';
      c.fillRect(0, 318, w, 194);
      for (let k = 0; k < 16; k++) {
        almond((k + 0.5) * 64, 412, 0.72, k % 2 ? 0.25 : -0.25);
        c.fillStyle = '#ffcf4a';
        c.beginPath();
        c.arc(k * 64, 370, 7, 0, 7);
        c.arc(k * 64, 462, 7, 0, 7);
        c.fill();
      }
      c.fillStyle = '#ffcf4a';
      c.fillRect(0, 322, w, 7);
      c.fillRect(0, 496, w, 9);
    }) });
    const prof = [[0, 0.02, 0.36], [0.3, 0.38, 0.33], [0.56, 0.57, 0.22], [0.62, 0.62, 0.15], [1, 0.7, -0.18]];
    const cap5 = sheet(T, 64, 20, (u, v) => {
      const a = u * Math.PI * 2 + Math.PI / 4;
      const q = 1 / (Math.abs(Math.cos(a)) ** 3.4 + Math.abs(Math.sin(a)) ** 3.4) ** (1 / 3.4);
      const r = curve(prof.map(([k, x]) => [k, x]), v) * mix(q, 1, clamp((v - 0.8) / 0.2) * 0.5) * 1.02;
      // Tepasida to'rt qirra do'ppaygan.
      const ridge = v < 0.6 ? 0.07 * (1 - v / 0.6) * Math.abs(Math.cos(a * 2)) * clamp(v * 6) : 0;
      return [Math.cos(a) * r, curve(prof.map(([k, , y]) => [k, y]), v) + ridge, Math.sin(a) * r * 1.04];
    }, look);
    cap5.rotation.set(-0.13, Math.PI / 4, 0, 'YXZ');
    const holder = new T.Group();
    holder.add(cap5);
    cap5.rotation.set(0, Math.PI / 4, 0);
    holder.rotation.x = -0.02;
    holder.position.set(0, 0.93 + big * 0.7, 0.3);
    const k = 0.98 + big * 1.1;
    holder.scale.set(k, 1, k);
    all.add(holder);
  }
  if (kind === 6) {
    const wing = picture(T, 256, 256, (c, w, h) => {
      const g = c.createRadialGradient(0, h * 0.6, 10, 0, h * 0.5, w);
      g.addColorStop(0, '#ffd1f1');
      g.addColorStop(0.35, '#b57bff');
      g.addColorStop(0.75, '#4c4cf0');
      g.addColorStop(1, '#140f3c');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#1a123fcc';
      c.lineWidth = 4;
      for (let k = 0; k < 8; k++) {
        c.beginPath();
        c.moveTo(0, h * 0.6);
        c.quadraticCurveTo(w * 0.4, h * (0.5 + (k - 4) * 0.08), w, h * (k / 7));
        c.stroke();
      }
      c.fillStyle = '#ffffffdd';
      for (let k = 0; k < 9; k++) {
        c.beginPath();
        c.arc(w * 0.88, h * (0.1 + k * 0.1), 6, 0, 7);
        c.fill();
      }
    });
    const look = new T.MeshStandardMaterial({ map: wing, side: T.DoubleSide, roughness: 0.35, envMapIntensity: 1.6 });
    const bug = new T.Group();
    const wings = [-1, 1].map((s) => {
      const g = new T.Group();
      const up = sheet(T, 14, 10, (u, v) => {
        const a = mix(0.05, 1.45, v);
        const r = 0.34 * u * (0.72 + 0.4 * Math.sin(v * 2.6));
        return [s * Math.cos(a) * r, Math.sin(a) * r, 0.015 * Math.sin(u * 6)];
      }, look);
      const low = sheet(T, 12, 10, (u, v) => {
        const a = mix(-1.25, 0.1, v);
        const r = 0.24 * u * (0.75 + 0.35 * Math.sin(v * 3));
        return [s * Math.cos(a) * r, Math.sin(a) * r, 0];
      }, look);
      g.add(up, low);
      bug.add(g);
      return g;
    });
    const dark = paint(T, '#1b1330', 0.5);
    bug.add(mesh(T, new T.CapsuleGeometry(0.02, 0.17, 4, 10), dark, [0, 0, 0.01]));
    for (const s of [-1, 1]) {
      const h = mesh(T, new T.CapsuleGeometry(0.004, 0.11, 3, 6), dark, [s * 0.03, 0.15, 0.02]);
      h.rotation.z = -s * 0.5;
      bug.add(h);
    }
    sit(bug, 34, 46, 0.05).rotateZ(-0.45);
    all.move = (now) => {
      const a = 0.45 + 0.42 * Math.sin(now / 260) + 0.12 * Math.sin(now / 90) * Math.max(0, Math.sin(now / 1900));
      wings.forEach((w, k) => (w.rotation.y = (k ? -1 : 1) * a));
    };
    all.move(0);
  }
  return all;
}
