// Rasmlarni bosib turib saqlash va sichqoncha bilan tortib olishni qiyinlashtiradi (ekran yozuvini brauzer taqiqlay olmaydi)
(function () {
  'use strict';
  for (const e of ['contextmenu', 'dragstart']) addEventListener(e, (x) => x.target.closest?.('input,textarea,a') || x.preventDefault());
  const css = document.createElement('style');
  css.textContent = 'img{-webkit-touch-callout:none;-webkit-user-drag:none}';
  document.head.append(css);
  window.Himoya = { belgi() {} }; // keshda qolgan eski sahifa kodi chaqirsa xato bermasin
})();
