// Botni bloklagan (yoki akkauntini o'chirgan) odamlar: oyin_users.gone - shu payt, 0 - joyida.
// Ular tanishuvda va takliflarda ko'rinmaydi, botga qaytib yozsa yana ko'rinadi.
const { Telegram } = require('telegraf');
const db = require('./db');

const LEFT = /blocked by the user|user is deactivated/;
const CHECKED = 'gone_checked';

// Ketishdan oldin bot yuborgan oxirgi xabar turi (matni saqlanmaydi) - "nega ketishdi" hisobi uchun.
const TOPICS = [
  ['chaqiruv', /Birga oʻynaymiz!|Sizsiz zerikdik/],
  ['taklif', /Oʻynaysizmi\?|Istalgan payt oʻynashingiz|Kech qoldingiz/], ['obuna', /obuna|toʻlov|karta|Bepul xabar tugadi/i], ['turnir', /turnir/i],
  ['tanishuv', /anketa|tanishuv|❤️|yoqtir|suhbat|efir/i], ['oyin', /oʻyin|raqib|stol|doska|yutq|gʻalaba|magʻlub|durang/i], ['menyu', /menyu|xush kelibsiz|assalom|salom/i],
];
const topic = (text) => TOPICS.find(([, re]) => re.test(text))?.[0] || 'boshqa';
const FRESH_MS = 60 * 60 * 1000;
const lastSent = new Map(); // id -> { what, at }
function sent(id, text, now = Date.now()) {
  lastSent.delete(id);
  lastSent.set(id, { what: topic(text), at: now });
  if (lastSent.size > 5000) lastSent.delete(lastSent.keys().next().value);
}

function mark(id) {
  const last = lastSent.get(id);
  const why = last && Date.now() - last.at < FRESH_MS ? last.what : null;
  return db.run('UPDATE oyin_users SET gone = ?, gone_why = ? WHERE id = ? AND gone = 0', Date.now(), why, id);
}
const clear = (id) => db.run('UPDATE oyin_users SET gone = 0, gone_why = NULL WHERE id = ? AND gone > 0', id);

// Xabar 403 bilan qaytsa, odam belgilanadi. Prototipga qo'yiladi (net.js kabi).
function patch(proto = Telegram.prototype) {
  const callApi = proto.callApi;
  proto.callApi = async function (method, payload, options) {
    try {
      const res = await callApi.call(this, method, payload, options);
      const text = payload?.text || payload?.caption;
      if (text && payload.chat_id > 0 && method.startsWith('send')) sent(Number(payload.chat_id), text);
      return res;
    } catch (e) {
      const id = Number(payload?.chat_id);
      if (id > 0 && e.response?.error_code === 403 && LEFT.test(e.response.description)) {
        await mark(id).catch((err) => console.error('Bloklagan odam belgilanmadi:', err.message));
      }
      throw e;
    }
  };
}

// Oldin bloklab ketganlarni bir marta topadi: "yozmoqda" belgisi xabar ham, bildirishnoma ham emas.
async function check(telegram, pause = 120) {
  if (await db.one('SELECT 1 FROM oyin_settings WHERE key = ?', CHECKED)) return null;
  const rows = await db.all('SELECT id FROM oyin_users WHERE id > 0 AND visible = 1 AND gone = 0');
  for (const { id } of rows) {
    const wait = await telegram.sendChatAction(id, 'typing').then(() => 0, (e) => (e.response?.parameters?.retry_after || 0) * 1000);
    await new Promise((r) => setTimeout(r, pause + wait));
  }
  await db.run('INSERT OR REPLACE INTO oyin_settings (key, value) VALUES (?, ?)', CHECKED, String(Date.now()));
  return (await db.one('SELECT COUNT(*) AS n FROM oyin_users WHERE gone > 0')).n;
}

module.exports = { topic, patch, mark, clear, check };
