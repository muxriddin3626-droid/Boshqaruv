// Lug'at kitobi: bazadagi barcha so'zlar (mavzular bo'yicha), o'rganilgan va qidirilgan so'zlar bir joyda. So'zni bossangiz — ovozda
// aytiladi va o'zbekcha harflarda qanday o'qilishi (urg'u bilan) ko'rsatiladi. Yangi so'zni
// o'zbekcha yoki o'rganilayotgan tilda qidirish mumkin.
window.Dict = (() => {
  const App = window.App;
  const Learn = window.Learn;
  const T = window.THEMES;
  const $ = (id) => document.getElementById(id);
  const MAX_CACHE = 500;
  const PAGE = 100;

  const cacheKey = (lang) => `tu-dict-${lang}`;
  const loadCache = (lang) => window.Store.get(cacheKey(lang), {});
  const norm = (w) => Learn.norm(String(w || ''));
  const pending = new Map();
  let filter = 'all';
  let query = '';
  let shown = PAGE;

  // So'zning o'zbekcha harflarda o'qilishi (koreyschada Hangul jadvali bo'yicha).
  const readOf = (lang, w) =>
    lang === 'ko' ? (window.Hangul ? window.Hangul.translit(String(w)) : '') : window.Reading ? window.Reading.reading(lang, w) : '';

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

  const say = (text, slow) => App.speak([{ lang: App.lang(), text, slow }]);

  function remember(lang, q, entry) {
    const all = loadCache(lang);
    const k = norm(entry.word);
    all[k] = { ...entry, at: Date.now() };
    if (norm(q) !== k) all[`?${norm(q)}`] = { alias: k };
    const keys = Object.keys(all);
    if (keys.length > MAX_CACHE) keys.sort((a, b) => (all[a].at || 0) - (all[b].at || 0)).slice(0, keys.length - MAX_CACHE).forEach((x) => delete all[x]);
    window.Store.set(cacheKey(lang), all);
  }

  function cached(lang, q) {
    const all = loadCache(lang);
    const hit = all[norm(q)] || all[`?${norm(q)}`];
    return hit && hit.alias ? all[hit.alias] || null : hit || null;
  }

  // Serverdan maqola (aytilishi bilan); bir xil so'rov ikki marta yuborilmaydi.
  function lookup(lang, q) {
    const hit = cached(lang, q);
    if (hit && hit.pron) return Promise.resolve(hit);
    const k = `${lang}|${norm(q)}`;
    if (!pending.has(k)) {
      pending.set(
        k,
        App.postJson('/api/dict', { lang, word: q })
          .then((r) => {
            if (r.found) remember(lang, q, r);
            return r;
          })
          .finally(() => pending.delete(k))
      );
    }
    return pending.get(k);
  }

  // Bazadagi barcha so'zlar serverdan bir marta olinadi (1 kun saqlanadi).
  const bankKey = (lang) => `tu-dictbank-${lang}`;
  const bankMem = {};
  const bankLoading = {};
  function bankWords(lang) {
    if (bankMem[lang]) return bankMem[lang];
    const saved = window.Store.get(bankKey(lang), null);
    if (saved && saved.words && Date.now() - saved.at < 864e5) return (bankMem[lang] = saved.words);
    return saved && saved.words ? saved.words : [];
  }
  function loadBank(lang) {
    if (bankMem[lang] || bankLoading[lang]) return bankLoading[lang] || Promise.resolve();
    const saved = window.Store.get(bankKey(lang), null);
    if (saved && saved.words && Date.now() - saved.at < 864e5) {
      bankMem[lang] = saved.words;
      return Promise.resolve();
    }
    bankLoading[lang] = App.postJson('/api/dict/all', { lang })
      .then((r) => {
        if (!r || !Array.isArray(r.words)) return;
        bankMem[lang] = r.words;
        window.Store.set(bankKey(lang), { at: Date.now(), words: r.words });
        if (App.lang() === lang) {
          renderCard();
          if (view === 'list' && !$('dictScreen').hidden) renderList();
        }
      })
      .catch(() => {})
      .finally(() => delete bankLoading[lang]);
    return bankLoading[lang];
  }

  // Hamma so'zlar: baza, lug'at to'plamlari, takrorlash daftari va qidirilganlar.
  // «mine» — o'quvchining o'z so'zlari (yodlagan, daftardagi yoki qidirgan).
  function allWords(lang) {
    const map = new Map();
    const add = (w, src) => {
      const k = norm(w.word);
      if (!k || !w.translation) return;
      const prev = map.get(k);
      if (prev) {
        prev.src.add(src);
        if (src !== 'bank' && !src.startsWith('b:')) prev.src.add('mine');
        prev.example = prev.example || w.example || '';
        prev.example_uz = prev.example_uz || w.example_uz || '';
        return;
      }
      const tags = new Set([src]);
      if (src !== 'bank' && !src.startsWith('b:')) tags.add('mine');
      map.set(k, { word: String(w.word).trim(), translation: String(w.translation).trim(), example: w.example || '', example_uz: w.example_uz || '', src: tags });
    };
    const vocab = App.loadStored(`tu-vocab-${lang}`) || {};
    for (const [id, th] of Object.entries(vocab)) for (const p of th.packs || []) for (const w of p.words || []) add(w, `t:${id}`);
    for (const c of Learn.deckList(lang)) if (c.kind !== 'mistake' && String(c.word).split(/\s+/).length <= 3) add(c, c.level >= Learn.LEARNED_LEVEL ? 'learned' : 'deck');
    for (const [k, e] of Object.entries(loadCache(lang))) if (!k.startsWith('?') && e.word) add(e, 'search');
    for (const [word, translation, theme] of bankWords(lang)) {
      add({ word, translation }, 'bank');
      map.get(norm(word)).src.add(`t:${theme}`);
    }
    return [...map.values()].sort((a, b) => a.word.localeCompare(b.word, lang));
  }

  function renderCard() {
    const lang = App.lang();
    if (!lang) return;
    loadBank(lang);
    const n = allWords(lang).length;
    $('dictCount').textContent = n ? String(n) : '';
    $('dictDesc').textContent = n ? `${n} ta so'z, 26 mavzu · bosing — qanday aytilishini eshiting` : "So'z qidiring — aytilishi va misoli bilan";
  }

  // ---------- Ro'yxat ----------

  function renderList() {
    const lang = App.lang();
    const body = $('dictBody');
    body.textContent = '';
    $('dictBack').textContent = '← Menyu';
    view = 'list';
    const words = allWords(lang);
    $('dictScore').textContent = words.length ? `${words.length} ta` : '';

    const form = el('form', 'dict-search');
    const input = el('input');
    input.type = 'search';
    input.placeholder = `So'z yozing: o'zbekcha yoki ${App.tutor().lang}`;
    input.value = query;
    input.setAttribute('aria-label', "So'z qidirish");
    input.autocomplete = 'off';
    form.append(input, button('primary', '🔎', () => form.requestSubmit()));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) openEntry({ word: q }, { search: true });
    });
    input.addEventListener('input', () => {
      query = input.value;
      shown = PAGE;
      paintRows();
    });
    body.appendChild(form);

    // Filtrlar: hammasi, yodlanganlar, qidirilganlar va mavzular.
    const chips = el('div', 'dict-chips');
    const mine = words.filter((w) => w.src.has('mine')).length;
    const opts = [['all', `📖 Hammasi (${words.length})`]];
    if (mine) opts.push(['mine', `⭐ Mening so'zlarim (${mine})`]);
    if (words.some((w) => w.src.has('learned'))) opts.push(['learned', '✅ Yodlangan']);
    if (words.some((w) => w.src.has('search'))) opts.push(['search', '🔎 Qidirilgan']);
    const themes = new Set(words.flatMap((w) => [...w.src].filter((s) => s.startsWith('t:'))));
    for (const t of T.THEMES) if (themes.has(`t:${t.id}`)) opts.push([`t:${t.id}`, `${t.icon} ${t.title}`]);
    if (!opts.some((o) => o[0] === filter)) filter = 'all';
    for (const [id, label] of opts) {
      const b = button(`pill${id === filter ? ' active' : ''}`, label, () => {
        filter = id;
        shown = PAGE;
        renderList();
      });
      chips.appendChild(b);
    }
    if (words.length) body.appendChild(chips);

    const list = el('ul', 'dict-list');
    const more = el('div', 'dict-more');
    body.append(list, more);

    function paintRows() {
      list.textContent = '';
      more.textContent = '';
      const q = norm(query);
      const rows = words.filter(
        (w) => (filter === 'all' || w.src.has(filter)) && (!q || norm(w.word).includes(q) || norm(w.translation).includes(q))
      );
      if (!words.length) {
        list.appendChild(el('li', 'dict-empty', "Hali so'zlaringiz yo'q. Yuqorida istalgan so'zni qidiring yoki «📚 Lug'at — so'z yodlash»da to'plam yodlang — so'zlar shu yerga yig'iladi."));
      } else if (!rows.length) {
        list.appendChild(el('li', 'dict-empty', query.trim() ? `Ro'yxatda «${query.trim()}» yo'q.` : "Bu bo'limda so'z yo'q."));
      }
      for (const w of rows.slice(0, shown)) {
        const li = el('li', 'dict-row');
        const b = el('button', 'dict-item');
        b.type = 'button';
        const hit = cached(lang, w.word);
        const left = el('span', 'dict-word');
        const read = hit && hit.pron ? hit.pron : readOf(lang, w.word);
        left.append(el('b', '', w.word), el('small', 'dict-pron', read ? `[${read}]` : ''));
        b.append(left, el('span', 'dict-tr', w.translation), el('span', 'dict-play', '🔊'));
        b.addEventListener('click', () => openEntry(w));
        li.appendChild(b);
        list.appendChild(li);
      }
      if (rows.length > shown) {
        more.appendChild(
          button('secondary', `Yana ${Math.min(PAGE, rows.length - shown)} ta ko'rsatish`, () => {
            shown += PAGE;
            paintRows();
          })
        );
      }
      if (query.trim() && !rows.some((w) => norm(w.word) === norm(query))) {
        more.appendChild(button('primary', `🔎 «${query.trim()}» ni lug'atdan qidirish`, () => openEntry({ word: query.trim() }, { search: true })));
      }
    }
    paintRows();
  }

  // ---------- So'z maqolasi ----------

  let view = 'list';
  async function openEntry(w, { search = false } = {}) {
    const lang = App.lang();
    view = 'entry';
    const body = $('dictBody');
    body.textContent = '';
    $('dictBack').textContent = "← Ro'yxat";
    const card = el('div', 'dict-entry');
    body.appendChild(card);
    // Ro'yxatdagi so'z — darhol aytiladi; aytilishi serverdan keyin keladi.
    if (!search) say(w.word);
    const head = el('div', 'de-head');
    const word = el('h2', 'de-word', w.word);
    const pron = el('p', 'de-pron', '…');
    head.append(word, pron);
    const tr = el('p', 'de-tr', w.translation || '');
    const note = el('p', 'de-note');
    const ctl = el('div', 'control-row');
    ctl.append(button('round-btn', '🔊', () => say(word.textContent)), button('round-btn', '🐢', () => say(word.textContent, true)));
    const ex = el('div', 'de-ex');
    const extra = el('div', 'de-extra');
    card.append(head, ctl, tr, note, ex, extra);

    const fill = (e) => {
      word.textContent = e.word || w.word;
      const read = e.pron || readOf(lang, e.word || w.word);
      pron.textContent = read ? `[ ${read} ]` : '';
      pron.title = "O'zbekcha harflarda o'qilishi. KATTA harflar — urg'uli bo'g'in";
      tr.textContent = w.translation || e.translation || '';
      note.textContent = e.note || '';
      note.hidden = !e.note;
      ex.textContent = '';
      const exText = w.example || e.example;
      const exUz = w.example_uz || e.example_uz;
      if (exText) {
        const line = el('button', 'de-ex-line');
        line.type = 'button';
        line.append(el('span', '', `🔊 ${exText}`), el('small', '', exUz || ''));
        line.addEventListener('click', () => say(exText));
        ex.appendChild(line);
      }
      extra.textContent = '';
      const key = norm(word.textContent);
      const inDeck = Learn.deckList(lang).some((c) => c.key === key);
      const add = button('secondary', inDeck ? '✅ Takrorlash daftarida' : '➕ Takrorlashga qo\'shish', () => {
        Learn.addWord(lang, word.textContent, tr.textContent);
        add.textContent = '✅ Takrorlash daftarida';
        add.disabled = true;
        window.Practice.toast("➕ Daftarga qo'shildi — takrorlashda chiqadi");
      });
      add.disabled = inDeck;
      extra.appendChild(add);
      if (window.Mnemo && tr.textContent) extra.appendChild(window.Mnemo.box(lang, word.textContent, tr.textContent));
    };

    const hit = cached(lang, w.word);
    if (hit && hit.pron) return fill(hit);
    try {
      const e = await lookup(lang, w.word);
      if (view !== 'entry') return;
      if (!e.found) {
        if (search) {
          pron.textContent = '';
          tr.textContent = `«${w.word}» lug'atda topilmadi. Yozilishini tekshiring.`;
          ctl.hidden = true;
          return;
        }
        return fill({ ...w, pron: '' });
      }
      fill(e);
      if (search) say(e.word);
    } catch (err) {
      pron.textContent = '';
      note.textContent = err.message;
      if (!search) fill({ ...w, pron: '' });
    }
  }

  function open() {
    loadBank(App.lang());
    query = '';
    filter = 'all';
    shown = PAGE;
    renderList();
    App.show('dict');
  }

  $('dictCard').addEventListener('click', open);
  $('dictBack').addEventListener('click', () => {
    if (view === 'entry') renderList();
    else App.openMenu();
  });

  return { open, renderCard, lookup };
})();
