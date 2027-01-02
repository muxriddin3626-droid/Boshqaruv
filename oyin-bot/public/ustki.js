// Tekis o'yin taxtasi ustiga qo'yiladigan hajmli narsalar: toshlar, zarlar, uylar, kemalar, kubiklar.
// Taxta, yozuv va bosish joylari o'zgarmaydi: bu qatlam faqat ko'rinadi, barmoqni ushlamaydi.
import { three, world, paint, mesh, weld, picture, ease, still, tell } from './hajm.js';

const BOLT = Math.PI / 2;
const RISE = 0.09; // yuqori qatordagi baland narsalar kesilmasin: qatlam taxtadan shuncha balandroq
const up = (shape) => shape.rotateX(BOLT); // tik turgan shakl ekrandan ko'zga qarab chiqadi

// host - taxta elementi, wide - uning eni nechta birlik. build(p, T) narsalarni tayyorlaydi, on() tayyor bo'lganda chaqiriladi.
export function layer(host, wide, build, on, { lean = 0.6, area = wide * 0.75 } = {}) {
  const p = { w: null, wide, moves: [], until: 0 };
  let going = false;
  let gl = null;
  const watch = new ResizeObserver(() => p.wake());
  const off = () => {
    host.classList.remove('d3');
    watch.disconnect();
    gl?.remove();
    p.w?.end();
    p.w = null;
  };
  const loop = (now) => {
    if (!p.w || !gl.isConnected) {
      going = false;
      return;
    }
    for (const m of [...p.moves]) {
      const k = Math.max(0, Math.min(1, (now - m.from) / m.ms));
      if (now < m.from) continue;
      m.step(k);
      if (k === 1) p.moves.splice(p.moves.indexOf(m), 1);
    }
    p.each?.(now);
    p.w.pace(now);
    const tall = host.clientHeight + Math.round(host.clientWidth * RISE);
    gl.style.height = `${tall}px`;
    p.w.render(host.clientWidth, tall);
    if (p.moves.length || now < p.until || p.busy?.()) requestAnimationFrame(loop);
    else going = false; // qimirlamasa chizilmaydi: batareya tejaladi
  };
  p.wake = (ms = 150) => {
    p.until = Math.max(p.until, performance.now() + ms);
    if (going || !p.w) return;
    going = true;
    requestAnimationFrame(loop);
  };
  p.act = (ms, step, wait = 0) => {
    if (still) return step(1);
    p.moves.push({ from: performance.now() + wait, ms, step });
    p.wake();
  };
  // Taxta elementi -> sahnadagi joyi: markazi va o'lchami birlikda. y yuqoriga qarab o'sadi.
  p.spot = (el) => {
    const [a, b] = [host.getBoundingClientRect(), el.getBoundingClientRect()];
    const u = wide / host.clientWidth;
    const k = host.clientWidth / (a.width - host.offsetWidth + host.clientWidth);
    const [x, y] = [(b.left + b.width / 2 - a.left) * k - host.clientLeft, (b.top + b.height / 2 - a.top) * k - host.clientTop];
    return { x: x * u - wide / 2, y: (host.clientHeight * u) / 2 - y * u, w: b.width * k * u, h: b.height * k * u };
  };
  p.high = () => (host.clientHeight / host.clientWidth) * wide;
  // Taxta qayta chizilganda qatlam yangi elementga ko'chadi.
  p.move = (next) => {
    if (host === next) return;
    host.classList.remove('d3');
    watch.unobserve(host);
    host = next;
    watch.observe(host);
    if (!p.w) return;
    host.append(gl);
    host.classList.add('d3');
    p.wake();
  };
  p.end = off;
  watch.observe(host);
  three().then((T) => {
    if (!T) return;
    try {
      gl = document.createElement('canvas');
      gl.className = 'over';
      gl.setAttribute('aria-hidden', 'true');
      const w = world(T, gl, () => {
        off();
        on();
      }, { area, soft: 2048, keep: true });
      w.sized = (x) => w.glass(wide, (wide * host.clientHeight) / x, { up: -wide * lean, far: wide * 2, rise: wide * RISE });
      w.sun.position.set(-wide * 0.35, wide * 0.45, wide * 1.1);
      const floor = new T.Mesh(new T.PlaneGeometry(wide * 2, wide * 3), new T.ShadowMaterial({ opacity: 0.42 }));
      floor.receiveShadow = true;
      w.scene.add(floor);
      build(p, T, w.scene);
      p.w = w;
      host.append(gl);
      host.classList.add('d3');
      on();
      p.wake(400);
    } catch (e) {
      off();
      tell(`xato ${e.message}`);
      on();
    }
  });
  return p;
}

