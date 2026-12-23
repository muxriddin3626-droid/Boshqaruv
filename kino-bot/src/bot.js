require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const db = require('./db');
const { parseCaption } = require('./parse');
const ai = require('./identify');
const { extractFrames } = require('./frames');

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error('BOT_TOKEN topilmadi. .env faylida BOT_TOKEN ni belgilang.');
  process.exit(1);
}

const list = (v) =>
  String(v || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

// Bot admin bo'lgan, kinolar joylanadigan O'Z kanallaringiz (id yoki @username).
const SOURCE_CHANNELS = list(process.env.SOURCE_CHANNELS);
// Yangi kino qo'shilganda e'lon chiqadigan ommaviy kanal (ixtiyoriy).
const PUBLIC_CHANNEL = process.env.PUBLIC_CHANNEL || '';
// Majburiy obuna kanallari (ixtiyoriy). Bot bu kanallarda admin bo'lishi kerak.
const REQUIRED_CHANNELS = list(process.env.REQUIRED_CHANNELS);
const ADMIN_IDS = list(process.env.ADMIN_IDS).map(Number);
const PROTECT_CONTENT = process.env.PROTECT_CONTENT === '1';
// Bir foydalanuvchi kuniga necha marta rasm/video orqali kino qidira oladi (API pullik).
const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 10);
// Kanalga matnsiz kino tashlansa, bot post matnini o'zi yozib qo'yadi (0 — o'chirish).
const AI_EDIT_CAPTION = process.env.AI_EDIT_CAPTION !== '0';

const bot = new Telegraf(token);
let botUsername = '';

const isAdmin = (id) => ADMIN_IDS.includes(Number(id));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const clip = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

function esc(s) {
  return String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
}

function movieLabel(m) {
  return `${m.title}${m.year ? ` (${m.year})` : ''}`;
}

// ---------- Post matnidan kino ma'lumotlarini ajratib olish ----------

