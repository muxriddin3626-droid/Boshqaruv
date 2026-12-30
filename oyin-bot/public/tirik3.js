// Jonli odam: nafas oladi, qaraydi, oʻylaydi, yozadi, quvonadi, xafa boʻladi, uxlaydi. Bir nechta oʻyin sahnasi shuni ishlatadi.
// Oʻlcham birligi - metr. box ichida odamning tovoni y = 0 da, yuzi +z ga qaragan.
import { human, reach } from './odam.js';
import { loose } from './xona3.js';

const LOOKS = {
  m: [['#2b3a67', '#f0b14a', '#1f1613'], ['#2f6b4f', '#ffe2a0', '#2a1a12'], ['#7a2e2e', '#f0c46a', '#15110f'], ['#4b4f63', '#ffffff', '#3a2618'], ['#8a5a22', '#ffe9c4', '#1a1412'], ['#1f6f86', '#ffe2a0', '#241712']],
  f: [['#e2557f', '#ffe6ee', '#3b1f14'], ['#0f8b7d', '#ffe2a0', '#23140f'], ['#8d4fc4', '#f4e6ff', '#5a3018'], ['#d9663f', '#fff0dc', '#2a1812'], ['#2f7fc1', '#ffffff', '#43251a'], ['#c23b5e', '#ffe2ec', '#1d1210']],
};
export const LONG = { shod: 1900, xafa: 2300, chapak: 2000, kul: 1800, yoq: 1600, dod: 1900, bosh: 1200, gap: 2600, korsat: 2600 };
export const MOODS = { '😂': 'kul', '👏': 'chapak', '😱': 'dod', '😡': 'yoq', '🔥': 'shod', '❤️': 'shod', '🌹': 'bosh' };

