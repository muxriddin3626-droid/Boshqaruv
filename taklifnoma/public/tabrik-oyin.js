// «Sevishganlar o'yini»: haqiqiy o'yinlar. Shakli Och2 bilan bir xil: { imo, bos, kut }. O'yin tugasa natija yuborganga boradi va xat ochiladi.
// Savollar va sovg'alarni mijozning o'zi yozadi (d.oyin), yozmasa cards.js dagisi turadi. Ko'rinishi: tabrik-oyin.css
(function (root) {
  'use strict';
  const aralash = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rasm = (src) => Object.assign(new Image(), { src });
  const bor = (i) => i.complete && i.naturalWidth > 0;
  // Ikkimizga: birinchisi savollar, ikkinchisi topshiriqlar
  const SAVOL = ["Meni birinchi ko'rganingda nimani o'ylagansan?", 'Mening qaysi odatim senga yoqadi?', "Birga o'tgan qaysi kunimizni qaytargan bo'larding?", 'Seni eng ko\'p nima kuldiradi?', "Bolaligingda kim bo'lishni orzu qilgansan?", 'Mendan nima so\'rashga tortinasan?', "Besh yildan keyin bizni qanday ko'rasan?", "Senga aytgan eng yaxshi gapim qaysi?", "Qaysi qo'shiq senga meni eslatadi?", "Xafa bo'lganingda nima qilsam yaxshi bo'ladi?", "Birga qaysi shaharga bormoqchisan?", "Men haqimda do'stlaringga nima degansan?", "Qaysi sovg'am senga ko'proq yoqqan?", "Hayotingdagi eng jasoratli ishing nima?", 'Meni uch so\'z bilan ta\'rifla', "Uyimizda albatta nima bo'lishi kerak?", "Qachon meni eng ko'p sog'inasan?", 'Mendan nimani o\'rganding?', "Ideal dam olish kuning qanday o'tadi?", "Hozir bitta tilaging amalga oshsa, nima so'rarding?"];
  const ISH = ["Ko'zimga 15 soniya qarab tur, kulmasdan", "Menga bitta iliq gap ayt", "Birga rasmga tushamiz, hozir!", "Sevimli qo'shig'ingdan bir satr kuyla", "Qo'limni ushlab, bitta sir ayt", 'Mening yurishimni taqlid qil', "Telefoningdagi eng chiroyli rasmimizni ko'rsat", 'Menga yangi, erkalatuvchi ism top', "Choy damlab ber yoki bugunga va'da qil", '10 soniya raqsga tush', "Meni kuldir. Vaqting 20 soniya", "Ko'zingni yumib, yuzimni ta'rifla", "Ertalabki xabaringni hozir ovoz chiqarib o'qi", 'Uchta narsani ayt: nega aynan men?', "Kelasi haftaga uchrashuv rejasini tuz", 'Havoda yurak chizib ber', "Menga shoirona maqtov ayt", 'Birga bitta tilak tilaymiz. Ko\'zni yum!', 'Ota-onangning bitta kulgili gapini aytib ber', "Bir daqiqa qo'limni qo'yib yuborma"];

  root.Oyin = ({ d, el, burst, body, natija, xotira }) => {
    const matn = (tag, cls, s) => Object.assign(el(tag, cls), { textContent: s });
    const tugma = (cls, s, f) => Object.assign(matn('button', cls, s), { type: 'button', onclick: f });
    const ura = (n = 26, y = 0.45) => burst(['❤️', '💖', '✨', '💛'], innerWidth / 2, innerHeight * y, n);
    // Boshlanishidan oldin turadigan bezak
    const old = (b, cls, ...ich) => { const o = el('div', `ox-kir ${cls}`); o.setAttribute('aria-hidden', 'true'); o.append(...ich); b.append(o); };
    const sur = (n, cls) => Object.assign(rasm(`/img/${n}.webp`), { alt: '', className: cls || '' });
    // Birinchi bosishda o'yin boshlanadi; xat «Xatni ochish» tugmasidan keyin chiqadi
    const qur = (b, imo, boshla) => {
      const ox = el('div', 'ox');
      b.append(ox);
      let end, on = false, eng = null;
      const kut = new Promise((r) => (end = r));
      // ball: taqqoslash uchun son, soz: yuborganga boradigan natija
      const yakun = ({ ball = 0, soz, katta, izoh, yana }) => {
        if (!eng || ball > eng.ball) eng = { ball, soz };
        const p = el('div', 'ox-yakun'), ich = el('div', 'ox-varaq');
        ich.append(matn('b', 'ox-katta', katta), matn('p', '', izoh));
        const och = tugma('ox-btn', 'Xatni ochish 💌', () => { och.disabled = true; natija(eng.soz); end(); });
        ich.append(och);
        if (yana) ich.append(tugma('ox-btn oq', "Yana o'ynash", () => { p.remove(); yana(); }));
        ich.append(matn('small', '', d.from ? `Natijani ${d.from} ham ko'radi` : "Natijani yuborgan odam ham ko'radi"));
        p.append(ich);
        ox.append(p);
        och.focus({ preventScroll: true });
      };
      return { imo, ms: 300, kut, bos() {
        if (!on) { on = true; body.classList.add('oynamoqda'); boshla(ox, yakun); }
        return false;
      } };
    };

    return {
    bilasan(b) {
      const R = d.oyin && d.oyin.savollar && d.oyin.savollar.length ? d.oyin.savollar : Cards.SAVOLLAR;
      old(b, 'sv', sur('ox-yurak'), matn('b', '', '?'));
      return qur(b, "O'yinni boshlash 💘", (ox, yakun) => {
        const boshla = () => {
          let i = 0, togri = 0;
          const qad = el('div', 'ox-qad');
          R.forEach(() => qad.append(matn('i', '', '♥')));
          const k = el('div', 'ox-varaq ox-savol');
          ox.replaceChildren(qad, k);
          const ber = () => {
            if (i === R.length) {
              const u = togri / R.length;
              k.remove();
              if (u >= 0.5) ura(36);
              return yakun({ ball: togri, soz: `${togri} / ${R.length} ta to'g'ri topdi`, katta: `${togri} / ${R.length}`, yana: boshla,
                izoh: u === 1 ? "Hammasini topding! Meni mendan ham yaxshi bilasan ❤️" : u >= 0.6 ? "Zo'r! Meni juda yaxshi bilasan 🥰" : u >= 0.3 ? "Yomon emas. Qolganini suhbatda bilib olamiz 😄" : "Demak, ko'proq uchrashishimiz kerak 😉" });
            }
            const s = R[i];
            const V = el('div', 'ox-var');
            k.replaceChildren(matn('small', '', `${i + 1}-savol, jami ${R.length} ta`), matn('h3', '', s.s), V);
            k.style.animation = 'none';
            void k.offsetWidth;
            k.style.animation = '';
            for (const n of aralash(s.v.map((_, x) => x))) {
              const t = tugma('', s.v[n], () => {
                const ok = n === s.t;
                for (const x of V.children) { x.disabled = true; if (+x.dataset.n === s.t) x.classList.add('ha'); }
                if (!ok) t.classList.add('yoq');
                qad.children[i].className = ok ? 'on' : 'off';
                if (ok) { togri++; const r = t.getBoundingClientRect(); burst(['❤️', '💖'], r.x + r.width / 2, r.y, 9); }
                i++;
                const keyin = tugma('ox-btn', i === R.length ? "Natijani ko'rish" : 'Keyingisi', ber);
                k.append(matn('p', 'ox-gap', ok ? 'Topding! ❤️' : `To'g'risi: ${s.v[s.t]}`), keyin);
                keyin.focus({ preventScroll: true });
                k.scrollTop = k.scrollHeight;
              });
              t.dataset.n = n;
              V.append(t);
            }
          };
          ber();
        };
        boshla();
      });
    },

    yurakov(b) {
      const I = { q: rasm('/img/ox-yurak.webp'), o: rasm('/img/ox-yurak-oltin.webp'), s: rasm('/img/ox-yurak-siniq.webp'), savat: rasm('/img/ox-savat.webp') };
      old(b, 'yt', sur('ox-yurak', 'a'), sur('ox-yurak-oltin', 'b'), sur('ox-yurak', 'c'), sur('ox-savat', 'd'));
      return qur(b, 'Savatni ushlang! 🧺', (ox, yakun) => {
        const c = el('canvas', 'ox-cv'), g = c.getContext('2d');
        const hisob = el('div', 'ox-hisob'), B = matn('b', '', '❤️ 0'), V = matn('b', '', '⏱ 30');
        hisob.append(B, V);
        ox.append(c, hisob, matn('p', 'ox-maslahat', "Savatni suring. Oltin yurak +3, siniq yurak −2"));
        let W, H;
        const olcham = () => { const q = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = W * q; c.height = H * q; g.setTransform(q, 0, 0, q, 0, 0); };
        olcham();
        addEventListener('resize', olcham);
        document.getElementById('sahna').style.touchAction = 'none';
        let x = W / 2, hx = x, ball, vaqt, Y, soz, keyin, oldin, yur, bor2 = 0;
        const sur = (e) => { hx = e.clientX; };
        c.addEventListener('pointerdown', sur);
        c.addEventListener('pointermove', sur);
        addEventListener('keydown', (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) hx = Math.max(30, Math.min(W - 30, hx + (e.key === 'ArrowLeft' ? -60 : 60))); });
        const boshla = () => { ball = 0; vaqt = 30; Y = []; soz = []; keyin = 0.2; oldin = 0; yur = true; requestAnimationFrame(kadr); };
        const kadr = (now) => {
          if (!yur) return;
          const dt = oldin ? Math.min(0.05, (now - oldin) / 1000) : 0;
          oldin = now;
          vaqt -= dt;
          const w = Math.min(130, W * 0.32), sy = H - Math.max(90, H * 0.13), tez = 1 + (30 - vaqt) / 32;
          x += (hx - x) * Math.min(1, dt * 16);
          x = Math.max(w / 2, Math.min(W - w / 2, x));
          keyin -= dt;
          if (keyin < 0 && vaqt > 1.2) {
            keyin = 0.62 / tez;
            const r = Math.random(), t = r < 0.13 ? 'o' : r < 0.3 ? 's' : 'q';
            const eni = t === 'o' ? 38 : 46 + Math.random() * 12;
            Y.push({ t, eni, x: eni + Math.random() * (W - 2 * eni), y: -50, v: H * (0.27 + Math.random() * 0.12) * tez * (t === 'o' ? 1.25 : 1), a: Math.random() * 6 });
          }
          g.clearRect(0, 0, W, H);
          bor2 = Math.max(0, bor2 - dt * 4);
          Y = Y.filter((y) => {
            const e0 = y.y;
            y.y += y.v * dt;
            if (e0 < sy + 6 && y.y >= sy - 14 && Math.abs(y.x - x) < w * 0.52) {
              const n = y.t === 'o' ? 3 : y.t === 's' ? -2 : 1;
              ball = Math.max(0, ball + n);
              B.textContent = `❤️ ${ball}`;
              soz.push({ s: n > 0 ? `+${n}` : '−2', x: y.x, y: sy - 24, t: 0, r: n > 0 ? (n > 1 ? '#ffcf4a' : '#fff') : '#56405e' });
              bor2 = 1;
              if (n < 0 && navigator.vibrate) navigator.vibrate(60);
              return false;
            }
            g.save();
            g.translate(y.x + Math.sin(y.a + y.y / 60) * 7, y.y);
            g.rotate(Math.sin(y.a + y.y / 75) * 0.22);
            const im = I[y.t];
            if (bor(im)) g.drawImage(im, -y.eni / 2, -y.eni / 2, y.eni, (y.eni * im.naturalHeight) / im.naturalWidth);
            g.restore();
            return y.y < H + 60;
          });
          if (bor(I.savat)) { const h = (w * I.savat.naturalHeight) / I.savat.naturalWidth, k = 1 + bor2 * 0.07; g.drawImage(I.savat, x - (w * k) / 2, sy - h * 0.36, w * k, h / k); }
          g.textAlign = 'center';
          g.font = '700 26px Montserrat,sans-serif';
          soz = soz.filter((s) => {
            s.t += dt;
            g.globalAlpha = Math.max(0, 1 - s.t / 0.9);
            g.lineWidth = 4;
            g.strokeStyle = 'rgba(120,30,70,.55)';
            g.strokeText(s.s, s.x, s.y - s.t * 60);
            g.fillStyle = s.r;
            g.fillText(s.s, s.x, s.y - s.t * 60);
            g.globalAlpha = 1;
            return s.t < 0.9;
          });
          V.textContent = `⏱ ${Math.max(0, Math.ceil(vaqt))}`;
          if (vaqt > 0) return requestAnimationFrame(kadr);
          yur = false;
          ura(34);
          yakun({ ball, soz: `30 soniyada ${ball} ta yurak tutdi`, katta: `❤️ ${ball}`, yana: () => { B.textContent = '❤️ 0'; boshla(); },
            izoh: ball >= 40 ? "Ajoyib! Yuragimni ham shunday tutib olgansan 🥰" : ball >= 20 ? "Zo'r o'ynading! Hammasi senga atalgan edi ❤️" : "Mayli, mening yuragim baribir senda ❤️" });
        };
        boshla();
      });
    },

    juftini(b) {
      const R = ['tb-guldasta-qizil', 'tb-uzuk-2', 'ox-ayiq', 'tb-tort-1', 'tb-qahva-1', 'ox-yurak'].map((n) => `/img/${n}.webp`);
      if (d.photo) R[5] = d.photo;
      R.forEach(rasm);
      const yuz = el('span');
      yuz.append(sur('tb-guldasta-qizil'));
      old(b, 'jf', matn('span', '', '♥'), yuz, matn('span', '', '♥'));
      return qur(b, "Kartalarni ochib ko'ring 🃏", (ox, yakun) => {
        const boshla = () => {
          const hisob = el('div', 'ox-hisob'), B = matn('b', '', '💞 0 / 6'), V = matn('b', '', '👆 0');
          hisob.append(B, V);
          const t = el('div', 'ox-kartalar');
          ox.replaceChildren(hisob, t);
          let ochiq = [], juft = 0, yurish = 0;
          const K = aralash([...R, ...R]).map((src, i) => {
            const k = tugma('ox-karta', '', () => {
              if (ochiq.length === 2 || k.classList.contains('on')) return;
              k.classList.add('on');
              ochiq.push(k);
              if (ochiq.length < 2) return;
              V.textContent = `👆 ${++yurish}`;
              const [a, c] = ochiq;
              if (a.dataset.r === c.dataset.r) {
                ochiq = [];
                B.textContent = `💞 ${++juft} / 6`;
                setTimeout(() => { for (const x of [a, c]) x.classList.add('juft'); const r = c.getBoundingClientRect(); burst(['💖', '✨'], r.x + r.width / 2, r.y + r.height / 2, 8); }, 380);
                if (juft === 6) setTimeout(() => {
                  ura(34);
                  yakun({ ball: -yurish, soz: `Hamma juftni ${yurish} ta urinishda topdi`, katta: '💞', yana: boshla, izoh: `${yurish} ta urinishda hamma juftni topding. ${yurish <= 10 ? "Xotirang zo'r ekan!" : 'Har kimning bitta jufti bor. Meniki sensan.'}` });
                }, 1300);
              } else setTimeout(() => { for (const x of ochiq) x.classList.remove('on'); ochiq = []; }, 950);
            });
            k.setAttribute('aria-label', `${i + 1}-karta`);
            k.dataset.r = src;
            const im = rasm(src);
            im.alt = '';
            if (src === d.photo) im.className = 'foto';
            const old = el('span', 'old'), orqa = matn('span', 'orqa', '♥');
            old.append(im);
            k.append(orqa, old);
            return k;
          });
          t.append(...K);
          // Boshida bir lahza hammasi ko'rinadi
          K.forEach((k) => k.classList.add('on', 'qara'));
          setTimeout(() => K.forEach((k) => k.classList.remove('on', 'qara')), 1700);
        };
        boshla();
      });
    },

    sirli(b) {
      const im = rasm(d.photo || '/img/tb-galaktika-1.webp');
      const N = 3, xira = el('span');
      xira.style.backgroundImage = `url("${im.src}")`;
      old(b, 'sr', xira, matn('b', '', '?'));
      return qur(b, "Suratni yig'ish 🧩", (ox, yakun) => {
        const boshla = () => {
          const t = el('div', 'ox-pazl'), izoh = matn('p', 'ox-maslahat', "Ikki bo'lakni bosing: o'rni almashadi");
          const V = matn('b', '', '👆 0'), hisob = el('div', 'ox-hisob');
          const yordam = tugma('ox-yordam', 'Yordam 🔢', () => t.classList.toggle('raqam')); // bir xil bo'laklar chalkashmasin
          hisob.append(V, yordam);
          ox.replaceChildren(hisob, t, izoh);
          const q = Math.min(im.naturalWidth, im.naturalHeight), sx = (im.naturalWidth - q) / 2, sy = (im.naturalHeight - q) * 0.3, p = q / N;
          let O;
          do O = aralash([...Array(N * N).keys()]); while (O.filter((v, i) => v === i).length > 1);
          let tan = null, yurish = 0;
          const joy = (k, i) => { k.style.transform = `translate(${(i % N) * 100}%,${Math.floor(i / N) * 100}%)`; k.dataset.i = i; };
          const tek = () => [...t.children].every((k) => k.dataset.i === k.dataset.v);
          for (let i = 0; i < N * N; i++) {
            const v = O[i], k = tugma('ox-bolak', '', () => {
              if (t.classList.contains('tayyor')) return;
              if (!tan) { tan = k; return k.classList.add('tan'); }
              tan.classList.remove('tan');
              if (tan !== k) {
                const a = tan.dataset.i;
                joy(tan, k.dataset.i);
                joy(k, a);
                V.textContent = `👆 ${++yurish}`;
              }
              tan = null;
              if (!tek()) return;
              t.classList.add('tayyor');
              setTimeout(() => ura(36), 500);
              setTimeout(() => yakun({ ball: -yurish, soz: `Suratni ${yurish} ta yurishda yig'di`, katta: '🧩', yana: boshla, izoh: `${yurish} ta yurishda yig'ding. Bizning hikoyamiz ham shunday: har bo'lagi o'z joyida ❤️` }), 2600);
            });
            k.dataset.v = v;
            k.setAttribute('aria-label', `${v + 1}-bo'lak`);
            const c = el('canvas');
            c.width = c.height = 240;
            c.getContext('2d').drawImage(im, sx + (v % N) * p, sy + Math.floor(v / N) * p, p, p, 0, 0, 240, 240);
            k.append(c, matn('i', '', v + 1));
            joy(k, i);
            t.append(k);
          }
        };
        if (bor(im)) boshla();
        else { im.onload = boshla; im.onerror = () => { im.onerror = null; im.src = '/img/tb-galaktika-1.webp'; }; if (im.complete && !im.naturalWidth) im.onerror(); }
      });
    },

    gildirak(b) {
      const S = d.oyin && d.oyin.sovgalar && d.oyin.sovgalar.length > 1 ? d.oyin.sovgalar : Cards.SOVGALAR;
      const n = S.length, TAU = Math.PI * 2, RANG = ['#c2185b', '#fff1e0', '#5b2a86', '#ffd98a'];
      const c = el('canvas', 'ox-gil'), g = c.getContext('2d');
      c.width = c.height = 900;
      const chiz = () => {
        g.setTransform(1, 0, 0, 1, 450, 450);
        g.clearRect(-450, -450, 900, 900);
        const zar = g.createLinearGradient(-400, -400, 400, 400);
        for (const [i, r] of ['#8a5a1c', '#ffe9ad', '#b9822f', '#fff3c9', '#9a6a24'].entries()) zar.addColorStop(i / 4, r);
        g.fillStyle = zar;
        g.beginPath(); g.arc(0, 0, 440, 0, TAU); g.fill();
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU - Math.PI / 2, e = a + TAU / n;
          g.fillStyle = RANG[n % 4 === 1 && i === n - 1 ? 2 : i % 4];
          const och = ['#fff1e0', '#ffd98a'].includes(g.fillStyle);
          g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 400, a, e); g.fill();
          g.strokeStyle = zar; g.lineWidth = 5; g.stroke();
          g.save();
          g.rotate((a + e) / 2);
          g.textAlign = 'right'; g.textBaseline = 'middle';
          g.fillStyle = och ? '#4a1338' : '#fff';
          let px = 40;
          do g.font = `600 ${px--}px Montserrat,sans-serif`; while (px > 16 && g.measureText(S[i]).width > 285);
          g.fillText(S[i], 378, 0, 290);
          g.restore();
        }
        for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; g.fillStyle = i % 2 ? '#fff' : '#ffef9f'; g.shadowColor = '#ffdf80'; g.shadowBlur = 14; g.beginPath(); g.arc(Math.cos(a) * 420, Math.sin(a) * 420, 7, 0, TAU); g.fill(); }
        g.shadowBlur = 0;
      };
      chiz();
      if (document.fonts) document.fonts.load('600 30px Montserrat').then(chiz, () => {});
      const q = el('div', 'ox-gilq');
      const oq = matn('i', 'ox-oq', ''), yur = matn('i', 'ox-yur', '♥');
      q.append(c, oq, yur);
      b.append(q);
      return qur(b, "G'ildirakni aylantirish 🎡", (ox, yakun) => {
        const eski = xotira.ol();
        const tugat = (i) => yakun({ soz: `Yutug'i: ${S[i]}`, katta: '🎁', izoh: `Senga chiqdi: ${S[i]}` });
        // Yutuq bitta: sahifa qayta ochilsa ham o'sha turadi
        const i = eski != null && S[eski] ? +eski : Math.floor(Math.random() * n);
        xotira.qoy(i);
        const burch = 360 * 6 + 360 - ((i + 0.5 + (Math.random() - 0.5) * 0.6) / n) * 360;
        const an = c.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${burch}deg)` }], { duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 300 : 6200, easing: 'cubic-bezier(.12,.7,.1,1)', fill: 'forwards' });
        oq.classList.add('yur');
        an.finished.then(() => { oq.classList.remove('yur'); ura(40); setTimeout(() => tugat(i), 1100); });
      });
    },

    ikkimiz(b) {
      const ism = [d.groom, d.from || "2-o'yinchi"];
      old(b, 'ik', matn('span', '', '💬'), matn('span', '', '🎯'));
      return qur(b, "Ikkimiz o'ynaymiz 👩‍❤️‍👨", (ox, yakun) => {
        const TUR = 10;
        const boshla = () => {
          const D = [aralash(SAVOL), aralash(ISH)], ball = [0, 0];
          let n = 0;
          const tablo = el('div', 'ox-tablo'), k = el('div', 'ox-varaq ox-savol');
          const T = ism.map((s) => { const x = el('div'); x.append(matn('span', '', s), matn('b', '', '0')); tablo.append(x); return x; });
          ox.replaceChildren(tablo, k);
          const tamom = () => {
            k.remove();
            ura(36);
            const teng = ball[0] === ball[1], g = ball[0] > ball[1] ? 0 : 1;
            yakun({ ball: n, soz: `${ism[0]} ${ball[0]} : ${ball[1]} ${ism[1]}`, katta: `${ball[0]} : ${ball[1]}`, yana: boshla, izoh: teng ? "Durang! Bir-biringizga juda mossiz ❤️" : `${ism[g]} oldinda! Yutqazgan choy damlaydi ☕` });
          };
          const navbat = () => {
            if (n === TUR) return tamom();
            const kim = n % 2;
            T.forEach((x, i) => x.classList.toggle('on', i === kim));
            const V = el('div', 'ox-ikki');
            const och = (x) => {
              const ber = (ok) => { if (ok) { T[kim].lastChild.textContent = ++ball[kim]; burst(['❤️', '💛'], innerWidth * (kim ? 0.75 : 0.25), 90, 9); } n++; navbat(); };
              const W = el('div', 'ox-ikki');
              W.append(tugma('ox-btn', x ? 'Bajardi ✅' : 'Javob berdi ✅', () => ber(true)), tugma('ox-btn oq', "O'tkazish", () => ber(false)));
              k.replaceChildren(matn('small', '', x ? 'Topshiriq 🎯' : 'Savol 💬'), matn('h3', '', D[x][n]), W);
              k.classList.add('och');
            };
            V.append(tugma('ox-tan', 'Savol 💬', () => och(0)), tugma('ox-tan b', 'Topshiriq 🎯', () => och(1)));
            k.classList.remove('och');
            k.replaceChildren(matn('small', '', `${n + 1}-navbat, jami ${TUR} ta`), matn('h3', '', `${ism[kim]}, tanla!`), V, tugma('ox-tamom', "O'yinni tugatish", tamom));
          };
          navbat();
        };
        boshla();
      });
    },
    };
  };
})(window);
