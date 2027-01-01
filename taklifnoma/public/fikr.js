// Mijoz fikri: to'lovi tasdiqlangan taklifnoma yoki maktub egasi yozadi, admin tasdiqlagach bosh sahifada chiqadi
(function () {
  'use strict';
  const el = (tag, props, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  window.Fikr = async function (api, slug) {
    document.getElementById('fikr')?.remove();
    const { mumkin, fikr } = await api('GET', `/t/${slug}/fikr`);
    if (!mumkin) return;
    const baho = el('div', { className: 'baho' });
    for (let i = 5; i; i--) baho.append(el('input', { type: 'radio', name: 'baho', value: i, id: `b${i}`, required: true, checked: fikr?.baho === i }), el('label', { htmlFor: `b${i}`, textContent: '★', title: `${i} yulduz`, ariaLabel: `${i} yulduz` }));
    const text = el('textarea', { rows: 3, maxLength: 400, required: true, value: fikr?.text || '', placeholder: 'Mehmonlarga yoqdimi? Nimasi qulay bo\'ldi?' });
    const name = el('input', { maxLength: 40, required: true, value: fikr?.name || '', autocomplete: 'given-name' });
    const msg = el('p', { className: 'note', role: 'status' , textContent: fikr ? (fikr.holat === 'ok' ? 'Fikringiz saytda turibdi. Rahmat!' : 'Fikringiz olindi. Rahmat!') : '' });
    const b = el('button', { textContent: fikr ? 'Yangilash' : 'Yuborish' });
    const f = el('form', {}, el('fieldset', {}, el('legend', { textContent: 'Bahoyingiz' }), baho), el('label', {}, 'Fikringiz', text), el('label', {}, 'Ismingiz', name), el('p', { className: 'note', textContent: 'Ismingiz va fikringiz Taklif uz bosh sahifasida ko\'rinishi mumkin.' }), msg, b);
    f.onsubmit = async (e) => {
      e.preventDefault();
      b.disabled = true;
      try {
        await api('POST', `/t/${slug}/fikr`, { name: name.value, text: text.value, baho: +f.elements.baho.value });
        msg.textContent = 'Fikringiz olindi. Rahmat!';
        b.textContent = 'Yangilash';
      } catch (err) {
        msg.textContent = err.message;
      }
      b.disabled = false;
    };
    document.getElementById('answers').after(el('section', { id: 'fikr' }, el('h2', { textContent: 'Xizmatimiz yoqdimi?' }), f));
  };
})();
