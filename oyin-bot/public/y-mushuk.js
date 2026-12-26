// "Mening mushugim": holat serverda turadi, vaqt o'tishi bilan qorni ochadi va kirlanadi.
import { el, pic, button, wait } from './yakka.js';
import { sound, buzz, burst } from './fx.js';
import { cat, COATS, WEAR } from './mushukcha.js';

const NEEDS = [['food', '🐟', 'Ovqat'], ['clean', '🛁', 'Vanna'], ['joy', '🧶', 'Oʻyin'], ['rest', '🌙', 'Uyqu']];
const AGES = ['Bolakay', 'Shoʻx', 'Oʻsmir', 'Aqlli', 'Chiroyli', 'Usta', 'Qirolicha'];
const SAY = { food: ['Miyov! Qornim och 🐟', 'food'], clean: ['Kirlanib ketdim 🫧', 'clean'], joy: ['Oʻynaymizmi? 🧶', 'joy'], rest: ['Uyqum kelyapti 😴', 'rest'] };

// Do'kondagi kiyim rasmining chegarasi.
const BOX = { bant: '174 24 60 62', koz: '60 96 180 56', qor: '76 0 164 88', gul: '66 16 168 74', sharf: '92 168 118 88', marjon: '92 172 116 58', shlyapa: '52 6 196 76', toj: '96 -6 108 72' };

