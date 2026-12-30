// Jonli raqib: stol roʻparasida odam oʻtiradi, toshni qoʻli bilan suradi, oʻylaydi, choy ichadi, quvonadi va xafa boʻladi.
// Shashka va shaxmat uchun (doska3d.js). Oʻlcham birligi - doska katagi, odam S marta kattalashtirilgan.
import { paint, mesh, picture, ease, still } from './hajm.js';
import { human, reach } from './odam.js';

const S = 11.5;
const TOP = -0.6; // stol yuzi
const SEAT = -7.4; // raqib oʻtirgan joy (z)
const LOOKS = {
  chess: { m: { coat: '#1f3f5c', trim: '#e9c46a', pants: '#232838' }, f: { coat: '#0f8b7d', trim: '#ffe2a0', pants: '#232838' }, chair: '#7a3b2a', rug: ['#0e3b45', '#c99a3f', '#7d1f33'], wood: '#3a2115' },
  checkers: { m: { coat: '#2b3a67', trim: '#f0b14a', pants: '#232838' }, f: { coat: '#e2557f', trim: '#ffe6ee', pants: '#232838' }, chair: '#2f6f66', rug: ['#6d1730', '#e0a84c', '#1d3557'], wood: '#4a2614' },
};

// Xona poli: taxta, gilam va chiroq yogʻdusi. Uzoqdagi narsa xira koʻringani uchun rasm ataylab yumshoq.
const ground = (T, { rug: [base, gold, mid], wood }) => picture(T, 1024, 1024, (c) => {
  c.fillStyle = wood;
  c.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 16; y++) for (let x = -1; x < 6; x++) {
    c.fillStyle = `rgba(${(x * 7 + y * 5) % 3 ? '255, 190, 120' : '0, 0, 0'}, ${0.03 + ((x * 31 + y * 17 + 40) % 7) / 90})`;
    c.fillRect(x * 200 + (y % 2) * 100, y * 64, 197, 61);
  }
  c.filter = 'blur(5px)';
  const [x, y, w, h] = [150, 230, 724, 640];
  c.fillStyle = base;
  c.fillRect(x, y, w, h);
  for (const [k, color, wide] of [[12, gold, 6], [34, mid, 26], [58, gold, 4]]) {
    c.strokeStyle = color;
    c.lineWidth = wide;
    c.strokeRect(x + k, y + k, w - k * 2, h - k * 2);
  }
  c.save();
  c.beginPath();
  c.rect(x + 66, y + 66, w - 132, h - 132);
  c.clip();
  for (let a = 0; a < 7; a++) for (let b = 0; b < 6; b++) {
    const [p, q] = [x + 90 + a * 92, y + 90 + b * 92];
    for (const [r, color] of [[44, gold], [36, mid], [22, gold], [13, base]]) {
      c.fillStyle = color;
      c.beginPath();
      for (let k = 0; k < 16; k++) c.lineTo(p + Math.cos(k * 0.3927) * (k % 2 ? r * 0.72 : r), q + Math.sin(k * 0.3927) * (k % 2 ? r * 0.72 : r));
      c.fill();
    }
  }
  c.restore();
  c.filter = 'none';
  for (const [a, b, r, color] of [[190, 200, 420, 'rgba(255, 190, 100, .55)'], [860, 330, 380, 'rgba(255, 150, 90, .38)']]) {
    const g = c.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255, 170, 90, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
  }
  const dim = c.createLinearGradient(0, 0, 0, 1024);
  dim.addColorStop(0, 'rgba(10, 4, 14, .8)');
  dim.addColorStop(0.5, 'rgba(10, 4, 14, .5)');
  dim.addColorStop(1, 'rgba(10, 4, 14, .65)');
  c.fillStyle = dim;
  c.fillRect(0, 0, 1024, 1024);
});

// Koʻylak keng va tekis tushadi: tana chizigʻi bilinmaydi.
export function loose(man) {
  const { position: p, normal: n } = man.skinned.geometry.attributes;
  const soft = (a, b, x) => ease(Math.max(0, Math.min(1, (x - a) / (b - a))));
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = soft(0.96, 1.06, y) * (1 - soft(1.3, 1.38, y)) * (1 - soft(0.15, 0.21, Math.abs(x)));
    if (!k || z < 0.02) continue;
    const flat = 0.13 - x * x * 1.6; // silliq old tomon
    p.setZ(i, z + (flat - z) * k);
    const nx = n.getX(i) + (x * 3.2 - n.getX(i)) * k;
    const ny = n.getY(i) + (0.06 - n.getY(i)) * k;
    const nz = n.getZ(i) + (1 - n.getZ(i)) * k;
    const long = Math.hypot(nx, ny, nz);
    n.setXYZ(i, nx / long, ny / long, nz / long);
  }
}

