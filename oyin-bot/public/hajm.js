// Hajmli (3D) sahna uchun umumiy: kutubxonani yuklash, yorug'lik, soya, kamera va sifatni telefonga moslash.
// WebGL bo'lmasa, sekin bo'lsa yoki odam xohlamasa, o'yin avvalgi tekis ko'rinishda qoladi.
import { stage, still } from './canvas.js';
import { people, MODELS } from './odam.js';

const KEY = 'oyin-3d';
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
// Tekis ko'rinish faqat doskalarda tanlanadi (2D tugmasi o'sha yerda), boshqa o'yinlarga ta'sir qilmaydi.
export const wanted = () => read() !== 'tekis';
export function prefer(on) {
  try {
    localStorage.setItem(KEY, on ? '1' : 'tekis');
  } catch {
    // saqlash taqiqlangan
  }
}
export const testing = () => read() === 'sinov';
const test = testing; // sinovda videokartasiz ham chizilsin
// Ochildimi yoki yo'qmi: serverga faqat natija boradi, shunda muammo ko'rinadi.
const told = new Set();
export function tell(how) {
  if (told.has(how)) return;
  told.add(how);
  fetch(`3d?r=${encodeURIComponent(how)}`).catch(() => {});
}
let able;
export function works() {
  if (able !== undefined) return able;
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return (able = Boolean(gl));
}
const LIB = './three-188-3.js';
let lib = null;
export function three() {
  if (!works()) {
    tell('webgl-yoq');
    return Promise.resolve(null);
  }
  // Internet uzilib qolsa yana bir urinadi (brauzer yiqilgan manzilni eslab qolishi mumkin, shu uchun boshqa manzil).
  lib ||= import(LIB).catch(() => new Promise((r) => setTimeout(r, 1500)).then(() => import(`${LIB}?2`))).catch((e) => {
    tell(`yuklanmadi ${e.message}`);
    return (lib = null);
  });
  return lib;
}
// Katta fayllarni oldindan telefon xotirasiga oladi: o'yin ochilganda 3D darrov chiqadi.
export async function warm(all = true) {
  if (navigator.connection?.saveData || !works()) return;
  for (const file of [LIB, ...(all ? MODELS : [])]) await fetch(file).then((r) => r.arrayBuffer()).catch(() => {});
}
// 3D yuklanguncha maydon ustida turadigan yozuv.
export function loading() {
  const tag = document.createElement('div');
  tag.className = 'soon';
  tag.textContent = '3D yuklanmoqda...';
  setTimeout(() => tag.isConnected && tell('sekin yuklanyapti'), 8000);
  return tag;
}

let live = null; // bir vaqtda bitta sahna: telefon xotirasi tejaladi
const LEVELS = [2, 1.5, 1.1, 0.8];