// Toshlar to'plami: ro'yxat berilsa, eskilari yangi joyiga o'zi boradi. list: [{ kind, x, y, z, s }]
function troop(p, scene, make, { hop = 0.9, ms = 330, far = 0.7 } = {}) {
  let live = [];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  return (list, snap) => {
    const old = [...live];
    const pull = (item, most) => {
      let best = -1;
      old.forEach((m, k) => m.kind === item.kind && dist(m.to, item) <= most && (best < 0 || dist(m.to, item) < dist(old[best].to, item)) && (best = k));
      return best < 0 ? null : old.splice(best, 1)[0];
    };
    const got = list.map((item) => pull(item, 0.02));
    const next = list.map((item, k) => got[k] || pull(item, 1e9));
    live = list.map((item, k) => {
      let m = next[k];
      const fresh = !m;
      if (fresh) {
        m = make(item);
        m.kind = item.kind;
        scene.add(m);
      }
      const from = m.position.clone();
      const size = item.s ?? 1;
      const go = dist(m.to || item, item);
      m.to = item;
      if (snap || fresh || still) {
        m.position.set(item.x, item.y, item.z || 0);
        m.scale.setScalar(size);
        if (fresh && !snap) p.act(220, (q) => m.scale.setScalar(size * (0.4 + 0.6 * ease(q))));
      } else if (go > 0.01 || Math.abs(from.z - (item.z || 0)) > 0.01) {
        const mark = (m.run = (m.run || 0) + 1);
        const jump = go > far ? hop : 0;
        p.act(go > far ? ms : 160, (q) => {
          if (m.run !== mark) return;
          const e = ease(q);
          m.position.set(from.x + (item.x - from.x) * e, from.y + (item.y - from.y) * e, from.z + ((item.z || 0) - from.z) * e + Math.sin(q * Math.PI) * jump);
          m.scale.setScalar(size);
        });
      }
      return m;
    });
    for (const m of old) {
      if (snap || still) scene.remove(m);
      else p.act(260, (q) => {
        m.scale.setScalar(Math.max(0.01, 1 - q));
        m.position.z += 0.05;
        if (q === 1) scene.remove(m);
      });
    }
    p.wake();
    return live;
  };
}

// ---------- Zar ----------
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const FACE = { 1: [0, 0], 6: [Math.PI, 0], 3: [0, -BOLT], 4: [0, BOLT], 2: [BOLT, 0], 5: [-BOLT, 0] };
function cubes(p, T, scene) {
  const body = new T.RoundedBoxGeometry(1, 1, 1, 4, 0.16);
  const looks = {};
  const skin = (dark) => (looks[dark] ||= [3, 4, 2, 5, 1, 6].map((n) => paint(T, '#fff', 0.25, { map: picture(T, 128, 128, (c) => {
    c.fillStyle = dark ? '#2b2632' : '#fffdf6';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = dark ? '#fff' : n === 1 ? '#d6382b' : '#221d33';
    for (const k of PIPS[n]) {
      c.beginPath();
      c.arc(30 + (k % 3) * 34, 30 + Math.floor(k / 3) * 34, n === 1 ? 17 : 12.5, 0, 7);
      c.fill();
    }
  }) })));
  const list = [];
  // dice: [{ n, x, y, s, dark, dim }], roll - yangi tashlandi.
  return (dice, roll) => {
    while (list.length < dice.length) {
      const m = mesh(T, body, skin(false));
      scene.add(m);
      list.push(m);
    }
    list.forEach((m, k) => {
      const d = dice[k];
      m.visible = Boolean(d);
      if (!d) return;
      m.material = skin(Boolean(d.dark));
      const s = d.s * (d.dim ? 0.72 : 1);
      m.scale.setScalar(s);
      const [a, b] = FACE[d.n];
      const end = () => {
        m.position.set(d.x, d.y, s / 2);
        m.rotation.set(a, b, k % 2 ? -0.16 : 0.14, 'ZXY');
      };
      if (!roll || still) return end();
      const spin = 7 + k * 2;
      p.act(620, (q) => {
        const e = 1 - (1 - q) ** 3;
        const back = 1 - e;
        m.position.set(d.x - back * s * (3.5 + k), d.y + back * s * 2, s / 2 + Math.abs(Math.cos(q * 7)) * s * 1.9 * back);
        m.rotation.set(a + back * spin, b - back * spin * 0.8, (k % 2 ? -0.16 : 0.14) + back * 3, 'ZXY');
        if (q === 1) end();
      });
    });
    p.wake(700);
  };
}

