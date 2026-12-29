// Harakatli o'yinlarning hajmli sahnalari. Har biri world() ga narsalarni qo'yadi va show(holat) beradi.
// O'yin hisobi bu yerda yo'q: faqat berilgan joylar chiziladi.
import { paint, mesh, weld, picture, person, stride, ease, still } from './hajm.js';
import { human, reach, jog, idle, loaded } from './odam.js';
import { crowd, seatRows } from './sahna2.js';
import { halo, beam, sparks, motes, floor, shade } from './muhit.js';

export const tiles = (T, w, h, draw, [a, b] = [1, 1]) => {
  const t = picture(T, w, h, draw);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(a, b);
  return t;
};
export const glowing = (T, color, more) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
const lathe = (T, list, seg = 36) => new T.LatheGeometry(list.map(([x, y]) => new T.Vector2(x, y)), seg);

// ---------- Aeroxokkey ----------
export function rink(w, { W, H, LEFT, RIGHT, R, P }, mine, foe) {
  const { T, scene } = w;
  const [X, Z] = [W / 20, H / 20];
  floor(w, 62, -1.2, ['#20357f', '#05071a'], 'rgba(90, 170, 255, .3)', 15);
  shade(w, 2 * X + 3, 2 * Z + 3, -1.18, 0.9);
  scene.add(halo(w, mine[0], 22, [0, -1.15, Z + 1], 0.6, true), halo(w, foe[0], 22, [0, -1.15, -Z - 1], 0.6, true));
  const ice = picture(T, 768, 1228, (c, a, b) => {
    const k = a / W;
    const g = c.createLinearGradient(0, 0, 0, b);
    g.addColorStop(0, '#3a1440');
    g.addColorStop(0.5, '#0d1238');
    g.addColorStop(1, '#07355a');
    c.fillStyle = g;
    c.fillRect(0, 0, a, b);
    // Olti burchakli to'r
    c.strokeStyle = 'rgba(140, 200, 255, .13)';
    c.lineWidth = 2;
    const r = 5.4 * k;
    for (let y = 0, q = 0; y < b + r; y += r * 1.5, q++) for (let x = q % 2 ? r * 0.866 : 0; x < a + r; x += r * 1.732) {
      c.beginPath();
      for (let n = 0; n < 6; n++) c.lineTo(x + Math.sin(n * 1.0472) * r, y + Math.cos(n * 1.0472) * r);
      c.closePath();
      c.stroke();
    }
    // Bort va darvozadan tushayotgan yog'du rasmning o'ziga chizilgan: har kadrda hisoblanmaydi.
    for (const [y, color] of [[0, foe[0]], [b, mine[0]]]) {
      for (const [x, wide, high, o] of [[0, 0.2, 0.52, 0.45], [a, 0.2, 0.52, 0.45], [a / 2, 0.62, 0.2, 0.8]]) {
        c.save();
        c.translate(x, o > 0.5 ? y : y ? b * 0.76 : b * 0.24);
        c.scale(a * wide, b * high * 0.6);
        const e = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        e.addColorStop(0, color);
        e.addColorStop(1, `${color}00`);
        c.globalAlpha = o;
        c.fillStyle = e;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
    }
    const neon = (color, wide, path) => {
      for (const [m, o] of [[4.2, 0.16], [2.2, 0.35], [1, 1]]) {
        c.globalAlpha = o;
        c.strokeStyle = color;
        c.lineWidth = wide * m;
        c.beginPath();
        path();
        c.stroke();
      }
      c.globalAlpha = 0.9;
      c.strokeStyle = '#fff';
      c.lineWidth = wide * 0.3;
      c.beginPath();
      path();
      c.stroke();
      c.globalAlpha = 1;
    };
    neon('#b46bff', 8, () => {
      c.moveTo(0, b / 2);
      c.lineTo(a, b / 2);
    });
    neon('#b46bff', 8, () => c.arc(a / 2, b / 2, 15 * k, 0, 7));
    neon('#b46bff', 6, () => c.arc(a / 2, b / 2, 2 * k, 0, 7));
    for (const [y, color] of [[0, foe[0]], [b, mine[0]]]) {
      neon(color, 9, () => c.arc(a / 2, y, ((RIGHT - LEFT) / 2) * k, 0, 7));
      for (const x of [0.2, 0.8]) neon(color, 5, () => {
        c.moveTo(a * x + 5 * k, y ? b * 0.74 : b * 0.26);
        c.arc(a * x, y ? b * 0.74 : b * 0.26, 5 * k, 0, 7);
      });
    }
  });
  scene.add(mesh(T, new T.PlaneGeometry(2 * X, 2 * Z).rotateX(-Math.PI / 2), paint(T, '#fff', 0.13, { map: ice, emissive: '#ffffff', emissiveMap: ice, emissiveIntensity: 0.75 }), [0, 0, 0], false));
  const rail = paint(T, '#141a45', 0.18, { metalness: 0.35, envMapIntensity: 1.6 });
  const [high, thick] = [0.75, 0.6];
  for (const k of [-1, 1]) {
    scene.add(mesh(T, new T.RoundedBoxGeometry(thick, high + 0.4, 2 * Z + thick * 2, 4, 0.14), rail, [k * (X + thick / 2), high / 2 - 0.2, 0]));
    const color = k > 0 ? mine : foe;
    const side = LEFT / 10;
    for (const q of [-1, 1]) {
      scene.add(mesh(T, new T.RoundedBoxGeometry(side + 0.2, high + 0.4, thick, 4, 0.14), paint(T, color[0], 0.3), [q * (X - side / 2), high / 2 - 0.2, k * (Z + thick / 2)]));
      // Chetdagi yorug' chiziq
      scene.add(mesh(T, new T.BoxGeometry(0.1, 0.1, Z - 0.1), glowing(T, color[0]), [q * (X + 0.02), high * 0.72, k * (Z / 2)], false),
        mesh(T, new T.BoxGeometry(0.09, 0.05, Z + thick), glowing(T, color[0]), [q * (X + thick - 0.08), high + 0.02, k * (Z / 2 + thick / 2)], false));
    }
    scene.add(mesh(T, new T.BoxGeometry((RIGHT - LEFT) / 10, 0.5, thick), paint(T, '#0b0918', 0.9), [0, -0.24, k * (Z + thick / 2)], false));
    scene.add(mesh(T, new T.BoxGeometry((RIGHT - LEFT) / 10, 0.16, 0.12), glowing(T, color[0]), [0, high * 0.6, k * (Z + thick)], false));
  }
  const p = P / 10;
  const form = lathe(T, [[0, 0.02], [p, 0.02], [p, 0.24], [p * 0.92, 0.32], [p * 0.8, 0.32], [p * 0.72, 0.2], [p * 0.42, 0.2], [p * 0.36, 0.5], [p * 0.42, 0.74], [p * 0.3, 0.86], [0, 0.88]]);
  const pads = [mine, foe].map(([color]) => mesh(T, form, paint(T, color, 0.2, { emissive: color, emissiveIntensity: 0.32 })));
  pads.forEach((m, k) => m.add(halo(w, [mine, foe][k][0], p * 5, [0, 0.02, 0], 0.65, true), mesh(T, new T.TorusGeometry(p * 0.9, 0.035, 8, 40).rotateX(Math.PI / 2), glowing(T, '#ffffff'), [0, 0.31, 0], false)));
  const spark = sparks(w, { max: 120, size: 0.5 });
  const drift = motes(w, 34, [X * 1.8, 5, Z * 1.2], '#9fd4ff', 0.16, 0.55, [0, -1, 0]);
  const r = R / 10;
  const puck = new T.Group();
  puck.add(mesh(T, new T.CylinderGeometry(r, r, 0.2, 36), paint(T, '#20193f', 0.3), [0, 0.12, 0]), mesh(T, new T.CylinderGeometry(r * 0.74, r * 0.74, 0.03, 32), glowing(T, '#ffd23f'), [0, 0.225, 0], false), halo(w, '#ff9d2e', r * 6, [0, 0.03, 0], 0.95, true));
  const tail = Array.from({ length: 12 }, (_, k) => halo(w, '#ffa53a', r * (1 + k * 0.17), [0, 0.03 + k * 0.001, 0], 0.12 + k * 0.05, true));
  scene.add(...pads, puck, ...tail);
  const see = () => w.fit([[-X - thick, high, Z + thick], [X + thick, high, Z + thick], [-X - thick, 0, -Z - thick], [X + thick, high, -Z - thick]], [0, 2.5, 1], 0.97);
  w.sized = () => {
    see();
    w.eye = w.camera.position.clone();
  };
  w.sun.intensity = 1.5;
  const trail = [];
  let [was, seen, shake] = [null, true, 0];
  // Hammasi o'z tomonimdan: [x, y] stol birligida, pastda men.
  const put = (m, [x, y]) => m.position.set((x - W / 2) / 10, m.position.y, (y - H / 2) / 10);
  w.show = ({ own, foe: other, at, live, shown, bump }) => {
    put(pads[0], own);
    put(pads[1], other);
    puck.visible = shown;
    put(puck, at);
    puck.position.y = bump * 0.25;
    if (live && !still) trail.push(at);
    else trail.length = 0;
    if (trail.length > 12) trail.shift();
    const now = performance.now();
    // Devor yoki bitaga tegsa uchqun, gol bo'lsa portlash.
    if (was && live && !still) {
      const go = [at[0] - was[0], at[1] - was[1]];
      const old = was.go || go;
      const turn = go[0] * old[0] + go[1] * old[1];
      const speed = Math.hypot(...go);
      if (speed > 0.25 && turn < speed * Math.hypot(...old) * 0.6 && Math.hypot(...old) > 0.25 && now - (was.lit || 0) > 90) {
        spark.emit([puck.position.x, 0.25, puck.position.z], { n: 16, colors: ['#fff', '#ffd23f', at[1] > H / 2 ? mine[0] : foe[0]], power: 7, up: 3.5, life: 0.5 });
        was = Object.assign([...at], { go, lit: now });
      } else was = Object.assign([...at], { go: speed > 0.05 ? go : old, lit: was.lit });
    } else if (shown) was = [...at];
    if (seen && !shown && !still) {
      const top = (was || at)[1] < H / 2;
      const color = top ? mine[0] : foe[0];
      for (const x of [-2, 0, 2]) spark.emit([x, 0.4, (top ? -1 : 1) * (Z - 0.6)], { n: 38, colors: [color, '#fff', '#ffd23f'], power: 9, up: 9, life: 1.1 });
      shake = now;
    }
    seen = shown;
    spark.step(now);
    drift(now);
    if (w.eye) {
      const k = Math.max(0, 1 - (now - shake) / 420) * 0.22;
      w.camera.position.set(w.eye.x + Math.sin(now / 17) * k, w.eye.y, w.eye.z + Math.cos(now / 23) * k);
    }
    tail.forEach((m, k) => {
      m.visible = Boolean(trail[k]);
      if (trail[k]) put(m, trail[k]);
    });
  };
  // Barmoq joyi -> stol birligi.
  w.touch = (x, y) => {
    const p3 = w.ground(x, y, 0.3);
    return p3 && [p3.x * 10 + W / 2, p3.z * 10 + H / 2];
  };
}

// ---------- Billiard ----------
export function table(w, { W, H, R, POCKETS }, red) {
  const { T, scene } = w;
  const K = 50;
  const at = (x, y) => [(y - H / 2) / K, (W / 2 - x) / K];
  const [X, Z, r] = [H / 2 / K, W / 2 / K, R / K];
  const holes = POCKETS.map(([x, y, s]) => [...at(x, y), (s * 0.82) / K]);
  // Mato: teshiklari o'yilgan.
  const plate = (x, z, y, look, high) => {
    const s = new T.Shape();
    s.moveTo(-x, -z).lineTo(x, -z).lineTo(x, z).lineTo(-x, z).lineTo(-x, -z);
    for (const [a, b, q] of holes) s.holes.push(new T.Path().absarc(a, -b, q, 0, 7, true));
    return mesh(T, new T.ExtrudeGeometry(s, { depth: high, bevelEnabled: false, curveSegments: 22 }).rotateX(-Math.PI / 2), look, [0, y - high, 0]);
  };
  const cloth = tiles(T, 128, 128, (c) => {
    c.fillStyle = '#1277b0';
    c.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 900; k++) {
      c.fillStyle = k % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)';
      c.fillRect((k * 53) % 128, (k * 97) % 128, 2, 2);
    }
  }, [0.5, 0.5]);
  scene.add(plate(X + 0.6, Z + 0.6, 0, paint(T, '#fff', 0.95, { map: cloth }), 0.12));
  scene.add(mesh(T, new T.BoxGeometry(2 * X + 1.4, 0.1, 2 * Z + 1.4), new T.MeshBasicMaterial({ color: '#050505' }), [0, -0.5, 0], false));
  const wood = paint(T, '#3b1a10', 0.16, { envMapIntensity: 1.7 });
  floor(w, 60, -3.2, ['#6b3a1f', '#0b0507'], 'rgba(255, 190, 110, .2)', 13);
  shade(w, 2 * X + 5, 2 * Z + 5, -3.15, 0.95);
  // Osma chiroqlar: matoda uchta yorug' doira
  for (const z of [-5.4, 0, 5.4]) scene.add(halo(w, '#ffe9bd', [2 * X * 2.1, 13], [0, 0.012 + z * 0.0005, z], 0.2, true));
  scene.add(halo(w, '#ff9b45', 30, [0, -3.1, 0], 0.4, true));
  const drift = motes(w, 24, [X * 1.4, 6, Z * 1.1], '#ffd9a0', 0.14, 0.5);
  const spark = sparks(w, { max: 80, size: 0.42 });
  const pad = paint(T, '#0c5b8c', 0.8);
  const rail = 0.62;
  const gap = 0.62;
  // Yumshoq bort va yog'och hoshiya.
  const cushion = (long, x, z, turn) => {
    const s = new T.Shape();
    s.moveTo(-long / 2, 0).lineTo(long / 2, 0).lineTo(long / 2 - 0.22, 0.26).lineTo(-long / 2 + 0.22, 0.26).lineTo(-long / 2, 0);
    const m = mesh(T, new T.ExtrudeGeometry(s, { depth: r * 1.5, bevelEnabled: false }).rotateX(-Math.PI / 2), pad, [x, 0, z]);
    m.rotation.y = turn;
    scene.add(m);
  };
  for (const k of [-1, 1]) {
    cushion(2 * X - gap * 2 + 0.44, 0, k * (Z + 0.26), k > 0 ? 0 : Math.PI);
    for (const q of [-1, 1]) cushion(Z - gap - 0.5 + 0.3, k * (X + 0.26), q * (Z / 2 - 0.02), (k > 0 ? 1 : -1) * (Math.PI / 2));
  }
  const frame = new T.Shape();
  const [a, b] = [X + 0.24 + rail, Z + 0.24 + rail];
  frame.moveTo(-a, -b).lineTo(a, -b).lineTo(a, b).lineTo(-a, b).lineTo(-a, -b);
  frame.holes.push(new T.Path().moveTo(-X - 0.24, -Z - 0.24).lineTo(-X - 0.24, Z + 0.24).lineTo(X + 0.24, Z + 0.24).lineTo(X + 0.24, -Z - 0.24).lineTo(-X - 0.24, -Z - 0.24));
  scene.add(mesh(T, new T.ExtrudeGeometry(frame, { depth: 0.55, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }).rotateX(-Math.PI / 2), wood, [0, -0.05, 0]));
  for (const [x, z, q] of holes) scene.add(mesh(T, new T.CylinderGeometry(q * 1.12, q * 1.12, 0.03, 26), new T.MeshBasicMaterial({ color: '#070707' }), [x * 1.012, Math.abs(z) < 1 || Math.abs(z) > 1 ? 0.02 : 0, z * 1.006], false));
  const gold = paint(T, '#f3dfa8', 0.3);
  const brass = paint(T, '#ffbf4d', 0.2, { metalness: 0.75, emissive: '#6b3d06', emissiveIntensity: 0.5 });
  // Tilla lunka halqalari, burchaklar va chet chiziq
  for (const [x, z, q] of holes) scene.add(mesh(T, new T.TorusGeometry(q * 1.08, 0.075, 10, 34).rotateX(Math.PI / 2), brass, [x * 1.012, 0.04, z * 1.006]));
  for (const k of [-1, 1]) {
    scene.add(mesh(T, new T.BoxGeometry(0.07, 0.04, 2 * b - 0.3), brass, [k * (a - 0.1), 0.57, 0], false), mesh(T, new T.BoxGeometry(2 * a - 0.3, 0.04, 0.07), brass, [0, 0.57, k * (b - 0.1)], false));
  }
  for (const k of [-1, 1]) for (const z of [-7.5, -5, -2.5, 2.5, 5, 7.5]) scene.add(mesh(T, new T.CylinderGeometry(0.05, 0.05, 0.02, 12), gold, [k * (X + 0.6), 0.57, z], false));

  const form = new T.SphereGeometry(r, 28, 20);
  const looks = [paint(T, '#fffaf0', 0.06, { envMapIntensity: 2 }), paint(T, red, 0.06, { envMapIntensity: 2.2 })];
  const balls = Array.from({ length: 24 }, () => mesh(T, form, looks[1]));
  scene.add(...balls);
  const cue = new T.Group();
  cue.add(mesh(T, new T.CylinderGeometry(0.075, 0.13, 3.4, 14), paint(T, '#d8a052', 0.3), [0, -1.9, 0]), mesh(T, new T.CylinderGeometry(0.13, 0.165, 3.2, 14), paint(T, '#3b1a10', 0.3), [0, -5.2, 0]),
    mesh(T, new T.CylinderGeometry(0.07, 0.075, 0.16, 12), paint(T, '#f5f1e2', 0.4), [0, -0.13, 0]), mesh(T, new T.CylinderGeometry(0.066, 0.07, 0.07, 12), paint(T, '#2f6fd0', 0.7), [0, -0.03, 0]));
  scene.add(cue);
  w.sun.position.set(-4, 16, 3);
  w.sized = () => w.fit([[-a, 0.5, b], [a, 0.5, b], [-a, 0.5, -b], [a, 0.5, -b]], [0, 2.4, 1], 0.96);
  // aim: { x, y, dx, dy, gap } - kiy uchi shar markazidan gap birlik orqada.
  let before = null;
  w.show = (list, aim) => {
    const now = performance.now();
    // Tushgan shar: lunkadan uchqun otiladi.
    if (before && list.length < before.length) for (const q of before.filter((v) => !list.some((u) => Math.hypot(u.x - v.x, u.y - v.y) < R * 2))) {
      const [x, z] = at(q.x, q.y);
      if (holes.some(([c, d, e]) => Math.hypot(c - x, d - z) < e * 3)) spark.emit([x, 0.3, z], { n: 34, colors: ['#ffd76a', '#fff', '#ff8a3c'], power: 5, up: 7, life: 0.9 });
    }
    before = list.map((q) => ({ x: q.x, y: q.y }));
    w.busy = spark.step(now) > 0;
    drift(now);
    balls.forEach((m, k) => {
      const q = list[k];
      m.visible = Boolean(q);
      if (!q) return;
      m.material = looks[q.n ? 1 : 0];
      const [x, z] = at(q.x, q.y);
      m.position.set(x, r, z);
    });
    cue.visible = Boolean(aim);
    if (!aim) return;
    const [x, z] = at(aim.x, aim.y);
    const [ux, uz] = [aim.dy, -aim.dx];
    cue.position.set(x - (ux * aim.gap) / K, r + 0.12, z - (uz * aim.gap) / K);
    const lift = 0.13; // kiy bortdan baland turadi
    cue.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(ux, -lift, uz).normalize());
  };
  w.touch = (x, y) => {
    const p = w.ground(x, y, r);
    return p && [W / 2 - p.z * K, p.x * K + H / 2];
  };
  w.dot = (x, y, a2, b2) => {
    const [p, q] = at(x, y);
    return w.screen(p, r, q, a2, b2);
  };
}

