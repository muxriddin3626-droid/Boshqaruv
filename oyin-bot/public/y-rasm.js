// Raqamli bo'yash: rasm tanlash, rang tanlash va kataklarni bosish yoki surib bo'yash.
import { el, button } from './yakka.js';
import { sound, buzz } from './fx.js';
import { PICS, SIDE, cellsOf } from './rasmlar.js';

const colorsOf = (p) => p[1].split(' ');
const PAPER = '#f4eef6';
const gray = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const v = Math.round(150 + (0.3 * r + 0.59 * g + 0.11 * b) * 0.38);
  return `rgb(${v},${v},${v + 3})`;
};
function thumb(k, done, some) {
  const c = document.createElement('canvas');
  c.width = c.height = SIDE;
  const x = c.getContext('2d');
  const colors = colorsOf(PICS[k]);
  cellsOf(PICS[k]).forEach((n, i) => {
    if (!n) return;
    x.fillStyle = done || some?.[i] === '1' ? colors[n - 1] : gray(colors[n - 1]);
    x.fillRect(i % SIDE, Math.floor(i / SIDE), 1, 1);
  });
  return c;
}

export function mount(ctx) {
  let stop = null;
  function gallery() {
    stop?.();
    stop = null;
    ctx.title('Rasmlar');
    ctx.tools([]);
    ctx.root.className = 'stage s-rasm';
    const { done } = ctx.info();
    ctx.root.replaceChildren(el('div', 'pics', PICS.map((p, k) => {
      const some = ctx.store.get(`p${k}`);
      const b = button(`shot${done.includes(k) ? ' ok' : ''}`, '', () => paintOne(k));
      b.append(thumb(k, done.includes(k), some), el('span', '', done.includes(k) ? `${p[0]} ✅` : some ? `${p[0]} ✏️` : p[0]));
      return b;
    })));
  }

  function paintOne(k) {
    const cells = cellsOf(PICS[k]);
    const colors = colorsOf(PICS[k]);
    const saved = ctx.store.get(`p${k}`);
    const on = cells.map((_, i) => saved?.[i] === '1');
    const left = colors.map((_, c) => cells.filter((n, i) => n === c + 1 && !on[i]).length);
    let color = Math.max(0, left.findIndex((n) => n));
    let over = false;
    ctx.title(PICS[k][0]);
    ctx.root.className = 'stage s-rasm one';
    const canvas = document.createElement('canvas');
    canvas.className = 'paper';
    canvas.setAttribute('role', 'application');
    canvas.ariaLabel = `${PICS[k][0]} rasmi`;
    const palette = el('div', 'palette');
    ctx.root.replaceChildren(canvas, palette);
    scrollTo(0, 0);
    const x = canvas.getContext('2d');
    let unit;
    const flash = new Map(); // yangi bo'yalgan kataklar yaltirab turadi

    function fit() {
      const w = canvas.clientWidth;
      const d = Math.min(3, devicePixelRatio || 1);
      canvas.width = canvas.height = Math.round(w * d);
      unit = canvas.width / SIDE;
      draw();
    }
    function draw() {
      const t = performance.now();
      x.fillStyle = PAPER;
      x.fillRect(0, 0, canvas.width, canvas.height);
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = `800 ${unit * 0.6}px Nunito, sans-serif`;
      cells.forEach((n, i) => {
        if (!n) return;
        const [cx, cy] = [(i % SIDE) * unit, Math.floor(i / SIDE) * unit];
        if (on[i]) {
          x.fillStyle = colors[n - 1];
          x.fillRect(cx, cy, unit + 0.7, unit + 0.7);
          const age = t - (flash.get(i) ?? -1e9);
          if (age < 260) {
            x.fillStyle = `rgba(255,255,255,${0.75 * (1 - Math.max(0, age) / 260)})`;
            x.fillRect(cx, cy, unit + 0.7, unit + 0.7);
          }
          return;
        }
        const mine = n - 1 === color;
        x.fillStyle = mine ? '#b9aecb' : '#fff';
        x.fillRect(cx, cy, unit, unit);
        x.strokeStyle = '#d9cfe2';
        x.lineWidth = unit * 0.05;
        x.strokeRect(cx, cy, unit, unit);
        x.fillStyle = mine ? '#33244a' : '#8d809e';
        x.fillText(n, cx + unit / 2, cy + unit * 0.55);
      });
      for (const [i, at] of flash) if (t - at > 260) flash.delete(i);
      if (flash.size) requestAnimationFrame(draw);
    }
    function pots() {
      palette.replaceChildren(...colors.map((c, i) => {
        const b = button(`pot${i === color ? ' on' : ''}${left[i] ? '' : ' empty'}`, '', () => {
          if (!left[i]) return;
          color = i;
          sound('pop');
          pots();
          draw();
        });
        const total = cells.filter((n) => n === i + 1).length;
        b.style.setProperty('--c', c);
        b.style.setProperty('--p', `${Math.round((1 - left[i] / total) * 100)}%`);
        b.append(el('b', '', left[i] ? String(i + 1) : '✓'));
        b.ariaLabel = `${i + 1}-rang, ${left[i]} katak qoldi`;
        return b;
      }));
    }
    // Bosilgan joydan yonma-yon turgan hamma shu raqamli kataklar bo'yaladi.
    function fill(from) {
      const t = performance.now();
      const line = [[from, 0]];
      on[from] = true;
      for (const [i, d] of line) {
        flash.set(i, t + d * 14);
        const c = i % SIDE;
        for (const j of [i - SIDE, i + SIDE, c ? i - 1 : -1, c < SIDE - 1 ? i + 1 : -1]) {
          if (j < 0 || j >= cells.length || on[j] || cells[j] !== cells[i]) continue;
          on[j] = true;
          line.push([j, d + 1]);
        }
      }
      left[color] -= line.length;
      sound('pop');
      buzz('move');
      ctx.store.set(on.map((v) => (v ? 1 : 0)).join(''), `p${k}`);
      if (!left[color]) {
        sound('coin');
        const next = left.findIndex((n) => n);
        if (next < 0) finish();
        else color = next;
      }
      pots();
      draw();
    }
    async function finish() {
      over = true;
      const again = ctx.info().done.includes(k);
      ctx.store.set(null, `p${k}`);
      const art = thumb(k, true);
      art.className = 'art-pic';
      if (again) {
        sound('win');
        ctx.toast('Rasm yana tayyor! ✨');
        return setTimeout(() => ctx.alive() && gallery(), 1500);
      }
      await ctx.win({ pic: k, art, head: 'Rasm tayyor!', text: PICS[k][0], next: 'Boshqa rasm ▶️', go: gallery, title: PICS[k][0], line: 'Raqamlab boʻyadim 🎨' });
      return undefined;
    }
    let held = false;
    const at = (e) => {
      const r = canvas.getBoundingClientRect();
      const [c, w] = [Math.floor(((e.clientX - r.left) / r.width) * SIDE), Math.floor(((e.clientY - r.top) / r.height) * SIDE)];
      return c < 0 || w < 0 || c >= SIDE || w >= SIDE ? -1 : w * SIDE + c;
    };
    canvas.onpointerdown = (e) => {
      if (over) return;
      held = true;
      canvas.setPointerCapture?.(e.pointerId);
      // Barmoq uchi katakdan katta: yaqin atrofdagi mos katak olinadi.
      const i = at(e);
      const near = i < 0 ? -1 : [i, i - 1, i + 1, i - SIDE, i + SIDE, i - SIDE - 1, i - SIDE + 1, i + SIDE - 1, i + SIDE + 1].find((j) => cells[j] === color + 1 && !on[j]);
      if (near >= 0) fill(near);
      else if (cells[i] && !on[i]) {
        sound('miss');
        const pot = palette.children[cells[i] - 1];
        pot.classList.remove('look');
        requestAnimationFrame(() => pot.classList.add('look'));
      }
    };
    canvas.onpointermove = (e) => {
      if (!held || over) return;
      const i = at(e);
      if (i >= 0 && cells[i] === color + 1 && !on[i]) fill(i);
    };
    canvas.onpointerup = canvas.onpointercancel = () => (held = false);
    ctx.tools([
      { icon: '🖼️', text: 'Rasmlar', fn: gallery },
      { icon: '🪄', text: 'Rangni toʻldirish', key: 'sehr', can: () => !over, fn: () => {
        const first = cells.findIndex((n, i) => n === color + 1 && !on[i]);
        const c = color;
        for (let i = first; i >= 0 && i < cells.length; i++) if (cells[i] === c + 1 && !on[i]) fill(i);
      } },
    ]);
    pots();
    fit();
    document.fonts?.load('800 20px Nunito').then(draw, () => {});
    addEventListener('resize', fit);
    stop = () => removeEventListener('resize', fit);
  }
  gallery();
  return () => stop?.();
}
