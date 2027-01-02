// Hajmli doska: shaxmat, shashka, to'rtta qator va besh qator. Mantiq app.js da, bu yer faqat chizadi va bosilgan katakni aytadi.
import { three, wanted, world, paint, mesh, weld, ease, still, picture } from './hajm.js';
import { sparks, motes, floor, shade, halo, girih } from './muhit.js';
import { room } from './xona3.js';
import { people } from './odam.js';

export const KINDS = ['chess', 'checkers', 'four', 'gomoku'];
const COLORS = {
  chess: { w: '#e9d3a8', b: '#2a2540', trimW: '#d99a2b', trimB: '#f0b93f' },
  checkers: { w: '#f7ecd6', b: '#26222f', trimW: '#d8952a', trimB: '#f3bd45' },
  four: { w: '#f0323c', b: '#ffc821' },
  gomoku: { w: '#f03e4d', b: '#2f86f0' },
};

// Har o'yinning o'z dunyosi: kataklar, hoshiya, stol va yog'du rangi.
const LOOK = {
  chess: { light: ['#f3ead6', '#c9b48a'], dark: ['#2c7f72', '#0f4a45'], rim: ['#123a3a', '#061c20'], floor: ['#1d6a68', '#04141b'], line: 'rgba(255, 205, 110, .34)', glow: '#3fe0c5', mote: '#ffe2a0' },
  checkers: { light: ['#f6e3c3', '#cf9f6a'], dark: ['#a63046', '#5a0f22'], rim: ['#4a1020', '#1e050d'], floor: ['#8a2440', '#19040c'], line: 'rgba(255, 196, 110, .36)', glow: '#ff7a5c', mote: '#ffc98a' },
};
// Bitta shaklda ikki rang: tana va tilla bezak (ro'yxatning 4-o'rni 1 bo'lsa tilla).
function dress(T, list, body, trim) {
  return T.mergeGeometries(list.map(([shape, at, turn, gold]) => {
    const s = weld(T, [[shape, at, turn]]);
    const n = s.attributes.position.count;
    const c = new Float32Array(n * 3);
    const color = new T.Color(gold ? trim : body);
    for (let k = 0; k < n; k++) color.toArray(c, k * 3);
    s.setAttribute('color', new T.BufferAttribute(c, 3));
    return s;
  }));
}

