// Telegram bot: buyurtma egaga chek bilan boradi, tasdiq tugma bilan beriladi, mijozga havola va mehmonlar javobi keladi.
// Webhook orqali ishlaydi. TELEGRAM_BOT_TOKEN bo'lmasa, sayt botsiz ishlayveradi.
const crypto = require('crypto');
const db = require('./db');
const settings = require('./settings');
const THEMES = require('../public/themes.js');
const Cards = require('../public/cards.js');

const token = () => (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const admins = () => (process.env.TELEGRAM_ADMIN_IDS || '').split(/[\s,]+/).filter((s) => /^\d+$/.test(s));
const site = () => (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
const MAX_CHATS = 5; // bitta taklifnomaga ulanadigan Telegramlar (kelin, kuyov, ota-onalar)

const mac = (kind, text) => crypto.createHmac('sha256', token()).update(`${kind}:${text}`).digest('base64url').slice(0, 32);
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
// Faqat ASCII solishtiriladi: aks holda bayt uzunligi farq qilib, xato chiqadi
const match = (given, real) => /^[\w-]+$/.test(given) && same(given, real);
const editKey = (slug) => mac('edit', slug);
const isEditKey = (slug, key) => !!token() && match(String(key), editKey(slug));
const isWebhook = (secret) => !!token() && match(String(secret || ''), mac('webhook', ''));

async function call(method, body) {
  const form = body instanceof FormData;
  let j;
  try {
    const r = await fetch(`${process.env.TELEGRAM_API || 'https://api.telegram.org'}/bot${token()}/${method}`, {
      method: 'POST', headers: form ? {} : { 'Content-Type': 'application/json' }, body: form ? body : JSON.stringify(body || {}), signal: AbortSignal.timeout(20_000),
    });
    j = await r.json();
  } catch (e) {
    throw new Error(`Telegram ${method}: ${e.name}`); // manzilda token bor, shuning uchun asl xato yozilmaydi
  }
  if (!j.ok) throw Object.assign(new Error(`Telegram ${method}: ${j.description}`), { code: j.error_code });
  return j.result;
}
const text = (chat, t, rows) => call('sendMessage', { chat_id: chat, text: t, link_preview_options: { is_disabled: true }, ...(rows && rows.length ? { reply_markup: { inline_keyboard: rows } } : {}) });

const { names } = require('../public/events.js');
const day = (d) => d.date.split('-').reverse().join('.');
const link = (slug) => `${site()}/t/${slug}`;
const editLink = (slug, card) => `${site()}/${card ? 'tabrik' : 'yangi'}#${slug}.${editKey(slug)}`;

// Tugma va havolalarga 64 belgi sig'adi, slug esa uzunroq bo'lishi mumkin: oxiridagi 6 belgi va imzo yuboriladi
const ref = (slug, kind, n) => `${slug.slice(-6)}_${mac(kind, slug).slice(0, n)}`;
async function bySlugRef(r, kind, n) {
  const m = /^([0-9a-f]{6})_([\w-]+)$/.exec(r || '');
  if (!m) return null;
  const rows = await db.all('SELECT slug, data, status, contact, receipt, receipt_type FROM invitations WHERE slug LIKE ?', [`%-${m[1]}`]);
  return rows.find((row) => match(r, ref(row.slug, kind, n))) || null;
}
const stamp = (receipt) => crypto.createHash('sha256').update(Buffer.from(receipt)).digest('hex').slice(0, 8);

let me; // bot nomi bir marta so'raladi
async function username() {
  if (!token()) return '';
  me ||= call('getMe').then((r) => r.username);
  try {
    return await Promise.race([me, new Promise((r) => setTimeout(r, 3000, '').unref())]); // Telegram sekin bo'lsa, sahifa kutib qolmasin
  } catch (e) {
    me = undefined;
    console.error(e.message);
    return '';
  }
}
// Mijoz shu havolani bossa, bot uning taklifnomasiga ulanadi
const connectUrl = async (slug) => {
  const u = await username();
  return u && `https://t.me/${u}?start=${ref(slug, 'connect', 32)}`;
};

async function sendOrder(chat, row) {
  const d = JSON.parse(row.data);
  const caption = [`🔔 Buyurtma: ${names(d)}`, ...(d.kind ? [`Sevgi va tabriklar: ${Cards.CARDS[d.theme].name}`] : [`Sana: ${day(d)}, ${d.time}`, `Dizayn: ${THEMES[d.theme].name}`]), `Mijoz: ${row.contact}`, `Narx: ${settings.priceOf(d)} so'm`, link(row.slug), '', row.status === 'review' ? "⚠️ Oldin bekor qilingan, yangi chek yubordi. Tasdiqlamaguningizcha yopiq turadi." : "Taklifnoma o'zi ochildi. Pul tushganini bank ilovasida tekshiring."].join('\n');
  const id = `${ref(row.slug, 'order', 16)}:${stamp(row.receipt)}`;
  const reply_markup = JSON.stringify({ inline_keyboard: [[{ text: '✅ Pul tushgan', callback_data: `paid:${id}` }, { text: '❌ Bekor qilish', callback_data: `rejected:${id}` }]] });
  const post = (method, field) => {
    const f = new FormData();
    for (const [k, v] of Object.entries({ chat_id: chat, caption, reply_markup })) f.append(k, v);
    f.append(field, new Blob([Buffer.from(row.receipt)], { type: row.receipt_type }), `chek.${row.receipt_type.split('/')[1]}`);
    return call(method, f);
  };
  // Juda cho'ziq skrinshotni Telegram surat qilib olmaydi: fayl qilib yuboriladi
  await post('sendPhoto', 'photo').catch(() => post('sendDocument', 'document'));
}
async function orderSent(slug) {
  if (!token() || !admins().length) return;
  const row = await db.get('SELECT slug, data, status, contact, receipt, receipt_type FROM invitations WHERE slug = ?', [slug]);
  await Promise.all(admins().map((a) => sendOrder(a, row).catch((e) => console.error(e.message))));
}

async function toCustomer(slug, t, rows) {
  if (!token()) return;
  const chats = await db.all('SELECT chat FROM bot_chats WHERE slug = ?', [slug]);
  await Promise.all(chats.map(({ chat }) => text(chat, t, rows).catch(async (e) => {
    if (e.code === 403) await db.run('DELETE FROM bot_chats WHERE chat = ?', [chat]); // botni bloklagan
    else console.error(e.message);
  })));
}
const buttons = (slug, active, card) => [...(active ? [[{ text: 'Taklifnomani ochish', url: link(slug) }]] : []), [{ text: 'Tahrirlash va javoblar', url: editLink(slug, card) }]];
const statusChanged = (slug, data, status) => {
  const { contact } = settings.get();
  const url = `\n\nMehmonlarga shu havolani yuboring:\n${link(slug)}`;
  return toCustomer(slug, {
    pending: `✅ Chek qabul qilindi, taklifnoma tayyor!\n${names(data)}${url}`,
    paid: `✅ To'lov tasdiqlandi: ${names(data)}${url}`,
    rejected: `❌ To'lov tushmagan, taklifnoma to'xtatildi: ${names(data)}.\nChekni tekshirib, qayta yuboring.${contact ? `\nSavollar uchun: ${contact}` : ''}`,
  }[status], buttons(slug, status !== 'rejected', !!data.kind));
};
const guestAnswered = (slug, data, g) => toCustomer(slug, [`${g.attend ? `✅ ${g.name} keladi, ${g.guests} kishi` : `❌ ${g.name} kela olmaydi`}`, g.phone && `Tel: ${g.phone}`, g.prefs.join(', '), names(data)].filter(Boolean).join('\n'));

// «Sevgi va tabriklar»: ochildi (javob bo'sh) yoki javob keldi
const cardNews = (slug, d, list) => toCustomer(slug, list.length ? `💌 ${d.groom} javob berdi:\n${list.join('\n')}` : `👀 ${d.groom} maktubingizni ochdi`);

async function connect(chat, code) {
  const row = await bySlugRef(code, 'connect', 32);
  if (!row) return text(chat, "Havola noto'g'ri yoki eskirgan. Taklifnoma sahifangizdagi Telegram tugmasini qayta bosing.");
  const { rowsAffected } = await db.run('INSERT INTO bot_chats (slug, chat) SELECT ?, ? WHERE (SELECT COUNT(*) FROM bot_chats WHERE slug = ?) < ? ON CONFLICT DO NOTHING', [row.slug, chat, row.slug, MAX_CHATS]);
  if (!rowsAffected && !(await db.get('SELECT 1 AS x FROM bot_chats WHERE slug = ? AND chat = ?', [row.slug, chat]))) return text(chat, `Bu taklifnomaga ${MAX_CHATS} ta Telegram ulangan, boshqa ulab bo'lmaydi.`);
  await text(chat, `Ulandi: ${names(JSON.parse(row.data))} 💍\n\nTo'lov tekshirilganda va mehmonlar javob berganda shu yerga yozaman.\n"Tahrirlash" havolasini hech kimga bermang.\nTo'xtatish: /stop`, buttons(row.slug, !settings.get().price || ['paid', 'pending'].includes(row.status), !!JSON.parse(row.data).kind));
}

async function message(m) {
  const chat = String(m.chat.id);
  if (m.chat.type !== 'private') return;
  const [cmd, arg] = String(m.text || '').trim().split(/\s+/);
  const isAdmin = admins().includes(chat);
  if (cmd === '/start' && arg) return connect(chat, arg);
  if (cmd === '/id') return text(chat, `Sizning Telegram ID raqamingiz: ${chat}`);
  if (cmd === '/stop') {
    await db.run('DELETE FROM bot_chats WHERE chat = ?', [chat]);
    return text(chat, "Xabarlar to'xtatildi. Qayta ulash uchun taklifnoma sahifangizdagi Telegram tugmasini bosing.");
  }
  if (cmd === '/buyurtmalar' && isAdmin) {
    const rows = await db.all("SELECT slug, data, status, contact, receipt, receipt_type FROM invitations WHERE status IN ('pending', 'review') AND receipt IS NOT NULL ORDER BY created_at LIMIT 10");
    if (!rows.length) return text(chat, "Tekshiriladigan buyurtma yo'q.");
    for (const r of rows) await sendOrder(chat, r);
    return;
  }
  const mine = await db.all('SELECT i.slug, i.data FROM bot_chats b JOIN invitations i ON i.slug = b.slug WHERE b.chat = ? ORDER BY i.created_at DESC LIMIT 5', [chat]);
  const rows = mine.map((r) => [{ text: `💍 ${names(JSON.parse(r.data))}`, url: editLink(r.slug, !!JSON.parse(r.data).kind) }]);
  rows.push([{ text: 'Dizaynlarni ko\'rish', web_app: { url: `${site()}/` } }]);
  await text(chat, isAdmin
    ? "Siz egasisiz: yangi buyurtmalar shu yerga chek bilan keladi.\nTekshirilmaganlarini qayta ko'rish: /buyurtmalar"
    : "Assalomu alaykum! Bu yerda to'yingiz uchun chiroyli onlayn taklifnoma yasaysiz.\nDizayn tanlang, ma'lumotlarni yozing va havolani mehmonlarga yuboring.", rows);
}

async function button(q, setStatus) {
  const answer = (t) => call('answerCallbackQuery', { callback_query_id: q.id, text: t });
  if (!admins().includes(String(q.from.id))) return answer("Bu tugma faqat egasi uchun");
  const [status, r, version] = String(q.data).split(':');
  const row = ['paid', 'rejected'].includes(status) && (await bySlugRef(r, 'order', 16));
  if (!row) return answer('Buyurtma topilmadi');
  const close = async (t) => {
    await answer(t);
    if (q.message) await call('editMessageCaption', { chat_id: q.message.chat.id, message_id: q.message.message_id, caption: `${q.message.caption || ''}\n\n${t}` });
  };
  const DONE = { paid: '✅ Tasdiqlandi', rejected: '❌ Bekor qilindi', draft: "To'lanmagan" };
  if (!['pending', 'review'].includes(row.status)) return close(DONE[row.status]);
  if (stamp(row.receipt) !== version) return close('Mijoz yangi chek yuborgan, keyingi xabarga qarang');
  await close((await setStatus(row.slug, status, true)) ? DONE[status] : 'Bu buyurtma allaqachon ko\'rilgan');
}

async function update(u, setStatus) {
  try {
    if (u.message) await message(u.message);
    else if (u.callback_query) await button(u.callback_query, setStatus);
  } catch (e) {
    console.error(e.message);
  }
}

async function start() {
  if (!token()) return;
  if (!site().startsWith('https://')) return console.log('Bot ulanmadi: SITE_URL (https://...) kerak');
  if (!admins().length) console.log("TELEGRAM_ADMIN_IDS yo'q: botga /id yozib, chiqqan raqamni sozlamaga kiriting");
  try {
    await call('setWebhook', { url: `${site()}/api/bot`, secret_token: mac('webhook', ''), allowed_updates: ['message', 'callback_query'] });
    await call('setMyCommands', { commands: [{ command: 'start', description: 'Taklifnomalar' }, { command: 'id', description: 'Telegram ID raqamim' }, { command: 'stop', description: "Xabarlarni to'xtatish" }] });
    await call('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Dizaynlar', web_app: { url: `${site()}/` } } });
    console.log(`Bot ulandi: @${await username()}`);
  } catch (e) {
    console.error('Bot ulanmadi:', e.message);
  }
}

// Kartani begona odam almashtirsa, egasi darhol bilsin
const cardChanged = async (s) => {
  if (token()) await Promise.all(admins().map((a) => text(a, `💳 To'lov kartasi o'zgardi: **** ${s.card.slice(-4)}, ${s.holder}.\nBuni siz qilmagan bo'lsangiz, darhol admin parolini almashtiring.`)));
};

module.exports = { cardChanged, enabled: () => !!token(), start, update, isWebhook, isEditKey, connectUrl, orderSent, statusChanged, guestAnswered, cardNews };
