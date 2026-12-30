// Stol oʻyinlarida roʻparada oʻtirgan odamlar: durak, juftini top, meva, billiard, nardi, domino, dengiz jangi...
// Doska pastda avvalgidek qoladi, bu tasma uning tepasida turadi. Telefon ulgurmasa avval xiraroq, keyin siyrakroq
// chiziladi, bu ham kamlik qilsa yopiladi va eski rasmchalar qaytadi: oʻyinning oʻzi hech qachon qotmasin.
import { three, works, wanted, world, paint, mesh, weld, picture, still, tell, testing } from './hajm.js';
import { girih, soft } from './muhit.js';
import { people } from './odam.js';
import { living } from './tirik3.js';

// devor (yorugʻ, toʻq, naqsh), stol (yaqin, uzoq), stul
const LOOK = {
  durak: [['#1f6148', '#0a2119', '#e9c46a'], ['#23875a', '#0f4a31'], '#5a1f2c'],
  juft: [['#b86ad0', '#4a2272', '#ffd6f0'], ['#d9a0e6', '#7a4aa8'], '#e0669c'],
  meva: [['#e8a15c', '#7a3b22', '#ffe6b8'], ['#b97a45', '#6b3d1f'], '#4f8a4a'],
  billiard: [['#4a2f22', '#160c0b', '#ffb85c'], ['#6b3d1f', '#2c160a'], '#20344f'],
  domino: [['#8a5130', '#2a140b', '#ffc98a'], ['#a5693a', '#53290f'], '#2f6f66'],
  nardi: [['#7f3434', '#260d10', '#ffc98a'], ['#8a5630', '#4a2813'], '#2f4f6f'],
  sea: [['#23689c', '#081d33', '#8fe0ff'], ['#2a4d6e', '#12263b'], '#1f5fbf'],
};
const HAIRS = 6;

// Devor: naqshli panel va oqshom koʻrinib turgan ikki deraza.
const wall = (T, [mid, far, line]) => picture(T, 1024, 512, (c, w, h) => {
  const g = c.createRadialGradient(w / 2, h * 0.45, 40, w / 2, h * 0.45, w * 0.6);
  g.addColorStop(0, mid);
  g.addColorStop(1, far);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.17;
  girih(c, w, 74, line, 2);
  c.globalAlpha = 1;
  for (const x of [180, 844]) {
    const arch = (r) => {
      c.beginPath();
      c.moveTo(x - r, 400);
      c.lineTo(x - r, 190);
      c.quadraticCurveTo(x - r + 4, 110, x, 145 - r);
      c.quadraticCurveTo(x + r - 4, 110, x + r, 190);
      c.lineTo(x + r, 400);
      c.closePath();
    };
    const glow = c.createRadialGradient(x, 250, 40, x, 250, 240);
    glow.addColorStop(0, 'rgba(255, 190, 120, .5)');
    glow.addColorStop(1, 'rgba(255, 190, 120, 0)');
    c.fillStyle = glow;
    c.fillRect(x - 240, 10, 480, 480);
    c.save();
    arch(82);
    c.lineWidth = 18;
    c.strokeStyle = '#3a2115';
    c.stroke();
    c.clip();
    const s = c.createLinearGradient(0, 60, 0, 400);
    s.addColorStop(0, '#1b1f55');
    s.addColorStop(0.55, '#b0527a');
    s.addColorStop(1, '#ffb36b');
    c.fillStyle = s;
    c.fillRect(x - 90, 50, 180, 360);
    c.fillStyle = '#2a1640';
    for (const [a, r] of [[-46, 26], [30, 36]]) {
      c.beginPath();
      c.arc(x + a, 340, r, Math.PI, 0);
      c.lineTo(x + a + r, 402);
      c.lineTo(x + a - r, 402);
      c.fill();
      c.fillRect(x + a - 1.5, 340 - r - 18, 3, 20);
    }
    c.fillStyle = '#fff3cf';
    c.beginPath();
    c.arc(x + 34, 140, 13, 0, 7);
    c.fill();
    c.fillStyle = '#3a2115';
    c.fillRect(x - 4, 50, 8, 360);
    c.fillRect(x - 90, 236, 180, 8);
    c.restore();
  }
});
const plank = (T, kind, [near, far]) => picture(T, 512, 256, (c) => {
  const g = c.createRadialGradient(256, 150, 20, 256, 150, 290);
  g.addColorStop(0, near);
  g.addColorStop(1, far);
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 256);
  if (['durak', 'sea', 'juft'].includes(kind)) return;
  for (let k = 0; k < 40; k++) {
    c.strokeStyle = `rgba(${k % 2 ? '255,210,150' : '20,8,0'}, .1)`;
    c.lineWidth = 1 + (k % 3);
    c.beginPath();
    c.moveTo(0, k * 6.6);
    c.bezierCurveTo(170, k * 6.6 + Math.sin(k) * 9, 340, k * 6.6 - Math.cos(k * 2) * 9, 512, k * 6.6);
    c.stroke();
  }
});
const cardBack = (T, [base, line]) => picture(T, 96, 136, (c) => {
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 96, 136);
  c.fillStyle = base;
  c.fillRect(7, 7, 82, 122);
  c.strokeStyle = line;
  c.lineWidth = 1.6;
  c.beginPath();
  for (let k = -130; k < 230; k += 15) {
    c.moveTo(k, 7);
    c.lineTo(k + 122, 129);
    c.moveTo(k + 122, 7);
    c.lineTo(k, 129);
  }
  c.save();
  c.rect(7, 7, 82, 122);
  c.stroke();
  c.restore();
  c.strokeStyle = '#fff';
  c.lineWidth = 14;
  c.strokeRect(0, 0, 96, 136);
});

