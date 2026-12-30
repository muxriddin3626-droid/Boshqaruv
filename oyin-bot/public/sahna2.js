// Hajmli sahnalar, 2-qism: basketbol, boks, bombachi, tanklar, sharlar, ilonlar va mevalar.
// Hisob bu yerda yo'q: faqat berilgan joylar chiziladi. Yozuvlar ustki tekis canvasda.
import { paint, mesh, weld, picture, person, ease, still } from './hajm.js';
import { human, mitts, reach, idle, fanShapes, loaded } from './odam.js';

const lit = (T, color, more) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more });
const mix = (a, b, k) => a + (b - a) * k;
const clip = (k) => Math.max(0, Math.min(1, k));

// Bir xil shakldan ko'pi: joylari har kadrda yoki o'zgarganda beriladi.
export function many(T, scene, shape, look, most, shade = true) {
  const m = new T.InstancedMesh(shape, look, most);
  m.castShadow = shade;
  m.receiveShadow = true;
  m.frustumCulled = false;
  const o = new T.Object3D();
  scene.add(m);
  m.put = (list) => {
    m.count = Math.min(most, list.length);
    for (let k = 0; k < m.count; k++) {
      const [x, y, z, s = 1, tall = s, turn = 0] = list[k];
      o.position.set(x, y, z);
      o.scale.set(s, tall, s);
      o.rotation.y = turn;
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  m.count = 0;
  return m;
}
const SHIRTS = ['#ff5a6e', '#ffd23c', '#3f9bff', '#2fc46d', '#ff8a1f', '#b06bff', '#ffffff', '#22c7d6'];
// Tomoshabinlar: joylari [x, y, z], xursand bo'lsa sakraydi.
export function crowd(T, scene, seats, size) {
  if (loaded()) return fans(T, scene, seats, size);
  const bodies = many(T, scene, new T.CapsuleGeometry(0.34, 0.42, 4, 10), paint(T, '#fff', 0.8), seats.length, false);
  const heads = many(T, scene, new T.SphereGeometry(0.27, 12, 10), paint(T, '#fff', 0.7), seats.length, false);
  const color = new T.Color();
  seats.forEach((_, k) => {
    bodies.setColorAt(k, color.set(SHIRTS[(k * 5 + (k >> 3)) % 8]));
    heads.setColorAt(k, color.set(['#f3c39c', '#e2a77c', '#ffd9b8'][(k * 7) % 3]));
  });
  let calm = null;
  return (now, joy = 0) => {
    if (calm === joy && (still || !joy)) return;
    calm = joy;
    const at = seats.map(([x, y, z], k) => [x, y + (still ? 0 : Math.max(0, Math.sin(now / 110 + k * 1.9)) * joy * size * 0.6), z, size]);
    bodies.put(at);
    heads.put(at.map(([x, y, z, s]) => [x, y + 0.72 * s, z, s]));
  };
}
// Haqiqiy odam gavdali tomoshabinlar: qo'l ko'targan va chapak chalayotganlar aralash.
function fans(T, scene, seats, size) {
  const color = new T.Color();
  const sets = fanShapes(T).map((shapes, kind) => {
    const mine = seats.map((at, k) => [at, k]).filter(([, k]) => (k * 7 + (k >> 2) * 3) % 4 === kind);
    const pair = shapes.map((shape, q) => {
      const m = many(T, scene, shape, paint(T, '#fff', 0.8, { vertexColors: true }), Math.max(1, mine.length), false);
      m.receiveShadow = false;
      if (!q) mine.forEach(([, k], n) => m.setColorAt(n, color.set(SHIRTS[(k * 5 + (k >> 3)) % 8])));
      return m;
    });
    return { mine, pair };
  });
  const s = size * 0.95;
  let calm = null;
  return (now, joy = 0) => {
    if (calm === joy && (still || !joy)) return;
    calm = joy;
    for (const { mine, pair } of sets) {
      const at = mine.map(([[x, y, z], k]) => [x, y + size * 0.72 - 1.75 * s + (still ? 0 : Math.max(0, Math.sin(now / 110 + k * 1.9)) * joy * size * 0.5), z, s, s, ((k * 13) % 7 - 3) * 0.06]);
      pair.forEach((m) => m.put(at));
    }
  };
}
export const seatRows = (rows, count, [x0, dx], [y0, dy], [z0, dz]) => Array.from({ length: rows * count }, (_, k) => {
  const r = Math.floor(k / count);
  return [x0 + ((k % count) + (r % 2) / 2) * dx, y0 + r * dy, z0 + r * dz];
});

// ---------- Basketbol ----------
export function hoop(w, { W, H, R, RING, BOARD, TALL, FLOOR, START }) {
  const { T, scene } = w;
  const [X, Y] = [(x) => (x - W / 2) / 10, (y) => (H / 2 - y) / 10];
  const low = Y(FLOOR);
  w.sized = () => w.glass(W / 10, H / 10, { side: -3.4, up: 1.9, far: 17 });
  w.sun.position.set(-5, 11, 9);
  w.sun.target.position.set(0, -2, 0);
  const wood = picture(T, 1024, 1024, (c) => {
    c.fillStyle = '#dc9650';
    c.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 1024; y += 32) for (let k = 0; k < 6; k++) {
      c.fillStyle = `rgba(${(y / 32 + k) % 2 ? '120, 60, 20' : '255, 215, 150'}, ${0.05 + ((k * 7 + y / 32) % 5) * 0.022})`;
      c.fillRect(((y * 5) % 171) + k * 171 - 171, y, 171, 32);
    }
    c.strokeStyle = '#fff';
    c.lineWidth = 9;
    c.strokeRect(330, 300, 660, 420);
    c.beginPath();
    c.arc(330, 510, 130, 0, 7);
    c.stroke();
  });
  scene.add(mesh(T, new T.PlaneGeometry(30, 20).rotateX(-Math.PI / 2), paint(T, '#fff', 0.32, { map: wood }), [0, low, -4], false));
  const wall = picture(T, 64, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#1d1450');
    g.addColorStop(0.6, '#5a2f8c');
    g.addColorStop(1, '#8d3f86');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 512);
  });
  scene.add(mesh(T, new T.PlaneGeometry(50, 26), lit(T, '#fff', { map: wall }), [0, 6, -15], false));
  // Minbarlar va odamlar
  for (let r = 0; r < 4; r++) scene.add(mesh(T, new T.BoxGeometry(30, 1.5, 1.6), paint(T, ['#38307e', '#443a94'][r % 2], 0.8), [0, low + 0.2 + r * 1.15, -8.2 - r * 1.5], false));
  const fans = crowd(T, scene, seatRows(4, 17, [-13, 1.6], [low + 1.6, 1.15], [-8.2, -1.5]), 1.25);
  for (const x of [-7, 0, 7]) {
    scene.add(mesh(T, new T.BoxGeometry(3.4, 0.35, 0.6), lit(T, '#fffbe2'), [x, 8.6, -9], false));
  }
  const rim = new T.Group();
  const orange = paint(T, '#ff5320', 0.3, { metalness: 0.3 });
  const steel = paint(T, '#39406b', 0.35, { metalness: 0.5 });
  const r = RING / 10;
  rim.add(mesh(T, new T.TorusGeometry(r, 0.085, 12, 44).rotateX(Math.PI / 2), orange), mesh(T, new T.BoxGeometry((BOARD - RING) / 10, 0.12, 0.5), orange, [(BOARD + RING) / 20, 0, 0]));
  const tall = (TALL + 4) / 10;
  const face = picture(T, 512, 512, (c) => {
    c.fillStyle = '#f6faff';
    c.fillRect(0, 0, 512, 512);
    c.lineWidth = 26;
    c.strokeStyle = '#ff4a2f';
    c.strokeRect(13, 13, 486, 486);
    c.lineWidth = 18;
    c.strokeRect(166, 250, 180, 150);
  });
  const board = mesh(T, new T.RoundedBoxGeometry(0.26, tall, 4, 3, 0.06), paint(T, '#e8eef9', 0.2), [BOARD / 10 + 0.13, TALL / 10 - tall / 2, 0]);
  rim.add(board, mesh(T, new T.PlaneGeometry(3.86, tall - 0.12).rotateY(-Math.PI / 2), paint(T, '#fff', 0.25, { map: face }), [BOARD / 10 - 0.005, TALL / 10 - tall / 2, 0], false));
  const post = mesh(T, new T.CylinderGeometry(0.17, 0.22, 1, 18), steel);
  rim.add(post, mesh(T, new T.BoxGeometry(0.9, 0.24, 0.3), steel, [BOARD / 10 + 0.6, 0.5, 0]));
  const web = picture(T, 512, 128, (c) => {
    c.strokeStyle = '#fff';
    c.lineWidth = 7;
    for (let k = -4; k < 20; k++) for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(k * 32, 0);
      c.lineTo(k * 32 + s * 64, 128);
      c.stroke();
    }
  });
  const net = mesh(T, new T.LatheGeometry([[0.54, -1.35], [0.58, -0.9], [0.72, -0.4], [r - 0.03, 0]].map(([a, b]) => new T.Vector2(a, b)), 32), new T.MeshStandardMaterial({ map: web, transparent: true, alphaTest: 0.35, side: T.DoubleSide, roughness: 0.9 }), [0, -0.02, 0]);
  rim.add(net);
  scene.add(rim);
  const skin = picture(T, 512, 256, (c) => {
    c.fillStyle = '#f07a22';
    c.fillRect(0, 0, 512, 256);
    for (let k = 0; k < 2600; k++) {
      c.fillStyle = k % 2 ? 'rgba(90, 30, 0, .16)' : 'rgba(255, 210, 150, .14)';
      c.fillRect((k * 97) % 512, (k * 61) % 256, 2, 2);
    }
    c.strokeStyle = '#3a1605';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(0, 128);
    c.lineTo(512, 128);
    for (const x of [0, 128, 256, 384, 512]) {
      c.moveTo(x, 0);
      c.lineTo(x, 256);
    }
    c.stroke();
  });
  const ball = mesh(T, new T.SphereGeometry(R / 10, 32, 24), paint(T, '#fff', 0.55, { map: skin }));
  ball.rotation.x = 0.5;
  scene.add(ball);
  const men = {};
  // Otish: tizza bukiladi, to'p ikki qo'lda, keyin sakrab qo'llar cho'ziladi va kaft bukiladi.
  const toss = (man, { up, pull, now, x, y, low: floor, free }) => {
    const e = ease(up);
    const sink = (0.28 + pull * 0.75) * (1 - e);
    idle(man, now);
    man.position.set(x - 0.86, floor - 0.02 + Math.sin(up * Math.PI) * 0.62 - sink * 0.62, -0.12);
    man.legs.forEach(([thigh, shin], k) => {
      const f = (k ? 1 : -1) * 0.12;
      thigh.rotation.set(-sink * 1.15 + f + Math.sin(up * Math.PI) * 0.16, 0, (k ? 1 : -1) * 0.09);
      shin.rotation.x = sink * 1.95 + Math.sin(up * Math.PI) * 0.4 + 0.05;
      man.feet[k].rotation.x = -sink * 0.8 + Math.sin(up * Math.PI) * 0.7;
    });
    man.belly.rotation.set(sink * 0.34 - e * 0.06, 0, 0);
    man.chest.rotation.set(sink * 0.12, 0, 0);
    man.head.rotation.set(-0.3 - sink * 0.3, 0.12, 0);
    const [bx, by, bz] = free ? [x, y, 0] : [x + mix(0, 0.35, e), mix(y, floor + 4.35, e), 0];
    const r2 = R / 10;
    reach(T, man, 0, [bx - 0.12, by - r2 * 0.55 * (1 - e), bz + r2 * 0.72], [0.4, -1, 0.1], 0.97);
    reach(T, man, 1, [bx - 0.18, by - r2 * 0.25 * (1 - e) - e * 0.5, bz - r2 * 0.85], [-0.4, -1, 0.1], 0.94);
    man.hands.forEach((h) => (h.rotation.x = mix(0.55, -1.05, e)));
  };
  w.show = ({ at, hoop: [hx, hy], swing, turn, from, who, coat, girl, throws, pull, now }) => {
    rim.position.set(X(hx), Y(hy), 0);
    const long = Y(hy) - low + 1.2;
    post.scale.y = long;
    post.position.set(BOARD / 10 + 1.05, 1.2 - long / 2, 0);
    net.scale.set(1 + Math.sin(now / 45) * swing * 0.12, 1 + swing * 0.3, 1);
    ball.position.set(X(at[0]), Y(at[1]), 0);
    ball.rotation.z = -turn;
    fans(now, swing > 0 ? 1 : 0);
    // Otayotgan o'yinchi
    const man = (men[who] ||= (() => {
      const m = loaded() ? human(T, { coat, pants: coat, girl, top: 'mayka', number: girl ? '7' : '23', shoes: '#ffffff', socks: '#ffffff' }) : person(T, { coat, pants: '#ffffff', girl, hair: girl ? '#5a2f1b' : '#2b2130' });
      m.scale.setScalar(m.real ? (girl ? 1.92 : 1.8) : 1.75);
      m.rotation.y = Math.PI / 2 - 0.25;
      scene.add(m);
      return m;
    })());
    for (const [k, m] of Object.entries(men)) m.visible = k === String(who);
    const up = clip(throws);
    if (man.real) return toss(man, { up, pull, now, x: X(from), y: Y(at[1]), low, free: throws <= 0 });
    const bend = pull * 0.35 * (1 - up);
    man.position.set(X(from) - 0.95, low - bend * 0.5 + Math.sin(up * Math.PI) * 0.5, -0.05);
    man.arms.forEach(([top, fore]) => {
      top.rotation.x = mix(-0.72 - pull * 0.25, -2.75, ease(up));
      top.rotation.z = 0;
      fore.rotation.x = mix(-0.75, -0.1, ease(up));
    });
    man.legs.forEach(([top, fore], k) => {
      top.rotation.x = (k ? -0.25 : 0.2) - bend * 1.6;
      fore.rotation.x = 0.15 + bend * 3;
    });
  };
}

