// Sotuvga yordam beradigan qismlar: bosh sahifadagi jonli raqamlar va sharhlar, menyudagi
// «Natijalarim» kartasi va dars oxiridagi Premium taklifi (eng yaxshi kayfiyatdagi payt).
window.Growth = (() => {
  const App = window.App;
  const Learn = window.Learn;
  const $ = (id) => document.getElementById(id);
  const WEEK = 7 * 86400000;
  const fmtN = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- Bosh sahifa: jonli hisoblagich va haqiqiy sharhlar ----------

  async function renderLive() {
    try {
      const res = await fetch('/api/stats');
      if (!res.ok) return;
      const s = await res.json();
      // Kichik raqamlar ishonch qo'shmaydi — faqat sezilarli bo'lsa ko'rsatamiz.
      const parts = [];
      if (s.lessonsToday >= 10) parts.push(`bugun ${fmtN(s.lessonsToday)} ta dars o'tildi`);
      if (s.learners >= 50) parts.push(`${fmtN(s.learners)} ta o'quvchi`);
      if (!parts.length) return;
      const live = $('landLive');
      live.textContent = `🟢 ${parts.join(' · ')}`;
      live.hidden = false;
    } catch {}
  }

  function renderReviews(list) {
    const box = $('landReviews');
    box.textContent = '';
    for (const r of list || []) {
      const card = el('figure', 'review');
      card.append(el('blockquote', '', `«${r.text}»`), el('figcaption', '', `— ${r.name}`));
      box.appendChild(card);
    }
    $('landReviewsWrap').hidden = !box.children.length;
  }

  // ---------- Menyu: «Natijalarim» ----------

  function progress(lang) {
    const deck = Learn.deckList(lang).filter((c) => c.kind !== 'mistake');
    const weekAgo = Date.now() - WEEK;
    const st = Learn.stats();
    const d = Learn.daily();
    const learned = Learn.deckStats(lang).learned;
    return {
      words: deck.length,
      newWeek: deck.filter((c) => c.added >= weekAgo).length,
      learned,
      lessons: st.lessons || 0,
      streak: d.streak,
      weekXp: Learn.week ? Learn.week().reduce((n, x) => n + (x.xp || 0), 0) : 0,
    };
  }

  function renderProgress() {
    const card = $('progressCard');
    const lang = App.lang();
    if (!lang) return;
    const p = progress(lang);
    card.textContent = '';
    if (!p.words && !p.lessons) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    const head = el('div', 'pc-head');
    head.append(el('b', '', '📈 Natijalarim'), el('span', 'pc-sub', p.newWeek ? `shu hafta +${p.newWeek} ta so'z` : ''));
    const grid = el('div', 'pc-grid');
    const stat = (big, small) => {
      const s = el('div', 'pc-stat');
      s.append(el('strong', '', big), el('span', '', small));
      return s;
    };
    grid.append(stat(fmtN(p.words), "so'z daftarda"), stat(fmtN(p.learned), 'yodlangan'), stat(fmtN(p.lessons), 'ovozli dars'), stat(`${p.streak} 🔥`, 'kun ketma-ket'));
    const btn = el('button', 'link-btn', '📤 Natijamni ulashish');
    btn.type = 'button';
    btn.addEventListener('click', () => shareProgress());
    card.append(head, grid, btn);
  }

  function shareProgress() {
    const lang = App.lang();
    const p = progress(lang);
    const name = App.tutor().lang;
    return window.Share.share({
      emoji: '📈',
      kicker: `${name.replace(/^./, (c) => c.toUpperCase())} · natijalarim`,
      big: `${p.words} so'z`,
      title: `${p.lessons} ta dars · 🔥 ${p.streak} kun`,
      sub: p.newWeek ? `Faqat shu haftada ${p.newWeek} ta yangi so'z o'rgandim! Ustoz bilan har kuni gaplashyapman.` : 'Ustoz bilan har kuni gaplashib til o\'rganyapman!',
      text: `Til Ustoz'da ${name} o'rganyapman: ${p.words} ta so'z, ${p.lessons} ta dars 📈 Siz ham bepul boshlang:`,
      theme: 'teal',
    });
  }

  // ---------- Dars oxiri: yaxshi o'tgan darsdan keyin Premium taklifi ----------

  function endUpsell({ turns = 0, words = 0 } = {}) {
    const box = $('endUpsell');
    const A = window.AccountUI;
    const me = (A && A.me()) || {};
    // Pullik obunachiga va limitsiz rejimda ko'rsatilmaydi; faqat haqiqatan gaplashilgan darsdan keyin.
    if ((me.premium && !me.trial) || (!me.limits && !me.trial) || turns < 2) {
      box.hidden = true;
      return;
    }
    const cfg = A.config();
    const plan = (cfg.plans || window.PLANS.PLANS)[0];
    const o = A.offer();
    const price = A.dealPrice(plan.id, 1);
    const did = words ? `Bugun ${turns} marta gapirdingiz va ${words} ta yangi so'z o'rgandingiz! 🎉` : `Bugun ${turns} marta gapirdingiz — ajoyib dars bo'ldi! 🎉`;
    const pitch = me.trial
      ? ` Sinovdan keyin ham shunday davom eting: Premium bilan har kuni ${plan.minutes} daqiqa.`
      : ` Premium bilan har kuni ${plan.minutes} daqiqa shunday gaplashasiz.`;
    const cost = ` Kuniga atigi ${window.PLANS.fmt(A.perDay(price, 30))}${o ? ` (−${o.percent}% chegirma bilan)` : ''}.`;
    $('endUpsellText').textContent = did + pitch + cost;
    $('endUpsellBtn').textContent = o ? `🔥 −${o.percent}% bilan olish` : "⭐ Premiumni ko'rish";
    box.hidden = false;
  }

  $('endUpsellBtn').addEventListener('click', () => {
    window.AccountUI.open();
    setTimeout(() => $('premiumPanel').scrollIntoView({ behavior: 'smooth' }), 200);
  });

  App.config().then((c) => renderReviews((c && c.reviews) || []));
  renderLive();

  return { renderProgress, shareProgress, endUpsell };
})();
