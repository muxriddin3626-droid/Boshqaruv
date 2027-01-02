// Koʻp odamli jonli sahnalar: "mafiya" - hamma bitta stol atrofida, "bilimdon" va "harf" - ishtirokchilar qator oʻtiradi.
// Sahna faqat chizadi. Ism, ochko va bosish avvalgi joy tugmalarida (ular odamning ustiga qoʻyiladi), 3D ochilmasa hammasi eskicha.
import { three, works, world, paint, mesh, picture, still, tell } from './hajm.js';
import { halo, sparks } from './muhit.js';
import { people } from './odam.js';
import { living, MOODS } from './tirik3.js';

const HIGH = 0.76; // stol yuzi
const DARK = '#1c0f16';

// Mafiya stoli: toʻrda uch kishi, qolganlari ikki yonda. Men kamera tomondaman.
function round(n) {
  const k = Math.max(1, (n - 3) / 2);
  const long = 0.5 + k * 0.66;
  const list = [];
  for (let q = k - 1; q >= 0; q--) list.push([-0.92, -long / 2 + 0.46 + q * 0.66, 1.05 - q * 0.05]);
  list.push([-0.6, -long / 2 - 0.34, 0.12], [0, -long / 2 - 0.4, 0], [0.6, -long / 2 - 0.34, -0.12]);
  for (let q = 0; q < k; q++) list.push([0.92, -long / 2 + 0.46 + q * 0.66, -1.05 + q * 0.05]);
  return { list, long };
}

const grain = (T, near, far) => picture(T, 512, 512, (c) => {
  const g = c.createRadialGradient(256, 200, 30, 256, 256, 400);
  g.addColorStop(0, near);
  g.addColorStop(1, far);
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 512);
});
const load = (svg) => new Promise((ok) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => ok(null);
  img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1170" height="516" '))}`;
});