export function mount(ctx) {
  let my = null;
  let busy = false;
  let play = null; // vanna yoki koptok paytida
  let mood = null;
  let tab = 'wear';
  const { root } = ctx;

  // ---------- Yangi mushukcha ----------
  function adopt(old) {
    let coat = old?.coat ?? 0;
    const face = el('div', 'pick-face');
    const show = () => {
      face.innerHTML = cat('happy', coat, 0);
      [...row.children].forEach((b, i) => b.classList.toggle('on', i === coat));
    };
    const row = el('div', 'coats', COATS.map(([a, b], i) => {
      const x = button('', '', () => {
        coat = i;
        sound('pop');
        show();
      });
      x.style.background = `linear-gradient(${a}, ${b})`;
      x.ariaLabel = `${i + 1}-rang`;
      return x;
    }));
    const name = Object.assign(el('input'), { maxLength: 14, placeholder: 'Ismi, masalan: Momiq', value: old?.name || '', autocomplete: 'off' });
    name.ariaLabel = 'Mushukcha ismi';
    const go = button('main', old ? 'Saqlash' : 'Mushukchani olish 🐾', async () => {
      go.disabled = true;
      try {
        const got = await ctx.api('catnew', { name: name.value, coat });
        sound('win');
        if (!old) burst('🐾💖✨', 20);
        set(got.cat);
        build();
      } catch (e) {
        ctx.toast(e.message);
        go.disabled = false;
      }
    });
    root.replaceChildren(el('div', 'adopt', el('h2', '', old ? 'Mushukchangiz' : 'Mushukcha tanlang'), face, row, name, go));
    show();
  }

  // ---------- Uy ----------
  const room = el('div', 'room');
  const kit = el('div', 'kit');
  const say = el('div', 'say');
  const toys = el('div', 'toys');
  const bars = el('div', 'needs');
  const life = el('div', 'life');
  const shop = el('div', 'shop');
  room.append(el('div', 'decor'), kit, say, toys, el('div', 'night'));

  function set(c) {
    my = c;
  }
  function face() {
    kit.innerHTML = cat(mood || my.mood, my.coat, 0, my.wear);
    kit.style.setProperty('--size', 0.74 + Math.min(6, my.age) * 0.045);
  }
  function low() {
    return Object.entries(my.needs).sort((a, b) => a[1] - b[1])[0];
  }
  function paint() {
    ctx.title(my.name);
    face();
    room.className = `room r-${my.room || 'uy'}${my.sleep ? ' sleeping' : ''}`;
    const [need, n] = low();
    say.textContent = my.sleep ? 'Zzz...' : n < 45 ? SAY[need][0] : my.cared ? 'Men juda baxtliman! 💖' : 'Miyov!';
    bars.replaceChildren(...NEEDS.map(([key, icon, name]) => {
      const v = my.needs[key];
      const b = button(`need${v < 30 ? ' bad' : ''}${key === 'rest' && my.sleep ? ' on' : ''}`, '', () => use(key));
      b.style.setProperty('--v', v);
      b.append(el('i', '', key === 'rest' && my.sleep ? '☀️' : icon), el('span', '', key === 'rest' && my.sleep ? 'Uygʻotish' : name));
      b.ariaLabel = `${name}: ${v} foiz`;
      return b;
    }));
    const fill = el('i');
    fill.style.width = `${my.to ? ((my.xp - my.from) / (my.to - my.from)) * 100 : 100}%`;
    life.replaceChildren(el('b', '', `${my.age + 1}. ${AGES[my.age]}`), el('div', 'bar', fill), el('small', '', my.cared ? `✅ Bugun baxtli${my.streak > 1 ? ` · 🔥 ${my.streak} kun` : ''}` : `Hammasi 75+ boʻlsa: +${my.care} 🪙`));
    goods();
  }
  function build() {
    root.replaceChildren(life, room, bars, shop);
    ctx.tools([]);
    paint();
  }
  function float(text, y = 30) {
    const f = el('b', 'float', text);
    f.style.top = `${y}%`;
    room.append(f);
    setTimeout(() => f.remove(), 1100);
  }
  function hearts() {
    for (let i = 0; i < 6; i++) {
      const h = el('i', 'heart', ['💗', '💖', '✨'][i % 3]);
      h.style.cssText = `left:${28 + Math.random() * 44}%;top:${34 + Math.random() * 26}%;animation-delay:${i * 50}ms`;
      room.append(h);
      setTimeout(() => h.remove(), 1300);
    }
  }
  async function act(name) {
    busy = true;
    try {
      const { cat: fresh, got } = await ctx.api('catact', { act: name });
      if (!ctx.alive()) return;
      set(fresh);
      if (got.grew) {
        burst('👑✨💖', 24);
        sound('win');
        ctx.toast(`${my.name} ulgʻaydi: ${AGES[my.age]}! 🎉`);
      }
      if (got.coins) {
        burst('🪙', 14);
        sound('coin');
        ctx.toast(`${my.name} bugun baxtli! +${got.coins} 🪙`);
      }
    } catch (e) {
      ctx.toast(e.message);
    } finally {
      busy = false;
      if (ctx.alive()) paint();
    }
  }
  async function show(m, ms) {
    mood = m;
    face();
    await wait(ms);
    mood = null;
  }
  async function use(key) {
    if (busy || play) return;
    if (key === 'rest') {
      sound(my.sleep ? 'pop' : 'card');
      return act('sleep');
    }
    if (my.sleep) return ctx.toast('Mushukcha uxlayapti. Avval uygʻoting ☀️');
    if (key === 'food') return feed();
    if (key === 'clean') return bath();
    return ball();
  }
  async function feed() {
    if (my.needs.food > 96) return ctx.toast('Qorni toʻq 😋');
    busy = true;
    const f = el('span', 'food', '🐟');
    toys.append(f);
    sound('move');
    await wait(430);
    sound('pop');
    f.remove();
    await show('eat', 420);
    if (!ctx.alive()) return;
    hearts();
    await act('feed');
  }
  // Vanna: ko'piklarni barmoq bilan ishqalab yorish.
  function bath() {
    if (my.needs.clean > 96) return ctx.toast('Top-toza ✨');
    mood = 'bath';
    face();
    say.textContent = 'Koʻpiklarni arting! 🫧';
    const list = [];
    for (let i = 0; i < 12; i++) {
      const b = el('span', 'bubble');
      b.style.cssText = `left:${24 + ((i * 37) % 52)}%;top:${30 + ((i * 23) % 52)}%;--s:${46 + ((i * 13) % 26)}px;animation-delay:${i * 60}ms`;
      list.push(b);
    }
    toys.append(...list);
    play = {
      move(e) {
        for (const b of list.slice()) {
          const r = b.getBoundingClientRect();
          if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > r.width / 2 + 14) continue;
          list.splice(list.indexOf(b), 1);
          b.classList.add('burst');
          sound('pop');
          setTimeout(() => b.remove(), 220);
        }
        if (!list.length) finish('wash');
      },
    };
    return undefined;
  }
  // Koptok: 5 marta tutish.
  function ball() {
    if (my.needs.rest < 12) return ctx.toast('Mushukcha charchagan, avval uxlasin 😴');
    if (my.needs.joy > 96) return ctx.toast('Oʻyinga toʻydi 😸');
    say.textContent = 'Koptokni tuting! 🧶';
    let n = 0;
    const b = button('yarn', '🧶');
    const jump = () => {
      b.style.left = `${12 + Math.random() * 70}%`;
      b.style.top = `${18 + Math.random() * 62}%`;
    };
    b.onpointerdown = (e) => {
      e.preventDefault();
      n++;
      sound('pop');
      buzz('move');
      float(`${n}/5`, 22);
      if (n >= 5) finish('play');
      else jump();
    };
    toys.append(b);
    jump();
    const go = setInterval(jump, 950);
    play = { stop: () => clearInterval(go) };
    return undefined;
  }
  async function finish(name) {
    play?.stop?.();
    play = null;
    toys.replaceChildren();
    hearts();
    sound('coin');
    busy = true;
    await show('love', 500);
    if (ctx.alive()) await act(name);
  }
  // Silash: barmoqni mushukcha ustida yurgizish.
  let rub = 0;
  let rest = 0;
  room.addEventListener('pointermove', (e) => {
    if (play?.move) return play.move(e);
    if (play || busy || !my || my.sleep || !e.buttons) return undefined;
    const r = kit.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return undefined;
    rub += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
    if (rub < 260 || Date.now() - rest < 1500) return undefined;
    rub = 0;
    rest = Date.now();
    hearts();
    sound('pop');
    show('love', 600).then(() => ctx.alive() && !busy && !play && (my.needs.joy < 97 ? act('stroke') : face()));
    return undefined;
  });
  room.addEventListener('pointerdown', (e) => play?.move?.(e));

  // ---------- Do'kon ----------
  function goods() {
    const list = my.shop.filter((x) => x.type === tab);
    const tabs = el('div', 'tabs', [['wear', '👒 Kiyim'], ['room', '🏡 Xona']].map(([key, text]) => button(key === tab ? 'on' : '', text, () => {
      tab = key;
      goods();
    })), button('', '✏️ Ismi', () => adopt(my)));
    shop.replaceChildren(tabs, el('div', 'goods', list.map((x) => {
      const own = my.own.includes(x.key);
      const on = x.type === 'room' ? my.room === x.key : my.wear[x.spot] === x.key;
      const b = button(`good${on ? ' on' : ''}`, '', async () => {
        if (busy) return;
        busy = true;
        try {
          const { cat: fresh } = await ctx.api('catwear', { key: x.key });
          set(fresh);
          sound(own ? 'pop' : 'coin');
          if (!own) hearts();
        } catch (e) {
          ctx.toast(e.message);
        }
        busy = false;
        if (ctx.alive()) paint();
      });
      b.append(x.type === 'room' ? el('div', `mini r-${x.key}`) : pic('mini', `<svg viewBox="${BOX[x.key]}" aria-hidden="true">${WEAR[x.key]}</svg>`), el('b', '', x.name), el('span', '', on ? 'Yechish' : own ? 'Tanlash' : `${x.price} 🪙`));
      return b;
    })));
  }

  root.replaceChildren(el('p', 'tip', 'Yuklanmoqda...'));
  ctx.api('cat').then(({ cat: c }) => {
    if (!ctx.alive()) return;
    if (!c) return void adopt(null);
    set(c);
    build();
  }, (e) => ctx.alive() && root.replaceChildren(el('p', 'tip', e.message)));
  // Ochiq turgan oynada ham vaqt o'tadi.
  const tick = setInterval(() => {
    if (my && !busy && !play && !mood && !document.hidden && shop.isConnected) ctx.api('cat').then(({ cat: c }) => {
      if (busy || play || mood || !c || !ctx.alive() || !shop.isConnected) return;
      set(c);
      paint();
    }, () => {});
  }, 20000);
  return () => {
    clearInterval(tick);
    play?.stop?.();
  };
}
