// Harf yozishni o'rgatish: barmoq yoki sichqoncha bilan ekranga yoziladi.
// Har harf uchun 3 qadam: 1) qanday yozilishini ko'rish, 2) namuna ustidan yozish, 3) xotiradan yozish.
// Yozilgani namuna bilan solishtiriladi (qancha qismi qoplangan va qancha chetga chiqqan) va baho beriladi.
window.Write = (() => {
  const App = window.App;
  const W = 320;
  const H = 240;
  const PASS_TRACE = 0.72;
  const PASS_MEMORY = 0.66;
  const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u3130-\u318f]/;
  const ARABIC = /[\u0600-\u06ff]/;

  const key = (lang) => `tu-write-${lang}`;
  const scores = (lang) => App.loadStored(key(lang)) || {};
  const best = (lang, glyph) => scores(lang)[glyph] || 0;
  function saveScore(lang, glyph, stars) {
    const all = scores(lang);
    if ((all[glyph] || 0) >= stars) return;
    App.store(key(lang), { ...all, [glyph]: stars });
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function button(cls, text, onClick) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  // «А а», «È è / Ê ê», «ia / ya» → alohida yoziladigan shakllar.
  function glyphsOf(letter) {
    return [...new Set(letter.split(/\s*\/\s*|\s+/).filter(Boolean))];
  }

  const fontFor = (text) =>
    CJK.test(text)
      ? '"Hiragino Sans", "Noto Sans CJK JP", "Noto Sans KR", "Microsoft YaHei", "Malgun Gothic", sans-serif'
      : ARABIC.test(text)
        ? '"Noto Naskh Arabic", "Geeza Pro", "Arial", sans-serif'
        : '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

  function tipFor(text) {
    if (ARABIC.test(text)) return "Arabcha o'ngdan chapga yoziladi. Avval harfning asosiy chizig'ini, keyin nuqta va harakatlarni qo'ying.";
    if (/[\u3400-\u9fff]/.test(text)) return "Iyeroglif qoidasi: yuqoridan pastga, chapdan o'ngga; avval yotiq chiziq, keyin tik chiziq.";
    if (/[\u3040-\u30ff]/.test(text)) return "Kana qoidasi: yuqoridan pastga, chapdan o'ngga. Chiziqlar oxirini biroz «tortib» qo'ying.";
    if (/[\uac00-\ud7af\u3130-\u318f]/.test(text)) return "Hangul qoidasi: yuqoridan pastga, chapdan o'ngga — har bo'g'in bitta kvadratga sig'adi.";
    return "Harfni yozuv chizig'iga qo'yib yozing: kichik harf o'rta chiziqqacha, bosh harf yuqori chiziqqacha.";
  }

  // Namunaning shrift o'lchami — maydonga sig'adigan qilib.
  function layout(ctx, text) {
    const family = fontFor(text);
    let size = CJK.test(text) ? 170 : 160;
    for (;;) {
      ctx.font = `${size}px ${family}`;
      const w = ctx.measureText(text).width;
      if ((w <= W * 0.82 && size <= H * 0.72) || size <= 30) break;
      size -= 6;
    }
    return { font: `${size}px ${family}`, size };
  }

  function drawTemplate(ctx, text, { font }, mode) {
    ctx.save();
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = ARABIC.test(text) ? 'rtl' : 'ltr';
    if (mode === 'fill') ctx.fillText(text, W / 2, H / 2 + 6);
    else ctx.strokeText(text, W / 2, H / 2 + 6);
    ctx.restore();
  }

  // Yozuv daftari chiziqlari (lotin/kirill) yoki katakli maydon (xitoy, yapon, koreys).
  function drawGuides(ctx, text) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 140, 170, 0.35)';
    ctx.lineWidth = 1;
    if (CJK.test(text)) {
      const s = Math.min(W, H) - 24;
      const x = (W - s) / 2;
      const y = (H - s) / 2;
      ctx.strokeRect(x, y, s, s);
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x + s / 2, y);
      ctx.lineTo(x + s / 2, y + s);
      ctx.moveTo(x, y + s / 2);
      ctx.lineTo(x + s, y + s / 2);
      ctx.stroke();
    } else {
      for (const [y, dash] of [[H * 0.18, false], [H * 0.42, true], [H * 0.72, false], [H * 0.9, true]]) {
        ctx.setLineDash(dash ? [6, 6] : []);
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(W - 10, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---------- Baholash ----------

  function mask(draw) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    draw(ctx);
    const px = ctx.getImageData(0, 0, W, H).data;
    const out = new Uint8Array(W * H);
    for (let i = 0; i < out.length; i++) out[i] = px[i * 4 + 3] > 60 ? 1 : 0;
    return out;
  }

  function bbox(m) {
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (m[y * W + x]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    return x1 < 0 ? null : { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  function strokePaths(ctx, strokes, map, width) {
    ctx.lineWidth = width;
    for (const s of strokes) {
      ctx.beginPath();
      s.forEach(([x, y], k) => {
        const [mx, my] = map(x, y);
        if (k) ctx.lineTo(mx, my);
        else ctx.moveTo(mx, my);
      });
      if (s.length === 1) {
        const [mx, my] = map(s[0][0], s[0][1]);
        ctx.lineTo(mx + 0.1, my);
      }
      ctx.stroke();
    }
  }

  // Natija: 0..1. Yozilgan harf namuna o'lchamiga keltirib solishtiriladi — biroz chetroq yoki kichikroq yozish xato emas.
  function score(text, metrics, strokes, pen) {
    if (!strokes.length) return { value: 0, map: (x, y) => [x, y] };
    const core = mask((ctx) => drawTemplate(ctx, text, metrics, 'fill'));
    const tb = bbox(core);
    const ink = mask((ctx) => strokePaths(ctx, strokes, (x, y) => [x, y], 2));
    const ub = bbox(ink);
    if (!tb || !ub) return { value: 0, map: (x, y) => [x, y] };
    const s = Math.min(tb.h / Math.max(ub.h, tb.h * 0.2), tb.w / Math.max(ub.w, tb.w * 0.2));
    const ucx = ub.x0 + ub.w / 2;
    const ucy = ub.y0 + ub.h / 2;
    const tcx = tb.x0 + tb.w / 2;
    const tcy = tb.y0 + tb.h / 2;
    const map = (x, y) => [tcx + (x - ucx) * s, tcy + (y - ucy) * s];
    const tol = Math.max(5, metrics.size * 0.05);
    const user = mask((ctx) => strokePaths(ctx, strokes, map, pen));
    const userWide = mask((ctx) => strokePaths(ctx, strokes, map, pen + tol * 2));
    const zone = mask((ctx) => {
      drawTemplate(ctx, text, metrics, 'fill');
      ctx.lineWidth = tol * 2;
      drawTemplate(ctx, text, metrics, 'stroke');
    });
    // Harf 3×3 kataklarga bo'linadi: biror qismi yozilmagan (С o'rniga О) yoki ortiqcha chiziq qo'shilgan
    // (Ш o'rniga Щ) bo'lsa, eng yomon katak bahoni pasaytiradi.
    const N = 3;
    const cell = (i) => {
      const x = i % W;
      const y = (i - x) / W;
      const cx = Math.min(N - 1, Math.max(0, Math.floor(((x - tb.x0) / tb.w) * N)));
      const cy = Math.min(N - 1, Math.max(0, Math.floor(((y - tb.y0) / tb.h) * N)));
      return cy * N + cx;
    };
    const cc = new Array(N * N).fill(0).map(() => [0, 0, 0, 0]); // core, covered, user, inside
    let coreN = 0, covered = 0, userN = 0, inside = 0;
    for (let i = 0; i < core.length; i++) {
      if (!core[i] && !user[i]) continue;
      const k = cc[cell(i)];
      if (core[i]) {
        coreN++;
        k[0]++;
        if (userWide[i]) {
          covered++;
          k[1]++;
        }
      }
      if (user[i]) {
        userN++;
        k[2]++;
        if (zone[i]) {
          inside++;
          k[3]++;
        }
      }
    }
    let worstC = 1, worstP = 1;
    for (const [cn, cv, un, ins] of cc) {
      if (cn >= coreN * 0.04) worstC = Math.min(worstC, cv / cn);
      if (un >= userN * 0.04) worstP = Math.min(worstP, ins / un);
    }
    const c = coreN ? (covered / coreN + worstC) / 2 : 0;
    const p = userN ? (inside / userN + worstP) / 2 : 0;
    return { value: c + p ? (2 * c * p) / (c + p) : 0, coverage: c, precision: p, map };
  }

  const starsOf = (v) => (v >= 0.9 ? 3 : v >= 0.8 ? 2 : v >= PASS_MEMORY ? 1 : 0);

  // ---------- Yozish maydoni ----------

  function pad(text, { guide }) {
    const wrap = el('div', 'wr-pad');
    const canvas = el('canvas', 'wr-canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.aspectRatio = `${W} / ${H}`;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const metrics = layout(ctx, text);
    const pen = Math.max(7, metrics.size * 0.085);
    const strokes = [];
    let overlay = null; // tekshirilgandan keyin ko'rsatiladigan to'g'ri shakl

    function paint() {
      ctx.clearRect(0, 0, W, H);
      drawGuides(ctx, text);
      if (guide || overlay) {
        ctx.fillStyle = overlay ? 'rgba(47, 179, 109, 0.28)' : 'rgba(110, 125, 150, 0.22)';
        drawTemplate(ctx, text, metrics, 'fill');
      }
      ctx.strokeStyle = overlay && overlay.bad ? '#e0565b' : '#2d6cdf';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      strokePaths(ctx, strokes, overlay ? overlay.map : (x, y) => [x, y], pen);
    }

    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    let drawing = false;
    canvas.addEventListener('pointerdown', (e) => {
      if (overlay) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      strokes.push([pos(e)]);
      paint();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      e.preventDefault();
      const s = strokes[strokes.length - 1];
      const p = pos(e);
      const last = s[s.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 1.5) {
        s.push(p);
        paint();
      }
    });
    const end = () => (drawing = false);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', end);

    // «Qanday yoziladi»: harf chetlari asta-sekin chiziladi, keyin to'ldiriladi.
    let anim = 0;
    function demo() {
      cancelAnimationFrame(anim);
      const start = performance.now();
      const total = 1600;
      const len = metrics.size * 14;
      const step = (now) => {
        const t = Math.min(1, (now - start) / total);
        ctx.clearRect(0, 0, W, H);
        drawGuides(ctx, text);
        ctx.save();
        ctx.setLineDash([len * t, len]);
        ctx.strokeStyle = '#2d6cdf';
        ctx.lineWidth = 2.5;
        drawTemplate(ctx, text, metrics, 'stroke');
        ctx.restore();
        if (t > 0.6) {
          ctx.fillStyle = `rgba(45, 108, 223, ${((t - 0.6) / 0.4) * 0.85})`;
          drawTemplate(ctx, text, metrics, 'fill');
        }
        if (t < 1) anim = requestAnimationFrame(step);
        else setTimeout(paint, 900);
      };
      anim = requestAnimationFrame(step);
    }

    paint();
    wrap.appendChild(canvas);
    return {
      wrap,
      demo,
      empty: () => !strokes.length,
      undo() {
        strokes.pop();
        paint();
      },
      clear() {
        strokes.length = 0;
        overlay = null;
        paint();
      },
      check() {
        const r = score(text, metrics, strokes, pen);
        return r;
      },
      show(r, bad) {
        overlay = { map: r.map, bad };
        paint();
      },
    };
  }

  // ---------- Mashq oqimi ----------
  // items: [{ glyph, sound, hint, say }]

  function mount(root, { lang, title, items, onBack, onDone }) {
    let k = 0;
    const results = [];
    const say = (text) => text && App.speak([{ lang, text }]);

    function header(step) {
      root.textContent = '';
      window.scrollTo(0, 0);
      const it = items[k];
      const top = el('div', 'wr-top');
      top.append(el('span', 'hint-left', `${title} · ${k + 1} / ${items.length}`), el('span', 'wr-step', step));
      root.appendChild(top);
      const info = el('div', 'wr-info no-tr');
      const sound = it.sound && !(it.hint || '').includes(`«${it.sound}»`) ? `«${it.sound}»` : '';
      info.append(el('b', 'wr-glyph', it.glyph), el('span', '', sound), el('span', 'muted', it.hint || ''));
      info.addEventListener('click', () => say(it.say || it.glyph));
      root.appendChild(info);
      return it;
    }

    function stepDemo() {
      const it = header("1/3 · Qanday yoziladi");
      const p = pad(it.glyph, { guide: true });
      root.append(p.wrap, el('p', 'wr-tip', tipFor(it.glyph)));
      const acts = el('div', 'wr-actions');
      acts.append(button('secondary', "▶️ Yana ko'rsat", p.demo), button('primary big', '✍️ Endi ustidan yozaman', stepTrace));
      root.appendChild(acts);
      say(it.say || it.glyph);
      setTimeout(p.demo, 200);
    }

    function writing(memory) {
      const it = header(memory ? '3/3 · Xotiradan yozing' : '2/3 · Ustidan yozing');
      root.appendChild(el('p', 'hint-left', memory ? "Namunasiz yozing — keyin to'g'ri shakli ko'rsatiladi." : "Kulrang harf ustidan barmoq bilan yozing."));
      const p = pad(it.glyph, { guide: !memory });
      root.appendChild(p.wrap);
      const msg = el('div', 'wr-msg');
      root.appendChild(msg);
      const acts = el('div', 'wr-actions');
      const checkBtn = button('primary big', '✅ Tekshirish', () => {
        if (p.empty()) return window.Practice.toast('Avval harfni yozing ✍️');
        const r = p.check();
        const pass = r.value >= (memory ? PASS_MEMORY : PASS_TRACE);
        p.show(r, !pass);
        acts.textContent = '';
        msg.textContent = '';
        const stars = starsOf(r.value);
        msg.append(el('b', '', pass ? `${'⭐'.repeat(Math.max(1, stars))} ${Math.round(r.value * 100)}%` : `${Math.round(r.value * 100)}% — yana urinib ko'ring`));
        let note = '';
        if (!pass && r.coverage < 0.8) note = "Harfning ba'zi qismlari yozilmadi — yashil shaklga qarang.";
        else if (!pass && r.precision < 0.8) note = "Ortiqcha chiziqlar bor — harf shakliga yaqinroq yozing.";
        else if (pass && memory) note = "Zo'r! Harf xotirangizda qoldi.";
        else if (pass) note = 'Yaxshi! Endi namunasiz yozib ko\'ring.';
        if (note) msg.appendChild(el('span', '', note));
        if (pass) {
          if (memory) {
            results.push(stars);
            saveScore(lang, it.glyph, stars);
            acts.append(button('primary big', k + 1 < items.length ? 'Keyingi harf →' : '🏁 Yakunlash', next));
          } else acts.append(button('primary big', '🧠 Xotiradan yozish →', () => writing(true)));
        } else {
          acts.append(button('primary big', '🔁 Qayta yozish', () => writing(memory)));
          if (memory) acts.append(button('secondary', '👀 Namunani ko\'rish', stepDemo));
        }
        acts.append(button('link-btn', "O'tkazib yuborish", () => {
          if (memory) results.push(0);
          next();
        }));
      });
      acts.append(button('secondary', '↩️ Bekor', p.undo), button('secondary', '🧽 Tozalash', p.clear), checkBtn);
      root.appendChild(acts);
    }

    const stepTrace = () => writing(false);

    function next() {
      k++;
      if (k < items.length) stepDemo();
      else finish();
    }

    function finish() {
      root.textContent = '';
      const stars = results.reduce((a, b) => a + b, 0);
      const box = el('div', 'hg-quiz');
      const good = results.filter((x) => x > 0).length;
      box.append(el('div', 'hg-big', good >= items.length * 0.7 ? '🎉' : '💪'), el('h2', '', `${good} / ${items.length} harf yozildi · ${stars} ⭐`));
      box.appendChild(el('p', 'hint-left', "Har kuni bir necha harfni qayta yozing — qo'l harakati ham xotirada qoladi."));
      if (good && window.Practice) window.Practice.awardXp(good * 2, 'Harf yozish');
      const acts = el('div', 'end-actions');
      acts.append(
        button('primary', '🔁 Yana yozish', () => {
          k = 0;
          results.length = 0;
          stepDemo();
        }),
        button('secondary', '← Orqaga', onBack)
      );
      box.appendChild(acts);
      root.appendChild(box);
      if (onDone) onDone(good);
    }

    stepDemo();
  }

  // Bosqich harflaridan yozish ro'yxati: [harf, o'qilishi, izoh, [misol]] → har shakl alohida.
  function itemsFromLetters(letters) {
    const out = [];
    for (const [letter, sound, hint, ex] of letters)
      for (const glyph of glyphsOf(letter)) out.push({ glyph, sound, hint, say: ex && ex[0] ? ex[0] : glyph });
    return out;
  }

  const writtenCount = (lang, glyphs) => glyphs.filter((g) => best(lang, g) > 0).length;

  return { mount, itemsFromLetters, glyphsOf, writtenCount, best, score: (text, strokes) => score(text, layoutFor(text), strokes, 10) };

  function layoutFor(text) {
    const c = document.createElement('canvas').getContext('2d');
    return layout(c, text);
  }
})();