// gl - bo'sh canvas. lost() - videokarta uzilsa yoki telefon ulgurmasa chaqiriladi.
export function world(T, gl, lost, { fov = 38, area = 12, soft = 1024, keep = false, most = 2, beside = false } = {}) {
  if (!beside) live?.end(); // beside - doska yonidagi kichik sahna: asosiysiga tegmaydi
  const out = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  out.toneMapping = T.NeutralToneMapping;
  out.shadowMap.enabled = true;
  out.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(fov, 1, 0.1, 600);
  const maker = new T.PMREMGenerator(out);
  scene.environment = maker.fromScene(new T.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  maker.dispose();
  const sun = new T.DirectionalLight('#fff1da', 2.1);
  sun.position.set(-area * 0.6, area * 1.5, area * 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(soft, soft);
  Object.assign(sun.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 0.1, far: area * 5 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = area * 0.002;
  scene.add(sun, sun.target, new T.HemisphereLight('#dfeaff', '#4a3a55', 0.45));

  const w = { T, scene, camera, sun, out, gl };
  let level = test() ? 1 : 0;
  let slow = 0;
  let last = 0;
  let size = '';
  const ray = new T.Raycaster();
  const spot = new T.Vector2();
  const flat = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const dead = () => {
    if (live !== w && !beside) return;
    tell('uzildi');
    lost();
  };
  gl.addEventListener('webglcontextlost', dead);
  w.resize = (x, y) => {
    const k = Math.min(LEVELS[level], most, devicePixelRatio || 1);
    if (!x || !y || size === `${x},${y},${k}`) return;
    size = `${x},${y},${k}`;
    out.setPixelRatio(k);
    out.setSize(x, y, false);
    camera.aspect = x / y;
    camera.updateProjectionMatrix();
    w.sized?.(x, y);
  };
  // Sahna ichida boshqa narsa suratga olingach, o'lcham qaytadi va kadr darrov qayta chiziladi (ekran yalt etmaydi).
  w.renew = () => {
    const [x, y] = size.split(',').map(Number);
    size = '';
    if (x) w.render(x, y);
  };
  w.render = (x, y) => {
    w.resize(x, y);
    out.render(scene, camera);
  };
  w.slower = () => level < LEVELS.length - 1 && Boolean(++level);
  // Kadrlar siyraklashsa avval aniqlik, keyin soya kamayadi, bo'lmasa tekis ko'rinishga qaytadi.
  w.pace = (now) => {
    const gap = now - last;
    last = now;
    if (test() || gap > 400) return;
    slow = Math.max(0, slow + (gap > 27 ? 1 : -0.5));
    if (slow < 32) return;
    slow = 0;
    // Uchinchi pog'onada bezak yog'dulari ham o'chadi: o'yin silliq yursin.
    if (level === 1) for (const m of w.extra || []) m.visible = false;
    if (level < LEVELS.length - 1) level++;
    else if (sun.castShadow) sun.castShadow = false;
    else if (gap > 110 && !keep) {
      tell('sekin');
      lost();
    }
  };
  // Ekrandagi nuqta (0..1) -> y balandlikdagi tekislikdagi joy.
  w.ground = (x, y, high = 0) => {
    flat.constant = -high;
    ray.setFromCamera(spot.set(x * 2 - 1, 1 - y * 2), camera);
    return ray.ray.intersectPlane(flat, new T.Vector3());
  };
  w.hit = (x, y, list) => {
    ray.setFromCamera(spot.set(x * 2 - 1, 1 - y * 2), camera);
    return ray.intersectObjects(list, true)[0];
  };
  const pin = new T.Vector3();
  // Sahnadagi joy -> ekrandagi piksel.
  w.screen = (x, y, z, W, H) => {
    pin.set(x, y, z).project(camera);
    return [((pin.x + 1) / 2) * W, ((1 - pin.y) / 2) * H];
  };
  // Kamera shu nuqtalar ekranga aynan sig'adigan qilib qo'yiladi. dir - qayerdan qarash.
  w.fit = (points, dir, pad = 0.97) => {
    const to = new T.Vector3();
    const way = new T.Vector3(...dir).normalize();
    const list = points.map((p) => new T.Vector3(...p));
    list.forEach((p) => to.add(p));
    to.divideScalar(list.length);
    let far = 30;
    for (let k = 0; k < 24; k++) {
      camera.position.copy(to).addScaledVector(way, far);
      camera.lookAt(to);
      camera.updateMatrixWorld();
      let [l, r, b, t] = [9, -9, 9, -9];
      for (const p of list) {
        pin.copy(p).project(camera);
        [l, r, b, t] = [Math.min(l, pin.x), Math.max(r, pin.x), Math.min(b, pin.y), Math.max(t, pin.y)];
      }
      far *= 1 + (Math.max(r - l, t - b) / 2 / pad - 1) * 0.8;
      const up = Math.tan((camera.fov * Math.PI) / 360) * far;
      to.addScaledVector(pin.setFromMatrixColumn(camera.matrixWorld, 0), ((l + r) / 2) * up * camera.aspect * 0.8);
      to.addScaledVector(pin.setFromMatrixColumn(camera.matrixWorld, 1), ((b + t) / 2) * up * 0.8);
    }
    camera.position.copy(to).addScaledVector(way, far);
    camera.lookAt(to);
    camera.updateMatrixWorld();
  };
  // Oynadan qaragandek: z = 0 dagi W x H to'rtburchak ekranga aynan mos tushadi, qolgani hajmli ko'rinadi.
  // Shu sabab tekis canvasdagi yozuv va barmoq hisobi o'zgarmaydi. up, side - ko'z qayerda turgani, rise - tepadan qo'shimcha joy.
  w.glass = (W, H, { up = 0, side = 0, far = 20, rise = 0 } = {}) => {
    camera.position.set(side, up, far);
    camera.rotation.set(0, 0, 0);
    const k = 1 / far;
    camera.projectionMatrix.makePerspective((-W / 2 - side) * k, (W / 2 - side) * k, (H / 2 + rise - up) * k, (-H / 2 - up) * k, 1, 200);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  };
  w.end = () => {
    if (live === w) live = null;
    gl.removeEventListener('webglcontextlost', dead);
    out.dispose();
    out.forceContextLoss();
  };
  if (!beside) live = w;
  tell(`ochildi ${Math.round(performance.now() / 1000)}s`); // sahifa ochilgandan beri necha soniya kutildi
  return w;
}

// Harakatli o'yin maydoni: tagida 3D canvas, ustida yozuvlar uchun tekis canvas.
// flat(ctx, w, h, now, w3) - w3 bo'lsa faqat yozuvlarni chizadi. build(w3) - sahnani quradi.
export function stage3(cls, label, ratio, flat, build, options) {
  const gl = document.createElement('canvas');
  gl.className = 'deep';
  const el = stage(cls, label, ratio, (ctx, w, h, now) => {
    const w3 = el.w3;
    if (w3) {
      ctx.clearRect(0, 0, w, h);
      w3.pace(now);
      w3.resize(w, h);
    }
    flat(ctx, w, h, now, w3);
  });
  if (options?.sharp) el.sharp = options.sharp;
  el.box = document.createElement('div');
  el.box.className = 'arena-box';
  const soon = loading();
  el.box.append(gl, el, soon);
  Promise.all([three(), options?.people && people(), options?.more?.()]).then(([T, , more]) => {
    soon.remove();
    if (!T || more === false) return;
    try {
      const w3 = world(T, gl, () => {
        el.w3 = null;
        el.box.classList.remove('d3');
      }, options);
      build(w3);
      el.w3 = w3;
      el.box.classList.add('d3');
    } catch (e) {
      tell(`xato ${e.message}`);
    }
  });
  return el;
}

// ---------- Tayyor qismlar ----------
export const paint = (T, color, rough = 0.5, more) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...more });
export function mesh(T, shape, look, at = [0, 0, 0], shade = true) {
  const m = new T.Mesh(shape, look);
  m.position.set(...at);
  m.castShadow = shade;
  m.receiveShadow = true;
  return m;
}
// Bir nechta shaklni bittaga yig'adi (chizish tezlashadi). list: [[shakl, [x, y, z], [aylanish]]...]
export function weld(T, list) {
  const ready = list.map(([shape, at = [0, 0, 0], turn]) => {
    let s = shape.index ? shape.toNonIndexed() : shape.clone();
    for (const name of Object.keys(s.attributes)) if (!['position', 'normal', 'uv'].includes(name)) s.deleteAttribute(name);
    if (turn) s.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
    return s.translate(...at);
  });
  return T.mergeGeometries(ready);
}
export function picture(T, w, h, draw) {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);

// Odamcha: oyoq-qo'llari bo'g'imli. Bo'yi ~1.8. look: { coat, pants, skin, hair, girl, gloves }
export function person(T, { coat = '#ff8a3d', pants = '#2f3b66', skin = '#f3c39c', hair = '#2b2130', girl = false, gloves = null, shoes = '#ffffff' } = {}) {
  const body = new T.Group();
  const [c, p, s, h] = [coat, pants, skin, hair].map((x) => paint(T, x, 0.75));
  const chest = mesh(T, new T.CapsuleGeometry(0.2, 0.34, 6, 14), c, [0, 1.17, 0]);
  chest.scale.z = 0.72;
  const hips = mesh(T, new T.SphereGeometry(0.19, 14, 10), p, [0, 0.9, 0]);
  hips.scale.z = 0.8;
  const head = new T.Group();
  head.position.y = 1.52;
  head.add(mesh(T, new T.CylinderGeometry(0.07, 0.08, 0.14, 10), s, [0, 0, 0]), mesh(T, new T.SphereGeometry(0.19, 18, 14), s, [0, 0.2, 0]));
  const cap = mesh(T, new T.SphereGeometry(0.205, 18, 12, 0, 7, 0, 1.75), h, [0, 0.215, -0.018]);
  cap.rotation.x = -0.35;
  head.add(cap);
  if (girl) {
    const tail = new T.Group();
    tail.position.set(0, 0.3, -0.19);
    tail.add(mesh(T, new T.CapsuleGeometry(0.07, 0.26, 4, 10), h, [0, -0.18, -0.05]), mesh(T, new T.TorusGeometry(0.06, 0.025, 8, 14), paint(T, '#ff5fa2'), [0, -0.01, 0]));
    head.add(tail);
    body.tail = tail;
  }
  for (const x of [-0.07, 0.07]) head.add(mesh(T, new T.SphereGeometry(0.024, 8, 8), paint(T, '#241a1a', 0.3), [x, 0.22, 0.175], false));
  const limb = (x, y, r, long, look, end, tip) => {
    const top = new T.Group();
    top.position.set(x, y, 0);
    top.add(mesh(T, new T.CapsuleGeometry(r, long, 4, 10), look, [0, -long / 2, 0]));
    const low = new T.Group();
    low.position.y = -long - r * 0.4;
    low.add(mesh(T, new T.CapsuleGeometry(r * 0.88, long * 0.9, 4, 10), end, [0, -long / 2, 0]), tip);
    top.add(low);
    body.add(top);
    return [top, low];
  };
  const hand = () => (gloves ? mesh(T, new T.SphereGeometry(0.115, 12, 10), paint(T, gloves, 0.6), [0, -0.32, 0]) : mesh(T, new T.SphereGeometry(0.066, 10, 8), s, [0, -0.29, 0]));
  const foot = () => mesh(T, new T.RoundedBoxGeometry(0.13, 0.1, 0.27, 2, 0.04), paint(T, shoes, 0.5), [0, -0.42, 0.055]);
  body.arms = [-1, 1].map((k) => limb(k * 0.27, 1.38, 0.062, 0.24, c, gloves ? c : s, hand()));
  body.legs = [-1, 1].map((k) => limb(k * 0.1, 0.88, 0.082, 0.34, p, p, foot()));
  body.add(chest, hips, head);
  body.head = head;
  body.chest = chest;
  return body;
}
// Yugurish holati: phase - qadam, k - kuchi (0 turadi).
export function stride(man, phase, k = 1) {
  const s = Math.sin(phase) * k;
  man.legs.forEach(([top, low], i) => {
    const w = i ? -s : s;
    top.rotation.x = -w * 0.95;
    low.rotation.x = (0.25 + Math.max(0, Math.cos(phase + (i ? Math.PI : 0))) * 1.25) * k;
  });
  man.arms.forEach(([top, low], i) => {
    top.rotation.x = (i ? s : -s) * 0.95;
    top.rotation.z = (i ? 1 : -1) * 0.12;
    low.rotation.x = -1.35 * k - 0.1;
  });
  man.rotation.x = 0.13 * k;
  if (man.tail) man.tail.rotation.set(0.35 * k + Math.abs(s) * 0.2, 0, s * 0.4);
}
export { still };
