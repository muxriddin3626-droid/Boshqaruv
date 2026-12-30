// Koʻp odamli jonli sahnalar: "bilimdon" va "harf" - ishtirokchilar qator oʻtiradi.
// Sahna faqat chizadi. Ism, ochko va bosish avvalgi joy tugmalarida (ular odamning ustiga qoʻyiladi), 3D ochilmasa hammasi eskicha.
import { three, works, world, paint, mesh, picture, still, tell } from './hajm.js';
import { sparks } from './muhit.js';
import { people } from './odam.js';
import { living, MOODS } from './tirik3.js';

const HIGH = 0.76; // stol yuzi
const DARK = '#1c0f16';

const grain = (T, near, far) => picture(T, 512, 512, (c) => {
  const g = c.createRadialGradient(256, 200, 30, 256, 256, 400);
  g.addColorStop(0, near);
  g.addColorStop(1, far);
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 512);
});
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
  };
}

// n - sahnada koʻrinadigan odamlar soni. again() - 3D ochilganda yoki yopilganda ekran qayta chizilsin.
function gathering(kind, n, again) {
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
      set = studio(w, n, kind);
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
    const { girl, seat, gone } = s.data;
    const key = `${girl}${seat}`;
    if (s.key !== key) {
      if (s.body) s.spot.group.remove(s.body.box);
      s.key = key;
      s.body = living(T, { girl, seat, sit: set.sit });
      s.body.box.position.y = (s.spot.high || HIGH) - s.body.desk;
      s.spot.group.add(s.body.box);
    }
    s.body.box.visible = !gone;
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

  // list: [{ girl, seat, pose, at, gone, lamp, tag }] - at: kimga qaraydi (joy raqami, null - menga)
  el.show = (list) => {
    list.forEach((data, i) => {
      seats[i] = { ...seats[i], data, tag: data.tag };
    });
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
