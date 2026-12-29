// Sahnalarga muhit beradigan umumiy qismlar: yog'du, chiroq nuri, uchqun, salyut, havodagi zarralar va girih naqshi.
// Hammasi yengil: bitta rasm, bitta chizish buyrug'i bilan o'nlab zarra.
import { picture, still } from './hajm.js';

const memo = new WeakMap();
export function soft(T) {
  if (!memo.has(T)) memo.set(T, picture(T, 64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }));
  return memo.get(T);
}
const shine = (T, color, opacity, more) => new T.MeshBasicMaterial({ color, map: soft(T), transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, ...more });

// Yog'du: flat bo'lsa yerda yotadi, bo'lmasa doim kameraga qaraydi.
export function halo(w, color, size, at, opacity = 0.7, flat = false) {
  const { T } = w;
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), shine(T, color, opacity));
  m.position.set(...at);
  if (Array.isArray(size)) m.scale.set(...size, 1);
  else m.scale.setScalar(size);
  (w.extra ||= []).push(m);
  if (flat) m.rotation.x = -Math.PI / 2;
  else m.onBeforeRender = () => {
    m.quaternion.copy(w.camera.quaternion);
    m.updateMatrixWorld();
  };
  return m;
}
// Chiroqdan tushayotgan nur ustuni.
export function beam(w, color, from, to, wide, opacity = 0.16) {
  const { T } = w;
  const [a, b] = [new T.Vector3(...from), new T.Vector3(...to)];
  const long = a.distanceTo(b);
  const fade = picture(T, 4, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, '#000');
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 128);
  });
  const m = new T.Mesh(new T.CylinderGeometry(wide * 0.12, wide, long, 28, 1, true).translate(0, -long / 2, 0), new T.MeshBasicMaterial({ color, map: fade, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  (w.extra ||= []).push(m);
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), b.sub(a).normalize());
  return m;
}