// ---------- Boks ----------
export function boxing(w) {
  const { T, scene, camera } = w;
  camera.fov = 34;
  const mat = picture(T, 512, 512, (c) => {
    c.fillStyle = '#e9eefb';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#c3cfee';
    c.beginPath();
    c.arc(256, 256, 118, 0, 7);
    c.fill();
    c.fillStyle = '#ff4d5e';
    c.font = '900 92px Nunito, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('BOKS', 256, 262);
  });
  const S = 2.9;
  scene.add(mesh(T, new T.BoxGeometry(S * 2 + 0.8, 0.9, S * 2 + 0.8), paint(T, '#2149b8', 0.6), [0, -0.46, 0]), mesh(T, new T.PlaneGeometry(S * 2 + 0.8, S * 2 + 0.8).rotateX(-Math.PI / 2), paint(T, '#fff', 0.8, { map: mat }), [0, 0, 0], false));
  scene.add(mesh(T, new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), paint(T, '#2a1c55', 0.9), [0, -0.92, 0], false));
  for (const [x, z, color] of [[-S, -S, '#2f8dff'], [S, -S, '#ff4d5e'], [-S, S, '#ffffff'], [S, S, '#ffffff']]) if (z < 0) scene.add(mesh(T, new T.CylinderGeometry(0.09, 0.09, 1.75, 14), paint(T, '#d7deee', 0.3, { metalness: 0.7 }), [x, 0.87, z]), mesh(T, new T.RoundedBoxGeometry(0.34, 1.25, 0.34, 3, 0.08), paint(T, color, 0.5), [x, 0.95, z]));
  ['#2f8dff', '#ffffff', '#ff4d5e'].forEach((color, k) => {
    const look = paint(T, color, 0.45);
    const y = 0.55 + k * 0.42;
    scene.add(mesh(T, new T.CylinderGeometry(0.035, 0.035, S * 2, 10).rotateZ(Math.PI / 2), look, [0, y, -S]));
    for (const x of [-S, S]) scene.add(mesh(T, new T.CylinderGeometry(0.035, 0.035, S * 2, 10).rotateX(Math.PI / 2), look, [x, y, 0]));
  });
  const back = picture(T, 64, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#140d33');
    g.addColorStop(1, '#5b2b80');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 256);
  });
  scene.add(mesh(T, new T.PlaneGeometry(50, 22), lit(T, '#fff', { map: back }), [0, 7, -14], false));
  const fans = crowd(T, scene, seatRows(5, 18, [-9.5, 1.08], [-0.35, 0.78], [-5, -1.25]), 0.95);
  const ray = new T.ConeGeometry(2.4, 9, 28, 1, true);
  for (const x of [-3, 3]) {
    const m = mesh(T, ray, lit(T, '#fff3c4', { transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide }), [x * 0.8, 4.5, -1], false);
    m.receiveShadow = false;
    m.rotation.z = x > 0 ? -0.25 : 0.25;
    scene.add(m);
  }
  w.sun.position.set(-2.5, 9, 5);
  // Ro'para turishadi, kamera sal yuqoridan va yondan.
  w.sized = () => w.fit([[-1.75, 0, 0.6], [1.75, 0, 0.6], [-1.7, 2.75, 0], [1.7, 2.75, 0]], [-0.32, 0.27, 1], 0.96);
  const men = [null, null];
  const pose = {
    rest: { a: [-1.0, -2.05], b: [-0.85, -2.1] },
    guard: { a: [-1.55, -2.0], b: [-1.5, -2.05] },
    open: { a: [-0.35, -0.5], b: [-0.3, -0.6] },
  };
  // act: j - tez, h - kuchli, d - chap berish, hurt - zarba yedi, open - ochilib qoldi. p - harakat kuchi 0..1, wind - qo'l orqaga olinishi.
  w.show = (list, now, joy) => {
    fans(now, joy);
    list.forEach(({ coat, dark, girl, act, p, wind, guard, down, seed }, k) => {
      const m = (men[k] ||= (() => {
        const q = loaded() ? human(T, { girl, coat, top: girl ? 'mayka' : null, pants: coat, shoes: dark, sole: '#ffffff', socks: '#ffffff', skin: girl ? undefined : ['#cf9670', '#b97f58'][k] }) : person(T, { coat: girl ? coat : '#f3c39c', pants: dark, gloves: coat, girl, hair: ['#5a2f1b', '#2b2130'][k] });
        if (q.real) mitts(T, q, coat);
        const belt = mesh(T, new T.CylinderGeometry(0.195, 0.195, 0.07, 20), paint(T, '#ffe14d', 0.4), [0, 1.0, 0]);
        belt.scale.z = 0.82;
        // Himoya shlemi
        if (!q.real) q.head.add(mesh(T, new T.TorusGeometry(0.2, 0.05, 10, 24).rotateX(1.35), paint(T, coat, 0.45), [0, 0.27, -0.005]));
        if (!q.real) q.add(belt);
        q.scale.setScalar(q.real ? (girl ? 1.26 : 1.18) : 1.18);
        q.state = { a: [...pose.rest.a], b: [...pose.rest.b], lean: 0, twist: 0, sink: 0, fall: 0, go: 0 };
        q.rotation.order = 'YXZ';
        scene.add(q);
        return q;
      })());
      const s = m.state;
      const base = pose[act === 'open' || act === 'hurt' ? 'open' : guard ? 'guard' : 'rest'];
      const want = { a: [...base.a], b: [...base.b], lean: guard ? -0.04 : 0.06, twist: 0.35, sink: 0, fall: down ? 1 : 0, go: 0 };
      if (act === 'j') {
        want.b = [mix(base.b[0], -1.62, p), mix(base.b[1], -0.05, p)];
        want.twist = mix(0.35, -0.35, p);
        [want.lean, want.go] = [0.06 + p * 0.12, p * 0.2];
      } else if (act === 'h') {
        want.a = wind ? [mix(base.a[0], 0.5, wind), mix(base.a[1], -1.7, wind)] : [mix(0.5, -1.7, p), mix(-1.7, -0.1, p)];
        want.twist = wind ? mix(0.35, 0.95, wind) : mix(0.95, -0.55, p);
        [want.lean, want.go] = wind ? [-0.12 * wind, -0.12 * wind] : [p * 0.24, p * 0.34];
      } else if (act === 'd') [want.lean, want.sink, want.go] = [-0.5 * p, 0.28 * p, -0.2 * p];
      else if (act === 'hurt') [want.lean, want.go] = [-0.42 * p, -0.16 * p];
      else if (act === 'open') want.lean = 0.2 + Math.sin(now / 60) * 0.03;
      const soft = down ? 0.1 : 0.45;
      for (const key of ['lean', 'twist', 'sink', 'fall', 'go']) s[key] += (want[key] - s[key]) * soft;
      for (const key of ['a', 'b']) for (const q of [0, 1]) s[key][q] += (want[key][q] - s[key][q]) * 0.55;
      const hop = still || act || down ? 0 : Math.abs(Math.sin(now / 170 + seed)) * 0.05;
      const side = k ? 1 : -1;
      m.position.set(side * (0.62 - s.go) + side * s.fall * 0.5, hop - s.sink * 0.35 + s.fall * 0.22, 0);
      m.rotation.set(s.lean - s.fall * 1.45, -side * (Math.PI / 2) + (k ? -1 : 1) * 0.1 + s.twist * 0.45, 0);
      [['a', 0], ['b', 1]].forEach(([key, n]) => {
        const [top, low] = m.arms[n];
        top.rotation.set(s[key][0], 0, (n ? -1 : 1) * 0.12);
        low.rotation.x = s[key][1];
      });
      m.legs.forEach(([top, low], n) => {
        top.rotation.x = (n ? -0.42 : 0.34) - s.lean * 0.5 - s.sink * 1.6;
        low.rotation.x = 0.28 + s.sink * 2.4;
      });
      m.head.rotation.x = act === 'hurt' ? -0.5 * p : act === 'open' ? 0.35 : 0;
      if (m.real) {
        // Zarba beldan boshlanadi: tos, bel va ko'krak ketma-ket buriladi, iyak pastda.
        const twist = s.twist * 0.55;
        m.hips.rotation.y = twist * 0.4;
        m.belly.rotation.set(0.1 + s.sink * 0.35, twist * 0.7, 0);
        m.chest.rotation.set(0.06, twist * 0.6, 0);
        m.head.rotation.x += 0.12;
        m.head.rotation.y = -twist * 1.1;
        m.arms.forEach(([top], n) => (top.rotation.z = (n ? 1 : -1) * (guard ? -0.1 : 0.06)));
        m.feet.forEach((f, n) => (f.rotation.x = n ? 0.14 : -0.3));
        if (m.tail) m.tail.rotation.set(0.1 + p * 0.5, 0, Math.sin(now / 170 + seed) * 0.15);
      }
    });
  };
}