const disc = (T, thick) => up(new T.LatheGeometry([[0, 0], [0.44, 0], [0.49, 0.04], [0.49, thick - 0.05], [0.44, thick], [0.36, thick], [0.33, thick - 0.05], [0.2, thick - 0.05], [0.17, thick], [0, thick]].map(([x, y]) => new T.Vector2(x, y)), 36));
const pawn = (T) => up(weld(T, [
  [new T.LatheGeometry([[0, 0], [0.4, 0], [0.43, 0.06], [0.4, 0.14], [0.3, 0.2], [0.2, 0.36], [0.14, 0.62], [0.22, 0.66], [0.2, 0.7], [0, 0.72]].map(([x, y]) => new T.Vector2(x, y)), 28)],
  [new T.SphereGeometry(0.245, 22, 16), [0, 0.88, 0]],
]));

// ---------- Nardi ----------
export function nardi(host) {
  let put;
  let dice;
  let num;
  let first = true;
  let rolled = null;
  let last = null;
  const p = layer(host, 13, (q, T, scene) => {
    const form = disc(T, 0.3);
    const looks = { w: paint(T, '#f3dcae', 0.3), b: paint(T, '#3a3040', 0.28, { envMapIntensity: 1.6 }) };
    put = troop(q, scene, ({ kind }) => mesh(T, form, looks[kind]));
    dice = cubes(q, T, scene);
    const memo = {};
    num = (m, n, kind) => {
      m.tag ||= (() => {
        const t = mesh(T, new T.CircleGeometry(0.27, 24), null, [0, 0, 0.315], false);
        m.add(t);
        return t;
      })();
      m.tag.visible = n > 1;
      if (n > 1) m.tag.material = memo[kind + n] ||= new T.MeshBasicMaterial({ map: picture(T, 96, 96, (c) => {
        c.fillStyle = kind === 'w' ? '#e8cd97' : '#4a3f52';
        c.fillRect(0, 0, 96, 96);
        c.fillStyle = kind === 'w' ? '#4a2a10' : '#ffe9c4';
        c.font = '900 58px Nunito, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(n), 48, 52);
      }) });
    };
  }, () => last && show(last));
  // g - o'yin: toshlar joyi tekis ko'rinishdagi elementlardan olinadi.
  function show(g) {
    last = g;
    if (!p.w) return;
    const chips = [...host.querySelectorAll('.pt')].flatMap((pt) => [...pt.querySelectorAll('.chip')].map((el, k, all) => {
      const at = p.spot(el);
      return { kind: el.classList.contains('cw') ? 'w' : 'b', x: at.x, y: at.y, s: at.w * 1.02, z: k * 0.045, n: k === all.length - 1 ? all.length : 0 };
    }));
    put(chips, first).forEach((m, k) => num(m, chips[k].n, chips[k].kind));
    const key = JSON.stringify([g.turn, g.extra.dice, g.extra.prev]);
    dice([...host.querySelectorAll('.now b')].map((el) => {
      const at = p.spot(el);
      return { n: Number(el.querySelector('svg').getAttribute('aria-label')), x: at.x, y: at.y, s: at.h * 0.8, dark: el.classList.contains('db'), dim: el.classList.contains('used') };
    }), rolled !== null && rolled !== key);
    rolled = key;
    first = false;
  }
  return { show, end: p.end };
}

