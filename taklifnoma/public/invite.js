(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
  const WEEK = ['Yak', 'Du', 'Se', 'Chor', 'Pay', 'Ju', 'Shan'];
  const slug = location.pathname.split('/')[2];
  const demo = slug === 'namuna';
  const preview = demo && new URLSearchParams(location.search).has('auto'); // yaratish sahifasidagi jonli ko'rinish
  // Egasi to'lamasdan oldin ko'rib chiqadi. Kalit manzil satrida qolmaydi, aks holda nusxalangan havola bilan tarqalardi.
  const ownKey = (/^#korish\.([\w-]+)$/.exec(location.hash) || [])[1];
  if (ownKey) history.replaceState(null, '', location.pathname);
  const pad = (n) => String(n).padStart(2, '0');

  function demoData() {
    const d = new Date(Date.now() + 45 * 864e5);
    const pick = new URLSearchParams(location.search).get('dizayn');
    const theme = Object.hasOwn(THEMES, pick || '') ? pick : 'bordo';
    const ev = Events.of(theme);
    const [groom, bride, age] = THEMES[theme].demo || ev.demo;
    const iso = (x) => x.toISOString().slice(0, 10);
    return {
      theme, active: true, groom, bride, age, date: iso(d), time: ev.time || '18:00', title: 'Qadrli mehmonlar!', welcome: ev.welcome, schedule: ev.schedule,
      venue: ev === Events.EVENTS.nikoh ? "«Namuna» to'yxonasi" : '«Namuna» kafesi', address: "Toshkent sh., Bog'ishamol ko'chasi, 1", mapUrl: '', photo: '', musicUrl: `/music/${THEMES[theme].music}.mp3`,
      dress: THEMES[theme].dress, colors: THEMES[theme].colors,      rsvpBy: iso(new Date(d - 3 * 864e5)), prefQ: "Ichimliklardan nimani afzal ko'rasiz?", prefs: ["Ko'k choy", 'Qora choy', 'Qahva', 'Sharbat'],
      card: '0000 0000 0000 0000', cardOwner: 'Namuna karta',
      ...(preview && parent !== window ? parent.mySurat : null), // yaratish sahifasida tanlangan surat
    };
  }
  async function api(path, body) {
    const r = await fetch(`/api/t/${slug}${path}`, !body ? { headers: ownKey ? { 'X-Edit-Key': ownKey } : {} } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || "Yuborilmadi. Qayta urinib ko'ring"), { status: r.status });
    return j;
  }

  // ---- Musiqa: asta ko'tariladi, varaq yashirilsa to'xtaydi ----
  let audio, fade, playing = false;
  function setMusic(on) {
    if (!audio) return;
    playing = on;
    $('music').setAttribute('aria-pressed', on);
    clearInterval(fade);
    if (!on) return audio.pause();
    audio.volume = 0; // iPhone'da ovoz balandligi o'zgarmaydi, u yerda darhol to'liq chalinadi
    fade = setInterval(() => {
      audio.volume = Math.min(1, audio.volume + 0.05);
      if (audio.volume >= 1) clearInterval(fade);
    }, 80);
    audio.play().catch(() => playing && setMusic(false));
  }

  function house() {
    let s = '<path d="M20 138h240M40 138V70h55v68M185 138V70h55v68M95 138V56h90v82M88 56h104l-52-32zM34 70h61M185 70h61M34 70l8-10h53M246 70l-8-10h-53M140 24V10m0 0l12 4-12 4"/><circle cx="140" cy="44" r="6"/><path d="M128 138v-30a12 12 0 0124 0v30M140 97v41"/>';
    for (const x of [102, 114, 163, 175]) s += `<path d="M${x} 62v70M${x + 4} 62v70M${x - 2} 62h8M${x - 2} 132h8"/>`;
    for (const x of [48, 72, 193, 217]) for (const y of [80, 109]) s += `<path d="M${x} ${y + 19}V${y + 6}a7.5 7.5 0 0115 0v13zM${x + 7.5} ${y - 1}v20"/>`;
    for (const x of [22, 258]) s += `<path d="M${x} 138v-22M${x} 72c-9 10-13 22-10 34 2 8 18 8 20 0 3-12-1-24-10-34zM${x} 86v30m-5-18l5 5 5-5"/>`;
    $('house').innerHTML = s; // faqat yuqoridagi o'zgarmas chizma
  }

  function render(d) {
    const th = THEMES[d.theme];
    if (d.photo && d.photoCut && th.cut && !th.moon) { // orqa foni olingan surat: dizayn suratsizdek quriladi, odam ustiga qo'yiladi
      d.cut = d.photo;
      d.photo = '';
    }
    document.documentElement.dataset.theme = d.theme;
    if (th.scene) document.documentElement.dataset.scene = '';
    document.documentElement.style.setProperty('--seal', th.seal ? `url(/img/${th.seal})` : 'none');
    startFx(th.fx);
    if (th.font) {
      const l = el('link');
      l.rel = 'stylesheet';
      l.href = `https://fonts.googleapis.com/css2?family=${th.font}&display=swap`;
      document.head.append(l);
    }
    document.querySelectorAll('.seal').forEach((i) => (th.seal ? (i.src = `/img/${th.seal}`) : (i.hidden = true)));
    if (th.mono && !d.photo) {
      $('heroImg').hidden = true;
      $('mono').hidden = false;
      $('mono').textContent = `${[...d.groom][0]}&${[...d.bride][0]}`.toUpperCase();
    }
    document.querySelector('[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--w2').trim();
    $('draft').hidden = d.active;
    const names = Events.names(d);
    const ev = Events.of(d);
    $('wText').placeholder = ev.wish;
    document.querySelectorAll('[data-t=names]').forEach((e) => (e.textContent = names));
    const [y, m, day] = d.date.split('-').map(Number);
    const date = `${pad(day)}.${pad(m)}.${y}`;
    $('heroDate').textContent = `${date} · ${d.time}`;
    $('endDate').textContent = date;
    if (d.photo && !th.wow && !th.swan && !th.palace && !th.glitter && !th.key && !th.film && !th.relief && !th.gala && !th.coast && !th.sehr && !th.royal) {
      $('heroImg').src = d.photo;
      $('heroImg').alt = names;
    }
    if (th.env) Envelope.build(d);
    if (th.bloom) Bloom.build(d);
    if (th.kino) Kino.build(d);
    if (th.wow) Wow.build(d);
    if (th.swan) Oqqush.build(d);
    if (th.palace) Favvora.build(d);
    if (th.glitter) Raqs.build(d);
    if (th.key) Kalit.build(d);
    if (th.film) Multfilm.build(d);
    if (th.relief) Gips.build(d);
    if (th.gala) Gala.build(d);
    if (th.coast) Sohil.build(d);
    if (th.royal) Lojuvard.build(d);
    if (th.sehr) Sehr.build(d);
    if (d.cut) Dala.place(d);
    $('title').textContent = d.title || 'Qadrli mehmonlar!';
    $('welcome').textContent = d.welcome;

    for (const off of [-1, 0, 1]) {
      const x = new Date(Date.UTC(y, m - 1, day + off));
      const c = el('div', WEEK[x.getUTCDay()], off ? '' : 'on');
      c.append(el('b', x.getUTCDate()), MONTHS[x.getUTCMonth()]);
      if (!off) c.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 92 80" preserveAspectRatio="none"><path d="M60 7C30-1 6 14 6 40s20 35 42 34 40-14 38-38S62 3 34 9"/></svg>');
      $('days').append(c);
    }
    if (th.env) Envelope.scratch($('days'), [pad(day), MONTHS[m - 1], y], preview);
    const at = Date.parse(`${d.date}T${d.time}:00+05:00`); // Toshkent vaqti
    const cells = $('cd').querySelectorAll('b');
    const tick = () => {
      const s = Math.floor((at - Date.now()) / 1000);
      if (s <= 0) {
        $('cd').hidden = true;
        $('cdLabel').textContent = s > -86400 ? ev.now : ev.past;
        return clearInterval(iv);
      }
      [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => (cells[i].textContent = pad(v)));
    };
    const iv = setInterval(tick, 1000);
    tick();

    $('venue').textContent = d.venue;
    $('address').textContent = d.address;
    const q = encodeURIComponent(`${d.venue} ${d.address}`);
    const host = d.mapUrl ? new URL(d.mapUrl).hostname : '';
    $('gmap').href = /goo\.gl$|google\./.test(host) ? d.mapUrl : `https://www.google.com/maps/search/?api=1&query=${q}`;
    $('ymap').href = /yandex\./.test(host) ? d.mapUrl : `https://yandex.uz/maps/?text=${q}`;

    d.schedule.forEach((r) => {
      const row = el('div');
      row.append(el('dt', r.time), el('dd', r.text));
      $('tl').append(row);
    });
    $('schedBox').hidden = !d.schedule.length;
    $('dress').textContent = d.dress;
    d.colors.forEach((c) => ($('sws').appendChild(el('i')).style.background = c));
    $('dressBox').hidden = !d.dress;
    if (!d.schedule.length && !d.dress) {
      $('dastur').hidden = true;
      document.querySelector('#nav [href="#dastur"]').hidden = true;
    }

    if (d.rsvpBy) {
      const [, rm, rd] = d.rsvpBy.split('-').map(Number);
      $('rsvpBy').textContent = `Ishtirokingizni ${rd}-${MONTHS[rm - 1].toLowerCase()}gacha tasdiqlang`;
    }
    $('prefQ').textContent = d.prefQ;
    d.prefs.forEach((p) => {
      const l = el('label', null, 'chk');
      const i = el('input');
      i.type = 'checkbox';
      i.value = p;
      l.append(i, p);
      $('prefs').append(l);
    });
    $('prefBox').hidden = !d.prefQ || !d.prefs.length;

    if (d.card) {
      $('sovga').hidden = false;
      $('cardNum').textContent = d.card;
      $('cardOwner').textContent = d.cardOwner;
    }
    if (d.musicUrl) {
      audio = new Audio(d.musicUrl);
      audio.loop = true;
      audio.preload = preview ? 'none' : 'auto';
    }
    $('music').hidden = !d.musicUrl;
    if (th.bloom) Bloom.finish(d);
    if (th.kino) Kino.finish(d);
    if (th.wow) Wow.finish(d);
    if (th.swan) Oqqush.finish(d);
    if (th.palace) Favvora.finish(d);
    if (th.glitter) Raqs.finish(d);
    if (th.key) Kalit.finish(d);
    if (th.film) Multfilm.finish(d);
    if (th.relief) Gips.finish(d);
    if (th.gala) Gala.finish(d);
    if (th.coast) Sohil.finish(d);
    if (th.royal) Lojuvard.finish(d);
    if (th.sehr) Sehr.finish(d);
    I18n.start([d.groom, d.bride]);
  }

  const showWishes = (list) => {
    $('wishes').replaceChildren(
      ...list.map((w) => {
        const b = el('div', null, 'wish');
        b.translate = false; // mehmon yozgani o'z holicha qoladi
        b.append(el('b', w.name), el('p', w.text));
        return b;
      })
    );
  };
  let demoWishes;
  const firstWish = () => (Events.id(document.documentElement.dataset.theme) === 'nikoh' ? "Baxtli bo'linglar, qo'sha qaringlar!" : "Tabriklaymiz! Sog'lik va baxt tilaymiz.");
  const loadWishes = async () => showWishes(demo ? (demoWishes ||= [{ name: 'Dilnoza', text: firstWish() }]) : await api('/wishes'));

  function onSubmit(form, send, done) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('.btn');
      const msg = form.querySelector('.msg');
      btn.disabled = true;
      msg.textContent = '';
      try {
        await send();
        msg.textContent = done();
        form.reset();
      } catch (err) {
        msg.textContent = err.status ? err.message : "Internet bilan aloqa yo'q. Qayta urinib ko'ring";
      }
      btn.disabled = false;
    });
  }

  function wire() {
    $('cover').addEventListener('click', () => {
      $('cover').classList.add('open');
      if (!preview) setMusic(true);
      const hold = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : Number(document.documentElement.dataset.hold || 0);
      const gone = setTimeout(() => $('cover').remove(), hold + 1600);
      const wait = setTimeout(enter, hold); // konvert ochilib bo'lguncha sahifa kutadi
      $('cover').addEventListener('skip', () => { // uzun ochilishni o'tkazib yuborish (multfilm.js)
        clearTimeout(gone);
        clearTimeout(wait);
        setTimeout(() => $('cover').remove(), 700);
        enter();
      }, { once: true });
    }, { once: true });
    const enter = () => {
      document.body.classList.remove('locked');
      document.body.classList.add('go');
      $('wrap').inert = $('nav').inert = false;
      const io = new IntersectionObserver((es) => es.forEach((x) => {
        if (x.isIntersecting) {
          x.target.classList.add('in');
          io.unobserve(x.target);
        }
      }), { threshold: 0.12 });
      document.querySelectorAll('.rv').forEach((x) => io.observe(x));
    };
    $('music').addEventListener('click', () => setMusic(!playing));
    let resume = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        resume = playing;
        if (playing) setMusic(false);
      } else if (resume) setMusic(true);
    });

    let attend = true;
    let guests = 1;
    const count = (n) => {
      guests = Math.max(1, Math.min(5, n));
      $('gNum').textContent = guests;
      $('gLess').disabled = guests === 1;
      $('gMore').disabled = guests === 5;
    };
    $('gLess').addEventListener('click', () => count(guests - 1));
    $('gMore').addEventListener('click', () => count(guests + 1));
    const showGuests = () => ($('guestBox').hidden = document.querySelector('[name=attend]:checked').value !== 'ha');
    document.querySelectorAll('[name=attend]').forEach((r) => r.addEventListener('change', showGuests));
    $('rsvpForm').addEventListener('reset', () => setTimeout(() => {
      count(1);
      showGuests();
    }));
    onSubmit($('rsvpForm'), () => {
      attend = document.querySelector('[name=attend]:checked').value === 'ha';
      const prefs = [...document.querySelectorAll('#prefs :checked')].map((i) => i.value);
      if (!demo) return api('/rsvp', { name: $('rName').value, phone: $('rPhone').value, attend, guests, prefs });
    }, () => (demo ? 'Bu namuna: javob saqlanmadi' : attend ? 'Rahmat! Sizni kutamiz' : 'Javobingiz uchun rahmat!'));
    onSubmit($('wishForm'), async () => {
      const w = { name: $('wName').value.trim(), text: $('wText').value.trim() };
      if (demo) demoWishes = [w, ...demoWishes];
      else await api('/wishes', w);
      await loadWishes().catch(() => {});
    }, () => (demo ? 'Bu namuna: tilak saqlanmadi' : 'Tilagingiz uchun rahmat!'));

    $('copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('cardNum').textContent.replace(/ /g, ''));
        $('copy').textContent = 'Nusxalandi';
      } catch {
        getSelection().selectAllChildren($('cardNum'));
      }
      setTimeout(() => ($('copy').textContent = 'Nusxalash'), 2000);
    });

    const links = [...document.querySelectorAll('#nav a')];
    const mark = () => {
      let cur = links[0];
      for (const a of links) {
        const s = document.querySelector(a.hash);
        if (!s.hidden && s.getBoundingClientRect().top < innerHeight * 0.45) cur = a;
      }
      links.forEach((a) => a.classList.toggle('on', a === cur));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }

  // Muqovani o'zi ochadi va sahifani sekin varaqlaydi; foydalanuvchi tegsa, to'xtaydi
  function autoplay() {
    let stop = false;
    for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(ev, () => (stop = true), { passive: true });
    document.documentElement.style.scrollBehavior = 'auto';
    setTimeout(() => stop || $('cover').click(), 1500);
    setTimeout(() => {
      let y = 0, last = performance.now();
      const step = (t) => {
        if (stop) return;
        y += (t - last) * 0.09;
        last = t;
        scrollTo(0, y);
        if (y < document.documentElement.scrollHeight - innerHeight) requestAnimationFrame(step);
      };
      requestAnimationFrame((t) => {
        last = t;
        step(t);
      });
    }, document.documentElement.dataset.hold ? 7000 : 5000);
  }

  (async () => {
    try {
      house();
      render(demo ? demoData() : await api(''));
      document.body.classList.add('locked');
      $('wrap').inert = $('nav').inert = true;
      wire();
      loadWishes().catch(() => {});
      if (preview) autoplay();
    } catch (e) {
      $('hint').textContent = e.status === 404 ? 'Taklifnoma topilmadi' : e.status === 402 ? 'Taklifnoma hali faollashtirilmagan' : "Ochilmadi. Sahifani yangilab ko'ring";
      $('cover').disabled = true;
      $('music').hidden = $('nav').hidden = $('wrap').hidden = true;
    }
    document.body.classList.remove('loading');
  })();
})();
