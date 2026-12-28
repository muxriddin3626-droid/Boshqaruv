(async function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
  for (const [id, name] of [['bordo', 'Bordo'], ['zumrad', 'Zumrad'], ['tun', 'Tun'], ['shampan', 'Shampan']]) {
    const c = el('article');
    const demo = `/t/namuna?dizayn=${id}`;
    const pic = el('a', id === 'shampan' ? 'pic light' : 'pic');
    pic.href = demo;
    pic.style.backgroundImage = `url(/img/silk-${id}.webp)`;
    pic.append(Object.assign(new Image(72, 72), { src: '/img/seal.webp', alt: '' }), 'Jasur va Malika');
    const acts = el('div', 'acts');
    acts.append(Object.assign(el('a', 'open', "Ko'rish"), { href: demo }), Object.assign(el('a', 'open main', 'Tanlash'), { href: `/yangi?dizayn=${id}` }));
    c.append(pic, el('h3', '', name), acts);
    $('cat').append(c);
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
