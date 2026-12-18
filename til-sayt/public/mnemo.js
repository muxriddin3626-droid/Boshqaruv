// So'zni eslab qolish yo'li (mnemonika): talaffuzga o'xshash o'zbekcha so'z va kulgili sahna.
// Natija serverdagi umumiy omborda va o'quvchining brauzerida saqlanadi.
window.Mnemo = (() => {
  const MAX = 400;
  const storeKey = (lang) => `tu-mnemo-${lang}`;
  const pending = new Map();
  const norm = (s) => String(s || '').trim().toLowerCase();

  const load = (lang) => window.Store.get(storeKey(lang), {});

  function remember(lang, word, data) {
    const all = load(lang);
    all[norm(word)] = { ...data, t: Date.now() };
    const keys = Object.keys(all);
    if (keys.length > MAX) keys.sort((a, b) => all[a].t - all[b].t).slice(0, keys.length - MAX).forEach((k) => delete all[k]);
    window.Store.set(storeKey(lang), all);
  }

  const cached = (lang, word) => load(lang)[norm(word)] || null;

  function get(lang, word, translation) {
    const hit = cached(lang, word);
    if (hit) return Promise.resolve(hit);
    const k = `${lang}|${norm(word)}`;
    if (!pending.has(k)) {
      pending.set(
        k,
        window.App.postJson('/api/mnemo', { lang, word, translation })
          .then((data) => {
            remember(lang, word, data);
            return data;
          })
          .finally(() => pending.delete(k))
      );
    }
    return pending.get(k);
  }

  // *so'z* — ajratib ko'rsatiladi.
  function paint(target, data) {
    target.textContent = '';
    const head = document.createElement('b');
    head.textContent = `🧠 ${data.emoji || ''} ${data.sound ? `(${data.sound})` : ''}`.trim();
    target.appendChild(head);
    const p = document.createElement('span');
    String(data.hook || '').split(/(\*[^*]+\*)/).forEach((part) => {
      if (/^\*[^*]+\*$/.test(part)) {
        const m = document.createElement('mark');
        m.textContent = part.slice(1, -1);
        p.appendChild(m);
      } else p.appendChild(document.createTextNode(part));
    });
    target.appendChild(p);
  }

  // Eslab qolish yo'li bloki. auto — darhol yuklanadi; aks holda tugma bosilganda.
  function box(lang, word, translation, { auto = false } = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'mnemo';
    const hit = cached(lang, word);
    const fetchIt = () => {
      wrap.textContent = '';
      wrap.classList.add('loading');
      wrap.textContent = "🧠 Eslab qolish yo'li tayyorlanmoqda...";
      get(lang, word, translation)
        .then((data) => {
          wrap.classList.remove('loading');
          paint(wrap, data);
        })
        .catch(() => {
          wrap.classList.remove('loading');
          wrap.textContent = '';
          wrap.appendChild(btn());
        });
    };
    const btn = () => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mnemo-btn';
      b.textContent = "🧠 Eslab qolish yo'li";
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        fetchIt();
      });
      return b;
    };
    if (hit) paint(wrap, hit);
    else if (auto) fetchIt();
    else wrap.appendChild(btn());
    return wrap;
  }

  return { get, box, cached };
})();
