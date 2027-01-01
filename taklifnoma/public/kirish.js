// Kirganlarni sanash: brauzerga tasodifiy raqam beriladi, ism, telefon yoki IP saqlanmaydi. Xizmat egasining o'zi (admin sahifasiga kirgan telefon) sanalmaydi.
(function () {
  'use strict';
  if (navigator.webdriver) return; // sinov dasturlari va botlar
  const Q = new URLSearchParams(location.search), p = location.pathname.replace(/(.)\/$/, '$1');
  if (Q.has('auto') || /^#korish\./.test(location.hash)) return; // jonli ko'rinish va egasining ko'rib chiqishi
  let id;
  try {
    if (localStorage.getItem('egasi')) return;
    id = localStorage.getItem('mehmon');
    if (!/^[a-z0-9]{16}$/.test(id || '')) localStorage.setItem('mehmon', (id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => 'abcdefghijklmnopqrstuvwxyz012345'[x % 32]).join('')));
  } catch {
    return;
  }
  const d = Q.get('dizayn');
  const page = p === '/t/namuna' ? `d:${d || 'bordo'}` : p === '/tabrik/namuna' ? `m:${d || ''}` : p.startsWith('/t/') ? `t:${p.slice(3)}` : p;
  fetch('/api/kirish', { method: 'POST', keepalive: true, body: JSON.stringify({ id, page }) }).catch(() => {});
})();
