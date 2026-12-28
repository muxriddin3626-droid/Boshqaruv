(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const f = $('f');
  // Tahrirlash havolasi: /yangi#slug.kalit (kalit "#" dan keyin, shuning uchun serverga va loglarga tushmaydi)
  let [slug, key] = location.hash.slice(1).split('.');
  let photo; // undefined: o'zgarmagan, null: olib tashlangan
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
  for (const [id, t] of Object.entries(THEMES)) {
    const l = document.createElement('label');
    const r = Object.assign(document.createElement('input'), { type: 'radio', name: 'theme', value: id, checked: id === 'bordo' });
    r.addEventListener('change', () => setTheme(id));
    l.append(r, Object.assign(new Image(), { src: `/img/thumb-${id}.webp`, alt: '' }), t.name);
    $('themes').append(l);
  }
  function showLive(id) {
    $('live').src = `/t/namuna?dizayn=${id}&auto`;
    $('liveName').textContent = THEMES[id].name;
    $('liveLink').href = `/t/namuna?dizayn=${id}`;
  }
  // Dizayn tanlanganda dress-kod ham moslashadi, lekin foydalanuvchi yozgan matnga tegilmaydi
  function setTheme(id) {
    f.elements.theme.value = id;
    showLive(id);
    const dress = f.elements.dress;
    if (dress.value && !Object.values(THEMES).some((t) => t.dress === dress.value)) return;
    dress.value = THEMES[id].dress;
    THEMES[id].colors.forEach((c, i) => ($('cols').children[i].value = c));
  }

  async function order() {
    const o = await api('GET', `/t/${slug}/order`);
    $('pay').hidden = !o.price;
    $('payForm').hidden = o.status === 'paid' || o.status === 'pending';
    const help = o.contact ? ` Savollar uchun: ${o.contact}` : '';
    const sum = `${String(o.price).replace(/\B(?=(\d{3})+$)/g, ' ')} so'm`;
    const [h, t] = {
      paid: ['Taklifnoma faol', "To'lov tasdiqlangan. Havolani mehmonlarga yuborishingiz mumkin."],
      pending: ['Chek tekshirilmoqda', "To'lov tasdiqlangach, taklifnoma faollashadi." + help],
      rejected: ["To'lov tasdiqlanmadi", 'Chekni tekshirib, qayta yuboring.' + help],
      draft: [`Faollashtirish: ${sum}`, `Avval taklifnomani ochib ko'ring. Ma'qul bo'lsa, shu kartaga ${sum} o'tkazing va chekni yuklang.` + help],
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
    } catch (err) {
      $('payMsg').textContent = err.message;
    }
    b.disabled = false;
  });

  $('photo').addEventListener('change', async () => {
    const file = $('photo').files[0];
    if (!file) return;
    try {
      photo = await shrink(file);
      showPhoto(photo);
      say('');
    } catch {
      say("Bu suratni ochib bo'lmadi. JPG yoki PNG tanlang");
    }
  });
  $('phDel').addEventListener('click', () => {
    photo = null;
    $('photo').value = '';
    showPhoto('');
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
    d.prefs = lines(d.prefs);
    d.colors = [...$('cols').children].map((c) => c.value);
    if (photo !== undefined) d.photo = photo;
    return d;
  }
  function fill(d) {
    f.elements.theme.value = d.theme;
    showLive(d.theme);
    for (const n of ['groom', 'bride', 'title', 'welcome', 'date', 'time', 'venue', 'address', 'mapUrl', 'dress', 'rsvpBy', 'prefQ', 'card', 'cardOwner', 'musicUrl']) f.elements[n].value = d[n] || '';
    f.elements.schedule.value = d.schedule.map((r) => `${r.time} ${r.text}`).join('\n');
    f.elements.prefs.value = d.prefs.join('\n');
    d.colors.forEach((c, i) => $('cols').children[i] && ($('cols').children[i].value = c));
    showPhoto(d.photo);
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
    $('stat').textContent = rs.length ? `Keladi: ${yes} · Kela olmaydi: ${rs.length - yes}` : "Hozircha javob yo'q";
    $('rsvps').replaceChildren(...rs.map((r) => row(r.name, [r.attend ? 'Keladi' : 'Kela olmaydi', r.phone, r.prefs.join(', ')].filter(Boolean).join(' · '), `rsvp/${r.id}`)));
    $('wishes').replaceChildren(...ws.map((w) => row(w.name, w.text, `wishes/${w.id}`)));
    if (!ws.length) $('wishes').textContent = "Hozircha tilak yo'q";
    $('answers').hidden = false;
  }
  function editMode() {
    $('lPub').value = $('lOpen').href = `${location.origin}/t/${slug}`;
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

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    say('');
    $('save').disabled = true;
    try {
      const d = collect();
      if (key) {
        await api('PUT', `/t/${slug}`, d);
        say('Saqlandi', true);
      } else {
        ({ slug, key } = await api('POST', '/t', d));
        history.replaceState(null, '', `#${slug}.${key}`);
        editMode();
        await Promise.all([answers(), order()]).catch(() => {});
        scrollTo({ top: 0, behavior: 'smooth' });
      }
      photo = undefined;
    } catch (err) {
      say(err.message);
    }
    $('save').disabled = false;
  });
  addEventListener('hashchange', () => location.reload());

  (async () => {
    if (!key) {
      const t = new URLSearchParams(location.search).get('dizayn');
      setTheme(Object.hasOwn(THEMES, t || '') ? t : 'bordo');
      $('pwBox').hidden = !(await api('GET', '/config').catch(() => ({}))).password;
      return;
    }
    try {
      const rs = Promise.all([answers(), order()]); // kalitni ham tekshiradi
      const d = await api('GET', `/t/${slug}`);
      await rs;
      fill(d);
      editMode();
    } catch (e) {
      f.hidden = true;
      $('sub').textContent = e.message;
    }
  })();
})();
