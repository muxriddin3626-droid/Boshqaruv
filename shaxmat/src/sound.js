// Ovozlar fayllarsiz, brauzerning o'zida yasaladi.
let noise;
function hiss(ac, out, t, freq, q, len, vol) {
  if (noise?.sampleRate !== ac.sampleRate) {
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5, len + .02);
}
function tone(ac, out, t, freq, len, vol, type = 'sine', to = freq) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len);
}
// Yog'och donaning taxtaga tegishi.
function knock(ac, out, t, k = 1) {
  hiss(ac, out, t, 1900 * k, 1.2, .05, .9);
  tone(ac, out, t, 330 * k, .11, .55, 'triangle', 170 * k);
}
export const SOUNDS = {
  move: (ac, out, t) => knock(ac, out, t),
  take: (ac, out, t) => { knock(ac, out, t, 1.5); knock(ac, out, t + .075, .75); },
  check: (ac, out, t) => { tone(ac, out, t + .1, 880, .16, .3, 'triangle'); tone(ac, out, t + .24, 1175, .28, .3, 'triangle'); },
  x: (ac, out, t) => { hiss(ac, out, t, 2600, 1.5, .1, .8); hiss(ac, out, t + .13, 2200, 1.5, .11, .8); },
  o: (ac, out, t) => hiss(ac, out, t, 1700, 1.5, .26, .8),
  message: (ac, out, t) => { tone(ac, out, t, 740, .1, .25); tone(ac, out, t + .08, 988, .16, .25); },
  win: (ac, out, t) => [523, 659, 784, 1047].forEach((f, i) => tone(ac, out, t + .25 + i * .13, f, i === 3 ? .6 : .22, .32, 'triangle')),
  lose: (ac, out, t) => [440, 370, 294].forEach((f, i) => tone(ac, out, t + .25 + i * .2, f, i === 2 ? .6 : .28, .32, 'triangle')),
  draw: (ac, out, t) => [523, 523].forEach((f, i) => tone(ac, out, t + .25 + i * .22, f, .3, .3, 'triangle')),
};

let ac;
export const sound = { on: true };
// Telefonlar ovozga faqat bosish tugagach ruxsat beradi, shu sabab bir nechta hodisa.
function unlock() {
  try { ac ||= new AudioContext(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch {}
}
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) globalThis.addEventListener?.(e, unlock, true);

export function playSound(name, delay = 0) {
  if (sound.on && ac?.state === 'running') SOUNDS[name](ac, ac.destination, ac.currentTime + .005 + delay);
}