// ---------- Bombachi ----------
export function maze(w, g, colors, icons) {
  const { T, scene } = w;
  const [GW, GH] = [g.w, g.h];
  const at = (k) => [(k % GW) - (GW - 1) / 2, Math.floor(k / GW) - (GH - 1) / 2];
  const grass = picture(T, 64 * GW, 64 * GH, (c) => {
    for (let k = 0; k < GW * GH; k++) {
      const [x, y] = [k % GW, Math.floor(k / GW)];
      c.fillStyle = (x + y) % 2 ? '#86d873' : '#73c863';
      c.fillRect(x * 64, y * 64, 64, 64);
      c.fillStyle = 'rgba(30, 110, 40, .25)';
      for (let q = 0; q < 4; q++) c.fillRect(x * 64 + ((k * 31 + q * 23) % 58), y * 64 + ((k * 17 + q * 37) % 56), 3, 7);
    }
  });
  scene.add(mesh(T, new T.PlaneGeometry(GW, GH).rotateX(-Math.PI / 2), paint(T, '#fff', 0.9, { map: grass }), [0, 0, 0], false));
  scene.add(mesh(T, new T.BoxGeometry(GW + 0.5, 0.7, GH + 0.5), paint(T, '#5a3a22', 0.9), [0, -0.36, 0], false));
  const stone = many(T, scene, new T.RoundedBoxGeometry(0.98, 0.8, 0.98, 2, 0.1), paint(T, '#8f9cc8', 0.6), GW * GH);
  const wood = picture(T, 128, 128, (c) => {
    c.fillStyle = '#7d3d20';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#e08a55';
    for (const [x, y, l] of [[4, 5, 70], [80, 5, 44], [4, 47, 32], [42, 47, 82], [4, 89, 70], [80, 89, 44]]) c.fillRect(x, y, l, 35);
  });
  const brick = many(T, scene, new T.RoundedBoxGeometry(0.92, 0.72, 0.92, 2, 0.06), paint(T, '#fff', 0.8, { map: wood }), GW * GH);
  const warn = lit(T, '#ff2f2a', { transparent: true, opacity: 0.4, depthWrite: false });
  const red = many(T, scene, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), warn, GW * GH, false);
  const fires = [['#ff5a14', 0.5], ['#ffb52e', 0.36], ['#fff3b0', 0.2]].map(([color, r]) => many(T, scene, new T.SphereGeometry(r, 14, 10), lit(T, color, { transparent: r > 0.4, opacity: 0.85 }), 90, false));
  const cards = Object.fromEntries(Object.entries(icons).map(([key, icon]) => [key, paint(T, '#fff', 0.5, { map: picture(T, 128, 128, (c) => {
    c.fillStyle = '#fff6cf';
    c.fillRect(0, 0, 128, 128);
    c.font = '84px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(icon, 64, 70);
  }) })]));
  const gift = new T.RoundedBoxGeometry(0.62, 0.62, 0.62, 2, 0.08);
  const gifts = new Map();
  const shell = [new T.SphereGeometry(0.34, 22, 16), new T.CylinderGeometry(0.09, 0.1, 0.12, 12), new T.SphereGeometry(0.08, 10, 8)];
  const bombs = Array.from({ length: 20 }, () => {
    const b = new T.Group();
    b.skin = paint(T, '#1d1b33', 0.25);
    b.fuse = mesh(T, shell[2], lit(T, '#ffb52e'), [0, 0.47, 0], false);
    b.add(mesh(T, shell[0], b.skin), mesh(T, shell[1], b.skin, [0, 0.34, 0]), b.fuse);
    scene.add(b);
    return b;
  });
  const men = g.men.map((_, i) => {
    const look = { coat: colors[i][0], pants: colors[i][1], girl: g.seats[i].figure === 'f', shoes: '#fff' };
    const m = loaded() ? human(T, { ...look, top: 'uzun', bottom: 'shim', gloves: '#ffffff' }) : person(T, look);
    m.scale.setScalar(m.real ? 1.02 : 0.9);
    m.head.scale.setScalar(m.real ? 1.28 : 1.45);
    if (m.real) m.head.add(mesh(T, new T.SphereGeometry(0.135, 20, 12, 0, 7, 0, 1.55), paint(T, colors[i][0], 0.25), [0, 0.105, 0.035]), mesh(T, new T.CylinderGeometry(0.15, 0.155, 0.014, 24), paint(T, colors[i][0], 0.25), [0, 0.108, 0.05]), mesh(T, new T.BoxGeometry(0.05, 0.045, 0.02), lit(T, '#fff6b0'), [0, 0.16, 0.165], false));
    else
    // Rangli dubulg'a: kim qaysi rangligi tepadan ham bilinadi
    m.head.add(mesh(T, new T.SphereGeometry(0.225, 18, 12, 0, 7, 0, 1.5), paint(T, colors[i][0], 0.35), [0, 0.22, -0.02]), mesh(T, new T.SphereGeometry(0.055, 10, 8), lit(T, '#ffd54f'), [0, 0.47, -0.02], false));
    m.ball = mesh(T, new T.SphereGeometry(0.95, 20, 14), new T.MeshStandardMaterial({ color: '#7fdcff', transparent: true, opacity: 0.35, depthWrite: false }), [0, 0.95, 0], false);
    m.add(m.ball);
    m.step = i;
    scene.add(m);
    return m;
  });
  const mine = mesh(T, new T.TorusGeometry(0.44, 0.05, 8, 36).rotateX(Math.PI / 2), lit(T, '#fff'), [0, 0.03, 0], false);
  scene.add(mine);
  const FACE = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];
  let map = '';
  w.at = (x, y, high = 0) => [x - (GW - 1) / 2, high, y - (GH - 1) / 2];
  w.sized = () => {
    const [x, z] = [GW / 2 - 0.45, GH / 2 - 0.45];
    w.fit([[-x, 0.4, z], [x, 0.4, z], [-x, 0.8, -z], [x, 0.8, -z]], [0, 4.4, 1], 1);
  };
  // men: [{ x, y - kataklarda, dir, walks, alive, shield, blink }]
  w.show = ({ g: s, bombs: list, men: who, me, now }) => {
    if (map !== s.map) {
      map = s.map;
      const cells = (sign, y) => [...s.map].flatMap((v, k) => (v === sign ? [[at(k)[0], y, at(k)[1]]] : []));
      stone.put(cells('#', 0.4));
      brick.put(cells('+', 0.36));
    }
    red.visible = Boolean(s.soon);
    if (s.soon) {
      warn.opacity = still ? 0.4 : 0.35 + 0.25 * Math.sin(now / 120);
      red.put([...s.map].flatMap((_, k) => (Math.min(k % GW, GW - 1 - (k % GW), Math.floor(k / GW), GH - 1 - Math.floor(k / GW)) === s.ring + 1 ? [[at(k)[0], s.map[k] === '.' ? 0.02 : 0.82, at(k)[1]]] : [])));
    }
    fires.forEach((m, q) => m.put(s.flames.map((k) => [at(k)[0], 0.3 + q * 0.14, at(k)[1], still ? 1 : 0.92 + 0.14 * Math.sin(now / 40 + k + q), still ? 1.1 : 1.05 + 0.3 * Math.sin(now / 55 + k * 2 + q)])));
    for (const [k, m] of gifts) if (s.prizes[k] !== m.kind) {
      scene.remove(m);
      gifts.delete(k);
    }
    for (const [k, kind] of Object.entries(s.prizes)) if (!gifts.has(k)) {
      const m = mesh(T, gift, cards[kind]);
      m.kind = kind;
      gifts.set(k, m);
      scene.add(m);
    }
    for (const [k, m] of gifts) {
      const [x, z] = at(Number(k));
      m.position.set(x, 0.42 + (still ? 0 : Math.sin(now / 260 + x) * 0.07), z);
      m.rotation.y = still ? 0 : Math.sin(now / 700 + z) * 0.35;
    }
    bombs.forEach((b, n) => {
      b.visible = n < list.length;
      if (!b.visible) return;
      const [k, left] = list[n];
      b.position.set(at(k)[0], 0.34, at(k)[1]);
      b.scale.setScalar(still ? 1 : 1 + 0.1 * Math.sin(now / (left < 9 ? 45 : 110)));
      b.skin.color.set(left < 7 && Math.floor(now / 80) % 2 ? '#ff3b3e' : '#1d1b33');
      b.fuse.scale.setScalar(still ? 1 : 1 + 0.6 * Math.abs(Math.sin(now / 50)));
    });
    who.forEach((p, i) => {
      const m = men[i];
      m.visible = p.alive && !(p.blink && Math.floor(now / 90) % 2);
      if (!m.visible) return;
      const goal = FACE[p.dir] ?? 0;
      let turn = goal - m.rotation.y;
      turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
      m.rotation.y += turn * 0.35;
      const swing = p.walks && !still ? Math.sin(now / 62) : 0;
      m.position.set(...w.at(p.x, p.y, Math.abs(swing) * 0.05));
      m.legs.forEach(([top, low], q) => {
        top.rotation.x = (q ? 1 : -1) * swing * 0.8;
        low.rotation.x = Math.max(0, (q ? -1 : 1) * swing) * 0.7;
      });
      m.arms.forEach(([top, low], q) => {
        top.rotation.set((q ? -1 : 1) * swing * 0.8, 0, (q ? 1 : -1) * 0.18);
        low.rotation.x = m.real ? -0.35 - Math.abs(swing) * 0.7 : -0.35;
      });
      if (m.real) {
        m.belly.rotation.set(Math.abs(swing) * 0.12, -swing * 0.2, 0);
        if (m.tail) m.tail.rotation.set(0.2 + Math.abs(swing) * 0.4, 0, swing * 0.3);
      }
      m.ball.visible = Boolean(p.shield);
    });
    mine.visible = who[me].alive;
    mine.position.set(...w.at(who[me].x, who[me].y, 0.04));
  };
}

