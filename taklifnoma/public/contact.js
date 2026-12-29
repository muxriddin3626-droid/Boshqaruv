// "Savollar uchun" qatori: @nom Telegramni, telefon raqam qo'ng'iroqni ochadi, boshqa matn o'z holicha qoladi
(function (root) {
  'use strict';
  function href(s) {
    const tg = /^(?:@|(?:https?:\/\/)?t\.me\/)([a-z]\w{4,31})\/?$/i.exec(s.trim());
    if (tg) return `https://t.me/${tg[1]}`;
    const n = s.replace(/[\s()-]/g, '');
    if (/^\+?\d{9,15}$/.test(n)) return `tel:${n.length === 9 ? `+998${n}` : n.replace(/^\+?/, '+')}`;
    return '';
  }
  // "@nom +998 20 000 63 49" kabi matn bo'laklarga ajratiladi, har biri o'z havolasi bilan
  const parts = (s) => s.split(/((?:@|(?:https?:\/\/)?t\.me\/)[a-z]\w{4,31}|\+?\d[\d\s()-]{7,18}\d)/i).filter(Boolean).map((t) => [t, href(t)]);
  function show(box, s) {
    box.hidden = !s;
    if (!s) return;
    box.replaceChildren('Savollar uchun: ', ...parts(s).map(([t, url]) => {
      if (!url) return t;
      const a = Object.assign(document.createElement('a'), { textContent: t, href: url });
      if (url.startsWith('https')) Object.assign(a, { target: '_blank', rel: 'noopener' });
      return a;
    }));
  }
  if (typeof module === 'object') module.exports = { href, parts };
  else root.Contact = { show };
})(this);
