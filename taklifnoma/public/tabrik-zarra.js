// «Sevgi va tabriklar»: zarrali maktublar. Minglab zarra (so'z, yulduz, gulbarg, harf…) shakldan shaklga ko'chib,
// oxirida ism bo'lib yig'iladi, keyin xat chiqadi. Shakli Och2 bilan bir xil: { imo, bos, oxir() -> film tugagach }.
// Film ichida bosilsa, keyingi sahnaga o'tadi.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const HEART = 'M50 88C22 66 6 50 6 31C6 17 17 8 29 8C38 8 46 13 50 21C54 13 62 8 71 8C83 8 94 17 94 31C94 50 78 66 50 88z';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const yumshoq = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
  const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const oyna = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });

  // ---- Zarra rasmlari: { c: canvas, r: eni/bo'yi, rgb } ----
  const zarra = (color, w, h, draw) => {
    const c = oyna(w, h), g = c.getContext('2d');
    g.translate(w / 2, h / 2);
    g.fillStyle = g.strokeStyle = color;
    draw(g, h / 2);
    return { c, r: w / h, rgb: rgb(color) };
  };
  const nur = (color) => zarra(color, 48, 48, (g, z) => {
    const [r, q, b] = rgb(color), k = g.createRadialGradient(0, 0, 0, 0, 0, z);
    k.addColorStop(0, '#fff');
    k.addColorStop(0.2, `rgba(${r},${q},${b},1)`);
    k.addColorStop(0.45, `rgba(${r},${q},${b},.32)`);
    k.addColorStop(1, `rgba(${r},${q},${b},0)`);
    g.fillStyle = k;
    g.fillRect(-z, -z, 2 * z, 2 * z);
  });
  const yulduz = (color) => zarra(color, 48, 48, (g, z) => {
    g.shadowColor = color;
    g.shadowBlur = 8;
    g.beginPath();
    for (let i = 0; i < 8; i++) g.lineTo(Math.cos((i * TAU) / 8) * (i % 2 ? z * 0.2 : z * 0.8), Math.sin((i * TAU) / 8) * (i % 2 ? z * 0.2 : z * 0.8));
    g.fill();
  });
  const barg = (color) => zarra(color, 44, 52, (g, z) => {
    g.beginPath();
    g.moveTo(0, z * 0.92);
    g.bezierCurveTo(-z * 1.15, z * 0.3, -z * 0.8, -z, -z * 0.12, -z * 0.72);
    g.bezierCurveTo(z * 0.1, -z * 1.02, z * 1.15, -z * 0.7, 0, z * 0.92);
    const k = g.createLinearGradient(0, -z, 0, z);
    k.addColorStop(0, color);
    k.addColorStop(1, `rgba(${rgb(color).map((x) => Math.round(x * 0.55))},1)`);
    g.fillStyle = k;
    g.fill();
  });
  const yurakcha = (color) => zarra(color, 48, 48, (g, z) => {
    g.scale(z / 50, z / 50);
    g.translate(-50, -48);
    g.fill(new Path2D(HEART));
  });
  const qor = (color) => zarra(color, 44, 44, (g, z) => {
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.rotate(TAU / 6);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -z * 0.86);
      g.moveTo(-z * 0.26, -z * 0.7);
      g.lineTo(0, -z * 0.46);
      g.lineTo(z * 0.26, -z * 0.7);
      g.stroke();
    }
  });
  const kvadrat = (color) => zarra(color, 24, 24, (g, z) => g.fillRect(-z, -z, 2 * z, 2 * z));
  const yozuv = (s, color, font) => {
    const m = oyna(1, 1).getContext('2d');
    m.font = `600 40px ${font}`;
    return zarra(color, m.measureText(s).width + 10, 52, (g) => {
      g.font = m.font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s, 0, 2);
    });
  };

  root.Zarra = ({ d, el, card }) => {
    const FONT = `'${card.font}',Georgia,serif`;
    const rasm = d.photo || `/img/tb-${d.theme}-1.webp`;

    // o: { n, zarra() -> rasmlar, kat: [kichik, katta], nurli, aylan, imo, kirish, sahna: [{ s, shakl|jon, soz, kel, tebran }] }; harf: shriftga kerak qo'shimcha harflar; ismS/ismR: ism uchun zarra yoki ranglar
    function film(b, o) {
      const cv = el('canvas', 'zr'), cap = el('p', 'zr-soz'), g = cv.getContext('2d'), r = dice(71);
      b.append(cv, cap);
      cap.setAttribute('aria-live', 'polite');
      const N = o.n, tinch = matchMedia('(prefers-reduced-motion:reduce)').matches;
      let W, H, D, S, Z, P = [], sc = o.kirish, t0 = performance.now(), i = -1, tamom, ovoz = '', ketdi = false;
      const kutish = new Promise((res) => (tamom = res));

      // ---- Shakllar: nuqtalar markazga nisbatan ----
      const niqob = (w, h, draw, chuqur = 0) => {
        const c = oyna(w, h), x = c.getContext('2d', { willReadFrequently: true });
        draw(x, c.width, c.height);
        const px = x.getImageData(0, 0, c.width, c.height).data;
        let yuza = 0;
        for (let k = 3; k < px.length; k += 4) if (px[k] > 110) yuza++;
        const q = Math.sqrt(yuza / N), out = [];
        for (let y = q / 2; y < c.height; y += q) for (let X = q / 2; X < c.width; X += q) {
          const a = Math.min(c.width - 1, Math.max(0, Math.round(X + (r() - 0.5) * q * 0.7))), e = Math.min(c.height - 1, Math.max(0, Math.round(y + (r() - 0.5) * q * 0.7))), k = (e * c.width + a) * 4;
          if (px[k + 3] > 110) out.push({ x: a - c.width / 2, y: e - c.height / 2, z: (r() - 0.5) * chuqur, q, c: [px[k], px[k + 1], px[k + 2]] });
        }
        return out;
      };
      const chiz = (w, d2, vb, chuqur) => niqob(w, w * (vb[1] / vb[0]), (x, cw) => {
        x.scale(cw / vb[0], cw / vb[0]);
        for (const [p, c, lw] of d2) {
          x.fillStyle = x.strokeStyle = c || '#fff';
          x.lineCap = x.lineJoin = 'round';
          x.lineWidth = lw || 1;
          if (lw) x.stroke(new Path2D(p));
          else x.fill(new Path2D(p));
        }
      }, chuqur);
      const yurak = (k = 0.8) => chiz(Math.min(W * k, H * 0.46), [[HEART]], [100, 96], S * 0.22);
      let yoz = null; // ism zarralari ortidagi yumshoq nur
      const ism = () => {
        const x = oyna(1, 1).getContext('2d'), so = d.groom.trim().split(/\s+/);
        x.font = `100px ${FONT}`;
        // eng katta sig'adigan satrlar
        let best = null;
        for (let n = 1; n <= Math.min(3, so.length); n++) {
          const L = Array.from({ length: n }, () => []);
          const har = so.join(' ').length / n;
          let k = 0;
          for (const w of so) { if (k < n - 1 && L[k].length && L[k].join(' ').length + w.length / 2 > har) k++; L[k].push(w); }
          const T = L.map((a) => a.join(' ')).filter(Boolean), f = Math.min((W * 0.84) / Math.max(...T.map((s) => x.measureText(s).width)) * 100, (H * 0.4) / (T.length * 1.2), 190);
          if (!best || f > best.f * 1.12) best = { f, T };
        }
        const { f, T } = best, w = W * 0.98, h = f * 1.2 * T.length + f * 0.7;
        const write = (c, X, Y) => {
          c.font = `${f}px ${FONT}`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          T.forEach((s, k) => { c.fillText(s, X, Y + (k - (T.length - 1) / 2) * f * 1.2); c.strokeText(s, X, Y + (k - (T.length - 1) / 2) * f * 1.2); });
        };
        yoz = (a) => {
          g.save();
          g.globalAlpha = a;
          g.fillStyle = g.strokeStyle = o.nurIsm || card.ac;
          g.lineWidth = f * 0.02;
          g.shadowColor = o.nurIsm || card.ac;
          g.shadowBlur = 22 * D;
          write(g, W / 2, Z);
          g.restore();
        };
        const out = niqob(w, h, (c) => { c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = f * 0.022; write(c, w / 2, h / 2); });
        out.ism = true;
        return out;
      };
      // So'zlar shaklni qatorma-qator to'ldiradi
      const qatorla = (w, h, draw, bal) => {
        const c = oyna(w, h), x = c.getContext('2d', { willReadFrequently: true });
        draw(x, c.width, c.height);
        const px = x.getImageData(0, 0, c.width, c.height).data, out = [];
        for (let qav = 0; qav < 2; qav++) for (let y = (bal / 2) * (1 + qav); y < c.height; y += bal) {
          const row = Math.floor(y) * c.width;
          for (let a = 0; a < c.width; a++) {
            if (px[(row + a) * 4 + 3] < 110) continue;
            let e = a;
            while (e < c.width && px[(row + e) * 4 + 3] >= 110) e++;
            while (a < e) {
              const k = Math.floor(r() * T.length), en = Math.min(e - a, bal * 1.2 * T[k].r);
              if (en > bal * 0.5) out.push({ x: a + en / 2 - c.width / 2, y: y - c.height / 2, z: (qav - 0.5) * S * 0.16, w: en, h: bal * 1.2, s: k });
              a += en;
            }
            a = e;
          }
        }
        return out;
      };
      const mat = { get W() { return W; }, get H() { return H; }, get S() { return S; }, r, chiz, niqob, yurak, ism, qatorla, HEART };

      let T; // zarra rasmlari
      const rangli = (c) => { // shakldagi rangga eng yaqin zarralar orasidan
        const f = T.map((s, k) => [Math.hypot(...s.rgb.map((v, j) => v - c[j])), k]).sort((a, e) => a[0] - e[0]);
        return f[Math.floor(r() * Math.min(o.yaqin || 1, f.length))][1];
      };
      function sahna(s, now) {
        sc = s;
        t0 = now;
        yoz = null;
        s.nuqta = s.shakl ? s.shakl(mat) : null;
        const Q = s.nuqta, tartib = P.map((_, k) => k);
        for (let k = N - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [tartib[k], tartib[j]] = [tartib[j], tartib[k]]; }
        P.forEach((p, k) => {
          p.f = { x: p.x, y: p.y, z: p.z, w: p.w, h: p.h, a: p.a, s: p.s };
          p.d = r() * 0.7;
          p.v = 1 + r() * 0.8;
          p.b = [r() - 0.5, r() - 0.5, r() - 0.5];
          if (!Q) return void (p.q = null);
          const m = tartib[k];
          if (m < Q.length || Q.length > N * 0.97) {
            const u = Q[Q.length > N ? Math.floor((m * Q.length) / N) : m % Q.length];
            const kat = u.h || Math.min(o.kat[1] * 1.3, Math.max(u.q * (o.zich || 2.1), o.kat[0]));
            const si = u.s ?? (u.rang ? p.s : Q.ism && o.ismS ? o.ismS[k % o.ismS.length] : Q.ism || (u.c && u.c.every((v) => v > 250)) ? p.s0 : u.c ? rangli(u.c) : p.s0);
            p.q = { x: u.x, y: u.y, z: u.z || 0, h: kat, w: u.w, a: 1, s: si, rang: u.rang || (Q.ism && o.ismR ? o.ismR[k % o.ismR.length] : 0) };
          } else { // ortiqchasi atrofda uchib yuradi
            p.q = { x: (r() - 0.5) * W * 1.2, y: (r() - 0.5) * H * 1.1, z: (r() - 0.5) * S * 0.5, h: o.kat[0], a: 0.4, s: p.s0 };
          }
        });
        soz(s.soz && !s.aylanma ? s.soz : null);
      }
      const soz = (s) => {
        const k = s ? s.join('|') : '';
        if (k === ovoz) return;
        ovoz = k;
        cap.classList.remove('on');
        setTimeout(() => {
          if (ovoz !== k || !s) return;
          cap.replaceChildren(s[0], ...(s[1] ? [Object.assign(el('small'), { textContent: s[1] })] : []));
          cap.classList.add('on');
        }, 260);
      };
      const keyingi = (now = performance.now()) => {
        if (i + 1 < o.sahna.length) sahna(o.sahna[++i], now);
        else if (!ketdi) { ketdi = true; soz(null); tamom(); }
      };
      function olcham() {
        W = innerWidth;
        H = innerHeight;
        S = Math.min(W, H);
        Z = H * 0.47;
        D = Math.min(devicePixelRatio || 1, 2);
        cv.width = W * D;
        cv.height = H * D;
      }
      let xat = 0;
      function kadr(now) {
        if (document.body.classList.contains('xatda')) { xat = xat || now; if (now - xat > 1500) return; } // xat ochilgach telefon qizimasin
        requestAnimationFrame(kadr);
        const t = (now - t0) / 1000;
        if (i >= 0 && !ketdi && t > sc.s) return keyingi(now);
        if (sc.aylanma) soz(sc.soz[Math.min(sc.soz.length - 1, Math.floor(clamp((t - 1) / (sc.s - 1)) * sc.soz.length))]);
        g.setTransform(D, 0, 0, D, 0, 0);
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, W, H);
        const urish = Math.max(0, Math.sin(now / 420)) ** 6;
        if (yoz) yoz(0.34 * clamp((t - 1.3) / 0.9));
        if (o.nurli) g.globalCompositeOperation = 'lighter';
        const bur = tinch || sc.tebran === 0 ? 0 : Math.sin(t * 0.9) * (sc.tebran ?? (sc.nuqta && sc.nuqta.ism ? 0.08 : 0.55)) * clamp(t / 1.5), cs = Math.cos(bur), sn = Math.sin(bur);
        const fok = S * 1.8, pul = sc.ur ? 1 + urish * 0.05 : 1;
        for (let k = 0; k < N; k++) {
          const p = P[k], f = p.f, e = yumshoq(clamp((t - p.d) / p.v)), m = Math.sin(Math.PI * e);
          const q = p.q || sc.jon(k, t, p, mat);
          p.w = f.w + ((q.w ? q.w / (q.h * T[q.s ?? p.s0].r) : 1) - f.w) * e; // eni: rasmnikiga nisbatan
          p.h = f.h + (q.h - f.h) * e;
          p.a = f.a + ((q.a ?? 1) - f.a) * e;
          p.s = e < 0.5 ? f.s : q.s ?? p.s0;
          if (q.rang) p.rang = q.rang;
          p.x = f.x + (q.x - f.x) * e;
          p.y = f.y + (q.y - f.y) * e;
          p.z = f.z + ((q.z || 0) - f.z) * e;
          if (m > 0.001) {
            if (sc.kel === 'uyurma') { const a = m * 2.4, x = p.x; p.x = x * Math.cos(a) - p.y * Math.sin(a); p.y = x * Math.sin(a) + p.y * Math.cos(a); } else if (sc.kel === 'yog') p.y -= m * H * (0.35 + p.b[1] * 0.4);
            else if (sc.kel === 'kotar') { p.y += m * H * (0.3 + p.b[1] * 0.3); p.x += Math.sin(t * 5 + k) * 14 * m; } else if (sc.kel === 'portla') { p.x += p.b[0] * W * 2.2 * m; p.y += p.b[1] * H * 1.6 * m; p.z += p.b[2] * S * m; } else { p.x += p.b[0] * W * 0.6 * m; p.y += p.b[1] * H * 0.4 * m; }
          }
          const lx = sc.qimir ? Math.sin(t * 2.1 + k) * sc.qimir : 0, ly = sc.qimir ? Math.cos(t * 1.7 + k * 1.3) * sc.qimir : 0;
          const X = (p.x * cs + p.z * sn) * pul + lx, zz = -p.x * sn + p.z * cs, per = fok / (fok + zz);
          if (per <= 0 || per > 12) continue;
          const w = p.w * p.h * T[p.s].r * per, h = p.h * per, x = W / 2 + X * per, y = Z + (p.y * pul + ly) * per;
          if (x + w < 0 || x - w > W || y + h < 0 || y - h > H) continue;
          let a = p.a * clamp(1.05 - (zz / S) * 0.9, 0.3, 1) * (per > 6 ? (12 - per) / 6 : 1);
          if (o.milt) a *= 0.72 + 0.28 * Math.sin(now / 260 + k * 2.3);
          g.globalAlpha = clamp(a);
          if (o.rangli && p.rang) {
            g.fillStyle = p.rang;
            g.fillRect(x - w / 2, y - h / 2, w, h);
          } else if (o.aylan) {
            const u = p.u + (now / 1000) * p.uv * (sc.nuqta ? 0.25 : 1), c = Math.cos(u) * D, s = Math.sin(u) * D;
            g.setTransform(c, s, -s, c, x * D, y * D);
            g.drawImage(T[p.s].c, -w / 2, -h / 2, w, h);
            g.setTransform(D, 0, 0, D, 0, 0);
          } else g.drawImage(T[p.s].c, x - w / 2, y - h / 2, w, h);
        }
      }
      olcham();
      T = o.zarra(FONT);
      P = Array.from({ length: N }, (_, k) => {
        const s0 = Math.floor(r() * T.length), h = o.kat[0] + r() * (o.kat[1] - o.kat[0]);
        return { x: (r() - 0.5) * W, y: (r() - 0.5) * H, z: 0, a: 0, s: s0, s0, h, w: 1, h0: h, u: r() * TAU, uv: (r() - 0.5) * 3, r1: r(), r2: r(), r3: r(), r4: r() };
      });
      sahna(o.kirish, performance.now());
      requestAnimationFrame(kadr);
      if (o.oldin) o.oldin().catch(() => {});
      (async () => { // shrift kelgach so'zlar va ism shu shriftda qayta chiziladi (css yuklanmaguncha fonts.load bo'sh qaytadi)
        const css = document.querySelector('link[rel=stylesheet][href*="fonts.googleapis"]');
        if (css && !css.sheet) await new Promise((res) => { css.onload = css.onerror = res; });
        await document.fonts.load(`40px '${card.font}'`, d.groom + (o.harf || ''));
        T = o.zarra(FONT);
        if (sc.nuqta && sc.nuqta.ism) sahna(sc, t0);
      })().catch(() => {});
      {
        let kut;
        addEventListener('resize', () => {
          clearTimeout(kut);
          kut = setTimeout(() => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) { olcham(); if (!document.body.classList.contains('xatda')) sahna(sc, performance.now()); } }, 200);
        });
      }
      b.addEventListener('click', () => { if (i >= 0 && performance.now() - t0 > 900) keyingi(); });
      return { imo: o.imo, bos: () => { keyingi(); return true; }, oxir: () => kutish };
    }

    // ---- Tirik harakatlar: jon(k, t, p, m) -> nuqta ----
    const yogin = (tez, og = 0.06) => (k, t, p, m) => ({ x: (p.r1 - 0.5) * m.W * 1.15 + Math.sin(t * (0.5 + p.r3) + k) * m.W * og, y: ((p.r2 + t * tez * (0.5 + p.r3)) % 1.16 - 0.58) * m.H, z: (p.r4 - 0.5) * m.S * 0.4, h: p.h0, a: 0.4 + p.r4 * 0.6 });
    const bulut = (k, t, p, m) => ({ x: (p.r1 - 0.5) * m.W * 1.5 + Math.sin(t * 0.3 + k) * 12, y: (p.r2 - 0.5) * m.H * 1.15 + Math.cos(t * 0.27 + k) * 12, z: (p.r3 - 0.5) * m.S, h: p.h0, a: 0.3 + p.r4 * 0.6 });
    const tunel = (k, t, p, m) => ({ x: (p.r1 - 0.5) * m.W * 1.8, y: (p.r2 - 0.5) * m.H * 1.4, z: ((((p.r3 - t * 0.42) % 1) + 1) % 1) * m.S * 3 - m.S * 1.72, h: p.h0 * 1.3 });
    const oila = (s, soz, kel) => ({ s, soz, kel, shakl: (m) => m.ism(), tebran: 0.08 });

    return {
    tilsoz(b) {
      const S = [['Men seni sevaman', "o'zbekcha"], ['Я тебя люблю', 'ruscha'], ['I love you', 'inglizcha'], ['Seni seviyorum', 'turkcha'], ['Je t’aime', 'fransuzcha'], ['Ti amo', 'italyancha'], ['Мен сені сүйемін', 'qozoqcha'], ['사랑해', 'koreyscha'], ['Te amo', 'ispancha'], ['Ich liebe dich', 'nemischa']];
      return film(b, {
        n: 1000, kat: [9, 17], ismS: [36, 37, 38], harf: S.map((x) => x[0]).join(''), nurIsm: '#ffcf82', imo: "Yuragimni oching 💛", kirish: { jon: bulut, tebran: 0.12 },
        zarra: (F) => [d.groom, ...S.map((x) => x[0]), d.groom].flatMap((s, k) => ['#fff1cf', '#ffd98c', k % 4 ? '#f7c266' : '#a9d3ff'].map((c) => yozuv(s, c, F))).concat(['#fff1cf', '#ffd98c', '#f7c266'].map(yurakcha)),
        sahna: [
          { s: 8.5, aylanma: true, soz: S.slice(0, 6), ur: 1, shakl: (m) => { const w = Math.min(m.W * 0.84, m.H * 0.48); return m.qatorla(w, w * 0.96, (x, cw) => { x.scale(cw / 100, cw / 100); x.fill(new Path2D(m.HEART)); }, Math.max(6, w / 48)); } },
          { s: 3, jon: tunel, tebran: 0.1 },
          oila(4.6, ['mening sevgim'], 'portla'),
        ],
      });
    },
    yulduzism(b) {
      const spiral = (tez, k0 = 1) => (k, t, p, m) => {
        const R = (0.04 + p.r1 ** 0.7 * 0.62) * m.S * k0, a = (k % 3) * (TAU / 3) + (R / m.S) * 6.5 + (p.r2 - 0.5) * 0.75 - (t * tez) / (0.35 + R / m.S);
        return { x: Math.cos(a) * R * 1.25, y: Math.sin(a) * R * 0.62 + (p.r3 - 0.5) * m.S * 0.05, z: Math.sin(a) * R, h: p.h0, a: 0.45 + p.r4 * 0.55 };
      };
      return film(b, {
        n: 1100, kat: [5, 15], nurli: true, milt: true, nurIsm: '#bcd2ff', imo: "Yulduzlarga tegin ✨", kirish: { jon: spiral(0.12), tebran: 0 },
        zarra: () => ['#ffffff', '#ffe9b0', '#b9ceff', '#ffc9dd', '#8fb4ff'].flatMap((c) => [nur(c), nur(c), yulduz(c)]),
        sahna: [
          { s: 2.6, soz: ['Osmonda minglab yulduz bor…'], jon: spiral(0.75, 0.8), tebran: 0 },
          { s: 3.9, soz: ['hammasi bir joyga yig\'ildi'], kel: 'uyurma', ur: 1, shakl: (m) => m.yurak() },
          oila(4.6, ["eng yorug'i sensan"], 'uyurma'),
        ],
      });
    },
    gulboron(b) {
      const GUL = [['M100 150C104 200 96 240 100 290', '#3f7d3a', 9], ['M100 235C128 206 160 210 172 222C152 246 122 250 100 235zM100 210C74 178 44 184 30 196C50 220 78 226 100 210z', '#3f7d3a'],
        ['M100 160C40 160 22 112 34 66C52 78 60 74 70 40C84 52 92 40 100 22C108 40 116 52 130 40C140 74 148 78 166 66C178 112 160 160 100 160z', '#d3123f'], ['M64 98C70 134 130 134 136 98C120 112 80 112 64 98z', '#ff7d97'], ['M80 72C76 96 124 96 120 72C112 84 88 84 80 72z', '#ff7d97'], ['M92 48C90 62 110 62 108 48z', '#ff7d97']];
      return film(b, {
        n: 820, kat: [11, 22], aylan: true, yaqin: 2, ismS: [1, 2, 3, 0], zich: 2.3, nurIsm: '#ff5c7f', imo: 'Bir puflang 🌹', kirish: { jon: yogin(0.07), tebran: 0 },
        zarra: () => ['#d3123f', '#e63a5c', '#ff7d97', '#ff9fb2', '#3f7d3a', '#5a9a4c'].map(barg),
        sahna: [
          { s: 3.2, soz: ["Har bir bargda bitta so'z…"], tebran: 0, jon: (k, t, p, m) => { const u = (p.r1 + t * 0.12) % 1, R = m.S * (0.08 + 0.42 * (1 - u) ** 0.8), a = k + t * (2 + 3 * u); return { x: Math.cos(a) * R + Math.sin(u * 5 + t) * 18, y: (0.42 - u * 0.86) * m.H * -1, z: Math.sin(a) * R, h: p.h0 }; } },
          { s: 4, soz: ['hammasi sen haqingda'], kel: 'uyurma', tebran: 0.3, shakl: (m) => m.chiz(Math.min(m.W * 0.74, m.H * 0.34), GUL, [200, 296], m.S * 0.08) },
          oila(4.6, ['gullarning gulisan'], 'uyurma'),
        ],
      });
    },
    olovyurak(b) {
      const alanga = (kuch) => (k, t, p, m) => { const u = (p.r1 + t * (0.18 + p.r3 * 0.22) * kuch) % 1, w = m.W * (0.5 - 0.42 * u); return { x: (p.r2 - 0.5) * w * 1.7 + Math.sin(t * 2 + k) * 16 * u, y: m.H * (0.5 - u * (0.55 + p.r4 * 0.5)), h: p.h0 * (1.3 - u), a: (1 - u) ** 0.8 }; };
      return film(b, {
        n: 1050, kat: [9, 24], nurli: true, milt: true, nurIsm: '#ff8a2c', imo: "Uchqunni yoqing 🔥", kirish: { jon: alanga(0.6), tebran: 0 },
        zarra: () => ['#ff5a1f', '#ff8a2c', '#ffc24a', '#ff3a1a', '#ffdf8a'].map(nur),
        sahna: [
          { s: 2.8, soz: ['Bitta uchqun yetarli edi…'], jon: alanga(1.9), tebran: 0 },
          { s: 4, soz: ['yuragim yonib ketdi'], kel: 'kotar', tebran: 0.35, qimir: 3, ur: 1, shakl: (m) => [...m.yurak(0.78)].map((q, k) => (k % 7 ? q : { ...q, y: q.y - m.r() * m.S * 0.2 })) },
          oila(4.6, ["shu olov hech qachon o'chmaydi"], 'kotar'),
        ],
      });
    },
    kodyomgir(b) {
      const kod = (tez) => (k, t, p, m) => { const u = 24, ust = k % u, qat = Math.floor(k / u), n = Math.ceil(N / u), bos = (Math.sin(ust * 12.9) * 0.5 + 0.5) * 1.3, y = ((qat / n + bos + t * tez * (0.6 + (ust % 5) * 0.16)) % 1.2) - 0.6; return { x: ((ust + 0.5) / u - 0.5) * m.W * 1.04, y: y * m.H, h: 17, a: 0.2 + 0.8 * ((qat / n) ** 2) }; }, N = 936;
      return film(b, {
        n: N, kat: [13, 17], zich: 2, nurIsm: '#ff4f9a', imo: 'Kodni ishga tushiring ▶', kirish: { jon: kod(0.09), tebran: 0 },
        zarra: () => { const h = [...d.groom.replace(/\s/g, ''), '♥', '♥', '1', '0', '+', '∞']; return h.flatMap((s, k) => [k % 2 ? '#ff4f9a' : '#ff8fc0', '#ffd3e6'].map((c) => (s === '♥' ? yurakcha(c) : yozuv(s, c, 'ui-monospace,Menlo,Consolas,monospace')))); },
        sahna: [
          { s: 2.8, soz: ['yurak.qidir("sevgi")', 'qidirilmoqda…'], jon: kod(0.42), tebran: 0 },
          { s: 4.2, soz: ['1 ta natija topildi', 'moslik: 100%'], kel: 'yog', ur: 1, shakl: (m) => m.yurak() },
          oila(4.6, ['seni_sevaman = true'], 'yog'),
        ],
      });
    },
    puls(b) {
      const ekg = (u) => { const q = (u % 1 + 1) % 1, z = (c, w, h) => h * Math.exp(-(((q - c) / w) ** 2)); return z(0.3, 0.035, 0.12) - z(0.42, 0.014, 0.2) + z(0.46, 0.016, 1) - z(0.505, 0.016, 0.34) + z(0.66, 0.05, 0.2); };
      const chiziq = (tez, son, kuch) => (k, t, p, m) => { const x = p.r1 - 0.5, bor = (t * tez * 0.5) % 1.15, uz = (bor - p.r1 + 1.15) % 1.15; return { x: x * m.W * 1.06, y: -ekg(p.r1 * son) * m.H * 0.17 * kuch + (p.r2 - 0.5) * 7, h: p.h0 * (uz < 0.06 ? 1.7 : 1), a: 0.12 + 0.88 * Math.max(0, 1 - uz / 0.75) }; };
      return film(b, {
        n: 950, kat: [7, 15], nurli: true, nurIsm: '#ff5f8f', imo: "Yuragimni tinglang 💓", kirish: { jon: chiziq(0.7, 2, 0.7), tebran: 0 },
        zarra: () => ['#ff3b6f', '#ff7ba0', '#ffc2d4', '#ff5f8f'].map(nur),
        sahna: [
          { s: 2.8, soz: ["Seni ko'rmasimdan oldin", 'tinch: 70 marta/daqiqa'], jon: chiziq(0.9, 2, 0.6), tebran: 0 },
          { s: 2.8, soz: ["Seni ko'rganimda", '160 va oshib boryapti!'], jon: chiziq(2.4, 5, 1.15), tebran: 0 },
          { s: 3.8, soz: ['faqat sen uchun uradi'], ur: 1, shakl: (m) => m.yurak() },
          oila(4.6, ['yuragimning egasi'], 'portla'),
        ],
      });
    },
    mozaika(b) {
      let R;
      return film(b, {
        n: 1500, kat: [7, 12], zich: 1.04, rangli: true, ismR: ['#ffe0a8', '#fff6e0', '#f7c07a'], nurIsm: '#ffd9a0', imo: "Bo'laklarni yig'ing 🧩", kirish: { jon: bulut, tebran: 0.2 },
        zarra: () => ['#f2a65e', '#e8607a', '#7cc6c0', '#ffe0a8', '#5a8fc4'].map(kvadrat),
        oldin: async () => { const x = new Image(); x.src = rasm; await x.decode(); R = x; },
        sahna: [
          { s: 6, soz: [d.photo ? 'Eng sevimli suratim' : "Mayda bo'laklardan…"], tebran: 0, kel: 'uyurma', shakl: (m) => {
            if (!R) return m.yurak();
            const w = Math.min(m.W * 0.84, m.H * 0.5), h = Math.min(m.H * 0.56, (w * R.naturalHeight) / R.naturalWidth), k = Math.max(w / R.naturalWidth, h / R.naturalHeight), q = Math.sqrt((w * h) / 1500), en = Math.floor(w / q), bo = Math.floor(1500 / en);
            const c = oyna(en, bo), x = c.getContext('2d', { willReadFrequently: true });
            x.imageSmoothingQuality = 'high';
            x.scale(en / w, bo / h);
            x.drawImage(R, (w - R.naturalWidth * k) / 2, (h - R.naturalHeight * k) / 2, R.naturalWidth * k, R.naturalHeight * k);
            const px = x.getImageData(0, 0, en, bo).data;
            return Array.from({ length: en * bo }, (_, n) => ({ x: ((n % en) + 0.5 - en / 2) * (w / en), y: (Math.floor(n / en) + 0.5 - bo / 2) * (h / bo), w: w / en + 0.7, h: h / bo + 0.7, s: 0, rang: `rgb(${px[n * 4]},${px[n * 4 + 1]},${px[n * 4 + 2]})` }));
          } },
          { s: 3.6, soz: ["bitta butun bo'ldik"], ur: 1, shakl: (m) => m.yurak() },
          oila(4.6, ["hayotimning eng chiroyli bo'lagi"], 'portla'),
        ],
      });
    },
    nurdengiz(b) {
      const dengiz = (kuch) => (k, t, p, m) => { const en = 40, a = (k % en) / (en - 1) - 0.5, c = Math.floor(k / en) / 26, y = Math.sin(a * 9 + t * 1.5 + c * 3) * 0.5 + Math.sin(a * 5 - t * 1.1 + c * 7) * 0.5; return { x: a * m.W * (1.1 + 1.1 * c), y: m.H * (0.02 + c * 0.5) + y * m.H * 0.045 * kuch * (0.4 + c), h: p.h0 * (0.5 + c), a: 0.25 + 0.75 * clamp(0.5 - y * 0.6) }; };
      return film(b, {
        n: 1040, kat: [7, 15], nurli: true, nurIsm: '#5fd4ff', imo: "To'lqinga tegin 🌊", kirish: { jon: dengiz(1), tebran: 0 },
        zarra: () => ['#4fc8ff', '#8fe6ff', '#d9f7ff', '#3f8fff', '#7affea'].map(nur),
        sahna: [
          { s: 2.9, soz: ["Bir to'lqin sir aytdi…"], jon: dengiz(2.6), tebran: 0 },
          { s: 3.9, soz: ['kimdir seni kutyapti'], kel: 'kotar', ur: 1, qimir: 2, shakl: (m) => m.yurak() },
          oila(4.6, ['kelasanmi?'], 'kotar'),
        ],
      });
    },
    oltinuzuk(b) {
      const UZUK = [['M100 96A62 62 0 1 1 99.9 96', '#ffcf5c', 15], ['M66 58L82 38H118L134 58L100 98z', '#e8f7ff'], ['M100 6V24M60 20L70 32M140 20L130 32M40 52L56 54M160 52L144 54', '#fff3c4', 4]];
      return film(b, {
        n: 1050, kat: [6, 15], nurli: true, milt: true, zich: 2.4, yaqin: 2, nurIsm: '#f3cc6a', imo: 'Sehrli changga tegin ✨', kirish: { jon: yogin(0.05, 0.04), tebran: 0 },
        zarra: () => ['#ffcf5c', '#f5b83a', '#ffe9a8', '#e8f7ff', '#bfe4ff'].map(nur),
        sahna: [
          { s: 4.4, soz: ['Bu savolni uzoq tayyorladim'], kel: 'uyurma', tebran: 0.7, shakl: (m) => m.chiz(Math.min(m.W * 0.7, m.H * 0.4), UZUK, [200, 236], m.S * 0.04) },
          { s: 3.4, soz: ['chunki javobi butun umrga'], ur: 1, shakl: (m) => m.yurak() },
          oila(4.6, ['bir umr yonimda bo\'l'], 'uyurma'),
        ],
      });
    },
    cheksiz(b) {
      const belgi = (k0, tez) => (k, t, p, m) => { const a = p.r1 * TAU + t * tez, q = 1 + Math.sin(a) ** 2, R = Math.min(m.W * 0.42, m.H * 0.3) * k0, y = (p.r2 - 0.5) * m.S * 0.06; return { x: (R * Math.cos(a)) / q + (p.r3 - 0.5) * m.S * 0.05, y: ((R * Math.sin(a) * Math.cos(a)) / q) * 1.25 + y, z: Math.sin(a) * m.S * 0.22, h: p.h0, a: 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(a - t * 2)) }; };
      return film(b, {
        n: 1000, kat: [6, 15], nurli: true, nurIsm: '#cda4ff', imo: "Boshlang, oxiri yo'q ∞", kirish: { jon: belgi(0.92, 0.35), tebran: 0.25 },
        zarra: () => ['#b98bff', '#ff9ad6', '#ffe3a0', '#8fd0ff', '#ffffff'].map(nur),
        sahna: [
          { s: 3.6, soz: ['Buning boshi bor…', "oxiri yo'q"], jon: belgi(0.96, 1.5), tebran: 0.4 },
          { s: 3.6, soz: ['senga bo\'lgan mehrimdek'], ur: 1, kel: 'uyurma', shakl: (m) => m.yurak() },
          oila(4.6, ['sen bilan bir umr'], 'portla'),
        ],
      });
    },
    sayyora(b) {
      const TORT = [['M30 150H170V196C170 206 30 206 30 196z', '#ff8fb3'], ['M48 108H152V150H48z', '#ffe9c4'], ['M66 72H134V108H66z', '#ff8fb3'], ['M48 118C58 132 68 132 74 120C82 134 92 134 100 120C108 134 118 134 126 120C132 132 142 132 152 118V108H48z', '#ff8fb3'], ['M82 46V70M100 40V70M118 46V70', '#7fd0ff', 7], ['M82 26C90 36 88 42 82 42C76 42 74 36 82 26zM100 18C108 29 106 36 100 36C94 36 92 29 100 18zM118 26C126 36 124 42 118 42C112 42 110 36 118 26z', '#ffd23f']];
      const shar = (tez) => (k, t, p, m) => {
        if (k % 4 === 0) { const a = p.r1 * TAU + t * tez * 1.6, R = m.S * (0.37 + p.r2 * 0.08), x = Math.cos(a) * R, z = Math.sin(a) * R; return { x: x * 0.97, y: z * 0.2 - x * 0.24, z, h: p.h0 * 0.8, s: (k / 4) % 2 ? 1 : 5 }; }
        const v = 1 - (2 * (k + 0.5)) / 1000, a = k * 2.39996 + t * tez, q = Math.sqrt(1 - v * v), R = m.S * 0.26, z = Math.sin(a) * q * R; return { x: Math.cos(a) * q * R, y: v * R, z, h: p.h0, a: z > 0 ? 0.25 : 1 };
      };
      return film(b, {
        n: 1000, kat: [8, 14], aylan: true, yaqin: 1, ismS: [1, 4, 5, 1], zich: 1.9, nurIsm: '#ffd76a', imo: 'Sayyorani aylantiring 🪐', kirish: { jon: shar(0.35), tebran: 0 },
        zarra: () => [yurakcha('#ff8fb3'), yulduz('#ffd23f'), kvadrat('#7fd0ff'), nur('#ffffff'), yurakcha('#ffe9c4'), nur('#ffd23f'), kvadrat('#8fe0a8')],
        sahna: [
          { s: 2.6, soz: ['Bugun butun sayyora…'], jon: shar(2.2), tebran: 0 },
          { s: 4.2, soz: ['siz uchun aylanyapti'], kel: 'portla', tebran: 0.35, shakl: (m) => m.chiz(Math.min(m.W * 0.8, m.H * 0.4), TORT, [200, 210], m.S * 0.06) },
          oila(4.6, ['tabriklaymiz! 🎉'], 'portla'),
        ],
      });
    },
    qoryurak(b) {
      const sin = (ochiq) => (m) => m.niqob(Math.min(m.W * 0.86, m.H * 0.48), Math.min(m.W * 0.86, m.H * 0.48) * 0.96, (x, w) => {
        x.scale(w / 116, w / 116);
        for (const [s, bur, yol] of [[-1, -0.12, 'M58 -5L52 24L62 38L50 54L60 70L58 120H-20V-20H58z'], [1, 0.12, 'M58 -5L52 24L62 38L50 54L60 70L58 120H140V-20H58z']]) {
          x.save();
          x.translate(58 + s * ochiq * 7, 90);
          x.rotate(bur * ochiq);
          x.translate(-58, -90);
          x.clip(new Path2D(yol));
          x.translate(8, 4);
          x.fillStyle = '#fff';
          x.fill(new Path2D(m.HEART));
          x.restore();
        }
      }, m.S * 0.1);
      return film(b, {
        n: 900, kat: [9, 20], aylan: true, zich: 2.2, nurIsm: '#a8d4ff', imo: 'Muzni eriting ❄️', kirish: { jon: yogin(0.06), tebran: 0 },
        zarra: () => ['#ffffff', '#dcecff', '#a8d4ff', '#c8e4ff'].map(qor),
        sahna: [
          { s: 3.6, soz: ["Oramizga sovuq tushdi…"], kel: 'yog', tebran: 0.15, qimir: 1.5, shakl: sin(1) },
          { s: 3.4, soz: ['lekin yuragim hali issiq'], tebran: 0.4, ur: 1, shakl: sin(0) },
          oila(4.6, ['kechir meni'], 'yog'),
        ],
      });
    },
    };
  };
})(window);