// ---------- Ludo ----------
export function ludo(host, colors) {
  const men = new Map();
  let make;
  let last = null;
  const p = layer(host, 15, (q, T, scene) => {
    const form = pawn(T);
    make = (i, k) => {
      const m = mesh(T, form, paint(T, colors[i], 0.25));
      m.add(mesh(T, new T.TorusGeometry(0.4, 0.04, 8, 30), paint(T, '#fff', 0.3), [0, 0, 0.06], false));
      men.set(`${i}${k}`, m);
      scene.add(m);
      return m;
    };
  }, () => last && show(last), { lean: 1.35 });
  // list: [{ i, k, x, y, s }] - x, y taxta kataklarida
  function show(list) {
    last = list;
    if (!p.w) return;
    for (const { i, k, x, y, s } of list) {
      const m = men.get(`${i}${k}`) || make(i, k);
      const [a, b] = [x - 7.5, 7.5 - y];
      const from = m.position.clone();
      const size = 1.12 * s;
      if (!m.set || still) {
        m.set = true;
        m.position.set(a, b, 0);
        m.scale.setScalar(size);
        continue;
      }
      const go = Math.hypot(a - from.x, b - from.y);
      if (go < 0.01 && Math.abs(m.scale.x - size) < 0.01) continue;
      const was = m.scale.x;
      const mark = (m.run = (m.run || 0) + 1);
      p.act(go > 2 ? 420 : 125, (q) => {
        if (m.run !== mark) return;
        m.position.set(from.x + (a - from.x) * q, from.y + (b - from.y) * q, Math.sin(q * Math.PI) * (go > 2 ? 2.2 : go > 0.5 ? 0.45 : 0) + from.z * (1 - q));
        m.scale.setScalar(was + (size - was) * q);
      });
    }
    p.wake();
  }
  return { show, end: p.end };
}

// ---------- Savdogar ----------
export function trade(host, colors) {
  const men = [];
  const homes = new Map();
  let make;
  let build;
  let dice;
  let last = null;
  const p = layer(host, 7, (q, T, scene) => {
    const form = pawn(T);
    make = (i) => {
      const m = mesh(T, form, paint(T, colors[i][0], 0.25));
      m.add(mesh(T, new T.TorusGeometry(0.41, 0.045, 8, 30), paint(T, '#fff', 0.3), [0, 0, 0.06], false));
      m.scale.setScalar(0.52);
      scene.add(m);
      return m;
    };
    const wall = up(new T.BoxGeometry(0.2, 0.17, 0.2).translate(0, 0.085, 0));
    const roof = up(new T.ConeGeometry(0.18, 0.14, 4).rotateY(Math.PI / 4).translate(0, 0.24, 0));
    const [white, red] = [paint(T, '#fffaf0', 0.6), paint(T, '#e5383b', 0.5)];
    build = () => {
      const m = new T.Group();
      m.add(mesh(T, wall, white), mesh(T, roof, red));
      scene.add(m);
      return m;
    };
    dice = cubes(q, T, scene);
  }, () => last && show(last), { lean: 1.35 });
  const at = (k, dx = 0, dy = 0) => {
    const [r, c] = k <= 6 ? [6, 6 - k] : k <= 12 ? [12 - k, 0] : k <= 18 ? [0, k - 12] : [k - 18, 6];
    return [c - 3 + dx, 3 - r + dy];
  };
  // s: { men: [{ k, dx, dy, out }], up: { katak: uylar soni }, dice: element, roll }
  function show(s) {
    last = { ...s, roll: false };
    if (!p.w) return;
    s.men.forEach((q, i) => {
      const m = (men[i] ||= make(i));
      m.visible = !q.out;
      const [x, y] = at(q.k, q.dx, q.dy);
      const from = m.position.clone();
      if (!m.set || still) {
        m.set = true;
        m.position.set(x, y, 0);
        return;
      }
      const go = Math.hypot(x - from.x, y - from.y);
      if (go < 0.01) return;
      const mark = (m.run = (m.run || 0) + 1);
      p.act(go > 1.6 ? 500 : 115, (e) => {
        if (m.run === mark) m.position.set(from.x + (x - from.x) * e, from.y + (y - from.y) * e, Math.sin(e * Math.PI) * (go > 1.6 ? 1.4 : 0.3) + from.z * (1 - e));
      });
    });
    const want = new Set();
    for (const [k, n] of Object.entries(s.up)) for (let q = 0; q < n; q++) {
      const key = `${k}:${q}`;
      want.add(key);
      if (homes.has(key)) continue;
      const m = build();
      m.position.set(...at(Number(k), (q - 1) * 0.27, 0.36), 0);
      homes.set(key, m);
      p.act(420, (e) => m.scale.setScalar(Math.max(0.01, ease(e) * (1 + Math.sin(e * Math.PI) * 0.35))));
    }
    for (const [key, m] of homes) if (!want.has(key)) {
      m.removeFromParent();
      homes.delete(key);
    }
    dice(s.dice.isConnected ? [...s.dice.children].map((el, k) => {
      const q = p.spot(s.dice);
      return { n: s.faces[k], x: q.x + (k - 0.5) * 0.95, y: q.y, s: 0.66 };
    }) : [], s.roll);
  }
  return { show, end: p.end };
}

