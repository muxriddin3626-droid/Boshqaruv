// «Kino» dizayni: oq-qora kadrlar, surib ochiladigan qulf, taqvim va vaqt chizig'i
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
  const two = (n) => String(n).padStart(2, '0');
  const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3M12 14.5v2"/></svg>';

  function verse() {
    const v = el('span', 'verse');
    const ar = el('span', 'ar', 'وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً');
    ar.lang = 'ar';
    ar.dir = 'rtl';
    v.append(ar, el('span', 'tj', '“Orangizda muhabbat va mehr-shafqat paydo qildi”'), el('span', 'su', 'Rum surasi, 21-oyat'));
    return v;
  }

  // Qulfni o'ngga surish ochadi; shunchaki bosish ham ochadi, chala surilgani esa joyiga qaytadi
  function slider() {
    const cover = $('cover');
    const s = el('span', 'slide');
    const knob = el('span', 'knob');
    knob.innerHTML = LOCK;
    $('hint').textContent = 'Ochish uchun suring';
    s.append($('hint'), el('span', 'arr', '→'), knob);
    const room = () => s.clientWidth - knob.offsetWidth - 10;
    let from = null, dx = 0, half = false;
    const put = (x) => s.style.setProperty('--x', `${x}px`);
    s.addEventListener('pointerdown', (e) => {
      from = e.clientX;
      dx = 0;
      half = false;
      s.classList.add('drag');
      s.setPointerCapture(e.pointerId);
    });
    s.addEventListener('pointermove', (e) => {
      if (from == null) return;
      dx = Math.max(0, Math.min(room(), e.clientX - from));
      put(dx);
    });
    const end = (e) => {
      if (from == null) return;
      from = null;
      s.classList.remove('drag');
      half = dx > 8 && dx < room() * 0.6;
      if (half) {
        put(0);
        setTimeout(() => (half = false), 60); // surishdan keyin keladigan bosishgina hisobga olinmaydi
      } else if (dx > 8 && e.type === 'pointerup') cover.click();
    };
    s.addEventListener('pointerup', end);
    s.addEventListener('pointercancel', end);
    cover.addEventListener('click', (e) => {
      if (half) e.stopImmediatePropagation();
      else put(room());
    }, true);
    return s;
  }

  function build(d) {
    const root = document.documentElement;
    root.dataset.kino = '';
    root.dataset.hold = 1000;
    const [y, m, day] = d.date.split('-').map(Number);
    const date = `${two(day)}.${two(m)}.${y}`;
    const cover = $('cover');
    const bg = el('span', 'kbg');
    if (d.photo) bg.style.backgroundImage = `url("${d.photo}")`;
    cover.prepend(bg);
    if (!d.photo) bg.append(el('i', 'pair'));
    const cv = cover.querySelector('.cv');
    cv.prepend(el('span', 'inv', 'Sizga taklifnoma keldi'));
    cv.append(el('span', 'kd', date.replaceAll('.', ' • ')), ...(d.verse === false ? [] : [verse()]), el('span', 'hrt', '♡'), slider());

    const pic = document.querySelector('.pic');
    if (!d.photo) {
      $('heroImg').src = '/img/kino-hills.webp';
      pic.append(el('i', 'pair'));
    }
    const yr = el('span', 'yr');
    yr.setAttribute('aria-hidden', 'true');
    yr.append(el('i', '', String(y).slice(0, 2)), el('i', '', String(y).slice(2)));
    pic.after(yr);
    if (d.verse !== false) $('heroDate').after(verse());

    const biz = el('section', 'frame biz');
    biz.append(el('i', 'pair'), $('title'), el('p', 'we rv', 'Biz'), el('p', 'caps rv', "sizlarni to'yimizga taklif etishdan baxtiyormiz"), el('p', 'hrt rv', '♡'));
    document.querySelector('.welcome').before(biz);

    const end = document.querySelector('.final');
    end.classList.add('frame');
    end.prepend(el('i', 'pair'), el('p', 'caps rv', 'Sizning ishtirokingiz'), el('p', 'we rv', 'Biz uchun'), el('p', 'caps rv', "eng muhim sovg'a!"));
  }

  function calendar(y, m, day, time) {
    const c = el('div', 'cal rv');
    c.append(el('p', 'cal-m', `${MONTHS[m - 1]} ${y}`));
    const g = el('div', 'cal-g');
    for (const w of ['Du', 'Se', 'Chor', 'Pay', 'Ju', 'Shan', 'Yak']) g.append(el('small', '', w));
    const first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let i = 1; i <= n; i++) {
      const b = el('span', i === day ? 'on' : '', i);
      if (i === 1) b.style.gridColumnStart = first + 1;
      if (i === day) b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/></svg>');
      g.append(b);
    }
    c.append(g, el('p', 'caps', `Boshlanishi soat ${time} da`));
    return c;
  }

  function finish(d) {
    const [y, m, day] = d.date.split('-').map(Number);
    $('heroDate').textContent = `${two(day)}.${two(m)}.${y}`;
    $('days').hidden = true;
    const big = el('p', 'bigd rv');
    big.append(el('span', '', two(day)), el('span', '', two(m)), el('span', '', y));
    $('days').after(el('p', 'caps rv', 'Sana'), big);
    $('cdBox').after(calendar(y, m, day, d.time));
    Bloom.icons();
  }
  window.Kino = { build, finish, calendar, MONTHS };
})();