// seat - nechanchi odam (kiyimi shunga qarab), sit - oʻtiribdimi. desk - odam oldidagi stol yuzi (box ichida).
export function living(T, { girl, seat = 0, sit = true }) {
  const [coat, trim, hair] = LOOKS[girl ? 'f' : 'm'][seat % 6];
  const man = human(T, { girl, coat, trim, hair, pants: '#232838', top: 'uzun', bottom: 'shim', shoes: '#2a2a30' });
  if (girl) loose(man);
  const box = new T.Group();
  box.add(man);
  const desk = sit ? (girl ? 1.1 : 1.22) : girl ? 1.0 : 1.1;
  if (sit) man.legs.forEach(([thigh, shin], i) => {
    thigh.rotation.set(-1.5, 0, i ? 0.12 : -0.12);
    shin.rotation.x = 1.5;
  });
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const rest = [V(-0.17, desk + 0.025, 0.24), V(0.14, desk + 0.025, 0.26)];
  const hands = rest.map((v) => v.clone());
  const goal = rest.map((v) => v.clone());
  const [eye, tmp, head, aim] = [V(0, desk, 2), V(), V(0, desk + 0.5, 0), V()];
  let lean = 0.1;
  let act = null;
  const me = { box, man, desk, hands, act: () => act?.name };
  me.mood = (name, to) => {
    if (LONG[name]) act = { name, from: performance.now(), to };
  };
  // pose - doimiy holat, look - qaraydigan joy (sahnada), hand - oʻng qoʻli turadigan joy (xokkey), hold - [chap, oʻng] tinch paytda qoʻli turadigan joy (karta, kiy).
  me.step = (now, dt, { pose = '', look = null, hand = null, hold = null } = {}) => {
    const t = now / 1000 + seat * 1.9;
    const breath = Math.sin(t * 1.5);
    box.updateWorldMatrix(true, false);
    box.worldToLocal(man.head.getWorldPosition(head));
    const by = (v, x, y, z) => v.set(head.x + x, head.y + y, head.z + z);
    if (act && now - act.from > LONG[act.name]) act = null;
    const p = act ? (now - act.from) / LONG[act.name] : 0;
    const name = act?.name || pose;
    let [bow, pitch, yaw, roll, speed, turn] = [0.1, 0, 0, 0, 7, 0];
    let elbow = null;
    goal.forEach((v, k) => v.copy(hold?.[k] || rest[k]));
    if (look) box.worldToLocal(aim.set(...look));
    else {
      // Goh stolga, goh sherigiga, goh sizga qaraydi.
      const s = Math.sin(t * 0.37) + Math.sin(t * 0.23 + seat);
      aim.set(s * 1.1, desk + (s > 0.3 ? 0.55 : 0.1), 1.6);
    }
    if (name === 'uxla') {
      goal[0].set(0.08, desk + 0.045, 0.27);
      goal[1].set(-0.08, desk + 0.075, 0.3);
      bow = 0.92 + breath * 0.02;
      speed = 3;
    } else if (name === 'oyla') {
      by(goal[1], 0.045, girl ? -0.115 : -0.14, 0.125);
      elbow = [0.5, -1, 0.3];
      bow = 0.17;
      roll = 0.08;
    } else if (name === 'yoz') {
      goal[1].set(0.1 + Math.sin(t * 9) * 0.014 + ((t * 0.35) % 1) * 0.07, desk + 0.05 + Math.abs(Math.sin(t * 13)) * 0.008, 0.3);
      goal[0].set(-0.13, desk + 0.025, 0.29);
      bow = 0.3;
      speed = 16;
    } else if (name === 'bosdi') {
      goal[1].set(0, desk + 0.09, 0.33);
      bow = 0.14;
      roll = -0.03;
      speed = 15;
    } else if (name === 'korsat' || name === 'ovoz') {
      // Qoʻli bilan kimnidir koʻrsatadi.
      if (act?.to) box.worldToLocal(aim.set(...act.to));
      const k = aim.x > 0 ? 1 : 0;
      tmp.copy(aim).sub(by(V(), k ? 0.15 : -0.15, -0.2, 0)).normalize();
      by(goal[k], (k ? 0.15 : -0.15) + tmp.x * 0.52, -0.16 + Math.max(-0.1, tmp.y * 0.5), Math.max(0.16, tmp.z * 0.5));
      goal[k].y += name === 'korsat' ? Math.sin(t * 9) * 0.012 : 0;
      elbow = [k ? 0.7 : -0.7, -1, 0];
      bow = 0.17;
      turn = Math.max(-0.35, Math.min(0.35, aim.x * 0.3));
    } else if (name === 'gap') {
      by(goal[1], 0.2 + Math.sin(t * 5) * 0.05, -0.28 + Math.sin(t * 7) * 0.05, 0.27);
      elbow = [0.7, -1, 0];
      pitch = Math.sin(t * 9) * 0.05;
      bow = 0.14;
    } else if (name === 'shod') {
      const wave = Math.sin(t * 9) * 0.03;
      by(goal[0], -0.27, 0.09 + wave, 0.08);
      by(goal[1], 0.27, 0.09 - wave, 0.08);
      elbow = [0.8, -1, 0];
      bow = -0.03;
      roll = Math.sin(t * 6) * 0.07;
      pitch = -0.08;
    } else if (name === 'xafa') {
      by(goal[0], -0.1, 0.03, 0.11);
      by(goal[1], 0.1, 0.03, 0.11);
      elbow = [0.35, -1, 0.35];
      bow = 0.24;
      pitch = 0.2;
      yaw = Math.sin(t * 2.2) * 0.12;
    } else if (name === 'chapak') {
      const gap = 0.035 + Math.abs(Math.sin(t * 11)) * 0.07;
      by(goal[0], -gap, -0.2, 0.25);
      by(goal[1], gap, -0.2, 0.25);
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
    } else if (name === 'yoq') yaw = Math.sin(t * 8) * 0.32 * (act ? Math.sin(p * Math.PI) : 0.6);
    else if (name === 'bosh') pitch = Math.abs(Math.sin(p * 9)) * 0.22;
    if (hand && !['shod', 'xafa', 'dod', 'chapak'].includes(name)) {
      // Bitani ushlab turadi: gavdasi qoʻliga ergashib egiladi.
      box.worldToLocal(goal[1].set(...hand));
      bow = Math.max(0.12, Math.min(0.85, (goal[1].z - 0.3) * 1.1 + 0.12));
      turn = Math.max(-0.4, Math.min(0.4, goal[1].x * 0.7));
      elbow = [0.8, -0.4, -0.3];
      hands[1].copy(goal[1]);
      goal[0].set(-0.3, desk + 0.03, 0.2);
    }
    const near = 1 - Math.exp(-dt * speed);
    hands.forEach((h, k) => h.lerp(goal[k], near));
    lean += (bow - lean) * (1 - Math.exp(-dt * (name === 'uxla' ? 2.6 : 6)));
    eye.lerp(aim, 1 - Math.exp(-dt * 4));
    const far = Math.max(0.2, Math.hypot(eye.x - head.x, eye.z - head.z));
    const asleep = name === 'uxla';
    man.hips.rotation.set(0, 0, 0);
    man.belly.rotation.set(lean * 0.6 + breath * 0.008, turn * 0.5, 0);
    man.chest.rotation.set(lean * 0.4 + breath * 0.01, turn * 0.5, 0);
    man.neck.rotation.set(asleep ? 0.25 : 0, 0, 0);
    const side = Math.atan2(eye.x - head.x, Math.max(0.05, eye.z - head.z));
    const tilt = asleep ? 0.3 : Math.max(-0.5, Math.min(0.75, Math.atan2(head.y - eye.y, far) * 0.75)) - lean * 0.9 + pitch;
    man.look ||= [0, 0, 0];
    const soft = 1 - Math.exp(-dt * 12);
    [tilt, asleep ? (seat % 2 ? 0.5 : -0.5) : Math.max(-1, Math.min(1, side * 0.8)) - turn + yaw, roll].forEach((v, k) => (man.look[k] += (v - man.look[k]) * soft));
    man.head.rotation.set(...man.look, 'YXZ');
    if (man.tail) man.tail.rotation.set(0.05, 0, Math.sin(t * 1.1) * 0.04);
    hands.forEach((h, k) => {
      reach(T, man, k, box.localToWorld(tmp.copy(h)).toArray(), elbow || [k ? 0.9 : -0.9, -0.55, -0.35]);
      man.hands[k].rotation.set(h.y < desk + 0.1 ? 0.12 : 0, 0, 0);
    });
  };
  return me;
}