// ---------- Dengiz jangi ----------
export function fleet(host) {
  const ships = new Map();
  const marks = new Map();
  let ship;
  let mark;
  let last = null;
  let first = true;
  const p = layer(host, 10, (q, T, scene) => {
    const looks = { ok: ['#a9b6c4', '#6f7e8d'], sel: ['#ffd54f', '#c98a00'], down: ['#6b3b36', '#3c2222'] };
    const steel = Object.fromEntries(Object.entries(looks).map(([k, list]) => [k, list.map((c) => paint(T, c, 0.45, { metalness: 0.25 }))]));
    const forms = {};
    ship = (n, state) => {
      const [hull, deck] = (forms[n] ||= (() => {
        const s = new T.Shape();
        const [l, w] = [n / 2 - 0.08, 0.34];
        s.moveTo(-l, 0).bezierCurveTo(-l, w, -l + 0.2, w, -l + 0.45, w).lineTo(l - 0.55, w).bezierCurveTo(l - 0.25, w, l, 0.1, l, 0).bezierCurveTo(l, -0.1, l - 0.25, -w, l - 0.55, -w).lineTo(-l + 0.45, -w).bezierCurveTo(-l + 0.2, -w, -l, -w, -l, 0);
        const parts = [];
        for (let k = 0; k < n; k++) {
          const x = k - (n - 1) / 2;
          if (n > 1 && k === Math.floor(n / 2)) parts.push([new T.BoxGeometry(0.42, 0.34, 0.3), [x, 0, 0.5]], [new T.BoxGeometry(0.24, 0.24, 0.24), [x - 0.04, 0, 0.74]], [new T.CylinderGeometry(0.025, 0.025, 0.5, 6).rotateX(BOLT), [x - 0.04, 0, 1.05]]);
          else parts.push([up(new T.CylinderGeometry(0.17, 0.2, 0.16, 16)), [x, 0, 0.42]], [new T.CylinderGeometry(0.045, 0.045, 0.42, 8).rotateZ(BOLT), [x + (k < n / 2 ? -0.26 : 0.26), 0, 0.46]]);
        }
        return [new T.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, 0.04), weld(T, parts)];
      })());
      const m = new T.Group();
      m.add(mesh(T, hull, steel[state][0]), mesh(T, deck, steel[state][1]));
      scene.add(m);
      return m;
    };
    const drop = new T.TorusGeometry(0.2, 0.05, 8, 24);
    const ball = new T.SphereGeometry(0.12, 14, 10);
    const foam = paint(T, '#ffffff', 0.4);
    const smoke = new T.MeshBasicMaterial({ color: '#4a4450', transparent: true, opacity: 0.55, depthWrite: false });
    const fire = ['#ff5a1c', '#ffb52e', '#fff2a8'].map((color) => new T.MeshBasicMaterial({ color, toneMapped: false }));
    const flame = up(new T.LatheGeometry([[0, 0], [0.2, 0.05], [0.25, 0.2], [0.14, 0.45], [0, 0.72]].map(([x, y]) => new T.Vector2(x, y)), 14));
    mark = (kind) => {
      const m = new T.Group();
      if (kind === 'o') m.add(mesh(T, drop, foam, [0, 0, 0.05]), mesh(T, ball, foam, [0, 0, 0.1]));
      else {
        [1, 0.68, 0.38].forEach((s, k) => {
          const f = mesh(T, flame, fire[k], [0, -k * 0.05, 0.3 + k * 0.03], false);
          f.scale.setScalar(s * (kind === 'X' ? 0.8 : 1.1));
          m.add(f);
        });
        if (kind === 'X') m.add(mesh(T, new T.SphereGeometry(0.17, 12, 8), smoke, [0.03, 0.1, 1.05], false), mesh(T, new T.SphereGeometry(0.13, 12, 8), smoke, [0.1, 0.15, 1.4], false));
      }
      scene.add(m);
      return m;
    };
    q.each = (now) => {
      for (const [key, m] of marks) if (key[0] !== 'o') m.children.forEach((f, k) => k < 3 && (f.scale.z = f.scale.x * (1 + (still ? 0 : Math.sin(now / 70 + k * 2 + m.position.x) * 0.22))));
    };
  }, () => last && show(last), { lean: 0.95 });
  // boats: [{ cells, dir, sunk, sel }], signs: ['', 'o', 'x', 'X' ...]
  function show(s) {
    last = s;
    if (!p.w) return;
    const want = new Set();
    for (const { cells, dir, sunk, sel } of s.boats) {
      const key = `${cells.join()}${sunk ? 'd' : ''}${sel ? 's' : ''}`;
      want.add(key);
      if (ships.has(key)) continue;
      const m = ship(cells.length, sunk ? 'down' : sel ? 'sel' : 'ok');
      const [a, b] = [cells[0], cells.at(-1)];
      m.position.set(((a % 10) + (b % 10)) / 2 - 4.5, 4.5 - (Math.floor(a / 10) + Math.floor(b / 10)) / 2, 0);
      m.rotation.z = dir === 'v' ? -BOLT : 0;
      if (sunk) m.rotation.x = 0.35;
      ships.set(key, m);
      if (!first) p.act(260, (e) => (m.position.z = sunk ? -0.12 * e : (1 - ease(e)) * 0.8));
    }
    for (const [key, m] of ships) if (!want.has(key)) {
      m.removeFromParent();
      ships.delete(key);
    }
    const seen = new Set();
    s.signs.forEach((kind, at) => {
      if (!kind) return;
      const key = kind + at;
      seen.add(key);
      if (marks.has(key)) return;
      const m = mark(kind);
      m.position.set((at % 10) - 4.5, 4.5 - Math.floor(at / 10), 0);
      marks.set(key, m);
      if (!first) p.act(420, (e) => m.scale.setScalar(Math.max(0.01, ease(e)) * (1 + Math.sin(e * Math.PI) * 1.1)));
    });
    for (const [key, m] of marks) if (!seen.has(key)) {
      m.removeFromParent();
      marks.delete(key);
    }
    first = false;
    p.wake(1600);
  }
  return { show, move: p.move, end: p.end };
}

