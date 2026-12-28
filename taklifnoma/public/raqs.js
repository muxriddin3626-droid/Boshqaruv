// "Raqs": ekran qizil yaltiroq bilan qoplangan. Barmoq bilan sidirilsa yoki bosilsa, yaltiroqlar uchib ketadi,
// orqasidagi parda ochiladi va yorug' sahnada raqsga tushayotgan juftlik (yoki mijozning o'zi) ko'rinadi.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const MONTHS = Kino.MONTHS;
  const TONE = ['#3a0207', '#5e050d', '#8d0a15', '#b81320', '#e02a35', '#ff6a63', '#ffd9cf', '#ffffff'];

  function glitter(cover) {
    const c = el('canvas', 'yal');
    cover.prepend(c);
    const g = c.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let w, h, base, bg, blown = 0, ox = 0, oy = 0, last = 0;
    const fly = [];
    const spark = [];
    function size() {
      const r = Math.min(devicePixelRatio || 1, 2);
      w = cover.clientWidth;
      h = cover.clientHeight;
      c.width = w * r;
      c.height = h * r;
      g.setTransform(r, 0, 0, r, 0, 0);
      base = Dala.canvas(c.width, c.height);
      bg = base.getContext('2d');
      bg.scale(r, r);
      const f = bg.createLinearGradient(0, 0, w, h);
      f.addColorStop(0, '#2a0105');
      f.addColorStop(0.45, '#7a0812');
      f.addColorStop(1, '#250104');
      bg.fillStyle = f;
      bg.fillRect(0, 0, w, h);
      seed = 7;
      spark.length = 0;
      for (let i = 0; i < w * h * 0.075; i++) {
        const x = rnd() * w, y = rnd() * h, lit = 1 - Math.min(1, Math.abs((x / w + (1 - y / h)) / 2 - 0.5) * 2.3); // diagonal yorug'lik
        const k = Math.min(7, Math.floor(rnd() ** (2.3 - lit * 1.5) * 7.99));
        const s = 0.6 + rnd() * 1.3;
        bg.fillStyle = TONE[k];
        bg.globalAlpha = 0.55 + rnd() * 0.45;
        bg.fillRect(x, y, s, s);
        if (k > 5 && spark.length < 190 && rnd() < 0.25) spark.push([x, y, rnd() * 6.28, 1 + rnd() * 1.6]);
      }
      bg.globalAlpha = 1;
    }
    size();
    addEventListener('resize', size);
    const wipe = (x, y, r) => {
      const f = bg.createRadialGradient(x, y, r * 0.45, x, y, r);
      f.addColorStop(0, '#000');
      f.addColorStop(1, 'transparent');
      bg.globalCompositeOperation = 'destination-out';
      bg.fillStyle = f;
      bg.beginPath();
      bg.arc(x, y, r, 0, 7);
      bg.fill();
      bg.globalCompositeOperation = 'source-over';
    };
    const throwUp = (x, y, a, v) => {
      if (fly.length < 5000) fly.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: 1.1 + rnd() * 1.7, s: 1 + rnd() ** 2 * 2.6, c: TONE[3 + Math.floor(rnd() * 5)] });
    };
    function step(now) {
      if (!c.isConnected) return removeEventListener('resize', size);
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (blown) {
        const t = (now - blown) / 1000;
        const r = t * 760;
        if (t < 1.7) {
          wipe(ox, oy, r + 30);
          for (let i = 0; i < 5200 * dt; i++) {
            const a = rnd() * 6.283, x = ox + Math.cos(a) * r, y = oy + Math.sin(a) * r;
            if (x > -10 && x < w + 10 && y > -10 && y < h + 10) throwUp(x, y, a, 90 + rnd() * 330);
          }
        } else if (t > 1.7) bg.clearRect(0, 0, w, h);
      }
      g.clearRect(0, 0, w, h);
      g.drawImage(base, 0, 0, w, h);
      if (!blown) {
        g.fillStyle = '#fff';
        for (const [x, y, p, s] of spark) {
          const a = Math.sin(now / 420 + p);
          if (a < 0.2) continue;
          g.globalAlpha = a;
          g.fillRect(x - s / 2, y - s / 2, s, s);
          if (a > 0.9) {
            g.fillRect(x - s * 2, y - 0.3, s * 4, 0.6);
            g.fillRect(x - 0.3, y - s * 2, 0.6, s * 4);
          }
        }
      }
      for (let i = fly.length - 1; i >= 0; i--) {
        const p = fly[i];
        p.t += dt;
        if (p.t > p.life) {
          fly[i] = fly[fly.length - 1];
          fly.pop();
          continue;
        }
        p.vx *= 1 - 1.5 * dt;
        p.vy = p.vy * (1 - 1.1 * dt) + 150 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        g.globalAlpha = (1 - (p.t / p.life) ** 2) * (0.55 + 0.45 * Math.sin(p.t * 22 + p.s * 9));
        g.fillStyle = p.c;
        g.fillRect(p.x, p.y, p.s, p.s);
      }
      g.globalAlpha = 1;
      if (!still) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);

    let px = null, py = 0, way = 0;
    const at = (e) => {
      const b = cover.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    cover.addEventListener('pointerdown', (e) => {
      [px, py] = at(e);
    });
    cover.addEventListener('pointermove', (e) => {
      if (px === null || blown || still) return;
      const [x, y] = at(e);
      const d = Math.hypot(x - px, y - py), a = Math.atan2(y - py, x - px), n = Math.ceil(d / 9);
      for (let i = 1; i <= n; i++) wipe(px + ((x - px) * i) / n, py + ((y - py) * i) / n, 40);
      for (let i = 0; i < d * 2.2; i++) throwUp(x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 60, a + (rnd() - 0.5) * 1.9, 60 + rnd() * 260);
      way += d;
      [px, py] = [x, y];
      if (way > 300) cover.click(); // yetarlicha sidirildi: qolgani o'zi uchadi
    });
    addEventListener('pointerup', () => (px = null));
    addEventListener('pointercancel', () => (px = null));
    cover.addEventListener('click', (e) => {
      if (blown) return;
      [ox, oy] = px !== null ? [px, py] : e.clientX || e.clientY ? at(e) : [w / 2, h * 0.62];
      blown = performance.now();
      if (still) c.remove();
    });
  }

  function names(d) {
    const h = el('div', 'xat');
    h.translate = false;
    h.style.setProperty('--n', Math.max(6, d.groom.length, d.bride.length));
    h.append(el('span', '', d.groom), el('b', '', '&'), el('span', '', d.bride));
    return h;
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.raqs = '';
    root.dataset.hold = 3100;
    const cover = $('cover');
    for (const s of ['l', 'r']) {
      const p = el('span', `prd ${s}`);
      p.append(el('i'));
      cover.prepend(p);
    }
    glitter(cover);
    cover.append(cover.querySelector('.yal'));
    const cv = cover.querySelector('.cv');
    cover.append(cv);
    cv.prepend(el('span', 'sir', 'Yaltiroqlar ostida taklifnoma yashiringan'), el('span', 'sid', 'Yaltiroqlarni suring'));
    $('hint').textContent = 'yoki shunchaki bosing';

    const hero = document.querySelector('.hero');
    const h1 = hero.querySelector('h1');
    h1.removeAttribute('data-t');
    h1.replaceChildren(names(d));
    h1.before(el('p', 'inv', "Nikoh to'yiga taklifnoma"));
    const pic = hero.querySelector('.pic');
    $('heroImg').remove();
    pic.prepend(el('i', 'nurlar'));
    if (!d.cut) pic.append(el('i', 'raqqos'));
    if (d.photo) {
      const s = el('section', 'dark rasmi');
      const f = el('div', 'ph rv');
      const i = el('img');
      i.src = d.photo;
      i.alt = `${d.groom}, ${d.bride}`;
      f.append(i);
      s.append(f);
      document.querySelector('.welcome').after(s);
    }
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    $('heroDate').textContent = `${day} / ${MONTHS[m - 1].toLowerCase()} / ${y}`;
    const end = document.querySelector('.final');
    end.append(names(d));
    end.lastChild.classList.add('rv');
  }
  window.Raqs = { build, finish };
})();