// ---------- Tanklar ----------
export function hills(w, { W, H, STEP, level }, colors) {
  const { T, scene } = w;
  const U = 20;
  const [X, Y] = [(x) => (x - W / 2) / U, (y) => (y - H / 2) / U];
  w.sized = () => w.glass(W / U, H / U, { up: 5.5, far: 26 });
  w.sun.position.set(-7, 14, 9);
  const sky = picture(T, 32, 512, (c) => {
    const s = c.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#26358c');
    s.addColorStop(0.45, '#c86a86');
    s.addColorStop(0.7, '#ffb37a');
    s.addColorStop(1, '#ffe0a0');
    c.fillStyle = s;
    c.fillRect(0, 0, 32, 512);
  });
  scene.add(mesh(T, new T.PlaneGeometry(90, 34), lit(T, '#fff', { map: sky }), [0, 3, -34], false));
  scene.add(mesh(T, new T.CircleGeometry(2.4, 40), lit(T, '#fff2c0'), [11, 7, -33], false));
  const rows = 9;
  const [FRONT, BACK] = [2.2, -5];
  const N = W / STEP + 1;
  // Uzoqdagi tog'lar
  for (const [z, tall, color, q] of [[-24, 5.2, '#8a5a8f', 0.5], [-16, 2.6, '#6d4a80', 0.8]]) {
    const s = new T.Shape();
    s.moveTo(-32, -14);
    for (let x = -32; x <= 32; x += 0.8) s.lineTo(x, -3.4 + tall * 0.5 + Math.sin(x * q) * tall * 0.24 + Math.sin(x * q * 2.7 + 1) * tall * 0.13);
    s.lineTo(32, -14);
    scene.add(mesh(T, new T.ShapeGeometry(s), lit(T, color), [0, 0, z], false));
  }
  const soil = new T.BufferGeometry();
  const pos = new Float32Array(N * (rows + 1) * 3);
  const hue = new Float32Array(N * (rows + 1) * 3);
  const index = [];
  for (let r = 0; r < rows; r++) for (let k = 0; k < N - 1; k++) {
    const a = r * N + k;
    index.push(a, a + N, a + 1, a + 1, a + N, a + N + 1);
  }
  soil.setIndex(index);
  soil.setAttribute('position', new T.BufferAttribute(pos, 3));
  soil.setAttribute('color', new T.BufferAttribute(hue, 3));
  const ground = mesh(T, soil, paint(T, '#fff', 0.95, { vertexColors: true, side: T.DoubleSide }));
  ground.frustumCulled = false;
  scene.add(ground);
  const tint = new T.Color();
  // Yer: 0-qator orqa chet, oxirgisi old devorning tagi.
  const plough = (land) => {
    for (let r = 0; r <= rows; r++) for (let k = 0; k < N; k++) {
      const n = (r * N + k) * 3;
      const wall = r === rows;
      const deep = Math.min(1, r / (rows - 1));
      const z = mix(BACK, FRONT, deep);
      // Orqaga borgan sari yer sal ko'tarilib, tekislanadi; jang chizig'ida aynan hisobdagi balandlik.
      const away = clip((-0.9 - z) / 4);
      const bump = Math.sin(k * 0.21 + r * 1.3) * 0.12 * away;
      pos[n] = X(k * STEP);
      pos[n + 1] = wall ? -H / U : Y(land[k]) + away * 0.35 + bump - Math.max(0, z - 1.4) * 0.35;
      pos[n + 2] = wall ? FRONT + 0.05 : z;
      const spot = Math.floor((Math.sin(k * 12.9898 + r * 78.233) * 43758.5453 % 1 + 1) * 2.5) % 5;
      tint.set(wall ? '#3a1d0e' : land[k] < 10 ? '#7a4a2a' : ['#5fb54c', '#64ba51', '#5bb048', '#68be55', '#62b84f'][spot]);
      tint.toArray(hue, n);
    }
    soil.attributes.position.needsUpdate = soil.attributes.color.needsUpdate = true;
    soil.computeVertexNormals();
  };
  const parts = {
    hull: weld(T, [[new T.RoundedBoxGeometry(0.92, 0.26, 0.72, 2, 0.08), [0, 0.02, 0]], [new T.CylinderGeometry(0.24, 0.3, 0.24, 20), [0, 0.24, 0]]]),
    track: weld(T, [-1, 1].map((k) => [new T.RoundedBoxGeometry(1.06, 0.27, 0.22, 3, 0.12), [0, -0.12, k * 0.36]])),
    wheel: weld(T, [-1, 1].flatMap((k) => [-0.36, -0.12, 0.12, 0.36].map((x) => [new T.CylinderGeometry(0.085, 0.085, 0.05, 14).rotateX(Math.PI / 2), [x, -0.13, k * 0.47]]))),
    gun: new T.CylinderGeometry(0.075, 0.085, 0.62, 14).translate(0, 0.31, 0),
  };
  const tanks = colors.map(([light, dark]) => {
    const m = new T.Group();
    m.looks = [paint(T, light, 0.4), paint(T, dark, 0.6), paint(T, '#dfe5f2', 0.4)];
    m.gun = mesh(T, parts.gun, m.looks[1], [0, 0.24, 0]);
    m.colors = [light, dark];
    m.add(mesh(T, parts.hull, m.looks[0]), mesh(T, parts.track, m.looks[1]), mesh(T, parts.wheel, m.looks[2]), m.gun);
    m.visible = false;
    scene.add(m);
    return m;
  });
  const ball = new T.SphereGeometry(0.16, 16, 12);
  const shells = Array.from({ length: 3 }, () => mesh(T, ball, paint(T, '#1d1b33', 0.3)));
  const blasts = Array.from({ length: 3 }, () => [['#ff7a1f', 1], ['#ffd45c', 0.68], ['#ffffff', 0.35]].map(([color, r]) => {
    const m = mesh(T, new T.SphereGeometry(r, 22, 16), lit(T, color, { transparent: true, depthWrite: false }), [0, 0, 0], false);
    m.receiveShadow = false;
    return m;
  }));
  scene.add(...shells, ...blasts.flat());
  let was = null;
  // tanks: [{ x, angle, dead }], shells: [[x, y]], blasts: [{ x, y, r, p }] - hisob birligida
  w.show = ({ land, tanks: list, shells: fly, blasts: burst }) => {
    if (was !== land) plough((was = land));
    tanks.forEach((m, i) => {
      const t = list[i];
      m.visible = Boolean(t);
      if (!t) return;
      const slope = Math.atan2(level(land, t.x + 6) - level(land, t.x - 6), 12);
      m.position.set(X(t.x), Y(level(land, t.x) + 5), 0);
      m.rotation.z = slope * 0.7;
      m.gun.visible = !t.dead;
      m.gun.rotation.z = (t.angle * Math.PI) / 180 - Math.PI / 2 - m.rotation.z;
      m.looks[0].color.set(t.dead ? '#4a4a55' : m.colors[0]);
      m.looks[1].color.set(t.dead ? '#2c2c33' : m.colors[1]);
    });
    shells.forEach((m, k) => {
      m.visible = Boolean(fly[k]);
      if (fly[k]) m.position.set(X(fly[k][0]), Y(fly[k][1]), 0);
    });
    blasts.forEach((set, k) => set.forEach((m) => {
      const b = burst[k];
      m.visible = Boolean(b);
      if (!b) return;
      m.position.set(X(b.x), Y(b.y), 0);
      m.scale.setScalar(b.r / U);
      m.material.opacity = 1 - b.p;
    }));
  };
}

