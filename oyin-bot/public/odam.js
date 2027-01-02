// Haqiqiy odam gavdasi: suyakli model, sport kiyimi, yuz va soch. Fayllar bir marta yuklanadi.
// Asos: MakeHuman tanasi (CC0), kiyim, soch va yuz o'zimizniki.
import { paint, mesh, picture } from './hajm.js';

const SKIN = 0.78; // yuz rasmidagi "o'z rangi" kulrangi: undan och joylar yorug'roq chiqadi
const BITS = ['futbolka', 'uzun', 'mayka', 'shorti', 'shim', 'getra', 'paypoq'];
export const MODELS = ['m', 'f'].flatMap((k) => [`odam-${k}-1.bin`, `odam-${k}-1.jpg`]);
const store = {};
let ready = null;

const load = (key) => fetchBody(key).catch(() => new Promise((r) => setTimeout(r, 1500)).then(() => fetchBody(key))); // bir marta qayta urinadi
async function fetchBody(key) {
  const [raw, face] = await Promise.all([
    fetch(`odam-${key}-1.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`odam ${r.status}`)))),
    new Promise((ok, no) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => no(new Error('yuz'));
      img.src = `odam-${key}-1.jpg`;
    }),
  ]);
  const long = new DataView(raw).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long)));
  const parts = {};
  for (const [name, n, f, from] of head.parts) {
    let at = 4 + long + from;
    const take = (Kind, count) => {
      const a = new Kind(raw, at, count);
      at += Math.ceil(a.byteLength / 4) * 4;
      return a;
    };
    parts[name] = { n, pos: take(Int16Array, n * 3), nor: take(Int8Array, n * 3), tone: take(Uint8Array, n), kind: take(Uint8Array, n), mask: take(Uint8Array, n), bone: take(Uint8Array, n * 4), pull: take(Uint8Array, n * 4), uv: take(Uint16Array, n * 2), tri: take(Uint16Array, f * 3) };
  }
  store[key] = { parts, bones: head.bones, top: head.top, face };
}
// Sahna qurilishidan oldin chaqiriladi. Yuklanmasa oddiy odamcha chiqadi.
export const people = () => (ready ||= Promise.all([load('m'), load('f')]).then(() => true, () => {
  ready = null;
  return false;
}));
export const loaded = () => Boolean(store.m && store.f);

// Kiyimning old va orqa tomoni chiziladigan rasm: chapda yuz, o'ngda orqa va old.
function wear(T, face, look) {
  return picture(T, 1024, 512, (c) => {
    c.drawImage(face, 0, 0, 512, 512);
    const { coat, trim = '#ffffff', number, stripe, mark } = look;
    c.fillStyle = coat;
    c.fillRect(512, 0, 512, 512);
    for (const x of [512, 768]) {
      c.save();
      c.beginPath();
      c.rect(x, 0, 256, 512);
      c.clip();
      if (stripe === 'tik') {
        c.fillStyle = trim;
        for (let k = 0; k < 5; k++) c.fillRect(x + 12 + k * 52, 0, 24, 512);
      } else if (stripe === 'bel') {
        c.fillStyle = trim;
        c.fillRect(x, 250, 256, 46);
      }
      c.fillStyle = trim;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (number) {
        c.font = `900 ${x === 512 ? 128 : 72}px Nunito, sans-serif`;
        c.lineWidth = 12;
        c.strokeStyle = coat;
        const y = x === 512 ? 190 : 200;
        c.strokeText(number, x + 128, y);
        c.fillText(number, x + 128, y);
      }
      if (mark && x === 768) {
        c.font = '900 44px Nunito, sans-serif';
        c.fillText(mark, x + 128, 290);
      }
      c.restore();
    }
  });
}

// look: { girl, coat, trim, number, stripe, pants, socks, shoes, sole, hair, skin, gloves, top, bottom, feet, bald }
export function human(T, { girl = false, coat = '#ff8a3d', pants = '#2f3b66', socks = '#ffffff', shoes = '#ffffff', sole = '#f4f4f4', hair = girl ? '#4a2817' : '#1f1613', skin = girl ? '#e3ae8c' : '#cf9670', eye = '#5a3820', gloves = null, top = 'futbolka', bottom = 'shorti', feet = bottom === 'shim' ? null : 'paypoq', bald = false, ...more } = {}) {
  const src = store[girl ? 'f' : 'm'];
  const names = ['bosh', 'koz', 'kaft', 'tana', 'butsa', bottom, feet, top, bald ? null : 'soch'].filter(Boolean);
  const hide = names.reduce((s, x) => s | (BITS.includes(x) ? 1 << BITS.indexOf(x) : 0), 0);
  const lin = (c, k = 1) => new T.Color(c).multiplyScalar(k);
  const base = 1 / new T.Color(`rgb(${[0, 0, 0].map(() => Math.round(SKIN * 255)).join()})`).r;
  const tones = [lin(skin, base), lin('#ffffff'), lin(pants, base), lin(hair, base), lin(shoes, base), lin(socks, base), lin(sole, base), lin('#f7f2ec', base), lin(eye, base), lin('#0a0708', base)];
  const thumb = gloves && lin(gloves, base);
  const out = { pos: [], nor: [], col: [], uv: [], bone: [], pull: [], tri: [] };
  let n = 0;
  const waist = src.bones[13][1];
  const roof = src.bones[3][1] + 0.06;
  const wide = src.bones[6][0] * 1.28;
  for (const name of names) {
    const p = src.parts[name];
    const shirt = name === top;
    const map = new Map();
    const add = (i, back) => {
      const key = i * 2 + (back ? 1 : 0);
      if (map.has(key)) return map.get(key);
      const at = [0, 1, 2].map((q) => (p.pos[i * 3 + q] / 32767) * 2.4);
      const nor = [0, 1, 2].map((q) => p.nor[i * 3 + q] / 127);
      const glove = thumb && name === 'kaft';
      out.pos.push(...at.map((v, q) => v + (glove ? nor[q] * 0.012 : 0)));
      out.nor.push(...nor);
      const c = glove ? thumb : tones[p.kind[i]];
      const k = p.tone[i] / 160;
      out.col.push(c.r * k, c.g * k, c.b * k);
      if (shirt) {
        const u = Math.max(0.01, Math.min(0.99, 0.5 + ((back ? -1 : 1) * at[0]) / wide / 2));
        out.uv.push((back ? 0.5 : 0.75) + u * 0.25, Math.max(0.01, Math.min(0.99, (at[1] - waist + 0.1) / (roof - waist + 0.1))));
      } else out.uv.push((p.uv[i * 2] / 65535) * 0.5, p.uv[i * 2 + 1] / 65535);
      for (let q = 0; q < 4; q++) {
        out.bone.push(p.bone[i * 4 + q]);
        out.pull.push(p.pull[i * 4 + q] / 255);
      }
      map.set(key, n);
      return n++;
    };
    for (let k = 0; k < p.tri.length; k += 3) {
      const f = [p.tri[k], p.tri[k + 1], p.tri[k + 2]];
      if (hide && f.every((i) => p.mask[i] & hide)) continue;
      const back = shirt && f.reduce((s, i) => s + p.nor[i * 3 + 2], 0) < 0;
      out.tri.push(...f.map((i) => add(i, back)));
    }
  }
  const g = new T.BufferGeometry();
  const put = (name, list, size, Kind = Float32Array) => g.setAttribute(name, new T.BufferAttribute(new Kind(list), size));
  put('position', out.pos, 3);
  put('normal', out.nor, 3);
  put('color', out.col, 3);
  put('uv', out.uv, 2);
  put('skinIndex', out.bone, 4, Uint16Array);
  put('skinWeight', out.pull, 4);
  g.setIndex(out.tri);

  // Suyaklar: burilish nol bo'lsa qo'l-oyoq tik pastga osiladi.
  const man = new T.Group();
  const spots = src.bones.map((b) => new T.Vector3(...b));
  const bones = spots.map(() => new T.Bone());
  const tie = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 0, 16, 17, 4];
  const down = new T.Vector3(0, -1, 0);
  const next = { 6: 7, 7: 8, 10: 11, 11: 12, 13: 14, 14: 15, 16: 17, 17: 18, 8: -1, 12: -1 };
  const inverse = bones.map((bone, k) => {
    const at = spots[k];
    const m = new T.Matrix4();
    if (k in next) {
      const way = next[k] > 0 ? spots[next[k]].clone().sub(at) : at.clone().sub(spots[k - 1]);
      const turn = new T.Object3D();
      turn.quaternion.setFromUnitVectors(down, way.normalize());
      turn.updateMatrix();
      m.copy(turn.matrix);
    }
    m.setPosition(at);
    const up = tie[k];
    if (up < 0) bone.position.copy(at);
    else if (up in next) bone.position.set(0, -at.distanceTo(spots[up]), 0);
    else bone.position.copy(at).sub(spots[up]);
    (up < 0 ? man : bones[up]).add(bone);
    return m.invert();
  });
  const look = paint(T, '#ffffff', 0.62, { vertexColors: true, map: wear(T, src.face, { coat, ...more }) });
  const skinned = new T.SkinnedMesh(g, look);
  skinned.castShadow = skinned.receiveShadow = true;
  skinned.frustumCulled = false;
  man.add(skinned);
  skinned.bind(new T.Skeleton(bones, inverse), new T.Matrix4());
  Object.assign(man, { real: true, skinned, hips: bones[0], belly: bones[1], chest: bones[2], neck: bones[3], head: bones[4], arms: [[bones[10], bones[11]], [bones[6], bones[7]]], hands: [bones[12], bones[8]], legs: [[bones[16], bones[17]], [bones[13], bones[14]]], feet: [bones[18], bones[15]], tail: girl ? bones[19] : null, high: src.top, eyeAt: 0 });
  // Qo'l baland ko'tarilsa yelka ham ko'tariladi.
  const [clav, aim] = [[bones[9], bones[5]], new T.Vector3()];
  const update = man.updateMatrixWorld;
  man.updateMatrixWorld = function follow(force) {
    man.arms.forEach(([arm], k) => {
      aim.set(0, -1, 0).applyEuler(arm.rotation);
      const lift = Math.max(0, aim.y + 0.35) * 0.3;
      clav[k].rotation.z = k ? lift : -lift;
      clav[k].rotation.y = (k ? -1 : 1) * Math.max(0, aim.z) * 0.14;
    });
    update.call(man, force);
  };
  return man;
}
// Boks qo'lqopi: panja suyagiga kiydiriladi.
export function mitts(T, man, color) {
  const look = paint(T, color, 0.32);
  man.hands.forEach((hand, k) => {
    const m = mesh(T, new T.SphereGeometry(0.115, 22, 16), look, [0, -0.1, 0.015]);
    m.scale.set(0.86, 1.12, 1.05);
    const thumb = mesh(T, new T.CapsuleGeometry(0.038, 0.07, 6, 12), look, [(k ? -1 : 1) * 0.085, -0.075, 0.055]);
    thumb.rotation.z = (k ? -1 : 1) * 0.25;
    hand.add(m, thumb, mesh(T, new T.CylinderGeometry(0.066, 0.058, 0.09, 18), paint(T, '#ffffff', 0.5), [0, 0.015, 0]));
  });
}

// ---------- Harakatlar ----------
// Qo'l uchi berilgan joyga yetadi: tirsak o'zi bukiladi. to - sahnadagi joy, pole - tirsak qaysi tomonga qarashi (odam o'qida).
export function reach(T, man, k, to, pole = [k ? 0.6 : -0.6, -1, -0.4], most = 0.985) {
  const [arm, fore] = man.arms[k];
  const v = (man.tmp ||= Array.from({ length: 6 }, () => new T.Vector3()));
  const [q1, q2] = (man.turn ||= [man.quaternion.clone(), man.quaternion.clone()]);
  man.updateMatrixWorld(true);
  const goal = v[0].set(...to);
  arm.parent.worldToLocal(goal).sub(arm.position);
  const [a, b] = [fore.position.length(), man.hands[k].position.length() + 0.05];
  const d = Math.min(goal.length(), (a + b) * most);
  const bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b))));
  goal.normalize();
  v[1].set(0, -a - b * Math.cos(bend), b * Math.sin(bend)).normalize();
  q1.setFromUnitVectors(v[1], goal);
  // Tirsakni kerakli tomonga aylantirish
  const elbow = v[2].set(0, -1, 0).applyQuaternion(q1);
  elbow.addScaledVector(goal, -elbow.dot(goal));
  const want = v[3].set(...pole);
  want.addScaledVector(goal, -want.dot(goal));
  if (elbow.lengthSq() > 1e-5 && want.lengthSq() > 1e-5) {
    elbow.normalize();
    want.normalize();
    q2.setFromAxisAngle(goal, Math.atan2(v[4].crossVectors(elbow, want).dot(goal), elbow.dot(want)));
    q1.premultiply(q2);
  }
  arm.quaternion.copy(q1);
  fore.rotation.set(-bend, 0, 0);
}
// Yugurish: tos va ko'krak teskari buriladi, tizza orqaga ko'tariladi. k - kuchi (0 turadi, 1 yuguradi).
export function jog(man, phase, k = 1) {
  const s = Math.sin(phase);
  man.legs.forEach(([thigh, shin], i) => {
    const p = phase + (i ? Math.PI : 0);
    const swing = Math.sin(p);
    thigh.rotation.set((-0.32 - swing * 0.82) * k, 0, 0);
    shin.rotation.x = (0.35 + Math.max(0, Math.cos(p + 0.35)) ** 1.4 * 1.65) * k + 0.03;
    man.feet[i].rotation.x = (Math.max(0, -swing) * 0.55 - 0.08) * k;
  });
  man.arms.forEach(([arm, fore], i) => {
    const swing = i ? s : -s;
    arm.rotation.set((swing * 0.85 + 0.12) * k, 0, (i ? 1 : -1) * (0.13 + 0.05 * k));
    fore.rotation.set((-1.45 + swing * 0.3) * k - 0.14, 0, 0);
  });
  man.hips.rotation.set(0, s * 0.16 * k, 0);
  man.belly.rotation.set(0.13 * k, -s * 0.2 * k, 0);
  man.chest.rotation.set(0.05 * k, -s * 0.16 * k, 0);
  man.head.rotation.set(-0.12 * k, s * 0.16 * k, 0);
  if (man.tail) man.tail.rotation.set(0.45 * k + Math.abs(s) * 0.2 * k, 0, s * 0.35 * k);
}
// Tik turish: nafas oladi, og'irligini almashtiradi.
export function idle(man, now, seed = 0) {
  const [a, b] = [Math.sin(now / 900 + seed), Math.sin(now / 1700 + seed)];
  man.legs.forEach(([thigh, shin], i) => {
    thigh.rotation.set(-0.05, 0, (i ? 1 : -1) * 0.07 - b * 0.03);
    shin.rotation.x = 0.1;
    man.feet[i].rotation.x = 0;
  });
  man.arms.forEach(([arm, fore], i) => {
    arm.rotation.set(0.05 + a * 0.02, 0, (i ? 1 : -1) * (0.16 + a * 0.015));
    fore.rotation.set(-0.28, 0, 0);
  });
  man.hips.rotation.set(0, b * 0.04, b * 0.03);
  man.belly.rotation.set(0.02 + a * 0.012, 0, -b * 0.04);
  man.chest.rotation.set(a * 0.015, 0, 0);
  man.head.rotation.set(0, b * 0.12, 0);
  if (man.tail) man.tail.rotation.set(0.05, 0, b * 0.06);
}
// Tomoshabinlar uchun yengil gavdalar: [ko'ylak, qolgani] shakllari, to'rt xil odam.
export function fanShapes(T) {
  return ['m', 'f'].flatMap((key) => [0, 1].map((n) => {
    const p = store[key].parts[`muxlis${n}`];
    const cut = (shirt) => {
      const g = new T.BufferGeometry();
      const [pos, nor, col] = [[], [], []];
      const tones = [key === 'f' ? '#e3ae8c' : '#cf9670', '#ffffff', '#39415f', key === 'f' ? '#3a2014' : '#1c1512', '#e8e8e8', '#ffffff', '#ffffff', '#fff', '#222', '#000'].map((x) => new T.Color(x));
      for (let k = 0; k < p.tri.length; k += 3) {
        const f = [p.tri[k], p.tri[k + 1], p.tri[k + 2]];
        if ((p.kind[f[0]] === 1) !== shirt) continue;
        for (const i of f) {
          const t = p.tone[i] / 160;
          const c = tones[p.kind[i]];
          pos.push(...[0, 1, 2].map((q) => (p.pos[i * 3 + q] / 32767) * 2.4));
          nor.push(...[0, 1, 2].map((q) => p.nor[i * 3 + q] / 127));
          col.push(c.r * t, c.g * t, c.b * t);
        }
      }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3));
      return g;
    };
    return [cut(true), cut(false)];
  }));
}