// ---------- Kubiklar ----------
// Katak sinflari o'zgarganini o'zi kuzatadi: k<son> - rang, ghost - qo'yiladigan joy, boom/soon - yo'qoladi.
export function bricks(host, n, color) {
  const live = Array(n * n).fill(null);
  const cells = [...host.children].slice(0, n * n);
  let make;
  const p = layer(host, n, (q, T, scene) => {
    const form = new T.RoundedBoxGeometry(0.94, 0.94, 0.62, 3, 0.13).translate(0, 0, 0.31);
    const looks = {};
    make = (c, ghost) => {
      const m = mesh(T, form, (looks[`${c}${ghost}`] ||= paint(T, c, 0.28, ghost ? { transparent: true, opacity: 0.5 } : {})), [0, 0, 0], !ghost);
      scene.add(m);
      return m;
    };
  }, () => sync(true));
  function sync(snap) {
    if (!p.w) return;
    cells.forEach((el, k) => {
      const name = [...el.classList].find((x) => /^k\d+$/.test(x));
      const ghost = el.classList.contains('ghost');
      const hot = el.classList.contains('soon') || el.classList.contains('glow');
      const key = name && !el.classList.contains('boom') ? `${name}${ghost}` : '';
      const was = live[k];
      if ((was?.key || '') !== key) {
        live[k] = null;
        if (was) {
          if (snap || was.ghost || key) p.w.scene.remove(was);
          else {
            const side = ((k * 37) % 10) / 10 - 0.45;
            p.act(430, (e) => {
              was.position.z = Math.sin(e * 2.6) * 2.2;
              was.rotation.set(e * 3, side * e * 5, 0);
              was.scale.setScalar(Math.max(0.01, 1 - e * e) * (was.size || 1));
              if (e === 1) was.removeFromParent();
            }, (k % n) * 16);
          }
        }
        if (key) {
          const m = make(color(el, name), ghost);
          const at = p.spot(el);
          m.size = at.w * 1.02;
          Object.assign(m, { key, ghost });
          m.position.set(at.x, at.y, 0);
          m.scale.setScalar(m.size);
          live[k] = m;
          if (!snap && !ghost && !(was?.ghost && was.key.startsWith(name))) p.act(170, (e) => (m.position.z = (1 - ease(e)) * 0.9));
        }
      }
      if (live[k] && !p.moves.length) live[k].position.z = hot ? 0.22 : 0;
    });
    p.wake();
  }
  const eye = new MutationObserver(() => sync(false));
  eye.observe(host, { subtree: true, attributes: true, attributeFilter: ['class'] });
  return { end: p.end };
}