// ---------- Sharlar poygasi ----------
export function chute(w, { R, W, LINE, SPOKE }, skins, zones, tints) {
  const { T, scene, camera } = w;
  let high = 13.5;
  const [UP, FAR] = [4.2, 17];
  w.sized = (x, y) => {
    high = (y / x) * 10;
    w.glass(10, high, { up: UP, far: FAR });
  };
  let world = null;
  const skin = skins.map(([main, mark]) => picture(T, 256, 128, (c) => {
    c.fillStyle = main;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = mark;
    c.fillRect(0, 52, 256, 24);
    for (const x of [64, 192]) {
      c.fillStyle = mark;
      c.beginPath();
      c.arc(x, 64, 30, 0, 7);
      c.fill();
      c.fillStyle = main;
      c.beginPath();
      c.arc(x, 64, 14, 0, 7);
      c.fill();
    }
  }));
  const globe = new T.SphereGeometry(R, 28, 20).rotateY(-Math.PI / 2);
  const balls = [];
  w.track = (track) => {
    if (world) scene.remove(world);
    world = new T.Group();
    scene.add(world);
    const wall = (x, y, wide, tall, look, z = -0.6) => world.add(mesh(T, new T.PlaneGeometry(wide, tall), look, [x, -y - tall / 2, z], false));
    const dots = (color) => paint(T, '#fff', 0.75, { map: picture(T, 256, 256, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = 'rgba(255, 255, 255, .07)';
      for (const [x, y] of [[64, 64], [192, 192]]) {
        c.beginPath();
        c.arc(x, y, 34, 0, 7);
        c.fill();
      }
    }) });
    wall(0, -14, 11, 14 + track.zone[0], dots('#1b2468'));
    track.zone.forEach((y, k) => {
      const look = dots(zones[k % zones.length]);
      const tall = (track.zone[k + 1] ?? track.end) - y;
      look.map.wrapS = look.map.wrapT = T.RepeatWrapping;
      look.map.repeat.set(3, tall / 3.6);
      wall(0, y, 11, tall, look);
    });
    wall(0, track.end, 11, 16, paint(T, '#177a4b', 0.8));
    const check = picture(T, 640, 64, (c) => {
      for (let k = 0; k < 40; k++) {
        c.fillStyle = (k + Math.floor(k / 20)) % 2 ? '#14122b' : '#fff';
        c.fillRect((k % 20) * 32, Math.floor(k / 20) * 32, 32, 32);
      }
    });
    wall(0, track.end, 10, 1, paint(T, '#fff', 0.7, { map: check }), -0.58);
    const looks = tints.map((c) => paint(T, c, 0.28));
    const white = paint(T, '#fff', 0.35);
    const by = tints.map(() => []);
    const bar = (x1, y1, x2, y2, r) => [new T.CapsuleGeometry(r, Math.hypot(x2 - x1, y2 - y1), 5, 12).scale(1, 1, 3.6), [(x1 + x2) / 2, -(y1 + y2) / 2, 0], [0, 0, Math.atan2(x2 - x1, y2 - y1)]];
    track.seg.forEach(([x1, y1, x2, y2], k) => by[k % 4].push(bar(x1, y1, x2, y2, LINE)));
    const pins = [];
    track.peg.forEach(([x, y, r], k) => {
      if (r < 0.3) return pins.push([new T.CylinderGeometry(r, r, 0.8, 14).rotateX(Math.PI / 2), [x, -y, 0]]);
      by[k % 4].push([new T.CylinderGeometry(r, r, 0.8, 30).rotateX(Math.PI / 2), [x, -y, 0]]);
      pins.push([new T.CylinderGeometry(r * 0.6, r * 0.6, 0.86, 26).rotateX(Math.PI / 2), [x, -y, 0]]);
    });
    by.forEach((list, k) => list.length && world.add(mesh(T, weld(T, list), looks[k])));
    if (pins.length) world.add(mesh(T, weld(T, pins), white));
    world.spin = track.spin.map(([x, y, len, speed], k) => {
      const cross = weld(T, [[new T.CapsuleGeometry(SPOKE, len * 2, 5, 12).scale(1, 1, 3)], [new T.CapsuleGeometry(SPOKE, len * 2, 5, 12).scale(1, 1, 3), [0, 0, 0], [0, 0, Math.PI / 2]]]);
      const m = mesh(T, cross, paint(T, ['#ff8a1f', '#ff4f8a', '#ffd23c'][k % 3], 0.3), [x, -y, 0]);
      m.add(mesh(T, new T.CylinderGeometry(0.24, 0.24, 1.1, 20).rotateX(Math.PI / 2), white, [0, 0, 0]));
      m.speed = speed;
      world.add(m);
      return m;
    });
    // Yon devorlar
    const edge = paint(T, '#ffd23c', 0.35);
    for (const k of [-1, 1]) world.add(mesh(T, new T.BoxGeometry(0.4, track.end + 40, 1.3), edge, [k * (W + 0.2), -(track.end + 10) / 2, 0]));
    world.gate = mesh(T, new T.BoxGeometry(W * 2, 0.24, 0.4), edge, [0, -0.12, -0.38]);
    world.add(world.gate);
  };
  // balls: [{ x, y, a, color, on }], cam - tepadagi y, time - parraklar vaqti
  w.show = ({ balls: list, cam, time, gate }) => {
    camera.position.y = -(cam + high / 2) + UP;
    w.sun.target.position.set(0, -(cam + high / 2), 0);
    w.sun.position.set(-5, -(cam + high / 2) + 9, 12);
    world.gate.visible = gate;
    for (const m of world.spin) m.rotation.z = -m.speed * time;
    list.forEach((b, k) => {
      const m = (balls[k] ||= (() => {
        const q = mesh(T, globe, paint(T, '#fff', 0.16));
        scene.add(q);
        return q;
      })());
      if (m.color !== b.color) {
        m.color = b.color;
        m.material.map = skin[b.color];
        m.material.needsUpdate = true;
      }
      m.visible = b.on;
      m.position.set(b.x, -b.y, 0);
      m.rotation.z = -b.a;
    });
  };
}

