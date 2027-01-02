// Telegram guruhda davra o'yini: stol e'loni guruhda, o'yinning o'zi har kimning shaxsiy oynasida.
// (Guruh xabarida Mini App tugmasi ishlamaydi, shuning uchun qo'shilish bot havolasi orqali.)
const { Markup } = require('telegraf');
const db = require('./db');
const { topFirst } = require('./katalog');
const party = require('./party');
const { quote } = require('./look');

const MAX_OPEN = 3; // bitta guruhda bir vaqtda ochiq stollar
const btn = Markup.button.callback;
const GROUP = ['group', 'supergroup'];

function setup(bot, { esc, pairs, resultText }) {
  const html = (extra) => ({ parse_mode: 'HTML', ...extra });
  const greeted = new Map();
  const kinds = () => Markup.inlineKeyboard(pairs(topFirst(Object.keys(party.KINDS).map((k) => `p:${k}`)).map((id) => id.slice(2)).map((k) => btn(`${party.KINDS[k].icon} ${party.KINDS[k].name}`, `gk:${k}`))));
  const again = (t) => Markup.inlineKeyboard([btn('🔁 Yana', `gn:${t.kind}:${t.size}`), btn('🎉 Boshqa oʻyin', 'gk')]);

  function hello(ctx) {
    const at = greeted.get(ctx.chat.id) || 0;
    if (Date.now() - at < 5000) return undefined; // qo'shilganda ham, /start da ham kelmasin
    if (greeted.size > 5000) greeted.clear();
    greeted.set(ctx.chat.id, Date.now());
    return ctx.reply('🎉 <b>Guruhda oʻynaymiz!</b>\n\nOʻyinni tanlang, stol ochaman.\n' + quote('Xohlagan odam «Qoʻshilish» ni bosadi.\nKeyin ham chaqirish uchun: /oyin'), html(kinds()));
  }

  const link = (t) => `https://t.me/${bot.botInfo.username}?start=p_${t.id}`;
  function poster(t) {
    const { icon, name, about } = t.rules;
    const names = t.users.map((u) => esc(u.name)).join(', ');
    if (t.status === 'cancelled') return [`${icon} ${name}: ${t.win ? 'raqiblar chiqib ketdi, oʻyin tugadi.' : 'stol yopildi.'}`, again(t)];
    if (t.status !== 'open') return [`${icon} <b>${name} boshlandi!</b>\n\n👥 ${names}\n\nNatijani shu yerga yozaman.`, {}];
    return [
      `${icon} <b>${name}</b>, ${t.size} kishilik\n${quote(about)}\n\n👥 Stolda (${t.seats.length}/${t.size}): ${names || 'hali hech kim'}\n\n«Qoʻshilish» ni bosing, bot oynasida «Stolni ochish» chiqadi.`,
      Markup.inlineKeyboard([[Markup.button.url('➕ Qoʻshilish', link(t))], ...(t.seats.length ? [[btn('🤖 Boʻsh joyga kompyuter, boshlash', `gs:${t.id}`)]] : [])]),
    ];
  }

  // Xabar har o'zgarishda emas, oxirgi holatga ko'ra tahrirlanadi.
  async function refresh(t) {
    if (!t.chat?.msg || t.posting) return;
    t.posting = true;
    try {
      for (;;) {
        const [text, extra] = poster(t);
        if (t.posted === text) break;
        t.posted = text;
        await bot.telegram.editMessageText(t.chat.id, t.chat.msg, undefined, text, html(extra)).catch((e) => console.error('Guruh xabari yangilanmadi:', e.message));
      }
    } finally {
      t.posting = false;
    }
  }
  party.events.on('update', (t) => t.chat && t.status !== 'done' && refresh(t));
  party.events.on('end', (t) => {
    if (!t.chat) return;
    bot.telegram.sendMessage(t.chat.id, `${t.rules.icon} <b>${t.rules.name}: natija</b>\n\n${quote(resultText(t))}`, html(again(t)))
      .catch((e) => console.error('Guruhga natija ketmadi:', e.message));
  });

  async function open(ctx, kind, size) {
    if (!Object.hasOwn(party.KINDS, kind) || !party.KINDS[kind].sizes.includes(size)) return undefined;
    if (party.inChat(ctx.chat.id) >= MAX_OPEN) return ctx.answerCbQuery('Avval ochiq stollarni toʻldiring.');
    const t = await party.host(kind, size, { id: ctx.chat.id });
    const [text, extra] = poster(t);
    t.posted = text;
    const m = await ctx.reply(text, html(extra));
    await party.setMessage(t, m.message_id);
    return refresh(t);
  }

  async function press(ctx) {
    const [act, a, b] = (ctx.callbackQuery.data || '').split(':');
    if (act === 'gk' && !a) return ctx.reply('Oʻyinni tanlang:', kinds());
    if (act === 'gk' && Object.hasOwn(party.KINDS, a)) {
      const { icon, name, about, sizes } = party.KINDS[a];
      return ctx.editMessageText(`${icon} <b>${name}</b>\n\n${quote(about)}\n\nNecha kishi?`, html(Markup.inlineKeyboard([sizes.map((n) => btn(`${n} kishi`, `gn:${a}:${n}`)), [btn('⬅️ Orqaga', 'gb')]])));
    }
    if (act === 'gb') return ctx.editMessageText('Oʻyinni tanlang:', kinds());
    if (act === 'gn') {
      await ctx.editMessageReplyMarkup(undefined).catch(() => {});
      return open(ctx, a, Number(b));
    }
    if (act === 'gs') {
      const t = party.get(a);
      if (!t || t.status !== 'open') return undefined;
      if (!t.seats.includes(ctx.from.id)) return ctx.answerCbQuery('Avval «Qoʻshilish» ni bosing.');
      return party.fill(t);
    }
    return undefined;
  }

  // Guruhdan kelgan hamma narsa shu yerda tugaydi: guruh yozishmalari saqlanmaydi.
  bot.use(async (ctx, next) => {
    if (!GROUP.includes(ctx.chat?.type)) return next();
    if (ctx.myChatMember) {
      const { old_chat_member: was, new_chat_member: is } = ctx.myChatMember;
      const inside = (m) => ['member', 'administrator'].includes(m.status);
      return !inside(was) && inside(is) ? hello(ctx) : undefined;
    }
    if (!ctx.from || (await db.getUser(ctx.from.id))?.banned) return undefined;
    if (ctx.callbackQuery) {
      await press(ctx);
      return ctx.answerCbQuery().catch(() => {});
    }
    const [, name, to] = /^\/(\w+)(?:@(\w+))?(?:\s|$)/.exec(ctx.message?.text || '') || [];
    if (['oyin', 'start'].includes(name) && (!to || to.toLowerCase() === bot.botInfo.username.toLowerCase())) return hello(ctx);
    return undefined;
  });
}

module.exports = { setup };
