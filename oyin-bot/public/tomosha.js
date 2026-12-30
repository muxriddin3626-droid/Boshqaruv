// Poyga atrofidagi jonli narsalar: tribuna va yo'l bo'yidagi muxlislar, bayroqlar, vertolyot, havo sharlari, qor va chang, salyut.
// Muxlislar haqiqiy gavdalarning suratidan: yuzlab odam bir nechta chizish buyrug'iga sig'adi.
import { mesh, paint, picture, weld, still } from './hajm.js';
import { people } from './odam.js';
import { cast, flagArt } from './stadion.js';
import { halo, sparks, beam, soft } from './muhit.js';

const ROWS = 5;
const LONG = 21.12; // bitta tribuna uzunligi
// Joyga qarab: muxlislar rangi, tribuna rangi, havodagi zarra [soni, rangi, kattaligi, pastga, yonga]
const AIR = [
  { fans: '#b9c0dc', seat: '#20273d', specks: null },
  { fans: '#f3e6d2', seat: '#a08a6c', specks: [60, '#f6dcae', 0.17, 0.15, 2.6] },
  { fans: '#ffffff', seat: '#8b9bb0', specks: [130, '#ffffff', 0.17, 1.5, 0.7] },
];

export function trackside(w, many, put) {
  const { T, scene, camera } = w;
  // ---------- Muxlislar ----------
  const seatLook = new T.MeshBasicMaterial();
  const steps = Array.from({ length: ROWS }, (_, r) => [new T.BoxGeometry(0.95, 1 + r * 0.6, LONG + 1), [r * 0.95, (1 + r * 0.6) / 2 - 0.1, 0]]);
  const frames = many(weld(T, [...steps, [new T.BoxGeometry(0.2, 7.6, LONG + 1), [ROWS * 0.95, 3.8, 0]], [new T.BoxGeometry(4.6, 0.25, LONG + 1.6), [ROWS * 0.95 - 2, 7.7, 0], [0, 0, 0.1]]]), seatLook, 8, false);
  // Tribuna oldidagi yozuvli taxta
  const ad = picture(T, 1024, 64, (c) => {
    c.fillStyle = '#0c1b45';
    c.fillRect(0, 0, 1024, 64);
    c.font = '900 42px Nunito, sans-serif';
    c.textAlign = 'center';
    ['OLGʻA!', 'POYGA', 'OLGʻA!', 'TEZROQ!'].forEach((text, k) => {
      c.fillStyle = k % 2 ? '#ffe45c' : '#ffffff';
      c.fillText(text, 128 + k * 256, 48);
    });
  });
  const ads = many(new T.PlaneGeometry(LONG, 1).rotateY(-Math.PI / 2).translate(-0.6, 0.55, 0), new T.MeshBasicMaterial({ map: ad, toneMapped: false }), 8, false);
  const looks = [0, 1].map(() => new T.MeshBasicMaterial({ alphaTest: 0.5, side: T.DoubleSide }));
  let [rows, groups] = [[], []];
  people().then((ok) => {
    if (!ok) return;
    const { shots, tall } = cast(w, 2);
    w.renew(); // suratga olishda o'zgargan o'lcham darrov joyiga qaytadi
    looks.forEach((m, k) => {
      m.map = shots[k];
      m.needsUpdate = true;
    });
    const card = (long, u, part) => {
      const g = new T.PlaneGeometry(long, tall);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, u + uv.getX(k) * part);
      return g.translate(0, tall / 2, 0);
    };
    // Toq va juft qatorlar alohida sakraydi.
    rows = [0, 1].map((odd) => many(weld(T, Array.from({ length: ROWS }, (_, r) => r).filter((r) => r % 2 === odd).map((r) => [card(LONG, r * 0.155, 1).rotateY(-Math.PI / 2), [r * 0.95 - 0.1, 0.9 + r * 0.6, 0]])), looks[1 - odd], 8, false));
    groups = [[4, 0, 1], [6, 0.125, 1], [5, 0.31, 0]].map(([n, u, joy]) => many(card(n * 0.66, u, n / 32), looks[joy], 26, false));
  });
  // ---------- Bayroqlar ----------
  const cloth = new T.PlaneGeometry(2.3, 1.25, 8, 1).translate(1.15, 0, 0);
  for (let k = 0, p = cloth.attributes.position; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 3.1) * 0.16 * p.getX(k));
  const flags = many(cloth.translate(0, 4.6, 0), new T.MeshBasicMaterial({ map: flagArt(T), side: T.DoubleSide }), 24, false);
  const masts = many(new T.CylinderGeometry(0.035, 0.05, 5.3, 6).translate(0, 2.65, 0), paint(T, '#d5d9e0', 0.5), 24, false);

  // ---------- Vertolyot: poygani yuqoridan suratga oladi ----------
  const heli = new T.Group();
  const [shell, dark] = [paint(T, '#e23b3b', 0.35), paint(T, '#1b2130', 0.3)];
  const cabin = mesh(T, new T.SphereGeometry(1, 18, 12), shell, [0, 0, 0], false);
  cabin.scale.set(0.85, 0.85, 1.5);
  const glass = mesh(T, new T.SphereGeometry(0.86, 16, 10), dark, [0, 0.12, 0.62], false);
  const rotor = new T.Group();
  rotor.position.y = 1.15;
  for (const k of [0, 1]) rotor.add(mesh(T, new T.BoxGeometry(6.6, 0.04, 0.2).rotateY((k * Math.PI) / 2), dark, [0, 0, 0], false));
  const blur = new T.Mesh(new T.CircleGeometry(3.3, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#dfe6f2', transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false }));
  blur.position.y = 1.16;
  const lamp = halo(w, '#ff4040', 1.6, [0, -0.9, 0], 0.9);
  const ray = beam(w, '#dfe9ff', [0, -0.8, 0], [0, -17, 5], 3.4, 0.13);
  heli.add(cabin, glass, rotor, blur, lamp, ray, mesh(T, new T.CylinderGeometry(0.12, 0.3, 3.4, 10).rotateX(Math.PI / 2), shell, [0, 0.25, -2.7], false), mesh(T, new T.BoxGeometry(0.1, 1.2, 0.6), shell, [0, 0.75, -4.2], false), mesh(T, new T.CylinderGeometry(0.1, 0.1, 1.1, 8), dark, [0, 0.8, 0], false), ...[-0.7, 0.7].map((x) => mesh(T, new T.CapsuleGeometry(0.06, 2.4, 4, 8).rotateX(Math.PI / 2), dark, [x, -1.1, 0.1], false)));
  scene.add(heli);

  // ---------- Havo sharlari: uzoqda, osmon bilan birga suriladi ----------
  const balloons = [['#ff4d5e', '#ffd23f', -70, 58, 1], ['#1eb5e6', '#ffffff', 38, 84, 0.75], ['#8a5bff', '#ffe45c', 120, 66, 0.9]].map(([a, b, x, y, s]) => {
    const g = new T.Group();
    const skin = picture(T, 256, 8, (c) => {
      for (let k = 0; k < 12; k++) {
        c.fillStyle = k % 2 ? a : b;
        c.fillRect((k * 256) / 12, 0, 22, 8);
      }
    });
    const bag = new T.Mesh(new T.SphereGeometry(8, 24, 16), new T.MeshStandardMaterial({ map: skin, roughness: 0.8, fog: false }));
    bag.scale.y = 1.12;
    const neck = new T.Mesh(new T.CylinderGeometry(4.9, 1.3, 6, 18, 1, true), bag.material);
    neck.position.y = -9;
    const basket = new T.Mesh(new T.BoxGeometry(2, 1.6, 2), new T.MeshBasicMaterial({ color: '#7a4f2c', fog: false }));
    basket.position.y = -14.5;
    g.add(bag, neck, basket);
    g.scale.setScalar(s);
    scene.add(g);
    return { g, x, y };
  });

  // ---------- Qor va chang ----------
  const speck = many(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: soft(T), transparent: true, depthWrite: false }), 130, false);
  const dots = Array.from({ length: 130 }, (_, k) => [((k * 7.31) % 1) * 1, (k * 0.618) % 1, (k * 0.381 + 0.13) % 1]);
  const o = new T.Object3D();
  const rockets = sparks(w, { max: 150, size: 1.5, fall: 4 });
  const flash = Array.from({ length: 5 }, () => halo(w, '#ffffff', 1.3, [0, -9, 0], 0));
  scene.add(...flash);
  let [air, world, fired] = [AIR[0], 0, 0];

  return {
    list: () => [frames, ads, ...rows, ...groups, flags, masts],
    dress(k) {
      [air, world] = [AIR[k], k];
      for (const m of looks) m.color.set(air.fans);
      seatLook.color.set(air.seat);
      ray.visible = lamp.visible = k === 0;
      for (const b of balloons) b.g.visible = k !== 0;
      if (air.specks) speck.material.color.set(air.specks[1]);
    },
    stand(x, z, side, now) {
      const turn = side > 0 ? 0 : Math.PI;
      put(frames, x, 0, z, 1, turn);
      put(ads, x, 0, z, 1, turn);
      rows.forEach((m, k) => put(m, x, still ? 0 : Math.abs(Math.sin(now / 150 + k * 1.6 + z)) * 0.17, z, 1, turn));
    },
    // Panjara ortidagi bir to'p odam: kelayotgan mashinaga qarab turadi.
    fans(x, z, side, n, now) {
      const m = groups[n % 3];
      if (m) put(m, x, still ? 0 : Math.abs(Math.sin(now / (140 + (n % 5) * 14) + n)) * (n % 3 === 2 ? 0.05 : 0.2), z, 1, -side * 0.8);
    },
    flag(x, z, n, now) {
      put(masts, x, 0, z);
      put(flags, x, 0, z, 1, (still ? 0 : Math.sin(now / 260 + n) * 0.28) - 0.2);
    },
    // near - eng yaqin tribuna joyi (mashinamga nisbatan) yoki null
    step({ now, z0, sky, v, pan, near }) {
      const t = still ? 0 : now / 1000;
      heli.position.set(pan * 0.5 + Math.sin(t * 0.32) * 12 + 5, 17.5 + Math.sin(t * 0.7) * 1.4, -58 + Math.sin(t * 0.21) * 9);
      heli.rotation.set(0.12, Math.PI + 0.5 + Math.cos(t * 0.32) * 0.5, Math.cos(t * 0.32) * 0.16);
      rotor.rotation.y = t * 23;
      lamp.material.opacity = Math.sin(t * 7) > 0.2 ? 0.9 : 0;
      for (const b of balloons) {
        b.g.position.set((((b.x - sky * 0.136 + 170) % 340) + 340) % 340 - 170, b.y + Math.sin(t * 0.4 + b.x) * 2, -225);
        b.g.rotation.y = t * 0.12;
      }
      const s = air.specks;
      speck.count = s && !still ? s[0] : 0;
      for (let k = 0; k < speck.count; k++) {
        const [a, b, c] = dots[k];
        const wrap = (x, size) => ((x % size) + size) % size;
        o.position.set(pan + wrap(a * 26 + t * s[4] * (0.6 + b), 26) - 13, wrap(b * 10 - t * s[3] * (0.7 + c * 0.6), 10), 6 - wrap(c * 48 - z0 * 0.7, 48));
        const size = s[2] * (0.6 + a * 0.8);
        o.scale.set(size, size * (1 + v * 0.012), 1);
        o.quaternion.copy(camera.quaternion);
        o.updateMatrix();
        speck.setMatrixAt(k, o.matrix);
      }
      speck.instanceMatrix.needsUpdate = true;
      const seen = near !== null && near < 4 && near > -150;
      if (seen && !still && now - fired > (world ? 1500 : 620)) {
        fired = now;
        const at = [(Math.random() - 0.5) * 44, 17 + Math.random() * 15, near - 28];
        rockets.emit(at, { n: 34, colors: [['#ff4d6d', '#ffd23f'], ['#38e8ff', '#ffffff'], ['#7dff9a', '#ffe45c']][Math.floor(Math.random() * 3)], power: 11, up: 6, life: 1.3 });
      }
      rockets.step(now);
      flash.forEach((m, k) => {
        const beat = (now / 620 + k * 0.37) % 1;
        if (beat < 0.06) m.position.set((k % 2 ? 1 : -1) * (10 + k * 0.7), 2 + (k % 3) * 0.7, (near ?? 90) + Math.sin(now + k * 9) * 20);
        m.material.opacity = seen && !still && beat < 0.2 ? 1 - beat / 0.2 : 0;
      });
    },
  };
}
