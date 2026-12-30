// Penalti stadioni: maysa, tribunadagi muxlislar, darvoza, tepuvchi va darvozabon.
// Hisob bu yerda yo'q: server aytgan zarba (joyi, kuchi, burilishi) chiziladi.
import { mesh, paint, person, picture, stride, ease, still } from './hajm.js';
import { human, reach, jog, idle, fanShapes, loaded } from './odam.js';
import { crowd, seatRows, many } from './sahna2.js';
import { tiles, glowing } from './sahna.js';
import { halo, sparks, soft } from './muhit.js';

const SPOT = [0, 0.13, 8.4];
const WEAR = ['#1f5fd0', '#eef1f5', '#1d2333', '#c9352f', '#2b2f3a', '#dfe3ea', '#2b79e0', '#5b6472', '#20365f', '#d9a835'];
const [ROWS, FAR, WIDE] = [5, 3, 27]; // haqiqiy gavdali qatorlar, rasmga olingan qatorlar, bir qatordagi odam
const STEP = [0.66, 0.72, -0.95];
const FIRST = [-8.7, 1.85, -6.3];

// O'rilgan maysa: och va to'q yo'laklar, minglab mayda barg.
const lawn = (T) => tiles(T, 1024, 1024, (c) => {
  for (const [k, tone] of ['#3d7a35', '#2f6829'].entries()) {
    c.fillStyle = tone;
    c.fillRect(0, k * 512, 1024, 512);
  }
  const blades = ['#5a9a48', '#4b8b3e', '#27581f', '#1f4d1b', '#6fa755', '#356f2c'];
  c.lineWidth = 1.6;
  for (let k = 0; k < 15000; k++) {
    const [x, y] = [Math.random() * 1024, Math.random() * 1024];
    c.globalAlpha = 0.16 + Math.random() * 0.3;
    c.strokeStyle = blades[(k * 7) % 6];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (Math.random() - 0.5) * 5, y - 4 - Math.random() * 8);
    c.stroke();
  }
  c.globalAlpha = 1;
}, [6, 6.8]);
// Haqiqiy to'p naqshi: 12 ta qora beshburchak, oralarida choklar.
const leather = (T) => picture(T, 512, 256, (c, w, h) => {
  const g = (1 + Math.sqrt(5)) / 2;
  const unit = (v) => v.map((q) => q / Math.hypot(...v));
  const five = [];
  for (const a of [-1, 1]) for (const b of [-g, g]) five.push(unit([0, a, b]), unit([a, b, 0]), unit([b, 0, a]));
  const six = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    for (const d of [-1, 1]) six.push(unit([a, b, d]));
    six.push(unit([0, a / g, b * g]), unit([a / g, b * g, 0]), unit([a * g, 0, b / g]));
  }
  const img = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [u, v] = [(x / w) * Math.PI * 2, (y / h) * Math.PI];
    const n = [-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v)];
    let [one, two, black] = [-1, -1, false];
    const seek = (list, dark, more) => {
      for (const q of list) {
        const d = n[0] * q[0] + n[1] * q[1] + n[2] * q[2] + more;
        if (d > one) [two, one, black] = [one, d, dark];
        else if (d > two) two = d;
      }
    };
    seek(five, true, 0);
    seek(six, false, 0.018);
    const seam = one - two < 0.013;
    const tone = black ? (seam ? 60 : 26) : seam ? 150 : 246;
    img.data.set([tone, tone, tone + (black ? 6 : 0), 255], (y * w + x) * 4);
  }
  c.putImageData(img, 0, 0);
});
export const flagArt = (T) => picture(T, 300, 160, (c) => {
  [['#1eb5e6', 0, 50], ['#ce1126', 50, 4], ['#ffffff', 54, 52], ['#ce1126', 106, 4], ['#12a04b', 110, 50]].forEach(([color, y, h]) => {
    c.fillStyle = color;
    c.fillRect(0, y, 300, h);
  });
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(38, 25, 17, 0, 7);
  c.fill();
  c.fillStyle = '#1eb5e6';
  c.beginPath();
  c.arc(45, 25, 17, 0, 7);
  c.fill();
  c.fillStyle = '#fff';
  c.font = '12px sans-serif';
  c.textAlign = 'center';
  [5, 4, 3].forEach((n, row) => {
    for (let k = 0; k < n; k++) c.fillText('★', 118 - k * 14, 15 + (2 - row) * 0 + row * 14);
  });
});

