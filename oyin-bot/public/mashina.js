// Poyga mashinasi: kuzov ko'ndalang kesimlar bo'yicha silliq tortiladi, oyna, fara va chiziqlar shu sirtning o'ziga yopishadi.
// Shakl bir marta yasaladi, har mashina faqat o'z bo'yog'ini oladi.
import { paint, mesh, weld, picture } from './hajm.js';
import { halo } from './muhit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Nuqtalar orasidan silliq o'tadigan egri chiziq: list - [[z, qiymat], ...]
function curve(list) {
  return (z) => {
    if (z <= list[0][0]) return list[0][1];
    const k = list.findIndex((p) => p[0] >= z);
    if (k < 0) return list.at(-1)[1];
    const [a, b] = [list[k - 1], list[k]];
    const t = (z - a[0]) / (b[0] - a[0]);
    const m = (i) => {
      const [p, q] = [list[Math.max(0, i - 1)], list[Math.min(list.length - 1, i + 1)]];
      return ((q[1] - p[1]) / (q[0] - p[0])) * (b[0] - a[0]);
    };
    const [m1, m2] = [m(k - 1), m(k)];
    return a[1] + t * (m1 + t * (3 * (b[1] - a[1]) - 2 * m1 - m2 + t * (m1 + m2 - 2 * (b[1] - a[1]))));
  };
}
// Kesim: nuqtalar bo'ylab t (0 past, 1 tepa o'rtasi) joyidagi [x, y].
function along(points, t) {
  const n = points.length - 1;
  const k = Math.min(n - 1, Math.floor(t * n));
  const u = t * n - k;
  const [a, b, c, d] = [points[Math.max(0, k - 1)], points[k], points[k + 1], points[k + 2] || [-points[k][0], points[k][1]]];
  return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3));
}

const [AXLES, RADIUS, ARCH] = [[-1.36, 1.32], 0.37, 0.425]; // g'ildirak o'qlari, g'ildirak va arka radiusi
const [NOSE, TAIL] = [-2.28, 2.2];
const wide = curve([[-2.28, 0.86], [-1.9, 0.92], [-1.36, 0.965], [-0.7, 0.92], [0, 0.905], [0.7, 0.935], [1.32, 0.99], [1.9, 0.96], [2.2, 0.92]]);
const deck = curve([[-2.28, 0.56], [-2, 0.62], [-1.5, 0.71], [-0.9, 0.81], [-0.4, 0.86], [0.6, 0.88], [1.3, 0.92], [1.8, 0.95], [2.2, 0.94]]);
const fender = curve([[-2.28, 0], [-1.9, 0.05], [-1.36, 0.125], [-0.7, 0.05], [0, 0.0], [0.7, 0.03], [1.32, 0.075], [1.8, 0.02], [2.2, 0]]);
const sill = (z) => {
  const near = AXLES.map((a) => ARCH ** 2 - (z - a) ** 2).find((v) => v > 0);
  const low = 0.17 + clamp((-z - 1.9) * 0.1, 0, 0.05) + clamp((z - 1.8) * 0.35, 0, 0.12);
  return near ? Math.max(low, RADIUS + Math.sqrt(near)) : low;
};
// Kuzov sirti: z - uzunlik bo'ylab, t - pastdan tepaga.
function body(z, t) {
  // Old va orqa uchi yumaloqlanib yopiladi.
  const end = z < -2.02 ? (-2.02 - z) / (-2.02 - NOSE) : z > 2.07 ? (z - 2.07) / (TAIL - 2.07) : 0;
  const e = Math.sqrt(Math.max(0, 1 - end * end));
  const [w, y0, top] = [wide(z), sill(z), deck(z)];
  const edge = top + fender(z);
  const h = edge - y0;
  const [x, y] = along([[w * 0.965, y0], [w, y0 + h * 0.3], [w * 0.985, y0 + h * 0.62], [w * 0.93, y0 + h * 0.9], [w * 0.77, edge + 0.005], [w * 0.52, top + 0.02], [w * 0.26, top + 0.035], [0, top + 0.04]], t);
  if (!end) return [x, y, z];
  const mid = z < 0 ? 0.43 : 0.62;
  return [x * (z < 0 ? 0.72 + 0.28 * e : 0.9 + 0.1 * e), mid + (y - mid) * (z < 0 ? 0.12 + 0.88 * e : 0.2 + 0.8 * e), z];
}
const roof = curve([[-0.98, 0.8], [-0.75, 0.915], [-0.4, 1.085], [-0.05, 1.215], [0.3, 1.265], [0.7, 1.235], [1.1, 1.13], [1.5, 1.0], [1.78, 0.93]]);
const belt = curve([[-0.98, 0.6], [-0.7, 0.7], [-0.2, 0.765], [0.5, 0.77], [1.1, 0.735], [1.78, 0.6]]);
function cabin(z, t) {
  const [low, top, w] = [deck(z) - 0.02, roof(z), belt(z)];
  const h = Math.max(0.01, top - low);
  const up = w - Math.min(0.24, h * 0.62);
  return along([[w + 0.02, low], [w - 0.03, low + h * 0.26], [up + (w - up) * 0.3, low + h * 0.68], [up - 0.04, low + h * 0.93], [up * 0.55, top - 0.004], [0, top + 0.004]], t).concat(z);
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a, b) => a.map((v, k) => v - b[k]);
const unit = (a) => {
  const n = Math.hypot(...a) || 1;
  return a.map((v) => v / n);
};
const steps = (...marks) => marks.slice(1).flatMap(([to, n], k) => Array.from({ length: n }, (_, q) => marks[k][0] + ((to - marks[k][0]) * (q + (k ? 1 : 0))) / n).filter((v, q) => k || q >= 0)).concat(marks.at(-1)[0]).filter((v, k, all) => !k || v > all[k - 1] + 1e-6);