function mafiya(w, n, views) {
  const { T, scene } = w;
  const { list, long } = round(n);
  const mid = 0.12;
  const wood = paint(T, '#5b2f1b', 0.45);
  scene.add(mesh(T, new T.RoundedBoxGeometry(1.36, 0.09, long + 0.5, 4, 0.04), wood, [0, HIGH - 0.05, mid]),
    mesh(T, new T.RoundedBoxGeometry(1.18, 0.02, long + 0.32, 2, 0.01), paint(T, '#ffffff', 0.85, { map: grain(T, '#a3263f', '#4a0d1f') }), [0, HIGH - 0.004, mid], false));
  const floor = new T.Mesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), paint(T, '#ffffff', 0.9, { map: grain(T, '#5a3324', DARK) }));
  scene.add(floor);
  // Orqada katta deraza: kunduzi shahar, kechasi oy.
  const pane = new T.MeshBasicMaterial({ toneMapped: false });
  const back = -long / 2 - 1.5;
  const glass = new T.Mesh(new T.PlaneGeometry(4.6, 2.03), pane);
  glass.position.set(0, 1.55, back);
  scene.add(glass, mesh(T, new T.BoxGeometry(7, 4, 0.1), paint(T, '#3d1a2a', 0.9), [0, 1.2, back - 0.09], false));
  for (const x of [-2.3, -0.78, 0.78, 2.3]) scene.add(mesh(T, new T.BoxGeometry(0.06, 2.1, 0.08), wood, [x, 1.55, back + 0.03], false));
  for (const y of [0.52, 2.58]) scene.add(mesh(T, new T.BoxGeometry(4.7, 0.08, 0.1), wood, [0, y, back + 0.03], false));
  const art = views.map((v) => {
    const t = new T.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 4, height: 4 }));
    load(v).then((img) => {
      if (!img) return;
      t.dispose();
      const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 452 });
      c.getContext('2d').drawImage(img, 0, 0, 1024, 452);
      t.image = c;
      t.colorSpace = T.SRGBColorSpace;
      t.needsUpdate = true;
    });
    return t;
  });
  // Shamlar: kechasi stolni shular yoritadi.
  const flames = [];
  const candles = n > 5 ? [-long / 4, long / 4] : [0];
  for (const z of candles) {
    scene.add(mesh(T, new T.CylinderGeometry(0.07, 0.085, 0.025, 24), paint(T, '#d9a441', 0.3, { metalness: 0.6 }), [0, HIGH + 0.015, mid + z]), mesh(T, new T.CylinderGeometry(0.024, 0.026, 0.15, 16), paint(T, '#fff3dc', 0.6), [0, HIGH + 0.1, mid + z]));
    const fire = mesh(T, new T.SphereGeometry(0.016, 12, 10), new T.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }), [0, HIGH + 0.2, mid + z], false);
    fire.scale.y = 1.9;
    const glow = halo(w, '#ffa94a', 0.7, [0, HIGH + 0.2, mid + z], 0.6);
    glow.material.depthTest = false; // stol yogʻduni kesib qoʻymasin
    scene.add(fire, glow);
    flames.push([fire, glow]);
  }
  const lamp = new T.DirectionalLight('#ffa860', 0); // sham yogʻdusi: old va tepadan
  lamp.position.set(0.4, 1.6, 2.4);
  const pool = halo(w, '#ff9a45', [1.5, long + 0.7], [0, HIGH + 0.012, mid], 0, true);
  scene.add(lamp, pool);
  const sky = scene.children.find((x) => x.isHemisphereLight);
  let dark = null;
  const seat = (i) => {
    const [x, z, turn] = list[i];
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    const cloth = paint(T, '#7d2338', 0.75);
    g.add(mesh(T, new T.RoundedBoxGeometry(0.5, 0.62, 0.09, 4, 0.04), cloth, [0, 0.84, -0.22]), mesh(T, new T.RoundedBoxGeometry(0.5, 0.09, 0.46, 3, 0.035), cloth, [0, 0.44, 0]));
    // Chiqib ketgan odam oʻrnida atirgul qoladi.
    const rose = new T.Group();
    const stem = mesh(T, new T.CylinderGeometry(0.006, 0.006, 0.24, 6), paint(T, '#2f7d3f', 0.7), [0, 0.012, 0]);
    stem.rotation.x = Math.PI / 2;
    rose.add(stem, mesh(T, new T.SphereGeometry(0.036, 14, 10), paint(T, '#d3123a', 0.5), [0, 0.03, 0.13]), mesh(T, new T.TorusGeometry(0.03, 0.013, 8, 18), paint(T, '#f0405f', 0.5), [0, 0.032, 0.14]));
    rose.position.set(0, HIGH + 0.012, 0.42);
    rose.rotation.y = 0.8;
    rose.visible = false;
    g.add(rose);
    scene.add(g);
    return { group: g, rose, tag: [0, i === (n - 1) / 2 ? 1.76 : 1.52, 0] };
  };
  const front = long / 2 + mid;
  return {
    seat, sit: true, mine: [0, 1.2, front + 1.1],
    see: () => w.fit([...list.map(([x, z]) => [x * 1.22, x ? 1.62 : 1.84, z]), [-0.72, HIGH - 0.05, front + 0.1], [0.72, HIGH - 0.05, front + 0.1]], [0, n > 5 ? 0.86 : 0.7, 1], 0.97),
    light(night, dt) {
      const to = night ? 1 : 0;
      dark = dark === null ? to : dark + (to - dark) * (1 - Math.exp(-dt * 2.6));
      const mix = (a, b) => a + (b - a) * dark;
      w.sun.intensity = mix(2.3, 0.35);
      w.sun.color.setRGB(mix(1, 0.45), mix(0.9, 0.55), mix(0.76, 1));
      sky.intensity = mix(0.75, 0.28);
      scene.environmentIntensity = mix(0.5, 0.13);
      lamp.intensity = mix(0.2, 1.05) * (still ? 1 : 1 + Math.sin(performance.now() / 90) * 0.05 + Math.sin(performance.now() / 37) * 0.03);
      pool.material.opacity = mix(0, 0.42);
      pane.map = art[night ? 0 : 1];
      pane.color.setScalar(night ? 0.8 : 0.72);
      pane.needsUpdate = true;
      flames.forEach(([fire, glow], k) => {
        fire.scale.y = 1.9 + Math.sin(performance.now() / 70 + k * 2) * 0.25;
        glow.material.opacity = mix(0.18, 0.6);
        glow.scale.setScalar(mix(0.25, 0.7));
      });
    },
  };
}

