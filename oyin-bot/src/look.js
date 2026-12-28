// Bot suhbatining ko'rinishi: tugma ranglari, iqtibos qutisi va bo'lim rasmlari.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Telegram } = require('telegraf');

const quote = (text) => `<blockquote>${text}</blockquote>`;
const folded = (text) => `<blockquote expandable>${text}</blockquote>`;

// Rang tugmaning ma'nosiga qarab bir joyda beriladi. Eski Telegram buni e'tiborsiz qoldiradi.
const RED = /^(❌ Rad|⛔️|🏳|🗑)/u;
const GREEN = /^(✅|▶️|➕|⚔️)/u;
const BLUE = /^(🔁|📤|📡 Yangi|❤️ Tanishish|💬 Obuna)/u;
// Pastki menyu: doska o'yinlari ko'k, davra o'yinlari va jumboq yashil, bir kishilik va tanishuv qizil.
const KEYS = [
  [/👇$/u, undefined], // tur sarlavhasi rangsiz
  [/^(🃏 Durak,|🎲 Ludo|🟦|🏒|💣|🎯|🏰|🏁|🏃|🐍|⚽|💞|🕵|🛋|🔤|👗|🍬|🎂|🎀|🕶|🌈|🧠|🎱|🎨|🌉|💭|🖌)/u, 'success'],
  [/^(♟ Shaxmat|⚫|🔴|🎲|🃏|🧩|🚢|❌ Besh)/u, 'primary'],
  [/^(🎉|♟ Kunlik|💘)/u, 'success'],
  [/^(💬|📡|🌸|🏡|🎮)/u, 'danger'],
];
const inline = (b) => (RED.test(b.text) ? 'danger' : GREEN.test(b.text) ? 'success' : b.web_app || BLUE.test(b.text) ? 'primary' : undefined);
const key = (text) => KEYS.find(([re]) => re.test(text))?.[1];

function paint(markup) {
  if (!markup || typeof markup !== 'object') return markup;
  const put = (b, style) => (style && !b.style ? { ...b, style } : b);
  if (markup.inline_keyboard) return { ...markup, inline_keyboard: markup.inline_keyboard.map((row) => row.map((b) => put(b, inline(b)))) };
  if (!markup.keyboard) return markup;
  return { ...markup, keyboard: markup.keyboard.map((row) => row.map((b) => (typeof b === 'string' ? { text: b } : b)).map((b) => put(b, key(b.text)))) };
}

// Telegraf har update uchun yangi Telegram obyekti yaratadi, shuning uchun prototipga qo'yiladi (net.js kabi).
function patch(proto = Telegram.prototype) {
  const callApi = proto.callApi;
  proto.callApi = function (method, payload, options) {
    return callApi.call(this, method, payload?.reply_markup ? { ...payload, reply_markup: paint(payload.reply_markup) } : payload, options);
  };
}

// Rasm almashtirilsa manzili ham o'zgaradi, aks holda Telegram va telefon eskisini ko'rsataveradi.
const marks = new Map();
function version(name) {
  if (!marks.has(name)) {
    let mark = '0';
    try {
      mark = crypto.createHash('md5').update(fs.readFileSync(path.join(__dirname, '..', 'public', 'img', `${name}.jpg`))).digest('hex').slice(0, 8);
    } catch {
      // bunday rasm yo'q
    }
    marks.set(name, mark);
  }
  return marks.get(name);
}
const MAX_CAPTION = 1000;
const WIN = '5046509860389126442'; // 🎉 mushak effekti

function setup(bot, { publicUrl, send, html }) {
  const ready = new Map(); // rasm nomi -> Telegramdagi file_id
  let effects = true;
  return {
    // Bo'lim rasmi va tagida matn. Rasm ketmasa yoki matn uzun bo'lsa, oddiy xabar.
    async picture(id, name, text, extra) {
      if (text.length > MAX_CAPTION) return send(id, text, extra);
      try {
        const m = await bot.telegram.sendPhoto(id, ready.get(name) || `${publicUrl}/app/img/${name}.jpg?v=${version(name)}`, html({ caption: text, ...extra }));
        if (m.photo) ready.set(name, m.photo.at(-1).file_id);
        return m;
      } catch (e) {
        ready.delete(name);
        console.error(`Boʻlim rasmi ketmadi (${name}):`, e.message);
        return send(id, text, extra);
      }
    },
    // G'alaba xabari. Telegram effektni tanimasa, keyingilar effektsiz ketadi.
    async cheer(id, text, extra) {
      if (!effects) return send(id, text, extra);
      try {
        return await bot.telegram.sendMessage(id, text, html({ message_effect_id: WIN, ...extra }));
      } catch (e) {
        if (/effect/i.test(e.message)) effects = false;
        return send(id, text, extra);
      }
    },
  };
}

module.exports = { version, quote, folded, paint, patch, setup };