// ---------- Penalti ----------
const SPOT = [0, 0.13, 8.4];
export function pitch(w) {
  const { T, scene, camera } = w;
  scene.background = picture(T, 4, 256, (c) => {
    const s = c.createLinearGradient(0, 0, 0, 256);
    s.addColorStop(0, '#040618');
    s.addColorStop(0.55, '#151a52');
    s.addColorStop(1, '#4a3aa0');
    c.fillStyle = s;
    c.fillRect(0, 0, 4, 256);
  });
  const grass = tiles(T, 256, 256, (c) => {
    c.fillStyle = '#2f9f4c';
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = '#22853f';
    c.fillRect(0, 128, 256, 128);
    for (let k = 0; k < 1400; k++) {
      c.fillStyle = k % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,40,0,.09)';
      c.fillRect((k * 57) % 256, (k * 101) % 256, 2, 5);
    }
  }, [7, 6]);
  scene.add(mesh(T, new T.PlaneGeometry(60, 34).rotateX(-Math.PI / 2), paint(T, '#fff', 0.95, { map: grass }), [0, 0, 6], false));
  const chalk = paint(T, '#f4fff4', 0.9);
  const line = (x, z, a, b) => scene.add(mesh(T, new T.PlaneGeometry(a, b).rotateX(-Math.PI / 2), chalk, [x, 0.006, z], false));
  line(0, 0, 30, 0.12);
  line(0, 4.6, 11, 0.12);
  for (const k of [-1, 1]) line(k * 5.45, 2.3, 0.12, 4.6);
  scene.add(mesh(T, new T.CircleGeometry(0.16, 20).rotateX(-Math.PI / 2), chalk, [0, 0.007, SPOT[2]], false));
  // Projektorlar, nur ustunlari, dumaloq yorug' maydon
  const steel = paint(T, '#39406e', 0.5);
  for (const k of [-1, 1]) for (const [x, z] of [[8.4, -10.5], [4.2, -13]]) {
    const at = [k * x, 9.4, z];
    scene.add(mesh(T, new T.CylinderGeometry(0.12, 0.2, 9.4, 8), steel, [k * x, 4.7, z], false), mesh(T, new T.BoxGeometry(2.1, 1.1, 0.25), steel, at, false));
    for (let q = 0; q < 8; q++) scene.add(mesh(T, new T.CircleGeometry(0.2, 14), glowing(T, '#ffffff', { fog: false }), [k * x - 0.75 + (q % 4) * 0.5, 9.15 + Math.floor(q / 4) * 0.5, z + 0.14], false));
    scene.add(halo(w, '#bcd4ff', 6.4, [k * x, 9.4, z + 0.4], 0.85));
    if (x > 5) scene.add(beam(w, '#cfe0ff', at, [k * -1.2, 0, 3], 4.6, 0.17));
  }
  scene.add(halo(w, '#eaffd8', [17, 19], [0, 0.012, 4], 0.2, true), halo(w, '#fff2c4', [4.5, 4.5], [0, 0.014, SPOT[2]], 0.4, true));
  const paper = sparks(w, { max: 170, size: 0.2, glow: false, fall: 5 });
  const spark = sparks(w, { max: 70, size: 0.45 });
  const flash = Array.from({ length: 7 }, () => halo(w, '#ffffff', 1.1, [0, -9, 0], 0));
  scene.add(...flash);
  const tails = Array.from({ length: 9 }, (_, k) => halo(w, '#ffe07a', 0.22 + k * 0.045, [0, -9, 0], 0.12 + k * 0.05));
  scene.add(...tails);
  const past = [];
  // Muxlislar telefoni chaqnaydi, to'p ortidan iz qoladi, golda salyut.
  const party = (now, moving, goal) => {
    if (still) return;
    flash.forEach((m, k) => {
      const beat = (now / 900 + k * 0.37) % 1;
      if (beat < 0.04) m.position.set(Math.sin(now * 0.7 + k * 9) * 11, 2.2 + ((k * 37 + Math.floor(now / 900)) % 9) * 0.45, -7 - (k % 4));
      m.material.opacity = beat < 0.16 ? 1 - beat / 0.16 : 0;
    });
    if (moving) past.push(ball.position.clone());
    else past.length = 0;
    if (past.length > 9) past.shift();
    tails.forEach((m, k) => m.position.copy(past[k] || m.position.set(0, -9, 0)));
    if (goal && !party.done) {
      party.done = true;
      for (const x of [-4.4, 4.4]) paper.emit([x, 0.4, 0.6], { n: 80, colors: ['#ffd23f', '#ff3f7f', '#3fd0ff', '#7dff8a', '#ffffff'], power: 4.6, up: 11, life: 2.6 });
      spark.emit([ball.position.x, ball.position.y, 0], { n: 40, colors: ['#fff', '#ffd23f'], power: 6, up: 4, life: 0.8 });
    }
    if (!goal) party.done = false;
    paper.step(now);
    spark.step(now);
  };
  // Darvoza
  const [gx, gy] = [3.65, 2.6];
  const post = paint(T, '#ffffff', 0.25);
  const bar = new T.CylinderGeometry(0.085, 0.085, 1, 16);
  for (const k of [-1, 1]) {
    const m = mesh(T, bar, post, [k * gx, gy / 2, 0]);
    m.scale.y = gy;
    scene.add(m);
  }
  const top = mesh(T, bar, post, [0, gy, 0]);
  top.rotation.z = Math.PI / 2;
  top.scale.y = gx * 2 + 0.17;
  scene.add(top);
  const weave = (a, b) => {
    const t = tiles(T, 64, 64, (c) => {
      c.clearRect(0, 0, 64, 64);
      c.strokeStyle = 'rgba(255,255,255,.85)';
      c.lineWidth = 5;
      c.strokeRect(0, 0, 64, 64);
    }, [a, b]);
    return new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, opacity: 0.55, depthWrite: false });
  };
  const back = new T.PlaneGeometry(gx * 2, gy, 18, 8);
  const net = mesh(T, back, weave(26, 9), [0, gy / 2, -1.5], false);
  const calmNet = Float32Array.from(back.attributes.position.array);
  scene.add(net);
  for (const k of [-1, 1]) {
    const m = mesh(T, new T.PlaneGeometry(1.5, gy), weave(5, 9), [k * gx, gy / 2, -0.75], false);
    m.rotation.y = Math.PI / 2;
    scene.add(m);
  }
  scene.add(mesh(T, new T.PlaneGeometry(gx * 2, 1.5).rotateX(-Math.PI / 2), weave(26, 5), [0, gy, -0.75], false));
  // Muxlislar: oldinda haqiqiy gavdali odamlar, orqada chizilgan yuqori qavat. Gol bo'lsa sakraydi.
  const real = loaded();
  w.real = real;
  let cheer = null;
  if (real) {
    for (let r = 0; r < 5; r++) scene.add(mesh(T, new T.BoxGeometry(34, 1.5, 1.3), paint(T, r % 2 ? '#2a3b78' : '#22316a', 0.8), [0, 0.35 + r * 0.95, -6.4 - r * 1.25], false));
    cheer = crowd(T, scene, seatRows(5, 25, [-13, 1.06], [2.02, 0.95], [-6.4, -1.25]), 0.98);
  }
  const fans = [0, 1].map((row) => {
    const t = tiles(T, 512, 256, (c) => {
      c.fillStyle = row ? '#1c2a57' : '#23346b';
      c.fillRect(0, 0, 512, 256);
      const colors = ['#ff5a6e', '#ffd54f', '#4fc3f7', '#ffffff', '#66bb6a', '#ff9f43', '#b388ff'];
      for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) {
        const [a, b] = [x * 32 + (y % 2) * 16 + 8, y * 51 + 20];
        c.fillStyle = colors[(x * 3 + y * 5 + ((x * y) % 3) + row * 3) % 7];
        c.beginPath();
        c.roundRect(a - 11, b + 7, 22, 26, 8);
        c.fill();
        c.fillStyle = ['#f3c39c', '#e0a878', '#c98a5b'][(x + y) % 3];
        c.beginPath();
        c.arc(a, b, 9, 0, 7);
        c.fill();
        c.fillStyle = '#2b1d18';
        c.beginPath();
        c.arc(a, b - 2, 9, Math.PI, 0);
        c.fill();
      }
    }, [5, 1]);
    const m = mesh(T, new T.PlaneGeometry(46, 4.4), new T.MeshBasicMaterial({ map: t, color: real ? '#8c96c4' : '#ffffff' }), [0, 3.2 + row * 3.6, -8 - row * 2.6 - (real ? 7 : 0)], false);
    m.visible = !real || row === 1;
    m.rotation.x = -0.35;
    scene.add(m);
    return m;
  });
  const ads = tiles(T, 512, 64, (c) => {
    ['#ff3f5e', '#1e88e5', '#ffb300', '#26a65b'].forEach((color, k) => {
      c.fillStyle = color;
      c.fillRect(k * 128, 0, 128, 64);
      c.fillStyle = '#fff';
      c.font = '900 34px Nunito, sans-serif';
      c.textAlign = 'center';
      c.fillText(['GOL!', 'OLGʻA', 'OʻYIN', 'GʻALABA'][k], k * 128 + 64, 44);
    });
  }, [5, 1]);
  scene.add(mesh(T, new T.BoxGeometry(46, 1, 0.2), new T.MeshBasicMaterial({ map: ads }), [0, 0.5, -5], false));

  const ball = mesh(T, new T.SphereGeometry(0.2, 26, 18), paint(T, '#fff', 0.35, { map: picture(T, 512, 256, (c) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#1d1d24';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) {
      c.beginPath();
      for (let k = 0; k < 5; k++) c.lineTo(x * 102 + (y % 2) * 51 + 26 + Math.sin(k * 1.257) * 25 * (y === 0 || y === 3 ? 1.6 : 1), y * 74 + 18 - Math.cos(k * 1.257) * 17);
      c.fill();
    }
  }) }), SPOT);
  ball.scale.setScalar(real ? 0.86 : 1.12);
  scene.add(ball);
  const men = {};
  const man = (role, coat, girl) => {
    const key = `${role}${coat}${girl ? 'q' : ''}`;
    men[key] ||= loaded() ? human(T, role === 'k' ? { girl, coat, top: 'uzun', number: '1', pants: '#1c2440', socks: coat, feet: 'getra', gloves: '#fff27a', shoes: '#20242f' } : { girl, coat, number: '10', pants: '#ffffff', socks: coat, feet: 'getra', shoes: '#ff7a1f', sole: '#1d1d24' }) : person(T, role === 'k' ? { coat, gloves: '#fff2a8', pants: '#20304f', hair: '#3a2417', shoes: '#ffe14d' } : { coat, pants: '#ffffff', hair: '#241a18', shoes: '#ff7a1f' });
    if (men[key].real) men[key].scale.setScalar(girl ? 1.06 : 1);
    for (const [k, m] of Object.entries(men)) if (k[0] === role) k === key ? scene.add(m) : scene.remove(m);
    return men[key];
  };
  w.sun.color.set('#f2f6ff');
  w.sun.intensity = 2.5;
  w.sun.position.set(-6, 15, 11);
  w.sun.target.position.set(0, 0, 3);
  let eye = [0.9, 2.5, 14];
  w.sized = () => {
    const wide = camera.aspect;
    camera.fov = 34;
    // Darvoza eniga sig'sin: tor ekranda uzoqroqdan qaraladi.
    const far = Math.max(4.4 / (Math.tan((camera.fov * Math.PI) / 360) * wide), 9.5);
    camera.position.set(0.9, 2.5, far);
    eye = [0.9, 2.5, far];
    camera.lookAt(0, 1.05, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    w.placed?.();
  };
  // Joylar tugmalari darvoza ustiga aynan tushsin.
  w.mouth = (x, y) => {
    const [a, b, c, d] = [w.screen(-gx, gy, 0, x, y), w.screen(gx, gy, 0, x, y), w.screen(-gx, 0, 0, x, y), w.screen(gx, 0, 0, x, y)];
    return { left: Math.max(a[0], c[0]), top: Math.max(a[1], b[1]), right: Math.min(b[0], d[0]), bottom: Math.min(c[1], d[1]) };
  };
  let [keeper, kicker, shot, from] = [null, null, null, 0];
  w.show = (kick, coats, play, girls = []) => {
    keeper = man('k', coats[0], girls[0]);
    kicker = man('s', coats[1], girls[1]);
    shot = play;
    from = performance.now();
    ball.position.set(...SPOT);
    ball.rotation.set(0, 0, 0);
    w.sized();
  };
  const aim = (z) => [((z % 3) - 1) * 2.5, z < 3 ? 1.95 : 0.55];
  const mix = (a, b, k) => a + (b - a) * k;
  const part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const HIT = 0.78; // oyoq to'pga tegadigan payt
  const CATCH = 1.2; // to'p darvozaga yetadigan payt
  w.times = { hit: HIT * 1000, end: CATCH * 1000 };
  const START = [-1.3, SPOT[2] + 2.1];
  const PLANT = [-0.37, SPOT[2] + 0.12];
  const palm = [new T.Vector3(), new T.Vector3()];
  // Tepuvchi: uch-to'rt qadam yugurib keladi, chap oyoqni to'p yoniga qo'yib, o'ng oyoq bilan uradi.
  const strike = (t, now, how) => {
    const m = kicker;
    const run = part(t, 0.05, HIT - 0.14);
    const go = run * (2 - run) * 0.45 + run * 0.55;
    m.position.set(mix(START[0], PLANT[0], go), 0, mix(START[1], PLANT[1], go));
    m.rotation.set(0, Math.PI - 0.5 * (1 - part(t, HIT - 0.3, HIT)), 0);
    if (!shot) {
      idle(m, now, 1);
      return;
    }
    jog(m, 1.2 + run * Math.PI * 3.5, Math.min(1, part(t, 0, 0.12)));
    m.position.y = Math.abs(Math.sin(run * Math.PI * 3.5)) * 0.05 * (run < 1 ? 1 : 0);
    const w0 = part(t, HIT - 0.24, HIT - 0.08); // orqaga siltash
    if (!w0) return;
    const w1 = part(t, HIT - 0.08, HIT + 0.02); // zarba
    const w2 = ease(part(t, HIT + 0.02, HIT + 0.26)); // davomi
    const w3 = ease(part(t, HIT + 0.42, HIT + 0.85)); // oyoqni tushirish
    const leg = (a, b, c, d) => mix(mix(mix(a, b, w1), c, w2), d, w3);
    const [[thigh, shin], [stand, knee]] = m.legs;
    const e = ease(w0);
    thigh.rotation.set(mix(thigh.rotation.x, leg(0.85, -0.42, -1.5, -0.05), e), 0, leg(-0.32, -0.12, 0.28, -0.08));
    shin.rotation.x = mix(shin.rotation.x, leg(1.75, 0.22, 0.12, 0.1), e);
    m.feet[0].rotation.x = leg(0.5, 0.75, 0.6, 0);
    stand.rotation.set(mix(stand.rotation.x, leg(-0.55, -0.12, 0.22, -0.05), e), 0, mix(0.12, 0.07, w3));
    knee.rotation.x = mix(knee.rotation.x, leg(0.65, 0.42, 0.12, 0.1), e);
    m.hips.rotation.set(0, leg(-0.55, 0.05, 0.6, 0), leg(0.1, 0.08, 0.04, 0));
    m.belly.rotation.set(leg(-0.18, 0.2, 0.3, 0.02), leg(0.35, 0, -0.35, 0), leg(0.16, 0.1, 0, 0));
    m.chest.rotation.set(leg(-0.05, 0.12, 0.1, 0), leg(0.3, 0, -0.35, 0), 0);
    m.head.rotation.set(leg(0.35, 0.3, -0.15, 0), 0, 0);
    const [[right, rf], [left, lf]] = m.arms;
    right.rotation.set(leg(-0.7, 0.2, 0.75, 0.05), 0, leg(-0.35, -0.5, -0.55, -0.16));
    rf.rotation.x = leg(-0.9, -0.6, -0.4, -0.25);
    left.rotation.set(leg(0.45, -0.3, -0.9, 0.05), 0, leg(1.35, 1.1, 0.5, 0.16));
    lf.rotation.x = leg(-0.4, -0.45, -0.6, -0.25);
    m.position.y = w2 * (1 - w3) * 0.07;
    m.position.z -= w2 * 0.35;
    // Natijadan keyin: gol - sakrab quvonadi, bo'lmasa qo'lini boshiga oladi.
    const joy = part(t, CATCH + 0.15, CATCH + 0.5);
    if (!joy) return;
    const q = ease(joy);
    if (how === 'goal') {
      const beat = still ? 0 : Math.abs(Math.sin((t - CATCH) * 5.2));
      m.position.y = beat * 0.42 * q;
      m.rotation.y = Math.PI + q * 2.5;
      m.arms.forEach(([arm, fore], k) => {
        arm.rotation.set(mix(arm.rotation.x, -2.75, q), 0, mix(arm.rotation.z, (k ? 1 : -1) * 0.42, q));
        fore.rotation.x = mix(fore.rotation.x, -0.35 - beat * 0.5, q);
      });
      m.legs.forEach(([a, b], k) => {
        a.rotation.x = -beat * (k ? 0.65 : 0.1) * q;
        b.rotation.x = 0.12 + beat * (k ? 1.1 : 0.9) * q;
      });
      m.head.rotation.x = -0.25 * q;
    } else {
      m.updateMatrixWorld(true);
      m.belly.rotation.x = 0.22 * q;
      m.head.rotation.x = 0.35 * q;
      for (const k of [0, 1]) {
        m.head.localToWorld(palm[0].set((k ? 1 : -1) * 0.12, 0.13, 0.03));
        const was = m.arms[k].map((b) => b.quaternion.clone());
        reach(T, m, k, palm[0].toArray(), [k ? 1 : -1, 0.1, 0.5], 0.97);
        m.arms[k].forEach((b, n) => b.quaternion.slerp(was[n], 1 - q));
      }
    }
  };
  // Darvozabon: tayyor turadi, zarba payti cho'zilib sakraydi, to'pni ushlasa quchoqlab yotadi.
  const guard = (t, now) => {
    const m = keeper;
    const wait = shot ? part(t, 0, HIT - 0.1) : 0;
    const beat = still ? 0 : Math.sin(now / (300 - wait * 120));
    const crouch = 0.62 + wait * 0.18 + beat * 0.06;
    const ready = () => {
      m.position.set(beat * 0.14 * (1 - wait * 0.5), -crouch * 0.17 + (still ? 0 : Math.max(0, beat) * 0.03), 0.2);
      m.rotation.set(0, 0, 0);
      m.legs.forEach(([a, b], k) => {
        a.rotation.set(-crouch * 0.95, 0, (k ? 1 : -1) * 0.3);
        b.rotation.x = crouch * 1.5;
        m.feet[k].rotation.x = -crouch * 0.5;
      });
      m.hips.rotation.set(0, 0, 0);
      m.belly.rotation.set(0.3, 0, 0);
      m.chest.rotation.set(0.12, 0, 0);
      m.head.rotation.set(-0.35, 0, 0);
      m.arms.forEach(([a, b], k) => {
        a.rotation.set(-0.5, 0, (k ? 1 : -1) * 0.72);
        b.rotation.set(-0.95 + beat * 0.08, 0, 0);
        m.hands[k].rotation.set(-0.5, 0, 0);
      });
    };
    ready();
    if (!shot) return;
    const [dx, dy] = aim(shot.dive);
    const side = (shot.dive % 3) - 1;
    const push = ease(part(t, HIT - 0.12, HIT + 0.1));
    const fly = ease(part(t, HIT - 0.02, CATCH + 0.02));
    const arm = ease(part(t, HIT - 0.06, HIT + 0.24));
    const land = part(t, CATCH + 0.04, CATCH + 0.4) ** 1.6;
    if (!fly && !push) return;
    if (side) {
      const high = shot.dive < 3;
      const lean = high ? 0.98 : 1.42;
      const long = 2.12;
      const tilt = mix(lean, 1.52, land) * fly;
      const [ex, ey] = [dx * 0.97 - Math.sin(lean) * long * side, Math.max(0.1, dy + 0.1 - Math.cos(lean) * long)];
      m.rotation.z = -side * tilt;
      m.position.x = mix(m.position.x, ex, fly) + side * land * 0.25;
      m.position.y = mix(mix(m.position.y, ey, fly), 0.2, land) + Math.sin(fly * Math.PI) * 0.06;
      m.position.z = 0.25;
      const far = side > 0 ? 0 : 1; // pastdagi oyoq itaradi
      m.legs.forEach(([a, b], k) => {
        const lead = k === far;
        a.rotation.set(mix(a.rotation.x, lead ? -0.05 : mix(-0.85, -0.5, land), fly), 0, mix(a.rotation.z, (k ? 1 : -1) * (lead ? 0.16 : 0.06), fly));
        b.rotation.x = mix(b.rotation.x, lead ? 0.18 : mix(1.35, 0.9, land), fly);
        m.feet[k].rotation.x = mix(m.feet[k].rotation.x, 0.45, fly);
      });
      m.belly.rotation.set(mix(0.3, 0.02, fly), 0, -side * 0.12 * fly);
      m.chest.rotation.set(0, 0, -side * 0.14 * fly);
      m.head.rotation.set(mix(-0.35, -0.2, fly), side * 0.25 * fly, -side * 0.1 * fly);
      m.arms.forEach(([a, b], k) => {
        a.rotation.set(mix(a.rotation.x, -0.12, arm), 0, mix(a.rotation.z, (k ? 1 : -1) * (Math.PI - 0.16), arm));
        b.rotation.x = mix(b.rotation.x, -0.12, arm);
        m.hands[k].rotation.x = 0;
      });
    } else if (shot.dive === 1) {
      const hop = Math.sin(part(t, HIT, CATCH + 0.3) * Math.PI);
      m.position.y = mix(m.position.y, 0, fly) + hop * 0.42;
      m.legs.forEach(([a, b], k) => {
        a.rotation.x = mix(a.rotation.x, k ? -0.7 * hop : -0.05, fly);
        b.rotation.x = mix(b.rotation.x, k ? 1.2 * hop : 0.15, fly);
      });
      m.belly.rotation.x = mix(0.3, -0.05, fly);
      m.arms.forEach(([a, b], k) => {
        a.rotation.set(mix(-0.5, -2.95, fly), 0, mix((k ? 1 : -1) * 0.72, (k ? 1 : -1) * 0.1, fly));
        b.rotation.x = mix(b.rotation.x, -0.25, fly);
      });
    } else {
      m.position.y = mix(m.position.y, -0.5, fly);
      m.legs.forEach(([a, b], k) => {
        a.rotation.set(mix(a.rotation.x, k ? -1.75 : -0.75, fly), 0, (k ? 1 : -1) * 0.24);
        b.rotation.x = mix(b.rotation.x, k ? 1.75 : 2.15, fly);
        m.feet[k].rotation.x = k ? 0 : 0.75 * fly;
      });
      m.belly.rotation.x = mix(0.3, 0.55, fly);
      m.head.rotation.x = -0.4;
      m.arms.forEach(([a, b], k) => {
        a.rotation.set(mix(-0.5, -0.95, fly), 0, (k ? 1 : -1) * mix(0.72, 0.06, fly));
        b.rotation.x = mix(b.rotation.x, -0.4, fly);
      });
    }
  };
  const play = (t, now) => {
    const how = shot?.how;
    strike(t, now, how);
    guard(t, now);
    let jump = 0;
    if (shot) {
      const [bx, by] = aim(shot.to);
      const miss = how === 'miss';
      const k = part(t, HIT, CATCH);
      const high = miss ? 3.5 : by;
      const after = Math.max(0, t - CATCH);
      if (t >= HIT) {
        ball.position.set(SPOT[0] + (bx - SPOT[0]) * k, SPOT[1] + 0.05 + (high - SPOT[1]) * k ** 0.85 + Math.sin(k * Math.PI) * 0.4, SPOT[2] * (1 - k) + 0.25 * k);
        ball.rotation.x = -(t - HIT) * 19;
      } else ball.position.set(SPOT[0], SPOT[1] + 0.05, SPOT[2]);
      if (after && miss) ball.position.set(bx * (1 + after * 0.35), high + after * 2.6 - after * after * 2.2, -after * 14);
      if (after && how === 'save') {
        if (shot.dive === shot.to) {
          // Qo'lida qoladi
          keeper.updateMatrixWorld(true);
          keeper.hands.forEach((h, i) => h.localToWorld(palm[i].set(0, -0.12, 0.05)));
          palm[0].add(palm[1]).multiplyScalar(0.5);
          ball.position.lerp(palm[0], ease(part(after, 0, 0.12)));
          ball.position.y = Math.max(0.22, ball.position.y);
        } else {
          const q = Math.min(1, after / 0.8);
          ball.position.set(bx * (1 + q * 0.35), Math.max(0.22, by * (1 - q) + Math.abs(Math.sin(q * 6)) * 0.45 * (1 - q)), 0.3 + q * 2.8);
        }
      }
      if (after && how === 'goal') {
        const q = Math.min(1, after / 0.14);
        const fall = Math.max(0, after - 0.14);
        ball.position.set(bx, Math.max(0.22, by - fall * fall * 6), 0.25 - 1.6 * q + Math.min(0.4, fall * 0.5));
        jump = Math.max(0, 1 - after / 2.4);
      }
      const pull = how === 'goal' ? Math.max(0, Math.sin(Math.min(1, after / 0.6) * Math.PI)) * 0.8 : 0;
      const q = back.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const [x, y] = [calmNet[i * 3], calmNet[i * 3 + 1]];
        q.setZ(i, -pull * Math.exp(-((x - bx) ** 2 + (y + gy / 2 - by) ** 2) * 0.7));
      }
      q.needsUpdate = true;
      // Kamera to'p ortidan yaqinlashadi (joy tanlash tugmalari bu payt yo'q).
      if (!still) {
        const z = ease(part(t, HIT - 0.1, CATCH + 0.5));
        const [cx, cy, cz] = eye;
        camera.position.set(cx + (1.5 + bx * 0.1) * z, cy - 0.25 * z, cz * (1 - 0.17 * z));
        camera.lookAt(bx * 0.22 * z, 1.05 + 0.08 * z, 0);
      }
    }
    cheer(now, still ? 0 : jump);
    party(now, shot && t >= HIT && t < CATCH + 0.15, Boolean(shot) && how === 'goal' && t > CATCH);
  };
  w.live = (now) => {
    if (!keeper) return;
    if (keeper.real) return play((now - from) / 1000, now);
    const t = (now - from) / 1000;
    const sway = still ? 0 : Math.sin(now / 320);
    keeper.position.set(shot ? 0 : sway * 0.28, still ? 0 : Math.abs(Math.sin(now / 320)) * 0.05, 0.15);
    keeper.scale.setScalar(1.18);
    keeper.rotation.set(0, 0, 0);
    keeper.arms.forEach(([top2, low], k) => {
      top2.rotation.set(-0.5, 0, (k ? 1 : -1) * 1.05);
      low.rotation.set(-0.9, 0, 0);
    });
    keeper.legs.forEach(([a, b], k) => {
      a.rotation.set(-0.35, 0, (k ? 1 : -1) * 0.17);
      b.rotation.x = 0.55;
    });
    kicker.position.set(-1.0, 0, SPOT[2] + 0.95);
    kicker.rotation.set(0, Math.PI - 0.45, 0);
    stride(kicker, now / 260, shot || still ? 0 : 0.12);
    let jump = 0;
    if (shot) {
      const run = Math.min(1, t / 0.14);
      const [topLeg, low] = kicker.legs[0];
      topLeg.rotation.x = run < 1 ? 0.9 : -1.15 + Math.min(1.15, (t - 0.14) * 2);
      low.rotation.x = run < 1 ? 1.2 : 0.1;
      const k = Math.max(0, Math.min(1, (t - 0.12) / 0.5));
      const [bx, by] = aim(shot.to);
      const high = shot.how === 'miss' ? 4.1 : by;
      const end = shot.how === 'miss' ? -6 : 0;
      const curl = Math.sin(k * Math.PI) * 0.35;
      ball.position.set(SPOT[0] + (bx - SPOT[0]) * k, SPOT[1] + (high - SPOT[1]) * k ** 0.8 + curl, SPOT[2] + (end - SPOT[2]) * k);
      ball.rotation.x = -t * 17;
      const [dx, dy] = aim(shot.dive);
      const d = ease(Math.max(0, Math.min(1, (t - 0.17) / 0.42)));
      const lean = (shot.dive % 3) - 1;
      const up = shot.dive < 3;
      const land = Math.max(0, Math.min(1, (t - 0.72) / 0.35));
      keeper.position.x = dx * 0.52 * d;
      keeper.position.y = (up ? (lean ? 0.75 : 0.45) : lean ? 0.12 : 0) * d * (1 - land * 0.85);
      keeper.rotation.z = -lean * (up ? 1.0 : 1.32) * d - lean * land * 0.35;
      keeper.arms.forEach(([a, b], i) => {
        a.rotation.set(lean || up ? -0.15 : -1.2, 0, (i ? 1 : -1) * (1.05 + (up || lean ? 1.75 : -0.6) * d));
        b.rotation.x = -0.9 * (1 - d);
      });
      if (!lean && !up) keeper.legs.forEach(([a, b]) => {
        a.rotation.x = -1.1 * d;
        b.rotation.x = 1.9 * d;
        keeper.position.y = -0.38 * d;
      });
      const after = Math.max(0, t - 0.62);
      if (after && shot.how === 'save') {
        const q = Math.min(1, after / 0.7);
        ball.position.set(bx * (1 - q * 0.1) + (lean ? lean * q * 1.4 : q), Math.max(0.2, by * (1 - q) + Math.abs(Math.sin(q * 6)) * 0.5 * (1 - q)), q * 2.6);
      } else if (after && shot.how === 'goal') {
        const q = Math.min(1, after / 0.16);
        const fall = Math.max(0, after - 0.16);
        ball.position.set(bx, Math.max(0.22, by - fall * fall * 7), -1.35 * q + Math.min(0.3, fall * 0.4));
        jump = Math.max(0, 1 - after / 1.5);
      }
      // To'r to'p tekkan joyda qavaradi.
      const push = shot.how === 'goal' ? Math.max(0, Math.sin(Math.min(1, after / 0.55) * Math.PI)) * 0.75 : 0;
      const q = back.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const [x, y] = [calmNet[i * 3], calmNet[i * 3 + 1]];
        q.setZ(i, -push * Math.exp(-((x - bx) ** 2 + (y + gy / 2 - by) ** 2) * 0.7));
      }
      q.needsUpdate = true;
    }
    fans.forEach((m, k) => (m.position.y = 3.2 + k * 3.6 + (still ? 0 : Math.abs(Math.sin(now / (jump ? 110 : 700) + k)) * (0.05 + jump * 0.4))));
  };
}