// ---------- Toshlar ----------
function shapes(T, kind) {
  const lathe = (list, seg = 30) => new T.LatheGeometry(list.map(([x, y]) => new T.Vector2(x, y)), seg);
  if (kind === 'checkers') {
    const disc = [[0, 0], [0.36, 0], [0.4, 0.03], [0.4, 0.15], [0.37, 0.19], [0.31, 0.19], [0.29, 0.16], [0.23, 0.16], [0.21, 0.19], [0.13, 0.19], [0.11, 0.165], [0, 0.165]];
    const up = disc.map(([x, y]) => [x, y + 0.19]);
    const tips = Array.from({ length: 6 }, (_, k) => [new T.ConeGeometry(0.06, 0.17, 8), [Math.sin(k * 1.047) * 0.16, 0.5, Math.cos(k * 1.047) * 0.16]]);
    const [low, high] = [0.175, 0.365].map((y) => [new T.TorusGeometry(0.255, 0.022, 8, 40).rotateX(Math.PI / 2), [0, y, 0], undefined, 1]);
    const star = (y) => [new T.CylinderGeometry(0.085, 0.085, 0.02, 8), [0, y, 0], undefined, 1];
    const belt = (y) => [new T.TorusGeometry(0.4, 0.014, 6, 44).rotateX(Math.PI / 2), [0, y, 0], undefined, 1];
    return { m: [[lathe(disc, 40)], low, star(0.172), belt(0.09)], d: [[lathe(disc, 40)], [lathe(up, 40)], high, belt(0.09), belt(0.28)], crown: weld(T, [[new T.CylinderGeometry(0.2, 0.18, 0.1, 24), [0, 0.42, 0]], ...tips]) };
  }
  if (kind === 'four') return { x: new T.CylinderGeometry(0.44, 0.44, 0.2, 36).rotateX(Math.PI / 2), o: null };
  if (kind === 'gomoku') {
    const bar = new T.CapsuleGeometry(0.085, 0.62, 6, 12).rotateX(Math.PI / 2);
    return { x: weld(T, [[bar, [0, 0.09, 0], [0, 0.785, 0]], [bar, [0, 0.09, 0], [0, -0.785, 0]]]), o: new T.TorusGeometry(0.29, 0.085, 14, 34).rotateX(Math.PI / 2).translate(0, 0.09, 0) };
  }
  const hoop = (r, y, t = 0.024) => [new T.TorusGeometry(r, t, 8, 30).rotateX(Math.PI / 2), [0, y, 0], undefined, 1];
  const foot = (r, y = 0) => [[0, 0], [r, 0], [r + 0.015, 0.04], [r, 0.085], [r * 0.86, 0.11], [r * 0.84, 0.14 + y], [r * 0.6, 0.2 + y]];
  const ball = (r, y, sy = 1) => [new T.SphereGeometry(r, 22, 16).scale(1, sy, 1), [0, y, 0]];
  const ring = (n, r, y, shape) => Array.from({ length: n }, (_, k) => [shape, [Math.sin((k * 6.2832) / n) * r, y, Math.cos((k * 6.2832) / n) * r], [0, (k * 6.2832) / n, 0]]);
  // Ot boshi yon tomondan: ko'zga darrov tashlanadi.
  const horse = new T.Shape();
  horse.moveTo(-0.2, 0);
  horse.bezierCurveTo(-0.24, 0.22, -0.02, 0.27, -0.05, 0.4);
  horse.bezierCurveTo(-0.12, 0.4, -0.2, 0.31, -0.27, 0.33);
  horse.bezierCurveTo(-0.34, 0.35, -0.34, 0.43, -0.29, 0.48);
  horse.bezierCurveTo(-0.22, 0.56, -0.17, 0.68, -0.04, 0.72);
  horse.lineTo(-0.01, 0.82);
  horse.lineTo(0.06, 0.72);
  horse.bezierCurveTo(0.24, 0.64, 0.3, 0.36, 0.22, 0);
  const head = new T.ExtrudeGeometry(horse, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 4, curveSegments: 14 }).translate(0, 0.16, -0.065);
  return {
    p: [hoop(0.285, 0.1), hoop(0.19, 0.465, 0.02), [lathe([...foot(0.29), [0.12, 0.32], [0.1, 0.42], [0.19, 0.45], [0.19, 0.48], [0.09, 0.51], [0, 0.52]])], ball(0.155, 0.61)],
    r: [hoop(0.32, 0.1, 0.028), hoop(0.255, 0.63), [lathe([...foot(0.33), [0.19, 0.3], [0.17, 0.56], [0.25, 0.62], [0.26, 0.76], [0.18, 0.76], [0.17, 0.7], [0, 0.7]])], ...ring(6, 0.215, 0.79, new T.BoxGeometry(0.12, 0.1, 0.085))],
    n: [hoop(0.32, 0.1, 0.028), hoop(0.225, 0.2, 0.03), [lathe([...foot(0.33), [0, 0.2]])], [head], [new T.SphereGeometry(0.028, 10, 8), [-0.13, 0.75, 0.118], undefined, 1], [new T.SphereGeometry(0.028, 10, 8), [-0.13, 0.75, -0.118], undefined, 1]],
    b: [hoop(0.31, 0.1, 0.028), hoop(0.2, 0.655), [lathe([...foot(0.32), [0.14, 0.38], [0.105, 0.6], [0.2, 0.64], [0.2, 0.67], [0.1, 0.7], [0, 0.71]])], ball(0.155, 0.82, 1.25), [...ball(0.05, 1.04), undefined, 1]],
    q: [hoop(0.34, 0.1, 0.03), hoop(0.21, 0.815), hoop(0.2, 1.05, 0.026), [lathe([...foot(0.35, 0.02), [0.17, 0.42], [0.125, 0.76], [0.21, 0.8], [0.21, 0.83], [0.13, 0.86], [0.23, 1.06], [0.16, 1.05], [0, 1.0]])], ...ring(8, 0.205, 1.08, new T.SphereGeometry(0.043, 10, 8)).map((x) => [...x, 1]), [...ball(0.075, 1.1), undefined, 1]],
    k: [hoop(0.35, 0.1, 0.03), hoop(0.225, 0.855), hoop(0.19, 1.1, 0.026), [lathe([...foot(0.36, 0.02), [0.18, 0.42], [0.135, 0.8], [0.225, 0.84], [0.225, 0.87], [0.14, 0.9], [0.21, 1.1], [0.15, 1.15], [0, 1.18]])], [new T.BoxGeometry(0.075, 0.27, 0.075), [0, 1.29, 0], undefined, 1], [new T.BoxGeometry(0.22, 0.075, 0.075), [0, 1.31, 0], undefined, 1]],
  };
}

