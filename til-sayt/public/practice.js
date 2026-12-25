// Menyudagi qo'shimcha bo'limlar: kunlik maqsad va streak, kurs xaritasi,
// aqlli takrorlash, daftar, hikoyalar va eslatma.
window.Practice = (() => {
  const App = window.App;
  const Learn = window.Learn;
  const C = window.COURSE;
  const $ = (id) => document.getElementById(id);
  const WEEKDAYS = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(cls, text, onClick) {
    const b = el('button', cls, text);
    b.type = 'button';
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  const shuffle = (list) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // ---------- Bildirishnoma va XP ----------

  const toastEl = $('toast');
  let toastTimer = null;

  // Bitta bildirishnoma: yangisi eskisining o'rnini egallaydi (navbatga turmaydi).
  function toast(text, ms = 2200) {
    clearTimeout(toastTimer);
    toastEl.textContent = text;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      toastTimer = setTimeout(() => {
        toastEl.hidden = true;
      }, 250);
    }, ms);
  }

  function awardXp(amount, label) {
    // Yutuq nishonlarini tekshiramiz (statistika yangilangandan keyin).
    setTimeout(() => window.Social && window.Social.check(), 400);
    if (amount <= 0) return;
    window.dispatchEvent(new CustomEvent('tu:xp', { detail: { amount } }));
    const r = Learn.addXp(amount);
    if (r.reachedNow) {
      const d = Learn.daily();
      toast(`+${Math.round(amount)} XP · 🎉 Kunlik maqsad bajarildi! 🔥 ${d.streak} kun`, 3500);
    } else {
      toast(`+${Math.round(amount)} XP${label ? ` · ${label}` : ''}`);
    }
  }

  // ---------- Menyu ----------

  function renderMenu() {
    const lang = App.lang();
    // Anketadagi maqsadga mos tavsiya.
    const goal = window.Survey && window.Survey.goalCard(lang);
    $('goalCard').hidden = !goal;
    if (goal) {
      $('goalHello').textContent = `${goal.name ? `${goal.name}, ` : ''}maqsadingiz: ${goal.goal}`;
      $('goalLabel').textContent = goal.label;
      $('goalCard').onclick = goal.run;
    }
    const d = Learn.daily();
    $('streak').textContent = `🔥 ${d.streak} kun`;
    $('streak').classList.toggle('cold', d.streak === 0);
    $('dailyXp').textContent = d.done ? `✅ Bugun ${d.today} / ${d.goal} XP` : `Bugun ${d.today} / ${d.goal} XP`;
    $('xpFill').style.width = `${Math.min(100, Math.round((d.today / d.goal) * 100))}%`;
    const week = $('week');
    week.textContent = '';
    for (const day of Learn.week()) {
      const dot = el('span', `day${day.done ? ' done' : ''}${day.today ? ' today' : ''}`);
      dot.appendChild(el('i', '', day.done ? '🔥' : day.xp > 0 ? '•' : ''));
      dot.appendChild(el('b', '', WEEKDAYS[day.day]));
      week.appendChild(dot);
    }

    const cur = Learn.currentUnit(lang);
    const doneCount = C.UNITS.filter((_, i) => Learn.unitStatus(lang, i) === 'done').length;
    const unit = C.UNITS[cur];
    $('courseNow').textContent =
      doneCount === C.UNITS.length ? "Kurs tugadi! 🎓 Takrorlashni davom eting" : `${cur + 1}-bosqich: ${unit.icon} ${unit.title} (${unit.level})`;
    $('courseCount').textContent = `${doneCount}/${C.UNITS.length}`;

    $('examCardDesc').textContent =
      { ru: '🛂 Patent imtihoni va ТРКИ formatida sinov', de: 'Goethe-Zertifikat formatida sinov', ko: '🏭 EPS-TOPIK va TOPIK I formatida sinov', en: '🎓 IELTS va CEFR (Multilevel) formatida sinov', tr: '🇹🇷 TYS (Yunus Emre) formatida sinov', ar: '🕌 Arab tili CEFR darajasi bo\'yicha sinov', zh: '🀄 HSK formatida sinov', ja: '🗾 JLPT va JFT-Basic formatida sinov', pl: '🇵🇱 Polyak tili B1 sertifikati formatida sinov', fr: '🇫🇷 DELF formatida sinov', es: '🇪🇸 DELE formatida sinov' }[lang];

    const stats = Learn.deckStats(lang);
    $('reviewDesc').textContent = stats.total
      ? stats.due
        ? `${stats.due} ta so'z takrorlash vaqti keldi`
        : `Hammasi takrorlangan ✅ · daftarda ${stats.total} ta so'z`
      : "Darslar va o'yinlardagi so'zlar shu yerga yig'iladi";
    $('dueBadge').hidden = !stats.due;
    $('dueBadge').textContent = stats.due;
  }

  // ---------- Kurs ----------

  function openCourse() {
    const lang = App.lang();
    const path = $('unitPath');
    path.textContent = '';
    const progress = Learn.courseProgress(lang);
    C.UNITS.forEach((u, i) => {
      const status = Learn.unitStatus(lang, i);
      const p = progress[u.id] || {};
      const steps = ['lesson', 'words', 'speak', 'exam'].filter((s) => p[s]).length;
      const li = el('li', `unit-node ${status}`);
      const b = button('unit-btn', '', () => status !== 'locked' && openUnit(u.id));
      b.disabled = status === 'locked';
      b.appendChild(el('span', 'unit-badge', status === 'done' ? '✅' : status === 'locked' ? '🔒' : u.icon));
      const t = el('span', 'act-text');
      t.appendChild(el('span', 'act-title', `${i + 1}. ${u.title}`));
      t.appendChild(el('span', 'act-desc', status === 'locked' ? `${u.level} · oldingi bosqich imtihonidan o'ting` : `${u.level} · ${steps}/4 qadam`));
      b.appendChild(t);
      li.appendChild(b);
      path.appendChild(li);
    });
    App.show('course');
    const current = path.querySelector('.unit-node.open');
    if (current) current.scrollIntoView({ block: 'center' });
  }

  function openUnit(id) {
    const lang = App.lang();
    const u = C.byId(id);
    const p = Learn.courseProgress(lang)[id] || {};
    $('unitLevel').textContent = `${u.level} · ${C.UNITS.indexOf(u) + 1}-bosqich`;
    $('unitIcon').textContent = u.icon;
    $('unitTitle').textContent = u.title;
    $('unitGrammar').textContent = `Grammatika: ${u.grammar[lang]}`;
    document.querySelectorAll('#unitScreen .step').forEach((s) => {
      s.classList.toggle('done', Boolean(p[s.dataset.step]));
      s.dataset.unit = id;
    });
    $('examDesc').textContent = p.exam
      ? `O'tilgan ✅ (eng yaxshi natija: ${Math.round((p.examBest || 0) * 100)}%)`
      : `O'tish uchun ${Math.round(C.PASS_RATIO * 100)}% to'g'ri javob kerak` +
        (p.examBest ? ` · eng yaxshisi: ${Math.round(p.examBest * 100)}%` : '');
    App.show('unit');
  }

  document.querySelectorAll('#unitScreen .step').forEach((s) => {
    s.addEventListener('click', () => {
      const unit = s.dataset.unit;
      const step = s.dataset.step;
      if (step === 'grammar') window.Study.openGrammar(unit);
      else if (step === 'lesson') App.startLesson({ unit });
      else if (step === 'words') window.Games.start('match', { unit });
      else if (step === 'speak') window.Games.start('speak', { unit });
      else window.Games.start('quiz', { unit, exam: true });
    });
  });

  $('courseCard').addEventListener('click', openCourse);
  $('placementBtn').addEventListener('click', () => window.Study.openPlacement());

  // ---------- Aqlli takrorlash ----------

  let queue = [];
  let card = null;
  let known = 0;
  let reviewed = 0;
  let requeued = {};

  function startReview() {
    queue = Learn.dueCards(App.lang(), 20);
    known = 0;
    reviewed = 0;
    requeued = {};
    if (!queue.length) {
      const stats = Learn.deckStats(App.lang());
      window.Games.showResult(
        {
          score: 1,
          total: 1,
          title: stats.total ? 'Hozircha takrorlash yo\'q ✅' : "Daftaringiz hali bo'sh",
          text: stats.total
            ? `Daftaringizda ${stats.total} ta so'z, ${stats.learned} tasi yaxshi yodlangan. Keyingi takrorlash vaqti kelganda shu yerda chiqadi.`
            : "Ovozli dars, o'yinlar va hikoyalardagi yangi so'zlar va xatolaringiz shu yerga yig'iladi.",
        },
        startReview,
        () => App.openMenu()
      );
      return;
    }
    App.unlockAudio();
    App.show('review');
    nextCard();
  }

  function nextCard() {
    card = queue.shift();
    if (!card) {
      finishReview();
      return;
    }
    const total = reviewed + queue.length + 1;
    $('reviewLeft').textContent = `${queue.length + 1} ta qoldi`;
    $('reviewProgress').style.width = `${Math.round((reviewed / total) * 100)}%`;
    const mistake = card.kind === 'mistake';
    $('fcHint').textContent = mistake ? "To'g'ri qanday aytiladi?" : 'Tarjimasini eslang:';
    $('fcFront').textContent = mistake ? (card.wrong ? `❌ ${card.wrong}` : card.translation) : card.word;
    $('fcBack').textContent = mistake ? `✅ ${card.word}\n${card.translation}` : card.translation;
    $('fcBack').hidden = true;
    $('fcMnemo').textContent = '';
    $('fcSay').hidden = mistake;
    $('revealBtn').hidden = false;
    $('gradeRow').hidden = true;
    if (!mistake) App.speak([{ lang: App.lang(), text: card.word }]);
  }

  $('fcSay').addEventListener('click', () => card && App.speak([{ lang: App.lang(), text: card.word }]));

  $('revealBtn').addEventListener('click', () => {
    $('fcBack').hidden = false;
    $('fcSay').hidden = false;
    $('revealBtn').hidden = true;
    $('gradeRow').hidden = false;
    if (card.kind === 'mistake') App.speak([{ lang: App.lang(), text: card.word }]);
    // Qiyin so'zga (xato qilingan yoki hali yodlanmagan) — eslab qolish yo'li.
    else if (card.word.split(/\s+/).length <= 3) {
      $('fcMnemo').appendChild(window.Mnemo.box(App.lang(), card.word, card.translation, { auto: card.lapses > 0 }));
    }
  });

  function gradeCard(ok) {
    App.stopSpeaking();
    Learn.grade(App.lang(), card.key, ok);
    reviewed++;
    // Faqat birinchi ko'rishda bilgan so'zlar hisoblanadi.
    if (ok && !requeued[card.key]) known++;
    // Bilmagan so'z shu mashg'ulotning oxirida yana bir marta chiqadi.
    if (!ok && !requeued[card.key]) {
      requeued[card.key] = 1;
      queue.push(card);
    }
    nextCard();
  }

  $('gradeGood').addEventListener('click', () => gradeCard(true));
  $('gradeBad').addEventListener('click', () => gradeCard(false));

  function finishReview() {
    Learn.bumpStat('reviews');
    window.dispatchEvent(new CustomEvent('tu:done', { detail: { kind: 'review' } }));
    const total = reviewed - Object.keys(requeued).length;
    awardXp(2 + known, 'Takrorlash');
    const stats = Learn.deckStats(App.lang());
    window.Games.showResult(
      {
        score: known,
        total,
        title: `${total} ta so'zdan ${known} tasini bildingiz`,
        text: `${App.tutor().name}: Zo'r! Bilgan so'zlaringiz endi kamroq, bilmaganlaringiz tez-tez chiqadi. Daftarda ${stats.total} ta so'z, ${stats.learned} tasi yodlangan.`,
      },
      startReview,
      () => App.openMenu()
    );
  }

  $('reviewCard').addEventListener('click', startReview);

  // ---------- Daftar ----------

  let tab = 'words';

  function openNotebook() {
    renderNotebook();
    App.show('notebook');
  }

  function renderNotebook() {
    const lang = App.lang();
    document.querySelectorAll('#notebookScreen .pill').forEach((p) => p.classList.toggle('active', p.dataset.tab === tab));
    const list = $('noteList');
    list.textContent = '';
    if (tab === 'words') {
      const cards = Learn.deckList(lang).filter((c) => c.kind === 'word');
      const stats = Learn.deckStats(lang);
      $('notebookStats').textContent = cards.length
        ? `${stats.total} ta yozuv · ${stats.learned} tasi yodlangan · ${stats.due} tasi takrorlashni kutyapti`
        : "Hali so'z yo'q. Darslar, o'yinlar va hikoyalardan so'zlar shu yerga tushadi.";
      for (const c of cards) {
        const li = el('li', 'note');
        const text = el('div', 'note-text');
        text.appendChild(el('b', '', c.word));
        text.appendChild(el('span', '', c.translation));
        const level = el('span', 'level-dots', '●'.repeat(Math.min(c.level, 6)) + '○'.repeat(Math.max(0, 6 - c.level)));
        level.title = `${c.level}/6`;
        li.append(
          button('icon-btn', '🔊', () => App.speak([{ lang, text: c.word }])),
          text,
          level,
          button('icon-btn del', '✕', () => {
            Learn.removeWord(lang, c.key);
            renderNotebook();
          })
        );
        list.appendChild(li);
      }
    } else {
      const notes = Learn.mistakes(lang);
      $('notebookStats').textContent = notes.length
        ? `Ustoz shu xatolarni eslaydi va darslarda qayta mashq qildiradi.`
        : "Hali xato yozilmagan. Ovozli dars oxiridagi hisobotdan xatolar shu yerga tushadi.";
      if (notes.length && window.Drill) {
        const li = el('li', 'note-action');
        li.appendChild(button('primary', '🔁 Xatolar ustida ishlash', () => window.Drill.openMistakes()));
        list.appendChild(li);
      }
      for (const n of notes) {
        const li = el('li', 'note mistake-note');
        const text = el('div', 'note-text');
        if (n.wrong) text.appendChild(el('s', 'wrong', n.wrong));
        text.appendChild(el('b', 'correct', n.correct));
        if (n.explanation) text.appendChild(el('span', '', n.explanation));
        li.append(button('icon-btn', '🔊', () => App.speak([{ lang, text: n.correct }])), text);
        list.appendChild(li);
      }
    }
  }

  document.querySelectorAll('#notebookScreen .pill').forEach((p) => {
    p.addEventListener('click', () => {
      tab = p.dataset.tab;
      renderNotebook();
    });
  });

  $('notebookBtn').addEventListener('click', openNotebook);

  // ---------- Hikoya ----------

  const storyBody = $('storyBody');
  let story = null;
  let storyToken = 0;
  let popup = null;

  const norm = (s) => Learn.norm(s).replace(/ё/g, 'е');

  function closePopup() {
    if (popup) popup.remove();
    popup = null;
  }

  function showPopup(anchor, title, text, onAdd) {
    closePopup();
    popup = el('div', 'word-popup');
    popup.appendChild(el('b', '', title));
    popup.appendChild(el('span', '', text));
    if (onAdd) {
      const add = button('chip', "➕ Daftarga qo'shish", () => {
        onAdd();
        add.textContent = "✅ Qo'shildi";
        add.disabled = true;
      });
      popup.appendChild(add);
    }
    anchor.after(popup);
  }

  async function startStory() {
    const token = ++storyToken;
    App.unlockAudio();
    closePopup();
    storyBody.textContent = '';
    storyBody.appendChild(el('p', 'loading', `${App.tutor().name} hikoya yozyapti...`));
    App.show('story');
    try {
      story = await App.postJson('/api/game', {
        lang: App.lang(),
        type: 'story',
        settings: App.settings(),
        focus: App.focus(),
        profile: App.profile(),
      });
    } catch (err) {
      if (token !== storyToken) return;
      storyBody.textContent = '';
      storyBody.appendChild(el('p', 'loading', err instanceof TypeError ? "Internet bilan aloqa yo'q." : err.message));
      storyBody.appendChild(button('primary', 'Qayta urinish', startStory));
      return;
    }
    if (token !== storyToken) return;
    renderStory();
  }

  function renderStory() {
    const lang = App.lang();
    storyBody.textContent = '';
    storyBody.appendChild(el('h1', 'story-title', story.title));
    storyBody.appendChild(el('p', 'lead small', `${story.title_uz} · so'zni bosing — tarjimasi chiqadi`));

    story.sentences.forEach((sent, si) => {
      const p = el('p', 'st-sent');
      p.dataset.index = si;
      const num = button('st-num', String(si + 1), () => {
        const tr = p.querySelector('.st-tr');
        tr.hidden = !tr.hidden;
      });
      num.title = 'Tarjimasi';
      p.appendChild(num);
      const glossary = sent.words.map((w) => ({ ...w, key: norm(w.form) }));
      window.Games.pieces(sent.text).forEach((tok) => {
        const w = button('st-word', tok, () => {
          const key = norm(tok);
          const hit = glossary.find((g) => g.key === key) || glossary.find((g) => key && g.key.split(' ').includes(key));
          App.speak([{ lang, text: tok.replace(/[.,!?;:«»"„“”]/g, '') }]);
          if (hit) {
            showPopup(p, `${hit.form}${hit.base && norm(hit.base) !== hit.key ? ` (${hit.base})` : ''}`, hit.translation, () =>
              Learn.addWord(lang, hit.base || hit.form, hit.translation)
            );
          } else {
            showPopup(p, 'Gap tarjimasi', sent.translation);
          }
        });
        p.appendChild(w);
        p.appendChild(document.createTextNode(' '));
      });
      const tr = el('span', 'st-tr', sent.translation);
      tr.hidden = true;
      p.appendChild(tr);
      storyBody.appendChild(p);
    });

    if (story.questions.length) {
      storyBody.appendChild(el('h2', 'section-title', 'Tushundingizmi?'));
      let answered = 0;
      let correct = 0;
      const finishBtn = button('primary big', 'Tugatish', () => finishStory(correct, story.questions.length));
      finishBtn.disabled = true;
      story.questions.forEach((q) => {
        storyBody.appendChild(el('p', 'question small-q', q.question));
        const wrap = el('div', 'options');
        const buttons = shuffle([q.correct, ...q.wrong]).map((opt) => {
          const b = button('option', opt, () => {
            buttons.forEach((x) => {
              x.disabled = true;
              if (x.textContent === q.correct) x.classList.add('correct');
            });
            if (opt === q.correct) correct++;
            else b.classList.add('wrong');
            answered++;
            if (answered === story.questions.length) finishBtn.disabled = false;
          });
          wrap.appendChild(b);
          return b;
        });
        storyBody.appendChild(wrap);
      });
      storyBody.appendChild(finishBtn);
    } else {
      storyBody.appendChild(button('primary big', 'Tugatish', () => finishStory(0, 0)));
    }
  }

  async function playStory() {
    if (!story) return;
    const lang = App.lang();
    const token = ++storyToken;
    const sentences = storyBody.querySelectorAll('.st-sent');
    for (let i = 0; i < story.sentences.length; i++) {
      if (token !== storyToken) break;
      sentences.forEach((s) => s.classList.toggle('reading', Number(s.dataset.index) === i));
      sentences[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
      const finished = await App.speak([{ lang, text: story.sentences[i].text }]);
      if (!finished) break;
    }
    sentences.forEach((s) => s.classList.remove('reading'));
  }

  $('storyPlayBtn').addEventListener('click', playStory);
  storyBody.addEventListener('click', (e) => {
    if (!e.target.closest('.st-word, .word-popup')) closePopup();
  });

  function finishStory(correct, total) {
    Learn.bumpStat('stories');
    storyToken++;
    App.stopSpeaking();
    awardXp(10 + correct * 5, 'Hikoya');
    const key = App.bestKey();
    const best = App.loadStored(key) || {};
    if (total && (!best.story || correct / total > best.story.score / best.story.total)) {
      best.story = { score: correct, total };
      App.store(key, best);
    }
    const name = App.tutor().name;
    window.Games.showResult(
      {
        score: total ? correct : 1,
        total: total || 1,
        title: total ? `${total} ta savoldan ${correct} tasiga to'g'ri javob` : 'Hikoya o\'qildi!',
        text: `${name}: Ofarin! Har kuni bitta hikoya — va tez orada kitob o'qiysiz. Bosgan so'zlaringizni daftarga qo'shishni unutmang.`,
      },
      startStory,
      () => App.openMenu()
    );
  }

  // ---------- Eslatma ----------

  const dialog = $('reminderDialog');
  $('reminderBtn').addEventListener('click', () => {
    renderPush();
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', '');
  });

  // ---------- Bildirishnomalar (Web Push) ----------
  // Obuna shu qurilmaga tegishli, shuning uchun sinxronlanmaydigan kalitda saqlanadi.
  const PUSH_KEY = 'tilustoz-push';
  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  function pushState() {
    try {
      return JSON.parse(localStorage.getItem(PUSH_KEY)) || null;
    } catch {
      return null;
    }
  }

  function savePushState(v) {
    try {
      if (v) localStorage.setItem(PUSH_KEY, JSON.stringify(v));
      else localStorage.removeItem(PUSH_KEY);
    } catch {}
  }

  function renderPush() {
    const st = pushState();
    if (st && st.time) $('reminderTime').value = st.time;
    const on = Boolean(st && st.endpoint);
    $('pushState').hidden = !on;
    $('pushState').textContent = on ? `✅ Yoqilgan: har kuni ${st.time} da (agar o'sha kuni dars qilmagan bo'lsangiz)` : '';
    $('pushOn').textContent = on ? '💾 Vaqtni saqlash' : '🔔 Bildirishnomani yoqish';
    $('pushTest').hidden = !on;
    $('pushOff').hidden = !on;
    let hint = '';
    if (!pushSupported()) {
      hint = isIos
        ? "iPhone'da bildirishnoma uchun avval saytni «Ulashish → Bosh ekranga qo'shish» orqali ilova qilib o'rnating va o'sha ilovadan oching."
        : "Bu brauzer bildirishnomalarni qo'llamaydi — Chrome'dan foydalaning yoki taqvimga qo'shing.";
      $('pushOn').disabled = true;
    } else if (Notification.permission === 'denied') {
      hint = "Bildirishnomalar brauzer sozlamalarida taqiqlangan. Sayt sozlamalaridan ruxsat bering.";
    } else if (isIos && !standalone()) {
      hint = "iPhone'da: saytni bosh ekranga qo'shib, ilovadan oching.";
    }
    $('pushHint').textContent = hint;
    $('pushHint').hidden = !hint;
  }

  function keyBytes(base64) {
    const pad = '='.repeat((4 - (base64.length % 4)) % 4);
    const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }

  async function enablePush() {
    const time = $('reminderTime').value || '20:00';
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        toast("Ruxsat berilmadi — bildirishnoma kelmaydi.", 3500);
        return renderPush();
      }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const { publicKey } = await (await fetch('/api/push/key')).json();
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      }
      const today = new Date().toLocaleDateString('sv-SE');
      const active = (Learn.daily().today || 0) > 0 ? today : '';
      await App.postJson('/api/push/subscribe', {
        subscription: sub.toJSON(),
        time,
        tz: -new Date().getTimezoneOffset(),
        lang: App.lang(),
        activeDay: active,
      });
      savePushState({ endpoint: sub.endpoint, time, ping: active });
      toast(`🔔 Yoqildi! Har kuni ${time} da eslatamiz.`, 3500);
    } catch (err) {
      toast(`Yoqib bo'lmadi: ${err.message}`, 4000);
    }
    renderPush();
  }

  $('pushOn').addEventListener('click', enablePush);

  $('pushTest').addEventListener('click', async () => {
    const st = pushState();
    try {
      await App.postJson('/api/push/test', { endpoint: st.endpoint });
      toast('📨 Yuborildi — bir necha soniyada keladi.');
    } catch (err) {
      toast(err.message);
    }
  });

  $('pushOff').addEventListener('click', async () => {
    const st = pushState();
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
      if (st) await App.postJson('/api/push/unsubscribe', { endpoint: st.endpoint });
    } catch {}
    savePushState(null);
    toast("🔕 Bildirishnomalar o'chirildi.");
    renderPush();
  });

  // Bugun mashq qilindi — serverga aytamiz, shunda bugun eslatma kelmaydi.
  window.addEventListener('tu:xp', () => {
    const st = pushState();
    const today = new Date().toLocaleDateString('sv-SE');
    if (!st || !st.endpoint || st.ping === today) return;
    savePushState({ ...st, ping: today });
    App.postJson('/api/push/active', { endpoint: st.endpoint, day: today }).catch(() => {});
  });

  $('reminderSave').addEventListener('click', () => {
    const time = $('reminderTime').value || '20:00';
    const ics = Learn.reminderIcs(time, location.origin);
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'til-ustoz-eslatma.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    dialog.close ? dialog.close() : dialog.removeAttribute('open');
    toast(`⏰ Faylni oching — har kuni soat ${time} da eslatma bo'ladi`, 3500);
  });

  // ---------- Orqaga tugmalari ----------

  document.querySelectorAll('[data-back]').forEach((b) => {
    b.addEventListener('click', () => {
      storyToken++;
      closePopup();
      App.stopSpeaking();
      if (b.dataset.back === 'course') openCourse();
      else App.openMenu();
    });
  });

  return { renderMenu, awardXp, openUnit, openCourse, startStory, toast };
})();
