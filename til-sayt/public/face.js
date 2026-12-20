// Ustoz yuzchasi: kayfiyatga qarab ko'z, og'iz va rang o'zgaradi.
// Qiyofalar: mushukcha, robotcha, bulutcha va klassik kapsula (sozlamalarda tanlanadi).
// Foydalanish: Face.set(element, 'happy'); Face.setStyle('robot')
window.Face = (() => {
  const COLORS = {
    calm: '#a3a7ad',
    happy: '#2fb36d',
    excited: '#f59e0b',
    thinking: '#4f8ef7',
    surprised: '#a35cf0',
    angry: '#ef3b2d',
  };

  const L = 88; // chap ko'z
  const R = 152; // o'ng ko'z
  const Y = 78; // ko'zlar balandligi

  function star(cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.45 : r;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" stroke-linejoin="round" stroke-width="2" stroke="var(--ink)"/>`;
  }

  const EYES = {
    calm: (x) => `<rect x="${x - 14}" y="${Y + 2}" width="28" height="6" rx="3"/>`,
    happy: (x) => `<path d="M${x - 13} ${Y + 6} Q${x} ${Y - 10} ${x + 13} ${Y + 6}" fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>`,
    excited: (x) => star(x, Y, 14),
    thinking: (x) => `<circle cx="${x + 5}" cy="${Y - 4}" r="7"/>`,
    surprised: (x) => `<circle cx="${x}" cy="${Y}" r="10"/>`,
    angry: (x, left) =>
      `<rect x="${x - 14}" y="${Y - 2}" width="28" height="9" rx="4" transform="rotate(${left ? 18 : -18} ${x} ${Y + 2})"/>`,
  };

  const MOUTHS = {
    calm: '<rect class="mouth" x="106" y="100" width="28" height="14" rx="7"/>',
    happy: '<path class="mouth" d="M102 100 Q120 122 138 100 Z" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"/>',
    excited: '<path class="mouth" d="M100 98 H140 Q140 124 120 124 Q100 124 100 98 Z"/>',
    thinking: '<rect class="mouth" x="112" y="104" width="20" height="6" rx="3" transform="rotate(-8 122 107)"/>',
    surprised: '<ellipse class="mouth" cx="120" cy="108" rx="8" ry="10"/>',
    angry: '<path class="mouth" d="M104 112 Q120 98 136 112" fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>',
  };

  // Jahl qilganda yuzcha tepasida yonadigan olov.
  function flames() {
    const xs = [48, 70, 92, 114, 136, 158, 180];
    const one = (x, h, color, i) =>
      `<path class="flame f${i % 3}" d="M${x - 12} 40 Q${x - 14} ${40 - h * 0.5} ${x} ${40 - h} Q${x + 14} ${40 - h * 0.5} ${x + 12} 40 Z" fill="${color}"/>`;
    return (
      '<g class="flames">' +
      xs.map((x, i) => one(x, 34 + (i % 2) * 10, '#ef3b2d', i)).join('') +
      xs.map((x, i) => one(x, 22 + (i % 2) * 6, '#f97316', i + 1)).join('') +
      xs.map((x, i) => one(x, 12, '#fbbf24', i + 2)).join('') +
      '</g>'
    );
  }

  let uid = 0;

  const grad = (gid, inner, outer) => `<defs>
        <radialGradient id="${gid}" cx="38%" cy="28%" r="80%">
          <stop offset="0" style="stop-color:#ffffff"/>
          <stop offset="0.55" style="stop-color:${inner}"/>
          <stop offset="1" style="stop-color:${outer}"/>
        </radialGradient>
      </defs>`;
  const face = (mood, dy = 0, ink = '') => {
    const eyes = EYES[mood] || EYES.calm;
    return `<g class="eyes" fill="var(--ink)"${ink ? ` style="--ink:${ink}"` : ''}>${eyes(L, true)}${eyes(R, false)}<g transform="translate(0 ${dy})">${MOUTHS[mood] || MOUTHS.calm}</g></g>`;
  };
  const blush = (color, y = 104) =>
    `<circle cx="58" cy="${y}" r="10" fill="${color}" opacity="0.25"/><circle cx="182" cy="${y}" r="10" fill="${color}" opacity="0.25"/>`;

  const STYLES = {
    // Mushukcha: quloqlar, pushti burun va mo'ylovlar.
    cat: (mood, color, gid) => `${grad(gid, 'var(--face)', '#f3d9b8')}
      <g class="ears">
        <path d="M46 78 L50 14 L104 46 Z" fill="url(#${gid})" stroke="${color}" stroke-width="9" stroke-linejoin="round"/>
        <path d="M194 78 L190 14 L136 46 Z" fill="url(#${gid})" stroke="${color}" stroke-width="9" stroke-linejoin="round"/>
        <path d="M60 56 L62 32 L86 48 Z" fill="#f9a8c9"/>
        <path d="M180 56 L178 32 L154 48 Z" fill="#f9a8c9"/>
      </g>
      <ellipse cx="120" cy="98" rx="98" ry="52" fill="${color}" opacity="0.5"/>
      <ellipse class="body" cx="120" cy="92" rx="98" ry="54" fill="url(#${gid})" stroke="${color}" stroke-width="9"/>
      <ellipse cx="80" cy="58" rx="28" ry="8" fill="#fff" opacity="0.8" transform="rotate(-10 80 58)"/>
      <g stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round" opacity="0.45">
        <path d="M34 100 L70 104"/><path d="M36 116 L70 110"/><path d="M206 100 L170 104"/><path d="M204 116 L170 110"/>
      </g>
      ${blush('#f472b6', 106)}
      <path d="M112 95 Q120 91 128 95 L120 103 Z" fill="#f472b6"/>
      ${face(mood, 10)}`,
    // Robotcha: ekranli bosh, antenna va yonib turadigan ko'zlar.
    robot: (mood, color, gid) => `${grad(gid, '#e9edf3', '#b9c3d1')}
      <line x1="120" y1="36" x2="120" y2="14" stroke="${color}" stroke-width="6" stroke-linecap="round"/>
      <circle class="antenna" cx="120" cy="11" r="8" fill="${color}"/>
      <rect x="12" y="70" width="18" height="38" rx="7" fill="${color}"/>
      <rect x="210" y="70" width="18" height="38" rx="7" fill="${color}"/>
      <rect x="26" y="44" width="188" height="102" rx="30" fill="${color}" opacity="0.5"/>
      <rect class="body" x="26" y="36" width="188" height="104" rx="30" fill="url(#${gid})" stroke="${color}" stroke-width="8"/>
      <rect class="rb-screen" x="44" y="50" width="152" height="78" rx="22" fill="#1b2230"/>
      <rect x="54" y="56" width="60" height="6" rx="3" fill="#fff" opacity="0.18"/>
      <g class="glow" style="filter: drop-shadow(0 0 6px ${color})">${face(mood, 0, color)}</g>`,
    // Bulutcha: yumshoq, momiq bulut.
    cloud: (mood, color, gid) => `${grad(gid, 'var(--face)', '#dfe7f2')}
      <path d="M60 146 C26 146 16 108 44 96 C32 62 70 40 96 56 C106 22 154 20 166 52 C194 38 228 64 210 96 C234 106 226 146 192 146 Z" fill="${color}" opacity="0.45" transform="translate(0 6)"/>
      <path class="body" d="M60 146 C26 146 16 108 44 96 C32 62 70 40 96 56 C106 22 154 20 166 52 C194 38 228 64 210 96 C234 106 226 146 192 146 Z" fill="url(#${gid})" stroke="${color}" stroke-width="8" stroke-linejoin="round"/>
      <ellipse cx="104" cy="48" rx="22" ry="7" fill="#fff" opacity="0.85" transform="rotate(-14 104 48)"/>
      ${blush(color, 108)}
      ${face(mood, 6)}`,
    // Klassik kapsula (avvalgi yuzcha).
    classic: (mood, color, gid) => `${grad(gid, 'var(--face)', '#e6d6bd')}
      <rect x="22" y="44" width="196" height="100" rx="50" fill="${color}" opacity="0.55"/>
      <rect class="body" x="22" y="36" width="196" height="100" rx="50" fill="url(#${gid})" stroke="${color}" stroke-width="10"/>
      <ellipse cx="78" cy="56" rx="34" ry="9" fill="#fff" opacity="0.75" transform="rotate(-8 78 56)"/>
      ${face(mood)}
      ${blush(color)}`,
  };
  const STYLE_NAMES = { cat: '🐱 Mushukcha', robot: '🤖 Robotcha', cloud: '☁️ Bulutcha', classic: '💊 Klassik' };
  const STYLE_KEY = 'til-ustoz-face';
  let style = 'cat';
  try {
    const saved = localStorage.getItem(STYLE_KEY);
    if (saved && STYLES[saved]) style = saved;
  } catch {}

  function svg(mood, st) {
    // Har yuzchaga alohida gradient nomi: yashirin ekrandagi yuzcha ko'rinadiganiga xalaqit bermasin.
    const gid = `tuFace${++uid}`;
    const color = COLORS[mood] || COLORS.calm;
    return `<svg viewBox="0 0 240 150" aria-hidden="true" style="--mood:${color}">
      ${mood === 'angry' ? flames() : ''}
      ${(STYLES[st] || STYLES.cat)(mood, color, gid)}
    </svg>`;
  }

  function set(el, mood) {
    if (!el) return;
    const st = el.dataset.faceStyle || style;
    if (el.dataset.renderedFace === `${st}:${mood}`) return;
    el.dataset.face = mood;
    el.dataset.renderedFace = `${st}:${mood}`;
    el.innerHTML = svg(mood, st);
  }

  const refresh = () => document.querySelectorAll('.face-slot').forEach((el) => set(el, el.dataset.face || 'calm'));

  function setStyle(next) {
    if (!STYLES[next]) return;
    style = next;
    try {
      localStorage.setItem(STYLE_KEY, next);
    } catch {}
    refresh();
  }

  refresh();

  return { set, setStyle, style: () => style, STYLES: Object.keys(STYLE_NAMES), STYLE_NAMES, MOODS: Object.keys(COLORS) };
})();