// Marmar: tomirlari bilan, chetiga qarab to'qlashadi.
const marble = (T, [base, vein], seed) => picture(T, 256, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, base);
  g.addColorStop(1, vein);
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.34;
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let k = 0; k < 9; k++) {
    c.globalAlpha = 0.12 + (k % 3) * 0.09;
    c.strokeStyle = k % 4 === 3 ? '#ffffff' : vein;
    c.lineWidth = 1 + (k % 3) * 1.6;
    c.beginPath();
    let [x, y] = [((k * 71 + seed * 37) % 300) - 30, -10];
    c.moveTo(x, y);
    while (y < h + 20) {
      x += Math.sin(k * 5 + y * 0.05 + seed) * 17 + 5;
      y += 20;
      c.lineTo(x, y);
    }
    c.stroke();
  }
});
const grain = (T, base, dark) => picture(T, 256, 256, (c, w, h) => {
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = dark;
  for (let k = 0; k < 46; k++) {
    c.globalAlpha = 0.05 + ((k * 37) % 10) / 60;
    c.lineWidth = 1 + ((k * 13) % 4);
    c.beginPath();
    const y = (k * 61) % 256;
    c.moveTo(0, y);
    c.bezierCurveTo(80, y + ((k * 17) % 14) - 7, 170, y - ((k * 23) % 14) + 7, 256, y);
    c.stroke();
  }
});

// Oʻyin boshidagi toshlar: urilganlari shu hisobdan topiladi va stol chetiga teriladi.
const FULL = { checkers: { m: 12 }, chess: { p: 8, n: 2, b: 2, r: 2, q: 1 } };

