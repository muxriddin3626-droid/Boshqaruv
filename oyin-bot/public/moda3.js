// Moda bellashuvi sahnasi (3D): butun bo'yli jonli model, haqiqiy matodek kiyimlar, poyabzal, bezaklar va mavzuga mos fon.
// Gavda asosi: MakeHuman (CC0). Kiyim, poyabzal, soch, bezak va rasmlarning hammasi o'zimizniki.
import { mesh, paint, picture, ease } from './hajm.js';
import { hairdo, earring, ornament, dice } from './soch3.js';
import { face3, headData, yuz, clamp, mix, soft, CLIENTS } from './yuz3.js';
import { fabrics, soles } from './mato3.js';
import { headwear, held, glasses, beads } from './bezak3.js';
import { place3, weather } from './fon3.js';
import { hairColors, COLORS } from './doll.js';

const FILE = 'moda-1.bin';
const [HIPS, BELLY, CHEST, NECK, HEAD, , ARM, FORE, HAND, , ARM2, FORE2, HAND2, LEG, SHIN, FOOT, LEG2, SHIN2, FOOT2, ETAK] = Array.from({ length: 20 }, (_, k) => k);
const TIE = [-1, HIPS, BELLY, CHEST, NECK, CHEST, 5, ARM, FORE, CHEST, 9, ARM2, FORE2, HIPS, LEG, SHIN, HIPS, LEG2, SHIN2, HIPS];
let data = null;
let ready = null;

// Fayldagi sonlar farq ko'rinishida yozilgan: shunda ikki baravar kichik bo'ladi.
async function fetchBody() {
  const raw = await fetch(FILE).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`moda ${r.status}`))));
  const long = new DataView(raw).getUint32(0, true);
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long)));
  const base = 4 + long;
  let at = 0;
  const bytes = (n) => {
    const a = new Uint8Array(raw, base + at, n);
    at += Math.ceil(n / 4) * 4;
    return a;
  };
  const wide = (n, m, k) => {
    const [lo, hi] = [bytes(n * m), bytes(n * m)];
    const out = new Float32Array(n * m);
    for (let q = 0; q < m; q++) for (let i = 0, sum = 0; i < n; i++) {
      const z = lo[q * n + i] + hi[q * n + i] * 256;
      sum += z & 1 ? -(z + 1) / 2 : z / 2;
      out[i * m + q] = sum / k;
    }
    return out;
  };
  const small = (n, m, sign) => {
    const a = bytes(n * m);
    const out = sign ? new Int8Array(n * m) : new Uint8Array(n * m);
    for (let q = 0; q < m; q++) for (let i = 0, sum = 0; i < n; i++) out[i * m + q] = sum = (sum + a[q * n + i]) & 255;
    return out;
  };
  const faces = (f) => {
    const [lo, hi] = [bytes(f * 3), bytes(f * 3)];
    const out = new Uint16Array(f * 3);
    for (let i = 0, next = 0; i < out.length; i++) {
      out[i] = next - lo[i] - hi[i] * 256;
      if (out[i] === next) next++;
    }
    return out;
  };
  const down = (pos) => {
    for (let i = 1; i < pos.length; i += 3) pos[i] -= info.low;
    return pos;
  };
  const body = {};
  for (const [name, p] of Object.entries(info.body)) {
    at = p.at;
    const part = { n: p.n, pos: wide(p.n, 3, 300), bone: small(p.n, 4), pull: small(p.n, 4) };
    if (name !== 'bosh') Object.assign(part, { tri: faces(p.f), pos: down(part.pos) });
    body[name] = part;
  }
  const item = (p) => {
    at = p.at;
    const x = { n: p.n, groups: p.g, low: p.low === undefined ? 0 : p.low - info.low, pos: down(wide(p.n, 3, 300)), nor: small(p.n, 3, true), bone: small(p.n, 4), pull: small(p.n, 4), tri: faces(p.f), uv: wide(p.n, 2, 250), ao: small(p.n, 1) };
    x.hide = p.hid.map((from, k) => new Uint8Array(raw, base + from, Math.ceil(info.body[['bosh', 'qol', 'oyoq', 'oyoq1'][k]].n / 8)));
    return x;
  };
  data = { body, wear: info.k.map(item), shoes: info.s.map(item), bones: info.bones.map(([x, y, z]) => [x, y - info.low, z]), O: [info.O[0], info.O[1] - info.low, info.O[2]] };
}
const fetched = () => (ready ||= fetchBody().catch(() => new Promise((r) => setTimeout(r, 1500)).then(fetchBody)).then(() => true, () => {
  ready = null;
  return false;
}));
export const model3 = () => Promise.all([face3(), fetched()]).then((ok) => ok.every(Boolean));