// Muxlislar: tinch turganda chapak chaladi, golda qo'lini ko'tarib sakraydi. Orqa qatorlar shu gavdalarning rasmi.
export function cast(w, sharp = 1) {
  const { T, out } = w;
  const shapes = fanShapes(T); // [qo'l ko'targan, chapak] x [yigit, qiz]
  const color = new T.Color();
  const size = 0.95;
  const base = (q) => paint(T, q, 0.85, { vertexColors: true });
  const group = (root, seats, tint) => [0, 1].map((clap) => [0, 1].map((girl) => {
    const mine = seats.filter((s) => s.girl === girl);
    return { mine, pair: shapes[girl * 2 + clap].map((shape, q) => {
      const m = many(T, root, shape, base(tint), Math.max(1, mine.length), false);
      m.receiveShadow = false;
      if (!q) mine.forEach((s, n) => m.setColorAt(n, color.set(WEAR[s.wear])));
      return m;
    }) };
  }));
  const seat = ([x, y, z], k) => ({ x: x + (((k * 37) % 11) - 5) * 0.012, y: y + 0.7 - 1.75 * size - ((k * 29) % 7) * 0.012, z, k, girl: (k * 13 + (k >> 2)) % 5 < 2 ? 1 : 0, wear: (k * 7 + (k >> 3) * 3) % 10, turn: (((k * 13) % 7) - 3) * 0.09, keen: (k * 11) % 10 });
  const put = (all, now, joy) => all.forEach((kinds, clap) => kinds.forEach(({ mine, pair }) => {
    // Golda deyarli hamma qo'lini ko'taradi, bir nechtasi chapak chaladi.
    const list = mine.filter((s) => (joy && s.keen > 1 ? 0 : 1) === clap).map((s) => {
      const hop = still ? 0 : joy ? Math.max(0, Math.sin(now / (105 + s.keen * 4) + s.k * 1.9)) * 0.34 * joy : Math.sin(now / 420 + s.k * 1.3) * 0.012;
      return [s.x + (still ? 0 : Math.sin(now / (joy ? 170 : 900) + s.k) * (joy ? 0.03 : 0.018)), s.y + hop, s.z, size * (s.girl ? 0.96 : 1), size * (s.girl ? 0.96 : 1), s.turn];
    });
    // Ko'ylak rangi odam bilan birga qolsin: joyi almashsa, rangi ham qayta beriladi.
    pair.forEach((m) => m.put(list));
    const key = `${clap}${Boolean(joy)}`;
    if (pair[0].key === key) return;
    pair[0].key = key;
    mine.filter((s) => (joy && s.keen > 1 ? 0 : 1) === clap).forEach((s, n) => pair[0].setColorAt(n, color.set(WEAR[s.wear])));
    if (pair[0].instanceColor) pair[0].instanceColor.needsUpdate = true;
  }));
  // O'sha odamlar bir marta suratga olinadi: tinch va xursand holati. Uzoqdagi qatorlar shu rasmdan.
  const studio = new T.Scene();
  studio.add(new T.HemisphereLight('#eef3ff', '#55506a', 2.2));
  const key = new T.DirectionalLight('#ffffff', 1.6);
  key.position.set(-3, 6, 8);
  studio.add(key);
  const line = Array.from({ length: 16 }, (_, k) => seat([(k - 7.5) * STEP[0], 1.75 * size - 0.7, 0], k * 3 + 5));
  const posed = group(studio, line, '#ffffff');
  const [SW, SH] = [1024 * sharp, 220 * sharp];
  const eye = new T.PerspectiveCamera(2, SW / SH, 10, 400);
  const tall = (16 * STEP[0] * SH) / SW;
  eye.position.set(0, tall / 2 - 0.02, tall / 2 / Math.tan(Math.PI / 180));
  eye.updateMatrixWorld();
  const shots = [0, 1].map((joy) => {
    put(posed, 300, joy);
    out.setPixelRatio(1);
    out.setSize(SW, SH, false);
    out.render(studio, eye);
    const t = tiles(T, SW, SH, (c) => c.drawImage(out.domElement, 0, 0), [2, 1]);
    return t;
  });
  return { group, seat, put, shots, tall, size };
}
function supporters(w) {
  const { T, scene } = w;
  const { group, seat, put, shots, tall, size } = cast(w);
  const near = seatRows(ROWS, WIDE, [FIRST[0], STEP[0]], [FIRST[1], STEP[1]], [FIRST[2], STEP[2]]).map(seat);
  const sets = group(scene, near, '#dfe4ee');
  const back = Array.from({ length: FAR }, (_, r) => {
    const n = ROWS + r;
    const looks = shots.map((t, q) => {
      const own = t.clone();
      own.offset.x = r * 0.31 + q * 0;
      own.needsUpdate = true;
      return own;
    });
    const look = new T.MeshBasicMaterial({ map: looks[0], color: ['#aab2c6', '#9aa3ba', '#8a94ae'][r], alphaTest: 0.5 });
    const m = mesh(T, new T.PlaneGeometry(32 * STEP[0], tall), look, [0, 0, FIRST[2] + n * STEP[2]], false);
    m.receiveShadow = false;
    m.high = FIRST[1] + n * STEP[1] + 0.7 - 1.75 * size + tall / 2;
    m.looks = looks;
    scene.add(m);
    return m;
  });
  return (now, joy) => {
    put(sets, now, joy);
    back.forEach((m, k) => {
      m.material.map = m.looks[joy ? 1 : 0];
      m.position.y = m.high + (still ? 0 : joy ? Math.abs(Math.sin(now / 130 + k * 1.3)) * 0.2 * joy : 0);
    });
  };
}