// ---------- Ilonlar ----------
export function garden(w, g, colors) {
  const { T, scene } = w;
  const [GW, GH] = [g.w, g.h];
  const [X, Z] = [(x) => x - (GW - 1) / 2, (y) => y - (GH - 1) / 2];
  const lawn = picture(T, GW * 40, GH * 40, (c) => {
    for (let k = 0; k < GW * GH; k++) {
      const [x, y] = [k % GW, Math.floor(k / GW)];
      c.fillStyle = (x + y) % 2 ? '#4fae62' : '#46a258';
      c.fillRect(x * 40, y * 40, 40, 40);
    }
  });
  scene.add(mesh(T, new T.PlaneGeometry(GW, GH).rotateX(-Math.PI / 2), paint(T, '#fff', 0.9, { map: lawn }), [0, 0, 0], false), mesh(T, new T.BoxGeometry(GW + 1, 0.8, GH + 1), paint(T, '#7a4a26', 0.8), [0, -0.42, 0], false));
  // Yog'och panjara
  const fence = paint(T, '#c98a4c', 0.6);
  for (const k of [-1, 1]) scene.add(mesh(T, new T.RoundedBoxGeometry(GW + 1, 0.6, 0.5, 2, 0.1), fence, [0, 0.12, k * (GH / 2 + 0.25)]), mesh(T, new T.RoundedBoxGeometry(0.5, 0.6, GH + 1, 2, 0.1), fence, [k * (GW / 2 + 0.25), 0.12, 0]));
  const lava = many(T, scene, new T.BoxGeometry(1, 0.12, 1), lit(T, '#ff4a1c'), GW * GH, false);
  const warn = lit(T, '#ff4a2a', { transparent: true, opacity: 0.3, depthWrite: false });
  const soon = many(T, scene, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), warn, GW * GH, false);
  const apples = many(T, scene, new T.SphereGeometry(0.46, 18, 14), paint(T, '#ff3038', 0.25), 40);
  const stems = many(T, scene, weld(T, [[new T.CylinderGeometry(0.035, 0.035, 0.25, 6), [0, 0.45, 0]], [new T.SphereGeometry(0.13, 8, 6).scale(1.5, 0.35, 0.8), [0.17, 0.52, 0]]]), paint(T, '#2f8a35', 0.6), 40);
  const ball = new T.SphereGeometry(0.42, 16, 12);
  const snakes = g.snakes.map((_, i) => {
    const [light, dark] = colors[i];
    const m = { body: many(T, scene, ball, paint(T, light, 0.35), 900), spine: many(T, scene, new T.SphereGeometry(0.2, 10, 8), paint(T, i === g.me ? '#ffffff' : dark, 0.4), 300, false), head: new T.Group() };
    const skull = mesh(T, new T.SphereGeometry(0.54, 22, 16), paint(T, light, 0.3));
    skull.scale.set(1, 0.85, 1.12);
    m.head.add(skull);
    for (const k of [-1, 1]) m.head.add(mesh(T, new T.SphereGeometry(0.17, 14, 10), paint(T, '#fff', 0.2), [k * 0.25, 0.32, 0.26]), mesh(T, new T.SphereGeometry(0.09, 10, 8), paint(T, '#14122b', 0.2), [k * 0.27, 0.37, 0.39], false));
    m.tongue = mesh(T, new T.BoxGeometry(0.07, 0.03, 0.5), lit(T, '#ff2f55'), [0, -0.04, 0.72], false);
    m.head.add(m.tongue);
    scene.add(m.head);
    return m;
  });
  w.at = (x, y, high = 0) => [X(x), high, Z(y)];
  w.sized = () => {
    const [x, z] = [GW / 2 + 0.5, GH / 2 + 0.5];
    w.fit([[-x, 0, z], [x, 0, z], [-x, 0.4, -z], [x, 0.4, -z]], [0, 5, 1], 0.99);
  };
  // snakes: [{ pts: [[x, y]...] - kataklarda, dir, dead, on }]
  w.show = ({ g: s, snakes: list, now }) => {
    const rings = (test) => Array.from({ length: GW * GH }, (_, k) => [k % GW, Math.floor(k / GW)]).filter(([x, y]) => test(Math.min(x, y, GW - 1 - x, GH - 1 - y)));
    const burn = still ? 0 : Math.sin(now / 240) * 0.03;
    lava.put(s.ring ? rings((r) => r < s.ring).map(([x, y]) => [X(x), 0.05 + burn * ((x + y) % 2 ? 1 : -1), Z(y)]) : []);
    soon.put(s.soon ? rings((r) => r === s.ring).map(([x, y]) => [X(x), 0.02, Z(y)]) : []);
    warn.opacity = still ? 0.4 : 0.35 + 0.25 * Math.sin(now / 130);
    const fruit = s.apples.map((k) => [X(k % GW), 0.42 + (still ? 0 : Math.abs(Math.sin(now / 300 + k)) * 0.1), Z(Math.floor(k / GW))]);
    apples.put(fruit);
    stems.put(fruit);
    list.forEach((q, i) => {
      const m = snakes[i];
      m.head.visible = q.on;
      if (!q.on) {
        m.body.put([]);
        m.spine.put([]);
        return;
      }
      const flat = q.dead ? 0.45 : 1;
      const beads = [];
      const back = [];
      let walked = 0;
      q.pts.forEach(([x, y], n) => {
        const next = q.pts[n + 1];
        const left = q.pts.length - n;
        const size = left < 4 ? 0.55 + left * 0.11 : 1;
        if (!next) return beads.push([X(x), 0.36 * size, Z(y), size, size * flat]);
        const far = Math.hypot(next[0] - x, next[1] - y);
        const steps = Math.max(1, Math.round(far / 0.25));
        for (let k = 0; k < steps; k++) {
          const p = k / steps;
          beads.push([X(mix(x, next[0], p)), 0.36 * size, Z(mix(y, next[1], p)), size, size * flat]);
          if (Math.round((walked + p * far) * 4) % 3 === 0) back.push([X(mix(x, next[0], p)), 0.66 * size * flat, Z(mix(y, next[1], p)), size, size * 0.6]);
        }
        walked += far;
      });
      m.body.put(beads);
      m.spine.put(back);
      m.head.position.set(...w.at(...q.pts[0], 0.45 * flat));
      m.head.rotation.y = [Math.PI, Math.PI / 2, 0, -Math.PI / 2][q.dir];
      m.head.scale.set(1.05, flat, 1.05);
      m.tongue.visible = !q.dead && Math.floor(now / 180 + i * 2) % 5 < 2;
    });
  };
}

