// Ovoz yozish: istalgan telefonda ochilishi uchun 16 kHz mono WAV ga aylantiriladi.
const RATE = 16000;

function wav(samples) {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const put = (at, text) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  put(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  put(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  put(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Blob([view], { type: 'audio/wav' });
}

async function toWav(blob, max) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    const length = Math.min(max * RATE, Math.ceil(audio.duration * RATE));
    const off = new OfflineAudioContext(1, Math.max(1, length), RATE);
    const src = off.createBufferSource();
    src.buffer = audio;
    src.connect(off.destination);
    src.start();
    return { blob: wav((await off.startRendering()).getChannelData(0)), sec: length / RATE };
  } finally {
    ctx.close();
  }
}

// Natija: { stop() -> { blob, sec }, cancel() }
export async function record(max) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Bu telefonda ovoz yozib boʻlmaydi. Telegramni yangilab koʻring.');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => {
    throw new Error('Mikrofonga ruxsat berilmadi. Telefon sozlamalaridan Telegramga ruxsat bering.');
  });
  const rec = new MediaRecorder(stream);
  const parts = [];
  rec.ondataavailable = (e) => parts.push(e.data);
  rec.start();
  const end = () =>
    new Promise((done) => {
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        done(new Blob(parts, { type: rec.mimeType }));
      };
      if (rec.state === 'inactive') rec.onstop();
      else rec.stop();
    });
  return { stop: async () => toWav(await end(), max), cancel: end };
}

// Bir vaqtda bitta ovoz eshitiladi.
let now = null;
export function player(url, sec, make) {
  const audio = new Audio();
  audio.preload = 'none';
  const bar = make('i');
  const time = make('span', clock(sec));
  const button = make('button', '▶');
  button.type = 'button';
  button.ariaLabel = 'Ovozli xabarni eshitish';
  button.onclick = async () => {
    if (!audio.paused) return audio.pause();
    if (now && now !== audio) now.pause();
    now = audio;
    try {
      if (!audio.src) {
        button.textContent = '…';
        const res = await fetch(url);
        if (!res.ok) throw new Error();
        audio.src = URL.createObjectURL(await res.blob());
      }
      await audio.play();
    } catch {
      button.textContent = '⚠';
    }
  };
  audio.onplay = () => (button.textContent = '❚❚');
  audio.onpause = () => (button.textContent = '▶');
  audio.ontimeupdate = () => {
    bar.style.width = `${Math.min(100, (audio.currentTime / sec) * 100)}%`;
    time.textContent = clock(audio.currentTime || sec);
  };
  audio.onended = () => {
    bar.style.width = '0';
    time.textContent = clock(sec);
  };
  const line = make('div');
  line.className = 'line';
  line.append(bar);
  const box = make('div');
  box.className = 'voice';
  box.append(button, line, time);
  return box;
}
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
