// Bepul Render xizmati 15 daqiqa so'rov kelmasa uxlaydi va keyingi odam bir daqiqagacha kutadi.
// Bot odamlar faol vaqtda (Toshkent 09:00-24:00) o'z manzilini ochib turadi. Kechasi uxlaydi:
// oylik 750 bepul soat hisobdagi hamma xizmatga umumiy, bittasi hammasini yeb qo'ymasin.
const EVERY = 10 * 60 * 1000;
const FROM = 9;

const busy = (now = Date.now()) => new Date(now + 5 * 3600e3).getUTCHours() >= FROM;

const ping = (url, now) =>
  busy(now) ? fetch(url, { signal: AbortSignal.timeout(20000) }).then((r) => r.ok, (e) => console.warn('Uygʻotish soʻrovi oʻtmadi:', e.message)) : null;

function start(url) {
  if (process.env.RENDER) setInterval(() => ping(url), EVERY);
}

module.exports = { start, ping, busy };
