// Harakatli o'yinlar uchun umumiy: ekranga mos maydon, chizish sikli va barmoq bilan surish.
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };

// draw(ctx, w, h, now) har kadrda chaqiriladi, maydon ekrandan olinsa to'xtaydi.
export function stage(cls, label, ratio, draw) {
  const el = document.createElement('canvas');
  el.className = `arena ${cls}`;
  el.style.aspectRatio = String(ratio);
  el.setAttribute('role', 'application');
  el.ariaLabel = label;
  const ctx = el.getContext('2d');
  let running = false;
  // Ekran 3x boʻlsa rasm ham 3x chiziladi. Telefon ulgurmasa (kadrlar siyraklashsa) 2x ga tushadi.
  let sharp = 3;
  let slow = 0;
  let last = 0;
  const loop = (now) => {
    if (!el.isConnected) {
      running = false;
      return;
    }
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (sharp > 2 && last) slow = Math.max(0, slow + (now - last > 24 ? 1 : -0.34));
    last = now;
    if (slow > 24) sharp = 2;
    const k = Math.min(sharp, el.sharp || 3, devicePixelRatio || 1);
    if (el.width !== Math.round(w * k) || el.height !== Math.round(h * k)) [el.width, el.height] = [Math.round(w * k), Math.round(h * k)];
    ctx.setTransform(k, 0, 0, k, 0, 0);
    draw(ctx, w, h, now);
    requestAnimationFrame(loop);
  };
  el.run = () => {
    if (running) return;
    running = true;
    last = 0;
    requestAnimationFrame(loop);
  };
  return el;
}

// Surish tomoni: 0 tepa, 1 o'ng, 2 past, 3 chap. Barmoqni ko'tarmay ketma-ket burish ham mumkin.
export function swipes(el, on) {
  let from = null;
  el.addEventListener('pointerdown', (e) => {
    from = [e.clientX, e.clientY];
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!from) return;
    const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    from = [e.clientX, e.clientY];
    on(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
  });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => (from = null));
  const key = (e) => {
    if (!el.isConnected) return removeEventListener('keydown', key);
    if (!(e.key in KEYS) || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (!e.repeat) on(KEYS[e.key]);
  };
  addEventListener('keydown', key);
}
