// Shashka va shaxmat (qoidalari taxta.js da): uzoqdan ikki telefonda, bitta telefonda yonma-yon yoki kompyuter bilan. Ko'rinishi: tabrik-taxta.css
(function (root) {
  'use strict';
  const T = root.Taxta;
  const ASOS = '<path d="M11 34.5h23c1.6 1 2.5 2.6 2.5 5.5h-28c0-2.9.9-4.5 2.5-5.5z"/>';
  const SHAKL = { // o'zimiz chizganmiz; shoh tojida yurak
    p: '<path d="M18.5 20h8c.3 6.5 2.5 10.5 5.5 14.5H13c3-4 5.2-8 5.5-14.5z"/><path d="M15.5 18.5h14v3h-14z"/><circle cx="22.5" cy="13" r="6.2"/>',
    r: '<path d="M15 18h15l1.5 16.5h-18z"/><path d="M12 7h5v3.5h3.3V7h4.4v3.5H28V7h5v8.5L30.5 19h-16L12 15.5z"/>',
    n: '<path d="M13.5 34.5c-.5-7.5 3-11 7.5-15.5-2.5.3-4.5 1.3-6.3 3.2-1.5 1.5-4 1.3-5-.4-.9-1.6-.3-3.2.9-4.6 1.8-2.2 2.3-4.3 3.4-6.2 1-1.7 2.3-2.8 4-3.5L18.5 3.5l5 3.6c7.5 1.3 11.5 8.5 10.5 27.4z"/><circle class="k" cx="18.3" cy="13" r="1.3"/><path class="ch" d="M26 11c3 4 4.3 10 4 18"/>',
    b: '<path d="M17.5 26h10l3 8.5h-16z"/><path d="M22.5 8c5.5 3.5 8 8 8 12 0 3-1.5 5-3.5 6.5h-9c-2-1.5-3.5-3.5-3.5-6.5 0-4 2.5-8.5 8-12z"/><path class="ch" d="M25.5 13.5l-4 6.5"/><circle cx="22.5" cy="6" r="2.7"/>',
    q: '<path d="M10 14l5.5 9 1.5-12.5 5.5 11L28 10.5 29.5 23l5.5-9-3.5 20.5h-18z"/><circle cx="9.5" cy="12" r="2.5"/><circle cx="16.7" cy="8.3" r="2.5"/><circle cx="28.3" cy="8.3" r="2.5"/><circle cx="35.5" cy="12" r="2.5"/><path class="ch" d="M14 29.5h17"/>',
    k: '<path d="M12.5 34.5L9 18.5l7 5.5 6.5-7.5 6.5 7.5 7-5.5-3.5 16z"/><circle cx="9" cy="17" r="2.3"/><circle cx="36" cy="17" r="2.3"/><path class="yu" d="M22.5 16.5c-7-4.5-8.800-7.400-7.200-10.700 1.600-3 5.600-2.700 7.200.4 1.600-3.100 5.600-3.400 7.200-.4 1.600 3.3-.2 6.200-7.200 10.700z"/><path class="ch" d="M13.5 29.5h18"/>',
  };
  const TOJ = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 14l7 6 6-10 6 10 7-6-3 15H10z"/></svg>';
  const NOMI = { p: 'piyoda', r: "rux", n: 'ot', b: 'fil', q: 'farzin', k: 'shoh', o: 'tosh', d: 'dama' };
  const BEL = ['😘', '❤️', '😄', '🔥', '🙈', '👏'];

  root.TaxtaOyin = ({ d, el, burst, body, api, demo, mine, kalit }) => {
    const matn = (tag, cls, s) => Object.assign(el(tag, cls), { textContent: s });
    const tugma = (cls, s, f) => Object.assign(matn('button', cls, s), { type: 'button', onclick: f });
    const kut = (ms) => new Promise((r) => setTimeout(r, ms));
    const OLUVCHI = d.groom, YUBORGAN = d.from || 'Yuborgan odam';

    function yarat(b, tur) {
      const O = T.OYIN[tur], shax = tur === 'shaxmat', NOM = shax ? 'Shaxmat' : 'Shashka';
      const ox = el('div', 'ox tx'), bezak = el('div', `ox-kir tx-bez ${tur}`);
      bezak.setAttribute('aria-hidden', 'true');
      for (const c of shax ? 'KqN' : 'oDO') bezak.append(donaYasa(c));
      b.append(bezak, ox);
      let on = false;

      function donaYasa(c) {
        const x = el('i', `dona t${T.tomon(c)} ${shax ? 'sh' : 'os'}`);
        x.innerHTML = shax ? `<svg viewBox="0 0 45 45">${SHAKL[c.toLowerCase()]}${ASOS}</svg>` : c.toLowerCase() === 'd' ? TOJ : '<b>♥</b>';
        x.dataset.c = c;
        return x;
      }

      // ---- O'yin holati ----
      let rejim = ''; // 'uzoq', 'yon', 'oson', 'qiyin'
      let s, Y, y, partiya = 0, siz = 0, tanlov = [], band = false, tugadi = true, navbatim = false, bor = false, oxXat = 0, ulandi = false, tur2 = 0;
      const taxta = el('div', 'tx-taxta'), toshlar = el('div', 'tx-toshlar'), K = [];
      const P = Array(64).fill(null);
      const tepa = el('div', 'tx-odam'), past = el('div', 'tx-odam'), xabar = matn('p', 'tx-xabar', ''), amal = el('div', 'tx-amal'), chat = el('section', 'tx-chat');
      xabar.setAttribute('role', 'status');
      for (let i = 0; i < 64; i++) {
        const k = tugma(((i >> 3) + i) % 2 ? 'q' : 'o', '', () => bosildi(i));
        K.push(k);
        taxta.append(k);
      }
      taxta.append(toshlar);
      const agdar = () => rejim !== 'yon' && siz === 1;
      const joy = (x, i) => { const k = agdar() ? 63 - i : i; x.style.transform = `translate(${(k % 8) * 100}%,${(k >> 3) * 100}%)`; };
      const ism = (t) => (rejim === 'uzoq' ? (t === siz ? 'Siz' : mine ? OLUVCHI : YUBORGAN) : rejim === 'yon' ? [OLUVCHI, YUBORGAN][t] : t === siz ? (mine ? 'Siz' : OLUVCHI) : 'Kompyuter');

      function terish() { // donalarni holatga moslaydi
        for (let i = 0; i < 64; i++) {
          const c = s.t[i];
          if (P[i] && P[i].dataset.c !== c) { P[i].remove(); P[i] = null; }
          if (c !== '.' && !P[i]) { P[i] = donaYasa(c); toshlar.append(P[i]); }
          if (P[i]) joy(P[i], i);
          const q = agdar() ? 63 - i : i;
          K[i].style.order = q;
          K[i].ariaLabel = `${T.nom(i)}${c === '.' ? '' : `, ${T.tomon(c) ? 'qora' : 'oq'} ${NOMI[c.toLowerCase()]}`}`;
        }
      }
      function boya(oxirgi) {
        const nomzod = Y.filter((m) => tanlov.every((q, k) => m.yol[k] === q));
        const nish = tanlov.length ? nomzod.map((m) => m.yol[tanlov.length]) : [];
        const oxir = tanlov.length ? nomzod.map((m) => m.yol.at(-1)) : [];
        const urish = !shax && navbatim && !tugadi && Y[0] && Y[0].ol.length;
        const kish = shax && !tugadi && O.kish(s) ? O.shoh(s) : -1;
        for (let i = 0; i < 64; i++) {
          const k = K[i].classList;
          k.toggle('tan', tanlov.includes(i));
          k.toggle('nish', navbatim && (nish.includes(i) || oxir.includes(i)));
          k.toggle('ur', s.t[i] !== '.');
          k.toggle('kerak', !!urish && Y.some((m) => m.yol[0] === i));
          k.toggle('kish', i === kish);
          if (oxirgi !== undefined) k.toggle('oxir', !!oxirgi && oxirgi.yol.includes(i));
        }
      }
      function odamlar() {
        const pastki = agdar() ? 1 : 0;
        for (const [q, t] of [[tepa, 1 - pastki], [past, pastki]]) {
          const yur = !tugadi && !band && s.n === t, raqib = rejim === 'uzoq' && t !== siz;
          q.className = `tx-odam${yur ? ' yur' : ''}`;
          const bosh = (O.boshi().t.filter((c) => c !== '.').length / 2) - s.t.filter((c) => c !== '.' && T.tomon(c) !== t).length;
          const nishon = el('i', `nuq t${t}`), meniki = rejim === 'uzoq' ? (t === siz) === !!mine : rejim === 'yon' && t === 1, a = matn('b', '', ism(t));
          if (raqib) a.append(Object.assign(el('i', `tarmoq${bor ? ' bor' : ''}`), { title: bor ? "Shu yerda" : "Hozir yo'q" }));
          const holat = !yur ? '' : rejim === 'yon' ? 'Navbat' : navbatim ? 'Navbatingiz' : rejim !== 'uzoq' ? "O'ylayapti…" : bor ? "O'ylayapti…" : "Hozir yo'q";
          const surat = meniki && d.photo ? [Object.assign(new Image(), { src: d.photo, alt: '', className: 'tx-surat' })] : [];
          q.replaceChildren(nishon, ...surat, a, matn('span', '', holat), matn('small', '', bosh ? `Oldi: ${bosh}` : ''));
        }
      }
      let xt = 0;
      const ayt = (t, ms = 3200) => { clearTimeout(xt); xabar.textContent = t; xabar.classList.toggle('bor', !!t); if (t) xt = setTimeout(() => xabar.classList.remove('bor'), ms); };
      function yangila(oxirgi) {
        Y = O.yurishlar(s);
        const h = O.holat(s, Y);
        tugadi = !!h;
        navbatim = !h && (rejim === 'yon' || s.n === siz);
        tanlov = [];
        terish();
        boya(oxirgi);
        odamlar();
        for (const x of amal.children) if (x.dataset.a === 'qayt') x.disabled = y.length < (rejim === 'yon' ? 1 : 2);
        if (!h && shax && O.kish(s)) ayt(navbatim ? 'Shohingizga kish!' : 'Kish!');
        if (h) yakun(h);
        return h;
      }
      function yangiOyin(yozuvlar = []) {
        document.querySelectorAll('.ox-yakun,.tx-tanla').forEach((x) => x.remove());
        const r = T.tikla(tur, yozuvlar) || { s: O.boshi(), oxirgi: null };
        y = [...yozuvlar];
        s = r.s;
        tur2++;
        P.forEach((x, i) => { if (x) { x.remove(); P[i] = null; } });
        return yangila(r.oxirgi);
      }
      async function yur(m, tez) { // animatsiya bilan
        band = true;
        odamlar();
        const men = tur2, a = m.yol[0], x = P[a];
        boya(null);
        for (const k of K) k.classList.remove('nish', 'tan', 'kerak', 'kish');
        x.classList.add('uch');
        for (let k = 1; k < m.yol.length; k++) {
          joy(x, m.yol[k]);
          await kut(tez ? 60 : 230);
          if (men !== tur2) return;
          const q = m.ol ? m.ol[k - 1] : P[m.yol[k]] ? m.yol[k] : undefined;
          if (q !== undefined && P[q]) { const o = P[q]; P[q] = null; o.classList.add('ket'); setTimeout(() => o.remove(), 320); }
        }
        x.classList.remove('uch');
        P[a] = null;
        P[m.yol.at(-1)] = x;
        if (m.r) { const [e, j] = m.yol, [r0, r1] = j > e ? [j + 1, j - 1] : [j - 2, j + 1]; P[r1] = P[r0]; P[r0] = null; joy(P[r1], r1); }
        s = O.qil(s, m);
        y.push(T.yozuv(m));
        if (navigator.vibrate) navigator.vibrate(12);
        band = false;
        yangila(m);
        navbatdagi();
      }
      async function navbatdagi() {
        if (tugadi || (rejim !== 'oson' && rejim !== 'qiyin') || s.n === siz) return;
        const men = tur2;
        await kut(450);
        if (men !== tur2 || !rejim) return;
        let m = T.oyla(tur, s, rejim === 'oson' ? 60 : 500);
        if (rejim === 'oson' && Math.random() < 0.3 && !(Y[0].ol && Y[0].ol.length)) m = Y[Math.floor(Math.random() * Y.length)];
        if (!band) yur(m);
      }
      async function menYurdim(m) {
        const n = y.length, p = partiya;
        navbatim = false;
        const animatsiya = yur(m);
        if (rejim !== 'uzoq') return;
        try {
          const j = await sorov({ partiya: p, n, y: T.yozuv(m) });
          await animatsiya;
          qabul(j);
        } catch (e) {
          await animatsiya;
          ayt(e.status ? e.message : "Internet uzildi. Yurish yuborilmadi, qayta yuring", 5000);
          partiya = 0; // holat serverdan qayta olinadi
          tinglash();
        }
      }
      function farzin(mlar) { // piyoda oxirgi qatorga yetdi
        const q = el('div', 'tx-tanla');
        for (const m of mlar) {
          const t = tugma('', '', () => { q.remove(); menYurdim(m); });
          t.append(donaYasa(s.n ? m.f : m.f.toUpperCase()));
          t.ariaLabel = NOMI[m.f];
          q.append(t);
        }
        taxta.append(q);
        q.firstChild.focus({ preventScroll: true });
      }
      function bosildi(i) {
        if (band || tugadi) return;
        if (!navbatim) return ayt(rejim === 'uzoq' && !bor ? `${mine ? OLUVCHI : YUBORGAN} hozir yo'q, kirganda yuradi` : 'Hozir raqib yuradi', 1800);
        const c = s.t[i], nomzod = Y.filter((m) => tanlov.every((q, k) => m.yol[k] === q));
        if (tanlov.length) {
          let N = nomzod.filter((m) => m.yol[tanlov.length] === i);
          if (!N.length) N = nomzod.filter((m) => m.yol.at(-1) === i);
          if (N.length) {
            if (N[0].f) return farzin(N);
            if (N.length === 1) return menYurdim(N[0]);
            tanlov.push(i); // ko'p urishda yo'l tanlanadi
            return boya();
          }
        }
        if (tanlov[0] === i) tanlov = [];
        else if (c !== '.' && T.tomon(c) === s.n) {
          tanlov = Y.some((m) => m.yol[0] === i) ? [i] : [];
          if (!tanlov.length) ayt(!shax && Y[0].ol.length ? 'Urish majburiy: yonib turgan toshni yuring' : shax && O.kish(s) ? 'Avval shohni kishdan qutqaring' : 'Bu dona hozir yura olmaydi', 2200);
        } else tanlov = [];
        boya();
      }
      function yakun(h, taslim) {
        tugadi = true;
        navbatim = false;
        odamlar();
        const g = h.g, men = rejim === 'uzoq' || rejim === 'oson' || rejim === 'qiyin';
        const yutdim = men && g === siz;
        const katta = g === null ? '🤝' : men && !yutdim ? '🌹' : '👑';
        const izoh = g === null ? (h.sabab === 'pat' ? "Pat: yurishga joy qolmadi. Durang!" : "Durang! Bir-biringizga juda mossiz ❤️")
          : rejim === 'yon' ? `${ism(g)} yutdi! Yutqazgan bitta quchoq qarz 🤗`
          : yutdim ? (taslim ? 'Raqibingiz taslim bo\'ldi. Yutdingiz!' : h.sabab === 'mot' ? 'Mot! Yutdingiz 🎉' : 'Yutdingiz! 🎉')
          : rejim === 'uzoq' ? `Bu safar ${ism(g)} yutdi. Qasos olasizmi? 😉` : 'Bu safar kompyuter yutdi. Yana bir urinib ko\'ring 😉';
        const men2 = tur2;
        setTimeout(() => {
          if (men2 !== tur2 || !rejim || ox.querySelector('.ox-yakun')) return;
          if (g === null || rejim === 'yon' || yutdim) burst(['❤️', '💖', '✨', '👑'], innerWidth / 2, innerHeight * 0.45, 34);
          const p = el('div', 'ox-yakun'), v = el('div', 'ox-varaq');
          const yana = tugma('ox-btn', "Yana o'ynash", async () => {
            if (rejim !== 'uzoq') { p.remove(); if (men) siz = 1 - siz; yangiOyin(); return navbatdagi(); }
            yana.disabled = true;
            try { qabul(await sorov({ partiya, yangi: true })); } catch (e) { yana.disabled = false; ayt(e.message); }
          });
          v.append(matn('b', 'ox-katta', katta), matn('p', '', izoh), yana, tugma('ox-btn oq', rejim === 'uzoq' ? 'Taxta va yozishma 💬' : "Taxtani ko'rish", () => p.remove()));
          p.append(v);
          ox.append(p);
          yana.focus({ preventScroll: true });
        }, 900);
      }

      // ---- Uzoqdan: holat serverda, bu yerda so'rab turiladi ----
      // Namunada sevgani o'rnida kompyuter: holat shu yerning o'zida
      const NJ = ['Zo\'r yurish 😄', 'Kutib tur, hozir yutaman 😉', 'Yoningda bo\'lgim kelyapti ❤️', '🥰'];
      const N = { partiya: 1, oq: 1, siz: 1, y: [], taslim: null, bor: true, xatlar: [], yurdi: 0, kel: 0, j: 0 };
      function namuna(x) {
        const hol = T.tikla(tur, N.y).s, now = Date.now();
        if (x && x.xat) { N.xatlar.push([N.xatlar.length + 1, 1, x.xat]); N.kel = now + 1800; } else if (x && x.yangi) Object.assign(N, { partiya: N.partiya + 1, oq: 1 - N.oq, y: [], taslim: null, yurdi: now });
        else if (x && x.taslim) N.taslim = 1;
        else if (x) { N.y = [...N.y, x.y]; N.yurdi = now; } else {
          if (N.kel && now > N.kel) { N.kel = 0; N.xatlar.push([N.xatlar.length + 1, 0, NJ[N.j++ % NJ.length]]); }
          if (N.taslim === null && !O.holat(hol) && (hol.n ? 1 - N.oq : N.oq) === 0 && now - N.yurdi > 900) N.y = [...N.y, T.yozuv(T.oyla(tur, hol, 120))];
        }
        return { ...N, xatlar: N.xatlar.filter((m) => m[0] > oxXat) };
      }
      const sorov = async (x) => (demo ? namuna(x) : api(`/oyin?x=${oxXat}`, x));

      // ---- Taxta tagida yozishma ----
      const royxat = el('div', 'tx-xatlar');
      royxat.setAttribute('role', 'log');
      function pufak(kim, s) { // kim: 0 yuborgan, 1 oluvchi
        const men = kim === (mine ? 0 : 1), faqat = BEL.includes(s);
        royxat.append(matn('p', `${men ? 'men' : ''}${faqat ? ' katta' : ''}`, s));
        royxat.scrollTop = royxat.scrollHeight;
      }
      function xatlar(X) {
        const birinchi = !ulandi;
        ulandi = true;
        for (const [id, kim, s] of X) {
          if (id <= oxXat) continue;
          oxXat = id;
          pufak(kim, s);
          if (birinchi || kim === (mine ? 0 : 1)) continue;
          if (BEL.includes(s)) { const r = tepa.getBoundingClientRect(); burst([s], r.x + r.width / 2, r.y + 30, 12); }
          if (royxat.getBoundingClientRect().top > innerHeight - 60) ayt(`${mine ? OLUVCHI : YUBORGAN}: ${s.slice(0, 70)}`);
          if (document.hidden) document.title = '💬 Yangi xabar';
        }
      }
      function chatQur() {
        const f = el('form'), i = Object.assign(el('input'), { maxLength: 300, placeholder: `${mine ? OLUVCHI : YUBORGAN}ga yozing…`, ariaLabel: 'Xabar', autocomplete: 'off', enterKeyHint: 'send' });
        const jo = async (s) => { qabul(await sorov({ xat: s }), true); };
        const b2 = tugma('', '➤', null);
        b2.type = 'submit';
        b2.ariaLabel = 'Yuborish';
        f.append(i, b2);
        f.onsubmit = async (e) => {
          e.preventDefault();
          const s = i.value.trim();
          if (!s || b2.disabled) return;
          b2.disabled = true;
          try { await jo(s); i.value = ''; } catch (x) { ayt(x.status ? x.message : "Internet uzildi, xabar ketmadi", 4000); }
          b2.disabled = false;
        };
        const bels = el('div', 'tx-bel');
        bels.append(...BEL.map((e) => tugma('', e, (h) => {
          const q = h.currentTarget.getBoundingClientRect();
          burst([e], q.x + q.width / 2, q.y, 5);
          jo(e).catch((x) => ayt(x.status ? x.message : 'Internet uzildi', 3000));
        })));
        chat.replaceChildren(royxat, bels, f);
        royxat.replaceChildren();
        if (d.text) pufak(0, d.text);
      }
      function qabul(j, faqatXat) { // serverdagi holat
        if (rejim !== 'uzoq') return;
        bor = j.bor;
        xatlar(j.xatlar);
        if (faqatXat) return;
        const taslim = j.taslim !== null && { g: j.oq === j.taslim ? 1 : 0, sabab: 'taslim' };
        if (j.partiya !== partiya || j.y.length < y.length || y.some((m, i) => m !== j.y[i])) {
          const edi = partiya;
          partiya = j.partiya;
          siz = j.oq === j.siz ? 0 : 1;
          yangiOyin(j.y);
          if (edi && edi !== partiya) ayt(siz ? "Yangi o'yin! Siz qora tomonsiz" : "Yangi o'yin! Siz oq tomonsiz, boshlang");
        } else if (j.y.length > y.length && !band) {
          const m = Y.find((q) => T.yozuv(q) === j.y[y.length]);
          if (j.y.length > y.length + 1 || !m) yangiOyin(j.y); else { if (document.hidden) document.title = '● Navbat sizda'; yur(m); }
        }
        if (taslim && !tugadi) yakun(taslim, true);
        if (!band) odamlar();
      }
      let ishda = false;
      async function tinglash() {
        if (ishda) return;
        ishda = true;
        let jim = 0;
        while (rejim === 'uzoq') {
          if (!document.hidden) {
            try {
              const n = y.length, j = await sorov();
              jim = j.y.length > n || j.bor ? 0 : jim + 1;
              qabul(j, band || y.length !== n); // yurish ketayotganda faqat xabarlar olinadi
            } catch (e) { if (e.status && e.status !== 429) { ayt(e.message, 6000); await kut(6000); } else ayt('Internet uzildi, kutyapman…', 4000); }
          }
          await kut(jim > 20 ? 7000 : 2500);
        }
        ishda = false;
      }
      const asl = document.title;
      document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = asl; });

      // ---- Ekranlar ----
      function boshla(r) {
        rejim = r;
        const uzoq = r === 'uzoq';
        siz = 0;
        partiya = 0;
        const qayt = tugma('', '↩ Qaytarish', () => {
          if (band || (rejim !== 'yon' && s.n !== siz && !tugadi)) return;
          const z = y.slice(0, rejim === 'yon' ? -1 : s.n === siz ? -2 : -1);
          yangiOyin(z);
          navbatdagi();
        });
        qayt.dataset.a = 'qayt';
        let rost = 0;
        const tas = tugma('', '🏳 Taslim', async () => {
          if (tugadi || !y.length) return;
          if (Date.now() - rost > 3000) { rost = Date.now(); return ayt("Taslim bo'lish uchun yana bir marta bosing", 3000); }
          try { qabul(await sorov({ partiya, taslim: true })); } catch (e) { ayt(e.message); }
        });
        amal.replaceChildren(tugma('', '☰ Menyu', menyu), uzoq ? tas : qayt);
        ox.replaceChildren(amal, tepa, taxta, past, ...(uzoq ? [chat] : []), xabar);
        ox.classList.toggle('uzoq', uzoq);
        oxXat = 0;
        ulandi = false;
        if (uzoq) chatQur();
        yangiOyin();
        if (uzoq) { navbatim = false; ayt('Ulanmoqda…'); tinglash(); } else if (r !== 'yon') ayt('Siz oq tomonsiz, birinchi yuring');
        else ayt(`${ism(0)} oq, ${ism(1)} qora. Oq boshlaydi`, 4200);
      }
      function menyu() {
        rejim = '';
        tur2++;
        band = false;
        const v = el('div', 'ox-varaq tx-menyu');
        const kim = mine ? OLUVCHI : YUBORGAN;
        const katta = (i, a, b2, f, yoq) => { const t = tugma('tx-tur', '', f); const w = el('span'); w.append(matn('b', '', a), matn('small', '', b2)); t.append(matn('i', '', i), w); t.disabled = !!yoq; return t; };
        const uz = demo ? "Namuna: uning o'rnida kompyuter" : d.tugagan ? '15 kun tugadi. Uzaytirilsa, davom etadi' : !d.active ? "To'lovdan keyin ochiladi" : mine && !kalit ? "Yaratish sahifangizdagi «O'yinga kirish» tugmasidan kiring" : "Har kim o'z telefonida, yozishib o'ynaysiz";
        const q = katta('🤖', 'Kompyuter', 'Mashq', null);
        const daraja = el('div', 'tx-dar');
        daraja.append(tugma('', 'Oson', () => boshla('oson')), tugma('', 'Qiyin', () => boshla('qiyin')));
        const kq = el('div', 'tx-tur');
        kq.append(...q.childNodes, daraja);
        v.append(matn('h3', '', NOM), matn('p', '', "Kim bilan o'ynaysiz?"),
          katta('💞', `${demo ? 'Sevganingiz' : kim} bilan, uzoqdan`, uz, () => boshla('uzoq'), !demo && (!d.active || (mine && !kalit))),
          katta('👩‍❤️‍👨', 'Yonma-yon', 'Ikkovingiz bitta telefonda', () => boshla('yon')), kq);
        ox.classList.remove('uzoq');
        ox.replaceChildren(v);
      }
      return { imo: shax ? "Shaxmat o'ynaymiz ♟" : "Shashka o'ynaymiz ❤️", ms: 300, bos() {
        if (!on) { on = true; body.classList.add('oynamoqda'); menyu(); if (!demo && !mine && d.active) api('/ochildi', {}).catch(() => {}); }
        return false;
      } };
    }

    return {
    shashka(b) { return yarat(b, 'shashka'); },
    shaxmat(b) { return yarat(b, 'shaxmat'); },
    };
  };
})(this);
