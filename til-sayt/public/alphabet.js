// Rus, nemis, ingliz, turk, arab, polyak, fransuz, ispan alifbosi, yapon kana va xitoy pinyin'i: bosqichma-bosqich harflar, ovozi, o'zbekcha o'qilishi va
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
  // Bosqich ochiq: birinchisi, oldingisi o'tilgan bo'lsa yoki keyingi bosqichlardan biri o'tilgan bo'lsa
  // (yangi bosqich qo'shilganda avval o'tilganlar qulflanib qolmasligi uchun).
  const unlocked = (lang, i) => i === 0 || data(lang).lessons.slice(i - 1).some((l) => isDone(lang, l.id));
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
    typing = null;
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
      button('secondary', "⌨️ So'z yozish mashqi", () => startSpell(reachable(lang))),
      button('secondary', `✍️ Harf yozishni o'rganish (${writtenAll(lang)})`, () => startWrite(null)),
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
    actions.append(
      button('primary big', `✍️ Mashq qilish (${QUESTIONS} savol)`, () => startQuiz(i, lesson.id)),
      button('secondary', `✍️ Harflarni qo'lda yozish${lesson.letters ? '' : ' (takrorlash)'}`, () => startWrite(i)),
      button('secondary', "⌨️ So'z yozish", () => startSpell(i)),
      button('secondary', '← Bosqichlar', renderHome)
    );
    b.appendChild(actions);
  }

  // ---------- Qo'lda yozish ----------

  const allGlyphs = (lang) => data(lang).lessons.flatMap((l) => window.Write.itemsFromLetters(l.letters || []).map((x) => x.glyph));
  const writtenAll = (lang) => {
    const g = [...new Set(allGlyphs(lang))];
    return `${window.Write.writtenCount(lang, g)} / ${g.length}`;
  };

  // i — bosqich (uning harflari), null — ochiq bosqichlardan hali yozilmagan 8 ta harf.
  function startWrite(i) {
    const lang = App.lang();
    const A = data(lang);
    let items;
    let title;
    if (i != null && A.lessons[i].letters) {
      // Bir mashqda ko'pi bilan 10 ta shakl: avval hali yozilmaganlari, tartib bilan.
      const all = window.Write.itemsFromLetters(A.lessons[i].letters);
      const fresh = all.filter((x) => !window.Write.best(lang, x.glyph));
      items = (fresh.length ? fresh : all).slice(0, 10);
      title = A.lessons[i].title;
    } else {
      const upto = A.lessons.slice(0, (i != null ? i : reachable(lang)) + 1);
      const pool = window.Write.itemsFromLetters(upto.flatMap((l) => l.letters || []));
      const fresh = pool.filter((x) => !window.Write.best(lang, x.glyph));
      items = shuffle(fresh.length >= 4 ? fresh : pool).slice(0, 8);
      title = 'Harf yozish';
    }
    view = 'write';
    typing = null;
    $('abcBack').textContent = '← Bosqichlar';
    const back = () => (i != null ? renderLesson(i) : renderHome());
    window.Write.mount(body(), { lang, title, items, onBack: back });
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
    const kinds = quiz && quiz.spell ? ['spell'] : letters.length ? ['letter', 'read', 'listen', 'spell'] : ['read', 'listen', 'spell'];
    const kind = kinds[n % kinds.length];
    if (kind === 'spell') {
      const pool = (quiz && quiz.spell ? L.words : words).filter((w) => spellable(spellText(w)));
      if (pool.length) return { kind, word: pick(pool), hint: "So'zni harflardan yig'ing" };
    }
    if (kind === 'letter') {
      const item = pick(letters);
      const opts = options(item[1], L.letters.map((x) => x[1]));
      if (opts.length >= 2) return { kind, show: item[0], right: item[1], options: opts, say: item[3] && item[3][0], hint: lesson.names ? 'Bu harfning nomi qanday?' : 'Bu harf qanday o\'qiladi?' };
    }
    const w = pick(words);
    if (kind === 'listen') return { kind, say: w[0], right: w[0], options: options(w[0], L.words.map((x) => x[0])), hint: "Eshiting va to'g'ri so'zni tanlang", after: `${w[0]} — [${w[1]}] — ${w[2]}` };
    return { kind: 'read', show: w[0], say: w[0], right: w[1], options: options(w[1], L.words.map((x) => x[1])), hint: "Bu so'z qanday o'qiladi?", meaning: w[2] };
  }

  // ---------- So'z yozish (harflar klaviaturasi) ----------
  // So'zning harflari (+ bir nechta ortiqcha harf) aralashtirib beriladi; o'quvchi ularni
  // bosib so'zni yig'adi. Kompyuterda oddiy klaviaturadan ham yozish mumkin.

  const LETTER_ONLY = /^[\p{L} ]+$/u;
  const spellable = (w) => LETTER_ONLY.test(w) && [...w].length <= 14;
  const lower = (c) => c.toLocaleLowerCase(App.lang() === 'tr' ? 'tr' : undefined);
  // Nima yoziladi: xitoy tilida — pinyin (ohang belgilari bilan), arab tilida — harakatsiz harflar.
  function spellText(w, lang = App.lang()) {
    if (lang === 'zh') return String(w[1]).normalize('NFC');
    if (lang === 'ar') return String(w[0]).normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
    if (lang === 'ja' && /\p{Script=Han}/u.test(w[0])) return ''; // kanji so'zlari kana tugmalari bilan yozilmaydi
    return w[0];
  }
  // Pinyin unlilarining boshqa ohangdagi shakllari (xitoy tilida ortiqcha harf sifatida).
  const TONES = ['āáǎàa', 'ēéěèe', 'īíǐìi', 'ōóǒòo', 'ūúǔùu', 'ǖǘǚǜü'];
  const toneMates = (c) => {
    const row = TONES.find((r) => r.includes(c));
    return row ? [...row].filter((x) => x !== c) : [];
  };

  // Shu tilning barcha harflari (ortiqcha harflar uchun).
  function alphabetChars(lang) {
    const set = new Set();
    for (const l of data(lang).lessons) for (const w of l.words) for (const c of lower(spellText(w, lang))) if (/\p{L}/u.test(c)) set.add(c);
    return [...set];
  }

  // Ochiq bo'lgan eng so'nggi bosqich (shu bosqichgacha bo'lgan so'zlar ishlatiladi).
  function reachable(lang) {
    const A = data(lang);
    const i = A.lessons.findIndex((l) => !isDone(lang, l.id));
    return i < 0 ? A.lessons.length - 1 : i;
  }

  let typing = null; // faol yozish mashqi — klaviatura tugmalarini shu oladi
  document.addEventListener('keydown', (e) => {
    if (!typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if ($('abcScreen').hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      typing.back();
    } else if (e.key.length === 1 && /\p{L}/u.test(e.key)) {
      typing.press(lower(e.key));
    }
  });

  function spellBox(word, onResult) {
    const [text, pron, uz] = word;
    const lang = App.lang();
    const target = [...lower(spellText(word, lang))];
    const box = el('div', 'spell');
    const head = el('div', 'spell-head');
    head.append(el('p', 'spell-uz', lang === 'zh' ? `${text} — «${uz}»` : `«${uz}»`), button('round-btn', '🔊', () => say(text)), button('round-btn', '🐢', () => say(text, true)));
    const hint = el('p', 'spell-hint');
    const hintBtn = button('link-btn', "💡 O'qilishi", () => {
      hint.textContent = `[${pron}]`;
      hintBtn.hidden = true;
    });
    if (lang === 'zh') hintBtn.hidden = true; // xitoy tilida pinyin'ning o'zi javob
    const slots = el('div', 'spell-slots');
    if (App.rtl(lang)) slots.dir = 'rtl';
    const cells = target.map((c) => {
      const cell = el('span', c === ' ' ? 'spell-gap' : 'spell-cell');
      slots.appendChild(cell);
      return cell;
    });
    const keys = el('div', 'spell-keys');
    const letters = target.filter((c) => c !== ' ');
    const want = letters.length <= 4 ? 3 : 4;
    // Xitoy tilida ortiqcha harflar — asosan o'sha unlining boshqa ohanglari (ohangni farqlashni o'rgatadi).
    const mates = lang === 'zh' ? shuffle([...new Set(letters.flatMap(toneMates))].filter((c) => !letters.includes(c))).slice(0, 3) : [];
    const extra = [...mates, ...shuffle(alphabetChars(lang).filter((c) => !letters.includes(c) && !mates.includes(c)))].slice(0, want);
    const tiles = shuffle([...letters, ...extra]).map((c) => {
      const t = button('spell-key', c, () => tap(t));
      t.dataset.c = c;
      keys.appendChild(t);
      return t;
    });
    const typed = []; // { c, tile }
    let done = false;
    const result = el('p', 'spell-result');

    const paint = () => {
      cells.forEach((cell, k) => {
        if (target[k] === ' ') return;
        cell.textContent = typed[k] ? typed[k].c : '';
        cell.classList.toggle('next', k === typed.length);
      });
    };
    const skipSpaces = () => {
      while (typed.length < target.length && target[typed.length] === ' ') typed.push({ c: ' ' });
    };
    function tap(tile) {
      if (done || tile.disabled) return;
      typed.push({ c: tile.dataset.c, tile });
      tile.disabled = true;
      skipSpaces();
      paint();
      if (typed.length >= target.length) check();
    }
    function back() {
      if (done) return;
      while (typed.length && typed[typed.length - 1].c === ' ') typed.pop();
      const last = typed.pop();
      if (last && last.tile) last.tile.disabled = false;
      paint();
    }
    function check() {
      done = true;
      typing = null;
      const ok = typed.map((x) => x.c).join('') === target.join('');
      cells.forEach((cell, k) => {
        if (target[k] === ' ') return;
        cell.classList.remove('next');
        cell.classList.add(typed[k].c === target[k] ? 'ok' : 'bad');
      });
      say(text);
      const shown = lang === 'zh' ? `${text} — ${pron}` : `${text} — [${pron}]`;
      result.textContent = ok ? `✅ To'g'ri! ${shown}` : `To'g'ri yozilishi: ${shown}`;
      result.classList.add(ok ? 'ok' : 'bad');
      onResult(ok);
    }
    const tools = el('div', 'spell-tools');
    tools.append(button('secondary', '⌫ O\'chirish', back), hintBtn);
    box.append(head, hint, slots, keys, tools, result);
    typing = {
      back,
      press: (c) => {
        const t = tiles.find((x) => !x.disabled && x.dataset.c === c);
        if (t) tap(t);
      },
    };
    skipSpaces();
    paint();
    setTimeout(() => say(text), 300);
    return box;
  }

  function startSpell(i) {
    quiz = { i, id: null, n: 0, correct: 0, total: 8, spell: true };
    view = 'quiz';
    $('abcBack').textContent = '← Bosqichlar';
    nextQuestion();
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
    typing = null;
    const q = makeQuestion(quiz.i, quiz.n, Boolean(quiz.id));
    const box = el('div', 'hg-quiz no-tr');
    box.appendChild(el('p', 'hint-left', `Savol ${quiz.n + 1} / ${quiz.total} · ${q.hint}`));
    if (q.kind === 'spell') {
      box.appendChild(
        spellBox(q.word, (ok) => {
          if (ok) quiz.correct++;
          quiz.n++;
          setTimeout(nextQuestion, ok ? 1400 : 2800);
        })
      );
      b.appendChild(box);
      return;
    }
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
    typing = null;
    const passed = quiz.correct >= (quiz.id ? PASS : Math.ceil(quiz.total * 0.75));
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
      if (quiz.correct) window.Practice.awardXp(quiz.correct * 2, quiz.spell ? "So'z yozish" : 'Harf testi');
      const { i, spell } = quiz;
      actions.appendChild(button('primary', spell ? "🔁 Yana yozish" : '🔁 Yana test', () => (spell ? startSpell(i) : startQuiz(i, null))));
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
