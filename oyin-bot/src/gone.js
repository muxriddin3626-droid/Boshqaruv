// Botni bloklagan (yoki akkauntini o'chirgan) odamlar: oyin_users.gone - shu payt, 0 - joyida.
// Ular tanishuvda va takliflarda ko'rinmaydi, botga qaytib yozsa yana ko'rinadi.
const { Telegram } = require('telegraf');
const db = require('./db');

const LEFT = /blocked by the user|user is deactivated/;
const CHECKED = 'gone_checked';

const mark = (id) => db.run('UPDATE oyin_users SET gone = ? WHERE id = ? AND gone = 0', Date.now(), id);
const clear = (id) => db.run('UPDATE oyin_users SET gone = 0 WHERE id = ? AND gone > 0', id);

// Xabar 403 bilan qaytsa, odam belgilanadi. Prototipga qo'yiladi (net.js kabi).
function patch(proto = Telegram.prototype) {
  const callApi = proto.callApi;
  proto.callApi = async function (method, payload, options) {
    try {
      return await callApi.call(this, method, payload, options);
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

module.exports = { patch, mark, clear, check };
