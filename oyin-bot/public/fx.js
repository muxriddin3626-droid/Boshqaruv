// Ovoz, titrash va uchadigan emojilar. Ovoz fayllari yo'q - hammasi shu yerda hosil qilinadi.
const tg = window.Telegram?.WebApp;
const KEY = 'oyin-ovoz';
let on = true;
try {
  on = localStorage.getItem(KEY) !== '0';
} catch {
  // saqlash taqiqlangan bo'lsa, ovoz yoniq turadi
}
let ctx;
// Brauzer ovozni faqat birinchi bosishdan keyin ruxsat beradi.
const unlock = () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  ctx ||= new Audio();
  if (ctx.state === 'suspended') ctx.resume();
};
addEventListener('pointerdown', unlock);

let way = null; // ovoz qayerga boradi: uzoqdan kelgan ovoz pastroq va yonboshdan eshitiladi
function tone(freq, at, len, { type = 'sine', to = freq, vol = 0.2 } = {}) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + len);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + len);
  osc.connect(gain).connect(way || ctx.destination);
  osc.start(t);
  osc.stop(t + len);
}
let hiss;
function noise(at, len, freq, vol = 0.3, to = freq) {
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = hiss;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(freq, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + len);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + len);
  src.connect(filter).connect(gain).connect(way || ctx.destination);
  src.start(t, 0, len);
}
const tune = (notes, step, opts) => notes.forEach((n, i) => tone(n, i * step, step * 2.2, opts));

