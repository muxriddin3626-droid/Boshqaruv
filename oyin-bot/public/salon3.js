// Makiyaj saloni sahnasi (3D): mijozning haqiqiyga o'xshash boshi, unga surtilgan makiyaj, qo'li, ko'zgu oldidagi chiroqlar.
// Yuzi: yuz3.js, soch va bezaklar: soch3.js.
import { mesh, paint, picture, ease } from './hajm.js';
import { hairdo, earring, ornament, sheet, dice, curve } from './soch3.js';
import { SHADOWS, LIPS, CHEEKS, NAILS, hairColors } from './yuzcha.js';
import { face3, headData, yuz, blur, clamp, mix, soft, CLIENTS } from './yuz3.js';

export { face3 };

// w - hajm.js dagi sahna.
export function bust(T, w, { size = 2048 } = {}) {
  const { info, parts } = headData();
  const src = parts.bosh;
  const { scene, camera, sun } = w;
  const [, ey, ez, er] = info.eye;
  const visage = yuz(T, size);
  const { head, flesh, handSkin, paintSkin, make_up, inside, eyes, iris, lashes } = visage;
  const { front } = head;

  // ---------- Sahna ----------
  const client = new T.Group(); // butun gavda
  const top = new T.Group(); // bosh bilan birga qimirlaydigan narsalar
  const PIVOT = [0, -1.15, 0.2];
  top.position.set(...PIVOT);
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
    visage.lash = [next[1], 1];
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
      visage.lash = [look[1], 1];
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
    } else if (act.key === 'lash') visage.lash = [look[1], clamp(t)];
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
