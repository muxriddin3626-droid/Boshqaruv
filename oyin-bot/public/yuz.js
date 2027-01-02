// "Kim aybdor?" gumondorlari. Belgilar: soch uzunligi, soch rangi, ko'zoynak, shlyapa, kiyim rangi, sharf.
const HAIR = ['#2b2130', '#f0c04f', '#c9502c'];
const COAT = ['#3f7fd6', '#3aa66a', '#f2b632'];
export function face(code, label = 'Gumondor') {
  const [long, hair, glasses, hat, coat, scarf] = [...code].map(Number);
  const h = HAIR[hair];
  return `<svg viewBox="0 0 100 104" role="img" aria-label="${label}">
${long ? `<path d="M20 46Q18 14 50 14Q82 14 80 46L84 84Q74 92 66 84H34Q26 92 16 84Z" fill="${h}"/>` : ''}
<path d="M12 104Q14 78 38 76H62Q86 78 88 104Z" fill="${COAT[coat]}"/><path d="M42 66H58V80Q50 88 42 80Z" fill="#f0c3a0"/>
<ellipse cx="50" cy="48" rx="24" ry="27" fill="#ffd9ba"/>${long ? '<circle cx="36" cy="57" r="4.5" fill="#ff9d9d" opacity=".6"/><circle cx="64" cy="57" r="4.5" fill="#ff9d9d" opacity=".6"/>' : ''}
${long ? `<path d="M25 46Q24 20 50 20Q76 20 75 46Q70 32 54 30Q38 32 25 46Z" fill="${h}"/>` : `<path d="M25 44Q20 18 50 17Q80 18 75 44Q72 32 62 31Q46 34 34 30Q28 34 25 44Z" fill="${h}"/>`}
<circle cx="41" cy="48" r="3" fill="#2b2130"/><circle cx="59" cy="48" r="3" fill="#2b2130"/><path d="M36 41q5-3 9 0M55 41q5-3 9 0" stroke="${h}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M43 62Q50 67 57 62" stroke="#b0473f" stroke-width="${long ? 3.4 : 2.4}" fill="none" stroke-linecap="round"/>
${glasses ? '<g fill="#fff" fill-opacity=".35" stroke="#1d1547" stroke-width="2.8"><circle cx="40" cy="48" r="8.6"/><circle cx="60" cy="48" r="8.6"/><path d="M48.6 47h2.8"/></g>' : ''}
${hat ? '<path d="M14 30Q50 18 86 30Q84 36 50 32Q16 36 14 30Z" fill="#5a3b7e"/><path d="M29 27Q30 4 50 5Q70 4 71 27Q50 21 29 27Z" fill="#6f4a99"/><path d="M29 27Q50 20 71 27L71 21Q50 14 29 21Z" fill="#ffcf4d"/>' : ''}
${scarf ? '<path d="M32 76Q50 90 68 76L70 86Q50 98 30 86Z" fill="#e5383b"/><path d="M58 86l12 16h-13l-6-13z" fill="#c22c34"/>' : ''}</svg>`;
}