// ---------- Shirinliklar ----------
export function sweets(host, w, h, shapes, hues) {
  let make;
  const men = new Map(); // element -> shakl
  const jobs = [];
  const p = layer(host, w, (q, T, scene) => {
    const NS = 'http://www.w3.org/2000/svg';
    const forms = shapes.map((d, k) => {
      if (k === 2) return new T.SphereGeometry(0.4, 26, 18).scale(1, 1, 0.62).translate(0, 0, 0.25);
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      const long = path.getTotalLength();
      const s = new T.Shape();
      for (let i = 0; i < 90; i++) {
        const { x, y } = path.getPointAtLength((long * i) / 90);
        s[i ? 'lineTo' : 'moveTo']((x - 50) / 118, (50 - y) / 118);
      }
      return new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.055, bevelSegments: 5, steps: 1 }).translate(0, 0, 0.13);
    });
    const looks = hues.map(([a, b], k) => paint(T, k === 1 ? '#ffc400' : b, 0.14, { emissive: a, emissiveIntensity: 0.16 }));
    const white = paint(T, '#fff', 0.3);
    const bar = new T.CapsuleGeometry(0.035, 0.5, 4, 8);
    const dot = new T.SphereGeometry(0.07, 10, 8);
    make = (kind) => {
      const m = new T.Group();
      if (kind === '*') {
        m.add(mesh(T, new T.SphereGeometry(0.4, 26, 18), paint(T, '#5a2e18', 0.3), [0, 0, 0.32]));
        for (let k = 0; k < 16; k++) {
          const [a, r] = [k * 2.4, 0.06 + k * 0.021];
          m.add(mesh(T, dot, looks[k % 6], [Math.cos(a) * r, Math.sin(a) * r, 0.32 + Math.sqrt(Math.max(0, 0.16 - r * r))], false));
        }
      } else {
        const k = Number(kind[0]);
        m.add(mesh(T, forms[k], looks[k]));
        if (k === 2) m.add(mesh(T, new T.TorusGeometry(0.22, 0.035, 8, 26), white, [0, 0, 0.45], false));
        if (k === 4) m.add(mesh(T, new T.SphereGeometry(0.11, 14, 10), paint(T, '#ffe26b', 0.3), [0, 0, 0.44], false));
        if (k === 5) for (const x of [-1, 1]) {
          const wing = mesh(T, new T.ConeGeometry(0.2, 0.2, 14).rotateZ(x * BOLT), looks[5], [x * 0.38, 0, 0.26]);
          m.add(wing);
        }
        if (kind[1] === 'h' || kind[1] === 'v') for (const s of [-0.14, 0, 0.14]) {
          const b = mesh(T, bar, white, kind[1] === 'h' ? [0, s, 0.44] : [s, 0, 0.44], false);
          if (kind[1] === 'h') b.rotation.z = BOLT;
          m.add(b);
        }
        if (kind[1] === 'b') m.add(mesh(T, new T.TorusGeometry(0.42, 0.05, 10, 34), white, [0, 0, 0.18]));
      }
      m.kind = kind;
      scene.add(m);
      return m;
    };
    q.each = (now) => {
      for (const [el, m] of men) {
        const [sel, strong] = [el.classList.contains('sel') || el.classList.contains('nudge'), m.kind.length > 1 || m.kind === '*'];
        m.rotation.y = sel && !still ? Math.sin(now / 130) * 0.45 : strong && !still ? Math.sin(now / 420) * 0.3 : 0;
        if (!m.going) m.position.z = sel ? 0.35 : 0;
      }
    };
    q.busy = () => !still && [...men].some(([el, m]) => el.classList.contains('sel') || el.classList.contains('nudge') || m.kind.length > 1 || m.kind === '*');
  }, () => p.w && jobs.splice(0).forEach((f) => f()), { lean: 0.3 });
  const run = (f) => (p.w ? f() : jobs.push(f));
  const spot = (at) => [(at % w) + 0.5 - w / 2, h / 2 - Math.floor(at / w) - 0.5];
  const put = (el, m, at, snap) => {
    const [x, y] = spot(at);
    if (snap) return m.position.set(x, y, 0);
    const from = m.position.clone();
    const go = Math.hypot(x - from.x, y - from.y);
    if (go < 0.01) return;
    const mark = (m.going = (m.run = (m.run || 0) + 1));
    p.act(240, (e) => {
      if (m.run !== mark) return;
      const q = e < 0.8 ? ease(e / 0.8) : 1 + Math.sin(((e - 0.8) / 0.2) * Math.PI) * (Math.abs(x - from.x) < 0.01 ? 0.03 : 0);
      m.position.set(from.x + (x - from.x) * q, from.y + (y - from.y) * q, 0);
      if (e === 1) m.going = 0;
    });
  };
  return {
    end: p.end,
    wake: () => p.wake(),
    paint: (el, kind) => run(() => {
      const was = men.get(el);
      if (was?.kind === kind) return;
      const m = make(kind);
      if (was) {
        m.position.copy(was.position);
        was.removeFromParent();
        p.act(260, (e) => m.scale.setScalar(1 + Math.sin(e * Math.PI) * 0.4));
      }
      men.set(el, m);
      p.wake();
    }),
    place: (el, at, snap) => run(() => {
      const m = men.get(el);
      if (m) put(el, m, at, snap || !m.placed);
      if (m) m.placed = true;
      p.wake();
    }),
    gone: (el) => run(() => {
      const m = men.get(el);
      if (!m) return;
      men.delete(el);
      p.act(230, (e) => {
        m.scale.setScalar(Math.max(0.01, (1 - e) * (1 + e)));
        m.rotation.z = e * 2;
        m.position.z = e * 0.9;
        if (e === 1) m.removeFromParent();
      });
    }),
    clear: () => run(() => {
      for (const m of men.values()) m.removeFromParent();
      men.clear();
    }),
  };
}
