// Telegram bilan aloqa uzilsa (socket hang up), so'rov o'zi qayta yuboriladi va hech qachon cheksiz kutmaydi.
// Telegram juda ko'p xabardan charchasa (429), aytgan vaqtini kutadi.
// Prototipga qo'yiladi: telegraf har bir update uchun alohida Telegram obyekti yaratadi.
const { Telegram, TelegramError } = require('telegraf');

const LOST = new Set(['ECONNRESET', 'EPIPE', 'ECONNREFUSED', 'EAI_AGAIN', 'ETIMEDOUT', 'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_SOCKET']);
const TRIES = 3;
const WAIT_MS = 40000;
const MAX_PAUSE = 30; // soniya

// Telefondan kelgan fayl (Buffer). Telegraf uni hajmini aytmasdan bo'laklab yuboradi va Render'da aloqa
// uzilib qolardi, shuning uchun faylni Node'ning o'z fetch'i Content-Length bilan yuboradi.
const isFile = (v) => Buffer.isBuffer(v?.source);
async function upload(tg, method, payload, signal) {
  const form = new FormData();
  for (const [key, v] of Object.entries(payload)) {
    if (isFile(v)) form.append(key, new Blob([v.source]), v.filename || `${key}.jpg`);
    else if (v !== undefined && v !== null) form.append(key, typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  const { apiRoot, apiMode, testEnv } = tg.options;
  const res = await fetch(new URL(`./${apiMode}${tg.token}${testEnv ? '/test' : ''}/${method}`, apiRoot), { method: 'POST', body: form, signal });
  const data = await res.json().catch(() => ({ error_code: res.status, description: res.statusText }));
  if (!data.ok) throw new TelegramError(data, { method, payload: {} });
  return data.result;
}

function patch(proto = Telegram.prototype, wait = WAIT_MS) {
  const callApi = proto.callApi;
  proto.callApi = async function (method, payload, options = {}) {
    if (options.signal) return callApi.call(this, method, payload, options);
    for (let i = 1; ; i++) {
      const stop = new AbortController();
      const timer = setTimeout(() => stop.abort(), wait);
      try {
        if (Object.values(payload).some(isFile)) return await upload(this, method, payload, stop.signal);
        return await callApi.call(this, method, payload, { ...options, signal: stop.signal });
      } catch (e) {
        // Telegram "sekinroq" desa (429), xabar yo'qolmaydi: aytgan vaqtini kutib qayta yuboriladi.
        const pause = e.response?.parameters?.retry_after;
        if (pause && pause <= MAX_PAUSE && i < TRIES && method !== 'sendChatAction') {
          await new Promise((r) => setTimeout(r, pause * 1000 + Math.random() * 1000));
          continue;
        }
        const code = e.cause?.code || e.code;
        if (!LOST.has(code) || i === TRIES) throw e;
        console.warn(`Telegram aloqasi uzildi (${method}, ${code}), qayta yuborilmoqda.`);
        await new Promise((r) => setTimeout(r, 300 * i));
      } finally {
        clearTimeout(timer);
      }
    }
  };
}

// Ishga tushishda Telegram bir oz javob bermasa, bot yiqilmaydi. Telegramning o'z rad javobi (noto'g'ri token) darrov qaytadi.
async function patient(fn, tries = 10, pause = 2000) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof TelegramError || i === tries) throw e;
      console.warn(`Telegram javob bermadi (${e.code || e.name}), qayta urinilmoqda: ${i}`);
      await new Promise((r) => setTimeout(r, pause));
    }
  }
}

module.exports = { patch, patient };
