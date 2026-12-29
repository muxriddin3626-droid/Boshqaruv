(async function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
  const groups = {};
  // Tadbir bo'limlari. Havolasi ham bor: /#tugilgan
  const tabs = {};
  function show(id) {
    for (const k in tabs) tabs[k].setAttribute('aria-pressed', k === id);
    for (const e of $('cat').children) e.hidden = e.dataset.event !== id;
  }
  for (const [id, e] of Object.entries(Events.EVENTS)) {
    tabs[id] = Object.assign(el('button', 'tab', e.name), { type: 'button', onclick: () => {
      show(id);
      history.replaceState(null, '', `#${id}`);
    } });
    $('tabs').append(tabs[id]);
  }
  for (const [id, t] of Object.entries(THEMES)) {
    const ev = Events.id(id);
    if (!groups[t.group]) {
      groups[t.group] = el('div', 'cat');
      const h = el('h3', 'grp', t.group);
      if (ev !== 'nikoh') h.className = 'grp yakka'; // bo'lim nomi tugmada yozilgan
      h.dataset.event = groups[t.group].dataset.event = ev;
      $('cat').append(h, groups[t.group]);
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
  const fromUrl = () => show(tabs[location.hash.slice(1)] ? location.hash.slice(1) : 'nikoh');
  addEventListener('hashchange', () => location.hash !== '#dizaynlar' && fromUrl());
  fromUrl();
  if (tabs[location.hash.slice(1)]) $('dizaynlar').scrollIntoView();
  const cfg = await fetch('/api/config').then((r) => r.json()).catch(() => ({}));
  if (cfg.price) {
    $('price').textContent = `${String(cfg.price).replace(/\B(?=(\d{3})+$)/g, ' ')} so'm`;
    $('payStep').hidden = false;
  }
  Contact.show($('contact'), cfg.contact);
})();