// kind boʻyicha har kimning oldidagi va qoʻlidagi narsalar. Natija: { hold, piece, step(s, t), n(count) }
function props(T, kind, tools) {
  const box = new T.Group();
  const V = (...a) => new T.Vector3(...a);
  if (kind === 'durak') {
    const fan = new T.Group();
    const cards = Array.from({ length: 9 }, () => mesh(T, tools.card, tools.back, [0, 0, 0], false));
    fan.add(...cards);
    box.add(fan);
    return {
      box, hold: (d) => [V(-0.1, d + 0.13, 0.31), null], piece: () => mesh(T, tools.card, tools.back, [0, 0, 0], false),
      n(count) {
        const m = Math.min(count, 9);
        cards.forEach((c, k) => {
          const a = k - (m - 1) / 2;
          c.visible = k < m;
          c.rotation.z = -a * Math.min(0.2, 1.15 / m);
          c.position.set(a * 0.008, 0, -k * 0.0022);
        });
      },
      step(me, dt, low) {
        // Xafa boʻlganda yoki quvonganda kartalar stolga qoʻyiladi.
        const to = low ? V(-0.12, 0.012, 0.36) : V(me.hands[0].x + 0.005, me.hands[0].y - me.desk + 0.02, me.hands[0].z + 0.06);
        fan.position.lerp(to, low ? 0.18 : 0.6);
        fan.rotation.x += ((low ? -1.5 : -0.14) - fan.rotation.x) * 0.2;
      },
    };
  }
  if (kind === 'domino') {
    const list = Array.from({ length: 14 }, () => mesh(T, tools.tile, tools.dark, [0, 0.036, 0.42], false));
    box.add(...list);
    return {
      box, piece: () => mesh(T, tools.tile, tools.dark, [0, 0, 0], false),
      n: (count) => list.forEach((m, k) => {
        m.visible = k < count;
        m.position.x = (k - (Math.min(count, 14) - 1) / 2) * 0.049;
      }),
    };
  }
  if (kind === 'sea') {
    const lid = mesh(T, new T.RoundedBoxGeometry(0.42, 0.2, 0.018, 3, 0.012), paint(T, '#2f7fc1', 0.35), [0, 0.095, 0.4], false);
    lid.rotation.x = 0.16;
    const white = paint(T, '#fff', 0.4);
    lid.add(mesh(T, new T.TorusGeometry(0.05, 0.007, 8, 28), white, [0, 0, 0.012], false), mesh(T, new T.BoxGeometry(0.012, 0.13, 0.006), white, [0, 0, 0.012], false), mesh(T, new T.BoxGeometry(0.13, 0.012, 0.006), white, [0, 0, 0.012], false));
    box.add(lid);
    return { box };
  }
  if (kind === 'billiard') {
    // Kiy: tik ushlab turadi, zarbada oldinga egiladi.
    const cue = new T.Group();
    cue.add(mesh(T, new T.CylinderGeometry(0.0065, 0.013, 1.35, 12), paint(T, '#d9a35c', 0.35), [0, 0.12, 0], false), mesh(T, new T.CylinderGeometry(0.0135, 0.0155, 0.34, 12), paint(T, '#2a1420', 0.3), [0, -0.38, 0], false), mesh(T, new T.CylinderGeometry(0.0065, 0.0065, 0.012, 10), paint(T, '#2f6fd0', 0.6), [0, 0.8, 0], false));
    box.add(cue);
    return {
      box, hold: (d) => [null, V(0.25, d + 0.19, 0.24)],
      step(me, dt, low, busy) {
        cue.position.set(me.hands[1].x, me.hands[1].y - me.desk, me.hands[1].z + 0.02);
        const lay = busy ? 1.35 : 0.06;
        cue.rotation.x += (lay - cue.rotation.x) * 0.16;
        cue.rotation.z += ((busy ? 0.12 : 0.03) - cue.rotation.z) * 0.16;
      },
    };
  }
  if (kind === 'juft') return { box, piece: () => mesh(T, tools.card, tools.back, [0, 0, 0], false) };
  return { box };
}
// Stol ustidagi umumiy bezak
function table(T, kind, wide) {
  const all = new T.Group();
  if (kind !== 'meva' && kind !== 'billiard' && kind !== 'juft') return all; // bu oʻyinlarda burchaklarda ism va soat turadi
  const side = wide / 2 - 0.2;
  const china = paint(T, '#fbfdff', 0.2);
  const blue = paint(T, '#2256b8', 0.25);
  const turned = (list) => new T.LatheGeometry(list.map(([x, y]) => new T.Vector2(x, y)), 26);
  if (kind === 'meva') {
    for (const s of [-1, 1]) {
      const bowl = new T.Group();
      bowl.add(mesh(T, turned([[0, 0], [0.07, 0], [0.09, 0.02], [0.15, 0.075], [0.145, 0.078], [0.08, 0.03], [0, 0.02]]), paint(T, '#fbfdff', 0.2, { side: T.DoubleSide }), [0, 0, 0], false));
      [['#d8232f', -0.05, 0.075, 0.03], ['#ff9a1f', 0.055, 0.075, 0.035], ['#7cb63a', 0, 0.075, -0.06], ['#8b3fc4', 0.01, 0.125, 0.005]].forEach(([color, x, y, z]) => bowl.add(mesh(T, new T.SphereGeometry(0.048, 18, 14), paint(T, color, 0.3), [x, y, z], false)));
      bowl.position.set(s * side, 0, 0.2);
      all.add(bowl);
    }
    return all;
  }
  if (kind === 'billiard') {
    [['#fdfdf8', -side], ['#d62828', -side + 0.1], ['#d62828', side], ['#d62828', side - 0.09]].forEach(([color, x], k) => all.add(mesh(T, new T.SphereGeometry(0.032, 20, 14), paint(T, color, 0.12), [x, 0.032, 0.3 + (k % 2) * 0.05], false)));
    return all;
  }
  const pot = new T.Group();
  pot.add(mesh(T, turned([[0, 0], [0.047, 0], [0.082, 0.026], [0.091, 0.065], [0.073, 0.104], [0.039, 0.123], [0, 0.126]]), china, [0, 0, 0], false), mesh(T, new T.SphereGeometry(0.012, 10, 8), blue, [0, 0.14, 0], false), mesh(T, new T.TorusGeometry(0.09, 0.005, 6, 34).rotateX(Math.PI / 2), blue, [0, 0.063, 0], false));
  const nose = mesh(T, new T.CylinderGeometry(0.009, 0.019, 0.09, 12), china, [-0.1, 0.075, 0], false);
  nose.rotation.z = 0.75;
  pot.add(nose, mesh(T, new T.TorusGeometry(0.036, 0.008, 8, 20), china, [0.092, 0.065, 0], false));
  pot.position.set(side, 0, 0.16);
  const cup = mesh(T, turned([[0, 0.004], [0.024, 0], [0.045, 0.022], [0.054, 0.048], [0.05, 0.048], [0.04, 0.024], [0, 0.01]]), paint(T, '#fbfdff', 0.2, { side: T.DoubleSide }), [-side, 0, 0.24], false);
  const tea = mesh(T, new T.CylinderGeometry(0.046, 0.043, 0.002, 22), paint(T, '#b9691c', 0.1), [-side, 0.036, 0.24], false);
  all.add(pot, cup, tea);
  return all;
}