// Qo'llar holati: [yelka, tirsak, kaft] burilishlari. Chap va o'ng.
const REST = [[[0.05, 0.1, -0.03], [-0.16, 0, -0.1], [0.05, 0.3, -0.03]], [[0.05, -0.1, 0.03], [-0.16, 0, 0.1], [0.05, -0.3, 0.03]]];
const HIP = [[0.35, -0.5, 0.62], [-0.55, 0, -1.35], [0.1, 0, -0.5]];
const flip = ([a, b, c]) => [a, b, c].map(([x, y, z]) => [x, -y, -z]);
const HOLD = {
  0: REST,
  1: [[[-0.1, 0.1, 0.16], [-1.35, 0, -0.12], [0.1, 0, 0]], REST[1]],
  2: [REST[0], [[-0.3, 0, -0.14], [-1.75, 0, 0.1], [0.1, 0, 0]]],
  3: [[[-0.18, 0, 0.12], [-1.05, 0, -0.62], [0, 0, 0]], [[-0.18, 0, -0.12], [-1.05, 0, 0.62], [0, 0, 0]]],
  4: [[[-0.1, 0, 0.14], [-1.42, 0, -0.6], [0, 0, 0]], REST[1]],
  5: [REST[0], [[-0.12, 0, -0.14], [-1.2, 0, 0.1], [0, 0, 0]]],
  6: [HIP, REST[1]],
  7: REST,
};
const WAVE = [[-0.15, 0, -0.95], [-0.25, 0, -1.7], [0, 0.4, 0.1]];

