// Namuna va to'lanmagan sahifalarni ekrandan yozib olishdan foyda qolmasin: ustida doim "TAKLIF UZ · NAMUNA" belgisi turadi.
// Brauzer ekran yozuvini taqiqlay olmaydi, shuning uchun belgi qo'yiladi. To'langan taklifnomada belgi yo'q.
// Xizmat egasi o'z telefonida belgini /admin dan o'chiradi (reklama yozish uchun).
(function () {
  'use strict';
  const xotira = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  // Rasmni bosib turib saqlash va sichqoncha bilan tortib olish
  for (const e of ['contextmenu', 'dragstart']) addEventListener(e, (x) => x.target.closest?.('input,textarea,a') || x.preventDefault());
  const css = document.createElement('style');
  css.textContent = `img{-webkit-touch-callout:none;-webkit-user-drag:none}
#himoya{position:fixed;inset:-190px;z-index:70;pointer-events:none;background:url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='260' height='190'><g font-family='Arial,sans-serif' font-weight='700' text-anchor='middle' fill='#fff' fill-opacity='.55' stroke='#000' stroke-opacity='.28' stroke-width='1.6' paint-order='stroke' transform='rotate(-24 130 95)'><text x='130' y='92' font-size='23' letter-spacing='3'>TAKLIF UZ</text><text x='130' y='113' font-size='13' letter-spacing='5'>NAMUNA</text></g></svg>")}") 0 0/260px 190px;animation:himoya 24s linear infinite}
@keyframes himoya{to{transform:translate(130px,95px)}}@media print{body{display:none!important}}`;
  document.head.append(css);
  function belgi() {
    if (xotira('belgisiz') === '1' || document.getElementById('himoya')) return;
    const b = document.createElement('div');
    b.id = 'himoya';
    b.setAttribute('aria-hidden', 'true');
    document.body.append(b);
    // O'chirib tashlansa, qaytib qo'yiladi
    new MutationObserver(() => b.isConnected || document.body.append(b)).observe(document.body, { childList: true });
  }
  window.Himoya = { belgi };
})();