// Tasma. again() - tayyor boʻlganda yoki yopilganda sahifa qayta chizilsin.
export function strip(kind, again = () => {}) {
  const el = document.createElement('div');
  el.className = `ropara rp-${kind}`;
  const gl = document.createElement('canvas');
  gl.setAttribute('aria-hidden', 'true');
  el.append(gl);
  el.on = el.dead = false;
  let [w, T, tools, data] = [null, null, null, null];
  let people3 = [];
  const heavy = ['meva', 'billiard'].includes(kind); // yonida katta 3D sahna bor: tasma siyrak chiziladi, asosiysi silliq qolsin
  let [timer, last, busy, slow, rest] = [0, 0, 0, 0, heavy ? 84 : 40];
  let seen = true;
  const eye = new IntersectionObserver((list) => {
    seen = list[list.length - 1].isIntersecting;
    wake();
  });
  const end = (quiet) => {
    if (el.dead) return;
    el.dead = true;
    el.on = false;
    clearTimeout(timer);
    eye.disconnect();
    document.removeEventListener('visibilitychange', wake);
    w?.end();
    if (quiet !== true) again();
  };
  el.end = () => end(true);

  async function open() {
    if (!works() || !wanted()) return;
    const [lib, real] = await Promise.all([three(), people()]);
    if (!lib || !real || el.dead) return;
    T = lib;
    try {
      w = world(T, gl, end, { fov: 24, area: 3, soft: 256, beside: true, most: 1.75 });
      w.out.shadowMap.enabled = false;
      w.sun.castShadow = false;
      w.sun.position.set(-1.5, 3, 3.2);
      w.sun.intensity = 2.1;
      w.sized = (x, y) => {
        const high = kind === 'billiard' ? 0.075 : 0.02;
        w.camera.position.set(0, 0.47 + high, 1.9);
        w.camera.lookAt(0, 0.262 + high, 0);
        // Tor ekranda chetdagilar kesilmasin.
        const need = data ? (data.list.length - 1) * gap(data.list.length) + 0.62 : 1;
        const have = 2 * 1.9 * Math.tan((12 * Math.PI) / 180) * (x / y);
        const base = kind === 'billiard' ? 27 : 25;
        w.camera.fov = Math.max(base, (24 * need) / have);
        w.camera.updateProjectionMatrix();
        w.camera.updateMatrixWorld();
        place();
      };
      const [colors, wood] = LOOK[kind];
      const back = new T.Mesh(new T.PlaneGeometry(4.8, 2.4), new T.MeshBasicMaterial({ map: wall(T, colors), toneMapped: false }));
      back.position.set(0, 0.42, -1.5);
      const top = mesh(T, new T.RoundedBoxGeometry(4.6, 0.08, 0.98, 3, 0.03), paint(T, '#fff', 0.6, { map: plank(T, kind, wood) }), [0, -0.04, 0.55], false);
      w.scene.add(back, top, table(T, kind, 2.05));
      const card = new T.BoxGeometry(0.1, 0.143, 0.002).translate(0, 0.075, 0);
      tools = {
        card, back: paint(T, '#fff', 0.4, { map: cardBack(T, kind === 'juft' ? ['#ff6fae', '#ffd6ea'] : ['#b3203c', '#ffd9a0']) }),
        tile: new T.RoundedBoxGeometry(0.04, 0.074, 0.016, 2, 0.005), dark: paint(T, '#2a2622', 0.3),
        shade: new T.MeshBasicMaterial({ map: soft(T), color: '#000', transparent: true, opacity: 0.38, depthWrite: false }), chair: paint(T, LOOK[kind][2], 0.8),
      };
      if (data) seat();
      eye.observe(el);
      document.addEventListener('visibilitychange', wake);
      el.on = true;
      again();
      wake();
    } catch (e) {
      tell(`xato ${e.message}`);
      end();
    }
  }
  const gap = (n) => (n > 3 ? 0.51 : n > 2 ? 0.63 : 0.98);
  // Odamlar oʻtqaziladi (tarkib oʻzgarsa qaytadan).
  function seat() {
    const key = data.list.map((p) => `${p.id}${p.girl ? 'f' : 'm'}`).join();
    if (seat.key === key) return;
    seat.key = key;
    people3.forEach((p) => w.scene.remove(p.box));
    const n = data.list.length;
    people3 = data.list.map((p, k) => {
      const me = living(T, { girl: p.girl, seat: p.id % HAIRS, sit: kind !== 'billiard' });
      const box = new T.Group();
      box.position.x = (k - (n - 1) / 2) * gap(n);
      box.rotation.y = -box.position.x * 0.16;
      me.box.position.y = -me.desk;
      const things = props(T, kind, tools);
      const dim = new T.Mesh(new T.PlaneGeometry(0.72, 0.42).rotateX(-Math.PI / 2), tools.shade);
      dim.position.set(0, 0.002, 0.28);
      box.add(me.box, things.box, dim);
      if (kind !== 'billiard') box.add(mesh(T, new T.RoundedBoxGeometry(0.52, 0.8, 0.09, 4, 0.04), tools.chair, [0, -0.12, -0.27], false));
      w.scene.add(box);
      const one = { me, box, things, hold: things.hold?.(me.desk), move: null, piece: things.piece?.() };
      if (one.piece) {
        one.piece.visible = false;
        box.add(one.piece);
      }
      return one;
    });
  }
  // Ism yorliqlari odamning tagida turadi.
  function place() {
    if (!w || !data) return;
    people3.forEach((p, k) => {
      const { tag } = data.list[k] || {};
      if (!tag) return;
      const n = data.list.length;
      const [x] = w.screen(p.box.position.x, 0, 0.3, 100, 100); // foizda: tasma hali sahifaga qoʻyilmagan boʻlishi mumkin
      tag.style.left = `${Math.max(50 / n, Math.min(100 - 50 / n, x))}%`;
      tag.style.width = `min(${100 / n - 1.5}%, 184px)`;
    });
  }
  const at = {};
  function step(now, dt) {
    const t = now / 1000;
    people3.forEach((p, k) => {
      const q = data.list[k];
      const { me } = p;
      let hand = null;
      p.piece && (p.piece.visible = false);
      if (p.move) {
        // Yurish: qoʻli oldinga choʻziladi, narsani stolga qoʻyadi va qaytadi.
        const s = (now - p.move.at) / 950;
        if (s >= 1) p.move = null;
        else {
          at.v ||= new T.Vector3();
          const go = s < 0.5 ? s / 0.5 : 1 - (s - 0.5) / 0.5;
          const soft2 = go * go * (3 - 2 * go);
          const { from } = p.move;
          at.v.set(from.x + (p.move.x - from.x) * soft2, from.y + (me.desk + 0.055 - from.y) * soft2 + Math.sin(go * Math.PI) * 0.06, from.z + (0.6 - from.z) * soft2);
          if (p.piece && s > 0.12 && s < 0.5) {
            p.piece.visible = true;
            p.piece.position.set(at.v.x, at.v.y - me.desk - 0.02, at.v.z + 0.05);
            p.piece.rotation.x = -soft2 * 1.45;
          }
          me.box.updateWorldMatrix(true, false);
          hand = me.box.localToWorld(at.v).toArray();
        }
      }
      const name = me.act();
      const low = ['shod', 'xafa', 'dod', 'chapak'].includes(name);
      if (q.end && !still && now > (p.idle || 0)) {
        p.idle = now + 2700 + k * 250;
        me.mood(q.end === 'yutdi' ? 'shod' : q.end === 'yutqazdi' ? 'xafa' : 'bosh');
      }
      // Navbatdagi odam oʻynaydi, qolganlar unga yoki sizga qaraydi.
      const on = data.list.findIndex((x) => x.turn);
      const free = Math.sin(t * 0.5 + k * 2.3);
      const look = q.turn ? [p.box.position.x + Math.sin(t * 0.7) * 0.25, 0, 0.7] : free > 0.1 || on < 0 ? [0, 0.42, 1.9] : on !== k ? [people3[on].box.position.x, 0.3, 0.3] : null;
      me.step(now, dt, { pose: q.gone ? 'uxla' : q.turn && !p.move ? 'oyla' : '', look, hand, hold: p.hold });
      p.things.step?.(me, dt, low, Boolean(p.move));
    });
  }
  const loop = (now) => {
    timer = 0;
    if (el.dead || document.hidden || !seen || !data) return;
    const [x, y] = [gl.clientWidth, gl.clientHeight];
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    if (x) {
      step(now, dt);
      w.render(x, y);
    }
    if (still && now > busy) return;
    // Kadr orasi choʻzilsa telefon ulgurmayapti: birinchi boʻlib shu tasma yengillashadi.
    requestAnimationFrame((next) => {
      if (testing()) return;
      const wait = next - now;
      if (wait > 300) return;
      slow = Math.max(0, slow + (wait > 30 ? 1 : -0.4));
      if (slow < 22) return;
      slow = 0;
      if (w.slower()) return;
      if (rest < 120) rest = 124;
      else if (wait > 60) {
        tell('ropara sekin');
        end();
      }
    });
    timer = setTimeout(() => requestAnimationFrame(loop), (now < busy ? Math.min(rest, heavy ? 50 : 28) : rest) - 12);
  };
  function wake() {
    if (timer || !el.on || document.hidden || !seen) return;
    timer = setTimeout(() => requestAnimationFrame(loop), 0);
  }
  // list: [{ id, girl, turn, end, gone, n, tag }]
  el.show = (list) => {
    data = { list };
    el.querySelectorAll('[data-seat]').forEach((x) => list.some((p) => p.tag === x) || x.remove());
    if (!el.on && !tools) return;
    seat();
    people3.forEach((p, k) => p.things.n?.(list[k].n ?? 0));
    list.forEach((p) => p.tag && p.tag.parentNode !== el && el.append(p.tag));
    place();
    wake();
  };
  const find = (id) => people3[data?.list.findIndex((p) => p.id === id)];
  el.act = (id) => {
    const p = find(id);
    if (!p || still) return;
    p.move = { at: performance.now(), from: p.me.hands[1].clone().setY(Math.min(p.me.hands[1].y, p.me.desk + 0.16)), x: (Math.random() - 0.5) * 0.2 };
    busy = performance.now() + 1000;
    wake();
  };
  el.mood = (id, name) => {
    find(id)?.me.mood(name);
    busy = performance.now() + 1800;
    wake();
  };
  open();
  return el;
}

