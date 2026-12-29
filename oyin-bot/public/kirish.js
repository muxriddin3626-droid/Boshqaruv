// O'yin boshlanishidagi qisqa tanishtiruv: ikki tomon uchib keladi, o'rtada nomi. Bosishni to'smaydi.
import { make } from './table.js';
import { sound } from './fx.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const side = (cls, people) => {
  const el = make('div', `vs-side ${cls}`);
  for (const p of people.slice(0, 6)) {
    const one = make('div', 'vs-one');
    one.append(p.face.cloneNode(true), Object.assign(make('b'), { textContent: p.name }));
    el.append(one);
  }
  return el;
};
// people: [{ name, face }] - birinchisi men.
export function intro({ kind, title, people }) {
  if (calm.matches || document.querySelector('dialog[open]')) return;
  document.querySelector('.vs')?.remove();
  const box = make('div', `vs w-${kind}`);
  box.setAttribute('aria-hidden', 'true');
  const many = people.length > 2;
  box.append(side(many ? 'all' : 'low', many ? people : people.slice(0, 1)), Object.assign(make('strong'), { textContent: title }), ...(many ? [] : [make('i', '', 'VS'), side('high', people.slice(1))]));
  document.body.append(box);
  sound('check');
  setTimeout(() => box.remove(), 1700);
}