// Studiya: har kimning oldida oʻz stoli. bilimdon - tugma va chiroq, harf - qogʻoz va qalam.
function studio(w, n, kind) {
  const { T, scene } = w;
  const quiz = kind === 'bilimdon';
  const [tone, deep, line] = quiz ? ['#7a55f0', '#1b1152', '#ffd257'] : ['#2fb3a6', '#0c3a4c', '#ffe08a'];
  const step = n > 2 ? 0.68 : 0.82;
  const wide = (n - 1) * step;
  const back = new T.Mesh(new T.PlaneGeometry(9, 4.5), new T.MeshBasicMaterial({ toneMapped: false, map: picture(T, 1024, 512, (c, a, b) => {
    const g = c.createRadialGradient(a / 2, b * 0.56, 20, a / 2, b * 0.56, a * 0.42);
    g.addColorStop(0, tone);
    g.addColorStop(1, deep);
    c.fillStyle = g;
    c.fillRect(0, 0, a, b);
    if (quiz) {
      // Sahna nurlari va lampochkalar
      for (let k = -4; k <= 4; k++) {
        const x = a / 2 + k * 95;
        const f = c.createLinearGradient(0, 0, 0, b);
        f.addColorStop(0, 'rgba(255, 255, 255, .2)');
        f.addColorStop(1, 'rgba(255, 255, 255, 0)');
        c.fillStyle = f;
        c.beginPath();
        c.moveTo(x - 6, 0);
        c.lineTo(x + 6, 0);
        c.lineTo(x + k * 40 + 46, b);
        c.lineTo(x + k * 40 - 46, b);
        c.fill();
      }
      for (const r of [150, 205]) for (let k = 0; k <= 26; k++) {
        const q = Math.PI + (k / 26) * Math.PI;
        c.fillStyle = k % 2 ? '#ffd257' : '#ff7ac0';
        c.shadowColor = c.fillStyle;
        c.shadowBlur = 12;
        c.beginPath();
        c.arc(a / 2 + Math.cos(q) * r * 1.7, 330 + Math.sin(q) * r, 5, 0, 7);
        c.fill();
      }
    } else {
      // Kitob javonlari va harflar
      const books = ['#e76f51', '#f4a261', '#e9c46a', '#8ecae6', '#c77dff', '#ff8fab', '#90be6d'];
      for (const y of [150, 235, 320]) {
        for (let x = 200, k = y; x < 824; k++) {
          const u = 12 + ((k * 7) % 5) * 3;
          const h = 48 + ((k * 11) % 5) * 6;
          c.fillStyle = books[(k * 5) % 7];
          c.globalAlpha = 0.75;
          c.fillRect(x, y - h, u - 2, h);
          x += u;
        }
        c.globalAlpha = 1;
        c.fillStyle = '#5b3a22';
        c.fillRect(190, y, 644, 9);
      }
      c.font = '900 54px Nunito, sans-serif';
      c.fillStyle = 'rgba(255, 255, 255, .22)';
      ['A', 'Oʻ', 'B', 'Sh', 'D', 'Gʻ'].forEach((s, k) => c.fillText(s, k < 3 ? 60 + (k % 2) * 60 : 850 + (k % 2) * 70, 130 + (k % 3) * 100));
    }
  }) }));
  back.position.set(0, 1.35, -1.5);
  scene.add(back);
  scene.add(new T.Mesh(new T.PlaneGeometry(9, 6).rotateX(-Math.PI / 2), paint(T, '#ffffff', 0.35, { map: grain(T, tone, deep) })));
  w.sun.intensity = 2.3;
  return {
    sit: !quiz,
    seat(i) {
      const g = new T.Group();
      g.position.set((i - (n - 1) / 2) * step, 0, 0);
      scene.add(g);
      const out = { group: g, tag: [0, quiz ? 0.76 : 0.64, 0.62] };
      if (quiz) {
        const top = 1.03;
        const lit = paint(T, tone, 0.4, { emissive: tone, emissiveIntensity: 0.25 });
        g.add(mesh(T, new T.RoundedBoxGeometry(0.6, top - 0.04, 0.34, 4, 0.05), lit, [0, (top - 0.04) / 2, 0.42]), mesh(T, new T.RoundedBoxGeometry(0.64, 0.05, 0.42, 4, 0.024), paint(T, line, 0.3, { metalness: 0.4 }), [0, top - 0.025, 0.42]));
        const knob = paint(T, '#e0203f', 0.3, { emissive: '#e0203f', emissiveIntensity: 0.2 });
        const key = mesh(T, new T.CylinderGeometry(0.052, 0.056, 0.05, 26), knob, [0, top + 0.02, 0.42]);
        g.add(key, mesh(T, new T.CylinderGeometry(0.07, 0.075, 0.02, 26), paint(T, '#f2f2f6', 0.3), [0, top + 0.008, 0.42]));
        Object.assign(out, { lit, knob, key, high: top });
      } else {
        g.add(mesh(T, new T.RoundedBoxGeometry(step - 0.05, 0.07, 0.5, 4, 0.03), paint(T, '#c98d56', 0.5), [0, HIGH - 0.035, 0.46]), mesh(T, new T.RoundedBoxGeometry(step - 0.11, 0.68, 0.08, 4, 0.03), paint(T, '#e9b98a', 0.55), [0, 0.38, 0.6]));
        g.add(mesh(T, new T.RoundedBoxGeometry(0.44, 0.6, 0.07, 4, 0.03), paint(T, '#ff9d6b', 0.7), [0, 0.88, -0.2]));
        const page = mesh(T, new T.BoxGeometry(0.22, 0.006, 0.17), paint(T, '#ffffff', 0.8), [0.06, HIGH + 0.004, 0.47], false);
        page.rotation.y = 0.12;
        const pen = mesh(T, new T.CylinderGeometry(0.006, 0.006, 0.15, 8), paint(T, '#ffcf33', 0.5));
        g.add(page, pen);
        Object.assign(out, { pen, high: HIGH });
      }
      return out;
    },
    mine: [0, 1.4, 4],
    see: () => w.fit([[-wide / 2 - 0.33, quiz ? 0.62 : 0.42, 0.6], [wide / 2 + 0.33, quiz ? 0.62 : 0.42, 0.6], [0, quiz ? 1.84 : 1.5, 0]], [0, 0.2, 1], 0.99),
    light() {},
  };
}