// Davra oʻyinlari uchun: joy tugmalari tasmaga koʻchadi. order - kimlar koʻrinadi, info(seat, i) - { turn, end, gone, n }.
let party = null;
export function facing(top, kind, g, ui, order, info) {
  if (party?.id !== g.id) {
    party?.el.end();
    party = { id: g.id, el: strip(kind, () => ui.redraw()) };
  }
  const { el } = party;
  const tags = [...top.querySelectorAll('[data-seat]')];
  el.show(order.map((i) => ({ id: i, girl: g.seats[i].figure === 'f', gone: Boolean(g.seats[i].quit), tag: el.on ? tags.find((x) => Number(x.dataset.seat) === i) : null, ...info(g.seats[i], i) })));
  if (!el.on) return false;
  top.className = `ropara-top c${order.length}`;
  top.replaceChildren(el);
  return true;
}
export const moved = (i) => party?.el.on && party.el.act(i);
export const feels = (i, name) => name && party?.el.on && party.el.mood(i, name);
// Yakunda kim qanday kayfiyatda: birinchi quvonadi, oxirgi xafa.
export const ending = (g, i) => (g.status !== 'done' ? null : g.how === 'safe' && g.size === 2 ? 'durang' : g.seats[i].place === 1 ? 'yutdi' : g.seats[i].place === g.size ? 'yutqazdi' : 'durang');