// ---------- Poygalar uchun umumiy ----------
export const cypress = (T, k) => weld(T, [[new T.CylinderGeometry(0.16, 0.22, 1.4, 8), [0, 0.7, 0]], ...[[1.25, 2.6, 2.0], [1.05, 2.4, 3.5], [0.75, 2.2, 5.0]].map(([r, h, y]) => [new T.ConeGeometry(r * (0.9 + k * 0.1), h, 10), [0, y, 0]])]);
export const painted = (T, geometry, cut, low, high) => {
  // Bitta shaklga ikki rang: cut balandlikdan pasti bir xil, tepasi boshqa.
  const [a, b] = [new T.Color(low), new T.Color(high)];
  const p = geometry.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    for (let q = 0; q < 3; q++) (y < cut ? a : b).toArray(c, (i + q) * 3);
  }
  geometry.setAttribute('color', new T.BufferAttribute(c, 3));
  return geometry;
};
export const domed = (T) => painted(T, weld(T, [[new T.BoxGeometry(4.4, 3.2, 4.4), [0, 1.6, 0]], [new T.BoxGeometry(1.4, 2.2, 0.3), [0, 1.1, 2.2]], [new T.CylinderGeometry(1.5, 1.5, 0.75, 20), [0, 3.6, 0]], [new T.SphereGeometry(1.62, 22, 12, 0, 7, 0, 1.571), [0, 3.95, 0]], [new T.ConeGeometry(0.14, 0.9, 8), [0, 5.9, 0]]]), 3.9, '#ecd3a0', '#18a3bd');

