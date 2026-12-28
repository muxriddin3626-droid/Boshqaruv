(async function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
  const groups = {};
  for (const [id, t] of Object.entries(THEMES)) {
    if (!groups[t.group]) {
      groups[t.group] = el('div', 'cat');
      $('cat').append(el('h3', 'grp', t.group), groups[t.group]);
    }
    const demo = `/t/namuna?dizayn=${id}`;
    const pic = Object.assign(el('a', 'pic'), { href: demo });
    pic.append(Object.assign(new Image(360, 640), { loading: 'lazy', src: `/img/thumb-${id}.webp`, alt: `${t.name} dizayni muqovasi` }));
    const acts = el('div', 'acts');
    acts.append(Object.assign(el('a', 'open', "Ko'rish"), { href: demo }), Object.assign(el('a', 'open main', 'Tanlash'), { href: `/yangi?dizayn=${id}` }));
    const c = el('article');
    c.append(pic, el('h4', '', t.name), acts);
    groups[t.group].append(c);
  }
  const cfg = await fetch('/api/config').then((r) => r.json()).catch(() => ({}));
  if (cfg.price) {
    $('price').textContent = `${String(cfg.price).replace(/\B(?=(\d{3})+$)/g, ' ')} so'm`;
    $('payStep').hidden = false;
  }
  if (cfg.contact) {
    $('contact').textContent = `Savollar uchun: ${cfg.contact}`;
    $('contact').hidden = false;
  }
})();
