// Poyga boshqaruvi: ◀ ▶ tugmalar, rul yoki barmoq. Birinchi ikkitasida gaz va tormoz bor. Tanlov telefonda eslab qolinadi.
import { make } from './table.js';

const KEY = 'oyin-rul';
const MODES = [['tugma', '◀ ▶', 'Tugma'], ['rul', '', 'Rul'], ['barmoq', '👆', 'Barmoq']];
const [FULL, MOST] = [80, 115]; // rul necha gradusda to'liq buriladi va eng ko'pi qancha aylanadi
const wheel = (size) => `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="#17181d" stroke-width="13"/><circle cx="50" cy="50" r="42" fill="none" stroke="#4b4f5a" stroke-width="3"/><path d="M12 47h76v11H66q-6 3-9 12v20H43V70q-3-9-9-12H12z" fill="#2a2d36"/><circle cx="50" cy="54" r="12" fill="#d8dce4"/><circle cx="50" cy="54" r="8" fill="#17181d"/><path d="M46 1.5h8v13h-8z" fill="#ff3048"/></svg>`;

export function saved() {
  try {
    const k = localStorage.getItem(KEY);
    if (MODES.some(([m]) => m === k)) return k;
  } catch {
    // saqlash taqiqlangan bo'lsa, odatdagisi turadi
  }
  return 'tugma';
}
// fire - tayyor nitro tugmasi. Natija: { el, mode, turn (-1..1), pedal (0 bo'sh, 1 gaz, 2 tormoz) }
export function controls(fire, { press, changed }) {
  const c = { el: make('div', 'drive'), mode: saved(), turn: 0, pedal: 1 };
  const hold = { side: 0, gas: false, brake: false, angle: 0 };
  const button = (cls, html, label) => {
    const b = make('button', cls, html);
    b.type = 'button';
    b.ariaLabel = label;
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  };
  // Barmoq tugmada turganini kuzatadi: down/move har harakatda, up qo'yib yuborilganda.
  const watch = (b, down, up, move = down) => {
    let id = null;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (id !== null) return;
      id = e.pointerId;
      b.setPointerCapture?.(id);
      down(e);
    });
    b.addEventListener('pointermove', (e) => e.pointerId === id && move(e));
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(name, (e) => {
      if (e.pointerId !== id) return;
      id = null;
      up();
    });
    return () => (id = null);
  };

  // ◀ ▶ bitta maydon: barmoqni ko'tarmasdan biridan ikkinchisiga o'tsa bo'ladi.
  const arrows = make('div', 'steer');
  const [left, right] = [button('pedal', '◀', 'Chapga'), button('pedal', '▶', 'Oʻngga')];
  arrows.append(left, right);
  const lean = (side) => {
    hold.side = side;
    left.classList.toggle('on', side < 0);
    right.classList.toggle('on', side > 0);
  };
  const free1 = watch(arrows, (e) => {
    const r = arrows.getBoundingClientRect();
    lean(e.clientX < r.left + r.width / 2 ? -1 : 1);
  }, () => lean(0));

  const ring = make('div', 'rul-ring', wheel('100%'));
  ring.ariaLabel = 'Rul';
  let from = 0;
  const at = (e) => {
    const r = ring.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
  const spin = (angle) => {
    hold.angle = angle;
    ring.firstElementChild.style.transform = `rotate(${angle}deg)`;
  };
  const free2 = watch(ring, (e) => {
    ring.classList.add('held');
    from = at(e);
  }, () => {
    ring.classList.remove('held');
    spin(0);
  }, (e) => {
    const now = at(e);
    const by = ((now - from + 540) % 360) - 180; // 180 gradusdan o'tganda sakramasin
    from = now;
    spin(Math.max(-MOST, Math.min(MOST, hold.angle + by)));
  });

  const pedal = (name, cls, html, label) => {
    const b = button(`pedal ${cls}`, html, label);
    const set = (on) => () => {
      if (on && !hold[name]) press(name);
      hold[name] = on;
      b.classList.toggle('on', on);
    };
    return [b, set, watch(b, set(true), set(false), () => {})];
  };
  const [gas, setGas, free3] = pedal('gas', 'gas', '<i></i>Gaz', 'Gaz');
  const [brake, setBrake, free4] = pedal('brake', 'brake', '<i></i>Tormoz', 'Tormoz');
  const release = () => {
    for (const f of [free1, free2, free3, free4]) f();
    lean(0);
    spin(0);
    ring.classList.remove('held');
    setGas(false)();
    setBrake(false)();
  };
  // Ilovadan chiqilsa yoki bildirishnoma tushsa, gaz bosilgancha qolib ketmasin.
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);

  const pads = make('div', 'pads');
  const pick = make('div', 'drive-pick');
  pick.setAttribute('role', 'group');
  pick.ariaLabel = 'Boshqaruv turi';
  const choices = MODES.map(([mode, icon, name]) => {
    const b = button('', `${icon || wheel(17)}<span>${name}</span>`, name);
    b.onclick = () => {
      c.mode = mode;
      try {
        localStorage.setItem(KEY, mode);
      } catch {
        // yuqoridagi kabi
      }
      show();
    };
    return b;
  });
  pick.append(...choices);
  function show() {
    release();
    choices.forEach((b, k) => {
      b.classList.toggle('on', MODES[k][0] === c.mode);
      b.ariaPressed = String(MODES[k][0] === c.mode);
    });
    pads.className = `pads ${c.mode}`;
    pads.replaceChildren(...(c.mode === 'barmoq' ? [fire] : [c.mode === 'rul' ? ring : arrows, fire, brake, gas]));
    c.turn = 0;
    changed(c.mode);
  }
  c.el.append(pads, pick);
  // Klaviatura ham shu tugmalarni bosadi.
  c.key = (key, down) => {
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const side = key === 'ArrowLeft' ? -1 : 1;
      if (down) lean(side);
      else if (hold.side === side) lean(0);
    } else if (key === 'ArrowUp') setGas(down)();
    else if (key === 'ArrowDown') setBrake(down)();
    else return false;
    return true;
  };
  // Har qadamda chaqiriladi: burish birdan emas, silliq kuchayadi.
  c.tick = () => {
    const want = hold.side || Math.max(-1, Math.min(1, hold.angle / FULL));
    c.turn += (want - c.turn) * (want ? 0.4 : 0.6);
    if (Math.abs(c.turn) < 0.03) c.turn = 0;
    c.pedal = c.mode === 'barmoq' ? 1 : hold.brake ? 2 : hold.gas ? 1 : 0;
  };
  show();
  return c;
}