export function pitch(w) {
  const { T, scene, camera } = w;
  scene.background = new T.Color('#0a0e1c');
  scene.add(mesh(T, new T.PlaneGeometry(30, 34).rotateX(-Math.PI / 2), paint(T, '#ffffff', 0.96, { map: lawn(T), envMapIntensity: 0.35 }), [0, 0, 6], false));
  const chalk = paint(T, '#eef3ea', 0.95);
  const line = (x, z, a, b) => scene.add(mesh(T, new T.PlaneGeometry(a, b).rotateX(-Math.PI / 2), chalk, [x, 0.006, z], false));
  line(0, 0, 30, 0.12);
  line(0, 4.6, 11, 0.12);
  for (const k of [-1, 1]) line(k * 5.45, 2.3, 0.12, 4.6);
  scene.add(mesh(T, new T.CircleGeometry(0.13, 20).rotateX(-Math.PI / 2), chalk, [0, 0.007, SPOT[2]], false));
  // Yeyilgan joylar: darvoza og'zi va penalti nuqtasi atrofi.
  for (const [x, z, a, b, o] of [[0, 0.5, 4.6, 1.5, 0.55], [-0.5, SPOT[2] + 0.35, 1.7, 1.1, 0.4], [1.7, 0.8, 1.7, 0.9, 0.35], [-2, 0.7, 1.9, 0.8, 0.3]]) {
    const m = new T.Mesh(new T.PlaneGeometry(a, b).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: soft(T), color: '#7b6a3c', transparent: true, opacity: o, depthWrite: false }));
    m.position.set(x, 0.004, z);
    scene.add(m);
  }
  // Tribuna: beton zinalar, tom va undagi chiroqlar qatori
  const [lastY, lastZ] = [FIRST[1] + (ROWS + FAR) * STEP[1], FIRST[2] + (ROWS + FAR) * STEP[2]];
  for (let r = 0; r < ROWS + FAR; r++) scene.add(mesh(T, new T.BoxGeometry(26, 1.5, 1), new T.MeshBasicMaterial({ color: r % 2 ? '#1b2233' : '#232b40' }), [0, FIRST[1] + 0.7 - 1.66 - 0.75 + r * STEP[1], FIRST[2] + r * STEP[2]], false));
  scene.add(mesh(T, new T.PlaneGeometry(30, 5), new T.MeshBasicMaterial({ color: '#0d1220' }), [0, lastY + 0.4, lastZ - 0.4], false));
  scene.add(mesh(T, new T.BoxGeometry(30, 0.5, 4.5), new T.MeshBasicMaterial({ color: '#151b2c' }), [0, lastY + 1.75, lastZ + 1.4], false));
  for (let k = 0; k < 9; k++) {
    const x = (k - 4) * 1.55;
    scene.add(mesh(T, new T.BoxGeometry(0.95, 0.3, 0.12), glowing(T, '#f4f8ff', { fog: false }), [x, lastY + 1.42, lastZ + 3.7], false));
    if (k % 2 === 0) scene.add(halo(w, '#c8dcff', 3.4, [x, lastY + 1.42, lastZ + 3.9], 0.55));
  }
  scene.add(halo(w, '#fff8dc', [7, 6], [0, 0.012, SPOT[2] - 0.5], 0.09, true));
  const paper = sparks(w, { max: 170, size: 0.17, glow: false, fall: 5 });
  const flash = Array.from({ length: 7 }, () => halo(w, '#ffffff', 1.1, [0, -9, 0], 0));
  scene.add(...flash);
  const tails = Array.from({ length: 9 }, (_, k) => halo(w, '#ffffff', 0.16 + k * 0.03, [0, -9, 0], 0.04 + k * 0.025));
  scene.add(...tails);
  const past = [];
  // Muxlislar telefoni chaqnaydi, to'p ortidan iz qoladi, golda salyut.
  const party = (now, moving, goal) => {
    if (still) return;
    flash.forEach((m, k) => {
      const beat = (now / 900 + k * 0.37) % 1;
      if (beat < 0.04) {
        const row = (k * 3 + Math.floor(now / 900)) % 8;
        m.position.set(Math.sin(now * 0.7 + k * 9) * 7, FIRST[1] + row * STEP[1], FIRST[2] + 0.5 + row * STEP[2]);
      }
      m.material.opacity = beat < 0.16 ? 1 - beat / 0.16 : 0;
    });
    if (moving) past.push(ball.position.clone());
    else past.length = 0;
    if (past.length > 9) past.shift();
    tails.forEach((m, k) => m.position.copy(past[k] || m.position.set(0, -9, 0)));
    if (goal && !party.done) {
      party.done = true;
      for (const x of [-4.4, 4.4]) paper.emit([x, 0.4, 0.6], { n: 80, colors: ['#1eb5e6', '#ffffff', '#12a04b', '#ffd23f'], power: 4.2, up: 12, life: 3 });
    }
    if (!goal) party.done = false;
    paper.step(now);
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
  const real = loaded();
  w.real = real;
  const cheer = real ? supporters(w) : crowd(T, scene, seatRows(ROWS + FAR, 22, [-8.7, 0.83], [FIRST[1], STEP[1]], [FIRST[2], STEP[2]]), 0.8);
  // Bayroqlar
  const cloth = flagArt(T);
  const flags = [[-3.35, 1, 1], [3.5, 3, 1.15], [-0.6, 5, 1.1]].map(([x, row, s], k) => {
    const g = new T.Group();
    const shape = new T.PlaneGeometry(1.5, 0.8, 10, 3).translate(0.75, 0, 0);
    const m = mesh(T, shape, new T.MeshBasicMaterial({ map: cloth, color: '#e4e8f0', side: T.DoubleSide }), [0, 0.75, 0], false);
    g.add(m, mesh(T, new T.CylinderGeometry(0.018, 0.018, 1.9, 6), paint(T, '#d8dbe2', 0.5), [0, 0.2, 0], false));
    g.position.set(x, FIRST[1] + row * STEP[1] + 0.75, FIRST[2] + row * STEP[2] + 0.35);
    g.scale.setScalar(s);
    scene.add(g);
    return { g, shape, flat: Float32Array.from(shape.attributes.position.array), k };
  });
  // Elektron reklama taxtasi: yozuv suriladi, golda "GOOOL!" yonadi.
  const board = (list, back2, ink) => tiles(T, 1024, 64, (c) => {
    c.fillStyle = back2;
    c.fillRect(0, 0, 1024, 64);
    c.font = '900 36px Nunito, sans-serif';
    c.textAlign = 'center';
    list.forEach((text, k) => {
      c.fillStyle = ink[k % ink.length];
      c.fillText(text, ((k + 0.5) * 1024) / list.length, 46);
    });
    c.fillStyle = 'rgba(0,0,0,.22)';
    for (let y = 0; y < 64; y += 4) c.fillRect(0, y, 1024, 1.4);
  }, [2, 1]);
  const ads = [board(['OLGʻA!', 'PENALTI', 'OLGʻA!', 'BIRGA OʻYNA'], '#0c1b45', ['#ffffff', '#5fd0ff']), board(['GOOOL!', 'GOOOL!', 'GOOOL!', 'GOOOL!'], '#0b5b2f', ['#ffe45c', '#ffffff'])];
  const screen = new T.MeshBasicMaterial({ map: ads[0], toneMapped: false });
  scene.add(mesh(T, new T.BoxGeometry(24, 0.92, 0.12), screen, [0, 0.46, -4.7], false));
  // Tribunadan chiqadigan baqiriqlar
  const cry = ['GOOOL!', 'GOL!', 'GO-O-OL!'].map((text, n) => picture(T, 256, 96, (c) => {
    c.font = `900 ${n === 2 ? 50 : 60}px Nunito, sans-serif`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.lineWidth = 14;
    c.strokeStyle = '#101a38';
    c.strokeText(text, 128, 68);
    c.fillStyle = ['#ffe45c', '#ffffff', '#8fe6ff'][n];
    c.fillText(text, 128, 68);
  }));
  const cries = Array.from({ length: 8 }, (_, k) => {
    const m = new T.Mesh(new T.PlaneGeometry(1.75, 0.66), new T.MeshBasicMaterial({ map: cry[k % 3], transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    m.renderOrder = 5;
    m.visible = false;
    m.home = [[-3.6, 2.2], [2.9, 3.1], [-1.1, 3.9], [3.9, 5], [-4, 4.7], [0.9, 5.4], [-2.2, 6.1], [1.6, 2.4]][k];
    scene.add(m);
    return m;
  });
  const stand = (now, joy, since) => {
    cheer(now, joy);
    const t = still ? 0 : now / 1000;
    for (const { g, shape, flat, k } of flags) {
      g.rotation.z = Math.sin(t * (joy ? 5 : 1.3) + k * 2) * (joy ? 0.42 : 0.12);
      const p = shape.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = flat[i * 3];
        p.setZ(i, Math.sin(x * 4 - t * (joy ? 13 : 6) + k) * 0.13 * x);
        p.setY(i, flat[i * 3 + 1] + Math.sin(x * 3 - t * (joy ? 10 : 5) + k) * 0.05 * x);
      }
      p.needsUpdate = true;
    }
    screen.map = ads[joy && Math.floor(now / 160) % 5 ? 1 : 0];
    ads[0].offset.x = still ? 0 : (now / 26000) % 1;
    cries.forEach((m, k) => {
      const q = (since - 0.12 - k * 0.13) / 1.5;
      m.visible = joy > 0 && q > 0 && q < 1;
      if (!m.visible) return;
      const row = m.home[1];
      m.position.set(m.home[0], row + 0.5 + q * 0.9, FIRST[2] + ((row - FIRST[1]) / STEP[1]) * STEP[2] + 0.6);
      m.quaternion.copy(camera.quaternion);
      m.scale.setScalar(Math.min(1, q * 9) * (1 + Math.sin(q * 20) * 0.05));
      m.material.opacity = Math.min(1, (1 - q) * 3);
    });
  };

  const ball = mesh(T, new T.SphereGeometry(0.2, 26, 18), paint(T, '#fff', 0.38, { map: leather(T) }), SPOT);
  ball.scale.setScalar(real ? 0.86 : 1.12);
  scene.add(ball);
  const men = {};
  const man = (role, coat, girl) => {
    const key = `${role}${coat}${girl ? 'q' : ''}`;
    men[key] ||= loaded() ? human(T, role === 'k' ? { girl, coat, top: 'uzun', number: '1', pants: '#1c2440', socks: coat, feet: 'getra', gloves: '#fff27a', shoes: '#20242f' } : { girl, coat, number: '10', pants: '#ffffff', socks: coat, feet: 'getra', shoes: '#ff5a1f', sole: '#1d1d24' }) : person(T, role === 'k' ? { coat, gloves: '#fff2a8', pants: '#20304f', hair: '#3a2417', shoes: '#ffe14d' } : { coat, pants: '#ffffff', hair: '#241a18', shoes: '#ff7a1f' });
    if (men[key].real) men[key].scale.setScalar(girl ? 1.06 : 1);
    for (const [k, m] of Object.entries(men)) if (k[0] === role) k === key ? scene.add(m) : scene.remove(m);
    return men[key];
  };
  w.sun.color.set('#f2f6ff');
  w.sun.intensity = 2.7;
  w.sun.position.set(-6, 15, 11);
  w.sun.target.position.set(0, 0, 3);
  let eye = [0.9, 2.3, 14];
  w.sized = () => {
    const wide = camera.aspect;
    camera.fov = 34;
    // Darvoza eniga sig'sin: tor ekranda uzoqroqdan qaraladi.
    const far = Math.max(4.05 / (Math.tan((camera.fov * Math.PI) / 360) * wide), 9.5);
    camera.position.set(0.9, 2.3, far);
    eye = [0.9, 2.3, far];
    camera.lookAt(0, 1.2, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    w.placed?.();
  };
  // Joylar tugmalari darvoza ustiga aynan tushsin.
  w.mouth = (x, y) => {
    const [a, b, c, d] = [w.screen(-gx, gy, 0, x, y), w.screen(gx, gy, 0, x, y), w.screen(-gx, 0, 0, x, y), w.screen(gx, 0, 0, x, y)];
    return { left: Math.max(a[0], c[0]), top: Math.max(a[1], b[1]), right: Math.min(b[0], d[0]), bottom: Math.min(c[1], d[1]) };
  };
  // Ekrandagi nuqta -> darvoza tekisligidagi joy (foizda: 100 - ustun va to'sin).
  const [near, far2] = [new T.Vector3(), new T.Vector3()];
  w.goalAt = (px, py, x, y) => {
    const [nx, ny] = [(px / x) * 2 - 1, 1 - (py / y) * 2];
    near.set(nx, ny, 0).unproject(camera);
    far2.set(nx, ny, 1).unproject(camera).sub(near);
    const k = -near.z / far2.z;
    return [((near.x + far2.x * k) / gx) * 100, ((near.y + far2.y * k) / gy) * 100];
  };
  // To'p yo'li: k 0 - nuqtada, 1 - darvoza chizig'ida. curve yon tomonga egadi.
  w.flight = ({ x, y, curve = 0, power = 50 }, k) => {
    const lift = Math.sin(k * Math.PI);
    return [SPOT[0] + ((x / 100) * gx - SPOT[0]) * k + (curve / 100) * 1.5 * lift, 0.18 + (Math.max(0.17, (y / 100) * gy) - 0.18) * k ** 0.9 + lift * (0.12 + (1 - power / 100) * 0.4), SPOT[2] * (1 - k) + 0.1 * k];
  };
  w.spot = (x, y) => w.screen(...SPOT, x, y);
  let [keeper, kicker, shot, from] = [null, null, null, 0];
  w.show = (kick, coats, play, girls = []) => {
    keeper = man('k', coats[0], girls[0]);
    kicker = man('s', coats[1], girls[1]);
    shot = play;
    CATCH = HIT + 0.6 - ((shot?.power ?? 50) / 100) * 0.27;
    w.times = { hit: HIT * 1000, end: CATCH * 1000 };
    from = performance.now();
    ball.position.set(...SPOT);
    ball.rotation.set(0, 0, 0);
    w.sized();
  };
  const aim = (z) => [((z % 3) - 1) * 2.5, z < 3 ? 1.95 : 0.55];
  const mix = (a, b, k) => a + (b - a) * k;
  const part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const HIT = 0.78; // oyoq to'pga tegadigan payt
  let CATCH = 1.2; // to'p darvozaga yetadigan payt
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
    let [dx, dy] = aim(shot.dive);
    const [tx, ty] = [(shot.x / 100) * gx, (shot.y / 100) * gy];
    if (shot.how === 'save') [dx, dy] = [tx, Math.max(0.3, ty)];
    else if (Math.hypot(tx - dx, ty - dy) < 0.75) dx *= 0.72; // yetolmadi: to'p qo'lidan o'tib ketadi
    const side = (shot.dive % 3) - 1;
    const push = ease(part(t, HIT - 0.12, HIT + 0.1));
    const fly = ease(part(t, HIT - 0.02, CATCH + 0.02));
    const arm = ease(part(t, HIT - 0.06, HIT + 0.24));
    const land = part(t, CATCH + 0.04, CATCH + 0.4) ** 1.6;
    if (!fly && !push) return;
    if (side) {
      const high = dy > 1.2;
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
      m.position.x = mix(m.position.x, shot.how === 'save' ? dx * 0.9 : 0, fly);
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
      m.position.x = mix(m.position.x, shot.how === 'save' ? dx * 0.9 : 0, fly);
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
      const [bx, by] = [(shot.x / 100) * gx, Math.max(0.17, (shot.y / 100) * gy)];
      const k = part(t, HIT, CATCH);
      const after = Math.max(0, t - CATCH);
      if (t >= HIT) {
        ball.position.set(...w.flight(shot, k));
        ball.rotation.x = -(t - HIT) * 19;
        ball.rotation.y = -(t - HIT) * (shot.curve || 0) * 0.14;
      } else ball.position.set(SPOT[0], SPOT[1] + 0.05, SPOT[2]);
      if (after && how === 'miss' && shot.post) {
        // Ustun yoki to'sindan qaytadi
        const q = Math.min(1.3, after);
        ball.position.set(bx - Math.sign(bx) * (shot.y > 95 ? 0.2 : 1.1) * q, Math.max(0.17, by + q * 0.6 - q * q * 4.2) + (q > 0.75 ? Math.abs(Math.sin((q - 0.75) * 6)) * 0.25 : 0), 0.25 + q * 4.2);
      } else if (after && how === 'miss') {
        const [a, b] = [w.flight(shot, 0.96), w.flight(shot, 1)];
        const v = b.map((q, n) => (q - a[n]) / 0.04 / (CATCH - HIT));
        ball.position.set(bx + v[0] * after, Math.max(0.17, by + v[1] * after - after * after * 3), Math.max(-5.6, 0.1 + v[2] * after));
        if (ball.position.z <= -5.5) ball.position.y = -1; // taxtaning orqasiga tushdi
      }
      if (after && how === 'save') {
        if ((shot.power ?? 50) < 62) {
          // Qo'lida qoladi
          keeper.updateMatrixWorld(true);
          keeper.hands.forEach((h, i) => h.localToWorld(palm[i].set(0, -0.12, 0.05)));
          palm[0].add(palm[1]).multiplyScalar(0.5);
          ball.position.lerp(palm[0], ease(part(after, 0, 0.12)));
          ball.position.y = Math.max(0.22, ball.position.y);
        } else {
          // Kuchli zarbani qaytaradi
          const q = Math.min(1, after / 0.9);
          ball.position.set(bx + (Math.sign(bx) || 1) * q * 2.4, Math.max(0.17, by * (1 - q) + Math.abs(Math.sin(q * 6)) * 0.5 * (1 - q)), 0.3 + q * 3.2);
        }
      }
      if (after && how === 'goal') {
        const q = Math.min(1, after / 0.12);
        const fall = Math.max(0, after - 0.12);
        ball.position.set(bx, Math.max(0.17, by - fall * fall * 6), 0.1 - 1.45 * q + Math.min(0.4, fall * 0.5));
        jump = Math.min(1, after * 5);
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
        camera.position.set(cx + (1.5 + bx * 0.1) * z, cy - 0.15 * z, cz * (1 - 0.17 * z));
        // Goldan keyin kamera tribunaga ko'tariladi: muxlislar sakrab baqiradi.
        const up = how === 'goal' ? ease(part(t, CATCH + 0.5, CATCH + 1.35)) : 0;
        camera.position.y += up * 0.7;
        camera.position.z -= up * cz * 0.4;
        camera.lookAt(bx * 0.22 * z * (1 - up), 1.2 + up * 1.95, -up * 4);
      }
    }
    stand(now, jump, t - CATCH);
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
      const [bx, by] = [(shot.x / 100) * gx, Math.max(0.17, (shot.y / 100) * gy)];
      const high = by;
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
    stand(now, jump, t - 0.62);
  };
}
