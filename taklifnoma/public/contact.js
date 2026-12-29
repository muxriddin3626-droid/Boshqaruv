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
  function show(box, s) {
    box.hidden = !s;
    if (!s) return;
    const url = href(s);
    const a = document.createElement(url ? 'a' : 'span');
    a.textContent = s;
    if (url) a.href = url;
    if (url.startsWith('https')) Object.assign(a, { target: '_blank', rel: 'noopener' });
    box.replaceChildren('Savollar uchun: ', a);
  }
  if (typeof module === 'object') module.exports = { href };
  else root.Contact = { show };
})(this);
