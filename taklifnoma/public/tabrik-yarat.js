// «Sevgi va tabriklar» sahifasini yaratish, to'lash va javobni ko'rish. Havolasi: /tabrik#slug.kalit
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const f = $('f');
  const E = f.elements;
  let [slug, key] = location.hash.slice(1).split('.');
  let theme = 'yulduz';
  let photo; // undefined: o'zgarmagan, null: olib tashlangan
  let shown = ''; // ko'rinib turgan surat
  async function api(method, path, body) {
    const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Edit-Key': key } : {}) }, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Xato yuz berdi. Qayta urinib ko'ring");
    return j;
  }
  const say = (t, ok) => { $('msg').textContent = t; $('msg').className = ok ? 'ok' : ''; };
  async function shrink(file, max) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return c.toDataURL('image/jpeg', 0.82);
  }
  // ---- Jonli ko'rinish ----
  const now = () => ({ groom: E.groom.value.trim(), from: E.from.value.trim(), text: E.text.value.trim(), photo: shown, oyin: oyin[theme] });
  let t = 0;
  function live() {
    clearTimeout(t);
    t = setTimeout(() => {
      window.maktub = now();
      $('live').src = `/tabrik/namuna?dizayn=${theme}&auto&v=${Date.now()}`;
    }, 350);
  }
  // To'liq ko'rinish shu brauzerning o'zida ochiladi, serverga hech narsa yuborilmaydi
  $('liveLink').addEventListener('click', () => {
    for (const x of [now(), { ...now(), photo: '' }]) try { localStorage.setItem('maktub', JSON.stringify(x)); break; } catch {}
  });
  // ---- O'yin mazmuni: «Meni bilasanmi?» savollari yoki g'ildirak sovg'alari ----
  const oyin = { bilasan: { savollar: structuredClone(Cards.SAVOLLAR) }, gildirak: { sovgalar: [...Cards.SOVGALAR] } };
  const yangi = (tag, o, ...ich) => { const x = Object.assign(document.createElement(tag), o); x.append(...ich); return x; };
  function oyinForma() {
    const o = oyin[theme];
    $('oyBox').hidden = !o;
    const taxta = Cards.CARDS[theme].tur === 'taxta';
    $('mazmun').textContent = taxta ? "O'yin" : 'Maktub';
    $('matnLab').textContent = taxta ? "Birinchi xabaringiz (o'yin tagidagi yozishmada turadi)" : Cards.CARDS[theme].tur === 'oyin' ? "O'yindan keyin ochiladigan xat" : 'Matn';
    $('phLab').textContent = taxta ? 'Suratingiz (ixtiyoriy): ismingiz yonida turadi' : theme === 'sirli' ? "Surat: o'yinda shu surat yig'iladi" : theme === 'juftini' ? "Surat (ixtiyoriy): kartalardan biri shu bo'ladi" : 'Surat (ixtiyoriy)';
    if (!o) return;
    const qayta = () => { oyinForma(); live(); };
    const maydon = (v, max, ph, f, tag = 'input') => yangi(tag, { ...(tag === 'input' ? {} : { rows: 2 }), value: v, maxLength: max, placeholder: ph, ariaLabel: ph, oninput: (e) => { f(e.target.value); live(); } });
    const ochir = (nom, f) => yangi('button', { type: 'button', className: 'oyx', textContent: '×', ariaLabel: nom, onclick: () => { f(); qayta(); } });
    if (o.savollar) {
      $('oyH').textContent = 'Savollaringiz';
      $('oyIzoh').textContent = "O'zingizga moslab o'zgartiring. To'g'ri javobning yonidagi doirachani belgilang.";
      $('oyQosh').textContent = "+ Savol qo'shish";
      $('oyQosh').hidden = o.savollar.length >= 8;
      $('oyQosh').onclick = () => { o.savollar.push({ s: '', v: ['', ''], t: 0 }); qayta(); $('oyin').lastChild.querySelector('textarea,input').focus(); };
      $('oyin').replaceChildren(...o.savollar.map((q, i) => {
        const bosh = yangi('div', { className: 'oyq' }, maydon(q.s, 120, `${i + 1}-savol`, (v) => (q.s = v), 'textarea'));
        if (o.savollar.length > 1) bosh.append(ochir("Savolni o'chirish", () => o.savollar.splice(i, 1)));
        const box = yangi('div', { className: 'oys' }, bosh);
        q.v.forEach((x, j) => {
          const r = yangi('input', { type: 'radio', name: `togri${i}`, checked: q.t === j, ariaLabel: `${j + 1}-javob to'g'ri`, onchange: () => { q.t = j; live(); } });
          const qator = yangi('div', { className: 'oyv' }, r, maydon(x, 50, `${j + 1}-javob`, (v) => (q.v[j] = v)));
          if (q.v.length > 2) qator.append(ochir("Javobni o'chirish", () => { q.v.splice(j, 1); q.t = q.t === j ? 0 : q.t - (q.t > j); }));
          box.append(qator);
        });
        if (q.v.length < 4) box.append(yangi('button', { type: 'button', className: 'oyj', textContent: "+ javob", onclick: () => { q.v.push(''); qayta(); } }));
        return box;
      }));
    } else {
      $('oyH').textContent = "G'ildirakdagi sovg'alar";
      $('oyIzoh').textContent = "2 tadan 8 tagacha. Faqat bajara oladiganingizni yozing, unga bittasi chiqadi.";
      $('oyQosh').textContent = "+ Sovg'a qo'shish";
      $('oyQosh').hidden = o.sovgalar.length >= 8;
      $('oyQosh').onclick = () => { o.sovgalar.push(''); qayta(); $('oyin').lastChild.querySelector('textarea,input').focus(); };
      $('oyin').replaceChildren(...o.sovgalar.map((x, i) => {
        const q = yangi('div', { className: 'oyq' }, maydon(x, 28, `${i + 1}-sovg'a`, (v) => (o.sovgalar[i] = v)));
        if (o.sovgalar.length > 2) q.append(ochir("Sovg'ani o'chirish", () => o.sovgalar.splice(i, 1)));
        return q;
      }));
    }
  }
  function setTheme(id) {
    const c = Cards.CARDS[id];
    const list = Cards.matnlar(id);
    const all = Object.values(Cards.TURLAR).flatMap((x) => x.matn);
    theme = id;
    oyinForma();
    f.querySelector(`[name=theme][value="${id}"]`).checked = true;
    $('liveName').textContent = c.name;
    $('liveIzoh').textContent = `${Cards.tur(id).name}. ${c.izoh}.`;
    $('liveLink').href = `/tabrik/namuna?dizayn=${id}&ozim`;
    if (!E.text.value.trim() || all.includes(E.text.value)) E.text.value = list[0]; // o'zi yozgan matnga tegilmaydi
    $('tayyor').replaceChildren(...list.map((m, i) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: `${i + 1}-matn` });
      b.onclick = () => {
        if (E.text.value.trim() && !all.includes(E.text.value) && !confirm("Yozganingiz o'rniga tayyor matn qo'yilsinmi?")) return;
        E.text.value = m;
        mark();
        live();
      };
      return b;
    }));
    mark();
    live();
  }
  const mark = () => [...$('tayyor').children].forEach((b, i) => b.setAttribute('aria-pressed', E.text.value === Cards.matnlar(theme)[i]));
  for (const [id, c] of Object.entries(Cards.CARDS)) {
    const l = document.createElement('label');
    const i = Object.assign(document.createElement('input'), { type: 'radio', name: 'theme', value: id });
    i.onchange = () => { setTheme(id); $('dizayn').scrollIntoView({ behavior: 'smooth' }); openList(false); };
    l.append(i, Object.assign(new Image(), { src: `/img/thumb-tb-${id}.webp`, alt: '', loading: 'lazy' }), c.name);
    $('themes').append(l);
  }
  const openList = (on) => { $('themes').hidden = !on; $('more').setAttribute('aria-expanded', on); };
  $('more').onclick = () => openList($('themes').hidden);
  $('music').append(new Option('Dizaynga mosi', 'auto'), new Option('Musiqasiz', 'none'), ...Object.entries(TUNES).map(([k, v]) => new Option(v, k)));
  for (const n of ['groom', 'from', 'text']) E[n].addEventListener('input', () => { mark(); live(); });
  const showPhoto = (src) => {
    shown = src || '';
    $('phBox').hidden = !src;
    if (src) $('phImg').src = src;
    live();
  };
  $('photo').onchange = async () => {
    const file = $('photo').files[0];
    if (!file) return;
    try { photo = await shrink(file, 1100); showPhoto(photo); say(''); } catch { say("Bu suratni ochib bo'lmadi. JPG yoki PNG tanlang"); }
  };
  $('phDel').onclick = () => { photo = null; $('photo').value = ''; showPhoto(''); };

  // ---- Ikki kishilik o'yinlar: egasi o'z tomonidan shu yerdan kiradi ----
  let faol = false;
  async function oyinga() {
    const c = Cards.CARDS[saqlangan] || {};
    $('oyinga').hidden = c.tur !== 'taxta' || !faol;
    if ($('oyinga').hidden) return;
    $('oyKir').href = `/t/${slug}#korish.${key}`;
    const g = await api('GET', `/t/${slug}/oyin?kuzat&n=99999`);
    const xat = g.xatlar.filter((x) => x[1] === 1).at(-1);
    const ism = E.groom.value.trim(), oxir = g.taslim !== null || g.tugadi;
    const meniki = g.navbat === 0;
    $('oyHolat').textContent = `${g.bor ? `${ism} hozir o'yinda. ` : ''}${oxir ? "O'yin tugagan, yana boshlashingiz mumkin." : !(g.n ?? g.y.length) ? (meniki ? 'Yangi o\'yin: birinchi siz boshlaysiz.' : `Birinchi bo'lib ${ism} boshlaydi. Havolani yuboring va shu yerdan kiring.`) : meniki ? 'Navbat sizda!' : `Navbat ${ism}da.`}${xat ? ` Oxirgi xabari: «${xat[2].slice(0, 80)}»` : ''}`;
  }
  let saqlangan = '';
  setInterval(() => { if (!$('oyinga').hidden && !document.hidden) oyinga().catch(() => {}); }, 10_000);

  // ---- To'lov, havola va javob ----
  async function order() {
    const o = await api('GET', `/t/${slug}/order`);
    const sum = `${String(o.price).replace(/\B(?=(\d{3})+$)/g, '\u00a0')} so'm`;
    $('pay').hidden = !o.price;
    $('pubBox').hidden = !o.active;
    $('ulash').hidden = !o.active || !navigator.share;
    $('lOpen').href = `/t/${slug}#korish.${key}`; // egasi ochsa, "o'qildi" deb yozilmaydi
    $('payForm').hidden = ((o.status === 'paid' || o.status === 'pending') && !o.tugagan) || !o.card;
    faol = o.active;
    Contact.show($('payHelp'), o.contact);
    const [h, x] = {
      paid: ['Maktub faol', "To'lov tasdiqlangan. Havolani yaqiningizga yuborishingiz mumkin."],
      pending: ['Maktub tayyor!', "Chek qabul qilindi. Pastdagi havolani yaqiningizga yuboring. To'lovni keyin tekshiramiz: pul tushmagan bo'lsa, sahifa to'xtatiladi."],
      review: ['Chek tekshirilmoqda', "Oldingi to'lov tasdiqlanmagani uchun bu chekni avval o'zimiz ko'ramiz. Tasdiqlangach, havola ochiladi."],
      rejected: ["Maktub to'xtatildi", "To'lov tushmagan. Pul o'tkazib, chekni qayta yuklang."],
      draft: [`Havolani olish: ${sum}`, o.card ? `Avval maktubni ko'rib chiqing. Ma'qul bo'lsa, shu kartaga ${sum} o'tkazing va skrinshotini yuklang. Havola shu zahoti chiqadi.` : "To'lov kartasi hali qo'yilmagan. Birozdan keyin kiring."],
    }[o.status];
    const kunlik = o.kun ? ` ${o.kun} kun ochiq turadi.` : '', bor = o.active && o.muddat ? ` ${new Date(o.muddat).toLocaleDateString('ru-RU')} gacha ochiq.` : '';
    const [h2, x2] = o.tugagan && ['paid', 'pending'].includes(o.status) ? ["O'yin muddati tugadi", `Yana ${o.kun} kun o'ynash uchun shu kartaga ${sum} o'tkazing va chekni yuklang. O'yin va yozishmalar saqlangan, qolgan joyidan davom etasiz.`]
      : [o.kun ? h.replace('Maktub', "O'yin") : h, (o.kun ? x.replace('maktubni', "o'yinni") : x) + (o.status === 'draft' ? kunlik : bor)];
    $('payHead').textContent = h2;
    $('payText').textContent = x2;
    $('payCard').textContent = o.card;
    $('payHolder').textContent = o.holder;
  }
  $('payForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = $('payForm').querySelector('button');
    b.disabled = true;
    $('payMsg').textContent = '';
    try {
      const receipt = await shrink($('payFile').files[0], 1400).catch(() => { throw new Error("Chek suratini ochib bo'lmadi. JPG yoki PNG tanlang"); });
      await api('POST', `/t/${slug}/order`, { contact: $('payContact').value, receipt });
      await order();
      oyinga().catch(() => {});
      scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) { $('payMsg').textContent = err.message; }
    b.disabled = false;
  });
  async function answers() {
    const rs = await api('GET', `/t/${slug}/rsvp`);
    $('rsvps').replaceChildren(...rs.map((r) => {
      const row = Object.assign(document.createElement('div'), { className: 'row' });
      const x = document.createElement('div');
      x.append(r.prefs.length ? `💌 ${r.prefs.join(' · ')}` : '👀 Maktub ochildi', Object.assign(document.createElement('small'), { textContent: new Date(r.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) }));
      row.append(x);
      return row;
    }));
    if (!rs.length) $('rsvps').textContent = 'Hali ochilmagan. Ochilganda va javob berilganda shu yerda chiqadi.';
    $('answers').hidden = false;
  }
  $('yangila').onclick = () => Promise.all([answers(), oyinga()]).catch((e) => say(e.message));
  function editMode() {
    try { localStorage.setItem(`egasi:${slug}`, 1); } catch {}
    $('lPub').value = `${location.origin}/t/${slug}`;
    $('lEdit').value = `${location.origin}/tabrik#${slug}.${key}`;
    $('links').hidden = false;
    $('head').textContent = 'Maktubingiz';
    $('sub').textContent = "O'zgartirib, saqlashingiz mumkin. Havola o'zgarmaydi.";
    $('save').textContent = 'Saqlash';
    $('pwBox').hidden = true;
  }
  $('ulash').onclick = () => navigator.share({ text: `${E.groom.value.trim()}, senga atalgan 💌`.replace('senga', Cards.CARDS[theme].tur === 'tabrik' ? 'sizga' : 'senga'), url: $('lPub').value }).catch(() => {});
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const i = $(b.dataset.copy);
    i.select();
    try {
      await navigator.clipboard.writeText(i.value);
      b.textContent = 'Nusxalandi';
      setTimeout(() => (b.textContent = 'Nusxalash'), 1800);
    } catch {}
  }));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    say('');
    $('save').disabled = true;
    try {
      const b = { kind: 'tabrik', theme, groom: E.groom.value, from: E.from.value, text: E.text.value, music: E.music.value, ...(oyin[theme] ? { oyin: oyin[theme] } : {}), password: E.password.value, ...(photo !== undefined ? { photo } : {}) };
      if (key) {
        await api('PUT', `/t/${slug}`, b);
        saqlangan = theme;
        oyinga().catch(() => {});
        say('Saqlandi', true);
      } else {
        ({ slug, key } = await api('POST', '/t', b));
        history.replaceState(null, '', `#${slug}.${key}`);
        editMode();
        saqlangan = theme;
        await Promise.all([order(), answers()]).then(oyinga).catch((err) => say(err.message));
        scrollTo({ top: 0, behavior: 'smooth' });
      }
      photo = undefined;
    } catch (err) { say(err.message); }
    $('save').disabled = false;
  });
  addEventListener('hashchange', () => location.reload());
  (async () => {
    if (!key) {
      const pick = new URLSearchParams(location.search).get('dizayn');
      const ok = Cards.has(pick);
      setTheme(ok ? pick : 'yulduz');
      openList(!ok);
      document.body.classList.toggle('tanlangan', ok);
      $('pwBox').hidden = !(await api('GET', '/config').catch(() => ({}))).password;
      return;
    }
    try {
      const rs = Promise.all([order(), answers()]); // kalitni ham tekshiradi
      const d = await api('GET', `/t/${slug}`);
      await rs;
      if (d.kind !== 'tabrik') throw new Error('Maktub topilmadi');
      for (const n of ['groom', 'from', 'text', 'music']) E[n].value = d[n] || '';
      if (d.oyin) oyin[d.theme] = d.oyin;
      setTheme(d.theme);
      showPhoto(d.photo);
      editMode();
      saqlangan = d.theme;
      oyinga().catch(() => {});
      Fikr(api, slug).catch(() => {});
    } catch (e) {
      f.hidden = true;
      $('sub').textContent = e.message;
    }
  })();
})();