export function sky(T, scene, [top, mid, low], fog, near, far) {
  scene.background = picture(T, 8, 512, (c) => {
    const s = c.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, top);
    s.addColorStop(0.3, mid);
    s.addColorStop(0.47, low);
    c.fillStyle = s;
    c.fillRect(0, 0, 8, 512);
  });
  scene.fog = new T.Fog(fog, near, far);
}

// ---------- Yugurish poygasi ----------
const [LANE, ROW] = [1.75, 1.75];
export function runway(w, { track, rows, seats, me, coats }) {
  const { T, scene, camera } = w;
  sky(T, scene, ['#2f8df5', '#8fd0ff', '#fff0cf'], '#e9eccf', 34, 74);
  const lane = (k) => (k - 1) * LANE;
  scene.add(mesh(T, new T.PlaneGeometry(260, 220).rotateX(-Math.PI / 2), paint(T, '#64b868', 1), [0, -0.05, -60], false));
  const floor = tiles(T, 256, 256, (c) => {
    c.fillStyle = '#5d6480';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#676f8d';
    for (const [x, y] of [[0, 0], [128, 128]]) c.fillRect(x, y, 128, 128);
    c.strokeStyle = '#4d5470';
    c.lineWidth = 4;
    for (const k of [0, 128]) {
      c.strokeRect(k, -9, 128, 300);
      c.strokeRect(-9, k, 300, 128);
    }
  }, [3, 60]);
  const ground = mesh(T, new T.PlaneGeometry(LANE * 3 + 0.6, 120).rotateX(-Math.PI / 2), paint(T, '#fff', 0.8, { map: floor }), [0, 0, -50], false);
  scene.add(ground);
  for (const k of [-1, 1]) {
    scene.add(mesh(T, new T.BoxGeometry(0.28, 0.22, 120), paint(T, '#ffe2a1', 0.6), [k * (LANE * 1.5 + 0.44), 0.08, -50], false));
    scene.add(mesh(T, new T.BoxGeometry(0.06, 0.02, 120), glowing(T, '#ffffff', { transparent: true, opacity: 0.6 }), [k * LANE * 0.5, 0.012, -50], false));
  }
  const many = (shape, look, size, shade = true) => {
    const m = new T.InstancedMesh(shape, look, size);
    m.castShadow = shade;
    m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const spot = new T.Object3D();
  const put = (m, x, y, z, turn = 0, s = 1, sz = 1) => {
    if (m.count >= m.instanceMatrix.count) return;
    spot.position.set(x, y, z);
    spot.rotation.y = turn;
    spot.scale.set(s, s, s * sz);
    spot.updateMatrix();
    m.setMatrixAt(m.count++, spot.matrix);
  };
  const box = (a, b, c, r = 0.05) => new T.RoundedBoxGeometry(a, b, c, 3, r);
  // Vagon: tanasi, oynalari, chiroqlari.
  const vagon = many(box(1.5, 1.75, ROW, 0.1).translate(0, 1.0, -ROW / 2), paint(T, '#12a0a8', 0.3), 130);
  const roof = many(box(1.36, 0.14, ROW, 0.05).translate(0, 1.93, -ROW / 2), paint(T, '#ffd79a', 0.5), 130);
  const glass = many(new T.BoxGeometry(1.52, 0.5, ROW * 0.62).translate(0, 1.3, -ROW / 2), paint(T, '#bff1ff', 0.08, { metalness: 0.3 }), 130, false);
  const face = many(weld(T, [[box(1.1, 0.58, 0.06), [0, 1.3, 0.02]]]), paint(T, '#0f3352', 0.08, { metalness: 0.4 }), 60, false);
  const lamps = many(weld(T, [-0.48, 0.48].map((x) => [new T.SphereGeometry(0.13, 12, 8), [x, 0.6, 0.0]])), glowing(T, '#fff1a6'), 60, false);
  // To'siq: ustidan sakraladi.
  const leg = many(weld(T, [-0.62, 0.62].map((x) => [box(0.12, 0.75, 0.12), [x, 0.37, 0]])), paint(T, '#6d7488', 0.5), 60);
  const plank = many(box(1.55, 0.34, 0.1).translate(0, 0.62, 0), paint(T, '#fff', 0.4, { map: tiles(T, 128, 32, (c) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 128, 32);
    c.fillStyle = '#ee2f3c';
    for (let k = -1; k < 4; k++) {
      c.beginPath();
      c.moveTo(k * 32 + 4, 32);
      c.lineTo(k * 32 + 20, 0);
      c.lineTo(k * 32 + 36, 0);
      c.lineTo(k * 32 + 20, 32);
      c.fill();
    }
  }) }), 60);
  const coin = many(weld(T, [[new T.CylinderGeometry(0.33, 0.33, 0.09, 26), [0, 0, 0], [Math.PI / 2, 0, 0]], [new T.CylinderGeometry(0.22, 0.22, 0.13, 20), [0, 0, 0], [Math.PI / 2, 0, 0]]]), paint(T, '#ffc62e', 0.18, { metalness: 0.65, emissive: '#b06a00', emissiveIntensity: 0.45 }), 70);
  const tint = () => paint(T, '#fff', 0.85, { vertexColors: true });
  const homes = many(domed(T), tint(), 26);
  const trees = many(painted(T, cypress(T, 0), 1.35, '#7a4d2a', '#36a35a'), tint(), 40);
  const flats = many(weld(T, [[new T.BoxGeometry(4.6, 8, 4.6), [0, 4, 0]]]), paint(T, '#fff', 0.8, { map: picture(T, 128, 256, (c) => {
    c.fillStyle = '#f0b48a';
    c.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) {
      c.fillStyle = (x + y) % 3 ? '#7fb9e6' : '#ffe9a0';
      c.fillRect(x * 31 + 7, y * 35 + 10, 18, 21);
    }
  }) }), 20);
  const gate = new T.Group();
  for (const k of [-1, 1]) gate.add(mesh(T, new T.CylinderGeometry(0.16, 0.18, 4.6, 14), paint(T, '#5b2370', 0.4), [k * 3.1, 2.3, 0]));
  gate.add(mesh(T, new T.BoxGeometry(6.6, 1.1, 0.2), new T.MeshBasicMaterial({ map: picture(T, 768, 128, (c) => {
    c.fillStyle = '#ffd54f';
    c.fillRect(0, 0, 768, 128);
    c.fillStyle = '#5b2370';
    c.font = '900 96px Nunito, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('🏁 MARRA 🏁', 384, 70);
  }) }), [0, 4.3, 0]));
  scene.add(gate);
  const men = seats.map((s, i) => {
    const [girl, coat] = [s.figure === 'f', i === me ? '#ff7a1f' : coats[i]];
    const m = loaded() ? human(T, { girl, coat, number: String(i + 1), pants: girl ? '#2a2f52' : '#27304f', bottom: girl ? 'shim' : 'shorti', shoes: coat, sole: '#ffffff' }) : person(T, { coat, girl, hair: girl ? '#5a2f1b' : '#2b2130' });
    if (m.real) m.scale.setScalar(girl ? 1.06 : 1);
    scene.add(m);
    return m;
  });
  // Yugurish, to'siqdan sakrash va qoqilib yiqilish.
  const leap = (m, s, now) => {
    if (s.go || s.jump > 0.04) jog(m, s.phase, 1);
    else idle(m, now);
    m.rotation.x = 0;
    if (s.jump > 0.04) {
      const k = Math.sin(s.jump * Math.PI);
      m.legs.forEach(([thigh, shin], i) => {
        thigh.rotation.x += ((i ? -1.55 : 0.55) - thigh.rotation.x) * k;
        shin.rotation.x += ((i ? 0.5 : 1.5) - shin.rotation.x) * k;
      });
      m.arms.forEach(([arm, fore], i) => {
        arm.rotation.z += (i ? 1 : -1) * 0.95 * k;
        arm.rotation.x += ((i ? 0.4 : -1.1) - arm.rotation.x) * k;
        fore.rotation.x += (-0.7 - fore.rotation.x) * k;
      });
      m.belly.rotation.x = 0.3 * k;
    }
    if (!s.fell) return;
    m.rotation.x = -1.42;
    m.position.set(lane(s.x), 0.16, 0.7);
    m.arms.forEach(([arm, fore], i) => {
      arm.rotation.set(-2.5, 0, (i ? 1 : -1) * 0.45);
      fore.rotation.x = -0.5;
    });
    m.legs.forEach(([thigh, shin], i) => {
      thigh.rotation.set(i ? -0.25 : 0.05, 0, (i ? 1 : -1) * 0.12);
      shin.rotation.x = i ? 0.9 : 0.35;
    });
    m.head.rotation.x = -0.5;
  };
  w.sized = () => {
    camera.fov = 54;
    camera.updateProjectionMatrix();
  };
  let pan = 0;
  // s: { run, x (yo'lak), jump 0..1, phase, go, hide, foes: [[lane, phase]|null], coins(row) -> olinganmi, now }
  w.show = (s) => {
    const { run, now } = s;
    floor.offset.y = ((run * ROW) / 2) % 1;
    const all = [vagon, roof, glass, face, lamps, leg, plank, coin, homes, trees, flats];
    for (const m of all) m.count = 0;
    const last = Math.min(rows - 1, Math.floor(run + 40));
    const what = (row, k) => track[row * 3 + k] || '.';
    for (let row = Math.max(0, Math.floor(run - 4)); row <= last; row++) for (let k = 0; k < 3; k++) {
      const kind = what(row, k);
      const [x, z] = [lane(k), -(row - run) * ROW];
      if (kind === 'X') {
        // Yonimdan o'tib bo'lgani kamera bilan yuguruvchi orasini to'smasin.
        if (row < run - 0.6 && Math.abs(x - pan) < LANE * 0.9) continue;
        put(vagon, x, 0, z);
        put(roof, x, 0, z);
        put(glass, x, 0, z);
        if (!row || what(row - 1, k) !== 'X') {
          put(face, x, 0, z);
          put(lamps, x, 0, z);
        }
      } else if (kind === 'h') {
        put(leg, x, 0, z);
        put(plank, x, 0, z);
      } else if (kind === 'o' && !s.taken(row)) put(coin, x, 0.85 + (still ? 0 : Math.sin(now / 240 + row) * 0.07), z, still ? 0 : now / 260 + row * 0.5);
    }
    for (let k = Math.floor((run - 4) / 4); k * 4 < run + 42; k++) for (const q of [-1, 1]) {
      const r = Math.abs((k * 29 + (q > 0 ? 11 : 0)) % 17);
      const z = -(k * 4 - run) * ROW;
      if (r % 4 === 1) put(homes, q * (8.2 + (r % 3)), 0, z, q * -0.4);
      else if (r % 4 === 3) put(flats, q * (9.5 + (r % 2)), 0, z);
      else put(trees, q * (4.9 + (r % 4) * 0.8), 0, z, 0, 0.62 + (r % 3) * 0.1);
    }
    for (const m of all) m.instanceMatrix.needsUpdate = true;
    gate.visible = rows - run < 42;
    gate.position.z = -(rows - run) * ROW;
    men.forEach((m, i) => {
      if (i === me) {
        m.visible = !s.hide;
        m.position.set(lane(s.x), Math.sin(s.jump * Math.PI) * 1.35, 0);
        m.rotation.y = Math.PI;
        if (m.real) return leap(m, s, now);
        if (s.jump > 0.04) {
          stride(m, 1.2, 1);
          m.arms.forEach(([a], k) => (a.rotation.z = (k ? 1 : -1) * 1.1));
        } else stride(m, s.go ? s.phase : now / 500, s.go ? 1 : 0.06);
        m.rotation.x = s.fell ? 1.35 : s.go ? -0.12 : 0;
        if (s.fell) m.position.set(lane(s.x), 0.22, 0.3);
        return;
      }
      const f = s.foes[i];
      m.visible = Boolean(f);
      if (!f) return;
      m.position.set(lane(f[0]) + (i % 2 ? 0.4 : -0.4), 0, -1.9);
      m.rotation.y = Math.PI;
      if (m.real) jog(m, f[1], 1);
      else stride(m, f[1], 1);
      m.scale.setScalar(m.real ? 0.96 : 0.92);
    });
    pan += (lane(s.x) * 0.55 - pan) * 0.16;
    camera.position.set(pan, 3.5, 5.1);
    camera.lookAt(pan * 0.8, 1.1, -5.5);
    w.sun.position.set(pan - 8, 14, 6);
    w.sun.target.position.set(pan, 0, -6);
  };
}