// ---------- Mevalar ----------
export function jar(w, { W, H, SIZES }, draw, leaves) {
  const { T, scene } = w;
  const U = 10;
  const [X, Y] = [(x) => (x - W / 2) / U, (y) => (H / 2 - y) / U];
  w.sized = () => w.glass(W / U, H / U, { up: 3.4, far: 19 });
  w.sun.position.set(-4, 9, 11);
  const wall = picture(T, 512, 640, (c) => {
    const s = c.createLinearGradient(0, 0, 0, 640);
    s.addColorStop(0, '#fff3df');
    s.addColorStop(1, '#ffc9da');
    c.fillStyle = s;
    c.fillRect(0, 0, 512, 640);
    c.fillStyle = 'rgba(255, 255, 255, .5)';
    for (let k = 0; k < 40; k++) {
      c.beginPath();
      c.arc((k * 197) % 512, (k * 283) % 640, 8 + (k % 4) * 6, 0, 7);
      c.fill();
    }
  });
  const DEEP = 2.6;
  const [x, y] = [W / 2 / U, H / 2 / U];
  scene.add(mesh(T, new T.PlaneGeometry(2 * x, 2 * y), paint(T, '#fff', 0.9, { map: wall }), [0, 0, -DEEP], false));
  const side = paint(T, '#ffd9e6', 0.5);
  scene.add(mesh(T, new T.PlaneGeometry(2 * x, DEEP * 2).rotateX(-Math.PI / 2), paint(T, '#f7a6c1', 0.5), [0, -y, 0], false));
  for (const k of [-1, 1]) scene.add(mesh(T, new T.PlaneGeometry(DEEP * 2, 2 * y).rotateY(-k * (Math.PI / 2)), side, [k * x, 0, 0], false));
  // Yuzi old tomonida turadigan shar: rasm oldidan yopishtiriladi.
  const globe = new T.SphereGeometry(1, 30, 22);
  const { position, uv } = globe.attributes;
  for (let k = 0; k < position.count; k++) uv.setXY(k, position.getX(k) * 0.49 + 0.5, position.getY(k) * 0.49 + 0.5);
  const looks = SIZES.map((_, k) => ['', 'wow'].map((face) => paint(T, '#fff', 0.35, { map: picture(T, 256, 256, (c) => draw(c, k, face)) })));
  const leaf = new T.SphereGeometry(1, 12, 8).scale(0.15, 0.3, 0.05).translate(0, 0.24, 0);
  const green = SIZES.map((_, k) => paint(T, leaves[k], 0.6));
  const crowns = SIZES.map((_, k) => weld(T, (k === 8 ? [-0.8, -0.3, 0.3, 0.8] : k === 1 || k === 4 ? [-1.1, 0, 1.1] : [0.8, -0.35]).map((a) => [leaf, [0, 0.9, 0], [0, 0, -a]])));
  const live = new Map();
  // list: [{ id, k, x, y, r, roll, face }]
  w.show = (list) => {
    const seen = new Set();
    for (const b of list) {
      seen.add(b.id);
      let m = live.get(b.id);
      if (!m) {
        m = mesh(T, globe, looks[b.k][0]);
        m.leaf = mesh(T, crowns[b.k], green[b.k]);
        m.kind = b.k;
        m.add(m.leaf);
        live.set(b.id, m);
        scene.add(m);
      }
      if (m.kind !== b.k) {
        m.kind = b.k;
        [m.leaf.geometry, m.leaf.material] = [crowns[b.k], green[b.k]];
      }
      m.material = looks[b.k][b.face ? 1 : 0];
      m.position.set(X(b.x), Y(b.y), 0);
      m.scale.setScalar(b.r / U);
      m.rotation.z = -b.roll;
    }
    for (const [id, m] of live) if (!seen.has(id)) {
      scene.remove(m);
      live.delete(id);
    }
  };
}

