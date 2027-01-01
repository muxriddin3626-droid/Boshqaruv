// Ikki kishilik o'yinlarning umumiy qismi: yozishma va «Kim bilan o'ynaysiz?» oynasi. Ko'rinishi: tabrik-taxta.css
(function (root) {
  'use strict';
  const BEL = ['😘', '❤️', '😄', '🔥', '🙈', '👏'];
  root.Qobiq = ({ d, el, burst, demo, mine, kalit }) => {
    const matn = (tag, cls, s) => Object.assign(el(tag, cls), { textContent: s });
    const tugma = (cls, s, f) => Object.assign(matn('button', cls, s), { type: 'button', onclick: f });
    const kut = (ms) => new Promise((r) => setTimeout(r, ms));
    const OLUVCHI = d.groom, YUBORGAN = d.from || 'Yuborgan odam', RAQIB = mine ? OLUVCHI : YUBORGAN;

    // O'yin tagidagi yozishma. yubor(matn): xabarni jo'natadi; tepa: belgi uchib chiqadigan joy
    function yozishma({ tepa, ayt, yubor }) {
      const quti = el('section', 'tx-chat'), royxat = el('div', 'tx-xatlar');
      let oxXat = 0, ulandi = false, maydon;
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
          if (royxat.getBoundingClientRect().top > innerHeight - 60) ayt(`${RAQIB}: ${s.slice(0, 70)}`);
          if (document.hidden) document.title = '💬 Yangi xabar';
        }
      }
      function boshla() {
        oxXat = 0;
        ulandi = false;
        const f = el('form'), b = tugma('', '➤', null);
        maydon = Object.assign(el('input'), { maxLength: 300, placeholder: `${RAQIB}ga yozing…`, ariaLabel: 'Xabar', autocomplete: 'off', enterKeyHint: 'send' });
        b.type = 'submit';
        b.ariaLabel = 'Yuborish';
        f.append(maydon, b);
        f.onsubmit = async (e) => {
          e.preventDefault();
          const s = maydon.value.trim();
          if (!s || b.disabled) return;
          b.disabled = true;
          try { await yubor(s); if (maydon.value.trim() === s) maydon.value = ''; } catch (x) { ayt(x.status ? x.message : 'Internet uzildi, xabar ketmadi', 4000); }
          b.disabled = false;
        };
        const bels = el('div', 'tx-bel');
        bels.append(...BEL.map((e) => tugma('', e, (h) => {
          const q = h.currentTarget.getBoundingClientRect();
          burst([e], q.x + q.width / 2, q.y, 5);
          yubor(e).catch((x) => ayt(x.status ? x.message : 'Internet uzildi', 3000));
        })));
        quti.replaceChildren(royxat, bels, f);
        royxat.replaceChildren();
        if (d.text) pufak(0, d.text);
      }
      return { quti, xatlar, boshla, oxirgi: () => oxXat, soz: (s) => { const t = s || `${RAQIB}ga yozing…`; if (maydon && maydon.placeholder !== t) maydon.placeholder = t; } };
    }

    // darajalar: kompyuter tugmalari [yozuvi, rejim]
    function menyu(NOM, boshla, darajalar, yonIzoh = 'Ikkovingiz bitta telefonda') {
      const v = el('div', 'ox-varaq tx-menyu');
      const ich = (i, a, b) => { const w = el('span'); w.append(matn('b', '', a), matn('small', '', b)); return [matn('i', '', i), w]; };
      const qator = (x, f, yoq) => { const t = tugma('tx-tur', '', f); t.append(...x); t.disabled = !!yoq; return t; };
      const uz = demo ? "Namuna: uning o'rnida kompyuter" : d.tugagan ? '15 kun tugadi. Uzaytirilsa, davom etadi' : !d.active ? "To'lovdan keyin ochiladi" : mine && !kalit ? "Yaratish sahifangizdagi «O'yinga kirish» tugmasidan kiring" : "Har kim o'z telefonida, yozishib o'ynaysiz";
      const daraja = el('div', 'tx-dar'), kq = el('div', 'tx-tur');
      daraja.append(...darajalar.map(([s, r]) => tugma('', s, () => boshla(r))));
      kq.append(...ich('🤖', 'Kompyuter', 'Mashq'), daraja);
      v.append(matn('h3', '', NOM), matn('p', '', "Kim bilan o'ynaysiz?"),
        qator(ich('💞', `${demo ? 'Sevganingiz' : RAQIB} bilan, uzoqdan`, uz), () => boshla('uzoq'), !demo && (!d.active || (mine && !kalit))),
        qator(ich('👩‍❤️‍👨', 'Yonma-yon', yonIzoh), () => boshla('yon')), kq);
      return v;
    }
    return { matn, tugma, kut, BEL, OLUVCHI, YUBORGAN, RAQIB, yozishma, menyu };
  };
})(this);
