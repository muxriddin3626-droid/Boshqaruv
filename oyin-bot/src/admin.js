// Admin bo'limi: hisob, cheklar, shikoyatlar, selfilar, odamlar va karta - hammasi tugma bilan.
const db = require('./db');
const subs = require('./subs');
const match = require('./match');
const stream = require('./stream');
const robot = require('./robot');
const leavers = require('./leavers');
const why = require('./why');
const nazorat = require('./nazorat');
const sevimli = require('./sevimli');
const daily = require('./daily');
const manba = require('./manba');
const friends = require('./friends');
const games = require('./games');
const live = require('./live');
const party = require('./party');
const drafts = require('./drafts');
const { dayOf } = require('./rewards');

const LABEL = '🛠 Admin';
const count = async (sql, ...args) => (await db.one(`SELECT COUNT(*) AS n FROM ${sql}`, ...args)).n;
const OPEN = 'oyin_reports r JOIN oyin_users u ON u.id = r.to_id WHERE r.seen = 0 AND u.banned = 0';

// Hozir botda turganlar (oxirgi 5 daqiqada bosgan yoki oʻyin oynasi ochiq). Robotlar sanalmaydi.
function online() {
  const s = { ids: friends.recent(friends.ONLINE_MS).filter((id) => id > 0), hour: friends.recent(60 * 60 * 1000).length, playing: 0, waiting: 0, talking: 0, kinds: {} };
  for (const id of s.ids) {
    const g = games.activeOf(id) || party.activeOf(id);
    if (g?.status === 'open') s.waiting++;
    else if (g) {
      s.playing++;
      s.kinds[g.kind] = (s.kinds[g.kind] || 0) + 1;
    } else if (live.partnerOf(id)) s.talking++;
  }
  return s;
}
const playedToday = () => count('(SELECT DISTINCT user_id FROM oyin_daily WHERE day = ?)', dayOf());