// ---------- Pufakchalar ----------
export function bubbles(w, { W, H }, colors) {
  const { T, scene } = w;
  w.sized = () => w.glass(W, H, { up: 7, far: 40 });
  w.sun.position.set(-8, 16, 22);
  const wall = picture(T, 256, 512, (c) => {
    const s = c.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#2c2170');
    s.addColorStop(1, '#8c3f9e');
    c.fillStyle = s;
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = 'rgba(255, 255, 255, .28)';
    for (let k = 0; k < 40; k++) c.fillRect((k * 157) % 256, (k * 211) % 512, 2, 2);
  });
  scene.add(mesh(T, new T.PlaneGeometry(W * 1.4, H * 1.3), paint(T, '#fff', 0.9, { map: wall }), [0, 0, -1.6], false));
  const ball = new T.SphereGeometry(1, 26, 18);
  const sets = colors.map(([light, dark]) => many(T, scene, ball, paint(T, light, 0.1, { emissive: dark, emissiveIntensity: 0.28 }), 260));
  const soft = colors.map(([light]) => many(T, scene, ball, new T.MeshStandardMaterial({ color: light, transparent: true, opacity: 0.45, depthWrite: false }), 120, false));
  // list: [x, y, r, rang, tiniqlik]
  w.show = (list) => {
    const at = (test) => colors.map((_, k) => list.filter((b) => b[3] === k && test(b[4])).map(([x, y, r]) => [x - W / 2, H / 2 - y, 0, r]));
    at((a) => a > 0.98).forEach((l, k) => sets[k].put(l));
    at((a) => a <= 0.98).forEach((l, k) => soft[k].put(l));
  };
}
