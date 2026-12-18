// Rus, nemis va ingliz alifbosi: bosqichma-bosqich harflar, ovozi, o'zbekcha o'qilishi va
// harf testi (koreys tili uchun alohida «Hangul» bo'limi bor). Ma'lumot: alphabet-data.js.
window.Alphabet = (() => {
  const App = window.App;
  const $ = (id) => document.getElementById(id);
  const PASS = 6;
  const QUESTIONS = 8;

  const data = (lang = App.lang()) => window.ALPHABET[lang] || null;
  const key = (lang) => `tu-abc-${lang}`;
  const progress = (lang) => (App.loadStored(key(lang)) || {}).done || {};
  const isDone = (lang, id) => Boolean(progress(lang)[id]);
  const unlocked = (lang, i) => i === 0 || isDone(lang, data(lang).lessons[i - 1].id);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => arr.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const say = (text, slow) => App.speak([{ lang: App.lang(), text, slow }]);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(cls, text, onClick) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  const body = () => $('abcBody');

  // i-bosqichgacha o'rganilgan harflar va so'zlar.
  function learned(i) {
    const upto = data().lessons.slice(0, i + 1);
    return { letters: upto.flatMap((l) => l.letters || []), words: upto.flatMap((l) => l.words) };
  }

  // Harf kartasi bosilganda: ingliz tilida — harf nomi, keyin misol so'z; boshqalarda — misol so'z.
  async function playLetter(lesson, [letter, , , ex]) {
    if (lesson.names) await say(letter.split(' ')[0]);
    if (ex && ex[0]) await say(ex[0]);
  }

  // ---------- Bosh sahifa ----------

  function renderHome() {
    const lang = App.lang();
    const A = data(lang);
    const b = body();
    b.textContent = '';
    $('abcTitle').textContent = `🔤 ${A.name}`;
    $('abcBack').textContent = '← Menyu';
    view = 'home';
    const done = A.lessons.filter((l) => isDone(lang, l.id)).length;
    const intro = el('div', 'hg-intro');
    intro.appendChild(el('p', '', A.intro));
    const bar = el('div', 'xp-bar');
    const fill = el('div', 'xp-fill');
    fill.style.width = `${Math.round((done / A.lessons.length) * 100)}%`;
    bar.appendChild(fill);
    intro.append(bar, el('p', 'hint-left', `${done} / ${A.lessons.length} bosqich o'tildi`));
    b.appendChild(intro);

    const list = el('div', 'hg-lessons');
    A.lessons.forEach((lesson, i) => {
      const open = unlocked(lang, i);
      const item = el('button', `hg-lesson${isDone(lang, lesson.id) ? ' done' : ''}${open ? '' : ' locked'}`);
      item.type = 'button';
      const text = el('span', 'act-text');
      const preview = lesson.letters ? lesson.letters.map((x) => x[0].split(' ')[0]).join(' ') : lesson.words.slice(0, 3).map((w) => w[0]).join(', ');
      text.append(el('span', 'act-title', `${i + 1}. ${lesson.title}`), el('span', 'hg-preview no-tr', preview));
      item.append(el('span', 'act-icon', lesson.icon), text, el('span', 'hg-state', isDone(lang, lesson.id) ? '✅' : open ? '▶' : '🔒'));
      item.addEventListener('click', () => (open ? renderLesson(i) : window.Practice.toast("Avval oldingi bosqichni o'ting 🙂")));
      list.appendChild(item);
    });
    b.appendChild(list);

    const extra = el('div', 'hg-extra');
    extra.append(
      button('primary big', `🎙️ ${App.tutor().name} bilan ovozli harflar darsi`, () => App.startLesson({ topic: 'alphabet' })),
      button('secondary', '📋 Barcha harflar jadvali', renderTable),
      button('secondary', '🎯 Aralash harf testi', () => startQuiz(A.lessons.length - 1, null))
    );
    b.appendChild(extra);
  }

  // ---------- Jadval ----------

  function renderTable() {
    const A = data();
    const b = body();
    b.textContent = '';
    window.scrollTo(0, 0);
    view = 'table';
    $('abcBack').textContent = '← Bosqichlar';
    b.appendChild(el('p', 'hint-left', "Harfni bosing — ovozini eshitasiz."));
    for (const lesson of A.lessons.filter((l) => l.letters)) {
      const box = el('section', 'hg-group');
      box.appendChild(el('h2', '', `${lesson.icon} ${lesson.title}`));
      const grid = el('div', 'hg-grid no-tr');
      for (const item of lesson.letters) {
        const cell = el('button', 'hg-letter');
        cell.type = 'button';
        cell.append(el('span', 'hg-jamo', item[0]), el('span', 'hg-sound', item[1]), el('span', 'hg-syl', item[3] ? item[3][0] : ''));
        cell.addEventListener('click', () => playLetter(lesson, item));
        grid.appendChild(cell);
      }
      box.appendChild(grid);
      b.appendChild(box);
    }
  }

  // ---------- Bosqich ----------

  function renderLesson(i) {
    const lesson = data().lessons[i];
    const b = body();
    b.textContent = '';
    window.scrollTo(0, 0);
    view = 'lesson';
    $('abcBack').textContent = '← Bosqichlar';
    b.appendChild(el('h1', 'hg-title', `${lesson.icon} ${i + 1}-bosqich: ${lesson.title}`));
    const intro = el('div', 'hg-intro');
    intro.append(el('p', '', lesson.intro), el('p', 'hint-left', 'Kartani bosing — ovozini eshitasiz. Ovoz chiqarib takrorlang!'));
    b.appendChild(intro);

    if (lesson.letters) {
      const box = el('section', 'hg-group');
      box.appendChild(el('h2', '', lesson.names ? 'Harflar va nomlari' : 'Yangi harflar'));
      const grid = el('div', 'hg-cards no-tr');
      for (const item of lesson.letters) {
        const [letter, sound, tip, ex] = item;
        const card = el('button', 'hg-card');
        card.type = 'button';
        const t = el('span', 'hg-card-text');
        t.append(el('b', '', lesson.names ? `nomi: «${sound}»` : `«${sound}»`), el('span', '', tip === `«${sound}»` ? '' : tip), el('span', 'hg-syl', ex && ex[0] ? `🔊 ${ex[0]}` : ''));
        card.append(el('span', 'hg-jamo abc-letter', letter), t);
        card.addEventListener('click', () => playLetter(lesson, item));
        grid.appendChild(card);
      }
      box.appendChild(grid);
      b.appendChild(box);
    }
    if (lesson.rules) {
      const box = el('section', 'hg-group');
      box.appendChild(el('h2', '', 'Qoidalar'));
      const list = el('div', 'abc-rules');
      for (const [rule, ex] of lesson.rules) {
        const r = el('div', 'abc-rule');
        r.append(el('b', '', rule), el('span', 'no-tr', ex));
        list.appendChild(r);
      }
      box.appendChild(list);
      b.appendChild(box);
    }

    const ex = el('section', 'hg-group');
    ex.appendChild(el('h2', '', "So'zlar"));
    const words = el('div', 'hg-words no-tr');
    for (const [w, pron, uz] of lesson.words) {
      const item = el('button', 'hg-word');
      item.type = 'button';
      item.append(el('b', '', w), el('span', 'hg-word-tr', `[${pron}]`), el('span', 'muted', uz));
      item.addEventListener('click', () => say(w));
      words.appendChild(item);
    }
    ex.appendChild(words);
    b.appendChild(ex);

    const actions = el('div', 'end-actions');
    actions.append(button('primary big', `✍️ Mashq qilish (${QUESTIONS} savol)`, () => startQuiz(i, lesson.id)), button('secondary', '← Bosqichlar', renderHome));
    b.appendChild(actions);
  }

  // ---------- Mashq ----------
  // Savol turlari: «letter» — harf → o'qilishi; «read» — so'z → o'qilishi; «listen» — eshitib, so'zni tanlash.

  let quiz = null;
  let view = 'home';

  function options(right, pool, n = 4) {
    const set = new Set([right]);
    for (const x of shuffle(pool)) {
      if (set.size >= n) break;
      set.add(x);
    }
    return shuffle([...set]);
  }

  function makeQuestion(i, n, lessonOnly) {
    const L = learned(i);
    const lesson = data().lessons[i];
    const letters = lessonOnly && lesson.letters ? lesson.letters : L.letters;
    const words = lessonOnly ? lesson.words : L.words;
    const kinds = letters.length ? ['letter', 'read', 'listen'] : ['read', 'listen'];
    const kind = kinds[n % kinds.length];
    if (kind === 'letter') {
      const item = pick(letters);
      const opts = options(item[1], L.letters.map((x) => x[1]));
      if (opts.length >= 2) return { kind, show: item[0], right: item[1], options: opts, say: item[3] && item[3][0], hint: lesson.names ? 'Bu harfning nomi qanday?' : 'Bu harf qanday o\'qiladi?' };
    }
    const w = pick(words);
    if (kind === 'listen') return { kind, say: w[0], right: w[0], options: options(w[0], L.words.map((x) => x[0])), hint: "Eshiting va to'g'ri so'zni tanlang", after: `${w[0]} — [${w[1]}] — ${w[2]}` };
    return { kind: 'read', show: w[0], say: w[0], right: w[1], options: options(w[1], L.words.map((x) => x[1])), hint: "Bu so'z qanday o'qiladi?", meaning: w[2] };
  }

  function startQuiz(i, id) {
    quiz = { i, id, n: 0, correct: 0, total: id ? QUESTIONS : 10 };
    view = 'quiz';
    $('abcBack').textContent = '← Bosqichlar';
    nextQuestion();
  }

  function nextQuestion() {
    const b = body();
    b.textContent = '';
    if (quiz.n >= quiz.total) return finishQuiz();
    const q = makeQuestion(quiz.i, quiz.n, Boolean(quiz.id));
    const box = el('div', 'hg-quiz no-tr');
    box.appendChild(el('p', 'hint-left', `Savol ${quiz.n + 1} / ${quiz.total} · ${q.hint}`));
    const big = button(`hg-big${q.show && q.show.length > 3 ? ' word' : ''}`, q.kind === 'listen' ? '🔊' : q.show, () => q.say && say(q.say));
    box.appendChild(big);
    if (q.meaning) box.appendChild(el('p', 'hint-left', `Ma'nosi: ${q.meaning}`));
    if (q.kind === 'listen') setTimeout(() => say(q.say), 300);
    const grid = el('div', 'options');
    for (const opt of q.options) {
      const o = button('option', q.kind === 'listen' ? opt : q.kind === 'read' ? `[${opt}]` : opt, () => {
        if (grid.dataset.done) return;
        grid.dataset.done = '1';
        const ok = opt === q.right;
        if (ok) quiz.correct++;
        o.classList.add(ok ? 'correct' : 'wrong');
        grid.querySelectorAll('.option').forEach((x) => x.dataset.v === q.right && x.classList.add('correct'));
        if (q.kind !== 'listen' && q.say) say(q.say);
        if (q.after && !ok) box.appendChild(el('p', 'hint-left', q.after));
        quiz.n++;
        setTimeout(nextQuestion, ok ? 1100 : 2300);
      });
      o.dataset.v = opt;
      grid.appendChild(o);
    }
    box.appendChild(grid);
    b.appendChild(box);
  }

  function finishQuiz() {
    const lang = App.lang();
    const A = data(lang);
    const b = body();
    const box = el('div', 'hg-quiz');
    const passed = quiz.correct >= (quiz.id ? PASS : 8);
    box.append(el('div', 'hg-big', passed ? '🎉' : '💪'), el('h2', '', `${quiz.correct} / ${quiz.total} to'g'ri`));
    const actions = el('div', 'end-actions');
    if (quiz.id) {
      const lesson = A.lessons[quiz.i];
      if (passed) {
        const first = !isDone(lang, lesson.id);
        const saved = App.loadStored(key(lang)) || {};
        App.store(key(lang), { ...saved, done: { ...(saved.done || {}), [lesson.id]: Math.max(quiz.correct, progress(lang)[lesson.id] || 0) } });
        window.Practice.awardXp(first ? 15 + quiz.correct : quiz.correct, 'Alifbo');
        window.dispatchEvent(new CustomEvent('tu:done', { detail: { kind: 'alphabet', lesson: lesson.id } }));
        const next = A.lessons[quiz.i + 1];
        box.appendChild(el('p', 'hint-left', next ? `Bosqich o'tildi! Keyingisi: ${next.icon} ${next.title}` : `Tabriklaymiz! ${A.name}ni o'rgandingiz — endi ${App.tutor().name} bilan darsda o'qib ko'ring!`));
        const i = quiz.i;
        if (next) actions.appendChild(button('primary', '➡️ Keyingi bosqich', () => renderLesson(i + 1)));
      } else {
        box.appendChild(el('p', 'hint-left', `O'tish uchun kamida ${PASS} ta to'g'ri javob kerak. Harflarni yana bir ko'rib chiqing.`));
        const { i, id } = quiz;
        actions.append(button('primary', '🔁 Qayta mashq', () => startQuiz(i, id)), button('secondary', "👀 Harflarni ko'rish", () => renderLesson(i)));
      }
    } else {
      if (quiz.correct) window.Practice.awardXp(quiz.correct * 2, 'Harf testi');
      const { i } = quiz;
      actions.appendChild(button('primary', '🔁 Yana test', () => startQuiz(i, null)));
    }
    actions.appendChild(button('secondary', '← Bosqichlar', renderHome));
    box.appendChild(actions);
    b.appendChild(box);
  }

  // ---------- Menyu ----------

  function renderMenu(lang) {
    const A = data(lang);
    const card = $('abcCard');
    card.hidden = !A;
    if (!A) return;
    const done = A.lessons.filter((l) => isDone(lang, l.id)).length;
    $('abcCardTitle').textContent = A.name;
    $('abcCardDesc').textContent = done >= A.lessons.length ? "✅ O'tildi — takrorlash va harf testi" : `${A.lessons.length} bosqich: harflar, ovozi va o'qilishi`;
    $('abcCardCount').textContent = `${done}/${A.lessons.length}`;
  }

  function open() {
    renderHome();
    App.show('abc');
  }

  // Bugungi dars rejasi uchun: o'tilmagan birinchi bosqich.
  function nextLesson(lang = App.lang()) {
    const A = data(lang);
    if (!A) return null;
    const i = A.lessons.findIndex((l) => !isDone(lang, l.id));
    return i < 0 ? null : { index: i, title: A.lessons[i].title };
  }

  function openLesson(i) {
    App.show('abc');
    renderHome();
    renderLesson(i);
  }

  $('abcCard').addEventListener('click', open);
  $('abcBack').addEventListener('click', () => {
    if (view === 'home') App.openMenu();
    else if (view === 'quiz' && quiz && quiz.n < quiz.total && !confirm("Mashqni to'xtatasizmi?")) return;
    else renderHome();
  });

  return { open, renderMenu, nextLesson, openLesson };
})();