function setup(bot, { Markup, btn, esc, html, day, isAdmin, onMenu, adminLink, setBan, giveSub, showReceipts, showChecks, adminIds, link, sendCard, openDraft }) {
  const only = (fn) => async (ctx) => {
    if (isAdmin(ctx.from.id)) await fn(ctx);
  };

  async function panel() {
    const midnight = Math.floor((Date.now() + 5 * 3600e3) / 864e5) * 864e5 - 5 * 3600e3;
    const [all, today, forms, paid, banned, left, receipts, checks, reports, cards] = await Promise.all([
      count('oyin_users WHERE id > 0'), count('oyin_users WHERE id > 0 AND created_at >= ?', midnight),
      count('oyin_users WHERE id > 0 AND visible = 1'), count('oyin_users WHERE id > 0 AND sub_until > ?', Date.now()),
      count('oyin_users WHERE banned = 1'), count('oyin_users WHERE gone > 0'), subs.pending(), match.pendingChecks(), count(`(SELECT DISTINCT r.to_id FROM ${OPEN})`), subs.cards(),
    ]);
    const n = (x) => (x ? ` (${x})` : '');
    const now = online();
    return [
      `🛠 <b>Admin boʻlimi</b>\n\n🟢 Hozir botda: <b>${now.ids.length}</b>, oʻynayapti: ${now.playing}\n👥 Odamlar: <b>${all}</b>, bugun +${today}\n💬 Anketalar: ${forms}\n⭐ Obunachilar: ${paid}\n🔴 Hozir jonli efirda: ${stream.count()}\n` +
        `⛔️ Bloklangan: ${banned}\n🚪 Botni oʻzi bloklab ketgan: ${left}\n💳 Karta: ${cards.length ? cards.map((c) => `${c.brand} •••• ${c.number.slice(-4)}`).join(', ') : '<b>kiritilmagan, toʻlov ishlamaydi</b>'}`,
      html(Markup.inlineKeyboard([
        [btn(`🟢 Hozir kim bor? (${now.ids.length})`, 'adm:on')],
        [btn(`🧾 Cheklar${n(receipts.length)}`, 'adm:pay'), btn(`🚨 Shikoyatlar${n(reports)}`, 'adm:rep')],
        [btn(`🪪 Selfilar${n(checks.length)}`, 'adm:chk'), btn('👥 Odamlar', 'adm:new')],
        [btn('➕ Anketa qoʻshish', 'adm:form')],
        [btn('💳 Karta', 'adm:card'), btn('⛔️ Bloklanganlar', 'adm:ban')],
        [btn(`🤖 Qoʻshimcha robotlar: ${robot.extraOn() ? 'yoniq ✅' : 'oʻchiq ❌'}`, `adm:bots:${robot.extraOn() ? 0 : 1}`)],
        [btn('🚪 Nega ketishyapti?', 'adm:gone'), btn('📊 Server', 'adm:srv')],
        [btn('🎬 Qaysi videodan kelishdi?', 'adm:src')],
        [btn('🎀 Qizlar nima oʻynaydi?', 'adm:fav')],
        [btn('📡 Efir holati', 'adm:live'), btn('🔄 Yangilash', 'adm:home')],
      ])),
    ];
  }
  const open = only(async (ctx) => ctx.reply(...(await panel())));
  onMenu(LABEL, open);
  bot.hears('/admin', open);
  // Hech narsa o'zgarmagan bo'lsa Telegram tahrirlashga xato beradi - bu xato emas.
  bot.action('adm:home', only(async (ctx) => ctx.editMessageText(...(await panel())).catch(() => {})));

  bot.action(/^adm:bots:([01])$/, only(async (ctx) => {
    await robot.setExtra(ctx.match[1] === '1');
    await ctx.editMessageText(...(await panel())).catch(() => {});
  }));

  bot.action('adm:gone', only(async (ctx) => ctx.reply(leavers.text(await leavers.stats()) + why.text(await why.stats()), html())));
  bot.action('adm:fav', only(async (ctx) => ctx.reply(sevimli.text(await sevimli.stats()), html())));
  bot.action('adm:srv', only(async (ctx) => ctx.reply(nazorat.text(), html())));
  bot.action('adm:pay', only(showReceipts));
  bot.action('adm:chk', only(showChecks));
  bot.action('adm:live', only(async (ctx) => ctx.reply(await stream.check())));

  // ---------- Videolar ----------

  const quiet = { link_preview_options: { is_disabled: true } };
  async function sources() {
    const rows = await manba.stats();
    const came = rows.filter((r) => r.n);
    const one = (r) => `<b>${esc(r.name)}</b>${Number(r.id) ? ` (${r.id}-video)` : ''}\n🆕 Yangi: <b>${r.fresh}</b>, eski: ${r.n - r.fresh}\n🎮 Oʻynadi: ${r.played}, 3 tadan koʻp: ${r.three}\n📅 Ertasiga ham keldi: ${r.back}${r.gone ? `, 🚪 ketdi: ${r.gone}` : ''}`;
    return `🎬 <b>Qaysi videodan kelishdi?</b>\n\n${came.length ? came.slice(0, 12).map(one).join('\n\n') : 'Hali hech kim kelmadi. Pastdagi havolalarni videolarga qoʻying.'}\n\n` +
      `🔗 <b>Havolalar</b> (bosib nusxa oling)\n${rows.slice(0, 25).map((r) => `${esc(r.name)}:\n<code>${link(`v_${r.id}`)}</code>`).join('\n')}\n\n<i>Oʻynadi, 3 tadan koʻp va ertasiga keldi: faqat yangi odamlar ichida.</i>`;
  }
  const newSource = Markup.inlineKeyboard([[btn('➕ Yangi havola', 'adm:addsrc')]]);
  bot.action('adm:src', only(async (ctx) => ctx.reply(await sources(), { ...html(newSource), ...quiet })));
  bot.action('adm:addsrc', only(async (ctx) => {
    await db.setUser(ctx.from.id, { step: 'adm_src' });
    await ctx.reply('Havola nimaga? Qisqa nom yozing, masalan:\nTelegram kanal', Markup.inlineKeyboard([btn('✖️ Bekor qilish', 'adm:nosrc')]));
  }));
  bot.action('adm:nosrc', only(async (ctx) => {
    if (ctx.user.step === 'adm_src') await db.setUser(ctx.from.id, { step: null });
    await ctx.editMessageText('Bekor qilindi.').catch(() => {});
  }));
  async function saveSource(ctx, text) {
    const name = text.replace(/\s+/g, ' ').trim().slice(0, 40);
    const id = await manba.add(name);
    await db.setUser(ctx.from.id, { step: null });
    return ctx.reply(`✅ <b>${esc(name)}</b> uchun havola tayyor. Bosib nusxa oling:\n<code>${link(`v_${id}`)}</code>`, { ...html(newSource), ...quiet });
  }

  // ---------- Odamlar ----------

  const list = (ctx, title, rows) =>
    ctx.reply(title, Markup.inlineKeyboard(rows.map((u) => [btn(`${u.banned ? '⛔️ ' : ''}${u.name}${u.age ? `, ${u.age}` : ''}`, `adm:u:${u.id}`)])));
  bot.action('adm:new', only(async (ctx) => {
    const rows = await db.all('SELECT * FROM oyin_users WHERE id > 0 ORDER BY created_at DESC, id DESC LIMIT 15');
    await list(ctx, '👥 Oxirgi qoʻshilganlar. Ismini bosing.\n\nBoshqa odamni topish: /odam va ismi yoki ID raqami, masalan:\n/odam Ali', rows);
  }));
  const showOnline = only(async (ctx) => {
    const s = online();
    const kinds = Object.entries(s.kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${(daily.GAMES[k] || [k]).join(' ')}: ${n}`);
    const rows = [];
    for (const id of s.ids.slice(-15).reverse()) rows.push(await db.getUser(id));
    const text = `🟢 <b>Hozir botda: ${s.ids.length} kishi</b>\n\n🎮 Oʻynayapti: ${s.playing}\n⏳ Raqib kutyapti: ${s.waiting + (await count('oyin_queue'))}\n🔴 Jonli suhbatda: ${s.talking}\n` +
      `🕐 Oxirgi 1 soatda kirgan: ${s.hour}\n📅 Bugun oʻyin oʻynagan: ${await playedToday()}${kinds.length ? `\n\n<b>Nima oʻynashyapti</b>\n${kinds.join('\n')}` : ''}` +
      '\n\n<i>Oxirgi 5 daqiqada botda boʻlganlar sanaladi, siz ham kirasiz. Robotlar sanalmaydi.</i>';
    const keys = rows.filter(Boolean).map((u) => [btn(`${u.name}${u.age ? `, ${u.age}` : ''}`, `adm:u:${u.id}`)]);
    await ctx.reply(text, html(Markup.inlineKeyboard([...keys, [btn('🔄 Yangilash', 'adm:on')]])));
  });
  bot.action('adm:on', showOnline);
  bot.hears('/online', showOnline);
  bot.action('adm:ban', only(async (ctx) => {
    const rows = await db.all('SELECT * FROM oyin_users WHERE banned = 1 ORDER BY id DESC LIMIT 30');
    await (rows.length ? list(ctx, '⛔️ Bloklanganlar. Ochish uchun ismini bosing.', rows) : ctx.reply('Bloklangan odam yoʻq.'));
  }));
  bot.hears(/^\/odam (.+)$/, only(async (ctx) => {
    const text = ctx.match[1].trim();
    const rows = await db.all(
      "SELECT * FROM oyin_users WHERE id > 0 AND (id = ? OR name LIKE ? ESCAPE '\\') ORDER BY id DESC LIMIT 15",
      Number(text) || 0, `%${text.replace(/[\\%_]/g, '\\$&')}%`
    );
    await (rows.length ? list(ctx, 'Topildi. Ismini bosing.', rows) : ctx.reply('Bunday odam topilmadi.'));
  }));
  bot.hears('/odam', only((ctx) => ctx.reply('Ism yoki ID bilan yozing, masalan:\n/odam Ali')));

  bot.action(/^adm:u:(\d+)$/, only(async (ctx) => {
    const u = await db.getUser(Number(ctx.match[1]));
    if (!u) return ctx.reply('Bu odam topilmadi.');
    const reports = await count('oyin_reports WHERE to_id = ?', u.id);
    const text = `${adminLink(u)} (<code>${u.id}</code>)\n${u.age ? `${u.age} yosh` : 'Yoshi kiritilmagan'}${u.city ? `, ${esc(u.city)}` : ''}\n` +
      `Anketa: ${u.visible ? 'koʻrinadi' : 'yoʻq yoki yashirin'}\nObuna: ${subs.active(u) ? `${day(u.sub_until)} gacha` : 'yoʻq'}\nBirinchi chiqish: ${subs.onTop(u) ? `${day(u.top_until)} gacha` : 'yoʻq'}\nTanga: ${u.coins}\nShikoyatlar: ${reports}` +
      `${u.about ? `\n\n${esc(u.about)}` : ''}${u.banned ? '\n\n⛔️ <b>Bloklangan</b>' : ''}${u.gone ? '\n\n🚪 Botni bloklab ketgan, tanishuvda koʻrinmaydi' : ''}`;
    const keys = html(Markup.inlineKeyboard([
      [u.banned ? btn('✅ Blokdan chiqarish', `unban:${u.id}`) : btn('⛔️ Bloklash', `ban:${u.id}`)],
      subs.PLANS.map((p) => btn(`⭐ +${p.days} kun`, `adm:s:${u.id}:${p.days}`)),
      ...(subs.active(u) ? [[btn('Obunani bekor qilish', `adm:s:${u.id}:0`)]] : []),
    ]));
    // Eski rasm Telegramda qolmagan bo'lsa ham ma'lumot ko'rinsin.
    if (u.photo && (await ctx.replyWithPhoto(u.photo, { caption: text, ...keys }).catch(() => null))) return undefined;
    return ctx.reply(text, keys);
  }));
  bot.action(/^unban:(\d+)$/, only((ctx) => setBan(ctx, Number(ctx.match[1]), false)));
  bot.action(/^adm:s:(\d+):(\d+)$/, only((ctx) => giveSub(ctx, Number(ctx.match[1]), Number(ctx.match[2]))));

  // ---------- Shikoyatlar ----------

  bot.action('adm:rep', only(async (ctx) => {
    const rows = await db.all(`SELECT u.id, u.name, u.username, COUNT(*) AS n, MAX(r.id) AS last FROM ${OPEN} GROUP BY u.id ORDER BY n DESC, last DESC LIMIT 10`);
    if (!rows.length) return ctx.reply('Yangi shikoyat yoʻq. 👍');
    for (const u of rows) {
      const { note } = await db.one('SELECT note FROM oyin_reports WHERE id = ?', u.last);
      await ctx.reply(`🚨 ${adminLink(u)} (<code>${u.id}</code>)\nShikoyatlar: ${u.n}\n\n${esc(note || '').slice(0, 1500)}`, html(Markup.inlineKeyboard([
        [btn('👤 Batafsil', `adm:u:${u.id}`), btn('⛔️ Bloklash', `ban:${u.id}`)], [btn('✅ Koʻrib chiqdim', `adm:ok:${u.id}:${u.last}`)],
      ])));
    }
    return undefined;
  }));
  bot.action(/^adm:ok:(\d+):(\d+)$/, only(async (ctx) => {
    await db.run('UPDATE oyin_reports SET seen = 1 WHERE to_id = ? AND id <= ?', Number(ctx.match[1]), Number(ctx.match[2]));
    await ctx.editMessageText('✅ Shikoyat koʻrib chiqildi.').catch(() => {});
  }));

  // ---------- Karta ----------

  async function cardList() {
    const cards = await subs.cards();
    return [
      `${cards.length ? `💳 Toʻlov kartalari:\n${cards.map((c) => `${c.brand}: ${subs.groups(c.number)}, ${c.owner}`).join('\n')}\n\n` : ''}Yangi karta qoʻshish uchun shunday yozib yuboring (16 raqam va egasining ismi):\n0000 0000 0000 0000 Ism Familiya`,
      Markup.inlineKeyboard([
        ...(cards.length > 1 ? cards.map((c) => [btn(`🗑 ${c.brand} •••• ${c.number.slice(-4)}`, `adm:delcard:${c.number}`)]) : []),
        [btn('✖️ Bekor qilish', 'adm:nocard')],
      ]),
    ];
  }
  bot.action('adm:card', only(async (ctx) => {
    await db.setUser(ctx.from.id, { step: 'adm_card' });
    await ctx.reply(...(await cardList()));
  }));
  bot.action(/^adm:delcard:(\d{16})$/, only(async (ctx) => {
    const ok = await subs.dropCard(ctx.match[1]);
    await ctx.reply(ok ? `🗑 •••• ${ctx.match[1].slice(-4)} oʻchirildi, endi toʻlovda koʻrinmaydi.` : 'Oxirgi karta oʻchmaydi, avval yangisini qoʻshing.');
  }));
  bot.action('adm:nocard', only(async (ctx) => {
    if (ctx.user.step === 'adm_card') await db.setUser(ctx.from.id, { step: null });
    await ctx.editMessageText('Karta oʻzgarmadi.').catch(() => {});
  }));
  async function saveCard(ctx, text) {
    const [, digits, owner] = text.trim().match(/^([\d ]+?)\s*([^\d\s].*)$/s) || [];
    const number = (digits || '').replace(/ /g, '');
    if (number.length !== 16) return ctx.reply('Shunday yozing (16 raqam va karta egasining ismi):\n/karta 0000 0000 0000 0000 Ism Familiya');
    const res = await subs.addCard({ number, owner: owner.trim().slice(0, 60) });
    if (res === 'wrong') return ctx.reply('Karta raqamida xato bor. Kartadagi 16 raqamni qayta tekshirib yozing.');
    if (ctx.user.step === 'adm_card') await db.setUser(ctx.from.id, { step: null });
    if (res === 'full') return ctx.reply('4 ta karta bor. Avval bittasini oʻchiring: 🛠 Admin → 💳 Karta.');
    const cards = await subs.cards();
    return ctx.reply(`✅ Karta saqlandi. Toʻlovda ${cards.length > 1 ? `${cards.length} ta karta koʻrinadi, odam oʻziga qulayini tanlaydi` : 'shu karta koʻrinadi'}:\n${cards.map((c) => `${c.brand} •••• ${c.number.slice(-4)}`).join('\n')}`);
  }

  // ---------- Tanishi uchun anketa ----------

  const FORM = '➕ <b>Anketa qoʻshish</b>\n\nOdamning rasmini yuboring, tagiga (izohiga) shunday yozing:\n\n<code>Malika, 22, qiz, Samarqand, Kitob va sayohatni yaxshi koʻraman</code>\n\n' +
    'Rasmsiz boʻlsa, faqat shu yozuvni yuboring. Keyin sizga havola beraman: uni oʻsha odamga yuborasiz. U ochib rozi boʻlsa, sizga ✅ tugmasi keladi. <b>Siz ruxsat bersangiz, tanishuvda chiqadi</b>, xabarlar oʻsha odamga boradi.';
  const cancel = Markup.inlineKeyboard([btn('✖️ Bekor qilish', 'adm:noform')]);
  bot.action('adm:form', only(async (ctx) => {
    await db.setUser(ctx.from.id, { step: 'adm_form' });
    for (const d of await drafts.waiting()) await draftCard(ctx.from.id, d);
    await ctx.reply(FORM, html(cancel));
  }));
  bot.action('adm:noform', only(async (ctx) => {
    if (ctx.user.step === 'adm_form') await db.setUser(ctx.from.id, { step: null });
    await ctx.editMessageText('Bekor qilindi.').catch(() => {});
  }));
  const draftCard = async (id, d) => {
    const u = await db.getUser(d.owner);
    return u && sendCard(id, d, `➕ <b>Anketa ruxsat kutyapti</b>\nEgasi rozi boʻldi: ${adminLink(u)}\n\n${d.age} yosh, ${d.gender === 'f' ? 'qiz' : 'yigit'}, 📍 ${esc(d.city)}${d.about ? `\n${esc(d.about)}` : ''}`,
      Markup.inlineKeyboard([btn('✅ Ruxsat berish', `adm:fok:${d.code}`), btn('✖️ Rad etish', `adm:fno:${d.code}`)]));
  };
  bot.action(/^adm:f(ok|no):(\w+)$/, only(async (ctx) => {
    await ctx.editMessageReplyMarkup(undefined).catch(() => {});
    const d = await drafts.settle(ctx.match[2]);
    if (!d) return ctx.reply('Bu anketa allaqachon hal qilingan.');
    if (ctx.match[1] === 'ok') return ctx.reply((await openDraft(d)) ? `✅ ${d.name}: anketa ochildi, tanishuvda koʻrinadi.` : 'Ochilmadi: bu odamda anketa bor yoki u bloklangan.');
    await bot.telegram.sendMessage(d.owner, 'Tayyorlangan anketa qabul qilinmadi. Xohlasangiz, 💘 Tanishuv boʻlimida oʻzingiz ochasiz.').catch(() => {});
    return ctx.reply('✖️ Rad etildi.');
  }));
  async function saveForm(ctx, text, photo = null) {
    const d = drafts.parse(text || '');
    if (d.error) return ctx.reply(`${esc(d.error)} Shunday yozing:\n\n<code>Malika, 22, qiz, Samarqand, Kitob va sayohatni yaxshi koʻraman</code>`, html(cancel));
    const url = link(`a_${await drafts.add(d, photo)}`);
    await db.setUser(ctx.from.id, { step: null });
    const share = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(`${d.name}, sizga anketa tayyorladim. Ochib tasdiqlang 👇`)}`;
    return ctx.reply(`✅ <b>${esc(d.name)}</b>, ${d.age} yosh, ${esc(d.region)}${photo ? ', rasmi bor' : ', rasmsiz'}\n\nShu havolani oʻsha odamga yuboring. 7 kun ishlaydi, bitta odamga:\n${url}`,
      { ...html(Markup.inlineKeyboard([[Markup.button.url('📤 Unga yuborish', share)], [btn('➕ Yana qoʻshish', 'adm:form')]])), link_preview_options: { is_disabled: true } });
  }

  // Admin "/" yozganda /admin ro'yxatda tursin.
  const commands = async (base) => {
    for (const id of adminIds) {
      await bot.telegram.setMyCommands([{ command: 'admin', description: 'Admin boʻlimi' }, ...base], { scope: { type: 'chat', chat_id: id } })
        .catch((e) => console.error('Admin buyrugʻi qoʻyilmadi:', e.message)); // admin hali /start bosmagan
    }
  };
  return { saveCard, saveSource, saveForm, draftCard, commands };
}

module.exports = { LABEL, setup };
