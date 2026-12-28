// Fon animatsiyasi: gulbarg, qor, kapalak, fonus va boshqalar. startFx({ kind, colors })
(function () {
  'use strict';
  const P = (d) => new Path2D(d);
  const SHAPE = {
    petal: P('M0-9C8-6 8 6 0 9C-6 5-7-5 0-9z'),
    leaf: P('M0-11L3-5L7-7L6-1L11 0L6 4L7 8L0 6L-7 8L-6 4L-11 0L-6-1L-7-7L-3-5z'),
    green: P('M0-11C7-5 6 5 0 11C-6 5-7-5 0-11z'),
    wing: P('M0-2C4-14 17-16 17-8C17-1 8 1 0 1zM0 1C8 1 13 5 11 10C9 15 2 10 0 3z'),
    lantern: P('M-8-11C-11-2-9 7-6 11H6C9 7 11-2 8-11C4-15-4-15-8-11z'),
    spark: P('M0-9L1.6-1.6L9 0L1.6 1.6L0 9L-1.6 1.6L-9 0L-1.6-1.6z'),
    romb: P('M0-9L6 0L0 9L-6 0z'),
  };
  // n: soni, s: o'lcham, vy: tik tezlik (px/s, manfiy — tepaga), vx: yonga, sway: tebranish, spin: aylanish
  const KINDS = {
    petal: { n: 20, s: [0.7, 1.4], vy: [22, 48], vx: [-6, 14], sway: 26, spin: 1, flip: true, a: 0.85 },
    leaf: { n: 16, s: [0.9, 1.7], vy: [26, 54], vx: [-8, 14], sway: 34, spin: 1.2, flip: true, a: 0.85 },
    green: { n: 14, s: [0.6, 1.1], vy: [18, 38], vx: [-6, 12], sway: 28, spin: 0.8, flip: true, a: 0.7 },
    snow: { n: 50, s: [1.2, 3.6], vy: [20, 60], vx: [-5, 9], sway: 16, a: 0.9 },
    dust: { n: 30, s: [0.4, 1.1], vy: [-20, -6], vx: [-4, 4], sway: 14, a: 0.9, twinkle: true },
    star: { n: 26, s: [0.35, 0.9], vy: [0, 0], vx: [0, 0], sway: 0, a: 0.95, twinkle: true, meteor: true },
    romb: { n: 16, s: [0.45, 0.9], vy: [18, 40], vx: [-5, 5], sway: 18, spin: 1, flip: true, a: 0.8 },
    lantern: { n: 9, s: [0.7, 1.6], vy: [-30, -14], vx: [-3, 5], sway: 16, a: 0.95 },
    bubble: { n: 16, s: [3, 9], vy: [-42, -16], vx: [-3, 3], sway: 14, a: 0.6 },
    butterfly: { n: 7, s: [0.7, 1.25], vy: [-9, 7], vx: [16, 34], sway: 34, a: 0.95 },
    bird: { n: 7, s: [0.6, 1.2], vy: [-5, 3], vx: [18, 36], sway: 10, a: 0.75, top: 0.45 },
    dot: { n: 12, s: [2, 5], vy: [-14, -5], vx: [-5, 5], sway: 20, a: 0.5 },
  };
  const rnd = (a, b) => a + Math.random() * (b - a);

  window.startFx = function (fx) {
    const k = KINDS[fx.kind];
    if (!k || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const c = document.createElement('canvas');
    c.id = 'fx';
    c.setAttribute('aria-hidden', 'true');
    document.body.append(c);
    const g = c.getContext('2d');
    let w, h, last = 0, raf = 0, meteor = null, nextMeteor = 3;
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * d;
      c.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    addEventListener('resize', size);
    // Bosh sahifadan pastda matn o'qilishi uchun bezaklar xiralashadi
    const dim = () => c.classList.toggle('dim', scrollY > innerHeight * 0.5);
    addEventListener('scroll', dim, { passive: true });
    dim();
    const make = () => ({
      x: rnd(0, w), y: rnd(0, h * (k.top || 1)), s: rnd(...k.s), vy: rnd(...k.vy), vx: rnd(...k.vx), t: rnd(0, 60), f: rnd(0.4, 1.1), r: rnd(0, 6.28), sp: rnd(-1, 1) * (k.spin || 0),
      c: fx.colors[Math.floor(Math.random() * fx.colors.length)],
    });
    const items = Array.from({ length: k.n }, make);

    function draw(p) {
      const x = p.x + Math.sin(p.t * p.f) * k.sway;
      const y = p.y + (fx.kind === 'butterfly' ? Math.sin(p.t * p.f * 1.7) * 26 : 0);
      g.save();
      g.translate(x, y);
      g.globalAlpha = k.a * (k.twinkle ? 0.25 + 0.75 * Math.abs(Math.sin(p.t * p.f * 1.4)) : 1);
      g.fillStyle = g.strokeStyle = p.c;
      if (fx.kind === 'snow' || fx.kind === 'dot') {
        g.beginPath();
        g.arc(0, 0, p.s, 0, 7);
        g.fill();
      } else if (fx.kind === 'bubble') {
        g.beginPath();
        g.arc(0, 0, p.s, 0, 7);
        g.lineWidth = 1.3;
        g.stroke();
        g.beginPath();
        g.arc(-p.s * 0.3, -p.s * 0.35, p.s * 0.2, 0, 7);
        g.fill();
      } else if (fx.kind === 'bird') {
        const f = Math.sin(p.t * 6) * 5;
        g.scale(p.s, p.s);
        g.lineWidth = 2;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-12, -f);
        g.quadraticCurveTo(-5, -6 + f * 0.3, 0, 0);
        g.quadraticCurveTo(5, -6 + f * 0.3, 12, -f);
        g.stroke();
      } else if (fx.kind === 'butterfly') {
        const f = 0.25 + 0.75 * Math.abs(Math.sin(p.t * 7));
        g.rotate(0.5 + Math.sin(p.t) * 0.25);
        for (const side of [-1, 1]) {
          g.save();
          g.scale(side * f * p.s, p.s);
          g.fill(SHAPE.wing);
          g.restore();
        }
        g.fillStyle = '#4a3b5c';
        g.fillRect(-0.9, -5 * p.s, 1.8, 12 * p.s);
      } else if (fx.kind === 'lantern') {
        const glow = g.createRadialGradient(0, 2, 2, 0, 2, 34 * p.s);
        glow.addColorStop(0, 'rgba(255,190,90,.5)');
        glow.addColorStop(1, 'rgba(255,190,90,0)');
        g.fillStyle = glow;
        g.fillRect(-36 * p.s, -36 * p.s, 72 * p.s, 72 * p.s);
        g.scale(p.s, p.s);
        g.rotate(Math.sin(p.t * p.f) * 0.09);
        g.fillStyle = p.c;
        g.fill(SHAPE.lantern);
        g.fillStyle = 'rgba(255,240,190,.75)';
        g.beginPath();
        g.ellipse(0, 5, 4, 5 + Math.sin(p.t * 9) * 0.6, 0, 0, 7);
        g.fill();
      } else {
        g.rotate(p.r);
        g.scale(p.s * (k.flip ? 0.35 + 0.65 * Math.abs(Math.cos(p.t * p.f)) : 1), p.s);
        g.fill(SHAPE[{ dust: 'spark', star: 'spark' }[fx.kind] || fx.kind]);
      }
      g.restore();
    }
    function frame(ms) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((ms - last) / 1000 || 0, 0.05);
      last = ms;
      g.clearRect(0, 0, w, h);
      for (const p of items) {
        p.t += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.sp * dt;
        const m = 50;
        if (p.y > h + m) p.y = -m;
        if (p.y < -m) p.y = k.top ? h * k.top : h + m;
        if (p.x > w + m) p.x = -m;
        if (p.x < -m) p.x = w + m;
        draw(p);
      }
      if (k.meteor) {
        nextMeteor -= dt;
        if (nextMeteor < 0 && !meteor) meteor = { x: rnd(w * 0.3, w), y: rnd(0, h * 0.35), t: 0 };
        if (meteor) {
          meteor.t += dt;
          const q = meteor.t / 0.9;
          const x = meteor.x - q * 240;
          const y = meteor.y + q * 120;
          const l = g.createLinearGradient(x, y, x + 90, y - 45);
          l.addColorStop(0, `rgba(255,255,255,${Math.max(0, 1 - q)})`);
          l.addColorStop(1, 'rgba(255,255,255,0)');
          g.strokeStyle = l;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 90, y - 45);
          g.stroke();
          if (q >= 1) {
            meteor = null;
            nextMeteor = rnd(3, 7);
          }
        }
      }
    }
    raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    });
  };
})();