function extractMedia(msg) {
  if (msg.video) {
    return { fileId: msg.video.file_id, fileType: 'video', fileName: msg.video.file_name };
  }
  const doc = msg.document;
  if (doc && (/^video\//.test(doc.mime_type || '') || /\.(mp4|mkv|avi|mov|webm|m4v)$/i.test(doc.file_name || ''))) {
    return { fileId: doc.file_id, fileType: 'document', fileName: doc.file_name };
  }
  return null;
}

// Kanal postini (yoki admin yuborgan videoni) bazaga qo'shadi.
// notifyChat — natija haqida xabar yuboriladigan chat (admin botga yuborgan bo'lsa).
async function indexMovie(msg, channelId, messageId, notifyChat = null) {
  const media = extractMedia(msg);
  if (!media) return null;
  const caption = msg.caption || '';
  const info = parseCaption(caption, media.fileName);
  const result = await db.upsertMovie({
    ...info,
    caption,
    fileId: media.fileId,
    fileType: media.fileType,
    channelId,
    messageId,
  });
  // Avval aniqlanmay qolgan kinoga admin keyinroq nom yozsa — endi boyitib, e'lon qilamiz.
  const namedLater = !result.isNew && result.prevTitle === UNNAMED && info.source !== 'none';
  if (result.isNew || namedLater) {
    const job = { code: result.code, msg, media, info, caption, channelId, messageId, notifyChat };
    if (ai.enabled) {
      // Aniqlash 10-60 soniya olishi mumkin — Telegram'ni kutdirmaslik uchun fonda bajaramiz.
      enrichMovie(job).catch((err) => console.error(`#${result.code} ni boyitishda xato:`, err));
    } else {
      await announce({ ...info, code: result.code });
    }
  }
  return { ...info, ...result };
}

const UNNAMED = 'Nomsiz kino';

const infoOf = (r) => ({
  original_title: r.original_title || '',
  plot: r.plot || '',
  genres: r.genres || [],
  rating: r.rating || '',
  trailer_url: r.trailer_url || '',
});

// Yangi kinoni Claude orqali aniqlaydi, bazani yangilaydi, kerak bo'lsa kanal postini
// chiroyli qilib tahrirlaydi va e'lon chiqaradi.
async function enrichMovie(job) {
  const { code, info } = job;
  const fromCaption = info.source === 'caption';
  let r = null;
  try {
    if (fromCaption) {
      r = await ai.lookupByName(`${info.title}${info.year ? ` (${info.year})` : ''}`);
    } else {
      const images = await collectImages(job.msg);
      const hint = job.media.fileName ? `Fayl nomi: ${job.media.fileName}` : undefined;
      if (images.length > 0) r = await ai.identifyMovie(images, hint);
    }
  } catch (err) {
    console.error(`#${code} ni aniqlashda xato:`, err.message);
  }

  const ok = Boolean(r && r.identified && r.title && r.confidence !== 'low');
  const title = ok && !fromCaption ? r.title : info.title;
  const year = ok && !fromCaption ? r.year ?? info.year : info.year;
  const extra = ok ? infoOf(r) : null;
  await db.updateMeta(code, { title, year, info: extra });
  const movie = { code, title, year, info: extra };
  console.log(`#${code} ${ok ? `aniqlandi: ${title}` : 'aniqlanmadi'}`);

  // Admin matn yozmagan bo'lsa — kanal postiga nom, janr, syujet va kodni yozib qo'yamiz.
  const ownPost = job.channelId && !job.notifyChat && !job.caption.trim();
  if (ok && ownPost && AI_EDIT_CAPTION) {
    try {
      await bot.telegram.editMessageCaption(job.channelId, job.messageId, undefined, channelCaption(movie), {
        parse_mode: 'HTML',
      });
    } catch (err) {
      console.error(`#${code} post matnini tahrirlab bo'lmadi (botda "tahrirlash" huquqi bormi?):`, err.description || err.message);
    }
  }

  const admins = job.notifyChat ? [job.notifyChat] : ADMIN_IDS;
  if (ok && job.notifyChat) {
    await bot.telegram
      .sendMessage(job.notifyChat, `✨ #${code} aniqlandi: <b>${esc(movieLabel(movie))}</b>`, { parse_mode: 'HTML' })
      .catch(() => {});
  } else if (!ok && !fromCaption) {
    for (const id of admins) {
      await bot.telegram
        .sendMessage(
          id,
          `⚠️ #${code} kinoni aniqlay olmadim («${esc(info.title)}» nomi bilan saqlandi).\n` +
            "Kanal postiga kino nomini yozib qo'ying — bot bazani avtomatik yangilaydi.",
          { parse_mode: 'HTML' }
        )
        .catch(() => {});
    }
  }

  // Nomi umuman yo'q kinoni e'lon qilmaymiz — admin nom yozgach e'lon chiqadi.
  if (title !== UNNAMED) await announce(movie);
}

function infoLines(info) {
  const lines = [];
  if (!info) return lines;
  if (info.genres?.length) lines.push(`🎭 ${esc(info.genres.join(', '))}`);
  if (info.rating) lines.push(`⭐ ${esc(info.rating)}`);
  return lines;
}

function channelCaption(movie) {
  const lines = [`🎬 <b>${esc(movieLabel(movie))}</b>`, ...infoLines(movie.info)];
  if (movie.info?.plot) lines.push('', `📖 ${esc(clip(movie.info.plot, 600))}`);
  lines.push('', `🔢 Kod: <code>${movie.code}</code>`);
  if (botUsername) lines.push(`🤖 @${botUsername}`);
  return lines.join('\n');
}

async function announce(movie) {
  if (!PUBLIC_CHANNEL || !botUsername) return;
  const lines = [`🆕 <b>${esc(movieLabel(movie))}</b>`, ...infoLines(movie.info)];
  if (movie.info?.plot) lines.push('', `📖 ${esc(clip(movie.info.plot, 700))}`);
  lines.push('', `🔢 Kod: <code>${movie.code}</code>`, '', "Kinoni ko'rish uchun pastdagi tugmani bosing yoki botga kodni yuboring.");
  const buttons = [[Markup.button.url("🎬 Ko'rish", `https://t.me/${botUsername}?start=${movie.code}`)]];
  if (movie.info?.trailer_url) buttons.push([Markup.button.url('🎞 Treyler', movie.info.trailer_url)]);
  try {
    await bot.telegram.sendMessage(PUBLIC_CHANNEL, lines.join('\n'), {
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      ...Markup.inlineKeyboard(buttons),
    });
  } catch (err) {
    console.error("E'lon kanalga yuborilmadi:", err.description || err.message);
  }
}

function isSourceChannel(chat) {
  return SOURCE_CHANNELS.some(
    (c) => c === String(chat.id) || (chat.username && c.toLowerCase() === `@${chat.username.toLowerCase()}`)
  );
}

async function onChannelPost(post) {
  if (!isSourceChannel(post.chat)) {
    if (extractMedia(post)) {
      console.log(
        `Ro'yxatda yo'q kanaldan post keldi: ${post.chat.title} (id: ${post.chat.id}). ` +
          `Kinolarni olish uchun uni SOURCE_CHANNELS ga qo'shing.`
      );
    }
    return;
  }
  const res = await indexMovie(post, post.chat.id, post.message_id);
  if (res) console.log(`Kino ${res.isNew ? "qo'shildi" : 'yangilandi'}: #${res.code} ${res.title}`);
}

bot.on('channel_post', (ctx) => onChannelPost(ctx.channelPost));
bot.on('edited_channel_post', (ctx) => onChannelPost(ctx.editedChannelPost));

// ---------- Majburiy obuna ----------

async function missingSubscriptions(userId) {
  if (REQUIRED_CHANNELS.length === 0 || isAdmin(userId)) return [];
  const missing = [];
  for (const ch of REQUIRED_CHANNELS) {
    try {
      const m = await bot.telegram.getChatMember(ch, userId);
      const ok = ['creator', 'administrator', 'member'].includes(m.status) || (m.status === 'restricted' && m.is_member);
      if (!ok) missing.push(ch);
    } catch (err) {
      console.error(`Obunani tekshirib bo'lmadi (${ch}):`, err.description || err.message);
    }
  }
  return missing;
}

const pendingCode = new Map();

async function askToSubscribe(ctx, missing) {
  const buttons = [];
  for (const ch of missing) {
    let url = ch.startsWith('@') ? `https://t.me/${ch.slice(1)}` : null;
    let title = ch;
    try {
      const chat = await bot.telegram.getChat(ch);
      title = chat.title || ch;
      if (!url) url = chat.invite_link || (chat.username ? `https://t.me/${chat.username}` : null);
    } catch (_) {}
    if (url) buttons.push([Markup.button.url(`➕ ${title}`, url)]);
  }
  buttons.push([Markup.button.callback('✅ Tekshirish', 'check_sub')]);
  await ctx.reply("Botdan foydalanish uchun quyidagi kanallarga obuna bo'ling, so'ng «Tekshirish» ni bosing:", {
    ...Markup.inlineKeyboard(buttons),
  });
}

// ---------- Kinoni yuborish ----------

async function sendMovie(chatId, movie) {
  let info = null;
  try {
    info = movie.info ? JSON.parse(movie.info) : null;
  } catch (_) {}
  const caption =
    [`🎬 <b>${esc(movieLabel(movie))}</b>`, ...infoLines(info), `🔢 Kod: <code>${movie.code}</code>`].join('\n') +
    (botUsername ? `\n\n🤖 @${botUsername}` : '');
  const extra = { caption, parse_mode: 'HTML', protect_content: PROTECT_CONTENT };
  try {
    if (movie.file_type === 'video') await bot.telegram.sendVideo(chatId, movie.file_id, extra);
    else await bot.telegram.sendDocument(chatId, movie.file_id, extra);
  } catch (err) {
    // file_id ishlamasa, asl kanal postidan nusxa olamiz.
    if (!movie.channel_id) throw err;
    await bot.telegram.copyMessage(chatId, Number(movie.channel_id), Number(movie.message_id), extra);
  }
  await db.addView(movie.code);
}

async function giveByCode(ctx, code) {
  const missing = await missingSubscriptions(ctx.from.id);
  if (missing.length > 0) {
    pendingCode.set(ctx.from.id, code);
    return askToSubscribe(ctx, missing);
  }
  const movie = await db.getByCode(code);
  if (!movie) return ctx.reply(`❌ ${code} kodli kino topilmadi. Kodni tekshirib, qaytadan yuboring.`);
  try {
    await sendMovie(ctx.chat.id, movie);
  } catch (err) {
    console.error(`Kino #${code} yuborilmadi:`, err.description || err.message);
    await ctx.reply("Bu kinoni hozir yuborib bo'lmadi. Keyinroq urinib ko'ring.");
  }
}

function resultsKeyboard(rows) {
  return Markup.inlineKeyboard(
    rows.map((m) => [Markup.button.callback(`🎬 ${movieLabel(m)}`.slice(0, 60), `movie:${m.code}`)])
  );
}

// ---------- Foydalanuvchi buyruqlari ----------

bot.use(async (ctx, next) => {
  if (ctx.chat?.type === 'private' && ctx.from) {
    db.saveUser(ctx.from).catch((e) => console.error('Foydalanuvchini saqlashda xato:', e.message));
  }
  return next();
});

const HELP =
  '🎬 <b>Kino bot</b>\n\n' +
  '• Kino <b>kodini</b> yuboring (masalan: <code>125</code>) — kinoni darhol olasiz.\n' +
  '• Kino <b>nomini</b> yozing (masalan: <code>gladiator</code>) — mos kinolar ro\'yxati chiqadi.\n' +
  '• Kinodan <b>skrinshot yoki qisqa video</b> yuboring — qaysi kino ekanini topib beraman.\n\n' +
  '/yangi — yangi qo\'shilgan kinolar\n' +
  '/top — eng ko\'p ko\'rilgan kinolar';

bot.start(async (ctx) => {
  const payload = (ctx.startPayload || '').trim();
  if (/^\d+$/.test(payload)) return giveByCode(ctx, Number(payload));
  await ctx.reply(`Assalomu alaykum, ${esc(ctx.from.first_name)}!\n\n${HELP}`, { parse_mode: 'HTML' });
});

bot.help((ctx) => ctx.reply(HELP, { parse_mode: 'HTML' }));

bot.command('yangi', async (ctx) => {
  const rows = await db.latestMovies(10);
  if (rows.length === 0) return ctx.reply("Hozircha kinolar yo'q.");
  await ctx.reply("🆕 Yangi qo'shilgan kinolar:", resultsKeyboard(rows));
});

bot.command('top', async (ctx) => {
  const rows = await db.topMovies(10);
  if (rows.length === 0) return ctx.reply("Hozircha kinolar yo'q.");
  await ctx.reply("🔥 Eng ko'p ko'rilgan kinolar:", resultsKeyboard(rows));
});

bot.action(/^movie:(\d+)$/, async (ctx) => {
  await ctx.answerCbQuery().catch(() => {});
  await giveByCode(ctx, Number(ctx.match[1]));
});

bot.action('check_sub', async (ctx) => {
  const missing = await missingSubscriptions(ctx.from.id);
  if (missing.length > 0) {
    return ctx.answerCbQuery("Hali barcha kanallarga obuna bo'lmagansiz.", { show_alert: true });
  }
  await ctx.answerCbQuery('Rahmat! ✅');
  await ctx.deleteMessage().catch(() => {});
  const code = pendingCode.get(ctx.from.id);
  pendingCode.delete(ctx.from.id);
  if (code) return giveByCode(ctx, code);
  await ctx.reply(HELP, { parse_mode: 'HTML' });
});

// ---------- Admin buyruqlari ----------

bot.command('stat', async (ctx) => {
  if (!isAdmin(ctx.from.id)) return;
  const s = await db.stats();
  await ctx.reply(
    `📊 Statistika\n\n🎬 Kinolar: ${s.movies}\n👁 Ko'rishlar: ${s.views}\n` +
      `👥 Foydalanuvchilar: ${s.users} (faol: ${s.active})\n🆕 Oxirgi 24 soatda: ${s.today}`
  );
});

bot.command('ochir', async (ctx) => {
  if (!isAdmin(ctx.from.id)) return;
  const code = Number(ctx.payload);
  if (!code) return ctx.reply('Foydalanish: /ochir 125');
  const ok = await db.deleteMovie(code);
  await ctx.reply(ok ? `🗑 ${code} kodli kino o'chirildi.` : `${code} kodli kino topilmadi.`);
});

bot.command('reklama', async (ctx) => {
  if (!isAdmin(ctx.from.id)) return;
  const src = ctx.message.reply_to_message;
  if (!src) return ctx.reply("Yuboriladigan xabarga javob (reply) qilib /reklama deb yozing.");
  const ids = await db.activeUserIds();
  await ctx.reply(`📤 ${ids.length} ta foydalanuvchiga yuborilmoqda...`);
  let sent = 0;
  let failed = 0;
  for (const id of ids) {
    try {
      await bot.telegram.copyMessage(id, ctx.chat.id, src.message_id);
      sent++;
    } catch (err) {
      failed++;
      if (err.code === 403) await db.markBlocked(id);
      if (err.code === 429) await sleep((err.parameters?.retry_after || 5) * 1000);
    }
    await sleep(40); // Telegram cheklovi: sekundiga ~30 ta xabar
  }
  await ctx.reply(`✅ Yuborildi: ${sent}\n❌ Yetib bormadi: ${failed}`);
});

// Admin videoni botga to'g'ridan-to'g'ri yuborsa yoki o'z kanalidan forward qilsa ham bazaga qo'shiladi.
// (Bot kanalning eski postlarini o'qiy olmaydi, shuning uchun eski kinolarni shu yo'l bilan qo'shasiz.)
bot.on(['video', 'document'], async (ctx, next) => {
  if (ctx.chat.type !== 'private' || !isAdmin(ctx.from.id)) return next();
  const msg = ctx.message;
  const origin = msg.forward_origin;
  const fromChannel = origin?.type === 'channel';
  const res = await indexMovie(
    msg,
    fromChannel ? origin.chat.id : null,
    fromChannel ? origin.message_id : null,
    ctx.chat.id
  );
  if (!res) return ctx.reply('Bu fayl video emas.');
  await ctx.reply(
    `${res.isNew ? "✅ Qo'shildi" : '♻️ Yangilandi'}: <b>${esc(movieLabel(res))}</b>\n🔢 Kod: <code>${res.code}</code>` +
      (res.isNew && ai.enabled ? '\n\n🔎 Kinoni aniqlayapman, natijani alohida yozaman...' : ''),
    { parse_mode: 'HTML' }
  );
});

// ---------- Skrinshot yoki video parcha orqali kinoni aniqlash ----------

const aiUsage = new Map(); // userId -> { day, count }

function takeAiQuota(userId) {
  if (isAdmin(userId)) return true;
  const day = new Date().toISOString().slice(0, 10);
  const u = aiUsage.get(userId);
  if (!u || u.day !== day) {
    aiUsage.set(userId, { day, count: 1 });
    return true;
  }
  if (u.count >= AI_DAILY_LIMIT) return false;
  u.count++;
  return true;
}

const MAX_DOWNLOAD = 20 * 1024 * 1024; // Bot API orqali yuklab olish chegarasi

async function download(fileId) {
  const link = await bot.telegram.getFileLink(fileId);
  const res = await fetch(link);
  if (!res.ok) throw new Error(`Fayl yuklanmadi: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// Xabardan Claude'ga yuboriladigan rasmlarni tayyorlaydi.
async function collectImages(msg) {
  if (msg.photo) {
    const best = msg.photo[msg.photo.length - 1];
    return [{ data: await download(best.file_id), mediaType: 'image/jpeg' }];
  }
  if (msg.document && /^image\/(jpeg|png|webp|gif)$/.test(msg.document.mime_type || '')) {
    return [{ data: await download(msg.document.file_id), mediaType: msg.document.mime_type }];
  }
  const vid = msg.video || msg.video_note || msg.animation || (msg.document && extractMedia(msg) && msg.document);
  if (!vid) return [];
  if (!vid.file_size || vid.file_size <= MAX_DOWNLOAD) {
    try {
      const frames = await extractFrames(await download(vid.file_id), vid.duration, 3);
      if (frames.length > 0) return frames;
    } catch (err) {
      console.error('Videodan kadr olinmadi:', err.message);
    }
  }
  // Video juda katta yoki kadr olinmadi — Telegram bergan kichik muqovadan foydalanamiz.
  const thumb = vid.thumbnail || vid.thumb;
  return thumb ? [{ data: await download(thumb.file_id), mediaType: 'image/jpeg' }] : [];
}

async function findInLibrary(result) {
  const names = [result.title, result.original_title, ...(result.other_titles || [])].filter(Boolean);
  const seen = new Map();
  for (const name of names) {
    for (const row of await db.search(name, 5)) seen.set(Number(row.code), row);
  }
  let rows = [...seen.values()];
  if (result.year) {
    const sameYear = rows.filter((r) => !r.year || Number(r.year) === result.year);
    if (sameYear.length > 0) rows = sameYear;
  }
  return rows.slice(0, 8);
}

const CONFIDENCE = { high: 'yuqori', medium: "o'rtacha", low: 'past' };

async function identifyFromMedia(ctx) {
  if (!ai.enabled) {
    return ctx.reply("Rasm orqali qidirish hozircha yoqilmagan. Kino nomini yoki kodini yozing.");
  }
  const missing = await missingSubscriptions(ctx.from.id);
  if (missing.length > 0) return askToSubscribe(ctx, missing);
  if (!takeAiQuota(ctx.from.id)) {
    return ctx.reply(`Bugungi limit tugadi (kuniga ${AI_DAILY_LIMIT} ta). Ertaga qayta urinib ko'ring yoki kino nomini yozing.`);
  }

  const wait = await ctx.reply('🔎 Kadrni tahlil qilyapman, biroz kuting...');
  const done = () => ctx.deleteMessage(wait.message_id).catch(() => {});
  await ctx.sendChatAction('typing').catch(() => {});

  let result;
  try {
    const images = await collectImages(ctx.message);
    if (images.length === 0) {
      await done();
      return ctx.reply("Bu fayldan rasm ola olmadim. Skrinshot yoki qisqa video yuboring.");
    }
    result = await ai.identifyMovie(images, ctx.message.caption);
  } catch (err) {
    console.error('Kinoni aniqlashda xato:', err.message);
    await done();
    return ctx.reply("Hozir tahlil qilib bo'lmadi, birozdan so'ng qayta urinib ko'ring.");
  }
  await done();

  if (!result || !result.identified || !result.title) {
    return ctx.reply(
      "😔 Bu kadrdan kinoni aniqlay olmadim.\n\nBoshqa, aniqroq kadr yuboring (aktyorlar yoki subtitr ko'rinib turgan), yoki kino nomini yozing."
    );
  }

  await sendInfo(ctx, result);
}

function renderInfo(result, rows) {
  const name = `${result.title}${result.year ? ` (${result.year})` : ''}`;
  const lines = [`🎬 Bu ${result.is_series ? 'serial' : 'kino'}: <b>${esc(name)}</b>`];
  if (result.original_title && result.original_title !== result.title) lines.push(`🌐 ${esc(result.original_title)}`);
  if (result.genres?.length) lines.push(`🎭 ${esc(result.genres.join(', '))}`);
  if (result.rating) lines.push(`⭐ ${esc(result.rating)}`);
  if (result.cast?.length) lines.push(`👥 ${esc(result.cast.slice(0, 5).join(', '))}`);
  lines.push(`📊 Aniqlik: ${CONFIDENCE[result.confidence] || result.confidence}`);
  if (result.plot) lines.push('', `📖 ${esc(clip(result.plot, 700))}`);
  if (result.explanation) lines.push('', `<i>💬 ${esc(clip(result.explanation, 250))}</i>`);

  const buttons = rows.map((m) => [Markup.button.callback(`▶️ ${movieLabel(m)}`.slice(0, 60), `movie:${m.code}`)]);
  if (rows.length > 0) {
    lines.push('', "✅ <b>Bazamizda bor</b>, ko'rish uchun tanlang:");
  } else {
    lines.push('', "😔 Bu kino hozircha bazamizda yo'q.");
    if (result.legal_watch?.length) lines.push("📺 Uni quyidagi rasmiy xizmatlarda ko'rishingiz mumkin:");
  }
  for (const l of result.legal_watch || []) buttons.push([Markup.button.url(`📺 ${l.name}`.slice(0, 60), l.url)]);
  if (result.trailer_url) buttons.push([Markup.button.url('🎞 Treyler', result.trailer_url)]);

  return { text: lines.join('\n'), keyboard: Markup.inlineKeyboard(buttons) };
}

async function sendInfo(ctx, result) {
  const rows = await findInLibrary(result);
  const { text, keyboard } = renderInfo(result, rows);
  await ctx.reply(text, { parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...keyboard });
}

// Nom bo'yicha bazadan topilmaganda — internetdan qidirish (tugma orqali, limitga kiradi).
const webQueries = new Map();
let webQueryId = 0;

function rememberQuery(text) {
  const id = String(++webQueryId);
  webQueries.set(id, text);
  if (webQueries.size > 5000) webQueries.delete(webQueries.keys().next().value);
  return id;
}

bot.action(/^web:(\d+)$/, async (ctx) => {
  const query = webQueries.get(ctx.match[1]);
  if (!query) return ctx.answerCbQuery("So'rov eskirgan, nomni qaytadan yozing.", { show_alert: true });
  if (!takeAiQuota(ctx.from.id)) {
    return ctx.answerCbQuery(`Bugungi limit tugadi (kuniga ${AI_DAILY_LIMIT} ta).`, { show_alert: true });
  }
  await ctx.answerCbQuery('Qidiryapman...');
  await ctx.editMessageReplyMarkup(undefined).catch(() => {});
  const wait = await ctx.reply(`🌐 «${query}» ni internetdan qidiryapman...`);
  let result;
  try {
    result = await ai.lookupByName(query);
  } catch (err) {
    console.error('Internetdan qidirishda xato:', err.message);
  }
  await ctx.deleteMessage(wait.message_id).catch(() => {});
  if (!result || !result.identified || !result.title) {
    return ctx.reply("😔 Bunday kinoni internetdan ham topa olmadim. Nomini boshqacha yozib ko'ring.");
  }
  await sendInfo(ctx, result);
});

bot.on(['photo', 'video', 'video_note', 'animation', 'document'], async (ctx, next) => {
  if (ctx.chat.type !== 'private') return next();
  const msg = ctx.message;
  const isImageDoc = msg.document && /^image\//.test(msg.document.mime_type || '');
  if (msg.document && !isImageDoc && !extractMedia(msg)) return next();
  return identifyFromMedia(ctx);
});

// ---------- Kod yoki nom bo'yicha qidiruv ----------

bot.on('text', async (ctx) => {
  if (ctx.chat.type !== 'private') return;
  const text = ctx.message.text.trim();
  if (text.startsWith('/')) return;

  if (/^\d{1,7}$/.test(text)) return giveByCode(ctx, Number(text));

  if (db.normalize(text).length < 2) return ctx.reply('Kino nomini kamida 2 harf bilan yozing.');
  const missing = await missingSubscriptions(ctx.from.id);
  if (missing.length > 0) return askToSubscribe(ctx, missing);

  const rows = await db.search(text, 10);
  if (rows.length === 0) {
    const msg = "😔 Bunday nomli kino bazamizda topilmadi. Boshqacha yozib ko'ring yoki kino kodini yuboring.";
    if (!ai.enabled) return ctx.reply(msg);
    return ctx.reply(
      msg,
      Markup.inlineKeyboard([Markup.button.callback("🌐 Internetdan ma'lumot topish", `web:${rememberQuery(text.slice(0, 100))}`)])
    );
  }
  if (rows.length === 1) return giveByCode(ctx, Number(rows[0].code));
  await ctx.reply(`🔎 «${text}» bo'yicha topilgan kinolar:`, resultsKeyboard(rows));
});

bot.catch((err, ctx) => {
  console.error(`Bot xatoligi (${ctx.updateType}):`, err);
  if (ctx.chat?.type === 'private') ctx.reply("Xatolik yuz berdi, birozdan so'ng qayta urinib ko'ring.").catch(() => {});
});

const PORT = process.env.PORT || 3000;
const domain = process.env.WEBHOOK_DOMAIN || process.env.RENDER_EXTERNAL_URL;
const allowedUpdates = ['message', 'callback_query', 'channel_post', 'edited_channel_post'];

(async () => {
  await db.ready;
  const me = await bot.telegram.getMe();
  botUsername = me.username;

  if (SOURCE_CHANNELS.length === 0) {
    console.warn("SOURCE_CHANNELS bo'sh: kanallardan avtomatik kino olish o'chiq.");
  }

  if (domain) {
    await bot.launch({ webhook: { domain, port: PORT }, allowedUpdates });
    console.log(`@${botUsername} webhook rejimida ishga tushdi: ${domain}`);
  } else {
    bot.launch({ allowedUpdates });
    console.log(`@${botUsername} polling rejimida ishga tushdi.`);
  }
})();

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
module.exports = bot;