// Sirtni uchburchaklarga bo'ladi. pick(z, t) - qaysi bo'yoqqa tegishli, lift - sirtdan qancha ko'tariladi.
function sheet(shape, zs, ts, pick, out, lift = 0) {
  const normal = (z, t) => {
    const [dz, dt] = [0.004, 0.004];
    const n = unit(cross(less(shape(z, Math.min(1, t + dt)), shape(z, Math.max(0, t - dt))), less(shape(z + dz, t), shape(z - dz, t))));
    if (t === 1) n[0] = 0;
    return unit(n);
  };
  const grid = zs.map((z) => ts.map((t) => {
    const n = normal(clamp(z, NOSE + 0.005, TAIL - 0.005), t);
    return [shape(z, t).map((v, k) => v + n[k] * lift), n];
  }));
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < ts.length - 1; j++) {
    const part = pick((zs[i] + zs[i + 1]) / 2, (ts[j] + ts[j + 1]) / 2);
    if (!part) continue;
    const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
    for (const q of [1, -1]) for (const v of q > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) {
      out[part].push([[v[0][0] * q, v[0][1], v[0][2]], [v[1][0] * q, v[1][1], v[1][2]]]);
    }
  }
}

const memo = new WeakMap();
function build(T) {
  if (memo.has(T)) return memo.get(T);
  const out = { paint: [], glass: [], dark: [], lamp: [], tail: [], chrome: [], stripe: [], brake: [] };
  const arch = (a) => Array.from({ length: 11 }, (_, k) => [a - ARCH * Math.cos((k * Math.PI) / 10) * 0.9999]);
  const zs = [...new Set([...[NOSE, -2.279, -2.27, -2.25, -2.22, -2.18, -2.13, -2.08, -2.02, -1.92, -1.84], ...arch(AXLES[0]).flat(), -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.72, ...arch(AXLES[1]).flat(), 1.85, 1.98, 2.07, 2.12, 2.16, 2.185, 2.196, TAIL])].sort((a, b) => a - b);
  const ts = Array.from({ length: 22 }, (_, k) => k / 21);
  sheet(body, zs, ts, () => 'paint', out);
  const cz = steps([-0.98], [-0.9, 1], [-0.12, 9], [-0.02, 1], [0.5, 4], [0.58, 1], [0.92, 3], [1.62, 7], [1.78, 2]);
  const ct = steps([0], [0.09, 1], [0.44, 5], [0.52, 1], [0.6, 1], [1, 7]);
  sheet(cabin, cz, ct, (z, t) => {
    if (t > 0.6 && z > -0.9 && z < -0.12) return 'glass'; // old oyna
    if (t > 0.6 && z > 0.92 && z < 1.62) return 'glass'; // orqa oyna
    if (t > 0.09 && t < 0.44 && z > -0.62 && z < 1.12) return z > 0.5 && z < 0.58 ? 'dark' : 'glass'; // yon oynalar
    if (t < 0.09) return 'dark';
    return 'paint';
  }, out);
  // Sirtga yopishgan bo'laklar
  const patch = (part, shape, z1, z2, t1, t2, nz = 6, nt = 4, lift = 0.006) => sheet(shape, Array.from({ length: nz + 1 }, (_, k) => z1 + ((z2 - z1) * k) / nz), Array.from({ length: nt + 1 }, (_, k) => t1 + ((t2 - t1) * k) / nt), () => part, out, lift);
  patch('dark', body, -2.14, -1.82, 0.47, 0.62, 10, 5); // fara qorasi
  patch('lamp', body, -2.11, -1.87, 0.5, 0.535, 10, 2, 0.012);
  patch('lamp', body, -2.1, -2.02, 0.53, 0.6, 4, 3, 0.012);
  patch('dark', body, -2.279, -2.235, 0.34, 1, 3, 12, 0.005); // havo panjarasi
  patch('dark', body, -2.24, -2.05, 0.0, 0.2, 5, 4, 0.006);
  patch('dark', body, -1.35, -1.05, 0.64, 0.7, 5, 3); // kapot teshiklari
  for (const z of [-0.72, 0.6]) patch('dark', body, z, z + 0.014, 0.05, 0.6, 1, 14, 0.003); // eshik choklari
  patch('dark', body, -0.72, 0.6, 0.05, 0.062, 12, 1, 0.003);
  patch('dark', body, -1.72, -1.705, 0.58, 1, 1, 12, 0.003); // kapot choki
  patch('chrome', body, 0.38, 0.54, 0.4, 0.425, 3, 1, 0.014); // tutqich
  patch('stripe', body, -2.02, -0.82, 0.86, 0.945, 14, 1, 0.004);
  patch('stripe', cabin, -0.1, 0.9, 0.8, 0.93, 12, 1, 0.004);
  // Orqa: yaxlit chiroq chizig'i va qora panel
  const box = (part, a, b, c, r, at, turn) => out[part].push(['shape', new T.RoundedBoxGeometry(a, b, c, part === 'paint' ? 2 : 1, r), at, turn]);
  box('dark', 1.62, 0.2, 0.06, 0.028, [0, 0.755, 2.185]);
  box('tail', 1.54, 0.035, 0.05, 0.012, [0, 0.8, 2.205]);
  for (const k of [-1, 1]) {
    box('tail', 0.34, 0.035, 0.05, 0.012, [k * 0.6, 0.725, 2.205]);
    box('tail', 0.035, 0.1, 0.05, 0.012, [k * 0.755, 0.762, 2.205]);
    // Yon oynacha
    box('paint', 0.2, 0.12, 0.13, 0.045, [k * 0.98, 0.955, -0.48], [0, 0, 0]);
    box('dark', 0.16, 0.03, 0.05, 0.01, [k * 0.84, 0.9, -0.48]);
    box('chrome', 0.15, 0.085, 0.01, 0.004, [k * 0.98, 0.955, -0.411]);
    // Qanot tirgaklari
    box('dark', 0.03, 0.26, 0.2, 0.012, [k * 0.5, 1.05, 1.98]);
    box('dark', 0.025, 0.16, 0.38, 0.01, [k * 0.88, 1.17, 2.02]);
    box('dark', 0.05, 0.07, 1.75, 0.02, [k * 0.93, 0.17, 0]);
    out.chrome.push(['shape', new T.CylinderGeometry(0.062, 0.062, 0.16, 18, 1, true).rotateX(Math.PI / 2), [k * 0.42, 0.33, 2.2]], ['shape', new T.CylinderGeometry(0.062, 0.062, 0.16, 18, 1, true).rotateX(Math.PI / 2), [k * 0.57, 0.33, 2.2]]);
    out.dark.push(['shape', new T.CylinderGeometry(0.055, 0.055, 0.1, 14).rotateX(Math.PI / 2), [k * 0.42, 0.33, 2.2]], ['shape', new T.CylinderGeometry(0.055, 0.055, 0.1, 14).rotateX(Math.PI / 2), [k * 0.57, 0.33, 2.2]]);
  }
  // Qanot: samolyot qanotidek egri
  const foil = new T.Shape();
  foil.moveTo(-0.17, 0);
  foil.bezierCurveTo(-0.14, 0.045, 0.02, 0.05, 0.17, 0.075);
  foil.bezierCurveTo(0.05, 0.02, -0.08, 0, -0.17, 0);
  out.dark.push(['shape', new T.ExtrudeGeometry(foil, { depth: 1.76, bevelEnabled: false, curveSegments: 8 }).rotateY(-Math.PI / 2).translate(0.88, 0, 0), [0, 1.185, 2.02]]);
  box('dark', 1.5, 0.16, 0.3, 0.03, [0, 0.24, 2.04]); // diffuzor
  for (const x of [-0.27, -0.09, 0.09, 0.27]) box('dark', 0.02, 0.15, 0.32, 0.005, [x, 0.24, 2.1]);
  box('dark', 1.76, 0.34, 0.2, 0.05, [0, 0.44, 2.1]); // orqa bamper
  box('dark', 1.5, 0.3, 0.4, 0.05, [0, 0.32, -1.98]);
  box('dark', 1.66, 0.03, 0.4, 0.012, [0, 0.165, -2.02]); // old lab
  box('dark', 1.24, 0.42, 4.1, 0.08, [0, 0.42, 0]); // tag qismi
  // G'ildirak arkalari ichi
  for (const z of AXLES) out.dark.push(['shape', new T.CylinderGeometry(ARCH - 0.004, ARCH - 0.004, 1.42, 22).rotateZ(Math.PI / 2), [0, RADIUS, z]]);

  const flat = (list) => {
    const tris = list.filter((v) => v[0] !== 'shape');
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(tris.flatMap((v) => v[0])), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(tris.flatMap((v) => v[1])), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(tris.length * 2), 2));
    return weld(T, [...(tris.length ? [[g]] : []), ...list.filter((v) => v[0] === 'shape').map(([, s, at, turn]) => [s, at, turn])]);
  };
  const done = Object.fromEntries(Object.entries(out).filter(([, list]) => list.length).map(([k, list]) => [k, flat(list)]));

  // G'ildirak: yelkasi yumaloq shina, o'n kegayli disk va tormoz.
  const spin = (list) => new T.LatheGeometry(list.map(([x, y]) => new T.Vector2(x, y)), 30).rotateZ(-Math.PI / 2);
  const R = RADIUS;
  const tyre = () => spin([[R * 0.72, -0.14], [R * 0.9, -0.15], [R * 0.985, -0.125], [R, -0.09], [R, 0.09], [R * 0.985, 0.125], [R * 0.9, 0.15], [R * 0.72, 0.14]]);
  const rim = (q) => {
    const list = [[spin([[R * 0.74, 0.138], [R * 0.7, 0.145], [R * 0.66, 0.12], [R * 0.66, -0.1]].map(([a, b]) => [a, b])), [0, 0, 0], q > 0 ? undefined : [0, Math.PI, 0]]];
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 + (k % 2 ? 0.17 : -0.17) * 0.9;
      list.push([new T.BoxGeometry(0.03, R * 0.6, 0.026).translate(q * 0.112, R * 0.38, 0).rotateX(a), [0, 0, 0]]);
    }
    list.push([new T.CylinderGeometry(0.052, 0.062, 0.04, 16).rotateZ((-q * Math.PI) / 2).translate(q * 0.12, 0, 0), [0, 0, 0]]);
    return list;
  };
  const X = 0.815;
  done.tyres = weld(T, AXLES.flatMap((z) => [-X, X].map((x) => [tyre(), [x, R, z]])));
  done.discs = weld(T, AXLES.flatMap((z) => [-1, 1].map((q) => [new T.CylinderGeometry(R * 0.55, R * 0.55, 0.03, 24).rotateZ(Math.PI / 2), [q * (X + 0.05), R, z]])));
  done.rims = weld(T, [-1, 1].flatMap((q) => rim(q).map(([s, at, turn]) => [turn ? s.rotateY(turn[1]) : s, [at[0] + q * X, at[1], at[2]]])));
  memo.set(T, done);
  return done;
}

