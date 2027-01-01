// So'z topish, rasm chizib topish, 4 ta yurak (qoidalari topish.js da). Ekran faqat holatga qarab chiziladi:
// uzoqdan o'ynalsa holat serverdan keladi, qolganida shu telefonning o'zi (mahalliy) server o'rnida turadi.
(function (root) {
  'use strict';
  const TP = root.Topish;
  const YURAK = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 35C8 27 3 20.5 3 13.5 3 8 7 4.5 11.5 4.500c3.5 0 6.7 2 8.5 5.5 1.8-3.5 5-5.5 8.5-5.500C33 4.5 37 8 37 13.5 37 20.5 32 27 20 35z"/><path class="yal" d="M8 13c0-3 1.7-4.8 4-5.2"/></svg>';
  const RANG = ['#2b2233', '#e8386d', '#f08a24', '#f7c81e', '#3bb273', '#3a7bd5', '#8a5433', '#a45fd0'], RANG_NOMI = ['qora', 'qizil', "to'q sariq", 'sariq', 'yashil', "ko'k", 'jigarrang', 'binafsha'], ENI = [8, 20, 42];
  const MATN = {
    yurak4: { imo: 'Yurak tashlaymiz 💗', ms: 1500 },
    soz: { imo: "So'z topamiz 🌼", ms: 2000 },
    rasm: { imo: 'Rasm chizamiz 🎨', ms: 1300 },
  };

  root.TopishOyin = ({ d, el, burst, body, api, demo, mine, kalit }) => {
    const Q = root.Qobiq({ d, el, burst, demo, mine, kalit }), { matn, tugma, kut, OLUVCHI, YUBORGAN, RAQIB } = Q;
    const SIZ = mine ? 0 : 1; // 0 yuborgan, 1 oluvchi

    // ---- Maydonlar: { quti, chiz(S) }. S: korsat() natijasi + t (mening tomonim), navbatim, yangi (boshqa partiya). yubor(y): yurish ----
    const MAYDON = {
      yurak4({ yubor, ayt }) {
        const quti = el('div', 'tt'), ust = el('div', 'tt-ust');
        let n = 0, S;
        for (let i = 0; i < TP.EN * TP.BOY; i++) quti.append(el('i', 'tt-k', `grid-area:${((i / TP.EN) | 0) + 1}/${(i % TP.EN) + 1}`));
        for (let u = 0; u < TP.EN; u++) {
          const b = tugma('', '', () => { if (S.navbatim) yubor(u); else if (!S.tugadi) ayt('Hozir navbat sizda emas', 1500); });
          b.ariaLabel = `${u + 1}-ustunga tashlash`;
          ust.append(b);
        }
        quti.append(ust);
        return { quti, chiz(s) {
          S = s;
          if (s.yangi || s.y.length < n) { quti.querySelectorAll('.tt-y').forEach((x) => x.remove()); n = 0; }
          const jonli = s.y.length - n === 1, b = Array(TP.EN).fill(TP.BOY);
          s.y.forEach((u, i) => {
            const q = --b[u];
            if (i < n) return;
            const y = el('i', `tt-y t${i % 2}${jonli ? ' tush' : ''}`, `grid-area:${q + 1}/${u + 1};--q:${q + 1}`);
            y.innerHTML = YURAK;
            y.dataset.k = q * TP.EN + u;
            quti.append(y);
          });
          n = s.y.length;
          quti.querySelectorAll('.tt-y').forEach((x, i, H) => {
            x.classList.toggle('yutdi', !!(s.tugadi && s.tugadi.qator && s.tugadi.qator.includes(+x.dataset.k)));
            x.classList.toggle('oxir', i === H.length - 1);
          });
          quti.classList.toggle('navbat', s.navbatim);
          [...ust.children].forEach((x, u) => (x.disabled = !b[u]));
        } };
      },

      soz({ yubor }) {
        const quti = el('div', 'sz');
        const gul = el('div', 'sz-gul'), soz = el('div', 'sz-soz'), izoh = matn('p', 'sz-izoh', ''), harf = el('div', 'sz-harf');
        gul.innerHTML = `<svg viewBox="0 0 200 170" aria-hidden="true"><path class="poya" d="M100 84c4 30 2 56-4 84"/><path class="barg" d="M100 138c16-20 36-22 48-18-8 16-28 24-49 22zM98 150c-16-16-34-16-44-10 9 13 26 18 43 14z"/>${Array.from({ length: TP.BARG }, (_, i) => `<g class="b" style="--a:${i * (360 / TP.BARG)}deg"><path d="M100 66c-17-10-20-42 0-56 20 14 17 46 0 56z"/></g>`).join('')}<circle class="yuz" cx="100" cy="70" r="19"/><circle cx="93" cy="67" r="2.3"/><circle cx="107" cy="67" r="2.3"/><path class="og" d="M92 75q8 7 16 0"/><path class="og xafa" d="M92 80q8-7 16 0"/></svg>`;
        gul.setAttribute('role', 'img');
        const H = new Map(TP.HARF.map((h) => { const b = tugma('', h, () => { b.disabled = true; chizilgan = ''; yubor(h); }); harf.append(b); return [h, b]; }));
        let forma = '', ochilgan = [], chizilgan = '';
        function yashir() { // so'z yashirish oynasi
          const f = el('form', 'ox-varaq sz-yashir'), s = Object.assign(el('input'), { maxLength: 24, placeholder: "Masalan: sog'inch", autocomplete: 'off', required: true, ariaLabel: "So'z" }), m = Object.assign(el('input'), { maxLength: 60, placeholder: 'Maslahat (ixtiyoriy)', autocomplete: 'off', ariaLabel: 'Maslahat' });
          const x = matn('p', 'sz-xato', ''), t = el('div', 'sz-taklif'), b = matn('button', 'ox-btn', 'Yashirish 🤫');
          x.setAttribute('role', 'alert');
          const A = new Set();
          while (A.size < 3) A.add(TP.birov(TP.SOZLAR));
          t.append(...[...A].map(([so, ma]) => tugma('', so.toLowerCase(), () => { s.value = so.toLowerCase(); m.value = ma; })));
          f.append(matn('h3', '', "So'z yashiring"), matn('small', '', `${S.raqib} harflab topadi. Ikkovingiz biladigan so'z yozsangiz, qiziqroq chiqadi`), s, m, t, x, b);
          f.onsubmit = async (e) => {
            e.preventDefault();
            const z = TP.OYIN.soz.qosh([], { s: s.value, m: m.value }, 0);
            if (typeof z === 'string') { x.textContent = z; return; }
            b.disabled = true;
            await yubor(z[0]);
            b.disabled = false;
          };
          return f;
        }
        let S;
        return { quti, chiz(s) {
          S = s;
          const holat = !s.y.length ? (s.navbatim ? 'yashir' : 'kut') : 'oyin';
          if (holat !== forma || s.yangi) {
            forma = holat;
            quti.replaceChildren(...(holat === 'yashir' ? [yashir()] : holat === 'kut' ? [gul, matn('p', 'sz-kut', `${s.raqib} so'z yashiryapti…`)] : [gul, soz, izoh, harf]));
          }
          if (holat === 'kut') [...gul.querySelectorAll('.b')].forEach((x) => x.classList.remove('tush'));
          if (holat !== 'oyin') return;
          // So'rov har kelganda emas, faqat o'zgarganda chiziladi: harflar qayta-qayta aylanmasin
          const belgi = JSON.stringify([s.partiya, s.y, s.bosh, s.navbatim]);
          if (belgi === chizilgan) return;
          if (s.yangi || s.y.length === 1) ochilgan = [];
          chizilgan = belgi;
          const { k, m, s: ochiq } = s.bosh, A = s.y.slice(1), xato = A.filter((h) => !k.includes(h)).length;
          const butun = ochiq ? TP.harflar(ochiq) : k, yutqazdi = xato >= TP.BARG;
          const guruh = [[]], edi = ochilgan;
          ochilgan = k.map(Boolean);
          butun.forEach((c, i) => (c === ' ' ? guruh.push([]) : guruh.at(-1).push([c, k[i], k[i] && !edi[i]])));
          soz.replaceChildren(...guruh.map((g) => { const w = el('span'); w.append(...g.map(([c, ok, endi]) => matn(TP.HARF.includes(c) || c === null ? 'i' : 'em', ok ? `och${endi ? ' endi' : ''}` : ochiq ? 'yash' : '', c || ''))); return w; }));
          soz.style.setProperty('--n', Math.max(7, ...guruh.map((g) => g.length)));
          soz.ariaLabel = k.map((c) => c || "noma'lum").join(' ');
          [...gul.querySelectorAll('.b')].forEach((x, i) => x.classList.toggle('tush', i >= TP.BARG - xato));
          gul.classList.toggle('xafa', yutqazdi);
          gul.ariaLabel = `Gulda ${Math.max(0, TP.BARG - xato)} ta barg qoldi`;
          izoh.textContent = m ? `Maslahat: ${m}` : `${TP.BARG - xato} ta barg qoldi`;
          for (const [h, b] of H) {
            const bor = A.includes(h);
            b.className = bor ? (k.includes(h) ? 'bor' : 'yoq') : '';
            b.disabled = bor || !s.navbatim;
          }
          harf.classList.toggle('kut', !s.navbatim);
        } };
      },

      rasm({ yubor, yuborYashirin, ayt, tamom }) {
        const quti = el('div', 'rs'), soz = el('div', 'rs-soz'), qog = el('div', 'rs-qog'), c = el('canvas'), asbob = el('div', 'rs-asbob'), tanla = el('div', 'rs-tanla');
        const g = c.getContext('2d');
        let S, L = [], rang = 0, eni = 0, chiz = null, kutadi = [], ishda = false, korindi = '';
        qog.append(c, tanla);
        // Chizilganlar: o'chirilgan va tozalanganlari olib tashlanadi
        const faol = () => { const Z = []; for (const q of L) if (q.t) Z.length = 0; else if (q.b) { while (Z.length && Z.pop().d); } else if (q.p) Z.push(q); return Z; };
        function chiziq(q) {
          const k = c.width / 1000;
          g.strokeStyle = g.fillStyle = RANG[q.c];
          g.lineWidth = ENI[q.w] * k;
          g.lineCap = g.lineJoin = 'round';
          g.beginPath();
          if (q.p.length === 2) { g.arc(q.p[0] * k, q.p[1] * k, g.lineWidth / 2, 0, 7); g.fill(); return; }
          g.moveTo(q.p[0] * k, q.p[1] * k);
          for (let i = 2; i < q.p.length; i += 2) g.lineTo(q.p[i] * k, q.p[i + 1] * k);
          g.stroke();
        }
        function qayta() {
          const w = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2)) || 600;
          if (c.width !== w) c.width = c.height = w;
          g.clearRect(0, 0, w, w);
          faol().forEach(chiziq);
          if (chiz) chiziq(chiz);
        }
        if (root.ResizeObserver) new ResizeObserver(qayta).observe(c);
        // Chizuvchi: bo'laklar navbatga turadi va tartib bilan ketadi
        async function jonat() {
          if (ishda) return;
          ishda = true;
          const p = S.partiya;
          while (kutadi.length && S.partiya === p && !S.tugadi) {
            const Z = kutadi.slice(0, 40);
            try { await yuborYashirin(Z); kutadi.splice(0, Z.length); } catch (e) {
              if (e.status && e.status !== 429) { if (e.status !== 409) ayt(e.message, 4000); kutadi = []; break; }
              ayt('Internet uzildi, rasm kutib turibdi…', 2500);
              await kut(2500);
            }
            await kut(demo ? 0 : 700);
          }
          ishda = false;
        }
        const qosh = (q) => { L.push(q); kutadi.push(q); jonat(); };
        const nuqta = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height].map((n) => Math.round(Math.min(1, Math.max(0, n)) * 1000)); };
        const chizaman = () => S && !S.t && S.y.length && !S.tugadi;
        c.addEventListener('pointerdown', (e) => {
          if (!chizaman() || chiz || e.button) return;
          e.preventDefault();
          c.setPointerCapture(e.pointerId);
          chiz = { c: rang, w: eni, p: nuqta(e) };
          chiziq(chiz);
        });
        c.addEventListener('pointermove', (e) => {
          if (!chiz) return;
          for (const h of e.getCoalescedEvents ? [...e.getCoalescedEvents(), e] : [e]) {
            const [x, y] = nuqta(h), [a, b] = chiz.p.slice(-2);
            if (Math.hypot(x - a, y - b) < 7) continue;
            chiz.p.push(x, y);
            chiziq({ ...chiz, p: [a, b, x, y] });
            if (chiz.p.length >= 160) { qosh(chiz); chiz = { c: rang, w: eni, p: [x, y], d: 1 }; } // uzun chiziq bo'lib-bo'lib ketadi: u tomonda ham jonli ko'rinadi
          }
        });
        const tugat = () => { if (!chiz) return; const q = chiz; chiz = null; if (!q.d || q.p.length > 2) qosh(q); };
        c.addEventListener('pointerup', tugat);
        c.addEventListener('pointercancel', tugat);
        const ranglar = RANG.map((r, i) => { const b = tugma('r', '', () => { rang = i; belgila(); }); b.style.setProperty('--r', r); b.ariaLabel = RANG_NOMI[i]; return b; });
        const qalin = tugma('q', '', () => { eni = (eni + 1) % 3; belgila(); });
        qalin.append(el('i'));
        qalin.ariaLabel = "Qalam yo'g'onligi";
        const orqa = tugma('q', '↩', () => { if (faol().length) { qosh({ b: 1 }); qayta(); } }), toza = tugma('q', '🗑', () => { if (faol().length) { qosh({ t: 1 }); qayta(); } });
        orqa.ariaLabel = "Oxirgi chiziqni o'chirish";
        toza.ariaLabel = 'Hammasini tozalash';
        asbob.append(...ranglar, qalin, orqa, toza);
        function belgila() { ranglar.forEach((b, i) => b.setAttribute('aria-pressed', i === rang)); qalin.style.setProperty('--e', `${[5, 10, 18][eni]}px`); qalin.style.setProperty('--r', RANG[rang]); }
        belgila();
        function sozTanla() {
          const A = new Set();
          while (A.size < 3) A.add(TP.birov(TP.RASMLAR));
          const f = el('form'), i = Object.assign(el('input'), { maxLength: 24, placeholder: "Yoki o'zingiz yozing", autocomplete: 'off', ariaLabel: "O'z so'zingiz" }), b = matn('button', '', '➤');
          b.ariaLabel = 'Tanlash';
          const ol = async (s) => { const z = TP.OYIN.rasm.qosh([], { s }, 0); if (typeof z === 'string') return ayt(z); for (const x of tanla.querySelectorAll('button')) x.disabled = true; await yubor(z[0]); for (const x of tanla.querySelectorAll('button')) x.disabled = false; };
          f.append(i, b);
          f.onsubmit = (e) => { e.preventDefault(); ol(i.value); };
          tanla.replaceChildren(matn('b', '', 'Nimani chizasiz?'), matn('small', '', `${S.raqib} ko'rmaydi`), ...[...A].map((s) => tugma('', s, () => ol(s))), f);
        }
        return { quti, chiz(s) {
          S = s;
          const holat = !s.y.length ? (s.t ? 'kut' : 'tanla') : s.t || s.tugadi ? 'qara' : 'chiz';
          if (s.yangi) { L = []; kutadi = []; chiz = null; korindi = ''; }
          if (s.t || (s.y.length - 1 > L.length && !kutadi.length)) L = s.y.slice(1);
          if (holat !== korindi) {
            korindi = holat;
            quti.replaceChildren(soz, qog, ...(holat === 'chiz' ? [asbob, ...(s.yon ? [tugma('ox-btn rs-topdi', 'Topdi ✅', tamom)] : [])] : []));
            tanla.hidden = holat !== 'tanla' && holat !== 'kut';
            if (holat === 'tanla') sozTanla();
            else if (holat === 'kut') tanla.replaceChildren(matn('b', '', `${s.raqib} nima chizishni tanlayapti…`), matn('small', '', "Siz topasiz: javobni pastga yozasiz"));
            c.classList.toggle('chiz', holat === 'chiz');
          }
          const b = s.bosh;
          soz.replaceChildren(...(!b ? [] : b.s ? [matn('small', '', s.tugadi ? 'Bu edi:' : 'Chizing:'), matn('b', '', b.s)] : [matn('small', '', 'Bu nima?'), matn('b', 'yash', b.u.split('').join(' '))]));
          qayta();
        } };
      },
    };

    function yarat(b, tur) {
      const M = MATN[tur], ox = el('div', `ox tx tp ${tur}`), bezak = el('div', `ox-kir tp-bez ${tur}`);
      bezak.setAttribute('aria-hidden', 'true');
      bezak.innerHTML = tur === 'yurak4' ? `<i class="t1">${YURAK}</i><i class="t0">${YURAK}</i><i class="t1">${YURAK}</i>`
        : tur === 'soz' ? '<i>S</i><i class="y">♥</i><i>Z</i>'
        : `<svg viewBox="0 0 240 240"><rect class="qg" x="34" y="26" width="164" height="188" rx="10" transform="rotate(-6 116 120)"/><path class="ch1" d="M112 168C66 136 56 108 66 90c10-17 34-16 44 4 8-21 33-25 45-9 12 17 3 46-43 83z"/><g transform="translate(150 150) rotate(42)"><path class="qa" d="M-13-96h26V26L0 54-13 26z"/><path class="qo" d="M-13-96h26v-18q0-10-13-10t-13 10z"/><path class="qy" d="M-13 26L0 54 13 26q-6 6-13 0-7 6-13 0z"/><path class="qu" d="M-4.5 44L0 54l4.5-10z"/></g></svg>`;
      b.append(bezak, ox);
      const odam = el('div', 'tx-odam'), xabar = matn('p', 'tx-xabar', ''), amal = el('div', 'tx-amal');
      xabar.setAttribute('role', 'status');
      let xt = 0, rejim = '', J = null, on = false, tur2 = 0, yoz, ish = Promise.resolve();
      const ayt = (t, ms = 3200) => { clearTimeout(xt); xabar.textContent = t; xabar.classList.toggle('bor', !!t); if (t) xt = setTimeout(() => xabar.classList.remove('bor'), ms); };
      const uzoqmi = () => rejim === 'uzoq' && !demo;

      // ---- Shu telefondagi o'yin ----
      let N; // { partiya, y, taslim, xatlar, keyin, taxmin }
      const kompmi = () => rejim !== 'yon';
      const yangiN = () => { N = { partiya: rejim === 'yon' || tur === 'yurak4' ? 1 : SIZ ? 2 : 1, y: [], taslim: null, xatlar: [], keyin: Date.now() + 900, taxmin: 0 }; if (tur === 'yurak4' && !SIZ && rejim !== 'yon') N.partiya = 2; };
      function komp() { // raqib o'rnida kompyuter
        const now = Date.now(), K = 1 - SIZ;
        if (now < N.keyin || TP.tugadi(tur, N)) return;
        const t = TP.tomon(N, K), nav = TP.OYIN[tur].navbat(N.y);
        const qil = (y, ms) => { const z = TP.amal(tur, N, { partiya: N.partiya, y }, K); if (typeof z !== 'string') N = { ...N, ...z }; N.keyin = now + ms; };
        if (tur === 'yurak4' && nav === t) return qil(TP.oylaTort(N.y, rejim === 'oson' ? 1 : rejim === 'qiyin' ? 7 : 4), 900);
        if (tur === 'soz' && nav === t) { if (t) return qil(TP.oylaHarf(N.y), 1700); const [s, m] = TP.birov(TP.SOZLAR); return qil({ s, m }, 1500); }
        if (tur !== 'rasm') return;
        if (!t) {
          if (!N.y.length) return qil({ s: (N.nima = TP.birov(Object.keys(TP.CHIZMA).filter((s) => s !== N.nima))) }, 1200);
          const q = TP.CHIZMA[N.y[0].s][N.y.length - 1];
          if (q) qil([q], 850);
        } else if (N.y.length > 2) { // namunada: bir-ikki xato taxmin, keyin topadi
          const s = N.taxmin++ < 2 ? TP.birov(TP.RASMLAR) : N.y[0].s;
          N.xatlar.push([N.xatlar.length + 1, K, `${s}?`]);
          N.keyin = now + 3500;
          if (TP.yaqinlik(s, N.y[0].s) === 2) Object.assign(N, { y: TP.OYIN.rasm.topildi(N.y), taxmin: 0 });
        }
      }
      const kimman = () => { if (rejim !== 'yon') return SIZ; const h = TP.tugadi(tur, N), o = N.partiya % 2, nav = h ? null : TP.OYIN[tur].navbat(N.y); return tur === 'rasm' ? o : nav === null ? 1 : nav ? 1 - o : o; };
      function mahalliy(x) {
        let yaqin = 0;
        const siz = kimman(), now = Date.now();
        if (x && x.xat !== undefined) {
          N.xatlar.push([N.xatlar.length + 1, SIZ, x.xat]);
          if (tur === 'rasm' && !TP.tugadi(tur, N) && N.y.length > 1 && TP.tomon(N, SIZ)) { yaqin = TP.yaqinlik(x.xat, N.y[0].s); if (yaqin === 2) N.y = TP.OYIN.rasm.topildi(N.y); }
        } else if (x && x.topdi) N.y = TP.OYIN.rasm.topildi(N.y);
        else if (x) {
          const z = TP.amal(tur, N, { partiya: N.partiya, ...x }, siz);
          if (typeof z === 'string') throw Object.assign(new Error(z), { status: z === 'navbat' ? 409 : 400 });
          N = { ...N, ...z };
          if (x.yangi && rejim === 'mashq' && tur === 'rasm') N.partiya++; // kompyuter rasmni tanimaydi: doim o'zi chizadi
          N.keyin = now + 800;
        } else if (kompmi()) komp();
        return { ...TP.korsat(tur, N, kimman()), bor: true, yaqin, xatlar: N.xatlar.filter((m) => m[0] > (yoz ? yoz.oxirgi() : 0)) };
      }
      const sorov = async (x) => (uzoqmi() ? api(`/oyin?x=${yoz.oxirgi()}&p=${J ? J.partiya : 0}&n=${J ? J.y.length : 0}`, x) : mahalliy(x));

      // ---- Holatni qabul qilish va ekran ----
      const ism = (k) => (rejim === 'yon' ? [YUBORGAN, OLUVCHI][k] : k === SIZ ? 'Siz' : rejim === 'uzoq' ? RAQIB : 'Kompyuter');
      function qabul(j) {
        if (!rejim) return;
        yoz.xatlar(j.xatlar);
        if (j.yaqin === 1) ayt('Juda yaqin! 🔥', 2500);
        // Kechikkan javob yangisini buzmasin
        if (J && (j.partiya < J.partiya || (j.partiya === J.partiya && (j.n < J.n || (J.tugadi && !j.tugadi))))) { J.bor = j.bor; return holat(); }
        const yangi = !J || j.partiya !== J.partiya, edi = J;
        if (j.dan && (yangi || j.dan > J.y.length)) return; // oradagisi yetishmaydi, keyingi so'rovda to'liq keladi
        j.y = (j.dan ? J.y.slice(0, j.dan) : []).concat(j.y);
        if (j.y.length) j.y[0] = tur === 'yurak4' ? j.y[0] : j.bosh;
        J = j;
        if (yangi) { tur2++; ox.querySelectorAll('.ox-yakun,.tp-ber').forEach((x) => x.remove()); }
        const t = j.siz === j.oq ? 0 : 1;
        maydon.chiz({ ...j, t, navbatim: j.navbat === j.siz, yangi, yon: rejim === 'yon', raqib: rejim === 'yon' ? ism(1 - j.siz) : rejim === 'uzoq' ? RAQIB : 'Kompyuter' });
        holat();
        yoz.soz(tur === 'rasm' && t && !j.tugadi && j.y.length ? 'Bu nima? Javobni yozing…' : '');
        for (const x of amal.children) if (x.dataset.a) x.disabled = !!j.tugadi || !j.y.length;
        if (edi && !yangi && document.hidden && j.navbat === j.siz && edi.navbat !== j.siz) document.title = '● Navbat sizda';
        if (rejim === 'yon' && tur === 'soz' && j.y.length === 1 && edi && !edi.y.length) ber(ism(j.siz));
        if (j.tugadi && (yangi || !edi.tugadi)) yakun(j, t);
      }
      function holat() {
        const j = J, k = rejim === 'yon' ? (j.navbat ?? j.siz) : 1 - SIZ, men = j.navbat === j.siz && rejim !== 'yon';
        const a = matn('b', '', ism(k)), nuq = [];
        if (tur === 'yurak4') nuq.push(el('i', `tt-nuq t${k === j.oq ? 0 : 1}`, ''));
        if (k === 0 && d.photo) nuq.push(Object.assign(new Image(), { src: d.photo, alt: '', className: 'tx-surat' }));
        if (rejim === 'uzoq') a.append(Object.assign(el('i', `tarmoq${j.bor ? ' bor' : ''}`), { title: j.bor ? 'Shu yerda' : "Hozir yo'q" }));
        const t = j.siz === j.oq ? 0 : 1;
        const s = j.tugadi ? "O'yin tugadi" : rejim === 'yon' ? (tur === 'rasm' ? 'chizadi' : tur === 'soz' ? (t ? 'topadi' : 'yashiradi') : 'navbati')
          : tur === 'rasm' ? (t ? (j.y.length ? 'chizyapti, siz toping' : 'tanlayapti…') : j.y.length ? 'topmoqchi, siz chizing' : 'kutyapti')
          : men ? (tur === 'soz' ? (t ? 'Siz topasiz' : 'Siz yashirasiz') : 'Navbatingiz') : j.bor ? (tur === 'soz' ? (t ? 'yashiryapti…' : 'topyapti…') : "o'ylayapti…") : "hozir yo'q";
        odam.className = `tx-odam${men ? ' yur' : ''}`;
        odam.replaceChildren(...nuq, a, matn('span', '', s), ...(tur === 'yurak4' && rejim !== 'yon' ? [el('i', `tt-nuq t${t}`)] : []));
      }
      function ber(kimga) { // bitta telefonda: so'z yashirilgach telefon ikkinchisiga o'tadi
        const p = el('div', 'ox-yakun tp-ber'), v = el('div', 'ox-varaq'), x = tugma('ox-btn', `Men ${kimga}`, () => p.remove());
        v.append(matn('b', 'ox-katta', '🤫'), matn('p', '', `So'z yashirildi! Telefonni ${kimga}ga bering`), x);
        p.append(v);
        ox.append(p);
        x.focus({ preventScroll: true });
      }
      function yakun(j, t) {
        const h = j.tugadi, yon = rejim === 'yon', soz = j.bosh && j.bosh.s, men2 = tur2;
        const g = h.g === null ? null : h.g === 0 ? j.oq : 1 - j.oq, yutdim = !yon && g === SIZ; // g: yutgan odam
        const [katta, izoh, quvon] = tur === 'rasm' ? (h.taslim ? ['🎨', `Bu «${soz}» edi. Keyingisida topasiz!`, false] : [yon ? '🎉' : t ? '🎉' : '👏', yon ? `Topildi: ${soz}!` : t ? `Topdingiz! Bu — ${soz}` : `${RAQIB} topdi! Zo'r chizdingiz`, true])
          : g === null ? ['🤝', 'Durang! Bir-biringizga juda mossiz ❤️', true]
          : tur === 'soz' ? (h.g === 1 ? [yutdim || yon ? '🌼' : '👏', yon ? `${ism(g)} topdi: ${soz.toLowerCase()}!` : yutdim ? `Topdingiz! So'z: ${soz.toLowerCase()}` : `${ism(g)} so'zingizni topdi: ${soz.toLowerCase()}`, true]
            : ['🥀', yon || t ? `So'z «${soz.toLowerCase()}» edi` : `${ism(1 - SIZ)} topolmadi. Siz yutdingiz!`, yutdim])
          : [yon || yutdim ? '👑' : '🌹', yon ? `${ism(g)} yutdi! Yutqazgan bitta quchoq qarz 🤗` : yutdim ? (h.taslim ? "Raqibingiz taslim bo'ldi. Yutdingiz!" : 'Yutdingiz! 4 ta yurak bir qatorda 🎉') : rejim === 'uzoq' ? `Bu safar ${RAQIB} yutdi. Qasos olasizmi? 😉` : 'Bu safar kompyuter yutdi. Yana bir urinib ko\'ring 😉', yon || yutdim];
        setTimeout(() => {
          if (men2 !== tur2 || !rejim || ox.querySelector('.ox-yakun')) return;
          if (quvon) burst(['❤️', '💖', '✨', tur === 'soz' ? '🌼' : '💗'], innerWidth / 2, innerHeight * 0.45, 34);
          const p = el('div', 'ox-yakun'), v = el('div', 'ox-varaq');
          const yana = tugma('ox-btn', tur === 'yurak4' || rejim === 'mashq' ? "Yana o'ynash" : 'Endi almashamiz 🔁', async () => { yana.disabled = true; if (!(await yubor(null, { yangi: true }))) yana.disabled = false; });
          v.append(matn('b', 'ox-katta', katta), matn('p', '', izoh), yana, tugma('ox-btn oq', rejim === 'uzoq' ? "Ko'rish va yozishma 💬" : "Ko'rish", () => p.remove()));
          p.append(v);
          ox.append(p);
          yana.focus({ preventScroll: true });
        }, tur === 'yurak4' ? 1500 : 900);
      }

      // Hamma so'rovlar navbat bilan ketadi: javoblar aralashmaydi
      const tartib = (f) => (ish = ish.then(f, f));
      const yuborYashirin = (y) => { const p = J.partiya; return tartib(async () => qabul(await sorov({ partiya: p, y }))); };
      async function yubor(y, x) { // true: ketdi
        const p = J.partiya;
        try {
          await tartib(async () => qabul(await sorov(x ? { partiya: p, ...x } : { partiya: p, y })));
          return true;
        } catch (e) {
          if (e.status !== 409) ayt(e.status ? e.message : 'Internet uzildi, qayta urinib ko\'ring', 4000);
          await tartib(async () => qabul(await sorov())).catch(() => {});
          if (J) maydon.chiz({ ...J, t: J.siz === J.oq ? 0 : 1, navbatim: J.navbat === J.siz, yon: rejim === 'yon', raqib: RAQIB });
          return false;
        }
      }
      const maydon = MAYDON[tur]({ yubor, yuborYashirin, ayt, tamom: () => yubor(null, { topdi: true }) });
      yoz = Q.yozishma({ tepa: odam, ayt, yubor: (s) => tartib(async () => qabul(await sorov({ xat: s }))) });

      let ishda = 0;
      async function tinglash() {
        const men = ++ishda;
        let jim = 0;
        while (rejim && men === ishda) {
          if (!document.hidden || !uzoqmi()) {
            try {
              const n = J ? J.n : 0;
              await tartib(async () => { if (rejim && men === ishda) qabul(await sorov()); });
              jim = (J && J.n !== n) || (J && J.bor) ? 0 : jim + 1;
            } catch (e) { if (e.status && e.status !== 429) { ayt(e.message, 6000); await kut(6000); } else ayt('Internet uzildi, kutyapman…', 4000); }
          }
          await kut(!uzoqmi() ? 300 : jim > 20 ? 7000 : M.ms);
        }
      }
      const asl = document.title;
      document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = asl; });

      function boshla(r) {
        rejim = r;
        J = null;
        tur2++;
        yangiN();
        let rost = 0;
        const tas = tugma('', tur === 'yurak4' ? '🏳 Taslim' : 'Ochish 👀', () => {
          if (!J || J.tugadi || !J.y.length) return;
          if (Date.now() - rost > 3000) { rost = Date.now(); return ayt(tur === 'yurak4' ? "Taslim bo'lish uchun yana bir marta bosing" : "Javob ochiladi va o'yin tugaydi. Yana bir marta bosing", 3000); }
          yubor(null, { taslim: true });
        });
        tas.dataset.a = 'tas';
        const chat = r === 'uzoq' || (tur === 'rasm' && r !== 'yon');
        amal.replaceChildren(tugma('', '☰ Menyu', menyu), tas);
        ox.replaceChildren(amal, odam, maydon.quti, ...(chat ? [yoz.quti] : []), xabar);
        ox.classList.toggle('uzoq', chat);
        yoz.boshla();
        if (rejim !== 'uzoq') { yoz.quti.querySelector('.tx-bel').hidden = true; yoz.quti.querySelector('.tx-xatlar').replaceChildren(); }
        if (uzoqmi()) ayt('Ulanmoqda…', 1500);
        tinglash();
      }
      function menyu() {
        rejim = '';
        tur2++;
        ox.classList.remove('uzoq');
        ox.replaceChildren(Q.menyu(TP.NOM[tur], boshla, tur === 'yurak4' ? [['Oson', 'oson'], ['Qiyin', 'qiyin']] : [['Boshlash', 'mashq']], tur === 'rasm' ? "Biringiz chizadi, ikkinchingiz aytadi" : undefined));
      }
      return { imo: M.imo, ms: 300, bos() {
        if (!on) { on = true; body.classList.add('oynamoqda'); menyu(); if (!demo && !mine && d.active) api('/ochildi', {}).catch(() => {}); }
        return false;
      } };
    }

    return {
    yurak4(b) { return yarat(b, 'yurak4'); },
    soz(b) { return yarat(b, 'soz'); },
    rasm(b) { return yarat(b, 'rasm'); },
    };
  };
})(this);
