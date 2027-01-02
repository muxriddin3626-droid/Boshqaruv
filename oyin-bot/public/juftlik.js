// "Bizning uyimiz": juftlikning umumiy uyi va sevgi daraxti.
import { sound, buzz, burst } from './fx.js';
import { figure } from './pieces.js';
import { home, tree, thing, colorsOf } from './juftlik-rasm.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
tg?.disableVerticalSwipes?.();
tg?.setHeaderColor?.('#fff1f7');
tg?.setBackgroundColor?.('#fff1f7');
const $ = (s) => document.querySelector(s);

let state;
let tab = new URLSearchParams(location.search).get('tab') === 'daraxt' ? 'daraxt' : 'uy';
let pick = null; // { key, color } - tanlab turilgan narsa
let draft = ''; // yozilayotgan javob
let busy = false;

function el(tag, cls = '', ...kids) {
  const node = Object.assign(document.createElement(tag), { className: cls });
  node.append(...kids.flat().filter((x) => x || x === 0));
  return node;
}
const art = (cls, html) => Object.assign(document.createElement('div'), { className: cls, innerHTML: html });
function button(cls, text, fn) {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = fn;
  return b;
}
let timer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').classList.remove('on'), 2800);
}
async function api(name, body = {}) {
  const res = await fetch(`../api/${name}`, {
    method: 'POST', headers: { 'X-Init-Data': tg?.initData || '', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('Internet aloqasi yoʻq.');
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi.');
  return data;
}
// Bir vaqtda bitta amal: ikki marta bosilsa ham bir marta ketadi.
async function act(fn) {
  if (busy) return;
  busy = true;
  try {
    await fn();
  } catch (e) {
    toast(e.message);
    if (state?.pair) await load().catch(() => {});
  }
  busy = false;
}
async function load() {
  state = await api('couple');
  draw();
}
const ask = (text, fn) => (tg?.initData && tg.isVersionAtLeast?.('6.2') ? tg.showConfirm(text, (ok) => ok && fn()) : confirm(text) && fn());
const night = () => {
  const h = new Date().getHours();
  return h >= 19 || h < 6;
};
const left = () => {
  const h = Math.floor(state.left / 3600e3);
  return h ? `${h} soatdan keyin` : 'bir soatdan kam vaqtda';
};
const face = (p) => art(`face fr-${p.frame || 'no'}`, figure(p.figure));

function box(...kids) {
  const d = $('#box');
  if (d.open) d.close();
  d.replaceChildren(...kids.flat().filter(Boolean));
  d.onclick = (e) => e.target === d && d.close();
  d.showModal();
}

// ---------- Hali juftlik yo'q ----------

function empty() {
  const kids = [
    art('scene', home([{ item: 'devor', color: 1 }, { item: 'tom', color: 0 }, { item: 'eshik', color: 0 }, { item: 'deraza', color: 0 }, { item: 'deraza2', color: 0 }, { item: 'gulzor', color: 0 }, { item: 'yolak', color: 0 }, { item: 'mushuk', color: 0 }, { item: 'olma', color: 0 }], { night: night() })),
    el('h1', '', 'Birga uy quring'),
    el('ul', 'rules', el('li', '', '🏡 Har kuni har biringiz uyga bitta narsa qoʻyasiz'), el('li', '', '🌳 Kun savoliga ikkalangiz javob bersangiz, gul ochiladi'), el('li', '', '🔒 Buni faqat ikkalangiz koʻrasiz')),
  ];
  if (!state.adult) {
    kids.push(el('p', 'note', state.age ? 'Bu boʻlim 18 yoshdan ochiq.' : 'Bu boʻlim 18+. Botga /uy deb yozing va yoshingizni kiriting.'));
  } else {
    const share = `https://t.me/share/url?url=${encodeURIComponent(state.link)}&text=${encodeURIComponent('Kel, birga uy quramiz va sevgi daraxtini oʻstiramiz 🏡💞')}`;
    kids.push(button('main', '💌 Sevganimga havola yuborish', () => (tg?.initData && tg.openTelegramLink ? tg.openTelegramLink(share) : open(share))), el('p', 'note', 'U havolani ochib, «Roziman»ni bosadi. Shundan keyin uyingiz ochiladi.'));
    if (state.matches.length) {
      kids.push(el('h2', '', 'Yoki tanishuvdan chaqiring'), el('div', 'people', state.matches.map((m) => {
        const b = button('person', '', () => ask(`${m.name}ga taklif yuboraymi?`, () => act(async () => {
          await api('coupleask', { id: m.id });
          b.disabled = true;
          b.lastChild.textContent = 'Yuborildi ✅';
          toast('Taklif yuborildi. Javobini botda koʻrasiz.');
        })));
        b.append(face(m), el('b', '', m.name), el('span', '', 'Chaqirish'));
        return b;
      })));
    }
  }
  $('#view').replaceChildren(...kids);
}

// ---------- Uy ----------

function house() {
  const { home: h, pair } = state;
  const shown = pick && !h.mine ? pick : null;
  const scene = art('scene', home(h.placed, { night: night(), ghost: shown && { item: shown.key, color: shown.color } }));
  const kids = [scene, el('div', 'bar', el('i', '')), el('p', 'count', `${h.placed.length} / ${h.total} ta narsa`)];
  kids[1].firstChild.style.width = `${(h.placed.length / h.total) * 100}%`;
  if (h.placed.length === h.total) return [...kids, el('h2', 'center', '💞 Uyingiz toʻliq bitdi!'), el('p', 'note', 'Endi har kuni daraxtingizni oʻstiring 🌳')];
  if (h.mine) {
    kids.push(el('div', 'done', el('b', '', '✅ Bugungi narsani qoʻydingiz'), el('span', '', h.theirs ? `${pair.mate.name} ham qoʻydi. Ertaga davom etamiz!` : `Endi ${pair.mate.name} navbati. Unga xabar yubordik.`), el('small', '', `Keyingisi ${left()}`)));
    return kids;
  }
  kids.push(el('h2', '', 'Bugun nima qoʻyasiz?'), el('div', 'goods', h.options.map((o) => {
    const b = button(`good${shown?.key === o.key ? ' on' : ''}`, '', () => {
      sound('pop');
      pick = { key: o.key, color: 0 };
      draw();
    });
    b.append(art('pic', thing(o.key, shown?.key === o.key ? shown.color : 0)), el('b', '', o.name));
    return b;
  })));
  if (shown) {
    kids.push(el('div', 'colors', colorsOf(shown.key).map((c, k) => {
      const b = button(`color${shown.color === k ? ' on' : ''}`, '', () => {
        sound('move');
        pick.color = k;
        draw();
      });
      b.style.background = c;
      b.ariaLabel = `${k + 1}-rang`;
      return b;
    })), button('main', `Shu yerga qoʻyish · +${state.pay} 🪙`, () => act(async () => {
      const res = await api('coupleput', { item: shown.key, color: shown.color });
      state = res;
      pick = null;
      sound('win');
      buzz('win');
      draw();
      burst(res.got.both ? '💞🏡✨' : '✨⭐️', 18);
      toast(res.got.both ? `Bugun ikkalangiz ham qoʻydingiz: +${res.got.coins} 🪙` : `+${res.got.coins} 🪙`);
    })));
  } else kids.push(el('p', 'note', h.theirs ? `${pair.mate.name} bugun qoʻyib boʻldi, sizni kutyapti 💞` : 'Birini tanlang, avval uyda qanday turishini koʻrasiz.'));
  return kids;
}

// ---------- Daraxt ----------

const dateOf = (day) => {
  const [, m, d] = day.split('-').map(Number);
  return `${d}-${['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'][m - 1]}`;
};
const words = (f) => el('div', 'words', el('small', '', dateOf(f.day)), el('b', '', f.q), el('p', 'mine', `Siz: ${f.mine}`), el('p', 'hers', `${state.pair.mate.name}: ${f.theirs}`));

function garden() {
  const { tree: t, pair } = state;
  const scene = art('scene', tree(t.flowers.length, { mine: t.mine !== null, theirs: t.answered, night: night() }));
  scene.onclick = (e) => {
    const f = t.flowers[e.target.closest('.bud')?.dataset.k];
    if (f) box(el('div', 'big', '🌸'), words(f), button('main', 'Yopish', () => $('#box').close()));
  };
  const kids = [scene, el('p', 'count', t.flowers.length ? `🌸 ${t.flowers.length} ta gul. Gulni bossangiz, javoblar ochiladi` : 'Birinchi gulni oching 🌱')];
  const card = el('div', 'question', el('small', '', 'Kun savoli'), el('h2', '', t.q));
  if (t.mine === null) {
    const area = Object.assign(el('textarea'), { maxLength: 120, rows: 2, placeholder: 'Javobingiz...', value: draft });
    area.ariaLabel = 'Javobingiz';
    area.oninput = () => (draft = area.value);
    card.append(area, button('main', `Yuborish · +${state.pay} 🪙`, () => {
      if (!draft.trim()) return area.focus();
      return act(async () => {
        const res = await api('coupleanswer', { text: draft });
        draft = '';
        state = res;
        sound('win');
        buzz('win');
        draw();
        burst(res.got.both ? '🌸🌷💖' : '💧✨', 18);
        toast(res.got.both ? `Yangi gul ochildi! +${res.got.coins} 🪙` : `+${res.got.coins} 🪙`);
      });
    }), el('p', 'note', t.answered ? `${pair.mate.name} javob berdi. Siz ham yozsangiz, ochiladi 💌` : 'Javobingizni sevganingiz oʻzi javob berganidan keyin koʻradi.'));
  } else {
    card.append(el('p', 'mine', `Siz: ${t.mine}`), t.theirs !== null ? el('p', 'hers', `${pair.mate.name}: ${t.theirs}`) : el('p', 'note', `${pair.mate.name} javobini kutyapmiz. Unga xabar yubordik.`), el('small', '', `Yangi savol ${left()}`));
  }
  kids.push(card);
  if (t.flowers.length) kids.push(el('h2', '', 'Gullarimiz'), el('div', 'list', t.flowers.slice(-10).reverse().map(words)));
  return kids;
}

// ---------- Umumiy ----------

function draw() {
  if (!state.pair) return empty();
  const { me, mate, days, streak } = state.pair;
  const top = el('header', 'couple', face(me), el('div', 'mid', el('b', '', `${me.name} 💞 ${mate.name}`), el('span', '', `${days}-kun birga${streak > 1 ? ` · 🔥 ${streak} kun ketma-ket` : ''}`)), face(mate));
  const tabs = el('nav', 'tabs', [['uy', '🏡 Uyimiz', !state.home.mine && state.home.placed.length < state.home.total], ['daraxt', '🌳 Daraxtimiz', state.tree.mine === null]].map(([key, name, dot]) => {
    const b = button(`tab${tab === key ? ' on' : ''}${dot ? ' dot' : ''}`, name, () => {
      tab = key;
      sound('pop');
      draw();
      scrollTo(0, 0);
    });
    b.setAttribute('aria-pressed', String(tab === key));
    return b;
  }));
  const leave = button('leave', 'Uyni yopish', () => ask(`${mate.name} bilan umumiy uyingiz yopiladi. Uni qayta ochib boʻlmaydi. Rozimisiz?`, () => act(async () => {
    state = await api('coupleend');
    draw();
  })));
  $('#view').replaceChildren(top, tabs, ...(tab === 'uy' ? house() : garden()), leave);
}
// Sherigi shu orada biror narsa qilgan bo'lishi mumkin.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state && !draft && !pick && !busy) load().catch(() => {});
});
load().catch((e) => $('#view').replaceChildren(el('p', 'wait', e.message), button('main', 'Qayta urinish', () => location.reload())));
