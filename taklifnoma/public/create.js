(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const f = $('f');
  // Tahrirlash havolasi: /yangi#slug.kalit (kalit "#" dan keyin, shuning uchun serverga va loglarga tushmaydi)
  let [slug, key] = location.hash.slice(1).split('.');
  let photo; // undefined: o'zgarmagan, null: olib tashlangan
  let raw = ''; // tanlangan surat, orqa foni bilan
  let saved = null; // serverdagi surat: { url, cut }
  let job = Promise.resolve(); // orqa fonni olish; saqlash shuni kutadi
  let turn = 0;
  const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);

  async function api(method, path, body) {
    const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Edit-Key': key } : {}) }, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Xato yuz berdi. Qayta urinib ko'ring");
    return j;
  }
  const say = (t, ok) => {
    $('msg').textContent = t;
    $('msg').className = ok ? 'ok' : '';
  };
  const showPhoto = (src) => {
    $('phBox').hidden = !src;
    if (src) $('phImg').src = src;
  };

  async function shrink(file) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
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
  // Mijozning o'zi dizayn ichida turadi: orqa fon shu yerda, brauzerda olinadi. Natija yuqoridagi jonli ko'rinishda chiqadi
  let done = {}; // oxirgi natija: { raw, url }
  function place() {
    const me = ++turn;
    const id = f.elements.theme.value;
    const show = (src, photoCut) => {
      window.mySurat = src ? { photo: src, photoCut } : null; // jonli ko'rinish (iframe) shundan oladi
      showPhoto(src);
      showLive(id);
    };
    job = (async () => {
      const fits = !!THEMES[id].cut;
      const note = (t) => me === turn && ($('cutMsg').textContent = t);
      $('cutBox').hidden = !fits || !raw;
      note('');
      if (!raw) {
        if (photo === null || !saved) return show('');
        if (saved.cut && !fits) note("Bu dizayn uchun suratni qaytadan tanlang: saqlangan suratning orqa foni olib tashlangan.");
        return show(saved.url, saved.cut);
      }
      photo = raw;
      if (!fits || !$('cutOn').checked) return show(raw, false);
      if (done.raw !== raw) {
        show(raw, false);
        note("Orqa fon olib tashlanmoqda. Birinchi marta bir daqiqacha vaqt olishi mumkin...");
        try {
          const src = raw;
          const url = await Cut.cut(src);
          if (url) done = { raw: src, url };
          if (me !== turn) return;
          if (!url) return note("Suratda odam aniq topilmadi, surat o'z foni bilan qo'yildi. Bo'y-basti ko'ringan, yorug' surat tanlab ko'ring.");
        } catch {
          return note("Orqa fonni olib bo'lmadi, surat o'z foni bilan qo'yildi. Internetni tekshirib, suratni qayta tanlang.");
        }
      }
      photo = done.url;
      show(photo, true);
      note("Tayyor: yuqoridagi ko'rinishni bosib ko'ring. Yoqmasa, boshqa surat tanlang: bo'y-basti ko'ringan, yorug' surat eng yaxshi chiqadi.");
    })();
    return job;
  }
  $('cutOn').addEventListener('change', place);

  // Dizaynlar ro'yxati uzun: tanlangach yig'iladi, shunda ma'lumot kiritish joyi darrov ko'rinadi
  function openList(on) {
    $('themes').hidden = !on;
    $('more').textContent = on ? "Ro'yxatni yopish" : 'Boshqa dizayn';
    $('more').setAttribute('aria-expanded', on);
  }
  $('more').addEventListener('click', () => openList($('themes').hidden));

  for (const [id, t] of Object.entries(THEMES)) {
    const l = document.createElement('label');
    const r = Object.assign(document.createElement('input'), { type: 'radio', name: 'theme', value: id, checked: id === 'bordo' });
    r.addEventListener('change', () => setTheme(id));
    l.append(r, Object.assign(new Image(), { loading: 'lazy', src: `/img/thumb-${id}.webp`, alt: '' }), t.name);
    l.addEventListener('click', (e) => { // rasm bosilganda yopiladi; klaviatura bilan yurganda ochiq qoladi
      if (e.target === r) return;
      setTimeout(() => {
        openList(false);
        $('dizayn').scrollIntoView();
      });
    });
    l.dataset.event = Events.id(id);
    $('themes').append(l);
  }
  for (const [id, e] of Object.entries(Events.EVENTS)) $('event').append(new Option(e.name, id));
  $('event').addEventListener('change', () => { // tadbir almashsa, shu tadbirning birinchi dizayni tanlanadi va ro'yxat ochiladi
    setTheme(Object.keys(THEMES).find((t) => Events.id(t) === $('event').value));
    openList(true);
  });
  // ---- Musiqa ----
  let song = null; // tanlangan mp3: { bytes, list }
  let hasMusic = false; // serverda avval yuklangani bor
  const player = new Audio();
  let playBtn = null;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function stopTune() {
    player.pause();
    if (playBtn) {
      playBtn.classList.remove('on');
      playBtn.textContent = playBtn.dataset.label;
    }
    playBtn = null;
  }
  function toggle(btn, src) {
    const same = playBtn === btn;
    stopTune();
    if (same) return;
    playBtn = btn;
    btn.dataset.label = btn.textContent;
    btn.textContent = "To'xtatish";
    btn.classList.add('on');
    player.src = src;
    player.play().catch(() => playBtn === btn && stopTune());
  }
  player.addEventListener('ended', stopTune);
  const piece = () => MP3.cut(song.bytes, song.list, +$('ownStart').value, MP3.MAX_SEC, MP3.MAX_BYTES);
  for (const [id, name] of [['auto', ''], ...Object.entries(TUNES), ['own', "O'z qo'shig'im"], ['none', 'Musiqasiz']]) {
    const row = document.createElement('div');
    const l = document.createElement('label');
    const r = Object.assign(document.createElement('input'), { type: 'radio', name: 'music', value: id, checked: id === 'auto' });
    r.addEventListener('change', showMusic);
    const t = document.createElement('span');
    t.textContent = name;
    if (id === 'auto') t.id = 'autoTune';
    l.append(r, t);
    row.className = 'tune';
    row.append(l);
    if (id !== 'own' && id !== 'none') {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Tinglash' });
      b.setAttribute('aria-label', `${name || 'Dizaynga mos kuy'}: tinglash`);
      b.onclick = () => toggle(b, `/music/${id === 'auto' ? THEMES[f.elements.theme.value].music : id}.mp3`);
      row.append(b);
    }
    $('tunes').append(row);
  }
  function showMusic() {
    stopTune();
    $('autoTune').textContent = `Dizaynga mosi: ${TUNES[THEMES[f.elements.theme.value].music]}`;
    $('own').hidden = f.elements.music.value !== 'own';
    $('ownNow').hidden = !hasMusic || !!song;
    $('ownCut').hidden = !song;
    if (!song) return;
    const p = piece();
    $('ownAt').textContent = mmss(+$('ownStart').value);
    $('ownLen').textContent = `Taklifnomada ${mmss(p.sec)} davomida chalinadi, keyin boshidan takrorlanadi.`;
  }
  $('ownFile').addEventListener('change', async () => {
    const file = $('ownFile').files[0];
    song = null;
    say('');
    if (file) {
      const bytes = file.size < 40e6 ? new Uint8Array(await file.arrayBuffer()) : null;
      const list = bytes && MP3.frames(bytes);
      if (list) {
        song = { bytes, list };
        $('ownStart').max = Math.max(0, Math.floor(MP3.length(list) - 15));
        $('ownStart').value = 0;
      } else {
        $('ownFile').value = '';
        say("Bu fayl mp3 emas yoki juda katta. mp3 qo'shiq tanlang");
      }
    }
    showMusic();
  });
  $('ownStart').addEventListener('input', showMusic);
  $('ownPlay').addEventListener('click', () => toggle($('ownPlay'), URL.createObjectURL(new Blob([piece().bytes], { type: 'audio/mpeg' }))));
  async function uploadSong() {
    if (!song || f.elements.music.value !== 'own') return;
    const r = await fetch(`/api/t/${slug}/music`, { method: 'PUT', headers: { 'X-Edit-Key': key, 'X-Music-Rights': '1', 'Content-Type': 'audio/mpeg' }, body: piece().bytes });
    if (!r.ok) throw new Error(`Taklifnoma saqlandi, lekin qo'shiq yuklanmadi: ${(await r.json().catch(() => ({}))).error || 'aloqa uzildi'}`);
    hasMusic = true;
    song = null;
    $('ownFile').value = '';
    $('ownRights').checked = false;
    showMusic();
  }

  function showLive(id) {
    $('live').src = `/t/namuna?dizayn=${id}&auto`;
    $('liveName').textContent = THEMES[id].name;
    $('liveLink').href = `/t/namuna?dizayn=${id}&ozim`; // ozim: «Shu dizaynni tanlash» tugmasi chiqmaydi
  }
  // Tadbir turiga qarab maydonlar va tayyor matnlar almashadi; foydalanuvchi yozganiga tegilmaydi
  const planText = (e) => e.schedule.map((r) => `${r.time} ${r.text}`).join('\n');
  function setEvent(theme, keep) {
    const id = Events.id(theme), e = Events.EVENTS[id], all = Object.values(Events.EVENTS), two = id === 'nikoh', el = f.elements;
    $('event').value = id;
    document.querySelectorAll('#themes label').forEach((l) => (l.hidden = l.dataset.event !== id));
    $('brideBox').hidden = !two;
    el.bride.required = two;
    el.bride.disabled = !two;
    $('ageBox').hidden = el.age.disabled = two || !!e.noAge;
    $('who').classList.toggle('two', two);
    $('whoHead').textContent = two ? 'Kelin-kuyov' : e.name;
    $('whoLab').textContent = two ? 'Kuyov ismi' : e.who;
    $('placeLab').textContent = e.place;
    if (keep) return;
    const swap = (n, get) => all.some((x) => get(x) === el[n].value.trim()) && (el[n].value = get(e));
    swap('welcome', (x) => x.welcome);
    swap('schedule', planText);
    swap('time', (x) => x.time || '18:00');
  }
  // Dizayn tanlanganda dress-kod ham moslashadi, lekin foydalanuvchi yozgan matnga tegilmaydi
  function setTheme(id) {
    f.elements.theme.value = id;
    setEvent(id);
    place();
    showMusic();
    $('verseBox').hidden = !THEMES[id].kino;
    const dress = f.elements.dress;
    if (dress.value && !Object.values(THEMES).some((t) => t.dress === dress.value)) return;
    dress.value = THEMES[id].dress;
    THEMES[id].colors.forEach((c, i) => ($('cols').children[i].value = c));
  }

  async function order() {
    const o = await api('GET', `/t/${slug}/order`);
    $('pay').hidden = !o.price;
    $('tgBox').hidden = !o.bot;
    if (o.bot) $('lTg').href = o.bot;
    $('pubBox').hidden = $('langNote').hidden = !o.active;
    // To'lanmagan taklifnomani faqat egasi ko'radi: kalit "#" dan keyin yuboriladi, sahifa uni manzildan olib tashlaydi
    $('lOpen').href = `/t/${slug}${o.active ? '' : `#korish.${key}`}`;
    $('lOpen').textContent = o.active ? 'Taklifnomani ochish' : "Ko'rib chiqish";
    $('payForm').hidden = o.status === 'paid' || o.status === 'pending' || !o.card;
    Contact.show($('payHelp'), o.contact);
    const sum = `${String(o.price).replace(/\B(?=(\d{3})+$)/g, ' ')} so'm`;
    const [h, t] = {
      paid: ['Taklifnoma faol', "To'lov tasdiqlangan. Havolani mehmonlarga yuborishingiz mumkin."],
      pending: ['Taklifnoma tayyor!', "Chek qabul qilindi. Pastdagi havolani mehmonlarga yuborishingiz mumkin. To'lovni keyin tekshiramiz: pul tushmagan bo'lsa, taklifnoma to'xtatiladi."],
      review: ['Chek tekshirilmoqda', "Oldingi to'lov tasdiqlanmagani uchun bu chekni avval o'zimiz ko'ramiz. Tasdiqlangach, havola ochiladi."],
      rejected: ["Taklifnoma to'xtatildi", "To'lov tushmagan. Pul o'tkazib, chekni qayta yuklang."],
      draft: [`Havolani olish: ${sum}`, o.card ? `Avval taklifnomani ko'rib chiqing. Ma'qul bo'lsa, shu kartaga ${sum} o'tkazing va skrinshotini yuklang. Havola shu zahoti chiqadi.` : "To'lov kartasi hali qo'yilmagan. Birozdan keyin kiring."],
    }[o.status];
    $('payHead').textContent = h;
    $('payText').textContent = t;
    $('payCard').textContent = o.card;
    $('payHolder').textContent = o.holder;
  }
  $('payForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = $('payForm').querySelector('button');
    b.disabled = true;
    $('payMsg').textContent = '';
    try {
      const receipt = await shrink($('payFile').files[0]).catch(() => {
        throw new Error("Chek suratini ochib bo'lmadi. JPG yoki PNG tanlang");
      });
      await api('POST', `/t/${slug}/order`, { contact: $('payContact').value, receipt });
      await order();
      scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      $('payMsg').textContent = err.message;
    }
    b.disabled = false;
  });

  $('photo').addEventListener('change', async () => {
    const file = $('photo').files[0];
    if (!file) return;
    try {
      raw = await shrink(file);
      say('');
      place();
    } catch {
      say("Bu suratni ochib bo'lmadi. JPG yoki PNG tanlang");
    }
  });
  $('phDel').addEventListener('click', () => {
    photo = null;
    raw = '';
    $('photo').value = '';
    place();
  });

  function collect() {
    const d = Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string'));
    const bad = [];
    d.schedule = lines(d.schedule).map((l) => {
      const m = /^(\d{1,2})[:.](\d\d)\s*[-–—]?\s*(.+)$/.exec(l);
      if (!m || +m[1] > 23 || +m[2] > 59) bad.push(l);
      return m && { time: `${m[1].padStart(2, '0')}:${m[2]}`, text: m[3] };
    });
    if (bad.length) throw new Error(`Kun tartibidagi qator noto'g'ri: "${bad[0]}". Masalan: 18:00 Mehmonlarni kutib olish`);
    if (d.music === 'own') {
      if (!song && !hasMusic) throw new Error("Qo'shiq faylini tanlang yoki tayyor kuylardan birini belgilang");
      if (song && !$('ownRights').checked) throw new Error("Qo'shiqdan foydalanish huquqi borligini belgilang");
    }
    d.prefs = lines(d.prefs);
    d.verse = f.elements.verse.checked;
    d.colors = [...$('cols').children].map((c) => c.value);
    if (photo !== undefined) d.photo = photo;
    return d;
  }
  function fill(d) {
    f.elements.theme.value = d.theme;
    setEvent(d.theme, true);
    $('verseBox').hidden = !THEMES[d.theme].kino;
    f.elements.verse.checked = d.verse !== false;
    hasMusic = d.hasMusic;
    f.elements.music.value = d.music === 'own' && !hasMusic ? 'auto' : d.music;
    showMusic();
    for (const n of ['groom', 'bride', 'age', 'title', 'welcome', 'date', 'time', 'venue', 'address', 'mapUrl', 'dress', 'rsvpBy', 'prefQ', 'card', 'cardOwner']) f.elements[n].value = d[n] || '';
    f.elements.schedule.value = d.schedule.map((r) => `${r.time} ${r.text}`).join('\n');
    f.elements.prefs.value = d.prefs.join('\n');
    d.colors.forEach((c, i) => $('cols').children[i] && ($('cols').children[i].value = c));
    saved = d.photo ? { url: d.photo, cut: d.photoCut } : null;
    place();
  }

  function row(title, sub, del) {
    const r = document.createElement('div');
    r.className = 'row';
    const t = document.createElement('div');
    const s = document.createElement('small');
    const b = document.createElement('button');
    t.append(title, s);
    s.textContent = sub;
    b.type = 'button';
    b.textContent = "O'chirish";
    b.onclick = async () => {
      if (!confirm(`"${title}" yozuvi o'chirilsinmi?`)) return;
      try {
        await api('DELETE', `/t/${slug}/${del}`);
        await answers();
      } catch (e) {
        alert(e.message);
      }
    };
    r.append(t, b);
    return r;
  }
  async function answers() {
    const [rs, ws] = await Promise.all([api('GET', `/t/${slug}/rsvp`), api('GET', `/t/${slug}/wishes`)]);
    const yes = rs.filter((r) => r.attend).length;
    const total = rs.reduce((n, r) => n + (r.attend ? r.guests : 0), 0);
    $('stat').replaceChildren(...(rs.length ? [[total, 'Jami mehmon'], [yes, 'Keladi'], [rs.length - yes, 'Kela olmaydi']] : []).map(([n, t]) => {
      const s = document.createElement('span');
      s.append(Object.assign(document.createElement('b'), { textContent: n }), t);
      return s;
    }));
    if (!rs.length) $('stat').textContent = "Hozircha javob yo'q";
    $('rsvps').replaceChildren(...rs.map((r) => row(r.name, [r.attend ? `Keladi, ${r.guests} kishi` : 'Kela olmaydi', r.phone, r.prefs.join(', ')].filter(Boolean).join(' · '), `rsvp/${r.id}`)));
    $('wishes').replaceChildren(...ws.map((w) => row(w.name, w.text, `wishes/${w.id}`)));
    if (!ws.length) $('wishes').textContent = "Hozircha tilak yo'q";
    $('answers').hidden = false;
  }
  function editMode() {
    $('lPub').value = `${location.origin}/t/${slug}`;
    $('lEdit').value = `${location.origin}/yangi#${slug}.${key}`;
    $('links').hidden = false;
    $('head').textContent = 'Taklifnomangiz';
    $('sub').textContent = "O'zgartirib, saqlashingiz mumkin. Havola o'zgarmaydi.";
    $('save').textContent = 'Saqlash';
    $('pwBox').hidden = true;
  }

  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const i = $(b.dataset.copy);
    i.select();
    try {
      await navigator.clipboard.writeText(i.value);
      b.textContent = 'Nusxalandi';
      setTimeout(() => (b.textContent = 'Nusxalash'), 1800);
    } catch {}
  }));

  f.addEventListener('invalid', (e) => { const q = e.target.closest('details'); if (q) q.open = true; }, true); // yig'iq qismdagi xato ko'rinsin
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    say('');
    $('save').disabled = true;
    try {
      say('Surat tayyorlanmoqda...', true);
      await job.catch(() => {});
      say('');
      const d = collect();
      if (key) {
        await api('PUT', `/t/${slug}`, d);
        photo = undefined;
        await uploadSong();
        say('Saqlandi', true);
      } else {
        ({ slug, key } = await api('POST', '/t', d));
        history.replaceState(null, '', `#${slug}.${key}`);
        editMode();
        photo = undefined;
        await Promise.all([answers(), order()]).catch((err) => say(err.message));
        await uploadSong();
        scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      say(err.message);
    }
    $('save').disabled = false;
  });
  addEventListener('hashchange', () => location.reload());

  (async () => {
    if (!key) {
      const t = new URLSearchParams(location.search).get('dizayn');
      const picked = Object.hasOwn(THEMES, t || '');
      setTheme(picked ? t : 'bordo');
      openList(!picked);
      document.body.classList.toggle('tanlangan', picked);
      $('pwBox').hidden = !(await api('GET', '/config').catch(() => ({}))).password;
      return;
    }
    try {
      const rs = Promise.all([answers(), order()]); // kalitni ham tekshiradi
      const d = await api('GET', `/t/${slug}`);
      await rs;
      fill(d);
      editMode();
      Fikr(api, slug).catch(() => {});
    } catch (e) {
      f.hidden = true;
      $('sub').textContent = e.message;
    }
  })();
})();