export function motor(w, [light, dark], number) {
  const { T } = w;
  const parts = build(T);
  const g = new T.Group();
  const shell = new T.Group();
  const glow = (color) => new T.MeshBasicMaterial({ color, toneMapped: false });
  const looks = {
    paint: paint(T, light, 0.2, { metalness: 0.42, envMapIntensity: 1.25 }),
    glass: paint(T, '#080b12', 0.03, { metalness: 0.85, envMapIntensity: 1.1 }),
    dark: paint(T, '#0d0e12', 0.5, { metalness: 0.2, side: T.DoubleSide }),
    lamp: glow('#f4fbff'),
    tail: glow('#ff1c34'),
    chrome: paint(T, '#dfe4ec', 0.12, { metalness: 1, side: T.DoubleSide }),
    stripe: paint(T, dark, 0.25, { metalness: 0.3 }),
  };
  for (const [k, look] of Object.entries(looks)) if (parts[k]) shell.add(mesh(T, parts[k], look, [0, 0, 0], k === 'paint' || k === 'dark'));
  const plate = picture(T, 256, 64, (c) => {
    c.fillStyle = '#f5f6f8';
    c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#1a1c22';
    c.lineWidth = 5;
    c.strokeRect(4, 4, 248, 56);
    c.beginPath();
    c.moveTo(62, 4);
    c.lineTo(62, 60);
    c.stroke();
    c.fillStyle = '#1a1c22';
    c.font = '900 42px Nunito, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`0${number}`, 33, 35);
    c.fillText('POYGA', 156, 35);
  });
  shell.add(mesh(T, new T.PlaneGeometry(0.52, 0.13), new T.MeshBasicMaterial({ map: plate }), [0, 0.52, 2.212], false));
  g.stop = halo(w, '#ff1c34', [2.5, 0.7], [0, 0.78, 2.32], 0.34);
  shell.add(g.stop);
  g.beams = [halo(w, '#ff3040', [3, 3.4], [0, 0.03, 3.2], 0.3, true), halo(w, '#fff3d6', [4.2, 15], [0, 0.04, -9.8], 0.5, true)];
  g.add(shell, ...g.beams, mesh(T, parts.tyres, paint(T, '#15161a', 0.9), [0, 0, 0], false), mesh(T, parts.discs, paint(T, '#8d929b', 0.35, { metalness: 0.9 }), [0, 0, 0], false));
  const alloy = paint(T, '#aeb4bf', 0.28, { metalness: 0.9 });
  g.wheels = AXLES.map((z) => {
    const m = mesh(T, parts.rims, alloy, [0, RADIUS, z], false);
    g.add(m);
    return m;
  });
  // Nitro alangasi: ikki qatlam nur, to'rtta trubadan.
  g.fire = new T.Group();
  g.fire.position.set(0, 0.33, 2.26);
  const cone = (r, long) => weld(T, [-0.57, -0.42, 0.42, 0.57].map((x) => [new T.ConeGeometry(r, long, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, long / 2), [x, 0, 0]]));
  const jet = (color, opacity) => new T.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false });
  g.fire.add(mesh(T, cone(0.1, 1.3), jet('#3f7dff', 0.55), [0, 0, 0], false), mesh(T, cone(0.06, 0.75), jet('#cfe6ff', 0.95), [0, 0, 0], false), halo(w, '#5f9bff', [2.2, 1.3], [0, 0, 0.35], 0.75));
  g.add(g.fire);
  g.shell = shell;
  return g;
}