const SOUNDS = {
  move: () => { tone(240, 0, 0.07, { type: 'triangle', to: 120, vol: 0.35 }); noise(0, 0.04, 1800, 0.18); },
  take: () => { noise(0, 0.05, 2600, 0.3); tone(330, 0.02, 0.1, { type: 'triangle', to: 90, vol: 0.4 }); noise(0.09, 0.05, 1200, 0.2); },
  card: () => noise(0, 0.11, 5000, 0.28, 900),
  check: () => tune([660, 880], 0.1, { type: 'square', vol: 0.07 }),
  miss: () => noise(0, 0.35, 900, 0.3, 200),
  hit: () => { noise(0, 0.5, 2600, 0.55, 90); tone(130, 0, 0.4, { type: 'sawtooth', to: 40, vol: 0.25 }); },
  cannon: () => { noise(0, 0.05, 6000, 0.5); noise(0.01, 0.6, 1400, 0.6, 60); tone(110, 0, 0.45, { type: 'triangle', to: 30, vol: 0.6 }); noise(0.25, 0.9, 420, 0.16, 70); },
  win: () => tune([523, 659, 784, 1047], 0.13, { type: 'triangle', vol: 0.22 }),
  loss: () => tune([392, 330, 262], 0.2, { type: 'triangle', vol: 0.18 }),
  draw: () => tune([440, 440], 0.18, { type: 'triangle', vol: 0.16 }),
  pop: () => tone(420, 0, 0.12, { to: 900, vol: 0.18 }),
  nitro: () => { noise(0, 0.9, 500, 0.4, 3800); tone(90, 0, 0.7, { type: 'sawtooth', to: 260, vol: 0.14 }); },
  beep: () => tone(440, 0, 0.16, { type: 'square', vol: 0.09 }),
  go: () => tone(880, 0, 0.5, { type: 'square', vol: 0.1 }),
  pass: () => { noise(0, 0.42, 700, 0.34, 2600); tone(210, 0, 0.45, { type: 'sawtooth', to: 95, vol: 0.09 }); },
  gear: () => { noise(0, 0.07, 1500, 0.26, 300); tone(95, 0, 0.09, { type: 'square', to: 50, vol: 0.1 }); },
  scrape: () => noise(0, 0.16, 6500, 0.16, 3000),
  skid: () => noise(0, 0.28, 3200, 0.12, 1500),
  kick: () => { tone(170, 0, 0.13, { type: 'triangle', to: 48, vol: 0.7 }); noise(0, 0.06, 3400, 0.5, 700); },
  post: () => { tone(620, 0, 0.7, { type: 'triangle', to: 590, vol: 0.32 }); tone(1480, 0, 0.45, { to: 1440, vol: 0.14 }); noise(0, 0.04, 5000, 0.3); },
  whistle: () => { for (let k = 0; k < 9; k++) tone(k % 2 ? 2650 : 2380, k * 0.035, 0.05, { type: 'square', vol: 0.045 }); },
  brush: () => { for (let k = 0; k < 6; k++) noise(k * 0.17, 0.14, 5200 - (k % 2) * 1400, 0.09, 2600); },
  dryer: () => { noise(0, 0.55, 1500, 0.17, 2600); tone(230, 0, 0.5, { type: 'sawtooth', to: 190, vol: 0.018 }); },
  sparkle: () => tune([1568, 2093, 2637, 3136], 0.06, { vol: 0.055 }),
  usp: () => { noise(0, 0.03, 7000, 0.5); noise(0.01, 0.2, 2600, 0.45, 200); tone(260, 0, 0.09, { type: 'triangle', to: 70, vol: 0.4 }); },
  deagle: () => { noise(0, 0.04, 8000, 0.6); noise(0.01, 0.42, 2000, 0.6, 110); tone(190, 0, 0.18, { type: 'triangle', to: 42, vol: 0.6 }); },
  mp5: () => { noise(0, 0.025, 6000, 0.36); noise(0.008, 0.11, 2900, 0.36, 300); tone(230, 0, 0.06, { type: 'triangle', to: 80, vol: 0.28 }); },
  ak: () => { noise(0, 0.03, 8000, 0.5); noise(0.008, 0.2, 2200, 0.52, 150); tone(165, 0, 0.11, { type: 'triangle', to: 46, vol: 0.5 }); },
  m4: () => { noise(0, 0.025, 9000, 0.46); noise(0.008, 0.16, 3200, 0.42, 220); tone(210, 0, 0.08, { type: 'triangle', to: 60, vol: 0.36 }); },
  awp: () => { noise(0, 0.05, 9000, 0.7); noise(0.012, 0.9, 1900, 0.65, 70); tone(140, 0, 0.3, { type: 'triangle', to: 30, vol: 0.7 }); noise(0.5, 0.05, 3400, 0.2, 900); noise(0.78, 0.05, 3000, 0.2, 900); },
  drob: () => { noise(0, 0.05, 8000, 0.7); noise(0.01, 0.55, 1700, 0.68, 90); tone(120, 0, 0.24, { type: 'triangle', to: 34, vol: 0.65 }); noise(0.42, 0.05, 2600, 0.2, 800); noise(0.56, 0.05, 3200, 0.2, 900); },
  swish: () => noise(0, 0.14, 3200, 0.24, 900),
  blast: () => { noise(0, 0.05, 7000, 0.8); noise(0.015, 1.1, 1300, 0.9, 50); tone(90, 0, 0.6, { type: 'triangle', to: 26, vol: 0.8 }); },
  ping: () => { noise(0, 0.05, 9000, 0.8); tone(3300, 0.03, 1.6, { vol: 0.12 }); },
  hiss: () => noise(0, 1.6, 5200, 0.2, 2400),
  clip: () => { noise(0, 0.04, 2600, 0.22, 700); tone(900, 0, 0.03, { type: 'square', to: 400, vol: 0.04 }); },
  dry: () => noise(0, 0.03, 3800, 0.2, 1500),
  step: () => noise(0, 0.07, 620, 0.3, 160),
  tink: () => { tone(1900, 0, 0.06, { type: 'triangle', to: 1400, vol: 0.2 }); noise(0, 0.02, 7000, 0.14); },
  ding: () => { tone(2500, 0, 0.16, { type: 'triangle', to: 2300, vol: 0.24 }); tone(3400, 0.01, 0.1, { vol: 0.08 }); },
  ouch: () => { noise(0, 0.08, 900, 0.5, 200); tone(120, 0, 0.1, { type: 'triangle', to: 60, vol: 0.4 }); },
  blip: () => tone(2350, 0, 0.07, { type: 'square', vol: 0.07 }),
  boom: () => { noise(0, 0.06, 7000, 0.8); noise(0.02, 1.9, 1100, 0.95, 45); tone(75, 0, 1.1, { type: 'triangle', to: 22, vol: 0.9 }); noise(0.5, 1.8, 350, 0.3, 60); },
  coin: () => tune([988, 1319], 0.08, { type: 'square', vol: 0.07 }),
};
// Motor ovozi: har kadrda chaqiriladi, chaqirilmay qolsa o'zi o'chadi. pace 0..1, hot - nitro yoki drift.
let motor;
export function engine(pace, hot = 0) {
  if (!on || !ctx || ctx.state !== 'running') {
    for (const g of motor ? [motor.gain, motor.gust] : []) g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    return;
  }
  if (!motor) {
    const [a, b, filter, gain] = [ctx.createOscillator(), ctx.createOscillator(), ctx.createBiquadFilter(), ctx.createGain()];
    a.type = b.type = 'sawtooth';
    filter.type = 'lowpass';
    gain.gain.value = 0;
    a.connect(filter);
    b.connect(filter);
    filter.connect(gain).connect(ctx.destination);
    a.start();
    b.start();
    // Shamol: tezlik oshgani sari kuchayadi.
    const [air, wind, gust] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain()];
    noise(0, 0.01, 200, 0.001);
    air.buffer = hiss;
    air.loop = true;
    wind.type = 'bandpass';
    wind.Q.value = 0.6;
    gust.gain.value = 0;
    air.connect(wind).connect(gust).connect(ctx.destination);
    air.start();
    motor = { a, b, filter, gain, wind, gust };
  }
  const t = ctx.currentTime;
  // Tezlik oshgani sari besh "uzatma" bo'ylab ovoz ko'tarilib tushadi.
  const gear = Math.min(4.99, pace * 5);
  const freq = 52 + Math.floor(gear) * 9 + (gear % 1) * 34 + hot * 26;
  motor.a.frequency.setTargetAtTime(freq, t, 0.04);
  motor.b.frequency.setTargetAtTime(freq * 1.51, t, 0.04);
  motor.filter.frequency.setTargetAtTime(260 + pace * 620 + hot * 500, t, 0.06);
  motor.wind.frequency.setTargetAtTime(350 + pace * 900 + hot * 500, t, 0.1);
  motor.gust.gain.cancelScheduledValues(t);
  motor.gust.gain.setTargetAtTime(pace * pace * 0.07 + hot * 0.03, t, 0.1);
  motor.gust.gain.setTargetAtTime(0, t + 0.25, 0.08);
  motor.gain.gain.cancelScheduledValues(t);
  motor.gain.gain.setTargetAtTime(0.035 + pace * 0.02 + hot * 0.015, t, 0.05);
  motor.gain.gain.setTargetAtTime(0, t + 0.25, 0.08);
}
// Yozib olingan ovozlar (muxlislar). Birinchi kerak bo'lganda yuklanadi.
const clips = {};
const load = (name) => (clips[name] ||= fetch(`ovoz/${name}-1.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('ovoz')))).then((raw) => new Promise((ok, no) => ctx.decodeAudioData(raw, ok, no))).catch(() => {
  delete clips[name];
  return null;
}));
const able = () => on && ctx && ctx.state === 'running';
export function shout(name, vol = 1) {
  if (!able()) return;
  const late = performance.now();
  load(name).then((buffer) => {
    if (!buffer || !able() || performance.now() - late > 700) return;
    const [src, gain] = [ctx.createBufferSource(), ctx.createGain()];
    src.buffer = buffer;
    gain.gain.value = vol;
    src.connect(gain).connect(ctx.destination);
    src.start();
  });
}
// Tribuna shovqini: har kadrda chaqiriladi, chaqirilmay qolsa o'zi o'chadi.
let hum;
export function stands(vol, cries = ['gol', 'uf']) {
  if (!able()) {
    if (hum?.gain) hum.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    return;
  }
  if (!hum) {
    hum = {};
    for (const name of cries) load(name);
    load('kutish').then((buffer) => {
      if (!buffer) return;
      const [src, gain] = [ctx.createBufferSource(), ctx.createGain()];
      src.buffer = buffer;
      src.loop = true;
      [src.loopStart, src.loopEnd] = [0.2, buffer.duration - 0.2];
      gain.gain.value = 0;
      src.connect(gain).connect(ctx.destination);
      src.start();
      hum.gain = gain;
    });
  }
  if (!hum.gain) return;
  const t = ctx.currentTime;
  hum.gain.gain.cancelScheduledValues(t);
  hum.gain.gain.setTargetAtTime(vol, t, 0.25);
  hum.gain.gain.setTargetAtTime(0, t + 0.6, 0.15);
}
export function sound(name) {
  if (!on || !ctx || ctx.state !== 'running') return;
  SOUNDS[name]();
}
// Masofadan eshitiladigan ovoz: vol 0..1, side -1 (chap) .. 1 (oʻng).
export function hear(name, vol, side = 0) {
  if (vol < 0.02 || !on || !ctx || ctx.state !== 'running') return;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  if (ctx.createStereoPanner) {
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, side)) * 0.8;
    gain.connect(pan).connect(ctx.destination);
  } else gain.connect(ctx.destination);
  way = gain;
  SOUNDS[name]();
  way = null;
}
export function buzz(kind) {
  const h = tg?.HapticFeedback;
  if (kind === 'win') h?.notificationOccurred('success');
  else if (kind === 'loss') h?.notificationOccurred('error');
  else h?.impactOccurred(kind === 'hit' ? 'heavy' : 'medium');
}

export function soundButton(b) {
  const draw = () => {
    b.textContent = on ? '🔊' : '🔇';
    b.ariaLabel = on ? 'Ovozni oʻchirish' : 'Ovozni yoqish';
  };
  b.onclick = () => {
    on = !on;
    try {
      localStorage.setItem(KEY, on ? '1' : '0');
    } catch {
      // yuqoridagi kabi
    }
    draw();
    unlock();
    sound('pop');
  };
  draw();
}

const still = matchMedia('(prefers-reduced-motion: reduce)');
function fly(emoji, css, frames, ms) {
  const el = document.createElement('span');
  el.textContent = emoji;
  el.className = 'fly-emoji';
  el.ariaHidden = 'true';
  el.style.cssText = `position:fixed;z-index:20;pointer-events:none;line-height:1;${css}`;
  document.body.append(el);
  el.animate(frames, { duration: ms, easing: 'ease-out', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
}
// Yuborilgan reaksiya: from elementdan ekran o'rtasiga uchadi.
export function react(emoji, from) {
  const r = from.getBoundingClientRect();
  const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
  const [dx, dy] = still.matches ? [0, 0] : [innerWidth / 2 - x, Math.min(innerHeight * 0.4, 330) - y];
  fly(emoji, `left:${x - 32}px;top:${y - 32}px;font-size:64px`, [
    { transform: 'scale(.3)', opacity: 0.4 },
    { transform: `translate(${dx}px, ${dy}px) scale(1.5) rotate(-8deg)`, opacity: 1, offset: 0.35 },
    { transform: `translate(${dx}px, ${dy - 12}px) scale(1.35) rotate(8deg)`, opacity: 1, offset: 0.75 },
    { transform: `translate(${dx}px, ${dy - 70}px) scale(1)`, opacity: 0 },
  ], 1700);
  sound('pop');
}
export function burst(emojis, n = 18) {
  if (still.matches) return;
  const list = [...emojis];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const d = 90 + Math.random() * 130;
    fly(list[i % list.length], `left:50%;top:38%;font-size:${20 + Math.random() * 18}px`, [
      { transform: 'translate(-50%, -50%) scale(.2)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${Math.cos(a) * d * 1.15}px, ${Math.sin(a) * d + 230}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], 1500 + Math.random() * 600);
  }
}

// Stiker va iboralarda qolgan bepul bosishlar soni. left: null - cheklanmagan.
export function counts(buttons, left) {
  for (const b of buttons) {
    const n = left?.[b.dataset.tap];
    if (n === undefined) delete b.dataset.left;
    else b.dataset.left = n || '🔒';
  }
}
