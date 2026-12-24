const { Telegraf, Markup } = require('telegraf');
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const live = require('./live');
const tour = require('./tour');
const subs = require('./subs');
const love = require('./love');
const rewards = require('./rewards');
const party = require('./party');
const friends = require('./friends');
const daily = require('./daily');
const match = require('./match');
const stream = require('./stream');
const puzzle = require('./puzzle');
const admin = require('./admin');

require('./net').patch();
const group = require('./group');
const { KINDS } = require('./rules');
const GIFTS = require('./gifts');
const { seal, unseal } = require('./secret');
const DUEL_QUESTIONS = require('./questions');

const GAME = {
  chess: '♟ Shaxmat', checkers: '⚫ Shashka', four: '🔴 Toʻrtta qator', nardi: '🎲 Nardi',
  durak: '🃏 Durak', domino: '🧩 Domino', sea: '🚢 Dengiz jangi', gomoku: '❌ Besh qator',
};
const KIND = Object.keys(GAME).join('|');
const pairs = (list) => Array.from({ length: Math.ceil(list.length / 2) }, (_, i) => list.slice(i * 2, i * 2 + 2));
const SIDES = { w: '⚪ oqlar', b: '⚫ qoralar' };
const FOUR_SIDES = { w: '🔴 qizillar', b: '🟡 sariqlar' };
const XO_SIDES = { w: '❌ (birinchi yurasiz)', b: '⭕' };
// Karta, domino va kemada rang yo'q.
const sideText = (kind, c) => (KINDS[kind].hidden ? '' : `Siz: ${({ four: FOUR_SIDES, gomoku: XO_SIDES }[kind] || SIDES)[c]}\n`);
const MENU = {
  PARTY: '🎉 Davra oʻyinlari',
  PUZZLE: '♟ Kunlik jumboq',
  TOUR: '👑 Kechki turnir',
  GIFT: '🎁 Kunlik sovgʻa',
  QUESTS: '🎯 Topshiriqlar',
  FRIENDS: '🤝 Doʻstlarim',
  FRIEND: "👫 Do'st bilan",
  LOCAL: '📱 Bitta telefonda',
  DATING: '💬 Tanishish',
  LIVE: '📡 Efirda tanishish',
  PROFILE: '👤 Profil',
  TOP: '🏆 Reyting',
};
const REASONS = {
  mat: 'mat', pat: 'pat', takror: 'holat uch marta takrorlandi', durang: 'durang holati',
  tort: 'toʻrtta qator yigʻildi', toldi: 'doska toʻldi',
  chiqdi: 'hamma toshlar chiqarildi', mars: 'mars! Yutqazgan tomon bironta tosh chiqara olmadi',
  durak: 'kartalar tugadi', toshsiz: 'toshlar tugadi', baliq: 'baliq: qoʻlida ochkosi kam boʻlgan yutadi',
  flot: 'butun flot choʻktirildi', besh: 'besh qator yigʻildi',
  yutuq: 'raqibda yurish qolmadi', vaqt: 'vaqt tugadi', taslim: 'taslim boʻlish',
  kelishuv: 'kelishuv', kelmadi: 'raqib vaqtida kirmadi',
};
const LEVELS = { easy: '🤖 Oson', medium: '🤖 Oʻrta', hard: '🤖 Kuchli' };
const GENDERS = { m: 'Yigit', f: 'Qiz' };
const AGE_TEXT = 'Yoshingiz nechada? (raqam bilan yozing)\n\nErkin yozishish faqat 18 yoshdan kattalar uchun.';
const WANTS = { m: 'Yigitlar', f: 'Qizlar', any: 'Farqi yoʻq' };

