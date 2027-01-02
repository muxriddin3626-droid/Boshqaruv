// Doskaning ikki "mehmon" koʻrinishi: videodagi savol va boshqalarning oʻyinini tomosha qilish.
const box = document.querySelector('#guest');
let key = '';

function button(cls, text, fn) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: cls, textContent: text });
  b.onclick = fn;
  return b;
}
const row = (cls, ...kids) => {
  const d = Object.assign(document.createElement('div'), { className: cls });
  d.append(...kids);
  return d;
};
const text = (s) => Object.assign(document.createElement('p'), { textContent: s });
const play = (kind) => (location.href = `oyinlar${kind ? `?qidir=${kind}` : ''}`);
const others = () => (location.href = 'oyinlar?jonli=1');

function savol(g, { send, retry }) {
  const { about, coins, others: n } = g.savol;
  if (g.status !== 'done') return [text(about), row('actions', button('', '💡 Yordam', () => send({ t: 'hint' })), button('', '🔄 Boshidan', retry))];
  return [
    text(`${coins ? `+${coins} 🪙 sizniki! ` : ''}${n > 1 ? `Buni ${n} kishi yechdi.` : 'Buni birinchi boʻlib yechdingiz!'}`),
    button('act', '🔎 Endi jonli raqib bilan', () => play(g.kind)), row('actions', button('', '🔄 Qayta koʻrish', retry), button('', '🎮 Hamma oʻyinlar', () => play())),
  ];
}
function watch(g, { send }) {
  if (g.gone || g.status !== 'active') return [button('act', '👀 Boshqa oʻyinni koʻrish', others), row('actions', button('', '▶️ Oʻzim oʻynayman', () => play(g.kind)))];
  return [row('cheers', ...g.reactions.map((e) => Object.assign(button('', e, () => send({ t: 'react', emoji: e })), { ariaLabel: `Stiker ${e}` }))), row('actions', button('', '👀 Boshqa oʻyin', others), button('', '▶️ Oʻzim oʻynayman', () => play(g.kind)))];
}

// Kunlik oʻyin: yurib boʻlgach keyingi oʻyiniga oʻtadi, kutib oʻtirmaydi.
const tg = window.Telegram?.WebApp;
const mine = () => (location.href = 'club?tab=kunlik');
function kunlik(g, { send }) {
  if (g.status !== 'active') return [button('act', '📨 Yangi kunlik oʻyin', mine), row('actions', button('', '🎮 Hamma oʻyinlar', () => play()))];
  const give = () => {
    const ask = 'Taslim boʻlasizmi? Bu magʻlubiyat hisoblanadi.';
    const go = (ok) => ok && send({ t: 'resign' });
    if (tg?.initData && tg.isVersionAtLeast?.('6.2')) tg.showConfirm(ask, go);
    else go(confirm(ask));
  };
  return [...(g.turn === g.me ? [] : [button('act', '📋 Boshqa oʻyinlarim', mine)]), row('actions', ...(g.turn === g.me ? [button('', '📋 Oʻyinlarim', mine)] : []), button('', '🎮 Boshqa oʻyin', () => play()), button('', '🏳 Taslim', give))];
}

// Holat har yurishda keladi, tugmalar esa faqat oʻzgarganda qayta yasaladi.
export function guest(g, tools) {
  const now = JSON.stringify([g.status, g.kunlik && g.turn, g.savol?.coins, g.savol?.others]);
  if (now === key) return;
  key = now;
  box.hidden = false;
  box.replaceChildren(...(g.savol ? savol : g.kunlik ? kunlik : watch)(g, tools));
}