// Shlyapa: mafiya aʼzosi (faqat menga maʼlum boʻlsa).
function fedora(T) {
  const g = new T.Group();
  const felt = paint(T, '#14111c', 0.8);
  const turned = (list) => new T.LatheGeometry(list.map(([x, y]) => new T.Vector2(x, y)), 32);
  g.add(mesh(T, turned([[0, 0.125], [0.07, 0.13], [0.1, 0.105], [0.112, 0.02], [0.118, 0], [0.2, 0.012], [0.205, 0.004], [0.118, -0.012]]), felt), mesh(T, new T.CylinderGeometry(0.114, 0.118, 0.032, 32), paint(T, '#c51f3f', 0.6), [0, 0.02, 0]));
  felt.side = T.DoubleSide;
  return g;
}

// n - sahnada koʻrinadigan odamlar soni. again() - 3D ochilganda yoki yopilganda ekran qayta chizilsin.
export function gathering(kind, n, again, views) {
  const el = document.createElement('div');
  el.className = `davra3 dv-${kind} dn${n}`;
  const gl = document.createElement('canvas');
  gl.setAttribute('aria-hidden', 'true');
  const tags = document.createElement('div');
  tags.className = 'dv-tags';
  el.append(gl, tags);
  el.on = false;
  el.dead = false;
  let [w, set, T] = [null, null, null];
  let spark = null;
  const seats = []; // { key, spot, body, data }
  let night = false;
  let running = false;
  let [last, drawn] = [0, 0];
  let started = false;

  const stop = () => {
    if (el.dead) return;
    el.on = false;
    el.dead = true;
    w?.end();
    again();
  };
  async function open() {
    if (started || !works()) return;
    started = true;
    const [lib, real] = await Promise.all([three(), people()]);
    if (!lib || !real || el.dead) return;
    T = lib;
    try {
      w = world(T, gl, stop, { fov: 30, area: 3, soft: n > 5 ? 512 : 1024, most: n > 5 ? 1.5 : 2 });
      set = kind === 'mafiya' ? mafiya(w, n, views) : studio(w, n, kind);
      w.sized = () => {
        set.see();
        place();
      };
      spark = sparks(w, { max: 90, size: 0.09 });
      for (let i = 0; i < n; i++) seats[i] = { ...seats[i], spot: set.seat(i) };
      el.on = true;
      again();
    } catch (e) {
      tell(`xato ${e.message}`);
      stop();
    }
  }
  // Ismlar odamning ustida turadi: joy tugmasi ekrandagi nuqtaga koʻchiriladi.
  function place() {
    const [W, H] = [gl.clientWidth, gl.clientHeight];
    if (!w || !W) return;
    seats.forEach((s) => {
      if (!s.tag || !s.spot) return;
      const at = s.spot.group.localToWorld(new T.Vector3(...s.spot.tag));
      const [x, y] = w.screen(at.x, at.y, at.z, W, H);
      const half = Math.min(s.tag.offsetWidth / 2, W / 2);
      s.tag.style.left = `${Math.max(half + 2, Math.min(W - half - 2, x))}px`;
      s.tag.style.top = `${Math.max(12, y)}px`;
    });
  }
  function body(s, i) {
    const { girl, seat, hat, gone } = s.data;
    const key = `${girl}${seat}`;
    if (s.key !== key) {
      if (s.body) s.spot.group.remove(s.body.box);
      s.key = key;
      s.body = living(T, { girl, seat, sit: set.sit });
      s.body.box.position.y = (s.spot.high || HIGH) - s.body.desk;
      s.spot.group.add(s.body.box);
      s.hat = null;
    }
    if (hat && !s.hat) {
      s.hat = fedora(T);
      s.hat.position.set(0, 0.13, 0.015);
      s.hat.rotation.x = -0.12;
      s.body.man.head.add(s.hat);
    }
    if (s.hat) s.hat.visible = Boolean(hat);
    s.body.box.visible = !gone;
    if (s.spot.rose) s.spot.rose.visible = Boolean(gone);
    if (i === n) return;
    const { lamp } = s.data;
    if (s.spot.knob) {
      s.spot.knob.emissiveIntensity = lamp ? 1.6 : 0.2;
      s.spot.lit.emissive.set({ good: '#1fd36a', bad: '#e0203f', on: '#ffb52e' }[lamp] || '#7a55f0');
      s.spot.lit.emissiveIntensity = lamp ? 0.7 : 0.25;
      s.spot.key.position.y = s.spot.high + (lamp ? 0.005 : 0.02);
    }
  }
  const head = (i) => {
    if (i === null || i === undefined) return set.mine;
    const s = seats[i];
    return s?.body ? s.body.man.head.getWorldPosition(new T.Vector3()).toArray() : set.mine;
  };
  const loop = (now) => {
    if (!el.isConnected || el.dead || document.hidden) {
      running = false;
      return;
    }
    requestAnimationFrame(loop);
    w.pace(now);
    if (el.dead || now - drawn < 26) return; // sekundiga ~30 kadr: batareya va telefon qizimasin
    drawn = now;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    set.light(night, dt);
    seats.forEach((s) => {
      if (!s.body || s.data.gone) return;
      const { pose, at } = s.data;
      s.body.step(now, dt, { pose, look: at === undefined ? null : head(at) });
      if (s.spot.pen) {
        const h = s.body.hands[1];
        const busy = pose === 'yoz' && !s.body.act();
        s.spot.pen.position.set(...(busy ? [h.x - 0.005, h.y + s.body.box.position.y + 0.045, h.z + 0.035] : [0.24, HIGH + 0.012, 0.42]));
        s.spot.pen.rotation.set(busy ? -0.5 : Math.PI / 2, 0, busy ? -0.35 : 0.3);
      }
    });
    spark.step(now);
    w.render(gl.clientWidth, gl.clientHeight);
  };
  const run = () => {
    if (running || !el.on) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
  };
  document.addEventListener('visibilitychange', () => !document.hidden && run());

  // list: [{ girl, seat, pose, at, gone, hat, lamp, tag }] - at: kimga qaraydi (joy raqami, null - menga)
  el.show = (list, dark = false) => {
    list.forEach((data, i) => {
      seats[i] = { ...seats[i], data, tag: data.tag };
    });
    night = dark;
    if (!el.on) return open();
    tags.replaceChildren(...list.map((x) => x.tag));
    seats.forEach(body);
    place();
    requestAnimationFrame(place);
    return run();
  };
  el.mood = (i, name, to) => {
    const s = seats[i];
    if (!el.on || !s?.body || s.data.gone) return;
    s.body.mood(MOODS[name] || name, to === undefined ? undefined : head(to));
  };
  el.boom = (i) => {
    const [x, y, z] = head(i);
    spark?.emit([x, y + 0.2, z], { n: 34, colors: ['#ffd257', '#ff7ac0', '#7af0ff', '#fff'], power: 1.6, up: 1.6, life: 1.1 });
  };
  // Gap bulutchasi: aytgan odamning boshi yonida bir oz turadi.
  el.say = (i, words) => {
    const { tag } = seats[i] || {};
    if (!el.on || !tag) return;
    const b = Object.assign(document.createElement('em'), { className: 'dv-say', textContent: words });
    const x = parseFloat(tag.style.left) / (gl.clientWidth || 1);
    b.style.left = `${Math.max(24, Math.min(76, x * 100))}%`;
    b.style.top = tag.style.top;
    el.querySelectorAll('.dv-say').forEach((old) => old.style.top === b.style.top && old.style.left === b.style.left && old.remove());
    el.append(b);
    setTimeout(() => b.remove(), 3600);
  };
  open();
  return el;
}

// Bilimdon va Harflardan soʻz: tepadagi joylar qatori oʻrniga studiya. look(seat, i) - { pose, lamp }
let show = null;
export function onStage(top, kind, g, ui, look, again) {
  const order = [g.me, ...ui.others()];
  if (show?.id !== g.id) show = { id: g.id, el: gathering(kind, g.size, () => show.again()) };
  Object.assign(show, { order, again });
  const { el } = show;
  const tags = [...top.children];
  el.show(order.map((i) => ({ girl: g.seats[i].figure === 'f', seat: i, at: null, gone: Boolean(g.seats[i].quit), tag: tags.find((t) => Number(t.dataset.seat) === i), ...look(g.seats[i], i) })));
  if (!el.on) return;
  top.className = 'on-stage';
  top.replaceChildren(el);
}
export function feel(seat, name, party = false) {
  const i = show?.order.indexOf(seat) ?? -1;
  if (i < 0) return;
  show.el.mood(i, name);
  if (party && show.el.on) show.el.boom(i);
}