function pool(w, shape, look, n) {
  const m = new w.T.InstancedMesh(shape, look, n);
  m.frustumCulled = false;
  m.count = 0;
  w.scene.add(m);
  return m;
}
// Uchqun (glow) yoki qog'oz salyut. emit(joy, { n, colors, power, up, life }) va har kadrda step(now).
export function sparks(w, { max = 90, size = 0.3, glow = true, fall = 9 } = {}) {
  const { T } = w;
  const m = pool(w, new T.PlaneGeometry(size, glow ? size : size * 0.55), glow ? shine(T, '#fff', 1) : new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false, fog: false }), max);
  m.setColorAt(0, new T.Color('#fff'));
  const spot = new T.Object3D();
  const list = [];
  let last = 0;
  return {
    emit([x, y, z], { n = 14, colors = ['#ffd76a'], power = 4, up = 3, life = 0.7, wide = 0 } = {}) {
      if (still) return;
      for (let k = 0; k < n; k++) {
        if (list.length >= max) list.shift();
        const a = Math.random() * 6.283;
        const p = power * (0.35 + Math.random() * 0.65);
        list.push({ x: x + (Math.random() - 0.5) * wide, y, z, vx: Math.cos(a) * p, vz: Math.sin(a) * p, vy: up * (0.4 + Math.random() * 0.8), t: 0, life: life * (0.6 + Math.random() * 0.6), color: new T.Color(colors[k % colors.length]), s: Math.random() * 6 });
      }
    },
    step(now) {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      for (let k = list.length - 1; k >= 0; k--) {
        const q = list[k];
        q.t += dt;
        if (q.t > q.life) {
          list.splice(k, 1);
          continue;
        }
        q.vy -= fall * dt;
        const drag = 1 - (glow ? 1.6 : 1.1) * dt;
        [q.vx, q.vz] = [q.vx * drag, q.vz * drag];
        if (!glow) q.vy = Math.max(q.vy, -2.2);
        [q.x, q.y, q.z] = [q.x + q.vx * dt, Math.max(0.03, q.y + q.vy * dt), q.z + q.vz * dt];
      }
      list.forEach((q, k) => {
        spot.position.set(q.x, q.y, q.z);
        if (glow) spot.quaternion.copy(w.camera.quaternion);
        else spot.rotation.set(q.s + q.t * 7, q.s * 2 + q.t * 5, q.t * 3);
        spot.scale.setScalar(glow ? 1.15 - q.t / q.life : Math.min(1, (1 - q.t / q.life) * 4));
        spot.updateMatrix();
        m.setMatrixAt(k, spot.matrix);
        m.setColorAt(k, q.color);
      });
      m.count = list.length;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      return list.length;
    },
  };
}
// Havoda suzib yurgan yorug' zarralar. box: [x, y, z] yarim o'lchamlar.
export function motes(w, n, [bx, by, bz], color, size = 0.12, opacity = 0.6, at = [0, 0, 0]) {
  const { T } = w;
  const m = pool(w, new T.PlaneGeometry(size, size), shine(T, color, opacity), n);
  const spot = new T.Object3D();
  const list = Array.from({ length: n }, (_, k) => [Math.sin(k * 12.9) * bx, (k * 0.618) % 1, Math.sin(k * 78.2) * bz, 0.4 + ((k * 37) % 10) / 9]);
  m.count = n;
  (w.extra ||= []).push(m);
  return (now) => {
    if (!m.visible) return;
    const t = still ? 0 : now / 1000;
    list.forEach(([x, y, z, s], k) => {
      spot.position.set(at[0] + x + Math.sin(t * 0.3 * s + k) * 0.5, at[1] + ((y + t * 0.025 * s) % 1) * by, at[2] + z + Math.cos(t * 0.25 * s + k) * 0.5);
      spot.quaternion.copy(w.camera.quaternion);
      spot.scale.setScalar(s * (0.7 + Math.sin(t * 1.4 * s + k * 2) * 0.3));
      spot.updateMatrix();
      m.setMatrixAt(k, spot.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
}

// Girih: sakkiz burchakli yulduzlar to'ri.
export function girih(c, size, cell, color, wide = 2) {
  c.strokeStyle = color;
  c.lineWidth = wide;
  c.lineJoin = 'round';
  const poly = (x, y, r, turn, n = 4) => {
    c.beginPath();
    for (let k = 0; k < n; k++) c.lineTo(x + Math.cos(turn + (k * 6.2832) / n) * r, y + Math.sin(turn + (k * 6.2832) / n) * r);
    c.closePath();
    c.stroke();
  };
  for (let y = 0; y <= size + cell; y += cell) for (let x = 0; x <= size + cell; x += cell) {
    poly(x, y, cell * 0.42, 0);
    poly(x, y, cell * 0.42, Math.PI / 4);
    poly(x, y, cell * 0.17, Math.PI / 8, 8);
    poly(x + cell / 2, y + cell / 2, cell * 0.2, 0);
    for (const [a, b] of [[1, 0], [0, 1]]) {
      c.beginPath();
      c.moveTo(x + a * cell * 0.42, y + b * cell * 0.42);
      c.lineTo(x + a * cell * 0.58, y + b * cell * 0.58);
      c.stroke();
    }
  }
}
// Stol yoki pol: o'rtasi yorug', chetlari qorong'i, ustida naqsh. Yorug'lik hisoblanmaydi, shuning uchun tez.
export function floor(w, size, y, [mid, far], line, cells = 12) {
  const { T } = w;
  const t = picture(T, 1024, 1024, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, s * 0.06, s / 2, s / 2, s * 0.5);
    g.addColorStop(0, mid);
    g.addColorStop(1, far);
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    girih(c, s, s / cells, line, 2.4);
    const v = c.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s * 0.5);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, far);
    c.fillStyle = v;
    c.fillRect(0, 0, s, s);
  });
  const m = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, toneMapped: false, fog: false }));
  m.position.y = y;
  w.scene.add(m);
  w.scene.background = new T.Color(far);
  return m;
}
// Narsa ostidagi yumshoq soya (chizilgan).
export function shade(w, a, b, y, opacity = 0.75) {
  const { T } = w;
  const t = picture(T, 128, 128, (c) => {
    c.shadowColor = '#000';
    c.shadowBlur = 22;
    c.fillStyle = '#000';
    c.fillRect(26, 26, 76, 76);
  });
  const m = new T.Mesh(new T.PlaneGeometry(a * 1.68, b * 1.68).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, opacity, depthWrite: false }));
  m.position.y = y;
  w.scene.add(m);
  return m;
}