export function catwalk(T, w, { size = 1024 } = {}) {
  const face = headData();
  const src = face.parts.bosh;
  const { scene, camera, sun } = w;
  const visage = yuz(T, size);
  const { head, flesh, handSkin, paintSkin, make_up, inside, eyes, iris, lashes } = visage;

  // ---------- Suyaklar ----------
  const girl = new T.Group();
  const stand = new T.Group(); // aylanadigan supa
  stand.add(girl);
  scene.add(stand);
  const spots = data.bones.map((b) => new T.Vector3(...b));
  const bones = spots.map(() => new T.Bone());
  bones.forEach((b, k) => {
    b.position.copy(spots[k]);
    if (TIE[k] >= 0) b.position.sub(spots[TIE[k]]);
    (TIE[k] < 0 ? girl : bones[TIE[k]]).add(b);
  });
  const frame = new T.Skeleton(bones, spots.map((p) => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  const skin = (g, look) => {
    const m = new T.SkinnedMesh(g, look);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    girl.add(m);
    m.bind(frame, new T.Matrix4());
    return m;
  };
  const shape = (p) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p.pos, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(p.bone), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(Float32Array.from(p.pull, (v) => v / 240), 4));
    return g;
  };
  const top = new T.Group(); // bosh bilan birga yuradigan narsalar
  top.position.set(...data.O.map((v, q) => v - data.bones[HEAD][q]));
  top.add(inside);
  bones[HEAD].add(top);

  // ---------- Yuz ----------
  const at0 = Float32Array.from(src.pos, (v, i) => v + data.O[i % 3] + data.body.bosh.pos[i]);
  const rest = new Float32Array(at0);
  const fg = shape({ ...data.body.bosh, pos: new Float32Array(at0) });
  fg.setAttribute('uv', new T.BufferAttribute(Float32Array.from(src.uv, (v) => clamp(v, 0.004, 0.996)), 2));
  fg.setIndex(new T.BufferAttribute(src.tri, 1));
  fg.computeVertexNormals();
  const faceSkin = skin(fg, flesh);
  let people = -1;
  function meet(who) {
    people = who;
    const [, , eye, form] = CLIENTS[who];
    rest.set(at0);
    for (const [key, k] of Object.entries(form)) {
      const m = src.morph[key];
      m.at.forEach((i, j) => {
        for (let q = 0; q < 3; q++) rest[i * 3 + q] += m.move[j * 3 + q] * k;
      });
    }
    paintSkin(who);
    iris(eye);
    last = '';
  }
  const mood = { shut: 0, smile: 0.2, brow: 0, turn: 0, nod: 0, tilt: 0, gx: 0, gy: 0 };
  let last = '';
  function mimic() {
    const key = [mood.shut, mood.smile, mood.brow].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const p = fg.attributes.position;
    p.array.set(rest);
    for (const [name, k] of [['yum', mood.shut], ['kul', mood.smile], ['qosh', mood.brow]]) {
      if (!k) continue;
      const m = src.morph[name];
      for (let j = 0; j < m.at.length; j++) for (let q = 0; q < 3; q++) p.array[m.at[j] * 3 + q] += m.move[j * 3 + q] * k;
    }
    p.needsUpdate = true;
    fg.computeVertexNormals();
    fg.attributes.normal.needsUpdate = true;
    lashes(mood.shut);
  }

  // ---------- Qo'l va oyoq terisi ----------
  const tights = new T.MeshStandardMaterial({ color: '#3a3448', roughness: 0.62 });
  const limb = (name, look) => {
    const p = data.body[name];
    const g = shape(p);
    g.setIndex(new T.BufferAttribute(p.tri, 1));
    g.computeVertexNormals();
    return skin(g, look);
  };
  const arms = limb('qol', handSkin);
  const legs = [limb('oyoq', handSkin), limb('oyoq1', handSkin)];
  // Kiyim ostidagi teri chizilmaydi: matodan chiqib ham qolmaydi.
  const bare = (m, tri, masks) => {
    const off = (i) => masks.some((b) => b && b[i >> 3] & (1 << (i & 7)));
    const out = [];
    for (let k = 0; k < tri.length; k += 3) if (!(off(tri[k]) && off(tri[k + 1]) && off(tri[k + 2]))) out.push(tri[k], tri[k + 1], tri[k + 2]);
    m.geometry.setIndex(out);
  };

  // ---------- Kiyim ----------
  const DROP = (x) => {
    if (!x) return;
    x.parent?.remove(x);
    x.traverse((m) => m.geometry?.dispose());
  };
  function cloth(p, looks, roof = 99) {
    const g = shape(p);
    g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(p.nor, (v) => v / 62), 3));
    g.setAttribute('uv', new T.BufferAttribute(p.uv, 2));
    const col = new Float32Array(p.n * 3);
    for (let i = 0; i < p.n; i++) col.fill(mix(0.3, 1.06, (p.ao[i] / 63) ** 1.15), i * 3, i * 3 + 3);
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    const list = [];
    const tri = [];
    for (const [zone, from, n] of p.groups) {
      const start = tri.length;
      for (let k = from; k < from + n; k += 3) {
        const f = [p.tri[k], p.tri[k + 1], p.tri[k + 2]];
        if (f.some((i) => p.pos[i * 3 + 1] > roof)) continue;
        tri.push(...f);
      }
      g.addGroup(start, tri.length - start, list.length);
      list.push(looks[zone] || looks[0]);
    }
    g.setIndex(tri);
    const m = skin(g, list);
    return m;
  }

  // ---------- Sahna: supa, fon, yorug'lik ----------
  const under = place3(T, scene);
  const air = weather(T, scene);
  stand.add(under.disk);
  sun.position.set(-9, 26, 20);
  sun.target.position.set(0, 7, 0);
  sun.intensity = 2.1;
  sun.color.set('#fff0e2');
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.03;
  const fill = new T.DirectionalLight('#ffd7e4', 0.8);
  fill.position.set(14, 8, 16);
  const rim = new T.DirectionalLight('#fff3df', 1.9);
  rim.position.set(8, 18, -18);
  const rim2 = new T.DirectionalLight('#ffe0ef', 0.9);
  rim2.position.set(-14, 12, -12);
  scene.add(fill, rim, rim2);
  scene.environmentIntensity = 0.52;
  w.out.shadowMap.autoUpdate = false;
  let count = 0;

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
  const spark = new T.Group();
  for (let k = 0; k < 22; k++) {
    const m = new T.Mesh(new T.PlaneGeometry(0.9, 0.9), new T.MeshBasicMaterial({ map: star, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    m.visible = false;
    spark.add(m);
  }
  scene.add(spark);
  let sparkAt = -1e9;
  let sparkFrom = [0, 8, 0, 3, 3];

  // ---------- Kiyintirish ----------
  let look = null;
  let theme = -1;
  const now3 = {}; // hozir egnidagi narsalar
  let lift = 0;
  let arm = REST;
  const hairKind = (n) => (n[0] === 3 ? 8 : n[0] === 4 ? 5 : n[0] === 5 ? ([2, 3, 4].includes(n[6]) ? 9 : 3) : n[0]);
  const BIG = { 0: 0.09, 1: 0.12, 2: 0.12, 3: 0.07, 5: 0.09, 6: 0.24, 7: 0.13, 8: 0.07, 9: 0.07 };
  function dress(n, th) {
    const was = look;
    look = n;
    const fresh = !was || people !== th % CLIENTS.length;
    if (fresh) meet(th % CLIENTS.length);
    if (th !== theme) {
      theme = th;
      under.set(th);
      air.set(th);
    }
    const diff = (...k) => !was || k.some((i) => was[i] !== n[i]);
    const kind = hairKind(n);
    const hair = hairColors(n[0])[n[1]];
    if (diff(0, 1, 6)) {
      if (!was || hairKind(was) !== kind || diff(0, 1)) {
        DROP(now3.hair);
        now3.hair = hairdo(T, head, kind, hair);
        inside.add(now3.hair);
      }
    }
    if (fresh || diff(0, 1)) make_up([0, 2, 2, 0, 0, kind], hair);
    if (diff(2, 3)) {
      DROP(now3.dress);
      now3.dress = cloth(data.wear[n[2]], fabrics(T, n[2], COLORS[n[3]]));
    }
    if (diff(2, 4, 5)) {
      DROP(now3.shoes);
      const p = data.shoes[n[4]];
      // Etik qo'nji uzun shim va ko'ylak ostida qoladi.
      now3.shoes = cloth(p, soles(T, n[4], COLORS[n[5]]), n[4] === 2 && [0, 1, 3, 4, 6].includes(n[2]) ? 1.3 : 99);
      lift = -p.low;
    }
    if (diff(2, 4)) {
      const [k, s] = [data.wear[n[2]].hide, data.shoes[n[4]].hide];
      bare(faceSkin, src.tri, [k[0]]);
      bare(arms, data.body.qol.tri, [k[1]]);
      const heel = n[4] === 1 ? 1 : 0;
      legs.forEach((m, q) => {
        m.visible = q === heel;
        if (!m.visible) return;
        bare(m, data.body[q ? 'oyoq1' : 'oyoq'].tri, [k[2 + q], s[2 + q]]);
        m.material = [5, 7].includes(n[2]) ? tights : handSkin;
        tights.color.set(n[2] === 5 ? '#3a3448' : '#5a4a66');
      });
    }
    if (diff(0, 6)) {
      DROP(now3.head);
      const fixed = { 1: 1, 2: 5, 5: 2, 6: 3 }[n[6]];
      now3.head = n[6] ? (fixed ? ornament(T, head, fixed, kind, BIG[kind]) : headwear(T, head, n[6], BIG[kind])) : null;
      if (now3.head) inside.add(now3.head);
    }
    if (diff(7, 0, 2)) {
      (now3.extra || []).forEach(DROP);
      now3.extra = [];
      now3.hand = null;
      const put = (x, to) => {
        to.add(x);
        now3.extra.push(x);
        return x;
      };
      if (n[7] === 6) put(glasses(T, face.info.eye, head), inside);
      if (n[7] === 7) {
        put(beads(T, n[2], chest(n[2])), bones[CHEST]).position.set(...data.bones[CHEST].map((v) => -v));
        for (const s of [1, -1]) {
          const e = put(earring(T, 5), inside);
          const loose = [0, 1, 2, 6, 7].includes(kind);
          e.position.set(s * (0.715 + (loose ? 0.14 : 0.02)), -0.3 - (kind === 7 ? 0.12 : 0), 0.27 + (kind === 7 ? 0.3 : loose ? 0.22 : 0.05));
          e.scale.set(s, 1, 1).multiplyScalar(1.35);
        }
      }
      if (n[7] > 0 && n[7] < 6) now3.hand = put(held(T, n[7]), girl);
      arm = HOLD[n[7]].map((a) => a.map((b) => [...b]));
      // Keng etak qo'lga tegmasin.
      if (n[2] === 0) for (const k of [0, 1]) if (arm[k][1][0] > -0.5) arm[k][0][2] += k ? -0.2 : 0.2;
      if (n[2] === 5) for (const k of [0, 1]) arm[k][0][2] += k ? -0.05 : 0.05;
    }
  }

  // Marjon qayerda yotadi: shu burchak va balandlikda kiyim (yoki teri) qancha tashqarida.
  function chest(kind) {
    const near = [];
    for (const p of [data.wear[kind].pos, at0]) for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 10.8 && p[i + 1] < 14.4 && Math.abs(p[i]) < 1.4) near.push([Math.atan2(p[i], p[i + 2] - 0.1), p[i + 1], Math.hypot(p[i], p[i + 2] - 0.1)]);
    return (a, y) => {
      let far = 0.62;
      for (const q of near) if (q[2] > far && Math.abs(q[1] - y) < 0.16 && Math.abs(Math.sin((q[0] - a) / 2)) < 0.09) far = q[2];
      return far;
    };
  }

  // ---------- Harakat ----------
  const HOLDS = { 1: [FORE, [0.02, -1.15, 0.24]], 2: [HAND2, [0, -0.62, 0.42]], 3: [HAND, [-0.35, -0.72, 0.3]], 4: [HAND, [-0.2, -0.5, 0.3]], 5: [HAND2, [0.0, -0.62, 0.42]] };
  const tmp = new T.Vector3();
  const cur = REST.map((a) => a.map((b) => [...b]));
  let spin = null; // kiyim almashganda bir aylanadi
  let angle = 0;
  let speed = 0;
  let swing = [0, 0, 0];
  function posture(now, proud, k = 1) {
    const [a, b] = [Math.sin(now / 1500), Math.sin(now / 2600)];
    const side = proud ? Math.sin(now / 1900) : 0.75 + 0.25 * b;
    const tilt = 0.05 * side;
    const move = 0.16 * side;
    bones[HIPS].position.set(spots[HIPS].x + move, spots[HIPS].y - 0.03, spots[HIPS].z);
    bones[HIPS].rotation.set(0, 0.05 * b, tilt);
    for (const [l, s, f, m] of [[LEG, SHIN, FOOT, 1], [LEG2, SHIN2, FOOT2, -1]]) {
      const knee = 0.02 + 0.13 * clamp(-m * side);
      bones[l].rotation.set(-knee, 0, -tilt - move / 8.4 + m * 0.005);
      bones[s].rotation.set(knee * 1.9, 0, 0);
      bones[f].rotation.set(-knee * 0.9, 0, move / 8.4);
    }
    bones[BELLY].rotation.set(0.01 + a * 0.008, 0, -tilt * 0.9);
    bones[CHEST].rotation.set(-0.02 + a * 0.014, -0.05 * b, -tilt * 0.75);
    bones[NECK].rotation.set(mood.nod * 0.4, mood.turn * 0.4, tilt * 0.4 + mood.tilt * 0.4);
    bones[HEAD].rotation.set(mood.nod * 0.6 + 0.02, mood.turn * 0.6, tilt * 0.25 + mood.tilt * 0.6);
    // Etak gavdadan biroz orqada qolib tebranadi.
    bones[ETAK].rotation.set(0.012 * a + swing[0], swing[1], -tilt * 0.8 + 0.012 * b + swing[2]);
    let want = arm;
    if (proud) {
      const turn = Math.floor(now / 3200) % 3;
      const free = [!look || ![1, 3, 4].includes(look[7]), !look || ![2, 3, 5].includes(look[7])];
      want = [turn === 1 && free[0] ? HIP : arm[0], turn === 2 && free[1] ? WAVE : turn === 1 && free[1] ? flip(HIP) : arm[1]];
      if (look?.[2] === 0) want = want.map((x, q) => (x === arm[q] ? x : x.map((r, i) => (i ? r : [r[0], r[1], r[2] + (q ? -0.1 : 0.1)]))));
    }
    for (const q of [0, 1]) for (let j = 0; j < 3; j++) {
      const bone = bones[[[ARM, FORE, HAND], [ARM2, FORE2, HAND2]][q][j]];
      for (let i = 0; i < 3; i++) cur[q][j][i] += (want[q][j][i] - cur[q][j][i]) * k;
      const [x, y, z] = cur[q][j];
      const wave = proud && q === 1 && j === 1 && want[1] === WAVE ? Math.sin(now / 150) * 0.22 : 0;
      bone.rotation.set(x + (j ? 0 : 0.012 * a), y, z + wave + (j ? 0 : (q ? -1 : 1) * 0.012 * a));
    }
    girl.position.y = lift + 0.001;
    for (const e of eyes) e.rotation.set(-mood.gy, mood.gx, 0);
    // Qo'ldagi narsa tik turadi, qo'l bilan birga yuradi.
    if (now3.hand) {
      girl.updateMatrixWorld(true);
      const [bone, at] = HOLDS[look[7]];
      bones[bone].localToWorld(tmp.set(...at));
      girl.worldToLocal(tmp);
      now3.hand.position.copy(tmp);
      now3.hand.rotation.set(0, 0, 0);
      now3.hand.pose?.(now, swing);
    }
  }

  // Kamera: [balandlik, uzoqlik, yon burchak, tepadan, yon surilish]
  const VIEWS = { all: [8.1, 36, 0, 0.06, 0], dress: [8.1, 35.5, 0.16, 0.05, 0], shoes: [1.7, 11.5, 0.5, 0.2, 0], hair: [14.3, 11.5, 0.3, 0.04, 0], head: [15.3, 11.5, 0.22, 0.05, 0], extra: [10.6, 24, 0.1, 0.05, 0], photo: [8.2, 35, 0.12, 0.06, 0] };
  let view = 'all';
  let cam = [...VIEWS.all];
  let drag = 0;
  let away = 0;
  const goal = (key) => {
    const v = [...VIEWS[key]];
    if (look?.[7] === 2 && key !== 'shoes' && key !== 'hair' && key !== 'head') {
      v[0] += key === 'extra' ? 2.6 : 1.4;
      v[1] += key === 'extra' ? 9 : 6.5;
    }
    if (look?.[4] !== undefined) v[0] += lift * 0.9;
    return v;
  };
  function shoot(c, turn = 0) {
    const a = c[2] + turn;
    const far = c[1] * (camera.aspect < 0.62 ? 0.62 / camera.aspect : 1);
    camera.position.set(c[4] + Math.sin(a) * far, c[0] + Math.sin(c[3]) * far, Math.cos(a) * far);
    camera.lookAt(c[4], c[0], 0);
    camera.updateMatrixWorld();
    under.face(camera);
  }

  let blinkAt = 2000;
  let gaze = [0, 0];
  let gazeAt = 0;
  let joy = 0;
  let proud = false;
  let before = 0;
  const SPOTS = { hair: [14.6, 1.5, 1.6], head: [15.6, 1.6, 1.2], dress: [7, 3.6, 6], shoes: [1.2, 2, 1.2], extra: [9, 3, 3] };
  const api = {
    look: () => look,
    focus(key) {
      view = VIEWS[key] ? key : 'all';
      away = performance.now();
    },
    proud(on) {
      if (on && !proud) spin = { at: performance.now(), long: 1500 };
      proud = on;
    },
    turn(x) {
      drag += x;
      away = performance.now();
    },
    // key - hozir o'zgargan bo'lim. Kiyim almashsa model aylanib, kiyinib oladi.
    wear(text, th, key) {
      const next = text.split('.').map(Number);
      const now = performance.now();
      const same = look && theme === th;
      if (same && look.join('.') === text) return;
      if (!same || !key) {
        spin = null;
        dress(next, th);
        return;
      }
      if (key === 'dress' && next[2] !== look[2]) spin = { at: now, long: 1150, next, th };
      else {
        if (spin?.next) dress(spin.next, spin.th);
        spin = key === 'dress' || key === 'extra' ? null : spin;
        dress(next, th);
        if (key === 'extra' || key === 'dress') spin = { at: now, long: 1000, half: 0.35 };
      }
      sparkAt = now + (spin?.next ? 350 : 0);
      sparkFrom = SPOTS[key] || SPOTS.dress;
      joy = now;
    },
    frame(now) {
      if (count++ % 3 === 0) w.out.shadowMap.needsUpdate = true;
      const dt = clamp(now - before, 0, 60);
      before = now;
      const slow = 1 - Math.exp(-dt / 260);
      let turn = 0;
      if (spin) {
        const t = (now - spin.at) / spin.long;
        if (spin.next && t > 0.42) {
          dress(spin.next, spin.th);
          spin.next = null;
        }
        if (t >= 1) spin = null;
        else if (t > 0) turn = spin.half ? Math.sin(t * Math.PI) * spin.half * Math.sin(t * Math.PI * 2) : ease(t) * Math.PI * 2;
      }
      const at = turn + (proud ? Math.sin(now / 2300) * 0.5 : Math.sin(now / 3700) * 0.07);
      let v = at - angle;
      if (Math.abs(v) > 3) v = 0;
      angle = at;
      speed += ((dt ? v / dt : 0) - speed) * (1 - Math.exp(-dt / 120));
      swing = [Math.abs(speed) * -4, -speed * 32, speed * 4].map((x) => clamp(x, -0.32, 0.32));
      stand.rotation.y = at;
      let shut = 0;
      if (now > blinkAt) blinkAt = now + 2200 + Math.random() * 3200;
      const b = blinkAt - now;
      if (b < 170) shut = Math.sin((b / 170) * Math.PI);
      mood.shut = Math.abs(shut - mood.shut) < 0.02 ? shut : mood.shut + (shut - mood.shut) * (1 - Math.exp(-dt / 25));
      const glad = proud ? 0.6 : now - joy < 2300 ? 0.55 : 0.2;
      mood.smile = Math.abs(glad - mood.smile) < 0.01 ? glad : mood.smile + (glad - mood.smile) * slow;
      const brow = glad > 0.3 ? 0.3 : 0;
      mood.brow = Math.abs(brow - mood.brow) < 0.01 ? brow : mood.brow + (brow - mood.brow) * slow;
      if (now > gazeAt) {
        gazeAt = now + 1500 + Math.random() * 2600;
        gaze = Math.random() < 0.6 ? [0, 0] : [(Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.2];
      }
      const quick = 1 - Math.exp(-dt / 80);
      const back = spin ? 0 : -(proud ? at * 0.7 : at);
      mood.gx += (gaze[0] * 0.8 - mood.gx) * quick;
      mood.gy += (gaze[1] - mood.gy) * quick;
      // Yangi poyabzalga o'zi ham qarab qo'yadi.
      const peek = view === 'shoes' && now - joy < 1500 ? 0.35 : 0;
      mood.turn += (clamp(back + gaze[0] * 0.5, -0.6, 0.6) - mood.turn) * slow * 0.7;
      mood.nod += (peek + Math.sin(now / 2300) * 0.02 - mood.nod) * slow;
      mood.tilt += ((glad > 0.4 ? 0.06 : Math.sin(now / 3100) * 0.02) - mood.tilt) * slow * 0.7;
      posture(now, proud, 1 - Math.exp(-dt / 210));
      mimic();
      now3.head?.move?.(now);
      const to = goal(proud ? 'all' : view);
      cam = cam.map((x, k) => x + (to[k] - x) * (1 - Math.exp(-dt / 260)));
      if (now - away > 2600) {
        drag = Math.atan2(Math.sin(drag), Math.cos(drag));
        drag *= Math.exp(-dt / 500);
      }
      shoot(cam, drag);
      air.move(now, dt);
      const q = (now - sparkAt) / 1000;
      spark.children.forEach((m, k) => {
        m.visible = q >= 0 && q < 1;
        if (!m.visible) return;
        const a = k * 2.4;
        const r = 0.35 + 0.65 * ease(q);
        m.position.set(Math.cos(a) * sparkFrom[1] * r * (0.7 + (k % 3) * 0.2), sparkFrom[0] + Math.sin(k * 1.7) * sparkFrom[2] * (0.6 + 0.4 * q) + q * 0.6, 2.6 + Math.sin(a));
        m.quaternion.copy(camera.quaternion);
        m.scale.setScalar(Math.sin(Math.PI * q) * (0.4 + (k % 3) * 0.35) * clamp(cam[1] / 26, 0.4, 1));
      });
    },
    // Ovoz berish va natija uchun surat.
    photo(text, th, x, y) {
      const keep = { ...mood };
      spin = null;
      dress(text.split('.').map(Number), th);
      Object.assign(mood, { shut: 0, smile: 0.45, brow: 0.1, turn: -0.05, nod: 0, tilt: 0.05, gx: 0.05, gy: 0 });
      spark.children.forEach((m) => (m.visible = false));
      swing = [0, 0, 0];
      stand.rotation.y = 0.1;
      posture(900, false, 1);
      mimic();
      now3.head?.move?.(300);
      air.move(4000, 0);
      w.resize(x, y);
      shoot(goal('photo'));
      w.out.shadowMap.needsUpdate = true;
      w.render(x, y);
      const c = document.createElement('canvas');
      const k = w.gl.width / x;
      [c.width, c.height] = [Math.round(x * k), Math.round(y * k)];
      c.getContext('2d').drawImage(w.gl, 0, 0);
      Object.assign(mood, keep);
      last = '';
      return c;
    },
  };
  return api;
}
