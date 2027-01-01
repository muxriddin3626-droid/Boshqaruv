// Namunani ko'rib bo'lgan odam orqaga qaytmay, shu dizaynni tanlaydi. Taklifnoma yoki maktub ochilgandan keyin chiqadi.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search), tabrik = location.pathname.startsWith('/tabrik/');
  if (!/^\/(t|tabrik)\/namuna\/?$/.test(location.pathname) || Q.has('auto') || Q.has('ozim') || parent !== window) return;
  const ochildi = () => document.body.classList.contains(tabrik ? 'xatda' : 'go');
  const kuzat = new MutationObserver(() => ochildi() && qoy());
  function qoy() {
    kuzat.disconnect();
    const a = document.createElement('a');
    a.href = `${tabrik ? '/tabrik' : '/yangi'}?dizayn=${encodeURIComponent(Q.get('dizayn') || (tabrik ? 'yulduz' : 'bordo'))}`;
    a.textContent = 'Shu dizaynni tanlash';
    a.id = 'tanlash';
    a.translate = false;
    a.style.cssText = `position:fixed;z-index:60;left:50%;transform:translateX(-50%);bottom:calc(${tabrik ? 14 : 78}px + env(safe-area-inset-bottom));min-height:46px;display:flex;align-items:center;padding:0 24px;border-radius:99px;background:#fff;color:#4a1424;font:600 15px Montserrat,system-ui,sans-serif;text-decoration:none;white-space:nowrap;box-shadow:0 6px 24px rgba(0,0,0,.35);opacity:0;transition:opacity .6s`;
    document.body.append(a);
    if (!tabrik) document.querySelector('.wrap').style.paddingBottom = 'calc(140px + env(safe-area-inset-bottom))'; // oxirgi qatorni yopmasin
    setTimeout(() => (a.style.opacity = 1), 1500);
  }
  kuzat.observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