// root - #board, tap(sq) - bosilgan katak, live - roʻparada odam oʻtiradi. Natija: { show(state), mood(ish), end() } yoki null.
export async function board3d(root, kind, tap, lost, live = false) {
  const T = wanted() ? await three() : null;
  if (!T || !root.isConnected) return null;
  const gl = document.createElement('canvas');
  gl.className = 'deep';
  gl.setAttribute('aria-hidden', 'true');
  root.append(gl);
  const four = kind === 'four';
  const n = { four: 7, gomoku: 11 }[kind] || 8;
  const rows = four ? 6 : n;
  const end = () => {
    gl.remove();
    root.classList.remove('d3', 'live');
    watch.disconnect();
    w.end();
  };
  const w = world(T, gl, () => {
    end();
    lost();
  }, { fov: live ? 36 : 30, area: n * (live ? 1.3 : 0.95), soft: 2048, keep: true });
  const { scene, camera } = w;
  const place = (sq) => {
    const [x, y] = [sq % n, Math.floor(sq / n)];
    return four ? new T.Vector3(x - 3, 5.5 - y, 0) : new T.Vector3(x - (n - 1) / 2, 0, y - (n - 1) / 2);
  };

  // ---------- Doska ----------
  const half = n / 2;
  if (four) {
    const wall = new T.Shape();
    const [a, b] = [3.72, 6.2];
    wall.moveTo(-a, -0.12).lineTo(a, -0.12).lineTo(a, b).lineTo(-a, b).lineTo(-a, -0.12);
    for (let sq = 0; sq < 42; sq++) {
      const p = place(sq);
      wall.holes.push(new T.Path().absarc(p.x, p.y, 0.385, 0, 7, true));
    }
    const side = new T.ExtrudeGeometry(wall, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 14 });
    const blue = paint(T, '#1f62dd', 0.32);
    scene.add(mesh(T, side, blue, [0, 0, 0.12]), mesh(T, side, blue, [0, 0, -0.24]));
    for (const x of [-3.85, 3.85]) scene.add(mesh(T, new T.RoundedBoxGeometry(0.32, 6.9, 1.5, 3, 0.1), paint(T, '#174bb0', 0.35), [x, 3.0, 0]));
    scene.add(mesh(T, new T.RoundedBoxGeometry(8.4, 0.35, 2.2, 3, 0.12), paint(T, '#12397f', 0.45), [0, -0.4, 0]));
    w.sun.position.set(-5, 11, 12);
    w.sun.target.position.set(0, 3, 0);
  } else if (kind === 'gomoku') {
    const paper = picture(T, 1024, 1024, (c) => {
      c.fillStyle = '#fbfaf3';
      c.fillRect(0, 0, 1024, 1024);
      c.strokeStyle = '#8fb1dd';
      c.lineWidth = 4;
      for (let k = 0; k <= 11; k++) {
        const at = 12 + (k * 1000) / 11;
        c.beginPath();
        c.moveTo(at, 12);
        c.lineTo(at, 1012);
        c.moveTo(12, at);
        c.lineTo(1012, at);
        c.stroke();
      }
    });
    scene.add(mesh(T, new T.PlaneGeometry(n * 1.024, n * 1.024).rotateX(-Math.PI / 2), paint(T, '#fff', 0.9, { map: paper }), [0, 0.001, 0], false));
    scene.add(mesh(T, new T.RoundedBoxGeometry(n + 0.9, 0.5, n + 0.9, 4, 0.16), paint(T, '#3f74c4', 0.5), [0, -0.255, 0]));
  } else {
    const style = LOOK[kind];
    const wood = [marble(T, style.light, 1), marble(T, style.dark, 4)];
    const tile = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (const k of [0, 1]) {
      const list = Array.from({ length: 64 }, (_, sq) => sq).filter((sq) => ((sq >> 3) + (sq & 7)) % 2 === k);
      scene.add(mesh(T, weld(T, list.map((sq) => [tile, place(sq).toArray()])), paint(T, '#fff', 0.2, { map: wood[k], envMapIntensity: 1.3 }), [0, 0, 0], false));
    }
    const rim = paint(T, '#fff', 0.25, { map: marble(T, style.rim, 7), envMapIntensity: 1.5 });
    for (const k of [-1, 1]) {
      scene.add(mesh(T, new T.RoundedBoxGeometry(n + 1, 0.5, 0.5, 3, 0.1), rim, [0, -0.13, k * (half + 0.25)]), mesh(T, new T.RoundedBoxGeometry(0.5, 0.5, n + 1, 3, 0.1), rim, [k * (half + 0.25), -0.13, 0]));
      const gold = paint(T, '#ffc04a', 0.24, { metalness: 0.7, emissive: '#7a4a08', emissiveIntensity: 0.5 });
      scene.add(mesh(T, new T.BoxGeometry(n + 0.94, 0.03, 0.05), gold, [0, 0.125, k * (half + 0.4)], false), mesh(T, new T.BoxGeometry(0.05, 0.03, n + 0.94), gold, [k * (half + 0.4), 0.125, 0], false));
      for (const q of [-1, 1]) scene.add(mesh(T, new T.CylinderGeometry(0.2, 0.24, 0.16, 8), gold, [k * (half + 0.25), 0.16, q * (half + 0.25)]), mesh(T, new T.SphereGeometry(0.13, 14, 10), gold, [k * (half + 0.25), 0.3, q * (half + 0.25)]));
      scene.add(mesh(T, new T.BoxGeometry(n + 0.06, 0.03, 0.035), gold, [0, 0.005, k * (half + 0.015)], false), mesh(T, new T.BoxGeometry(0.035, 0.03, n + 0.06), gold, [k * (half + 0.015), 0.005, 0], false));
    }
    scene.add(mesh(T, new T.BoxGeometry(n + 0.4, 0.3, n + 0.4), rim, [0, -0.17, 0], false));
  }
  const style = LOOK[kind];
  const fx = [];
  let spark = null;
  const hall = live ? room(w, kind) : null;
  if (hall) {
    // Stol: naqshli usti va yogʻoch cheti. Raqib narigi chetida oʻtiradi.
    const top = picture(T, 1024, 1024, (c) => {
      const g = c.createRadialGradient(512, 560, 80, 512, 560, 640);
      g.addColorStop(0, style.floor[0]);
      g.addColorStop(1, style.floor[1]);
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 1024);
      girih(c, 1024, 74, style.line, 2);
    });
    hall.side.add(mesh(T, new T.PlaneGeometry(23, 17).rotateX(-Math.PI / 2), paint(T, '#fff', 0.45, { map: top }), [0, -0.6, 1.8], false));
    hall.side.add(mesh(T, new T.RoundedBoxGeometry(23.6, 0.7, 17.6, 4, 0.2), paint(T, '#7a4520', 0.4), [0, -0.98, 1.8]));
    shade(w, n + 1.6, n + 1.6, -0.59, 0.8);
    spark = sparks(w, { max: 70, size: 0.34 });
    fx.push((now) => spark.step(now));
    people().then((ok) => {
      if (!ok || !gl.isConnected) return;
      cast = true;
      if (state) hall.set(state.rival.girl);
      wake();
    });
  } else if (style) {
    floor(w, n * 3.4, -0.62, style.floor, style.line, 13);
    shade(w, n + 1.6, n + 1.6, -0.6, 0.9);
    // Doska ostidan taralayotgan yog'du
    const ring = halo(w, style.glow, n * 2.05, [0, -0.59, 0], 0.5, true);
    scene.add(ring);
    fx.push(motes(w, 26, [n * 0.75, 5, n * 0.8], style.mote, 0.13, 0.75, [0, -0.3, 0]));
    spark = sparks(w, { max: 70, size: 0.34 });
    fx.push((now) => spark.step(now));
  } else if (!four) {
    const floor = mesh(T, new T.CircleGeometry(n * 1.4, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0 }), [0, -0.5, 0], false);
    scene.add(floor);
  }

  // ---------- Kamera ----------
  let turn = 0; // 0 - oqlar pastda, 1 - qoralar pastda
  let goal = 0;
  let intro = still ? 1 : 0;
  let cast = false; // raqib gavdasi yuklandi
  const look = () => {
    if (four) {
      w.fit([[-4.05, -0.5, 1], [4.05, -0.5, 1], [-4, 7.3, 0], [4, 7.3, 0]], [0.1 + (1 - ease(intro)) * 0.7, 0.13, 1], 0.95);
      return;
    }
    const a = Math.PI * ease(turn) + (1 - ease(intro)) * 0.5;
    if (hall) {
      hall.side.rotation.y = Math.PI * ease(turn);
      const e = half + 0.45;
      w.fit([[-e, 0, e], [e, 0, e], [-e, -0.6, e + 0.75], [e, -0.6, e + 0.75], [-1.2, 6.0, -7.2], [1.2, 6.0, -7.2]], [0, 1.02 + (1 - ease(intro)) * 0.5, 1], 0.995);
      const spin = Math.PI * ease(turn) + (1 - ease(intro)) * 0.35;
      camera.position.applyAxisAngle(new T.Vector3(0, 1, 0), spin);
      camera.quaternion.premultiply(new T.Object3D().quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), spin));
      camera.updateMatrixWorld();
      w.sun.position.set(-n * 0.7, n * 1.5, n * 0.75).applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI * ease(turn));
      return;
    }
    const high = kind === 'chess' ? 1.75 : 2.2;
    // Moslash doim bir burchakda hisoblanadi, keyin kamera o'q atrofida aylantiriladi: doska sakramaydi.
    const [e, top] = [half + 0.42, kind === 'chess' ? 0.7 : 0.1];
    w.fit([[-e, 0, e], [e, 0, e], [-e, top, -e], [e, top, -e]], [0, high, 1], 0.985);
    camera.position.applyAxisAngle(new T.Vector3(0, 1, 0), a);
    camera.quaternion.premultiply(new T.Object3D().quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), a));
    camera.updateMatrixWorld();
    w.sun.position.set(-n * 0.7, n * 1.35, n * 0.35).applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI * ease(turn));
  };
  w.sized = look;

  // ---------- Belgilar ----------
  const marks = new T.Group();
  scene.add(marks);
  const glow = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
  const MARK = {
    last: [new T.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2), glow('#ffd83a', 0.5), 0.008],
    sel: [new T.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2), glow('#3ddc7a', 0.7), 0.01],
    check: [new T.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2), glow('#ff3040', 0.75), 0.012],
    dot: [new T.CylinderGeometry(0.17, 0.17, 0.05, 24), glow('#1fae58', 0.95), 0.03],
    ring: [new T.TorusGeometry(0.44, 0.045, 8, 40).rotateX(Math.PI / 2), glow('#25d96c', 0.95), 0.05],
    can: [new T.TorusGeometry(0.43, 0.04, 8, 40).rotateX(Math.PI / 2), glow('#46f08b', 1), 0.05],
  };
  const mark = (name, sq) => {
    const [shape, look, y] = MARK[name];
    const m = new T.Mesh(shape, look);
    m.position.copy(place(sq));
    m.position.y += y;
    m.userData.can = name === 'can';
    marks.add(m);
  };
  let hint = null;
  if (four) {
    hint = mesh(T, new T.ConeGeometry(0.2, 0.34, 4), glow('#fff', 0.85), [0, 6.75, 0], false);
    hint.rotation.x = Math.PI;
  }

  // ---------- Toshlar ----------
  const forms = shapes(T, kind);
  if (style) for (const k of Object.keys(forms)) if (k !== 'crown') forms[k] = Object.fromEntries(['w', 'b'].map((c) => [c, dress(T, forms[k], COLORS[kind][c], COLORS[kind][c === 'w' ? 'trimW' : 'trimB'])]));
  const looks = Object.fromEntries(['w', 'b'].map((c) => [c, style ? paint(T, '#fff', c === 'w' ? 0.24 : 0.16, { vertexColors: true, metalness: 0.12, envMapIntensity: c === 'b' ? 2.4 : 1.2 }) : paint(T, COLORS[kind][c], kind === 'gomoku' ? 0.35 : 0.3, c === 'b' && kind !== 'gomoku' && !four ? { envMapIntensity: 1.7 } : {})]));
  const gold = paint(T, '#ffcf4a', 0.22, { metalness: 0.75 });
  const men = new Map(); // katak -> tosh
  const moves = []; // ketayotgan harakatlar: { from, ms, step(k) }
  let state = null;
  const build = (code) => {
    const [c, k] = code;
    const m = mesh(T, style ? forms[k][c] : forms[c === 'b' && forms.o ? 'o' : 'x'], looks[c]);
    m.userData.code = code;
    if (k === 'd' && forms.crown) m.add(mesh(T, forms.crown, gold));
    if (k === 'n' && c === 'b') m.rotation.y = Math.PI;
    return m;
  };
  const act = (ms, step, wait = 0) => {
    if (still) return step(1);
    moves.push({ from: performance.now() + wait, ms, step });
    step(0);
  };
  const hop = (m, stops, ms, wait = 0) => {
    const legs = stops.length - 1;
    act(ms, (k) => {
      const at = Math.min(legs - 1, Math.floor(k * legs));
      const p = ease(Math.min(1, k * legs - at));
      m.position.lerpVectors(stops[at], stops[at + 1], p);
      m.position.y += Math.sin(p * Math.PI) * (legs > 1 || kind === 'checkers' ? 0.55 : 0.7);
      m.rotation.z = Math.sin(k * Math.PI * 2) * 0.09;
      if (k === 1) spark?.emit([m.position.x, 0.06, m.position.z], { n: 9, colors: ['#ffe6a8', style?.glow || '#fff'], power: 2.2, up: 1.2, life: 0.45 });
    }, wait);
  };
  // Urilgan toshlar uradigan odamning oldiga terilib turadi.
  const trays = { w: [], b: [] };
  const slot = (c, k) => {
    const far = (state?.flip ? 'w' : 'b') === c ? 1 : -1; // raqibning toshi - bizning oldimizda
    const [col, row] = kind === 'checkers' ? [k >> 1, k & 1] : [k, 0];
    const wide = kind === 'checkers' ? 0.86 : 0.58;
    const x = (-half + 0.45 + col * wide) * (state?.flip ? -1 : 1);
    return new T.Vector3(x, -0.6 + row * 0.16, far * (half + 0.98) * (state?.flip ? -1 : 1));
  };
  const seat = (m) => {
    const c = m.userData.code[0];
    const k = trays[c].push(m) - 1;
    return slot(c, k);
  };
  const SMALL = 0.8;
  // Yana ulanganda yoki yangi oʻyinda chetdagi toshlar qayta teriladi.
  function lay(s) {
    for (const c of ['w', 'b']) {
      trays[c].splice(0).forEach((m) => scene.remove(m));
      for (const [k, all] of Object.entries(FULL[kind])) {
        const here = s.board.filter((x) => x && x[0] === c && (kind === 'checkers' || x[1] === k)).length;
        for (let i = here; i < all; i++) {
          const m = build(c + k);
          m.scale.setScalar(SMALL);
          m.position.copy(seat(m));
          scene.add(m);
        }
      }
    }
  }
  const drop = (m, wait) => {
    const from = m.position.clone();
    const was = m.userData.code;
    const to = seat(m);
    let lit = false;
    act(620, (k) => {
      if (k > 0 && !lit) {
        lit = true;
        spark?.emit([from.x, 0.35, from.z], { n: 16, colors: ['#ffd76a', '#ff8a3c', '#fff3c4'], power: 3.6, up: 4, life: 0.6 });
      }
      const p = ease(k);
      m.position.lerpVectors(from, to, p);
      m.position.y += Math.sin(p * Math.PI) * 2.2;
      m.rotation.x = p * Math.PI * 2;
      m.scale.setScalar(1 - (1 - SMALL) * p);
      if (k === 1) m.rotation.set(0, was === 'bn' ? Math.PI : 0, 0);
    }, wait);
  };
  const away = (m, wait) => {
    if (hall) return drop(m, wait);
    const from = m.position.clone();
    const side = from.x < 0 ? -1 : 1;
    let lit = false;
    act(430, (k) => {
      if (k > 0 && !lit) {
        lit = true;
        spark?.emit([from.x, 0.35, from.z], { n: 22, colors: ['#ffd76a', '#ff8a3c', '#fff3c4', style?.glow || '#fff'], power: 4.2, up: 4.5, life: 0.75 });
      }
      m.position.set(from.x + side * k * 0.9, from.y + Math.sin(k * 2.6) * 0.9, from.z);
      m.rotation.set(0, 0, -side * k * 2.4);
      m.scale.setScalar(Math.max(0.01, 1 - k * k));
      if (k === 1) scene.remove(m);
    }, wait);
  };

  function sync(s, first) {
    const gone = [...men].filter(([sq, m]) => s.board[sq] !== m.userData.code).map(([sq]) => sq);
    const fresh = s.board.flatMap((code, sq) => (code && men.get(sq)?.userData.code !== code ? [sq] : []));
    const snap = first || gone.length + fresh.length > 9;
    const lost2 = new Map(gone.map((sq) => [sq, men.get(sq)]));
    gone.forEach((sq) => men.delete(sq));
    let ms = 0;
    let grab = 0; // raqib qoʻli toshga yetguncha
    if (hall && snap) lay(s);
    for (const sq of fresh) {
      const code = s.board[sq];
      let m = null;
      const trail = s.last?.length > 1 && s.last.at(-1) === sq && lost2.get(s.last[0])?.userData.code[0] === code[0] ? s.last : null;
      const from = snap || four || kind === 'gomoku' ? undefined : trail ? trail[0] : [...lost2].find(([, x]) => x.userData.code === code)?.[0];
      if (from !== undefined) {
        m = lost2.get(from);
        lost2.delete(from);
        const was = m.userData.code;
        const time = 260 + 170 * ((trail?.length || 2) - 2);
        const theirs = hall?.ready() && !still && code[0] === (s.flip ? 'w' : 'b');
        if (theirs && trail) {
          grab = 420;
          const piece = m;
          const flat = new T.Vector3();
          hall.take(() => {
            hall.side.worldToLocal(flat.copy(piece.position));
            return flat;
          }, grab, time + 90);
        } else if (hall) hall.look(place(sq).x * (s.flip ? -1 : 1), place(sq).z * (s.flip ? -1 : 1));
        ms = Math.max(ms, time);
        hop(m, (trail || [from, sq]).map(place), time, trail ? grab : 0);
        if (was !== code) {
          // Piyoda farzinga, tosh damkaga aylandi: yetib borgach almashadi.
          const next = build(code);
          next.position.copy(place(sq));
          next.visible = false;
          scene.add(next);
          const old = m;
          act(260, (k) => {
            next.visible = k > 0;
            old.visible = k <= 0;
            next.scale.setScalar(0.4 + 0.6 * ease(k));
            if (k === 1) scene.remove(old);
          }, time + grab);
          m = next;
        }
      } else {
        m = build(code);
        const to = place(sq);
        m.position.copy(to);
        scene.add(m);
        if (!snap && four) {
          const high = 7 - to.y;
          act(150 + high * 75, (k) => {
            // Tushadi va bir marta sakraydi.
            const a = k < 0.75 ? (k / 0.75) ** 2 : 1 - Math.sin(((k - 0.75) / 0.25) * Math.PI) * 0.07;
            m.position.y = to.y + (1 - a) * high;
          });
        } else if (!snap) act(240, (k) => {
          m.scale.setScalar(0.3 + 0.7 * ease(k));
          m.position.y = to.y + (1 - ease(k)) * 1.6;
        });
      }
      men.set(sq, m);
    }
    for (const m of lost2.values()) snap ? scene.remove(m) : away(m, grab + ms * 0.6);
    if (!snap && hall && lost2.size) {
      const sad = [...lost2.values()].some((m) => m.userData.code[0] === (s.flip ? 'w' : 'b'));
      setTimeout(() => hall.mood(sad ? 'yoq' : 'bosh'), grab + ms + 350);
    }
  }

  let up = null; // tanlangan tosh
  let until = 0;
  let going = false;
  let idle = false;
  let rest = 0;
  let tick = 0;
  const loop = (now) => {
    if (!gl.isConnected) {
      going = false;
      return;
    }
    const dt = Math.min(0.05, (now - tick) / 1000);
    tick = now;
    const box = [root.clientWidth, root.clientHeight];
    if (intro < 1 || turn !== goal) {
      intro = Math.min(1, intro + dt * 1.3);
      turn += Math.sign(goal - turn) * Math.min(Math.abs(goal - turn), still ? 1 : dt * 1.5);
      look();
      until = now + 60;
    }
    for (const m of [...moves]) {
      const k = Math.max(0, Math.min(1, (now - m.from) / m.ms));
      if (now >= m.from) m.step(k);
      if (k === 1) moves.splice(moves.indexOf(m), 1);
    }
    for (const m of men.values()) if (m !== up && !moves.length && m.userData.up) {
      m.position.y = 0;
      m.userData.up = false;
    }
    if (up && !moves.length) {
      up.position.y = still ? 0.15 : 0.2 + Math.sin(now / 190) * 0.06;
      up.userData.up = true;
    }
    const wave = still ? 1 : 1 + Math.sin(now / 200) * 0.06;
    for (const m of marks.children) if (m.userData.can) m.scale.set(wave, 1, wave);
    if (state?.won) for (const sq of state.last) if (men.get(sq)) {
      if (four) men.get(sq).rotation.y = Math.sin(now / 260) * 0.5;
      else men.get(sq).position.y = Math.abs(Math.sin(now / 260 + sq)) * 0.25;
    }
    for (const f of fx) f(now);
    hall?.step(now, dt);
    if (!idle) w.pace(now);
    w.render(...box);
    // Hech narsa qimirlamasa chizilmaydi: batareya tejaladi.
    if (moves.length || now < until || (!still && (up || state?.won || state?.movable.size))) {
      idle = false;
      requestAnimationFrame(loop);
    } else if (style && !still && !document.hidden) {
      // Hech kim yurmayotganda faqat havodagi zarralar suzadi: siyrak kadr yetarli, batareya tejaladi.
      idle = true;
      rest = setTimeout(() => requestAnimationFrame(loop), hall ? 28 : 80); // odam nafas oladi: ravonroq
    } else going = false;
  };
  const wake = () => {
    until = performance.now() + 120;
    if (idle) {
      idle = false;
      clearTimeout(rest);
      going = false;
    }
    if (going) return;
    going = true;
    tick = performance.now();
    requestAnimationFrame(loop);
  };
  const watch = new ResizeObserver(wake);
  watch.observe(root);

  gl.addEventListener('click', (e) => {
    const box = gl.getBoundingClientRect();
    const [x, y] = [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
    if (four) {
      const p = w.hit(x, y, [shield])?.point;
      return p && tap(Math.max(0, Math.min(6, Math.round(p.x + 3))));
    }
    const cell = (p) => {
      const [a, b] = [Math.floor(p.x + half), Math.floor(p.z + half)];
      return a >= 0 && b >= 0 && a < n && b < rows ? b * n + a : -1;
    };
    const ground = w.ground(x, y);
    let sq = ground ? cell(ground) : -1;
    // Uzoqdagi kataklar pastak koʻrinadi: barmoq chetiga tushsa, yonidagi yuradigan toshi yoki yoʻli olinadi.
    if (hall && ground && state) {
      const good = (q) => state.targets.has(q) || state.movable.has(q);
      if (!good(sq)) {
        const close = [...state.targets, ...state.movable].map((q) => [q, place(q)]).map(([q, p]) => [q, Math.hypot(p.x - ground.x, (p.z - ground.z) * 0.8)]).sort((a, b) => a[1] - b[1])[0];
        if (close && close[1] < 0.78) sq = close[0];
      }
    }
    // Baland tosh orqadagi katakni to'sadi: tanlangan toshga yo'l bo'lsa katak, aks holda ko'rinib turgan tosh.
    if (kind === 'chess' && !state?.targets.has(sq)) {
      const m = w.hit(x, y, [...men.values()])?.object;
      const on = m && [...men].find(([, q]) => q === m)?.[0];
      if (on !== undefined && on !== null && on !== sq && (state.targets.has(on) || !state.board[sq] || !state.mine(sq))) return tap(on);
    }
    if (sq >= 0) tap(sq);
  });
  let shield = null;
  if (four) {
    shield = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ visible: false }));
    shield.position.set(0, 3, 0.2);
    scene.add(shield);
  }

  root.classList.add('d3');
  if (hall) root.classList.add('live');
  return {
    end,
    mood: (name) => hall?.mood(name),
    // s: { board, last, check, sel: [], targets: Set, movable: Set, flip, won, mine(sq), turn }
    show(s) {
      if (hall) {
        if (cast) hall.set(s.rival.girl);
        hall.state(s.rival.turn, s.rival.end);
      }
      const old = state;
      state = { ...s };
      sync(s, !old);
      if (goal !== (s.flip ? 1 : 0)) {
        if (intro === 0) turn = s.flip ? 1 : 0; // birinchi ochilishda aylanmaydi
        goal = s.flip ? 1 : 0;
      }
      marks.clear();
      if (!four) {
        if (!s.won) for (const sq of s.last || []) mark('last', sq);
        if (s.check >= 0) mark('check', s.check);
        for (const sq of s.sel) mark('sel', sq);
        for (const sq of s.targets) mark(s.board[sq] ? 'ring' : 'dot', sq);
        for (const sq of s.movable) mark('can', sq);
      } else if (s.targets.size) {
        for (const c of s.targets) {
          const m = hint.clone();
          m.position.x = c - 3;
          m.material = MARK.can[1];
          marks.add(m);
        }
      }
      up = !four && kind !== 'gomoku' && s.sel.length ? men.get(s.sel[0]) || null : null;
      wake();
    },
  };
}
