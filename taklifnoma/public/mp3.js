// MP3 kadrlari bilan ishlash: brauzerda qo'shiqdan bo'lak kesish, serverda faylni tekshirish.
// Qayta kodlanmaydi, shuning uchun tez va sifat yo'qolmaydi.
(function (root) {
  const RATE = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
  const HZ = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  function header(b, i) {
    if (i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return null;
    const ver = (b[i + 1] >> 3) & 3; // 3: MPEG1, 2: MPEG2, 0: MPEG2.5
    const br = b[i + 2] >> 4;
    const sr = (b[i + 2] >> 2) & 3;
    if (ver === 1 || ((b[i + 1] >> 1) & 3) !== 1 || br === 0 || br === 15 || sr === 3) return null; // faqat Layer III
    const v1 = ver === 3;
    const hz = HZ[ver][sr];
    const size = Math.floor(((v1 ? 144 : 72) * RATE[v1 ? 1 : 2][br] * 1000) / hz) + ((b[i + 2] >> 1) & 1);
    return { size, sec: (v1 ? 1152 : 576) / hz };
  }
  const isInfo = (b, f) => {
    const s = String.fromCharCode(...b.subarray(f.at, f.at + Math.min(f.size, 60)));
    return s.includes('Xing') || s.includes('Info') || s.includes('VBRI');
  };
  // Barcha kadrlar: [{ at, size, sec }] yoki mp3 bo'lmasa null
  function frames(b) {
    let i = 0;
    if (b.length > 10 && b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127));
    const out = [];
    const limit = i + 65536;
    while (i < b.length - 4) {
      const h = header(b, i);
      // birinchi kadr ishonchli bo'lishi uchun undan keyingisi ham tekshiriladi
      if (h && (out.length || header(b, i + h.size))) {
        if (i + h.size > b.length) break;
        out.push({ at: i, size: h.size, sec: h.sec });
        i += h.size;
      } else if (!out.length) {
        if (++i > limit) return null;
      } else break; // oxiridagi teglar
    }
    if (out.length && isInfo(b, out[0])) out.shift();
    return out.length > 20 ? out : null;
  }
  // start soniyadan boshlab, ko'pi bilan sec soniya va maxBytes baytlik bo'lak
  function cut(b, list, start, sec, maxBytes) {
    let t = 0, i = 0;
    while (i < list.length && t < start) t += list[i++].sec;
    const from = i;
    let size = 0, len = 0;
    while (i < list.length && len < sec && size + list[i].size <= maxBytes) {
      size += list[i].size;
      len += list[i++].sec;
    }
    return { bytes: i > from ? b.slice(list[from].at, list[i - 1].at + list[i - 1].size) : b.slice(0, 0), sec: len };
  }
  const MP3 = { frames, cut, length: (list) => list.reduce((s, f) => s + f.sec, 0), MAX_BYTES: 2500000, MAX_SEC: 90 };
  if (typeof module !== 'undefined') module.exports = MP3;
  else root.MP3 = MP3;
})(this);