// Anketa oxirigacha to'ldirilganmi ("o'zim haqimda" bo'sh qolishi mumkin).
const hasForm = (u) => Boolean(u.gender && u.want && u.city && u.about !== null);
const MEDALS = ['🥇', '🥈', '🥉'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const btn = Markup.button.callback;
const gameButtons = (prefix) =>
  Markup.inlineKeyboard(pairs(Object.keys(GAME).map((kind) => btn(GAME[kind], `${prefix}:${kind}`))));
const html = (extra = {}) => ({ parse_mode: 'HTML', ...extra });

const menuRows = [
  ...pairs(Object.values(GAME)),
  [MENU.PARTY, MENU.PUZZLE],
  [MENU.TOUR, MENU.GIFT],
  [MENU.QUESTS, MENU.FRIENDS],
  [MENU.FRIEND, MENU.LOCAL],
  [MENU.DATING, MENU.LIVE],
  [MENU.PROFILE, MENU.TOP],
];
const menu = Markup.keyboard(menuRows).resize();
const adminMenu = Markup.keyboard([[admin.LABEL], ...menuRows]).resize();

const LIVE = { LIKE: '❤️ Yoqdi', NEXT: '➡️ Keyingisi', STOP: '⏹ Tugatish', REPORT: '🚫 Shikoyat', GAME: '💘 Oʻyin oʻynaymiz' };
const liveMenu = Markup.keyboard([[LIVE.GAME], [LIVE.LIKE, LIVE.NEXT], [LIVE.STOP, LIVE.REPORT]]).resize();

function createBot({ token, publicUrl, adminIds, apiRoot }) {
  const bot = new Telegraf(token, apiRoot ? { telegram: { apiRoot } } : {});
  const isAdmin = (id) => adminIds.includes(id);
  const menuOf = (id) => (isAdmin(id) ? adminMenu : menu);

  // Foydalanuvchi botni bloklagan bo'lishi mumkin - bitta xabar butun jarayonni to'xtatmasin.
  const send = async (id, text, extra) =>
    !games.isRobot(id) &&
    bot.telegram.sendMessage(id, text, html(extra)).catch((e) => console.error(`Xabar ketmadi (${id}):`, e.message));

  const boardButton = (g) =>
    Markup.inlineKeyboard([Markup.button.webApp(`${GAME[g.kind]}: doskani ochish`, `${publicUrl}/app/?game=${g.id}`)]);

  const loveButton = (text, query = '') => Markup.button.webApp(text, `${publicUrl}/app/love${query}`);

  // Telegram profiliga havola - faqat adminga boradigan xabarlar uchun.
  const adminLink = (u) =>
    u.username ? `<a href="https://t.me/${u.username}">${esc(u.name)}</a>` : `<a href="tg://user?id=${u.id}">${esc(u.name)}</a>`;

  // ---------- O'yin xabarlari ----------

  games.events.on('start', (g) => {
    for (const c of ['w', 'b']) {
      if (games.watching(g.players[c])) continue; // ilova yangi doskaga o'zi o'tadi
      const rival = g.users[c === 'w' ? 'b' : 'w'];
      const head = g.tour ? '👑 Turnir oʻyini!' : !g.robot ? '✅ Raqib topildi!' : g.auto ? 'Hozircha jonli raqib topilmadi, shu bilan oʻynab turing!' : '✅ Raqib tayyor!';
      send(
        g.players[c],
        `${head}\n\n${GAME[g.kind]}\nRaqib: <b>${esc(rival.name)}</b>${g.robot ? ' (kompyuter raqib, reytingga taʼsir qilmaydi)' : ` (reyting ${rival[g.kind]})`}\n` +
          `${sideText(g.kind, c)}\nHar biringizga ${g.clock.w / 60000} daqiqa. Vaqt ${g.robot ? 'siz' : 'ikkalangiz ham'} doskani ochganda boshlanadi (${g.tour ? '1,5' : '5'} daqiqa ichida oching).`,
        boardButton(g)
      );
    }
  });

  games.events.on('turn', (g) => {
    const c = g.engine.turn;
    if (g.online?.(c)) return;
    g.pinged ||= {};
    if (Date.now() - (g.pinged[c] || 0) < 30000) return;
    g.pinged[c] = Date.now();
    send(g.players[c], '⏳ Sizning navbatingiz! Vaqtingiz ketmoqda.', boardButton(g));
  });

  games.events.on('end', async (g) => {
    if (g.tour) return tourEnd(g);
    for (const c of ['w', 'b']) {
      if (g.status === 'cancelled') {
        await send(g.players[c], `Oʻyin bekor qilindi (${g.robot && g.reason === 'kelmadi' ? 'doska ochilmadi' : REASONS[g.reason]}). Reyting oʻzgarmadi.`, live.partnerOf(g.players[c]) ? liveMenu : menuOf(g.players[c]));
        continue;
      }
      const rival = g.users[c === 'w' ? 'b' : 'w'];
      const head = !g.winner ? '🤝 Durang' : g.winner === c ? '🏆 Siz yutdingiz!' : '😔 Siz yutqazdingiz';
      if (g.robot) {
        await send(
          g.players[c],
          `${head} (${REASONS[g.reason]})\n${GAME[g.kind]}, raqib: <b>${esc(rival.name)}</b>${rewards.text(g.reward?.[c])}${daily.text(g.quests?.[g.players[c]])}`,
          Markup.inlineKeyboard([btn('🔁 Yana oʻynash', `rm:${g.id}`), btn('🔎 Odam qidirish', `find:${g.kind}`)])
        );
        continue;
      }
      const d = g.delta?.[c] ?? 0;
      await send(
        g.players[c],
        `${head} (${REASONS[g.reason]})\n${GAME[g.kind]}, raqib: <b>${esc(rival.name)}</b>\nReyting: ${d >= 0 ? '+' : ''}${d}${rewards.text(g.reward?.[c])}${daily.text(g.quests?.[g.players[c]])}`,
        Markup.inlineKeyboard([
          [btn('🔁 Revansh', `rm:${g.id}`), btn('💬 Tanishish', `fr:${g.id}`)],
          [btn('🤝 Doʻstlikka qoʻshish', `fa:${g.id}`)],
          [btn('🚫 Shikoyat va bloklash', `gr:${g.id}`)],
        ])
      );
    }
    await afterDuel(g);
  });

  // ---------- Davra o'yinlari (bitta stolda bir necha kishi) ----------

  const partyLink = (id) => `https://t.me/${bot.botInfo?.username}?start=p_${id}`;
  party.setLink(partyLink);
  const partyButton = (t, text = `${t.rules.icon} Stolni ochish`) => Markup.button.webApp(text, `${publicUrl}/app/party?id=${t.id}`);
  const partyKinds = () => Markup.inlineKeyboard(pairs(Object.entries(party.KINDS).map(([kind, k]) => btn(`${k.icon} ${k.name}`, `pk:${kind}`))));
  const partySizes = (kind) => {
    const { sizes } = party.KINDS[kind];
    return Markup.inlineKeyboard([
      sizes.map((n) => btn(`🎲 ${n} kishi`, `pt:${kind}:${n}:1`)),
      sizes.map((n) => btn(`👫 Doʻstlar, ${n}`, `pt:${kind}:${n}:0`)),
    ]);
  };

  async function sayTable(ctx, { state, table: t }) {
    if (state === 'playing') return sayPlaying(ctx);
    if (state === 'adult') {
      return ctx.reply('Begonalar bilan bu oʻyin 18 yoshdan ochiq, chunki rasmda istalgan narsani chizish mumkin.\n\nDoʻstlaringiz bilan bemalol oʻynang: «👫 Doʻstlar» tugmasini bosing.',
        ctx.user.age ? undefined : Markup.inlineKeyboard([btn('Yoshimni kiritish', 'agecheck')]));
    }
    if (state === 'gone') return ctx.reply('Bu stol toʻlgan yoki yopilgan. Yangisini oching:', partyKinds());
    if (t.status === 'active') return state === 'ok' ? undefined : ctx.reply(`Sizda boshlangan stol bor: ${t.rules.icon} ${t.rules.name}`, Markup.inlineKeyboard([partyButton(t, '▶️ Davom ettirish')]));
    const share = `https://t.me/share/url?url=${encodeURIComponent(partyLink(t.id))}&text=${encodeURIComponent(`${t.rules.icon} ${t.rules.name} oʻynaymizmi? Stolda joy bor!`)}`;
    return ctx.reply(
      `${t.rules.icon} ${t.rules.name}, ${t.size} kishilik: stolda ${t.seats.length} kishi.\n\n` +
        (t.open ? 'Odamlar yigʻilmoqda. 40 soniyada toʻlmasa, boʻsh joylarga kompyuter 🤖 oʻtiradi.' : `Doʻstlaringizga shu havolani yuboring:\n${partyLink(t.id)}\n\nHamma yigʻilsa, oʻyin oʻzi boshlanadi.`),
      Markup.inlineKeyboard([[partyButton(t)], [Markup.button.url('📤 Doʻstni chaqirish', share), btn('✖️ Chiqish', 'ptleave')]])
    );
  }
  const joinTable = async (ctx, id) => sayTable(ctx, await party.join(ctx.from.id, id));

  const people = (t) => t.seats.filter((id) => party.human(id) && !t.left?.has(id));
  party.events.on('start', (t) => {
    for (const id of people(t)) {
      if (t.online?.(party.seatOf(t, id))) continue;
      send(id, `${t.rules.icon} Stol toʻldi, ${t.rules.name} boshlandi!\n\n${t.users.map((u) => esc(u.name)).join(', ')}\n\n${t.rules.about}\nKechiksangiz, oʻrningizga kompyuter yuradi.`, Markup.inlineKeyboard([partyButton(t)]));
    }
  });
  party.events.on('turn', (t, i) => {
    if (t.online?.(i) || t.auto.has(i)) return;
    t.pinged ||= {};
    if (Date.now() - (t.pinged[i] ?? t.since) < 60000) return;
    t.pinged[i] = Date.now();
    send(t.seats[i], `⏳ ${t.rules.name}: sizning navbatingiz!`, Markup.inlineKeyboard([partyButton(t)]));
  });
  // Stoldagi tirik odamlarni do'stlikka qo'shish tugmalari.
  const mates = (t, me) =>
    t.seats.flatMap((id, i) => (party.human(id) && id !== me ? [btn(`🤝 ${t.users[i].name.slice(0, 20)}`, `fp:${t.id}:${i}`)] : []));
  const resultText = (t) =>
    t.rules.order(t.engine)
      .map((i, n) => `${t.rules.medals === false ? '•' : MEDALS[n] || `${n + 1}.`} ${esc(t.users[i].name)}${t.rules.mark(t.engine, i)}`).join('\n');
  party.events.on('end', async (t) => {
    const { rules, engine, kind, size } = t;
    const list = resultText(t);
    for (const id of people(t)) {
      const i = party.seatOf(t, id);
      await send(id, `${rules.icon} ${rules.say(engine, i)}\n\n${list}${rewards.text(t.rewards[i])}${daily.text(t.quests?.[id])}`,
        Markup.inlineKeyboard([...pairs(mates(t, id)), [btn('🔁 Yana oʻynash', `pt:${kind}:${size}:1`), btn('👫 Doʻstlar bilan', `pt:${kind}:${size}:0`)], [btn('🎉 Boshqa oʻyin', 'pk')]]));
    }
  });

  // ---------- Do'stlar va topshiriqlar ----------

  const botLink = (payload) => `https://t.me/${bot.botInfo?.username}?start=${payload}`;
  const FRIEND_TEXT = {
    friends: '🤝 Endi doʻstsiz! «Doʻstlarim» dan oʻyinga chaqiring.', sent: '✅ Soʻrov yuborildi. Rozi boʻlsa, doʻstlaringiz orasida chiqadi.',
    already: 'Bu odam roʻyxatingizda yoki soʻrov yuborilgan.', full: 'Doʻstlar roʻyxati toʻlgan.', gone: 'Bu odamni qoʻshib boʻlmaydi.',
  };
  const friendsNow = (me, id) => send(id, `🤝 <b>${esc(me.name)}</b> bilan endi doʻstsiz!`, Markup.inlineKeyboard([clubButton('🤝 Doʻstlarim', 'friends')]));
  // Doskadan ham, bot tugmasidan ham shu orqali. Natija - ko'rsatiladigan matn.
  async function befriend(me, id) {
    const state = await friends.add(me.id, id);
    if (state === 'friends') await friendsNow(me, id);
    if (state === 'sent') {
      await send(id, `🤝 <b>${esc(me.name)}</b> sizni doʻstlikka qoʻshmoqchi.`, Markup.inlineKeyboard([btn('✅ Qoʻshish', `fy:${me.id}`), btn('✖️ Yoʻq', `fn:${me.id}`)]));
    }
    return FRIEND_TEXT[state];
  }

  async function cameBy(ctx, hostId) {
    const host = await friends.invited(ctx.user, hostId, true);
    if (host) {
      await send(host.id, `👋 Havolangiz orqali <b>${esc(ctx.user.name)}</b> keldi va doʻstlaringizga qoʻshildi.\nBirinchi oʻyinini oʻynasa, sizga +${friends.REF.host} 🪙.`);
      return ctx.reply(`🤝 Sizni ${host.name} taklif qildi, endi doʻstsiz.\nBirinchi oʻyiningizni oʻynang va +${friends.REF.guest} 🪙 oling!`);
    }
    // Eski foydalanuvchi havolani bossa, tanga yo'q, lekin do'stlik so'rovi ketadi.
    return hostId && hostId !== ctx.from.id ? ctx.reply(await befriend(ctx.user, hostId)) : undefined;
  }
  friends.events.on('ref', async (guest, host, coins) => {
    const u = await db.getUser(guest);
    await send(guest, `🎉 Birinchi oʻyin uchun +${friends.REF.guest} 🪙! Endi oʻzingiz ham doʻst chaqiring: har biri uchun +${friends.REF.host} 🪙.`, Markup.inlineKeyboard([clubButton('🤝 Doʻst chaqirish', 'friends')]));
    if (coins) await send(host, `🎁 Taklif qilgan doʻstingiz <b>${esc(u.name)}</b> birinchi oʻyinini oʻynadi: +${coins} 🪙!`);
  });

  async function showFriends(ctx) {
    const list = await friends.list(ctx.from.id);
    const asks = await friends.requests(ctx.from.id);
    const lines = list.slice(0, 20).map((u) => `${friends.playing(u.id) ? '🎮' : friends.online(u.id) ? '🟢' : '⚪️'} ${esc(u.name)}`);
    const link = botLink(`r_${seal(ctx.from.id)}`);
    const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Kel, birga oʻynaymiz! 15 xil oʻyin bor 🎮')}`;
    await ctx.reply(
      `🤝 <b>Doʻstlarim</b> (${list.length})\n${lines.join('\n') || 'Hali yoʻq. Oʻyindan keyin raqibni qoʻshing yoki havolangizni yuboring.'}${asks.length ? `\n\n📩 Yangi soʻrov: ${asks.length} ta` : ''}\n\n` +
        `🎁 Doʻst chaqiring: u birinchi oʻyinini oʻynasa, sizga +${friends.REF.host} 🪙, unga +${friends.REF.guest} 🪙.\nHavolangiz:\n${link}`,
      html({ ...Markup.inlineKeyboard([[clubButton('🎮 Oʻyinga chaqirish', 'friends')], [Markup.button.url('📤 Havolani yuborish', share)], [Markup.button.url('👨‍👩‍👧 Botni guruhga qoʻshish', `https://t.me/${bot.botInfo?.username}?startgroup=1`)]]), link_preview_options: { is_disabled: true } })
    );
  }
  async function showQuests(ctx) {
    const { list, chest } = await daily.quests(ctx.from.id);
    await ctx.reply(
      `🎯 <b>Bugungi topshiriqlar</b>\n\n${list.map((q) => `${q.got ? '✅' : q.done ? '🎁' : q.icon} ${q.title}: ${q.have}/${q.need} (+${q.coins} 🪙)`).join('\n')}\n\n` +
        (chest.got ? '🧰 Sandiq ochilgan. Ertaga yangi topshiriqlar!' : `🧰 Uchalasini bajarsangiz, sandiqdan ${chest.max} 🪙 gacha chiqadi.`),
      html(Markup.inlineKeyboard([clubButton(list.some((q) => q.done && !q.got) || chest.ready ? '🎁 Tangani olish' : '🎯 Ochish', 'quests')]))
    );
  }
  const callToGame = (me, id, kind, code) =>
    send(id, `📣 Doʻstingiz <b>${esc(me.name)}</b> sizni chaqiryapti: ${GAME[kind]}!`, Markup.inlineKeyboard([btn('✅ Oʻynaymiz', `ch:${code}`), btn('✖️ Hozir emas', `cn:${code}`)]));
  const callToTable = (me, id, t) =>
    send(id, `📣 Doʻstingiz <b>${esc(me.name)}</b> sizni stolga chaqiryapti: ${t.rules.icon} ${t.rules.name} (${t.seats.length}/${t.size})`, Markup.inlineKeyboard([btn('✅ Stolga oʻtirish', `ptj:${t.id}`)]));

  // ---------- Kechki turnir ----------

  const tourButtons = Markup.inlineKeyboard([[btn('📊 Jadval', 'ttable'), btn('⏸ Toʻxtash', 'tleave')]]);
  const joinButton = Markup.inlineKeyboard([btn('✅ Qatnashaman', 'tjoin')]);

  function tourTable(rows, meId) {
    const line = (r, i) => `${MEDALS[i] || `${i + 1}.`} ${r.id === meId ? `<b>${esc(r.name)}</b>` : esc(r.name)} - ${r.points} ochko (${r.games} oʻyin)`;
    const played = rows.filter((r) => r.games > 0);
    const lines = played.slice(0, 10).map(line);
    const mine = played.findIndex((r) => r.id === meId);
    if (mine >= 10) lines.push('...', line(played[mine], mine));
    return lines.join('\n') || 'Hali yakunlangan oʻyin yoʻq.';
  }

  async function tourEnd(g) {
    for (const c of ['w', 'b']) {
      const id = g.players[c];
      if (g.fault.includes(c)) {
        await tour.pause(g.tour, id);
        await send(id, '⏸ Oʻyinga kirmaganingiz yoki yurmaganingiz uchun turnirda toʻxtatildingiz. Qaytmoqchimisiz?',
          Markup.inlineKeyboard([btn('▶️ Davom etaman', 'tjoin')]));
      } else if (g.status === 'cancelled') {
        await send(id, 'Raqib kelmadi, oʻyin hisoblanmadi. Yangi raqib qidiryapman...', tourButtons);
      } else {
        const rival = g.users[c === 'w' ? 'b' : 'w'];
        const head = !g.winner ? `🤝 Durang${g.robot ? '' : ', +1 ochko'}` : g.winner === c ? `🏆 Gʻalaba, +${g.robot ? 1 : 2} ochko!` : '😔 Magʻlubiyat';
        const d = g.delta?.[c] ?? 0;
        await send(
          id,
          `${head} (${REASONS[g.reason]})\nRaqib: <b>${esc(rival.name)}</b>${g.robot ? '' : `\nReyting: ${d >= 0 ? '+' : ''}${d}`}${rewards.text(g.reward?.[c])}${daily.text(g.quests?.[g.players[c]])}`,
          Markup.inlineKeyboard([
            [btn('📊 Jadval', 'ttable'), btn('⏸ Toʻxtash', 'tleave')],
            ...(g.robot ? [] : [[btn('🚫 Shikoyat va bloklash', `gr:${g.id}`)]]),
          ])
        );
      }
    }
  }

  // Ko'p odamga yuborishda Telegram chegarasidan (soniyasiga ~30 ta) oshmaslik uchun.
  async function sendAll(ids, make) {
    for (const id of ids) {
      const [text, extra] = make(id);
      await send(id, text, extra);
      await new Promise((r) => setTimeout(r, 40));
    }
  }

  const tourSay = {
    remind: async (t, joined, fans) => {
      await sendAll(joined, () => [`⏰ Turnir ${tour.START} da boshlanadi! Bugun: ${GAME[t.kind]}. Tayyor turing.`]);
      await sendAll(fans, () => [`⏰ Bugungi turnir ${tour.START} da: ${GAME[t.kind]}. Qatnashasizmi?`, joinButton]);
    },
    start: (t, ids) =>
      sendAll(ids, () => [
        `👑 Turnir boshlandi! ${GAME[t.kind]}, ${tour.MINUTES} daqiqa.\n\nHozir raqib beraman. Oʻyin tugashi bilan keyingisi keladi.`,
        tourButtons,
      ]),
    final: (t, rows, champion) => {
      const none = rows.some((r) => r.games)
        ? '🏁 Turnir tugadi! Bugun odamlar bir-biri bilan oʻynamagani uchun chempion aniqlanmadi.'
        : '😕 Bugungi turnirda oʻyinlar boʻlmadi.';
      return sendAll(rows.map((r) => r.id), (id) => [
        champion
          ? `🏁 Turnir tugadi!\n\n👑 Kun chempioni: <b>${esc(champion.name)}</b>\n\n${tourTable(rows, id)}\n\nErtaga ${tour.START} da yana kutamiz!`
          : `${none} Ertaga ${tour.START} da kutamiz, doʻstlaringizni ham chaqiring!`,
        menu,
      ]);
    },
  };

  // ---------- Tanga, liga ----------

  const clubButton = (text, tab = '') => Markup.button.webApp(text, `${publicUrl}/app/club${tab && `?tab=${tab}`}`);

  const leagueSay = (rows, prizes) =>
    sendAll(rows.map((r) => r.id), (id) => {
      const place = rows.findIndex((r) => r.id === id);
      const prize = prizes[place] ? `\n\nSizga sovrin: +${prizes[place]} 🪙` : '';
      return [
        `🏁 <b>Haftalik liga tugadi!</b>\n\n${rows.map((r, i) => `${MEDALS[i] || `${i + 1}.`} ${esc(r.name)} - ${r.points}`).join('\n')}\n\nSizning oʻrningiz: ${place + 1}${prize}\n\nYangi hafta boshlandi, omad!`,
        Markup.inlineKeyboard([clubButton('🏆 Ligani ochish', 'league')]),
      ];
    });

  async function showGift(ctx) {
    const got = await rewards.claim(ctx.from.id);
    const u = await db.getUser(ctx.from.id);
    const head = got
      ? `🎁 +${got.coins} 🪙! Ketma-ket ${got.streak}-kun 🔥\nErtaga kirsangiz: +${rewards.giftFor(got.streak + 1)} 🪙`
      : `Bugungi sovgʻani olgansiz ✅\nErtaga kirsangiz: +${rewards.giftFor(u.streak + 1)} 🪙`;
    const lvl = rewards.level(u.xp);
    await ctx.reply(
      `${head}\n\nHisobingiz: <b>${u.coins} 🪙</b>\nDaraja: ${lvl.icon} ${lvl.name}${lvl.to ? ` (${lvl.xp}/${lvl.to})` : ''}\n\n` +
        `Gʻalaba: +${rewards.PAY.win.coins} 🪙, kompyuterni yutsangiz +${rewards.ROBOT_PAY.win.coins} 🪙. Tangaga doʻkondan bezak olinadi (pulga almashmaydi).`,
      html(Markup.inlineKeyboard([[clubButton('🛍 Doʻkon', 'shop'), clubButton('🏆 Liga', 'league')], [clubButton('🎖 Nishonlarim', 'badges')]]))
    );
  }

  async function showTour(ctx) {
    const t = await tour.info(ctx.from.id);
    const when = t.live ? '🔴 Hozir ketyapti!' : `${t.today ? 'Bugun' : 'Ertaga'} soat ${tour.START} da (Toshkent vaqti)`;
    const bell = ctx.user.tour_notify;
    await ctx.reply(
      `👑 <b>Kechki turnir</b>\n\n${when}\nOʻyin: ${GAME[t.kind]}\nYozilganlar: ${t.count}\n\n` +
        `${tour.MINUTES} daqiqa davomida qancha koʻp yutsangiz, shuncha yaxshi: gʻalaba 2 ochko, durang 1. ` +
        `Raqib chiqmasa, kompyuter 🤖 bilan oʻynaysiz (gʻalaba 1 ochko). ` +
        `Har oʻyinda 3 daqiqadan vaqt. Birinchi oʻrin - Kun chempioni 👑`,
      html(Markup.inlineKeyboard([
        [t.joined ? btn('✖️ Qatnashmayman', 'tleave') : btn('✅ Qatnashaman', 'tjoin')],
        ...(t.live ? [[btn('📊 Jadval', 'ttable')]] : []),
        [btn(bell ? '🔕 Eslatmani oʻchirish' : '🔔 Har kuni eslatish', bell ? 'tbell:0' : 'tbell:1')],
      ]))
    );
  }

  // ---------- O'yinli uchrashuv ----------

  const shuffled = () => DUEL_QUESTIONS.map((q, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

  // Savollar matnda, tugmalarda faqat raqam - uzun savol tugmada kesilib qolardi.
  function questionMenu() {
    const picks = shuffled().slice(0, 4);
    return {
      text:
        '💘 Siz yutdingiz - savol sizdan! Birini tanlang yoki oʻzingiz yozing:\n\n' +
        picks.map((q, n) => `${n + 1}. ${DUEL_QUESTIONS[q]}`).join('\n'),
      buttons: Markup.inlineKeyboard([
        picks.map((q, n) => btn(String(n + 1), `q:${q}`)),
        [btn('🔄 Boshqa savollar', 'qmore')],
      ]),
    };
  }

  // Efirdagi suhbatdoshlar o'ynagan bo'lsa, natijaga qarab savol beriladi.
  async function afterDuel(g) {
    const { w, b } = g.players;
    if (g.status !== 'done' || live.partnerOf(w) !== b) return;
    live.touch(w);
    if (!g.winner) {
      const text = `🤝 Durang! Endi ikkalangiz ham javob berasiz:\n\n❓ <b>${DUEL_QUESTIONS[shuffled()[0]]}</b>`;
      live.allowAnswer(w);
      live.allowAnswer(b);
      await send(w, text, liveMenu);
      await send(b, text, liveMenu);
      return;
    }
    const winner = g.players[g.winner];
    live.allowAsk(winner);
    await send(live.partnerOf(winner), '💘 Kelishuv boʻyicha raqibingizning savoliga javob berasiz. Savolni kuting...', liveMenu);
    const { text, buttons } = questionMenu();
    await send(winner, text, buttons);
  }

  // ---------- Umumiy ----------

  bot.catch((e, ctx) => {
    console.error('Bot xatosi:', e);
    return ctx.reply?.("Xatolik yuz berdi, birozdan so'ng qayta urinib ko'ring.").catch(() => {});
  });

  group.setup(bot, { esc, pairs, resultText });

  bot.use(async (ctx, next) => {
    if (ctx.chat?.type !== 'private' || !ctx.from) return;
    ctx.user = await db.touchUser(ctx.from);
    if (ctx.user.banned) return;
    friends.touch(ctx.from.id);
    games.watching(ctx.from.id, true); // ilovada kutayotgan boʻlsa, xabarlar endi suhbatga keladi
    await next();
    if (ctx.callbackQuery) await ctx.answerCbQuery().catch(() => {});
  });

  const dropButtons = (ctx) => ctx.editMessageReplyMarkup(undefined).catch(() => {});

  async function sayPlaying(ctx) {
    const g = games.activeOf(ctx.from.id);
    if (!g) return;
    const cost = g.moves.length >= 2 ? (g.robot ? ' Tugatsangiz, magʻlubiyat boʻladi.' : ' Tugatsangiz, magʻlubiyat boʻladi va reyting kamayadi.') : '';
    await ctx.reply(
      `Sizda tugallanmagan oʻyin bor: ${GAME[g.kind]}.\nBoshqa oʻyin boshlash uchun avval uni tugating.${cost}`,
      Markup.inlineKeyboard([
        [Markup.button.webApp('▶️ Davom ettirish', `${publicUrl}/app/?game=${g.id}`)],
        [btn('🏳 Tugatish', `quit:${g.id}`)],
      ])
    );
  }

  bot.action(/^quit:(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    const g = games.activeOf(ctx.from.id);
    // Eski tugma yangi o'yinni tugatib qo'ymasin.
    if (g?.id !== ctx.match[1]) return ctx.reply('Bu oʻyin allaqachon tugagan. Yangisini tanlang 👇', menuOf(ctx.from.id));
    await games.resign(g, games.colorOf(g, ctx.from.id));
  });

  async function acceptInvite(ctx, code) {
    const result = await lobby.accept(ctx.from.id, code);
    if (result === 'playing') return sayPlaying(ctx);
    const text = {
      expired: 'Bu taklif eskirgan yoki allaqachon ishlatilgan.',
      own: "Bu sizning taklifingiz - uni do'stingizga yuboring.",
      busy: "Do'stingiz hozir boshqa o'yinda. Keyinroq havolani qayta bosing.",
    }[result];
    if (text) await ctx.reply(text);
  }

  // Ulashilgan natijadagi havola: mezbonga chaqiruv boradi. U rozi bo'lguncha mehmon kompyuter bilan o'ynab turadi.
  const dared = new Map();
  async function challenged(ctx, code) {
    const [sealed, kind] = code.split('_');
    const hostId = unseal(sealed);
    const host = hostId && Object.hasOwn(GAME, kind || '') && (await db.getUser(hostId));
    if (!host || host.banned || (await db.blocked(ctx.from.id, hostId))) return undefined;
    if (hostId === ctx.from.id) return ctx.reply('Bu sizning havolangiz. Uni doʻstingizga yuboring 😉');
    await friends.invited(ctx.user, hostId);
    const key = `${ctx.from.id}:${hostId}`;
    if (Date.now() - (dared.get(key) || 0) > 5 * 60 * 1000) {
      if (dared.size > 5000) dared.clear();
      dared.set(key, Date.now());
      await send(hostId, `⚔️ <b>${esc(ctx.user.name)}</b> natijangizni koʻrib, sizni chaqiryapti: ${GAME[kind]}!`,
        Markup.inlineKeyboard([btn('✅ Oʻynaymiz', `ch:${await lobby.invite(ctx.from.id, kind)}`)]));
    }
    return ctx.reply(`⚔️ <b>${esc(host.name)}</b> ga chaqiruv yuborildi: ${GAME[kind]}. Rozi boʻlsa, oʻyin boshlanadi.\n\nKutib oʻtirmang, mashq qilib turing:`,
      html(Markup.inlineKeyboard([[btn('🤖 Kompyuter bilan', `bot:${kind}:easy`), btn('🔎 Odam qidirish', `find:${kind}`)]])));
  }

  bot.start(async (ctx) => {
    await db.setUser(ctx.from.id, { step: null });
    await ctx.reply(
      `Assalomu alaykum, ${ctx.user.name}!\n\nBu yerda 15 xil oʻyin bor: shaxmat, shashka, nardi, durak, domino, mafiya, ludo, billiard va boshqalar. Jonli raqib topasiz, ` +
        "oʻynaysiz va xohlasangiz tanishasiz.\n\nOʻyinni tanlang 👇",
      menuOf(ctx.from.id)
    );
    const [tag, code] = [ctx.payload?.slice(0, 2), ctx.payload?.slice(2)];
    if (tag === 'r_') return cameBy(ctx, unseal(code));
    if (tag === 'c_') return challenged(ctx, code);
    if (tag === 'p_') {
      // Yopiq stol havolasi ham taklif: uni birinchi o'tirgan odam yuborgan (guruhda - yo'q).
      const t = party.get(code);
      if (t && !t.chat) await friends.invited(ctx.user, t.seats.find(party.human));
      return joinTable(ctx, code);
    }
    if (tag !== 'g_') return;
    await friends.invited(ctx.user, (await db.one('SELECT user_id FROM oyin_invites WHERE code = ?', code))?.user_id);
    await acceptInvite(ctx, code);
  });

  bot.help((ctx) =>
    ctx.reply(
      [
        `${Object.values(GAME).join(' / ')} - reytingi yaqin onlayn raqib topadi. Yarim daqiqada odam chiqmasa, kompyuter raqib 🤖 qoʻshiladi.`,
        `👑 Kechki turnir - har kuni ${tour.START} da, ${tour.MINUTES} daqiqa.`,
        '🎉 Davra oʻyinlari - Mafiya, Rang-barang, Ludo, Bilimdon, Billiard va koʻpchilik durak: tasodifiy odamlar yoki doʻstlaringiz bilan.',
        '🎁 Kunlik sovgʻa - har kuni tanga. Doʻkon, haftalik liga va nishonlar ham shu yerda.',
        '🎯 Topshiriqlar - har kuni 3 ta vazifa. Hammasini bajarsangiz, sandiq ochiladi.',
        '🤝 Doʻstlarim - kim onlayn, oʻyinga chaqirish va taklif havolangiz (doʻst uchun tanga).',
        '👨‍👩‍👧 Guruhda oʻynash - botni guruhga qoʻshib, /oyin deb yozing.',
        "👫 Do'st bilan - do'stingizga yuboriladigan taklif havolasi.",
        '📱 Bitta telefonda - yoningizdagi odam bilan bitta telefonda navbatma-navbat.',
        '💬 Tanishish - 18+ anketalar. Ikkalangiz ham ❤️ bossangiz, suhbat ochiladi. Telegram profilingiz hech kimga koʻrinmaydi.',
        '📡 Efirda tanishish - 18+. Jonli video efir qilish va koʻrish yoki onlayn odam bilan yozishish.',
        '👤 Profil - statistika va anketa.',
        '',
        "Shashka - rus shashkasi qoidasi: urish majburiy, damka uzoqqa yuradi.",
        'Toʻrtta qator - toshni ustunga tashlang, 4 tasini yonma-yon, tik yoki qiya yigʻgan yutadi.',
        'Nardi - uzun nardi: hamma tosh boshdan chiqadi, urish yoʻq, boshdan har yurishda bitta tosh olinadi. Zarni server tashlaydi.',
        'Durak - 36 karta, tashlab beriladigan. Kartasi birinchi tugagan yutadi.',
        'Domino - 7 tadan tosh, yurish boʻlmasa bozordan olinadi. Toshi birinchi tugagan yutadi, baliqda ochkosi kam yutadi.',
        'Dengiz jangi - kemalar bir-biriga tegmaydi. Tekkizgan yana otadi.',
        'Besh qator - 5 ta belgini yonma-yon, tik yoki qiya qoʻygan yutadi.',
      ].join('\n'),
      menu
    )
  );

  // Menyu tugmasi bosilsa, chala qolgan anketa savoli bekor bo'ladi.
  const onMenu = (label, fn) =>
    bot.hears(label, async (ctx) => {
      if (ctx.user.step) await db.setUser(ctx.from.id, { step: null });
      return fn(ctx);
    });

  // ---------- Obuna ----------

  const day = (ms) => new Date(ms + 5 * 3600e3).toISOString().slice(0, 10).split('-').reverse().join('.');
  const buyButton = Markup.inlineKeyboard([btn(`💬 Obuna olish - ${subs.PRICE}`, 'buy')]);

  const paywall = (ctx) =>
    ctx.reply(
      `🔒 Bepul xabar tugadi. Yozish uchun obuna kerak: ${subs.PRICE}, ${subs.DAYS} kun.\n\n` +
        'Obuna bilan ❤️ va xabarlar cheksiz. Oʻyinlar va kelgan xabarlarni oʻqish bepul.',
      buyButton
    );

  // Karta raqamini yuboradi va chekni kutadi. Xabar yetib borsa true.
  async function offerSub(userId) {
    const u = await db.getUser(userId);
    if (minor(u)) return Boolean(await send(userId, 'Erkin yozishish 18 yoshdan ochiladi.'));
    if (!db.isAdult(u)) {
      await db.setUser(userId, { step: 'sub_age' });
      return Boolean(await send(userId, AGE_TEXT));
    }
    return askPayment(
      userId, `💬 <b>Obuna: ${subs.DAYS} kun</b>\nCheksiz ❤️ va xabarlar`, subs.PRICE,
      'Doskada erkin chat faqat ikkala oʻyinchi 18+ boʻlsa ochiladi.'
    );
  }

  // To'lov qabul qilinadigan karta. Karta yoki admin yo'q bo'lsa - null.
  const payCard = async () => (adminIds.length ? subs.card() : null);

  async function askPayment(userId, title, price, note) {
    if (await subs.pendingOf(userId)) return Boolean(await send(userId, '⏳ Oldingi chekingiz adminda, tasdiqlanishini kuting.'));
    const card = await payCard();
    if (!card) return Boolean(await send(userId, 'Toʻlov hozircha ulanmagan. Keyinroq urinib koʻring.'));
    await db.setUser(userId, { step: 'receipt' });
    return Boolean(await send(
      userId,
      `${title}\n\n1. Shu kartaga <b>${esc(price)}</b> oʻtkazing:\n` +
        `💳 <code>${card.number.replace(/(\d{4})(?=\d)/g, '$1 ')}</code>\n👤 ${esc(card.owner)}\n\n` +
        '2. Toʻlov cheki skrinshotini <b>shu yerga yuboring</b>.\n3. Admin tekshirib ruxsat beradi, sizga xabar keladi.\n\n' +
        `${note} Muammo boʻlsa: /tolov`,
      Markup.inlineKeyboard([btn('✖️ Bekor qilish', 'paycancel')])
    ));
  }

  // Doskada yozish yopiq bo'lganda "Xabar yozish" bosilsa - nima qilish kerakligi.
  async function writeHelp(g, color) {
    const me = await db.getUser(g.players[color]);
    if (minor(me)) return 'Erkin yozishish 18 yoshdan ochiladi. Hozircha tayyor iboralardan foydalaning.';
    if (!db.isAdult(me)) {
      await db.setUser(me.id, { step: 'age_only' });
      return (await send(me.id, AGE_TEXT))
        ? 'Botga xabar yubordim: yoshingizni oʻsha yerda kiriting.'
        : 'Botga xabar yuborib boʻlmadi. Avval botga /start yozing.';
    }
    if (!subs.canWrite(me)) return null; // doska to'lov oynasini ochadi
    const rival = await db.getUser(g.players[color === 'w' ? 'b' : 'w']);
    if (!rival.age && !g.ageAsked) {
      g.ageAsked = true;
      await send(rival.id, `✍️ Raqibingiz <b>${esc(me.name)}</b> siz bilan yozishmoqchi. Buning uchun yoshingizni kiriting.`,
        Markup.inlineKeyboard([btn('Yoshimni kiritish', 'agecheck')]));
    }
    return 'Siz yoza olasiz ✅ Chat ikkala oʻyinchi ham 18+ ekanini bildirganda ochiladi. Hozircha tayyor iboralardan foydalaning.';
  }

  bot.action('agecheck', async (ctx) => {
    await dropButtons(ctx);
    if (ctx.user.age) return ctx.reply('Yoshingiz allaqachon kiritilgan.');
    return ask(ctx, 'age_only');
  });

  bot.action('buy', (ctx) => offerSub(ctx.from.id));

  bot.action('paycancel', async (ctx) => {
    await dropButtons(ctx);
    if (ctx.user.step === 'receipt') await db.setUser(ctx.from.id, { step: null });
    await ctx.reply('Bekor qilindi.');
  });

  // Chekni adminlarga yuboradi, nechtasiga yetganini qaytaradi.
  async function showReceipt(r, ids) {
    const u = await db.getUser(r.user_id);
    const gift = r.gift && GIFTS[r.gift];
    const what = gift ? `Sovgʻa: ${gift.title} → ${adminLink(await db.getUser(r.peer_id))}` : `Obuna: ${subs.DAYS} kun`;
    const caption =
      `💰 <b>Chek №${r.id}</b>\nKimdan: ${adminLink(u)} (<code>${u.id}</code>)\n${what}\nSumma: <b>${esc(gift ? gift.cost : subs.PRICE)}</b>\n` +
      `${r.reused ? '\n⚠️ Bu rasm avval ham yuborilgan!\n' : ''}\nAvval pul kartaga tushganini bank ilovasida tekshiring.`;
    const extra = html({ caption, ...Markup.inlineKeyboard([btn('✅ Ruxsat berish', `payok:${r.id}`), btn('❌ Rad etish', `payno:${r.id}`)]) });
    let n = 0;
    for (const id of ids) {
      const sending = r.kind === 'photo' ? bot.telegram.sendPhoto(id, r.file_id, extra) : bot.telegram.sendDocument(id, r.file_id, extra);
      await sending.then(() => n++, (e) => console.error(`Chek ketmadi (${id}):`, e.message));
    }
    return n;
  }

  async function takeReceipt(ctx, file, kind) {
    await db.setUser(ctx.from.id, { step: null });
    if (await subs.pendingOf(ctx.from.id)) return ctx.reply('⏳ Chekingiz adminda, tasdiqlanishini kuting.');
    const r = await subs.addReceipt(ctx.from.id, { fileId: file.file_id, uniqueId: file.file_unique_id, kind });
    await showReceipt(r, adminIds);
    await ctx.reply('✅ Chek adminga yuborildi. Tasdiqlansa, sizga xabar keladi va yozish ochiladi.');
  }

  bot.action(/^pay(ok|no):(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    const approved = ctx.match[1] === 'ok';
    const r = await subs.receipt(Number(ctx.match[2]));
    if (r?.gift) return decideGift(ctx, r, approved);
    const done = r && (await subs.decide(r.id, approved));
    await dropButtons(ctx);
    if (!done) return ctx.reply('Bu chek allaqachon koʻrib chiqilgan.');
    const { sub_until: until } = await db.getUser(r.user_id);
    if (approved) {
      await games.refresh(r.user_id);
      love.events.emit('pay', r.user_id, true);
      await send(r.user_id, `✅ Toʻlov tasdiqlandi! ${day(until)} gacha bemalol yozing.`);
    } else {
      love.events.emit('pay', r.user_id, false);
      await send(r.user_id, '❌ Toʻlov tasdiqlanmadi. Pul oʻtkazgan boʻlsangiz, toʻgʻri chekni qayta yuboring yoki /tolov orqali yozing.', buyButton);
    }
    await ctx.reply(`Chek №${r.id}: ${approved ? `ruxsat berildi, ${day(until)} gacha` : 'rad etildi'}.`);
  });

  async function decideGift(ctx, r, approved) {
    const gift = GIFTS[r.gift];
    // To'lovdan keyin suhbat yopilgan bo'lsa, sovg'ani yetkazib bo'lmaydi.
    const peer = await love.matched(r.user_id, r.peer_id);
    const deliver = approved && Boolean(peer);
    const done = await subs.decide(r.id, deliver);
    await dropButtons(ctx);
    if (!done) return ctx.reply('Bu chek allaqachon koʻrib chiqilgan.');
    if (deliver) {
      const from = await db.getUser(r.user_id);
      love.events.emit('gift', r.user_id, r.peer_id);
      love.events.emit('pay', r.user_id, true);
      await send(r.peer_id, `🎁 <b>${esc(from.name)}</b> sizga ${gift.title} sovgʻa qildi!`,
        Markup.inlineKeyboard([loveButton('Suhbatni ochish', `?chat=${seal(from.id)}`)]));
      await send(r.user_id, `✅ ${gift.title} yetkazildi: ${esc(peer.name)} uni suhbatda koʻradi.`);
      return ctx.reply(`Chek №${r.id}: sovgʻa yetkazildi.`);
    }
    love.events.emit('pay', r.user_id, false);
    if (approved) {
      await send(r.user_id, `Bu suhbat yopilgan, shuning uchun ${gift.title} yetkazilmadi. Pulni qaytarish uchun /tolov orqali yozing.`);
      return ctx.reply(`Chek №${r.id}: suhbat yopilgan, sovgʻa yetkazilmadi. Pul tushgan boʻlsa, uni egasiga qaytaring.`);
    }
    await send(r.user_id, '❌ Toʻlov tasdiqlanmadi. Pul oʻtkazgan boʻlsangiz, sovgʻani qayta tanlab toʻgʻri chekni yuboring yoki /tolov orqali yozing.');
    return ctx.reply(`Chek №${r.id}: rad etildi.`);
  }

  async function showReceipts(ctx) {
    if (!isAdmin(ctx.from.id)) return;
    const list = await subs.pending();
    if (!list.length) return ctx.reply('Kutayotgan chek yoʻq.');
    for (const r of list) await showReceipt(r, [ctx.from.id]);
  }
  bot.hears('/cheklar', showReceipts);

  bot.hears(/^\/karta(?:\s+([^]+))?$/, async (ctx) => {
    if (isAdmin(ctx.from.id)) await adminTools.saveCard(ctx, ctx.match[1] || '');
  });

  bot.hears(/^\/tolov(?:@\w+)?(?:\s+([^]+))?$/, async (ctx) => {
    if (!ctx.match[1]) return ctx.reply('Toʻlov boʻyicha muammoni shunday yozing:\n/tolov pul oʻtkazdim, lekin yozolmayapman');
    for (const id of adminIds) {
      await send(id, `🆘 Toʻlov: ${adminLink(ctx.user)} (<code>${ctx.from.id}</code>)\n${esc(ctx.match[1].slice(0, 1000))}`);
    }
    await ctx.reply(adminIds.length ? 'Xabaringiz adminga yuborildi.' : 'Hozircha admin ulanmagan, keyinroq urinib koʻring.');
  });

  // /obuna ID KUN - qo'lda berish, 0 kun - bekor qilish.
  async function giveSub(ctx, id, days) {
    if (!isAdmin(ctx.from.id)) return;
    const until = await subs.extend(id, days);
    if (until === null) return ctx.reply('Bunday foydalanuvchi yoʻq.');
    await games.refresh(id);
    await send(id, until ? `🎁 Sizga xabar yozish obunasi berildi: ${day(until)} gacha.` : 'Xabar yozish obunangiz bekor qilindi.');
    await ctx.reply(until ? `${id}: ${day(until)} gacha.` : `${id}: obuna bekor qilindi.`);
  }
  bot.hears(/^\/obuna (\d+) (\d{1,4})$/, (ctx) => giveSub(ctx, Number(ctx.match[1]), Number(ctx.match[2])));

  // ---------- Raqib topish ----------

  async function search(ctx, kind) {
    const result = await lobby.search(ctx.from.id, kind);
    if (result === 'playing') return sayPlaying(ctx);
    if (result === 'waiting') {
      await ctx.reply(
        `🔎 ${GAME[kind]}: raqib qidirilmoqda...\nYarim daqiqada odam topilmasa, kompyuter raqib 🤖 qoʻshaman. Kutmasdan u bilan boshlash ham mumkin:`,
        Markup.inlineKeyboard([
          Object.entries(LEVELS).map(([level, text]) => btn(text, `bot:${kind}:${level}`)),
          [btn('✖️ Bekor qilish', 'stop')],
        ])
      );
    }
  }

  for (const kind of Object.keys(GAME)) onMenu(GAME[kind], (ctx) => search(ctx, kind));

  bot.action(new RegExp(`^find:(${KIND})$`), (ctx) => search(ctx, ctx.match[1]));

  bot.action(new RegExp(`^bot:(${KIND}):(easy|medium|hard)$`), async (ctx) => {
    await dropButtons(ctx);
    if ((await lobby.withRobot(ctx.from.id, ctx.match[1], ctx.match[2])) === 'playing') await sayPlaying(ctx);
  });

  bot.action('stop', async (ctx) => {
    await lobby.cancel(ctx.from.id);
    await ctx.editMessageText('Qidiruv bekor qilindi.').catch(() => {});
  });

  onMenu(MENU.TOUR, showTour);
  bot.action(/^pt:(?:([a-z]+):)?(\d+):([01])$/, async (ctx) => {
    const kind = ctx.match[1] || 'durak'; // eski xabarlardagi tugmalarda o'yin nomi yo'q
    const size = Number(ctx.match[2]);
    if (!Object.hasOwn(party.KINDS, kind) || !party.KINDS[kind].sizes.includes(size)) return;
    await sayTable(ctx, await (ctx.match[3] === '1' ? party.find : party.create)(ctx.from.id, kind, size));
  });
  bot.action(/^pk:([a-z]+)$/, async (ctx) => {
    const kind = ctx.match[1];
    if (!Object.hasOwn(party.KINDS, kind)) return;
    const { icon, name, about } = party.KINDS[kind];
    await ctx.reply(`${icon} <b>${name}</b>\n\n${about}\n\n🎲 tasodifiy odamlar bilan yoki 👫 doʻstlaringizni chaqirib oʻynang.`, html(partySizes(kind)));
  });
  bot.action('ptleave', async (ctx) => {
    await dropButtons(ctx);
    const was = party.activeOf(ctx.from.id);
    await party.leave(ctx.from.id);
    await ctx.reply(was ? 'Stoldan chiqdingiz.' : 'Siz hech qaysi stolda emassiz.', menuOf(ctx.from.id));
  });

  const showParty = (ctx) => {
    const t = party.activeOf(ctx.from.id);
    if (t) return sayTable(ctx, { state: 'seated', table: t });
    return ctx.reply('🎉 <b>Davra oʻyinlari</b>\n\nBitta stolda bir necha kishi. Qaysi birini oʻynaymiz?', html(partyKinds()));
  };
  onMenu(MENU.PARTY, showParty);
  onMenu('👥 3-4 kishilik durak', showParty); // eski klaviatura
  bot.action('pk', showParty);
  onMenu(MENU.PUZZLE, async (ctx) => {
    const p = await puzzle.view(ctx.from.id);
    await ctx.reply(
      p.solved
        ? `✅ Bugungi jumboqni yechgansiz! Ketma-ket: 🔥 ${p.streak} kun. Ertaga yangisi chiqadi.`
        : `♟ <b>Kunlik jumboq</b>\n\nBitta yurishda mot qiling. Birinchi urinishda topsangiz +${p.prize[0]} 🪙.${p.streak ? `\n🔥 Ketma-ket ${p.streak} kun, uzib qoʻymang!` : ''}`,
      html(Markup.inlineKeyboard([clubButton(p.solved ? 'Yechimni koʻrish' : '🧩 Yechish', 'puzzle')]))
    );
  });
  onMenu(MENU.GIFT, showGift);
  onMenu(MENU.QUESTS, showQuests);
  onMenu('/vazifa', showQuests);
  onMenu(MENU.FRIENDS, showFriends);
  onMenu('/dostlar', showFriends);

  bot.action(/^fa:(\w+)$/, async (ctx) => {
    const rival = await lobby.rivalIn(ctx.match[1], ctx.from.id);
    if (rival) await ctx.reply(await befriend(ctx.user, rival.id));
  });
  bot.action(/^fp:(\w+):(\d)$/, async (ctx) => {
    const row = await db.one('SELECT seats FROM oyin_parties WHERE id = ?', ctx.match[1]);
    const seats = row ? JSON.parse(row.seats) : [];
    const id = seats[Number(ctx.match[2])];
    if (seats.includes(ctx.from.id) && id > 0) await ctx.reply(await befriend(ctx.user, id));
  });
  bot.action(/^f([yn]):(\d+)$/, async (ctx) => {
    await dropButtons(ctx);
    const from = Number(ctx.match[2]);
    if (ctx.match[1] === 'n') {
      await friends.drop(ctx.from.id, from);
      return ctx.reply('Soʻrov rad etildi.');
    }
    if (!(await friends.accept(ctx.from.id, from))) return ctx.reply('Bu soʻrov eskirgan.');
    await friendsNow(ctx.user, from);
    return ctx.reply(FRIEND_TEXT.friends);
  });
  bot.action(/^ptj:(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    await joinTable(ctx, ctx.match[1]);
  });
  bot.action(/^ch:(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    await acceptInvite(ctx, ctx.match[1]);
  });
  bot.action(/^cn:(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    const inv = await db.one('SELECT * FROM oyin_invites WHERE code = ?', ctx.match[1]);
    if (!inv || !(await friends.are(ctx.from.id, inv.user_id))) return;
    await db.run('DELETE FROM oyin_invites WHERE code = ?', inv.code);
    await send(inv.user_id, `<b>${esc(ctx.user.name)}</b> hozir oʻynay olmaydi.`);
  });

  bot.action('tjoin', async (ctx) => {
    await dropButtons(ctx);
    const t = await tour.join(ctx.from.id);
    await ctx.reply(
      t.live
        ? '✅ Siz turnirdasiz! Boʻsh raqib chiqishi bilan oʻyin boshlanadi, chiqmasa kompyuter 🤖 bilan oʻynaysiz.'
        : `✅ Yozildingiz! ${t.today ? 'Bugun' : 'Ertaga'} ${tour.START} da kutamiz. 15 daqiqa oldin eslataman.`,
      t.live ? tourButtons : undefined
    );
  });

  bot.action('tleave', async (ctx) => {
    await dropButtons(ctx);
    await tour.leave(ctx.from.id);
    await ctx.reply('Turnirda sizga yangi oʻyin berilmaydi. Qaytmoqchi boʻlsangiz:', joinButton);
  });

  bot.action('ttable', async (ctx) => {
    await ctx.reply(`📊 <b>Turnir jadvali</b>\n\n${tourTable(await tour.table(tour.currentDay()), ctx.from.id)}`, html());
  });

  bot.action(/^tbell:([01])$/, async (ctx) => {
    await dropButtons(ctx);
    const on = Number(ctx.match[1]);
    await db.setUser(ctx.from.id, { tour_notify: on });
    await ctx.reply(on ? '🔔 Har kuni turnirdan 15 daqiqa oldin eslataman.' : '🔕 Eslatma oʻchirildi.');
  });

  onMenu(MENU.FRIEND, (ctx) =>
    ctx.reply(
      "Do'stingiz bilan nima o'ynaysiz?",
      gameButtons('inv')
    )
  );

  onMenu(MENU.LOCAL, (ctx) => {
    const open = (kind) => Markup.button.webApp(GAME[kind], `${publicUrl}/app/?local=${kind}`);
    return ctx.reply(
      "Ikki kishi bitta telefonda navbatma-navbat o'ynaydi (vaqt va reytingsiz). O'yinni tanlang:",
      Markup.inlineKeyboard(pairs(Object.keys(GAME).filter((kind) => !KINDS[kind].hidden).map(open)))
    );
  });

  bot.action(new RegExp(`^inv:(${KIND})$`), async (ctx) => {
    const kind = ctx.match[1];
    const link = `https://t.me/${ctx.me}?start=g_${await lobby.invite(ctx.from.id, kind)}`;
    const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(`${GAME[kind]} o'ynaymizmi?`)}`;
    await ctx.reply(
      `Shu havolani do'stingizga yuboring (24 soat amal qiladi):\n${link}`,
      Markup.inlineKeyboard([Markup.button.url('📤 Yuborish', share)])
    );
  });

  const askRematch = (me, rival, gameId) =>
    send(rival, `🔁 <b>${esc(me.name)}</b> revansh soʻrayapti!`, Markup.inlineKeyboard([btn('✅ Qabul qilish', `rm:${gameId}`)]));
  bot.action(/^rm:(\w+)$/, async (ctx) => {
    const { state, rival } = await lobby.rematch(ctx.from.id, ctx.match[1]);
    if (state === 'playing') return sayPlaying(ctx);
    if (state === 'busy') return ctx.reply("Raqib hozir boshqa o'yinda.");
    if (state === 'expired') return ctx.reply("Bu raqib bilan revansh o'ynab bo'lmaydi.");
    if (state === 'offered') {
      if (rival) await askRematch(ctx.user, rival, ctx.match[1]);
      await ctx.reply('Revansh taklifi yuborildi. Raqib rozi boʻlsa, oʻyin boshlanadi.');
    }
  });

  // ---------- Reyting ----------

  onMenu(MENU.TOP, async (ctx) => {
    const { rows: top, mine } = await rewards.league(ctx.from.id);
    let text = `<b>🏆 Haftalik liga</b>\n${top.map((r) => `${MEDALS[r.place - 1] || `${r.place}.`} ${r.icon} ${esc(r.name)} - ${r.points}`).join('\n') || 'Bu hafta hali hech kim ochko olmadi. Birinchi boʻling!'}\n${mine && mine.place > 10 ? `...\n${mine.place}. Siz - ${mine.points}\n` : ''}\n`;
    for (const kind of Object.keys(GAME)) {
      const rows = await db.all(
        `SELECT name, ${kind} AS r FROM oyin_users u WHERE banned = 0
           AND EXISTS (SELECT 1 FROM oyin_games g WHERE g.kind = ? AND g.status = 'done' AND min(g.white, g.black) > 0 AND (g.white = u.id OR g.black = u.id))
         ORDER BY ${kind} DESC LIMIT 5`,
        kind
      );
      text += `<b>${GAME[kind]}</b>\n${rows.map((u, i) => `${i + 1}. ${esc(u.name)} - ${u.r}`).join('\n') || 'Hali oʻyinlar boʻlmagan.'}\n\n`;
    }
    await ctx.reply(text, html(Markup.inlineKeyboard([clubButton('🏆 Liga va sovrinlar', 'league')])));
  });

  // ---------- Tanishuv anketasi ----------

  // Hali o'ynalmagan o'yinlar (1200) ko'rsatilmaydi.
  const ratings = (u) =>
    Object.keys(GAME).filter((k) => u[k] !== 1200).map((k) => `${GAME[k].split(' ')[0]} ${u[k]}`).join(' · ') || '🎮 Reyting: 1200';

  const card = (u) =>
    `<b>${esc(u.name)}</b>${u.verified ? ' ✅' : ''}, ${u.age} yosh\n${GENDERS[u.gender]} · 📍 ${esc(u.city)}\n${ratings(u)}\n\n${esc(u.about)}`;

  const sendCard = (id, u, text, extra) =>
    u.photo
      ? bot.telegram.sendPhoto(id, u.photo, html({ caption: text, ...extra })).catch((e) => console.error('Anketa ketmadi:', e.message))
      : send(id, text, extra);

  const choices = (prefix, map) => Markup.inlineKeyboard(Object.entries(map).map(([k, v]) => btn(v, `${prefix}:${k}`)));

  const QUESTIONS = {
    age: (ctx) => ctx.reply("Yoshingiz nechada? (raqam bilan yozing)\n\nTanishuv bo'limi faqat 18 yoshdan kattalar uchun."),
    gender: (ctx) => ctx.reply('Jinsingiz:', choices('gender', GENDERS)),
    want: (ctx) => ctx.reply('Kimlar bilan tanishmoqchisiz?', choices('want', WANTS)),
    city: (ctx) => ctx.reply('Qaysi shahardansiz?'),
    about: (ctx) => ctx.reply("O'zingiz haqingizda qisqacha yozing (300 belgigacha):"),
    sub_age: (ctx) => ctx.reply(AGE_TEXT),
    age_only: (ctx) => ctx.reply(AGE_TEXT),
    receipt: (ctx) => ctx.reply('📷 Toʻlov cheki skrinshotini rasm qilib yuboring. Fikringizdan qaytsangiz, menyudan boshqa boʻlimni tanlang.'),
    avatar: (ctx) => ctx.reply('📷 Doskada koʻrinadigan rasmingizni yuboring:'),
    avatar_age: (ctx) => ctx.reply('Yoshingiz nechada? (raqam bilan yozing)\n\nRasm qoʻyish 18 yoshdan ochiq.'),
    photo: (ctx) => ctx.reply('Rasmingizni yuboring:', Markup.inlineKeyboard([btn("O'tkazib yuborish", 'nophoto')])),
  };

  async function ask(ctx, step, fields = {}) {
    await db.setUser(ctx.from.id, { ...fields, step });
    await QUESTIONS[step](ctx);
  }

  const minor = (u) => u.age && u.adult_from > Date.now();
  const tooYoung = (ctx) => ctx.reply("Tanishuv bo'limi 18 yoshdan ochiladi. Oʻyinlar esa siz uchun ochiq! ♟", menuOf(ctx.from.id));

  function startForm(ctx) {
    if (minor(ctx.user)) return tooYoung(ctx);
    return ask(ctx, 'age');
  }

  async function finishForm(ctx, photo) {
    await db.setUser(ctx.from.id, { photo, step: null, visible: 1 });
    await match.dropCheck(ctx.from.id);
    await ctx.reply('✅ Anketangiz tayyor! Endi boshqalarga koʻrinadi.', menuOf(ctx.from.id));
    await browse(ctx);
  }

  bot.action(/^gender:(m|f)$/, async (ctx) => {
    if (ctx.user.step !== 'gender') return;
    await dropButtons(ctx);
    await ask(ctx, 'want', { gender: ctx.match[1] });
  });

  bot.action(/^want:(m|f|any)$/, async (ctx) => {
    if (ctx.user.step !== 'want') return;
    await dropButtons(ctx);
    await ask(ctx, 'city', { want: ctx.match[1] });
  });

  bot.action('nophoto', async (ctx) => {
    if (ctx.user.step !== 'photo') return;
    await dropButtons(ctx);
    await finishForm(ctx, null);
  });

  // ---------- Tanishish ----------

  // Anketa to'liq va ko'rinadigan bo'lsa true, aks holda nima qilishni aytadi.
  async function canDate(ctx) {
    if (minor(ctx.user)) {
      await tooYoung(ctx);
      return false;
    }
    if (ctx.user.visible) return true;
    if (hasForm(ctx.user)) {
      await ctx.reply('Anketangiz yashirilgan.', Markup.inlineKeyboard([btn('👁 Koʻrsatish', 'show')]));
    } else {
      await ctx.reply("Avval qisqa anketa to'ldiramiz.");
      await startForm(ctx);
    }
    return false;
  }

  const likeButtons = (id) =>
    Markup.inlineKeyboard([
      [btn('❤️ Tanishish', `like:${id}`), btn('➡️ Keyingisi', `skip:${id}`)],
      [btn('🚫 Shikoyat', `rep:${id}`)],
    ]);

  async function browse(ctx) {
    const me = await db.getUser(ctx.from.id);
    const u = await db.nextProfile(me);
    if (!u) {
      return ctx.reply(
        "Hozircha yangi anketalar yo'q. Keyinroq qaytib ko'ring!",
        Markup.inlineKeyboard([btn("🔄 O'tkazilganlarni qayta ko'rish", 'again')])
      );
    }
    return sendCard(ctx.from.id, u, card(u), likeButtons(u.id));
  }

  // Natija: 'match' | 'liked' | 'repeat' | 'gone'
  async function like(me, id, sup = false) {
    const u = await db.getUser(id);
    if (!u || !u.visible || u.banned || (await db.blocked(me.id, id))) return 'gone';
    const before = await db.one('SELECT val FROM oyin_likes WHERE from_id = ? AND to_id = ?', me.id, id);
    if (before?.val === 1) return 'repeat';
    if (!(await subs.useLike(me.id))) return 'limit';
    await db.run('INSERT OR REPLACE INTO oyin_likes VALUES (?, ?, 1)', me.id, id);
    if (await db.one('SELECT 1 FROM oyin_likes WHERE from_id = ? AND to_id = ? AND val = 1', id, me.id)) {
      // Telegram profili hech kimga ko'rsatilmaydi: suhbat ilova ichida.
      const tell = (to, x) =>
        send(to, `🎉 Siz va <b>${esc(x.name)}</b> bir-biringizga yoqdingiz! Birinchi boʻlib yozing 👋`, Markup.inlineKeyboard([loveButton('💬 Suhbatni ochish', `?chat=${seal(x.id)}`)]));
      await tell(me.id, u);
      await tell(id, me);
      return 'match';
    }
    await sendCard(id, me, `${sup ? '⭐ <b>Super like!</b> Siz juda yoqib qoldingiz' : '💌 Siz bilan tanishmoqchi'}:\n\n${card(me)}`, likeButtons(me.id));
    return 'liked';
  }

  const LIKE_TEXT = {
    liked: '❤️ Yuborildi. Javob ijobiy boʻlsa, suhbat ochiladi.',
    repeat: 'Siz allaqachon taklif yuborgansiz, javobni kuting.',
    gone: 'Bu anketa endi mavjud emas.',
    limit: `🔒 ${subs.FREE_LIKES} ta bepul ❤️ tugadi. Obuna bilan ❤️ va xabarlar cheksiz: ${subs.PRICE}, ${subs.DAYS} kun.`,
  };
  const tellLike = (ctx, text) => text && ctx.reply(text, text === LIKE_TEXT.limit ? buyButton : undefined);

  onMenu(MENU.DATING, (ctx) =>
    ctx.reply(
      '💘 Tanishuv: anketalarni suring, yoqtiring va suhbatlashing (18+).',
      Markup.inlineKeyboard([[loveButton('💘 Tanishuvni ochish')], [btn('Botning oʻzida koʻrish', 'datebot')]])
    )
  );

  bot.action('datebot', async (ctx) => {
    if (await canDate(ctx)) await browse(ctx);
  });

  bot.action(/^like:(\d+)$/, async (ctx) => {
    if (!(await canDate(ctx))) return;
    await dropButtons(ctx);
    const result = await like(ctx.user, Number(ctx.match[1]));
    await tellLike(ctx, LIKE_TEXT[result]);
    if (result === 'limit') return;
    if (!live.partnerOf(ctx.from.id)) await browse(ctx);
  });

  bot.action(/^skip:(\d+)$/, async (ctx) => {
    if (!(await canDate(ctx))) return;
    await dropButtons(ctx);
    await db.run('INSERT OR IGNORE INTO oyin_likes VALUES (?, ?, -1)', ctx.from.id, Number(ctx.match[1]));
    if (!live.partnerOf(ctx.from.id)) await browse(ctx);
  });

  bot.action('again', async (ctx) => {
    if (!(await canDate(ctx))) return;
    await dropButtons(ctx);
    await db.run('DELETE FROM oyin_likes WHERE from_id = ? AND val = -1', ctx.from.id);
    await browse(ctx);
  });

  bot.action(/^fr:(\w+)$/, async (ctx) => {
    if (!(await canDate(ctx))) return;
    const rival = await lobby.rivalIn(ctx.match[1], ctx.from.id);
    if (!rival) return;
    const result = await like(ctx.user, rival.id);
    const text = result === 'gone' ? 'Raqibingiz tanishuv boʻlimida emas.' : LIKE_TEXT[result];
    await tellLike(ctx, text);
  });

  // ---------- Efir (jonli suhbat) ----------

  const again = Markup.inlineKeyboard([btn('📡 Yangi suhbatdosh', 'live')]);

  // Efirdan chiqaradi va suhbatdoshga xabar beradi. Efirda bo'lmagan bo'lsa null.
  async function quitLive(id) {
    stream.stop(id);
    const left = await live.leave(id);
    if (left?.partner) {
      await send(left.partner, 'Suhbat tugadi.', menuOf(left.partner));
      await send(left.partner, 'Yana kim bilandir gaplashasizmi?', again);
    }
    return left;
  }

  const writeHint = (u) => {
    if (subs.active(u)) return 'Matn, ovozli xabar yoki stiker yuboring';
    if (subs.msgsLeft(u)) return `${subs.msgsLeft(u)} ta xabar bepul, keyin obuna bilan (${subs.PRICE})`;
    return `Xabar yozish - obuna bilan (${subs.PRICE})`;
  };

  async function goLive(ctx) {
    if (!(await canDate(ctx))) return;
    const { state, partner } = await live.start(ctx.user);
    if (state === 'chatting') {
      await ctx.reply('Siz hozir suhbatdasiz. Yozavering 👇', liveMenu);
    } else if (state === 'waiting') {
      await ctx.reply(
        '📡 Siz efirdasiz! Mos suhbatdosh kirishi bilan ulayman (10 daqiqagacha).',
        Markup.inlineKeyboard([btn('✖️ Efirdan chiqish', 'livestop')])
      );
    } else {
      for (const [id, u] of [[ctx.from.id, partner], [partner.id, ctx.user]]) {
        await sendCard(
          id, u,
          `📡 <b>Suhbatdosh topildi!</b>\n\n${card(u)}\n\n${writeHint(id === partner.id ? partner : ctx.user)}, 💘 bilan esa oʻyinga chaqiring. ` +
            'Ikkalangiz ham ❤️ bossangiz, ilovada suhbat ochiladi. Telegram profilingiz koʻrinmaydi. Shikoyat qilinsa, soʻnggi xabarlar adminga boradi.',
          liveMenu
        );
      }
    }
  }

  onMenu(MENU.LIVE, async (ctx) => {
    if (!(await canDate(ctx))) return;
    if (live.partnerOf(ctx.from.id)) return goLive(ctx);
    await ctx.reply(
      '📡 <b>Efir</b>\n\n🔴 <b>Video efir</b> - oʻzingiz efir qilasiz yoki efirdagilarni birma-bir koʻrasiz, yoqmasa keyingisiga oʻtasiz.\n💬 <b>Yozishib tanishish</b> - bot sizni onlayn odam bilan ulaydi.',
      html(Markup.inlineKeyboard([[loveButton('🔴 Video efir', '?tab=live')], [btn('💬 Yozishib tanishish', 'live')]]))
    );
  });
  bot.action('live', goLive);

  bot.action('livestop', async (ctx) => {
    await dropButtons(ctx);
    // Eski tugma davom etayotgan suhbatni uzib qo'ymasin.
    if (live.partnerOf(ctx.from.id)) return;
    await live.leave(ctx.from.id);
    await ctx.reply('Efirdan chiqdingiz.', menuOf(ctx.from.id));
  });

  const onLive = (label, fn) =>
    bot.hears(label, (ctx) => {
      const partner = live.partnerOf(ctx.from.id);
      return partner ? fn(ctx, partner) : ctx.reply('Siz hozir suhbatda emassiz.', menuOf(ctx.from.id));
    });

  onLive(LIVE.LIKE, async (ctx, partner) => {
    await tellLike(ctx, LIKE_TEXT[await like(ctx.user, partner)]);
  });
  onLive(LIVE.GAME, (ctx) =>
    ctx.reply(
      '💘 Yutqazgan yutganning savoliga javob beradi. Nima oʻynaysiz?',
      gameButtons('duel')
    )
  );

  const NOT_LIVE = 'Bu taklif eskirgan.';

  bot.action(new RegExp(`^duel:(${KIND})$`), async (ctx) => {
    await dropButtons(ctx);
    const partner = live.partnerOf(ctx.from.id);
    if (!partner) return ctx.reply(NOT_LIVE);
    if (games.activeOf(ctx.from.id)) return sayPlaying(ctx);
    const kind = ctx.match[1];
    live.offer(ctx.from.id, kind);
    await send(
      partner,
      `💘 <b>${esc(ctx.user.name)}</b> sizni oʻyinga chaqiryapti: ${GAME[kind]}\nYutqazgan yutganning savoliga javob beradi!`,
      Markup.inlineKeyboard([btn('✅ Roziman', `duelyes:${kind}`), btn('Hozir emas', `duelno:${kind}`)])
    );
    await ctx.reply('Taklif yuborildi. Javobni kutib, suhbatni davom ettiravering.');
  });

  bot.action(new RegExp(`^duelyes:(${KIND})$`), async (ctx) => {
    if (games.activeOf(ctx.from.id)) return sayPlaying(ctx);
    await dropButtons(ctx);
    const partner = live.partnerOf(ctx.from.id);
    if (!live.takeOffer(ctx.from.id, ctx.match[1])) return ctx.reply(NOT_LIVE);
    live.touch(ctx.from.id);
    const result = await lobby.duel(ctx.from.id, partner, ctx.match[1]);
    if (result === 'playing') return sayPlaying(ctx);
    if (result === 'busy') return ctx.reply('Suhbatdoshingiz hozir boshqa oʻyinda.');
  });

  bot.action(new RegExp(`^duelno:(${KIND})$`), async (ctx) => {
    await dropButtons(ctx);
    const partner = live.partnerOf(ctx.from.id);
    if (live.takeOffer(ctx.from.id, ctx.match[1])) await send(partner, 'Suhbatdoshingiz hozir oʻynamoqchi emas. Suhbat davom etadi 🙂');
  });

  bot.action('qmore', async (ctx) => {
    if (!live.canAsk(ctx.from.id)) return dropButtons(ctx);
    const { text, buttons } = questionMenu();
    await ctx.editMessageText(text, buttons).catch(() => {});
  });

  bot.action(/^q:(\d+)$/, async (ctx) => {
    await dropButtons(ctx);
    const question = DUEL_QUESTIONS[ctx.match[1]];
    const partner = live.partnerOf(ctx.from.id);
    if (!question || !live.takeAsk(ctx.from.id)) return ctx.reply('Bu savol eskirgan.');
    live.note(ctx.from.id, `[savol] ${question}`);
    live.allowAnswer(partner);
    await send(partner, `❓ <b>${esc(ctx.user.name)} soʻrayapti:</b>\n\n${question}\n\nJavobingizni yozing yoki ovozli yuboring 👇`, liveMenu);
    await ctx.reply(`Savolingiz yuborildi: ${question}`);
  });

  onLive(LIVE.NEXT, async (ctx) => {
    await quitLive(ctx.from.id);
    await ctx.reply('Suhbat tugadi, keyingisini qidiramiz.', menuOf(ctx.from.id));
    await goLive(ctx);
  });
  onLive(LIVE.STOP, async (ctx) => {
    await quitLive(ctx.from.id);
    await ctx.reply('Suhbat tugadi.', menuOf(ctx.from.id));
  });
  onLive(LIVE.REPORT, async (ctx, partner) => {
    const log = live.logOf(ctx.from.id);
    await quitLive(ctx.from.id);
    await report(ctx, partner, `Efir\n${log.slice(-600)}`);
    await ctx.reply(REPORTED, menuOf(ctx.from.id));
  });

  async function closeStale() {
    for (const id of live.stale()) {
      const left = await quitLive(id);
      if (!left) continue;
      await send(id, left.partner ? 'Suhbat uzoq jim qolgani uchun tugatildi.' : '😕 Hozircha efirda mos odam yoʻq.', menuOf(id));
      if (!left.partner) await send(id, 'Birozdan soʻng yana urinib koʻring:', again);
    }
  }

  // ---------- Shikoyat ----------

  async function report(ctx, id, note) {
    if (live.partnerOf(ctx.from.id) === id) await quitLive(ctx.from.id);
    if (await db.one('SELECT 1 FROM oyin_blocks WHERE from_id = ? AND to_id = ?', ctx.from.id, id)) return;
    await db.block(ctx.from.id, id);
    await db.run(
      'INSERT INTO oyin_reports (from_id, to_id, note, created_at) VALUES (?, ?, ?, ?)',
      ctx.from.id, id, note, Date.now()
    );
    const u = await db.getUser(id);
    const n = await db.one('SELECT COUNT(*) AS n FROM oyin_reports WHERE to_id = ?', id);
    const text = `🚨 Shikoyat (jami ${n.n} ta)\nKimga: ${adminLink(u)} (<code>${id}</code>)\nKimdan: ${adminLink(ctx.user)}\n${esc(note)}\n\n${esc(u.about || '')}`;
    for (const admin of adminIds) {
      await sendCard(admin, { ...u, photo: u.photo || u.avatar }, text.slice(0, u.photo || u.avatar ? 1000 : 3000), Markup.inlineKeyboard([btn('⛔️ Bloklash', `ban:${id}`)]));
    }
  }

  const REPORTED = "Shikoyat qabul qilindi. Bu odam sizga boshqa ko'rinmaydi va raqib bo'lib tushmaydi.";

  bot.action(/^rep:(\d+)$/, async (ctx) => {
    await dropButtons(ctx);
    await report(ctx, Number(ctx.match[1]), 'Anketa');
    await ctx.reply(REPORTED, menuOf(ctx.from.id));
  });

  bot.action(/^gr:(\w+)$/, async (ctx) => {
    const rival = await lobby.rivalIn(ctx.match[1], ctx.from.id);
    if (!rival) return;
    await dropButtons(ctx);
    const chat = (games.get(ctx.match[1])?.chat || []).map((m) => `${m.from}: ${m.text}`).join('\n');
    await report(ctx, rival.id, `Oʻyin ${ctx.match[1]}\n${chat.slice(-600)}`);
    await ctx.reply(REPORTED, menuOf(ctx.from.id));
  });

  // Tanishuv ilovasi (src/love.js) uchun bot amallari.
  const asCtx = (me) => ({ from: { id: me.id }, user: me, reply: (text, extra) => send(me.id, text, extra) });
  const social = {
    like, payCard, quitLive, befriend, askRematch, checkers: adminIds.length, friendsNow, callToGame, callToTable, link: botLink,
    report: (me, id, note) => report(asCtx(me), id, note),
    goLive: (me) => goLive(asCtx(me)),
    notifyMessage: (me, id, sealed, kind) =>
      send(id, kind === 'game' ? `🎲 <b>${esc(me.name)}</b> sizni oʻyinga chaqiryapti!` : kind === 'voice' ? `🎤 <b>${esc(me.name)}</b> sizga ovozli xabar yubordi.` : `💬 <b>${esc(me.name)}</b> sizga yozdi.`,
        Markup.inlineKeyboard([loveButton('Ochish', `?chat=${sealed}`)])),
    // Ilovadan kelgan chek: Telegramga yuklab file_id olinadi va adminlarga ko'rsatiladi.
    submitReceipt: async (me, buffer, { pdf, uniqueId, gift, peerId }) => {
      const m = pdf
        ? await bot.telegram.sendDocument(me.id, { source: buffer, filename: 'chek.pdf' }, { disable_notification: true, caption: 'Yuborgan chekingiz' })
        : await bot.telegram.sendPhoto(me.id, { source: buffer }, { disable_notification: true, caption: 'Yuborgan chekingiz' });
      const fileId = pdf ? m.document.file_id : m.photo.at(-1).file_id;
      const r = await subs.addReceipt(me.id, { fileId, uniqueId, kind: pdf ? 'document' : 'photo', gift, peerId });
      if (me.step === 'receipt') await db.setUser(me.id, { step: null });
      await showReceipt(r, adminIds);
    },
    // Selfi adminga anketadagi rasmlar bilan birga boradi, boshqa hech kimga ko'rsatilmaydi.
    submitSelfie: async (me, buffer) => {
      const check = await match.submitCheck(me.id, await social.savePhoto(me.id, buffer));
      if (check) await showCheck(check, adminIds);
    },
    notifyLive: (me, id, sealed) =>
      send(id, `🔴 <b>${esc(me.name)}</b> hozir jonli efirda!`, Markup.inlineKeyboard([loveButton('👀 Efirga kirish', `?tab=live&watch=${sealed}`)])),
    reportStream: async (me, id, shot, stopped, title = '🔴 Jonli efirdan kadr') => {
      const caption = `${title} (<code>${id}</code>)${stopped ? '\n⏹ 3 ta shikoyat: efir oʻchirildi, 24 soat efir qila olmaydi.' : ''}`;
      for (const admin of adminIds) {
        if (shot) await bot.telegram.sendPhoto(admin, { source: shot }, html({ caption })).catch((e) => console.error('Kadr ketmadi:', e.message));
        else await send(admin, caption);
      }
      await report(asCtx(me), id, title);
    },
    cardUrl: (name) => `${publicUrl}/app/card/${name}.jpg`,
    // Rasm va tugmali tayyor xabar. Telegram bermasa null: ilova oddiy havola yuboradi.
    prepareCard: async (id, photo, link) => {
      const res = await bot.telegram.callApi('savePreparedInlineMessage', {
        user_id: id, allow_user_chats: true, allow_group_chats: true,
        result: { type: 'photo', id: '1', photo_url: photo, thumbnail_url: photo, photo_width: 1080, photo_height: 1080, caption: 'Meni yenga olasanmi? 😏', reply_markup: { inline_keyboard: [[{ text: '⚔️ Qabul qilaman', url: link }]] } },
      }).catch((e) => console.error('Tayyor xabar chiqmadi:', e.message));
      return res?.id || null;
    },
    saveVoice: async (id, buffer) => {
      const m = await bot.telegram.sendDocument(id, { source: buffer, filename: 'ovoz.wav' }, { disable_notification: true, disable_content_type_detection: true });
      await bot.telegram.deleteMessage(id, m.message_id).catch(() => {});
      return (m.document || m.audio || m.voice).file_id;
    },
    showVoices: async (files) => {
      for (const id of adminIds) for (const f of files) await bot.telegram.sendDocument(id, f, { caption: '🚨 Shikoyatdagi ovozli xabar' }).catch((e) => console.error('Ovoz ketmadi:', e.message));
    },
    // Rasm Telegramda saqlanadi: o'zining suhbatiga yuborib, file_id olinadi va xabar o'chiriladi.
    savePhoto: async (id, buffer) => {
      const m = await bot.telegram.sendPhoto(id, { source: buffer }, { disable_notification: true });
      await bot.telegram.deleteMessage(id, m.message_id).catch(() => {});
      return m.photo.at(-1).file_id;
    },
  };

  async function showCheck(c, ids) {
    const u = await db.getUser(c.user_id);
    const caption = `🪪 <b>Tasdiqlash №${c.id}</b>\n${adminLink(u)} (<code>${u.id}</code>), ${GENDERS[u.gender]}, ${u.age} yosh\nSoʻralgan holat: ${c.pose}\n\nShu selfi yuqoridagi anketa rasmidagi odammi va holat toʻgʻrimi?`;
    for (const id of ids) {
      const fail = (e) => console.error(`Selfi ketmadi (${id}):`, e.message);
      await bot.telegram.sendPhoto(id, u.photo, { caption: 'Anketadagi rasm' }).catch(fail);
      await bot.telegram.sendPhoto(id, c.file_id, html({ caption, ...Markup.inlineKeyboard([btn('✅ Tasdiqlash', `vok:${c.id}`), btn('❌ Rad etish', `vno:${c.id}`)]) })).catch(fail);
    }
  }
  bot.action(/^v(ok|no):(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    await dropButtons(ctx);
    const ok = ctx.match[1] === 'ok';
    const c = await match.decideCheck(Number(ctx.match[2]), ok);
    if (!c) return ctx.reply('Bu soʻrov koʻrib chiqilgan yoki odam rasmini almashtirgan.');
    await send(c.user_id, ok
      ? '✅ Tasdiqlandingiz! Anketangizda endi «haqiqiy odam» belgisi turadi.'
      : '❌ Selfi tasdiqlanmadi. Yuzingiz aniq koʻrinsin, soʻralgan holatda va anketadagi rasm oʻzingizniki boʻlsin. 10 daqiqadan keyin qayta yuborsangiz boʻladi.',
    Markup.inlineKeyboard([loveButton('💘 Profilni ochish', '?tab=profile')]));
    love.events.emit('check', c.user_id);
    return ctx.reply(`Tasdiqlash №${c.id}: ${ok ? 'belgi berildi' : 'rad etildi'}.`);
  });
  bot.hears('/id', (ctx) => ctx.reply(`Telegram ID raqamingiz: ${ctx.from.id}`));
  bot.hears('/efir', async (ctx) => {
    if (isAdmin(ctx.from.id)) await ctx.reply(await stream.check());
  });
  async function showChecks(ctx) {
    if (!isAdmin(ctx.from.id)) return;
    const list = await match.pendingChecks();
    if (!list.length) return ctx.reply('Kutayotgan tasdiqlash yoʻq.');
    for (const c of list) await showCheck(c, [ctx.from.id]);
  }
  bot.hears('/tasdiqlar', showChecks);

  async function setBan(ctx, id, banned) {
    if (!isAdmin(ctx.from.id)) return;
    if (banned && isAdmin(id)) return ctx.reply('Adminni bloklab boʻlmaydi.');
    await db.setUser(id, { banned: banned ? 1 : 0 });
    if (banned) {
      await lobby.cancel(id);
      await quitLive(id);
      await party.leave(id);
      const g = games.activeOf(id);
      if (g) await games.resign(g, games.colorOf(g, id));
    }
    await ctx.reply(`${id}: ${banned ? 'bloklandi' : 'blokdan chiqarildi'}.`);
  }

  bot.action(/^ban:(\d+)$/, (ctx) => setBan(ctx, Number(ctx.match[1]), true));
  bot.hears(/^\/(ban|unban) (\d+)$/, (ctx) => setBan(ctx, Number(ctx.match[2]), ctx.match[1] === 'ban'));

  const adminTools = admin.setup(bot, { Markup, btn, esc, html, day, isAdmin, onMenu, adminLink, setBan, giveSub, showReceipts, showChecks, adminIds });

  // ---------- Doskadagi rasm ----------

  bot.action('avatar', async (ctx) => {
    const u = ctx.user;
    await ctx.reply(
      '🖼 Oʻyin paytida ismingiz yonida nima koʻrinsin?\n\nRasm faqat ikkala oʻyinchi ham 18+ boʻlsa koʻrinadi, aks holda figura chiqadi.',
      Markup.inlineKeyboard([
        [btn('👦 Odamcha', 'fig:m'), btn('👧 Qizcha', 'fig:f')],
        [btn('📷 Rasm qoʻyish', 'avset')],
        ...(u.avatar ? [[btn('🗑 Rasmni olib tashlash', 'avdel')]] : []),
      ])
    );
  });

  bot.action(/^fig:(m|f)$/, async (ctx) => {
    await dropButtons(ctx);
    await db.setUser(ctx.from.id, { figure: ctx.match[1] });
    await ctx.reply(`✅ Tanlandi: ${ctx.match[1] === 'f' ? '👧 Qizcha' : '👦 Odamcha'}.${ctx.user.avatar ? ' Hozircha rasmingiz koʻrinadi, figura uchun rasmni olib tashlang.' : ''}`);
  });

  bot.action('avset', async (ctx) => {
    await dropButtons(ctx);
    if (minor(ctx.user)) return ctx.reply('Rasm qoʻyish 18 yoshdan ochiladi. Hozircha 👦 yoki 👧 figurani tanlang.');
    return ask(ctx, db.isAdult(ctx.user) ? 'avatar' : 'avatar_age');
  });

  bot.action('avdel', async (ctx) => {
    await dropButtons(ctx);
    await db.setUser(ctx.from.id, { avatar: null });
    await ctx.reply('Rasm olib tashlandi.');
  });

  // ---------- Profil ----------

  onMenu(MENU.PROFILE, async (ctx) => {
    const u = ctx.user;
    const crowns = await tour.crowns(u.id);
    const sub = subs.active(u) ? `💬 Obuna: ${day(u.sub_until)} gacha` : `💬 Obuna yoʻq. Bepul qoldi: ❤️ ${subs.likesLeft(u)} ta, xabar ${subs.msgsLeft(u)} ta`;
    const buy = [btn(subs.active(u) ? '💬 Obunani uzaytirish' : `💬 Obuna - ${subs.PRICE}`, 'buy')];
    const lvl = rewards.level(u.xp);
    const got = (await rewards.badges(u)).filter((b) => b.got).map((b) => b.icon).join(' ');
    const stats = `${lvl.icon} ${lvl.name} · ${u.coins} 🪙${got ? ` · ${got}` : ''}\n${sub}\n${crowns ? `👑 Kun chempioni: ${crowns} marta\n` : ''}🏆 ${u.wins} gʻalaba · ${u.losses} magʻlubiyat · ${u.draws} durang`;
    if (!hasForm(u)) {
      return ctx.reply(
        `<b>${esc(u.name)}</b>\n${ratings(u)}\n${stats}`,
        html(Markup.inlineKeyboard([buy, [btn('🖼 Doskadagi rasm', 'avatar')], [btn("📝 Tanishuv anketasini to'ldirish", 'edit')]]))
      );
    }
    return sendCard(
      u.id, u, `${card(u)}\n\n${stats}\n${u.visible ? '👁 Anketa koʻrinadi' : '🙈 Anketa yashirilgan'}`,
      Markup.inlineKeyboard([
        [btn("✏️ O'zgartirish", 'edit'), u.visible ? btn('🙈 Yashirish', 'hide') : btn('👁 Koʻrsatish', 'show')],
        buy,
        [btn('🖼 Doskadagi rasm', 'avatar')],
        [btn("🗑 Anketani o'chirish", 'wipe')],
      ])
    );
  });

  bot.action('edit', async (ctx) => {
    await quitLive(ctx.from.id);
    await startForm(ctx);
  });

  bot.action('hide', async (ctx) => {
    await quitLive(ctx.from.id);
    await db.setUser(ctx.from.id, { visible: 0 });
    await dropButtons(ctx);
    await ctx.reply('Anketangiz yashirildi.');
  });

  bot.action('show', async (ctx) => {
    if (minor(ctx.user)) return tooYoung(ctx);
    if (!hasForm(ctx.user)) return startForm(ctx);
    await db.setUser(ctx.from.id, { visible: 1 });
    await dropButtons(ctx);
    await ctx.reply('Anketangiz yana koʻrinadi.');
  });

  bot.action('wipe', (ctx) =>
    ctx.reply(
      "Anketa, rasm va barcha ❤️ lar o'chiriladi. O'yin reytingi qoladi. Davom etaymi?",
      Markup.inlineKeyboard([btn("Ha, o'chirish", 'wipeyes'), btn("Yo'q", 'wipeno')])
    )
  );
  bot.action('wipeno', dropButtons);
  bot.action('wipeyes', async (ctx) => {
    const id = ctx.from.id;
    await quitLive(id);
    // Voyaga yetmaganlik belgisi saqlanadi, aks holda cheklovni chetlab o'tish mumkin bo'lardi.
    const keep = minor(ctx.user) ? {} : { age: null, adult_from: null };
    await db.setUser(id, { ...keep, gender: null, want: null, city: null, about: null, goal: null, interests: null, quiz: null, verified: 0, photo: null, avatar: null, visible: 0, step: null });
    await db.run('DELETE FROM oyin_likes WHERE from_id = ? OR to_id = ?', id, id);
    await db.run('DELETE FROM oyin_messages WHERE a = ? OR b = ?', id, id);
    await match.wipe(id);
    await dropButtons(ctx);
    await ctx.reply("Anketangiz o'chirildi.", menuOf(ctx.from.id));
  });

  // ---------- Anketa javoblari ----------

  // Efirdagi suhbat: xabarni suhbatdoshga yetkazadi.
  bot.on('message', async (ctx, next) => {
    const { text, voice, sticker } = ctx.message;
    const partner = live.partnerOf(ctx.from.id);
    if (!partner || ctx.user.step || text?.startsWith('/')) return next();
    if (!text && !voice && !sticker) {
      return ctx.reply('Efirda faqat matn, ovozli xabar va stiker yuboriladi.');
    }
    // Obunachining javob huquqi sarflanmaydi; obunasizda avval o'yin javobi, keyin bepul xabar.
    const answer = !subs.active(ctx.user) && live.takeAnswer(ctx.from.id);
    if (!answer && !(await subs.useMsg(ctx.from.id))) return paywall(ctx);
    live.note(ctx.from.id, text || (voice ? '[ovozli xabar]' : '[stiker]'));
    try {
      // Matn ism bilan boradi - bot xabariga o'xshatib yozib bo'lmaydi.
      if (text) await bot.telegram.sendMessage(partner, `<b>${esc(ctx.user.name)}:</b> ${esc(text.slice(0, 3500))}`, html({ link_preview_options: { is_disabled: true } }));
      else await bot.telegram.copyMessage(partner, ctx.chat.id, ctx.message.message_id);
    } catch (e) {
      if (e.response?.error_code !== 403) {
        console.error('Efir xabari ketmadi:', e.message);
        if (!answer && !subs.active(ctx.user)) await subs.refundMsg(ctx.from.id);
        return ctx.reply('Xabar yetib bormadi, qayta yuboring.');
      }
      await quitLive(ctx.from.id);
      return ctx.reply('Suhbatdosh botdan chiqib ketgan. Suhbat tugadi.', menuOf(ctx.from.id));
    }
  });

  bot.on('photo', async (ctx) => {
    if (ctx.user.step === 'receipt') return takeReceipt(ctx, ctx.message.photo.at(-1), 'photo');
    if (ctx.user.step === 'avatar') {
      // Doskada kichik chiqadi - katta nusxasi shart emas.
      const size = ctx.message.photo.find((p) => p.width >= 200) || ctx.message.photo.at(-1);
      await db.setUser(ctx.from.id, { avatar: size.file_id, step: null });
      await ctx.reply('✅ Rasm qoʻyildi! Keyingi oʻyindan boshlab doskada koʻrinadi.', menuOf(ctx.from.id));
    }
    if (ctx.user.step === 'photo') await finishForm(ctx, ctx.message.photo.at(-1).file_id);
  });

  bot.on('document', async (ctx) => {
    if (ctx.user.step !== 'receipt') return;
    const doc = ctx.message.document;
    if (!/^image\/|^application\/pdf$/.test(doc.mime_type || '')) return ctx.reply('Chekni rasm yoki PDF qilib yuboring.');
    await takeReceipt(ctx, doc, 'document');
  });

  bot.on('text', async (ctx) => {
    const text = ctx.message.text.trim();
    const step = ctx.user.step;
    if (step === 'adm_card' && isAdmin(ctx.from.id) && !text.startsWith('/')) return adminTools.saveCard(ctx, text);
    if (step && text.startsWith('/')) return ctx.reply('Savolga javob yozing yoki menyudan tanlang.', menuOf(ctx.from.id));
    if (['age', 'avatar_age', 'sub_age', 'age_only'].includes(step)) {
      const age = /^\d{1,2}$/.test(text) ? Number(text) : 0;
      if (age < 7) return ctx.reply('Yoshingizni raqam bilan yozing, masalan: 25');
      if (age < 18) {
        const from = new Date();
        from.setFullYear(from.getFullYear() + 18 - age);
        await db.setUser(ctx.from.id, { age, adult_from: from.getTime(), visible: 0, step: null });
        await games.refresh(ctx.from.id);
        if (step === 'sub_age' || step === 'age_only') return ctx.reply('Erkin yozishish 18 yoshdan ochiladi. Oʻyinda tayyor iboralardan foydalanishingiz mumkin.', menuOf(ctx.from.id));
        if (step === 'avatar_age') return ctx.reply('Rasm qoʻyish 18 yoshdan ochiladi. Profilda 👦 yoki 👧 figurani tanlashingiz mumkin.', menuOf(ctx.from.id));
        return tooYoung(ctx);
      }
      await db.setUser(ctx.from.id, { age, adult_from: Date.now(), step: null });
      await games.refresh(ctx.from.id);
      if (step === 'age_only') return ctx.reply('✅ Rahmat! Ikkala oʻyinchi ham yoshini kiritgan boʻlsa, doskada yozish ochiladi.');
      if (step === 'sub_age') return offerSub(ctx.from.id);
      return ask(ctx, step === 'age' ? 'gender' : 'avatar');
    }
    if (step === 'city') return ask(ctx, 'about', { city: text.slice(0, 40) });
    if (step === 'about') return ask(ctx, 'photo', { about: text.slice(0, 300) });
    if (step) return QUESTIONS[step](ctx);
    return ctx.reply('Menyudan tanlang 👇', menuOf(ctx.from.id));
  });

  return { adminCommands: adminTools.commands, bot, closeStale, tourSay, leagueSay, writeHelp, social };
}

module.exports = { createBot };
