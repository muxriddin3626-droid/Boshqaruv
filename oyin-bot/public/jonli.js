// Jonli 3D ko'zgu: Makiyaj saloni va Moda bellashuvida bezalayotgan qiz shu yerda ko'rinadi (korik.js dagi `live`).
import { make } from './table.js';
import { sound } from './fx.js';
import { stage3 } from './hajm.js';

const roll = (n) => Math.floor(Math.random() * n);

// build(w3) - sahnani quradi: { wear, focus, proud, turn, frame, photo }; flat(look, g) - 3D bo'lmasa chiqadigan rasm;
// frame - ko'zgu ramkasining sinfi, snap - surat o'lchami, say - aytadigan gaplari, noise - bo'lim tovushi, turn - surish sezgirligi.
export function mirror({ name, label, ratio, build, flat, options, frame, snap: [SW, SH], say, noise, turn = 130 }) {
  let my = null;
  let hush;
  const album = new Map(); // tayyor suratlar: look + mavzu -> canvas

  function room() {
    if (my) return my;
    const me = { girl: null, shown: '', wants: null };
    const el = stage3(name, label, ratio, (ctx, w, h, now, w3) => {
      if (!w3 || !me.girl) {
        if (me.wants && !me.flat.firstChild) me.flat.innerHTML = flat(me.wants.look, me.wants); // 3D uzilib qoldi
        return;
      }
      if (me.flat.firstChild) me.flat.replaceChildren();
      // Sekin qimirlaydi: soniyasiga 30 ga yaqin kadr yetadi, telefon qizimaydi.
      if (now - (me.last || 0) < 28) return;
      me.last = now;
      me.girl.frame(now);
      w3.render(w, h);
    }, (w3) => {
      me.girl = build(w3);
      me.shown = '';
      if (me.wants) dressUp(me);
      if (me.queue?.length) snap(me);
    }, options);
    me.el = el;
    me.box = make('div', `mirror3 ${frame}`);
    me.flat = make('div', 'flat');
    me.say = make('p', 'says');
    me.say.hidden = true;
    const glass = make('div', 'glass');
    glass.append(me.flat, el.box);
    me.box.append(glass, bulbs(), me.say);
    // Barmoq bilan surib, atrofidan ko'rish mumkin.
    let from = null;
    el.addEventListener('pointerdown', (e) => {
      from = e.clientX;
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (from === null) return;
      me.girl?.turn((from - e.clientX) / turn);
      from = e.clientX;
    });
    for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => (from = null));
    return (my = me);
  }
  function bulbs() {
    const all = make('div', 'bulbs');
    for (let k = 0; k < 14; k++) all.append(make('i', k % 2 ? 'b' : ''));
    return all;
  }
  function dressUp(me) {
    const { look, key, theme, proud } = me.wants;
    if (!me.girl) return;
    me.girl.proud(proud);
    // Avval butun ko'rinadi, bo'lim yoki rang tanlangach kamera yaqinlashadi.
    me.girl.focus(proud || me.wants.first ? 'all' : key);
    const now = `${theme}:${look}`;
    if (me.shown === now) return;
    const same = me.shown.startsWith(`${theme}:`);
    me.shown = now;
    me.girl.wear(look, theme, same ? key : null);
  }
  function speak(me) {
    clearTimeout(hush);
    hush = setTimeout(() => {
      me.say.textContent = say[roll(say.length)];
      me.say.hidden = false;
      sound('sparkle');
      hush = setTimeout(() => (me.say.hidden = true), 1700);
    }, 1300);
  }
  // Suratlar birma-bir olinadi, ekran qotib qolmaydi.
  function snap(me) {
    const next = me.queue?.shift();
    if (!next) {
      me.busy = false;
      return;
    }
    me.busy = true;
    setTimeout(() => {
      if (me.girl && me.el.w3) {
        try {
          const c = album.get(next.key) || me.girl.photo(next.look, next.theme, SW, SH);
          me.shown = '';
          album.set(next.key, c);
          if (album.size > 40) album.delete(album.keys().next().value);
          next.put(c);
        } catch {
          // rasm o'rnida tekis ko'rinish qoladi
        }
      }
      snap(me);
    }, 30);
  }
  return {
    mirror(look, key, g, proud = false) {
      const me = room();
      const was = me.wants;
      const at = `${g.id}${g.q}`;
      const first = !proud && (me.at !== at || (was.first && was.key === key && was.look === look));
      me.at = at;
      me.wants = { look, key, theme: g.theme, proud, first };
      if (was && !proud && !first && was.theme === g.theme && was.look !== look) {
        sound(noise[key] || 'pop');
        speak(me);
      }
      if (!me.el.w3) me.flat.innerHTML = flat(look, g);
      dressUp(me);
      requestAnimationFrame(() => me.el.run());
      return me.box;
    },
    photo(look, g) {
      const me = room();
      const pic = make('div', 'shot', flat(look, g));
      const key = `${g.theme}:${look}`;
      const put = (c) => {
        // Bitta canvas bir joyda turadi: nusxasi qo'yiladi.
        const x = document.createElement('canvas');
        [x.width, x.height] = [c.width, c.height];
        x.getContext('2d').drawImage(c, 0, 0);
        pic.replaceChildren(x);
      };
      if (album.has(key)) put(album.get(key));
      else {
        (me.queue ||= []).push({ key, look, theme: g.theme, put });
        if (!me.busy && me.girl) snap(me);
      }
      return pic;
    },
  };
}
// Bitta uzun rasmga terilgan tugma rasmlari: k - nechanchisi.
export const strip = (file, count, k, cls = '') => `<i class="mk ${cls}" style="background-image:url(img/${file}.jpg);background-size:${count * 100}% 100%;background-position:${(k / (count - 1)) * 100}% 0"></i>`;
