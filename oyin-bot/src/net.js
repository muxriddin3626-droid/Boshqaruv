// Telegram bilan aloqa uzilsa (socket hang up), so'rov o'zi qayta yuboriladi va hech qachon cheksiz kutmaydi.
// Prototipga qo'yiladi: telegraf har bir update uchun alohida Telegram obyekti yaratadi.
const { Telegram } = require('telegraf');

const LOST = new Set(['ECONNRESET', 'EPIPE', 'ECONNREFUSED', 'EAI_AGAIN']);
const TRIES = 3;
const WAIT_MS = 40000;

function patch(proto = Telegram.prototype, wait = WAIT_MS) {
  const callApi = proto.callApi;
  proto.callApi = async function (method, payload, options = {}) {
    if (options.signal) return callApi.call(this, method, payload, options);
    for (let i = 1; ; i++) {
      const stop = new AbortController();
      const timer = setTimeout(() => stop.abort(), wait);
      try {
        return await callApi.call(this, method, payload, { ...options, signal: stop.signal });
      } catch (e) {
        if (!LOST.has(e.code) || i === TRIES) throw e;
        console.warn(`Telegram aloqasi uzildi (${method}, ${e.code}), qayta yuborilmoqda.`);
        await new Promise((r) => setTimeout(r, 300 * i));
      } finally {
        clearTimeout(timer);
      }
    }
  };
}

module.exports = { patch };