// side - raqib tomonga buriladigan guruh. Natija: { set, take, mood, look, step, busy }
export function room(w, kind) {
  const { T, scene } = w;
  const style = LOOKS[kind];
  const side = new T.Group();
  scene.add(side);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const floor = new T.Mesh(new T.PlaneGeometry(64, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: ground(T, style), toneMapped: false }));
  floor.position.set(0, -10.5, -22);
  side.add(floor);
  // Stul: orqasi va ikki ustuni raqib yelkasi ortidan koʻrinadi.
  const cloth = paint(T, style.chair, 0.8);
  const wood = paint(T, '#6b3d1f', 0.42);
  side.add(mesh(T, new T.RoundedBoxGeometry(6.4, 7.6, 1, 5, 0.45), cloth, [0, -1.6, SEAT - 2.6]));
  for (const x of [-3.35, 3.35]) side.add(mesh(T, new T.CylinderGeometry(0.24, 0.24, 9, 14), wood, [x, -1.6, SEAT - 2.6]), mesh(T, new T.SphereGeometry(0.38, 18, 12), wood, [x, 3, SEAT - 2.6]));
  // Choynak va piyola
  const china = paint(T, '#fbfdff', 0.16, { envMapIntensity: 1.5, side: T.DoubleSide });
  const blue = paint(T, '#2256b8', 0.2);
  const turned = (list) => new T.LatheGeometry(list.map(([x, y]) => new T.Vector2(x, y)), 30);
  const cup = new T.Group();
  cup.add(mesh(T, turned([[0, 0.06], [0.24, 0.06], [0.26, 0], [0.32, 0.02], [0.52, 0.26], [0.62, 0.56], [0.58, 0.55], [0.48, 0.28], [0.3, 0.12], [0, 0.1]]), china), mesh(T, new T.CylinderGeometry(0.545, 0.53, 0.02, 26), paint(T, '#b9691c', 0.08), [0, 0.42, 0], false));
  for (const [r, y] of [[0.555, 0.34], [0.605, 0.5]]) cup.add(mesh(T, new T.TorusGeometry(r, 0.024, 6, 30).rotateX(Math.PI / 2), blue, [0, y, 0], false));
  const HOME = V(-4.9, TOP, -5.5);
  cup.position.copy(HOME);
  const pot = new T.Group();
  pot.add(mesh(T, turned([[0, 0], [0.55, 0], [0.95, 0.3], [1.05, 0.75], [0.85, 1.2], [0.45, 1.42], [0, 1.45]]), china), mesh(T, new T.SphereGeometry(0.14, 14, 10), blue, [0, 1.62, 0]), mesh(T, new T.CylinderGeometry(0.4, 0.46, 0.12, 24), blue, [0, 1.44, 0]));
  const nose = mesh(T, new T.CylinderGeometry(0.1, 0.22, 1, 14), china, [-1.15, 0.85, 0]);
  nose.rotation.z = 0.75;
  const grip = mesh(T, new T.TorusGeometry(0.42, 0.09, 10, 24), china, [1.05, 0.75, 0]);
  pot.add(nose, grip, mesh(T, new T.TorusGeometry(1.04, 0.05, 8, 40).rotateX(Math.PI / 2), blue, [0, 0.72, 0], false));
  pot.position.set(5.5, TOP, -5.9);
  pot.rotation.y = 0.5;
  side.add(cup, pot);

  let man = null;
  let sex = '';
  let up = 0; // koʻz va iyak balandligi uchun boʻy
  // Qoʻllarning hozirgi joyi (side ichida) va silliq yaqinlashadigan nishoni.
  const rest = [V(-2.1, TOP + 0.3, SEAT + 2.35), V(1.5, TOP + 0.3, SEAT + 2.5)];
  const hands = rest.map((v) => v.clone());
  const goal = rest.map((v) => v.clone());
  const eye = V(0, 0, 0); // qarayotgan joyi
  const watch = V(0, 0, 0);
  const tmp = V(0, 0, 0);
  let lean = 0.1;
  let act = null; // { name, from, ms }
  let job = null; // toshni surish: { at, k, from, grab, hold, start }
  let nextTea = 0;
  let turn = false; // raqibning navbati
  let over = null; // 'yutdi' | 'yutqazdi'

  const LONG = { shod: 1700, xafa: 2300, chapak: 2200, kul: 1900, yoq: 1700, dod: 2000, bosh: 1300, choy: 4200 };
  const mood = (name) => {
    if (!job && LONG[name]) act = { name, from: performance.now(), ms: LONG[name] };
  };

  return {
    side,
    set(girl) {
      const key = girl ? 'f' : 'm';
      if (sex === key) return;
      sex = key;
      if (man) side.remove(man);
      man = human(T, { girl, ...style[key], top: 'uzun', bottom: 'shim', shoes: '#2a2a30', ...(girl ? { hair: '#3b1f14' } : {}) });
      if (girl) loose(man);
      up = girl ? 1.12 : 1.24;
      man.scale.setScalar(S);
      man.position.set(0, TOP - up * S, SEAT);
      man.legs.forEach(([thigh, shin], i) => {
        thigh.rotation.set(-1.5, 0, i ? 0.12 : -0.12);
        shin.rotation.x = 1.5;
      });
      side.add(man);
      nextTea = performance.now() + 9000;
    },
    ready: () => Boolean(man),
    // Toshni olib, yoʻl boʻylab olib boradi. at() - toshning hozirgi joyi (side ichida). grab ms ichida qoʻl yetib boradi, hold ms olib yuradi.
    take(at, grab, hold) {
      act = null;
      if (cup.parent) cup.position.copy(HOME);
      const k = at().x > 0 ? 1 : 0;
      job = { at, k, from: performance.now(), grab, hold, start: hands[k].clone() };
    },
    mood,
    look: (x, z) => watch.set(x, 0, z),
    state(mine, end) {
      turn = mine;
      if (end !== over) {
        over = end;
        if (end) act = null;
      }
    },
    step(now, dt) {
      if (!man) return;
      const t = now / 1000;
      const breath = Math.sin(t * 1.5);
      const head = side.worldToLocal(man.head.getWorldPosition(V(0, 0, 0))); // quloq balandligi, oldingi kadrdagi joyi
      const by = (v, x, y, z) => v.set(head.x + x * S, head.y + y * S, head.z + z * S);
      let bow = turn ? 0.2 : 0.09;
      let pitch = 0;
      let yaw = 0;
      let roll = 0;
      let speed = 7;
      let elbow = null; // tirsak yoʻnalishi: boshqa holatlarda pastga va orqaga
      goal.forEach((v, k) => v.copy(rest[k]));
      if (!act && !job && !over && !turn && now > nextTea) {
        act = { name: 'choy', from: now, ms: LONG.choy };
        nextTea = now + 17000 + Math.random() * 16000;
      }
      if (act && now - act.from > act.ms) act = null;
      const p = act ? (now - act.from) / act.ms : 0;
      const bell = Math.sin(Math.min(1, p) * Math.PI);
      const name = act?.name || (over === 'yutdi' ? 'shod' : over === 'yutqazdi' ? 'xafa' : '');
      if (job) {
        const s = now - job.from;
        const h = goal[job.k];
        const q = job.at();
        h.set(q.x, q.y + 1.15, q.z - 0.75);
        if (s < job.grab) h.lerpVectors(job.start, h, ease(s / job.grab)).setY(h.y + Math.sin((s / job.grab) * Math.PI) * 1.1);
        bow = 0.16 + Math.max(0, Math.min(1, (q.z + 5) / 8)) * 0.62;
        watch.copy(q);
        if (s > job.grab + job.hold) job = null;
        else hands[job.k].copy(h);
        speed = 9;
      } else if (name === 'choy') {
        const lift = p < 0.22 ? 0 : p > 0.8 ? 0 : Math.min(1, (p - 0.22) / 0.16, (0.8 - p) / 0.16);
        const k = ease(Math.max(0, lift));
        goal[0].lerpVectors(tmp.set(HOME.x + 0.55, TOP + 0.75, HOME.z - 0.45), by(V(0, 0, 0), -0.05, -0.09, 0.19), k);
        if (p > 0.92) goal[0].copy(rest[0]);
        pitch = -0.16 * k;
      } else if (name === 'shod') {
        const wave = Math.sin(t * 9) * 0.25;
        by(goal[0], -0.29, 0.06, 0.08).y += wave;
        by(goal[1], 0.29, 0.06, 0.08).y -= wave;
        elbow = [0.8, -1, 0];
        bow = -0.04;
        roll = Math.sin(t * 6) * 0.07;
        pitch = -0.1;
      } else if (name === 'xafa') {
        by(goal[0], -0.1, 0.03, 0.11);
        by(goal[1], 0.1, 0.03, 0.11);
        elbow = [0.35, -1, 0.35];
        bow = 0.24;
        pitch = 0.2;
        yaw = Math.sin(t * 2.2) * 0.12;
      } else if (name === 'chapak') {
        const gap = 0.035 * S + Math.abs(Math.sin(t * 11)) * 0.07 * S;
        by(goal[0], -gap / S, -0.2, 0.25);
        by(goal[1], gap / S, -0.2, 0.25);
        elbow = [0.8, -1, 0];
        speed = 24;
      } else if (name === 'kul') {
        pitch = -0.12 + Math.sin(t * 17) * 0.05;
        roll = Math.sin(t * 5) * 0.06;
        bow = 0.05 + Math.sin(t * 17) * 0.025;
      } else if (name === 'dod') {
        by(goal[0], -0.12, 0.06, 0.05);
        by(goal[1], 0.12, 0.06, 0.05);
        elbow = [0.7, -1, 0.3];
        pitch = -0.08;
      } else if (name === 'yoq') yaw = Math.sin(t * 8) * 0.32 * bell;
      else if (name === 'bosh') pitch = Math.abs(Math.sin(p * 9)) * 0.22;
      else if (turn) {
        // Oʻylayapti: bir qoʻli iyagida, boshi doska boʻylab yuradi.
        by(goal[1], 0.05, sex === 'f' ? -0.115 : -0.15, 0.125);
        elbow = [0.5, -1, 0.3];
        watch.set(Math.sin(t * 0.7) * 2.6, 0, Math.sin(t * 0.43) * 2);
        roll = 0.07;
      }
      const near = 1 - Math.exp(-dt * speed);
      hands.forEach((h, k) => h.lerp(goal[k], near));
      lean += (bow - lean) * (1 - Math.exp(-dt * 6));
      // Navbati boʻlmasa goh doskaga, goh sizga qaraydi.
      const up2 = !turn && !job && !act && Math.sin(t * 0.55) > -0.25;
      tmp.set(up2 ? 0 : watch.x, up2 ? 11 : 0, up2 ? 14 : watch.z);
      eye.lerp(tmp, 1 - Math.exp(-dt * 4));
      const far = Math.hypot(eye.x - head.x, eye.z - head.z);
      man.hips.rotation.set(0, 0, 0);
      man.belly.rotation.set(lean * 0.6 + breath * 0.008, 0, 0);
      man.chest.rotation.set(lean * 0.4 + breath * 0.01, eye.x * 0.012, 0);
      man.neck.rotation.set(0, 0, 0);
      man.head.rotation.set(Math.atan2(head.y - eye.y, far) * (eye.y > 4 ? 0.8 : 0.5) - lean * 0.95 + pitch, Math.atan2(eye.x - head.x, eye.z - head.z) * 0.8 + yaw, roll, 'YXZ');
      if (man.tail) man.tail.rotation.set(0.05, 0, Math.sin(t * 1.1) * 0.04);
      hands.forEach((h, k) => {
        reach(T, man, k, side.localToWorld(tmp.copy(h)).toArray(), elbow && (k || name) ? [k ? elbow[0] : -elbow[0], elbow[1], elbow[2]] : [k ? 0.9 : -0.9, -0.55, -0.35]);
        const on = h.y < TOP + 1.2;
        man.hands[k].rotation.set(on ? 0.12 : 0, 0, 0);
      });
      // Piyola qoʻlga ergashadi.
      const lifted = act?.name === 'choy' && p > 0.2 && p < 0.86;
      if (lifted) cup.position.set(hands[0].x - 0.1, hands[0].y - 0.35, hands[0].z + 0.75);
      else cup.position.lerp(HOME, 1 - Math.exp(-dt * 14));
      cup.rotation.x = lifted ? -Math.max(0, bell - 0.55) * 1.1 : 0;
    },
    quiet: () => still,
  };
}
