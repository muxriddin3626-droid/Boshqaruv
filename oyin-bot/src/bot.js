const { Telegraf, Markup } = require('telegraf');
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const swap = require('./swap');
const away = require('./away');
const live = require('./live');
const tour = require('./tour');
const subs = require('./subs');
const love = require('./love');
const rewards = require('./rewards');
const party = require('./party');
const call = require('./call');
const region = require('./region');
const girls = require('./girls');
const drafts = require('./drafts');
const why = require('./why');
const { limiter } = require('./guard');
const friends = require('./friends');
const daily = require('./daily');
const match = require('./match');
const stream = require('./stream');
const puzzle = require('./puzzle');
const savol = require('./savol');
const manba = require('./manba');
const koruvchi = require('./koruvchi');
const kunlik = require('./kunlik');
const robot = require('./robot');
const ustoz = require('./ustoz');
const viloyat = require('./viloyat');
const admin = require('./admin');

require('./net').patch();
const look = require('./look');
look.patch();
const gone = require('./gone');
const gather = require('./gather');
const next = require('./next');
const { cut, properName } = require('./text');
const aloqa = require('./aloqa');
gone.patch();
const { quote, folded } = look;
const group = require('./group');
const { KINDS } = require('./rules');
const GIFTS = require('./gifts');
const { seal, unseal } = require('./secret');
const yakka = require('./yakka');
const katalog = require('./katalog');
const juftlik = require('./juftlik');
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
const sideText = (kind, c) => (KINDS[kind].hidden ? '' : `🎨 Siz: ${({ four: FOUR_SIDES, gomoku: XO_SIDES }[kind] || SIDES)[c]}\n`);
const MENU = {
  HUMAN: '👥 Odam bilan oʻynash',
  WATCH: '👀 Jonli oʻyinlarni koʻrish',
  KUNLIK: '📨 Kunlik oʻyin',
  USTOZ: '🏅 Ustozlar yoʻli',
  JANG: '🗺 Viloyatlar jangi',
  GAMES: '🎮 Rasmli menyu: hamma oʻyinlar',
  COUPLE: '🏡 Bizning uyimiz',
  SOLO: '🌸 Bir kishilik oʻyinlar',
  PARTY: '🎉 Davra oʻyinlari',
  PUZZLE: '♟ Kunlik jumboq',
  TOUR: '👑 Kechki turnir',
  GIFT: '🎁 Sandiq va sovgʻa',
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
  yutuq: 'raqibda yurish qolmadi', vaqt: 'vaqt tugadi', taslim: 'taslim boʻlish', ketdi: 'oʻyindan chiqib ketish',
  kelishuv: 'kelishuv', kelmadi: 'raqib vaqtida kirmadi',
};
const LEVELS = { easy: '🤖 Oson', medium: '🤖 Oʻrta', hard: '🤖 Kuchli' };
const GENDERS = { m: 'Yigit', f: 'Qiz' };
const AGE_TEXT = `🎂 <b>Yoshingiz nechada?</b>\nRaqam bilan yozing, masalan: 21\n\n${quote('Bir marta soʻraladi.')}`;
const WANTS = { m: 'Yigitlar', f: 'Qizlar', any: 'Farqi yoʻq' };

// Anketa oxirigacha to'ldirilganmi ("o'zim haqimda" bo'sh qolishi mumkin).
const hasForm = (u) => Boolean(u.gender && u.want && u.city && u.about !== null);
const MEDALS = ['🥇', '🥈', '🥉'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const btn = Markup.button.callback;
const gameButtons = (prefix) =>
  Markup.inlineKeyboard(pairs(katalog.topFirst(Object.keys(GAME)).map((kind) => btn(GAME[kind], `${prefix}:${kind}`))));
const html = (extra = {}) => ({ parse_mode: 'HTML', ...extra });

// Davra o'yinining menyudagi nomi. Oddiy durak ham bor, shuning uchun davradagisi alohida yoziladi.
const partyLabel = (kind) => (kind === 'durak' ? '🃏 Durak, 3-4 kishi' : `${party.KINDS[kind].icon} ${party.KINDS[kind].name}`);
// Hamma o'yin menyuda, turlarga ajratilgan (src/katalog.js). Sarlavha bosilsa, shu tur rasmlari chiqadi.
const headOf = ({ title }) => `${title} 👇`;
const labelOf = (id) => (id.startsWith('p:') ? partyLabel(id.slice(2)) : GAME[id]);
const groupOf = (key) => [katalog.TOP, ...katalog.LIST].find((x) => x.key === key);
const onTop = new Set(katalog.TOP.games.map((g) => g.id));
const topRows = pairs(katalog.TOP.games.map((g) => labelOf(g.id)));
const menuRows = [
  ...topRows,
  [MENU.GAMES],
  [MENU.HUMAN],
  [MENU.KUNLIK, MENU.USTOZ],
  [MENU.JANG, MENU.GIFT],
  [MENU.WATCH],
  [MENU.SOLO, MENU.COUPLE],
  ...katalog.GROUPS.flatMap(([key, , , rows]) => [[headOf(groupOf(key))], ...pairs(rows.flat().filter((id) => !onTop.has(id)).map(labelOf))]), // tepadagilar ikki marta yozilmaydi
  [MENU.PARTY, MENU.PUZZLE],
  [MENU.TOUR, MENU.QUESTS],
  [MENU.FRIENDS],
  [MENU.FRIEND, MENU.LOCAL],
  [MENU.DATING, MENU.LIVE],
  [MENU.PROFILE, MENU.TOP],
];
const menu = Markup.keyboard(menuRows).resize();
const MENU_VERSION = 15; // menyu o'zgarsa oshiriladi, eski foydalanuvchilarga yangisi bir marta yuboriladi
const adminMenu = Markup.keyboard([...topRows, [admin.LABEL], ...menuRows.slice(topRows.length)]).resize();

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

  const { picture, cheer } = look.setup(bot, { publicUrl, send, html });

  const boardButton = (g) =>
    Markup.inlineKeyboard([Markup.button.webApp(`${GAME[g.kind]}: doskani ochish`, `${publicUrl}/app/?game=${g.id}`)]);

  const gamesButton = (text, tur = '') => Markup.button.webApp(text, `${publicUrl}/app/oyinlar${tur && `?tur=${tur}`}`);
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
        `<b>${head}</b>\n\n<b>${GAME[g.kind]}</b>\n` +
          `${quote(`🆚 Raqib: <b>${esc(rival.name)}</b>${g.robot ? ' (kompyuter raqib, reytingga taʼsir qilmaydi)' : ` (reyting ${rival[g.kind]})`}\n${sideText(g.kind, c)}⏱ Har biringizga ${g.clock.w / 60000} daqiqa`)}\n\n` +
          `Vaqt ${g.robot ? 'siz' : 'ikkalangiz ham'} doskani ochganda boshlanadi. ${g.tour ? '1,5' : '5'} daqiqa ichida oching 👇`,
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
    send(g.players[c], '⏳ <b>Sizning navbatingiz!</b>\nVaqtingiz ketmoqda.', boardButton(g));
  });

  const nextButton = (kind) => {
    const n = next.after(kind);
    return Markup.button.webApp(`▶️ Keyingi oʻyin: ${n.icon} ${n.name}`, `${publicUrl}/app/party?new=1&kind=${n.kind}`);
  };
  games.events.on('end', async (g) => {
    if (g.tour) return tourEnd(g);
    for (const c of ['w', 'b']) {
      if (g.status === 'cancelled') {
        await send(g.players[c], `🚫 <b>Oʻyin bekor qilindi</b>\n${quote(`Sabab: ${g.robot && g.reason === 'kelmadi' ? 'doska ochilmadi' : REASONS[g.reason]}. Reyting oʻzgarmadi.`)}`, live.partnerOf(g.players[c]) ? liveMenu : menuOf(g.players[c]));
        continue;
      }
      const rival = g.users[c === 'w' ? 'b' : 'w'];
      const head = !g.winner ? '🤝 Durang' : g.winner === c ? '🏆 Siz yutdingiz!' : '😔 Siz yutqazdingiz';
      const say = g.winner === c ? cheer : send;
      const facts = `${GAME[g.kind]}\n🆚 Raqib: <b>${esc(rival.name)}</b>`;
      if (g.robot) {
        await say(
          g.players[c],
          `<b>${head}</b> (${REASONS[g.reason]})\n\n${quote(`${facts}${rewards.text(g.reward?.[c])}`)}${g.step ? `\n\n<b>${ustoz.text(g.step)}</b>` : ''}${daily.text(g.quests?.[g.players[c]])}`,
          robot.stepOf(rival.id) ? Markup.inlineKeyboard([[clubButton(g.step?.last ? '🏆 Yoʻlni koʻrish' : g.winner === c ? '🏅 Keyingi ustoz' : '🏅 Ustozlar yoʻli', 'yol')], [btn('🔁 Yana oʻynash', `rm:${g.id}`)]]) : Markup.inlineKeyboard([[btn('🔁 Yana oʻynash', `rm:${g.id}`), btn('🔎 Odam qidirish', `find:${g.kind}`)], [nextButton(g.kind)]])
        );
        continue;
      }
      const d = g.delta?.[c] ?? 0;
      const known = await friends.are(g.players.w, g.players.b);
      await say(
        g.players[c],
        `<b>${head}</b> (${REASONS[g.reason]})\n\n${quote(`${facts}\n📈 Reyting: <b>${d >= 0 ? '+' : ''}${d}</b>${rewards.text(g.reward?.[c])}`)}${daily.text(g.quests?.[g.players[c]])}${known ? '' : `\n\n🤝 <b>${esc(rival.name)}</b> bilan ertaga ham oʻynaysizmi? Rozi boʻlsa, doʻstlaringizga qoʻshiladi.`}`,
        Markup.inlineKeyboard([
          [btn('🔁 Revansh', `rm:${g.id}`), btn('💬 Tanishish', `fr:${g.id}`)],
          ...(known ? [] : [[btn('🤝 Ha, doʻst boʻlamiz', `fa:${g.id}`)]]),
          [nextButton(g.kind)],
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
  const partyKinds = () => Markup.inlineKeyboard(pairs(katalog.topFirst(Object.keys(party.KINDS).map((k) => `p:${k}`)).map((id) => btn(partyLabel(id.slice(2)), `pk:${id.slice(2)}`))));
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
      return ctx.reply(`🔞 <b>Begonalar bilan bu oʻyin 18 yoshdan ochiq</b>\n${quote('Bu oʻyinda erkin yozish yoki chizish mumkin, shuning uchun.')}\n\nDoʻstlaringiz bilan bemalol oʻynang: «👫 Doʻstlar» tugmasini bosing.`,
        html(ctx.user.age ? {} : Markup.inlineKeyboard([btn('🎂 Yoshimni kiritish', 'agecheck')])));
    }
    if (state === 'gone') return ctx.reply('Bu stol toʻlgan yoki yopilgan. Yangisini oching:', partyKinds());
    if (t.status === 'active') return state === 'ok' ? undefined : ctx.reply(`🎮 Sizda boshlangan stol bor:\n<b>${t.rules.icon} ${t.rules.name}</b>`, html(Markup.inlineKeyboard([partyButton(t, '▶️ Davom ettirish')])));
    const share = `https://t.me/share/url?url=${encodeURIComponent(partyLink(t.id))}&text=${encodeURIComponent(`${t.rules.icon} ${t.rules.name} oʻynaymizmi? Stolda joy bor!`)}`;
    return ctx.reply(
      `<b>${t.rules.icon} ${t.rules.name}, ${t.size} kishilik</b>\n👥 Hozir stolda ${t.seats.length} kishi\n\n` +
        (t.open ? quote('Odamlar yigʻilmoqda, onlayn odamlarga ham yozaman. 10 soniyada toʻlmasa, boʻsh joylarga kompyuter 🤖 oʻtiradi.') : `Doʻstlaringizga shu havolani yuboring:\n${partyLink(t.id)}\n\n${quote('Hamma yigʻilsa, oʻyin oʻzi boshlanadi.')}`),
      html({ ...Markup.inlineKeyboard([[partyButton(t)], [Markup.button.url('📤 Doʻstni chaqirish', share), btn('✖️ Chiqish', 'ptleave')]]), link_preview_options: { is_disabled: true } })
    );
  }
  const joinTable = async (ctx, id) => sayTable(ctx, await party.join(ctx.from.id, id));

  const people = (t) => t.seats.filter((id) => party.human(id) && !t.left?.has(id) && !t.coming?.has(id));
  party.events.on('start', (t) => {
    for (const id of people(t)) {
      if (t.online?.(party.seatOf(t, id))) continue;
      send(id, `${t.rules.icon} <b>Stol toʻldi, ${t.rules.name} boshlandi!</b>\n\n👥 ${t.users.map((u) => esc(u.name)).join(', ')}\n\n${quote(`${t.rules.about}\n\n⏳ 1 daqiqa ichida oching, boʻlmasa joyingiz yopiladi.`)}`, Markup.inlineKeyboard([partyButton(t)]));
    }
  });
  party.events.on('turn', (t, i) => {
    if (t.online?.(i) || t.auto.has(i)) return;
    t.pinged ||= {};
    if (Date.now() - (t.pinged[i] ?? t.since) < 60000) return;
    t.pinged[i] = Date.now();
    send(t.seats[i], `⏳ <b>${t.rules.name}: sizning navbatingiz!</b>`, Markup.inlineKeyboard([partyButton(t)]));
  });
  // Stoldagi tirik odamlarni do'stlikka qo'shish tugmalari.
  const mates = async (t, me) => {
    const list = [];
    for (const [i, id] of t.seats.entries()) {
      if (party.human(id) && id !== me && !(await friends.are(me, id))) list.push(btn(`🤝 ${cut(t.users[i].name, 20)}`, `fp:${t.id}:${i}`));
    }
    return list;
  };
  const resultText = (t) =>
    t.rules.order(t.engine)
      .map((i, n) => `${t.rules.medals === false ? '•' : MEDALS[n] || `${n + 1}.`} ${esc(t.users[i].name)}${t.left?.has(t.seats[i]) ? ' - chiqib ketdi' : t.rules.mark(t.engine, i)}`).join('\n');
  party.events.on('end', async (t) => {
    const { rules, engine, kind, size } = t;
    const list = resultText(t);
    for (const id of people(t)) {
      const i = party.seatOf(t, id);
      const people = await mates(t, id);
      await send(id, `<b>${rules.icon} ${rules.say(engine, i)}</b>\n\n${quote(list)}${rewards.text(t.rewards[i])}${daily.text(t.quests?.[id])}${people.length ? '\n\n🤝 Ertaga ham birga oʻynaysizmi? Doʻstlikka qoʻshing:' : ''}`,
        Markup.inlineKeyboard([[nextButton(kind)], ...pairs(people), [btn('🔁 Yana oʻynash', `pt:${kind}:${size}:1`), btn('👫 Doʻstlar bilan', `pt:${kind}:${size}:0`)], [btn('🎉 Boshqa oʻyin', 'pk')]]));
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
      await send(id, `🤝 <b>${esc(me.name)}</b> sizni doʻstlikka qoʻshmoqchi.`, Markup.inlineKeyboard([btn('✅ Qoʻshish', `fy:${seal(me.id)}`), btn('✖️ Yoʻq', `fn:${seal(me.id)}`)]));
    }
    return FRIEND_TEXT[state];
  }

  async function cameBy(ctx, hostId) {
    const host = await friends.invited(ctx.user, hostId, true);
    if (host) {
      await send(host.id, `👋 Havolangiz orqali <b>${esc(ctx.user.name)}</b> keldi va doʻstlaringizga qoʻshildi.\nBirinchi oʻyinini oʻynasa, sizga +${friends.REF.host} 🪙.`);
      return ctx.reply(`🤝 Sizni <b>${esc(host.name)}</b> taklif qildi, endi doʻstsiz.\n${quote(`🎁 Birinchi oʻyiningizni oʻynang va <b>+${friends.REF.guest} 🪙</b> oling!`)}`, html());
    }
    // Eski foydalanuvchi havolani bossa, tanga yo'q, lekin do'stlik so'rovi ketadi.
    return hostId && hostId !== ctx.from.id ? ctx.reply(await befriend(ctx.user, hostId)) : undefined;
  }
  friends.events.on('ref', async (guest, host, coins) => {
    const u = await db.getUser(guest);
    await send(guest, `🎉 Birinchi oʻyin uchun +${friends.REF.guest} 🪙! Endi oʻzingiz ham doʻst chaqiring: har biri uchun +${friends.REF.host} 🪙.`, Markup.inlineKeyboard([clubButton('🤝 Doʻst chaqirish', 'friends')]));
    if (coins) await send(host, `🎁 Taklif qilgan doʻstingiz <b>${esc(u.name)}</b> birinchi oʻyinini oʻynadi: +${coins} 🪙!`);
  });

  // ---------- Qizlarga sovgʻa va xabar ----------

  const dugona = (id) => Markup.button.url('👭 Dugonamni chaqirish', `https://t.me/share/url?url=${encodeURIComponent(botLink(`r_${seal(id)}`))}&text=${encodeURIComponent('Kel, birga oʻynaymiz! ' + katalog.COUNT + ' xil oʻyin bor 🌸')}`);
  const DUGONA = `👭 Dugonangiz havolangiz orqali kelib, anketa va rasm qoʻysa, sizga yana <b>+${girls.GIFT.friend} 🪙</b>.`;
  games.events.on('user', async (u) => {
    const got = await girls.reward(u).catch((e) => console.error('Anketa sovgʻasi berilmadi:', e.message));
    if (!got) return;
    await send(u.id, `🎁 <b>Anketangiz uchun sovgʻa!</b>\n+${girls.GIFT.coins} 🪙 va 🌹 Atirgul ramkasi sizniki.\n\n${DUGONA}`, Markup.inlineKeyboard([[dugona(u.id)], [clubButton('🛍 Doʻkonni koʻrish', 'shop')]]));
    if (got.host) await send(got.host.id, `👭 Dugonangiz <b>${esc(u.name)}</b> anketa ochdi: sizga +${girls.GIFT.friend} 🪙!`);
  });
  async function girlsSay(u) {
    // Anketasi tayyor qizga sovgʻasi hozir beriladi, xabar oʻsha yerdan ketadi.
    if (hasForm(u) && u.photo && u.visible) {
      games.events.emit('user', u);
      return true;
    }
    const todo = !hasForm(u) ? 'Anketangizni toʻldirib, rasm qoʻying' : u.photo ? 'Anketangizni yoqib qoʻying' : 'Anketangizga rasm qoʻying';
    return send(u.id, `🌸 <b>Qizlarga yozish bepul!</b>\nTanishuvda istagancha xabar yozasiz, pul toʻlamaysiz.\n\n🎁 ${todo}: <b>+${girls.GIFT.coins} 🪙</b> va 🌹 Atirgul ramkasi sizniki.\n${DUGONA}\n\n${quote('Tanishuv 18 yoshdan ochiq.')}`,
      Markup.inlineKeyboard([[loveButton('💘 Anketani ochish', '?tab=profile')], [dugona(u.id)]]));
  }

  // ---------- Admin tayyorlagan anketa ----------

  const DRAFT_GONE = 'Bu havola ishlatilgan yoki muddati tugagan.';
  async function showDraft(ctx, code) {
    const d = await drafts.get(code);
    if (!d) return ctx.reply(DRAFT_GONE);
    if (isAdmin(ctx.from.id)) return ctx.reply('Bu havolani anketa egasi ochishi kerak. Unga yuboring.');
    if (minor(ctx.user)) return tooYoung(ctx);
    if (hasForm(ctx.user)) return ctx.reply('Sizda anketa bor. Uni Profil boʻlimida oʻzgartirasiz.', menuOf(ctx.from.id));
    const text = `💘 <b>Siz uchun anketa tayyorlandi</b>\n\n<b>${esc(properName(d.name) || ctx.user.name)}</b>, ${d.age} yosh\n${GENDERS[d.gender]} · 📍 ${esc(d.city)}${d.about ? `\n\n${quote(esc(d.about))}` : ''}\n\nMaʼlumot${d.photo ? ' va rasm' : ''} sizniki va toʻgʻrimi? Tasdiqlasangiz, tanishuvda boshqalarga koʻrinadi. Istalgan payt oʻzgartirasiz yoki oʻchirasiz.`;
    return sendCard(ctx.from.id, d, text, Markup.inlineKeyboard([[btn('✅ Toʻgʻri, koʻrinsin', `dr:${code}`)], [btn('✏️ Oʻzim toʻldiraman', 'edit')], [btn('✖️ Kerak emas', `drno:${code}`)]]));
  }
  // Egasi ham, admin ham rozi: anketa endi oʻsha odamniki.
  async function openDraft(d) {
    const u = await db.getUser(d.owner);
    if (!u || u.banned || minor(u) || hasForm(u)) return false;
    const name = properName(d.name);
    await db.setUser(u.id, { ...(name && { name, named: 1 }), ...db.ageFields(d.age), gender: d.gender, want: d.gender === 'f' ? 'm' : 'f', city: d.city, region: d.region, about: d.about, photo: d.photo, visible: 1, step: null });
    await match.dropCheck(u.id);
    await send(u.id, '✅ <b>Anketangiz tayyor!</b>\nEndi tanishuvda koʻrinadi. Istalgan payt oʻzgartirasiz.', Markup.inlineKeyboard([loveButton('💘 Tanishuvni ochish')]));
    await games.refresh(u.id);
    return true;
  }

  async function showFriends(ctx) {
    const list = await friends.list(ctx.from.id);
    const asks = await friends.requests(ctx.from.id);
    const lines = list.slice(0, 20).map((u) => `${friends.playing(u.id) ? '🎮' : friends.online(u.id) ? '🟢' : '⚪️'} ${esc(u.name)}`);
    const link = botLink(`r_${seal(ctx.from.id)}`);
    const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Kel, birga oʻynaymiz! ' + katalog.COUNT + ' xil oʻyin bor 🎮')}`;
    await picture(ctx.from.id, 'dostlar',
      `🤝 <b>Doʻstlarim</b> (${list.length})\n${quote(lines.join('\n') || 'Hali yoʻq. Oʻyindan keyin raqibni qoʻshing yoki havolangizni yuboring.')}${asks.length ? `\n📩 <b>Yangi soʻrov: ${asks.length} ta</b>` : ''}\n\n` +
        `🎁 <b>Doʻst chaqiring</b>\nU birinchi oʻyinini oʻynasa, sizga <b>+${friends.REF.host} 🪙</b>, unga <b>+${friends.REF.guest} 🪙</b>.\n\nHavolangiz:\n${link}`,
      ({ ...Markup.inlineKeyboard([[clubButton('🎮 Oʻyinga chaqirish', 'friends')], [Markup.button.url('📤 Havolani yuborish', share)], [Markup.button.url('👨‍👩‍👧 Botni guruhga qoʻshish', `https://t.me/${bot.botInfo?.username}?startgroup=1`)]]), link_preview_options: { is_disabled: true } })
    );
  }
  async function showQuests(ctx) {
    const { list, chest } = await daily.quests(ctx.from.id);
    await picture(ctx.from.id, 'topshiriq',
      `🎯 <b>Bugungi topshiriqlar</b>\n\n${quote(list.map((q) => `${q.got ? '✅' : q.done ? '🎁' : q.icon} ${q.title}\n${'▰'.repeat(Math.floor((q.have / q.need) * 5))}${'▱'.repeat(5 - Math.floor((q.have / q.need) * 5))} ${q.have}/${q.need} · +${q.coins} 🪙`).join('\n\n'))}\n\n` +
        (chest.got ? '🧰 Sandiq ochilgan. Ertaga yangi topshiriqlar!' : `🧰 Uchalasini bajarsangiz, sandiqdan ${chest.max} 🪙 gacha chiqadi.`),
      Markup.inlineKeyboard([clubButton(list.some((q) => q.done && !q.got) || chest.ready ? '🎁 Tangani olish' : '🎯 Ochish', 'quests')])
    );
  }
  // ---------- Sevishganlar uyi (src/juftlik.js) ----------

  const homeButton = (text, tab = '') => Markup.button.webApp(text, `${publicUrl}/app/juftlik${tab && `?tab=${tab}`}`);
  const coupleShare = (id) => `https://t.me/share/url?url=${encodeURIComponent(botLink(`j_${seal(id)}`))}&text=${encodeURIComponent('Kel, birga uy quramiz va sevgi daraxtini oʻstiramiz 🏡💞')}`;
  async function showCouple(ctx) {
    if (!db.isAdult(ctx.user)) return ctx.reply(ctx.user.age ? '🏡 Bu boʻlim 18 yoshdan ochiq.' : '🏡 Bu boʻlim uchun avval yoshingizni kiriting.', ctx.user.age ? {} : Markup.inlineKeyboard([btn('🎂 Yoshimni kiritish', 'agecheck')]));
    const c = await juftlik.current(ctx.from.id);
    if (c) return ctx.reply(`🏡 <b>${esc(c.mate.name)} bilan uyingiz</b>\n\n${quote('Har kuni uyga bitta narsa qoʻying va kun savoliga javob bering. Ikkalangiz javob bersangiz, daraxtda gul ochiladi 🌸')}`, html(Markup.inlineKeyboard([homeButton('🏡 Uyimizni ochish')])));
    return ctx.reply(`🏡 <b>Bizning uyimiz</b>\n\n${quote('Ikki kishi birga uy quradi va sevgi daraxtini oʻstiradi.\nHar kuni har biringiz bitta narsa qoʻyasiz.\nKun savoliga ikkalangiz javob bersangiz, gul ochiladi 🌸')}\n\nSevganingizga havolani yuboring, u qabul qilsa, uy ochiladi 👇`,
      html(Markup.inlineKeyboard([[Markup.button.url('💌 Sevganimga yuborish', coupleShare(ctx.from.id))], [homeButton('🏡 Koʻrish')]])));
  }
  const askCouple = (id, from) =>
    send(id, `💌 <b>${esc(from.name)}</b> siz bilan birga uy qurmoqchi!\n\n${quote('Har kuni uyga bittadan narsa qoʻyasiz va sevgi daraxtini oʻstirasiz 🌳')}\n\nRozimisiz?`,
      Markup.inlineKeyboard([btn('✅ Roziman', `jy:${seal(from.id)}`), btn('✖️ Yoʻq, rahmat', 'jn')]));
  // Havola bosildi: rozilik doim tugma bilan so'raladi.
  async function coupleLink(ctx, code) {
    const host = unseal(code) && (await db.getUser(unseal(code)));
    if (!host || host.banned || (await db.blocked(ctx.from.id, host.id))) return ctx.reply('Bu havola eskirgan.');
    if (host.id === ctx.from.id) return ctx.reply('Bu sizning havolangiz. Uni sevganingizga yuboring 💌', Markup.inlineKeyboard([Markup.button.url('💌 Yuborish', coupleShare(host.id))]));
    await friends.invited(ctx.user, host.id);
    return askCouple(ctx.from.id, host);
  }
  const coupleNews = async (me, id, what, item, both) => {
    // Kuniga bir odamga har tur bo'yicha bittadan ko'p xabar bo'lmaydi: har kim kuniga bir marta qiladi.
    const text = what === 'uy' ? `🏡 <b>${esc(me.name)}</b> uyingizga <b>${esc(item)}</b> qoʻydi!` : `🌳 <b>${esc(me.name)}</b> bugungi savolga javob berdi!`;
    const more = both ? (what === 'uy' ? `Bugun ikkalangiz ham qoʻydingiz: +${juftlik.BONUS} 🪙` : `Daraxtda yangi gul ochildi 🌸 +${juftlik.BONUS} 🪙`) : what === 'uy' ? 'Endi navbat sizga 👇' : 'Siz ham javob bersangiz, gul ochiladi 👇';
    await send(id, `${text}\n${more}`, Markup.inlineKeyboard([homeButton(what === 'uy' ? '🏡 Uyni koʻrish' : '🌳 Daraxtni koʻrish', what === 'uy' ? '' : 'daraxt')]));
  };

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
        await send(id, '⏸ <b>Turnirda toʻxtatildingiz</b>\nOʻyinga kirmadingiz yoki yurmadingiz. Qaytmoqchimisiz?',
          Markup.inlineKeyboard([btn('▶️ Davom etaman', 'tjoin')]));
      } else if (g.status === 'cancelled') {
        await send(id, 'Raqib kelmadi, oʻyin hisoblanmadi. Yangi raqib qidiryapman...', tourButtons);
      } else {
        const rival = g.users[c === 'w' ? 'b' : 'w'];
        const head = !g.winner ? `🤝 Durang${g.robot ? '' : ', +1 ochko'}` : g.winner === c ? `🏆 Gʻalaba, +${g.robot ? 1 : 2} ochko!` : '😔 Magʻlubiyat';
        const d = g.delta?.[c] ?? 0;
        await send(
          id,
          `<b>${head}</b> (${REASONS[g.reason]})\n\n${quote(`🆚 Raqib: <b>${esc(rival.name)}</b>${g.robot ? '' : `\n📈 Reyting: <b>${d >= 0 ? '+' : ''}${d}</b>`}${rewards.text(g.reward?.[c])}`)}${daily.text(g.quests?.[g.players[c]])}`,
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
      await sendAll(joined, () => [`⏰ <b>Turnir ${tour.START} da boshlanadi!</b>\n${quote(`Bugun: ${GAME[t.kind]}. Tayyor turing.`)}`]);
      await sendAll(fans, () => [`⏰ <b>Bugungi turnir ${tour.START} da: ${GAME[t.kind]}</b>\nQatnashasizmi?`, joinButton]);
    },
    start: (t, ids) =>
      sendAll(ids, () => [
        `👑 <b>Turnir boshlandi!</b>\n${quote(`${GAME[t.kind]}, ${tour.MINUTES} daqiqa`)}\n\nHozir raqib beraman. Oʻyin tugashi bilan keyingisi keladi.`,
        tourButtons,
      ]),
    final: (t, rows, champion) => {
      const none = rows.some((r) => r.games)
        ? '🏁 Turnir tugadi! Bugun odamlar bir-biri bilan oʻynamagani uchun chempion aniqlanmadi.'
        : '😕 Bugungi turnirda oʻyinlar boʻlmadi.';
      return sendAll(rows.map((r) => r.id), (id) => [
        champion
          ? `🏁 <b>Turnir tugadi!</b>\n\n👑 Kun chempioni: <b>${esc(champion.name)}</b>\n\n${quote(tourTable(rows, id))}\n\nErtaga ${tour.START} da yana kutamiz!`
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
      const prize = prizes[place] ? `\n\n🎁 Sizga sovrin: <b>+${prizes[place]} 🪙</b>` : '';
      return [
        `🏁 <b>Haftalik liga tugadi!</b>\n\n${quote(rows.map((r, i) => `${MEDALS[i] || `${i + 1}.`} ${esc(r.name)} - ${r.points}`).join('\n'))}\n\nSizning oʻrningiz: <b>${place + 1}</b>${prize}\n\nYangi hafta boshlandi, omad!`,
        Markup.inlineKeyboard([clubButton('🏆 Ligani ochish', 'league')]),
      ];
    });

  async function showGift(ctx) {
    const got = await rewards.claim(ctx.from.id);
    const u = await db.getUser(ctx.from.id);
    const head = got
      ? `<b>🎁 +${got.coins} 🪙! Ketma-ket ${got.streak}-kun</b> 🔥\nErtaga kirsangiz: +${rewards.giftFor(got.streak + 1)} 🪙`
      : `<b>Bugungi sovgʻani olgansiz</b> ✅\nErtaga kirsangiz: +${rewards.giftFor(u.streak + 1)} 🪙`;
    const lvl = rewards.level(u.xp);
    const chest = rewards.chestAfter(u.streak);
    const more = `${got?.item ? `\n\n⭐️ <b>Sandiqdan ${got.item} chiqdi!</b> Hozir taqildi.` : ''}${chest ? `\n\n🧰 ${chest.day}-kuni sandiqdan: <b>${chest.item}</b> (yana ${chest.day - u.streak} kun)` : ''}`;
    await picture(ctx.from.id, 'sovga',
      `${head}${more}\n\n${quote(`💰 Hisobingiz: <b>${u.coins} 🪙</b>\n${lvl.icon} Daraja: <b>${lvl.name}</b>${lvl.to ? ` (${lvl.xp}/${lvl.to})` : ''}`)}\n\n` +
        `🏆 Gʻalaba: +${rewards.PAY.win.coins} 🪙\n🤖 Kompyuterni yutsangiz: +${rewards.ROBOT_PAY.win.coins} 🪙\n\n<i>Tangaga doʻkondan bezak olinadi, pulga almashmaydi.</i>`,
      Markup.inlineKeyboard([[clubButton('🛍 Doʻkon', 'shop'), clubButton('🏆 Liga', 'league')], [clubButton('🎖 Nishonlarim', 'badges')]])
    );
  }

  async function showTour(ctx) {
    const t = await tour.info(ctx.from.id);
    const when = t.live ? '🔴 Hozir ketyapti!' : `${t.today ? 'Bugun' : 'Ertaga'} soat ${tour.START} da (Toshkent vaqti)`;
    const bell = ctx.user.tour_notify;
    await picture(ctx.from.id, 'turnir',
      `👑 <b>Kechki turnir</b>\n\n${quote(`🗓 ${when}\n🎮 Oʻyin: <b>${GAME[t.kind]}</b>\n👥 Yozilganlar: <b>${t.count}</b>`)}\n\n` +
        `<b>Qoidasi</b>\n• ${tour.MINUTES} daqiqada qancha koʻp yutsangiz, shuncha yaxshi\n• Gʻalaba 2 ochko, durang 1 ochko\n` +
        '• Raqib chiqmasa, kompyuter 🤖 bilan oʻynaysiz (gʻalaba 1 ochko)\n• Har oʻyinda 3 daqiqadan vaqt\n\nBirinchi oʻrin - <b>Kun chempioni</b> 👑',
      Markup.inlineKeyboard([
        [t.joined ? btn('✖️ Qatnashmayman', 'tleave') : btn('✅ Qatnashaman', 'tjoin')],
        ...(t.live ? [[btn('📊 Jadval', 'ttable')]] : []),
        [btn(bell ? '🔕 Eslatmani oʻchirish' : '🔔 Har kuni eslatish', bell ? 'tbell:0' : 'tbell:1')],
      ])
    );
  }

  // ---------- O'yinli uchrashuv ----------

  const shuffled = () => DUEL_QUESTIONS.map((q, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

  // Savollar matnda, tugmalarda faqat raqam - uzun savol tugmada kesilib qolardi.
  function questionMenu() {
    const picks = shuffled().slice(0, 4);
    return {
      text:
        '💘 <b>Siz yutdingiz - savol sizdan!</b>\nBirini tanlang yoki oʻzingiz yozing:\n\n' +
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

  // Odam botni blokladi yoki blokdan chiqardi.
  bot.on('my_chat_member', async (ctx) => {
    if (ctx.chat.type !== 'private') return;
    const { id } = ctx.chat;
    if (ctx.myChatMember.new_chat_member.status !== 'kicked') return void (await gone.clear(id));
    await gone.mark(id);
    friends.forget(id);
    await lobby.cancel(id);
    await quitLive(id);
  });

  // Tugma yoki xabar yogʻdirgan odam 10 soniya kutadi, boshqalarga taʼsir qilmaydi.
  const often = limiter(Number(process.env.BOT_RATE) || 30, 10 * 1000);
  bot.use(async (ctx, next) => {
    if (ctx.chat?.type !== 'private' || !ctx.from || !often(ctx.from.id)) return;
    ctx.user = await db.touchUser(ctx.from);
    if (ctx.user.gone) await gone.clear(ctx.from.id);
    if (ctx.user.gather_miss) await db.setUser(ctx.from.id, { gather_miss: 0 });
    if (ctx.user.banned) return;
    friends.touch(ctx.from.id);
    games.watching(ctx.from.id, true); // ilovada kutayotgan boʻlsa, xabarlar endi suhbatga keladi
    await next();
    if (ctx.callbackQuery) await ctx.answerCbQuery().catch(() => {});
  });

  // Tugmada Telegram ID turmaydi (yopiq ID). Raqam faqat oldin yuborilgan eski tugmalarda.
  const idFrom = (text) => unseal(text) || (/^\d{1,15}$/.test(text) ? Number(text) : 0);
  const dropButtons = (ctx) => ctx.editMessageReplyMarkup(undefined).catch(() => {});

  async function sayPlaying(ctx) {
    const g = games.activeOf(ctx.from.id);
    if (!g) return;
    const cost = g.moves.length >= 2 ? (g.robot ? ' Tugatsangiz, magʻlubiyat boʻladi.' : ' Tugatsangiz, magʻlubiyat boʻladi va reyting kamayadi.') : '';
    await ctx.reply(
      `🎮 <b>Sizda tugallanmagan oʻyin bor: ${GAME[g.kind]}</b>\n${quote(`Boshqa oʻyin boshlash uchun avval uni tugating.${cost}`)}`,
      html(Markup.inlineKeyboard([
        [Markup.button.webApp('▶️ Davom ettirish', `${publicUrl}/app/?game=${g.id}`)],
        [btn('🏳 Tugatish', `quit:${g.id}`)],
      ]))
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
    return ctx.reply(`⚔️ <b>${esc(host.name)}</b> ga chaqiruv yuborildi: ${GAME[kind]}\n${quote('Rozi boʻlsa, oʻyin boshlanadi.')}\n\nKutib oʻtirmang, mashq qilib turing 👇`,
      html(Markup.inlineKeyboard([[btn('🤖 Kompyuter bilan', `bot:${kind}:easy`), btn('🔎 Odam qidirish', `find:${kind}`)]])));
  }

  // Hali hech narsa oʻynamagan odamga 50 ta tugma oʻrniga toʻrtta: bosishi bilan oʻyin ochiladi.
  const sendMenu = async (id, text) => {
    await db.setUser(id, { menu_v: MENU_VERSION });
    await send(id, text, menuOf(id));
  };
  // Yangi odamning birinchi oʻyinidan keyin: menyu va 7 kunlik sandiq.
  async function firstMenu(id) {
    await sendMenu(id, `🎮 <b>Botda ${katalog.COUNT} xil oʻyin bor!</b>\nPastdagi tugmalardan tanlang 👇`);
    await send(id, `🎁 <b>Sizga 7 kunlik sandiq!</b>\n\nHar kuni bitta sovgʻa, har kuni kattaroq. 7-kuni sotilmaydigan ${rewards.nameOf(...rewards.CHEST[7])} chiqadi ⭐️`, Markup.inlineKeyboard([btn(`🎁 1-kun: +${rewards.giftFor(1)} 🪙 olish`, 'gift')]));
  }
  // Pastdagi tugmalar yigʻilib qolgan boʻlishi mumkin, shuning uchun oʻyinlar xabarning oʻzidan ochiladi.
  bot.action('menu', async (ctx) => {
    if (ctx.user.menu_v < MENU_VERSION) await sendMenu(ctx.from.id, '👇 Menyu tugmalari pastda');
    await showGames(ctx);
  });
  party.events.on('end', async (t) => {
    for (const id of t.seats.filter(party.human)) {
      if ((await db.getUser(id))?.menu_v === 0) await firstMenu(id);
    }
  });

  games.events.on('end', async (g) => {
    for (const id of Object.values(g.players)) {
      if (id > 0 && g.status === 'done' && !g.tour && (await db.getUser(id))?.menu_v === 0) await firstMenu(id);
    }
  });

  // ---------- "Nima yoqmadi?" ----------

  async function askWhy(id, kind) {
    if (!(await why.claim(id, kind))) return;
    await send(id, '🙏 <b>Oʻyin yoqmadimi?</b>\nSababini bitta tugma bilan ayting, shunga qarab tuzatamiz 👇',
      { ...Markup.inlineKeyboard(pairs(Object.entries(why.ANSWERS).map(([k, text]) => btn(text, `why:${k}`)))), disable_notification: true });
  }
  const askLater = (id, kind) => askWhy(id, kind).catch((e) => console.error('Sabab soʻralmadi:', e.message));
  games.events.on('end', (g) => {
    const id = why.quitter(g);
    if (id) askLater(id, g.kind);
  });
  party.events.on('idle', (t, id) => {
    if (t.online?.(party.seatOf(t, id))) return; // sahifada yozildi
    send(id, `🚪 <b>${roomName(t)}</b>\nIkki marta navbatni oʻtkazib yubordingiz, shuning uchun stoldan chiqarildingiz.`, replay(t));
  });
  party.events.on('won', (t, id, reward) => {
    if (t.online?.(party.seatOf(t, id))) return; // oʻyin sahifasida koʻrdi
    send(id, `${t.rules.icon} <b>${t.rules.name}</b>\n${t.win ? '🏆 Raqib chiqib ketdi, siz yutdingiz!' : `🚪 ${t.rules.team ? 'Sherigingiz' : 'Raqib'} chiqib ketdi, oʻyin yopildi.`}${rewards.text(reward)}`, Markup.inlineKeyboard([[btn('👥 Odam bilan oʻynash', 'odam')], [btn('🔁 Yana oʻynash', `pt:${t.kind}:${t.size}:1`)]]));
  });
  party.events.on('quit', (t, id) => askLater(id, `p:${t.kind}`));
  // Chiqish tugmasini bosmay, oynani yopib ketganlar.
  party.events.on('end', (t) => {
    for (const [i, id] of t.seats.entries()) {
      if (party.human(id) && !t.left?.has(id) && !t.coming?.has(id) && t.online && !t.online(i)) askLater(id, `p:${t.kind}`);
    }
  });
  bot.action(/^why:(\w+)$/, async (ctx) => {
    const what = ctx.match[1];
    const kind = await why.answer(ctx.from.id, what);
    await dropButtons(ctx);
    if (!kind) return;
    const board = Object.hasOwn(GAME, kind);
    const again = board ? [btn(`▶️ Yana: ${GAME[kind]}`, `bot:${kind}:easy`)] : [nextButton(kind.slice(2))];
    const [text, rows] = {
      qiyin: ['Tushunarli. Endi kompyuter raqib 🤖 sizga <b>yengilroq</b> oʻynaydi, bemalol yutasiz.', [again]],
      tushunmadim: ['Har bir oʻyin ichida <b>❓</b> tugmasi bor: qoidasini rasm bilan koʻrsatadi. Mana bunisi esa juda oson 👇', [[nextButton('')]]],
      odam: [`Jonli odamlar kechqurun koʻp boʻladi: har kuni soat <b>${gather.START}</b> da birga oʻynaymiz. Hozir ham qidirib koʻrishingiz mumkin 👇`, [[btn('🔎 Odam qidirish', `find:${board ? kind : 'checkers'}`)], [btn('📨 Kunlik oʻyin: albatta odam bilan', `ku:${kind === 'chess' ? 'chess' : 'checkers'}`)]]],
      zerikarli: [`Unda boshqasini sinab koʻring, botda ${katalog.COUNT} xil oʻyin bor 👇`, [[nextButton(board ? kind : kind.slice(2))], [btn('🎮 Hamma oʻyinlar', 'menu')]]],
    }[what];
    await ctx.reply(`Rahmat! 🙏 ${text}`, html(Markup.inlineKeyboard(rows)));
  });

  const showSavol = (ctx, id) => {
    const q = savol.LIST[id];
    return picture(ctx.from.id, `v-${id}`,
      `${q.icon} <b>${q.name}</b>\n\n${q.about}\n\n${quote(`Javobingizni doskada oʻzingiz yurib tekshiring. Birinchi marta yechsangiz, +${savol.PRIZE} 🪙`)}`,
      Markup.inlineKeyboard([[Markup.button.webApp('🧩 Yurib koʻrish', `${publicUrl}/app/?savol=${id}`)], [btn(`🔎 Jonli raqib bilan ${GAME[q.kind]}`, `find:${q.kind}`)], [gamesButton(`🎮 Hamma oʻyinlar (${katalog.COUNT} ta)`)]]));
  };

  bot.start(async (ctx) => {
    await db.setUser(ctx.from.id, { step: null });
    // Videodan kelgan: savolli video boʻlsa, oʻsha vaziyat ochiladi, boshqasida oddiy salomlashuv.
    const video = /^v_(\w{1,12})$/.exec(ctx.payload || '')?.[1];
    if (video && (await manba.came(ctx.user, video)) && savol.has(video)) return showSavol(ctx, video);
    const fresh = (!ctx.payload || video) && ctx.user.menu_v === 0 && !isAdmin(ctx.from.id) && !(await db.one('SELECT 1 FROM oyin_tastes WHERE user_id = ?', ctx.from.id));
    if (fresh) {
      return picture(ctx.from.id, 'salom',
        `👋 Assalomu alaykum, <b>${esc(ctx.user.name)}</b>!\n\n<b>Qaysi birini oʻynaymiz?</b>\n${quote('Tugmani bosing, oʻyin darrov boshlanadi. Jonli odam boʻlmasa, raqibingiz kompyuter 🤖 boʻladi, boshida yengil oʻynaydi.')}`,
        Markup.inlineKeyboard([...pairs(Object.entries(next.FIRST).map(([kind, name]) => Markup.button.webApp(name, `${publicUrl}/app/party?new=1&kind=${kind}`))), [gamesButton(`🎮 Hamma oʻyinlar (${katalog.COUNT} ta)`)]]));
    }
    await db.setUser(ctx.from.id, { menu_v: MENU_VERSION });
    await picture(ctx.from.id, 'salom',
      `👋 Assalomu alaykum, <b>${esc(ctx.user.name)}</b>!\n\n<b>${katalog.COUNT} xil oʻyin bitta botda</b>\n` +
        `${quote('♟ Shaxmat, nardi, durak, mafiya va boshqalar\n🆚 Jonli raqiblar yoki doʻstlaringiz bilan\n🏆 Reyting, haftalik liga va kechki turnir\n🎉 Har kuni ${gather.START} da birga oʻynaymiz\n🌸 Bir kishilik oʻyinlar ham bor\n🎁 Har kuni sovgʻa va jumboq\n💬 Xohlasangiz, yangi tanishlar (18+)')}\n\nOʻyinni tanlang 👇`,
      menuOf(ctx.from.id)
    );
    const [tag, code] = [ctx.payload?.slice(0, 2), ctx.payload?.slice(2)];
    if (tag === 'a_') return showDraft(ctx, code);
    if (tag === 'r_') return cameBy(ctx, unseal(code));
    if (tag === 'j_') return coupleLink(ctx, code);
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
        '❓ <b>Yordam</b>\nBoʻlimni bosing, toʻliq ochiladi.',
        `🎮 <b>Oʻyinlar</b>\n${folded([
          `<b>${Object.values(GAME).join(' / ')}</b> - reytingi yaqin onlayn raqib topadi, onlayn odamlarga ham taklif yuboradi. 10 soniyada odam chiqmasa, kompyuter raqib 🤖 qoʻshiladi.`,
          '<b>Yashil tugmalar yoki 🎉 Davra oʻyinlari</b> - Mushukcha tarbiyasi, Makiyaj saloni, Yashirin buyumlar, Meva qoʻshish, Kafe bekasi, Pufakchalar jangi, Harflardan soʻz, Mashina poygasi, Boks, Basketbol, Aeroxokkey, Bombachi, Tanklar jangi, Savdogar, Sharlar poygasi, Kubiklar jangi, Yugurish poygasi, Ilonlar jangi, Penalti, Uy dizayni, Kim aybdor?, Meni bilasanmi?, Soʻz topish, Moda bellashuvi, Shirinliklar jangi, Tort ustasi, Juftini top, Mafiya, Ludo, Krokodil va boshqalar: tasodifiy odamlar yoki doʻstlaringiz bilan.',
          '<b>🏡 Bizning uyimiz</b> - juftlar uchun (18+): birga uy qurasiz va sevgi daraxtini oʻstirasiz. Koʻprik, Bir xil oʻylaymizmi va Bitta rasm, ikki qoʻl ham ikki kishiga.',
          "<b>👫 Do'st bilan</b> - do'stingizga yuboriladigan taklif havolasi.",
          '<b>📱 Bitta telefonda</b> - yoningizdagi odam bilan navbatma-navbat.',
          '<b>👨‍👩‍👧 Guruhda oʻynash</b> - botni guruhga qoʻshib, /oyin deb yozing.',
        ].join('\n\n'))}`,
        `🏆 <b>Musobaqa va sovgʻalar</b>\n${folded([
          `<b>👑 Kechki turnir</b> - har kuni ${tour.START} da, ${tour.MINUTES} daqiqa.`,
          '<b>♟ Kunlik jumboq</b> - bitta yurishda mot, har kuni yangisi.',
          '<b>📨 Kunlik oʻyin</b> - har yurishga 1 kun vaqt, albatta odam bilan.',
          '<b>🏅 Ustozlar yoʻli</b> - 20 ta kompyuter raqib 🤖, har biri kuchliroq.',
          '<b>🗺 Viloyatlar jangi</b> - gʻalabangiz viloyatingizga ochko beradi.',
          '<b>🎁 Sandiq va sovgʻa</b> - har kuni tanga, 7-kuni noyob ramka. Doʻkon, liga va nishonlar ham shu yerda.',
          '<b>🎯 Topshiriqlar</b> - har kuni 3 ta vazifa. Hammasini bajarsangiz, sandiq ochiladi.',
          '<b>🤝 Doʻstlarim</b> - kim onlayn, oʻyinga chaqirish va taklif havolangiz (doʻst uchun tanga).',
        ].join('\n\n'))}`,
        `💬 <b>Tanishuv (18+)</b>\n${folded([
          '<b>💬 Tanishish</b> - anketalar. Ikkalangiz ham ❤️ bossangiz va ruxsat bersangiz, yozishasiz. Telegram profilingiz hech kimga koʻrinmaydi.',
          '<b>📡 Efirda tanishish</b> - jonli video efir qilish va koʻrish yoki onlayn odam bilan yozishish.',
          '<b>👤 Profil</b> - statistika va anketa.',
        ].join('\n\n'))}`,
        `📖 <b>Oʻyin qoidalari</b>\n${folded([
          '<b>⚫ Shashka</b> - rus shashkasi: urish majburiy, damka uzoqqa yuradi.',
          '<b>🔴 Toʻrtta qator</b> - toshni ustunga tashlang, 4 tasini yonma-yon, tik yoki qiya yigʻgan yutadi.',
          '<b>🎲 Nardi</b> - uzun nardi: hamma tosh boshdan chiqadi, urish yoʻq, boshdan har yurishda bitta tosh olinadi. Zarni server tashlaydi.',
          '<b>🃏 Durak</b> - 36 karta, tashlab beriladigan. Kartasi birinchi tugagan yutadi.',
          '<b>🧩 Domino</b> - 7 tadan tosh, yurish boʻlmasa bozordan olinadi. Toshi birinchi tugagan yutadi, baliqda ochkosi kam yutadi.',
          '<b>🚢 Dengiz jangi</b> - kemalar bir-biriga tegmaydi. Tekkizgan yana otadi.',
          '<b>❌ Besh qator</b> - 5 ta belgini yonma-yon, tik yoki qiya qoʻygan yutadi.',
        ].join('\n\n'))}`,
      ].join('\n\n'),
      html(menuOf(ctx.from.id))
    )
  );

  // Menyu tugmasi bosilsa, chala qolgan anketa savoli bekor bo'ladi.
  const onMenu = (label, fn) =>
    bot.hears(label, async (ctx) => {
      if (ctx.user.step) await db.setUser(ctx.from.id, { step: null });
      if (ctx.user.menu_v < MENU_VERSION) {
        await db.setUser(ctx.from.id, { menu_v: MENU_VERSION });
        await ctx.reply('🎮 <b>Menyu yangilandi!</b> Oʻyinlar turlarga ajratildi, tepada rasmli menyu ham bor 👇', html(menuOf(ctx.from.id)));
      }
      return fn(ctx);
    });

  // ---------- Obuna ----------

  const day = (ms) => new Date(ms + 5 * 3600e3).toISOString().slice(0, 10).split('-').reverse().join('.');
  const buyButton = Markup.inlineKeyboard([btn(`💬 Obuna olish - ${subs.FROM}`, 'buy')]);

  // Jinsi hali noma'lum bo'lsa, qiz bola bekorga to'lamasin.
  const girlsHint = (u) => (u.gender ? '' : '\n\n👧 Qizlarga yozish bepul: tanishuv anketasini toʻldiring.');
  const paywall = (ctx, peer) =>
    ctx.reply(
      `🔒 <b>${subs.toGirl(ctx.user, peer) ? 'Qiz bolaga yozish pullik' : 'Bepul xabar tugadi'}</b>\nYozish uchun obuna kerak:\n${subs.LIST}\n\n` +
        quote('✅ ❤️, xabar, stiker va iboralar cheksiz\n✅ Oʻyinlar va kelgan xabarlarni oʻqish hammaga bepul') + girlsHint(ctx.user),
      html(buyButton)
    );

  // Avval muddat tanlanadi, keyin karta raqami yuboriladi va chek kutiladi. Xabar yetib borsa true.
  async function offerSub(userId, days) {
    const u = await db.getUser(userId);
    if (minor(u)) return Boolean(await send(userId, 'Erkin yozishish 18 yoshdan ochiladi.'));
    if (!db.isAdult(u)) {
      await db.setUser(userId, { step: 'sub_age' });
      return Boolean(await send(userId, AGE_TEXT));
    }
    const cards = await readyCards(userId);
    if (!cards) return true;
    const p = subs.plan(days);
    if (!p) {
      return Boolean(await send(
        userId,
        `💎 <b>Obuna</b>\n${subs.girl(u) ? 'Cheksiz ❤️. Xabar yozish sizga obunasiz ham bepul.' : 'Cheksiz ❤️, xabar, stiker va iboralar'}${girlsHint(u)}\n\n<b>Qaysi birini olasiz?</b> 👇`,
        Markup.inlineKeyboard([...subs.PLANS.map((x) => [btn(`${x.days} kun - ${x.price}`, `buy:${x.days}`)]), [btn('✖️ Bekor qilish', 'paycancel')]])
      ));
    }
    await db.setUser(userId, { step: `receipt:${p.days}` });
    return Boolean(await send(
      userId,
      `💎 <b>Obuna: ${p.days} kun</b>\n\n<b>1-qadam.</b> ${cards.length > 1 ? 'Shu kartalardan biriga' : 'Shu kartaga'} <b>${p.price}</b> oʻtkazing:\n` +
        `${cards.map((c) => `💳 ${c.brand}: <code>${subs.groups(c.number)}</code>\n👤 ${esc(c.owner)}`).join('\n\n')}\n\n` +
        '<b>2-qadam.</b> Toʻlov cheki skrinshotini shu yerga yuboring.\n<b>3-qadam.</b> Chek kelishi bilan darrov ochiladi. Admin keyin tekshiradi.\n\n' +
        quote('Doskada erkin chat faqat ikkala oʻyinchi 18+ boʻlsa ochiladi. Muammo boʻlsa: /tolov'),
      Markup.inlineKeyboard([btn('↩️ Boshqa muddat', 'buy'), btn('✖️ Bekor qilish', 'paycancel')])
    ));
  }

  // Birinchi chiqish: obunadan alohida to'lov, anketa tanishuvda oldinda ko'rinadi.
  const topButton = Markup.inlineKeyboard([btn(`🚀 Birinchi chiqish - ${subs.TOP.price}`, 'top')]);
  const topSay = (u) =>
    send(u.id, `🚀 <b>Anketangiz birinchi chiqsin!</b>\nTanishuvda qizlarga boshqalardan oldin koʻrinasiz.\n\n⏱ ${subs.TOP.days} kun - <b>${subs.TOP.price}</b>\n${quote('Obunadan alohida xizmat, xohlaganlar uchun. Oʻyinlar avvalgidek bepul.')}`, topButton);
  async function offerTop(u) {
    if (minor(u)) return send(u.id, 'Tanishuv 18 yoshdan ochiladi.');
    if (!db.isAdult(u) || !hasForm(u) || !u.visible) {
      return send(u.id, '📝 Avval anketangizni toʻldiring va koʻrinadigan qiling, keyin «Birinchi chiqish»ni oling.', Markup.inlineKeyboard([[loveButton('💘 Anketani ochish', '?tab=profile')], [btn('🚀 Anketam tayyor', 'top')]]));
    }
    const cards = await readyCards(u.id);
    if (!cards) return null;
    await db.setUser(u.id, { step: 'receipt:top' });
    return send(u.id,
      `🚀 <b>Birinchi chiqish: ${subs.TOP.days} kun</b>${subs.onTop(u) ? `\nHozir ${day(u.top_until)} gacha yoqilgan, yangisi ustiga qoʻshiladi.` : ''}\n\n<b>1-qadam.</b> ${cards.length > 1 ? 'Shu kartalardan biriga' : 'Shu kartaga'} <b>${subs.TOP.price}</b> oʻtkazing:\n` +
        `${cards.map((c) => `💳 ${c.brand}: <code>${subs.groups(c.number)}</code>\n👤 ${esc(c.owner)}`).join('\n\n')}\n\n` +
        '<b>2-qadam.</b> Toʻlov cheki skrinshotini shu yerga yuboring, darrov yoqiladi. Admin keyin tekshiradi.\n\n' +
        quote(`Obunadan alohida: xabar yozish bunga kirmaydi.${u.photo ? '' : ' Anketaga rasm ham qoʻying, rasmlilar koʻproq yoqadi.'} Muammo boʻlsa: /tolov`),
      Markup.inlineKeyboard([btn('✖️ Bekor qilish', 'paycancel')]));
  }
  bot.action('top', (ctx) => offerTop(ctx.user));

  // To'lov qabul qilinadigan kartalar. Karta yoki admin yo'q bo'lsa - bo'sh.
  const payCards = async () => (adminIds.length ? subs.cards() : []);

  // To'lab bo'lmaydigan holatda sababini yozadi va null qaytaradi.
  async function readyCards(userId) {
    if (await subs.pendingOf(userId)) return void (await send(userId, '⏳ Oldingi chekingiz adminda, tasdiqlanishini kuting.'));
    const cards = await payCards();
    if (!cards.length) return void (await send(userId, 'Toʻlov hozircha ulanmagan. Keyinroq urinib koʻring.'));
    return cards;
  }

  // Doskada yozish yopiq bo'lganda "Xabar yozish" bosilsa - nima qilish kerakligi.
  async function writeHelp(g, color) {
    const me = await db.getUser(g.players[color]);
    if (minor(me)) return { t: 'notice', text: 'Yozish siz uchun hali ochilmagan. Tayyor iboralar esa ochiq 👇' };
    if (!db.isAdult(me)) return { t: 'age' }; // yosh doskaning o'zida so'raladi
    const rival = await db.getUser(g.players[color === 'w' ? 'b' : 'w']);
    if (!subs.canWrite(me, rival)) return { t: 'pay' };
    // Raqib doskada bo'lsa savol o'sha yerda chiqadi, bo'lmasa botdan boradi.
    if (!rival.age && !g.ageAsked) {
      g.ageAsked = true;
      if (!games.askAge(g, color === 'w' ? 'b' : 'w')) {
        await send(rival.id, `✍️ Raqibingiz <b>${esc(me.name)}</b> siz bilan yozishmoqchi. Buning uchun yoshingizni kiriting.`,
          Markup.inlineKeyboard([btn('Yoshimni kiritish', 'agecheck')]));
      }
    }
    // Raqib yoshi nima ekani (kiritmaganmi yoki yoshmi) aytilmaydi.
    return { t: 'notice', text: 'Siz yoza olasiz ✅ Raqib tomonda yozish hali ochilmagan. Ochilsa, yozish joyi shu yerda chiqadi. Hozircha tayyor iboralar 👇' };
  }

  // Yosh doskada kiritildi. Bir marta: keyin bu yerdan o'zgartirib bo'lmaydi.
  async function setAge(g, color, age) {
    const id = g.players[color];
    const me = await db.getUser(id);
    if (!me.age) {
      if (!Number.isInteger(age) || age < 7 || age > 99) return { t: 'age' };
      const step = ['age_only', 'sub_age'].includes(me.step) ? { step: null } : {};
      await db.setUser(id, { ...db.ageFields(age), ...(age < 18 ? { visible: 0 } : {}), ...step });
      await games.refresh(id);
    }
    return g.freeChat && subs.canWrite(await db.getUser(id), g.users[color === 'w' ? 'b' : 'w']) ? null : writeHelp(g, color);
  }

  bot.action('agecheck', async (ctx) => {
    await dropButtons(ctx);
    if (ctx.user.age) return ctx.reply('Yoshingiz allaqachon kiritilgan.');
    return ask(ctx, 'age_only');
  });

  bot.action(/^buy(?::(\d+))?$/, (ctx) => offerSub(ctx.from.id, ctx.match[1]));
  const waitsReceipt = (u) => /^receipt/.test(u.step || ''); // "receipt:15" - 15 kunlik obuna cheki kutilyapti

  bot.action(/^jy:([0-9a-f]{32})$/, async (ctx) => {
    const host = unseal(ctx.match[1]);
    const res = await juftlik.pair(ctx.user, host);
    if (res === 'adult') {
      return ctx.reply(ctx.user.age ? 'Bu boʻlim 18 yoshdan ochiq.' : 'Avval yoshingizni kiriting, keyin «Roziman»ni qayta bosing.', ctx.user.age ? {} : Markup.inlineKeyboard([btn('🎂 Yoshimni kiritish', 'agecheck')]));
    }
    await dropButtons(ctx);
    if (res !== 'ok') return ctx.reply({ own: 'Bu sizning havolangiz.', gone: 'Bu taklif eskirgan.', mine: 'Sizda allaqachon umumiy uy bor. Yangisini boshlash uchun avval eskisini yoping.', busy: 'Bu odamning uyi allaqachon band.', same: 'Siz allaqachon birgasiz 💞' }[res], html(Markup.inlineKeyboard([homeButton('🏡 Ochish')])));
    const mate = await db.getUser(host);
    await ctx.reply(`💞 <b>${esc(mate.name)} bilan uyingiz ochildi!</b>\nBirinchi narsani qoʻying 👇`, html(Markup.inlineKeyboard([homeButton('🏡 Uyimizni ochish')])));
    await send(host, `💞 <b>${esc(ctx.user.name)}</b> rozi boʻldi! Uyingiz ochildi.\nBirinchi narsani qoʻying 👇`, Markup.inlineKeyboard([homeButton('🏡 Uyimizni ochish')]));
  });
  bot.action('jn', async (ctx) => {
    await dropButtons(ctx);
    await ctx.reply('Xoʻp, bekor qilindi.');
  });

  bot.action('paycancel', async (ctx) => {
    await dropButtons(ctx);
    if (waitsReceipt(ctx.user)) await db.setUser(ctx.from.id, { step: null });
    await ctx.reply('Bekor qilindi.');
  });

  // Chekni adminlarga yuboradi, nechtasiga yetganini qaytaradi.
  async function showReceipt(r, ids) {
    const u = await db.getUser(r.user_id);
    const gift = r.gift && GIFTS[r.gift];
    const what = gift ? `Sovgʻa: ${gift.title} → ${adminLink(await db.getUser(r.peer_id))}` : `${r.top ? '🚀 Birinchi chiqish' : 'Obuna'}: ${subs.planOf(r).days} kun`;
    const sum = esc(gift ? gift.cost : subs.planOf(r).price);
    const auto = r.status === 'auto';
    const caption =
      `💰 <b>Chek №${r.id}</b>${auto ? ' · ✅ darrov ochildi' : ' · ⏳ ruxsatingizni kutyapti'}\nKimdan: ${adminLink(u)} (<code>${u.id}</code>)\n${what}\nSumma: <b>${sum}</b>\n` +
      `${r.reused ? '\n⚠️ Bu rasm avval ham yuborilgan!\n' : ''}\n${auto ? `Kartaga ${sum} tushganini tekshiring. Tushmagan yoki kam boʻlsa, bekor qiling.` : `Avval kartaga ${sum} tushganini bank ilovasida tekshiring.`}`;
    const extra = html({ caption, ...Markup.inlineKeyboard([btn(auto ? '✅ Pul tushgan' : '✅ Ruxsat berish', `payok:${r.id}`), btn(auto ? '❌ Bekor qilish' : '❌ Rad etish', `payno:${r.id}`)]) });
    let n = 0;
    for (const id of ids) {
      const sending = r.kind === 'photo' ? bot.telegram.sendPhoto(id, r.file_id, extra) : bot.telegram.sendDocument(id, r.file_id, extra);
      await sending.then(() => n++, (e) => console.error(`Chek ketmadi (${id}):`, e.message));
    }
    return n;
  }

  // Chekni darrov ochadi (ishonchli bo'lsa) va adminga ko'rsatadi. true - ochildi.
  async function openReceipt(r) {
    const peer = r.gift && (await love.matched(r.user_id, r.peer_id));
    const opened = (!r.gift || Boolean(peer)) && (await subs.trusted(r)) && (await subs.settle(r.id, 'auto'));
    if (opened) await (r.gift ? giveGift(r, peer) : r.top ? openTop(r.user_id) : openSub(r.user_id)).catch((e) => console.error('Toʻlov xabari ketmadi:', e.message));
    await showReceipt(opened ? { ...r, status: 'auto' } : r, adminIds);
    return opened;
  }

  async function openSub(id) {
    const { sub_until: until } = await db.getUser(id);
    await games.refresh(id);
    love.events.emit('pay', id, true);
    await send(id, `✅ <b>Chek qabul qilindi, obuna ochildi!</b> ${day(until)} gacha bemalol yozing.\n\n${quote('Admin toʻlovni keyin tekshiradi. Pul tushmagan boʻlsa, obuna bekor qilinadi.')}`);
  }

  async function openTop(id, checked = false) {
    const { top_until: until } = await db.getUser(id);
    love.events.emit('pay', id, true);
    await send(id, `🚀 <b>${checked ? 'Toʻlov tasdiqlandi' : 'Chek qabul qilindi'}, anketangiz endi birinchi chiqadi!</b> ${day(until)} gacha.${checked ? '' : `\n\n${quote('Admin toʻlovni keyin tekshiradi. Pul tushmagan boʻlsa, bekor qilinadi.')}`}`);
  }

  async function giveGift(r, peer) {
    const from = await db.getUser(r.user_id);
    const { title } = GIFTS[r.gift];
    love.events.emit('gift', r.user_id, r.peer_id);
    love.events.emit('pay', r.user_id, true);
    await send(r.peer_id, `🎁 <b>${esc(from.name)}</b> sizga ${title} sovgʻa qildi!`,
      Markup.inlineKeyboard([loveButton('Suhbatni ochish', `?chat=${seal(from.id)}`)]));
    await send(r.user_id, `✅ ${title} yetkazildi: ${esc(peer.name)} uni suhbatda koʻradi.`);
  }

  // Darrov ochilgan chek tekshirildi: pul tushgan yoki tushmagan.
  async function reviewReceipt(ctx, r, paid) {
    const done = await subs.review(r.id, paid);
    await dropButtons(ctx);
    if (!done) return ctx.reply('Bu chek allaqachon koʻrib chiqilgan.');
    if (paid) return ctx.reply(`Chek №${r.id}: toʻlov tasdiqlandi.`);
    await games.refresh(r.user_id);
    love.events.emit('pay', r.user_id, false);
    if (r.gift) love.events.emit('gift', r.user_id, r.peer_id);
    await send(r.user_id, `❌ Toʻlov kartaga tushmagani uchun ${r.gift ? `${GIFTS[r.gift].title} sovgʻasi` : r.top ? '«Birinchi chiqish»' : 'obuna'} bekor qilindi. Pul oʻtkazgan boʻlsangiz, /tolov orqali yozing.`, r.gift ? undefined : r.top ? topButton : buyButton);
    return ctx.reply(`Chek №${r.id}: bekor qilindi. Bu odamning keyingi cheklari darrov ochilmaydi, sizning ruxsatingizni kutadi.`);
  }

  async function takeReceipt(ctx, file, kind) {
    await db.setUser(ctx.from.id, { step: null });
    if (await subs.pendingOf(ctx.from.id)) return ctx.reply('⏳ Chekingiz adminda, tasdiqlanishini kuting.');
    const r = await subs.addReceipt(ctx.from.id, { fileId: file.file_id, uniqueId: file.file_unique_id, kind, days: Number(ctx.user.step.split(':')[1]) || null, top: ctx.user.step === 'receipt:top' });
    if (await openReceipt(r)) return;
    await ctx.reply(`✅ <b>Chek adminga yuborildi</b>\n${quote('Tasdiqlansa, sizga xabar keladi.')}`, html());
  }

  bot.action(/^pay(ok|no):(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    const approved = ctx.match[1] === 'ok';
    const r = await subs.receipt(Number(ctx.match[2]));
    if (r?.status === 'auto') return reviewReceipt(ctx, r, approved);
    if (r?.gift) return decideGift(ctx, r, approved);
    const done = r && (await subs.decide(r.id, approved));
    await dropButtons(ctx);
    if (!done) return ctx.reply('Bu chek allaqachon koʻrib chiqilgan.');
    const { sub_until: until, top_until: ahead } = await db.getUser(r.user_id);
    if (approved && r.top) await openTop(r.user_id, true);
    else if (approved) {
      await games.refresh(r.user_id);
      love.events.emit('pay', r.user_id, true);
      await send(r.user_id, `✅ <b>Toʻlov tasdiqlandi!</b> ${day(until)} gacha bemalol yozing.`);
    } else {
      love.events.emit('pay', r.user_id, false);
      await send(r.user_id, '❌ Toʻlov tasdiqlanmadi. Pul oʻtkazgan boʻlsangiz, toʻgʻri chekni qayta yuboring yoki /tolov orqali yozing.', r.top ? topButton : buyButton);
    }
    await ctx.reply(`Chek №${r.id}: ${approved ? `ruxsat berildi, ${day(r.top ? ahead : until)} gacha` : 'rad etildi'}.`);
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
      await giveGift(r, peer);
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
    if (!list.length) return ctx.reply('Tekshiriladigan chek yoʻq.');
    for (const r of list) await showReceipt(r, [ctx.from.id]);
  }
  bot.hears('/cheklar', showReceipts);

  bot.hears(/^\/karta(?:\s+([^]+))?$/, async (ctx) => {
    if (isAdmin(ctx.from.id)) await adminTools.saveCard(ctx, ctx.match[1] || '');
  });

  bot.hears(/^\/tolov(?:@\w+)?(?:\s+([^]+))?$/, async (ctx) => {
    if (!ctx.match[1]) return ctx.reply('Toʻlov boʻyicha muammoni shunday yozing:\n/tolov pul oʻtkazdim, lekin yozolmayapman');
    for (const id of adminIds) {
      await send(id, `🆘 Toʻlov: ${adminLink(ctx.user)} (<code>${ctx.from.id}</code>)\n${esc(cut(ctx.match[1], 1000))}`);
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

  // ---------- Tomosha ----------

  const watchButton = (text) => Markup.button.webApp(text, `${publicUrl}/app/oyinlar?jonli=1`);
  onMenu(MENU.WATCH, async (ctx) => {
    const n = (await koruvchi.list(ctx.from.id)).length;
    await ctx.reply(`👀 <b>Jonli oʻyinlar</b>\n\n${n ? `Hozir <b>${n} ta</b> doskada oʻyin ketyapti. Koʻrib turing va stiker bosing 👏` : 'Hozir doskalarda oʻyin yoʻq. Oʻzingiz boshlang, boshqalar sizni koʻrsin 👇'}\n${quote('Shaxmat, shashka, nardi, toʻrtta qator va besh qator koʻrinadi. Suhbat hech kimga koʻrinmaydi.')}`,
      html(Markup.inlineKeyboard([[n ? watchButton('👀 Koʻrish') : btn(MENU.HUMAN, 'odam')]])));
  });

  // ---------- Kunlik oʻyin ----------

  const dailyName = (kind) => kunlik.KINDS[kind].join(' ');
  const dailyButton = (r, text = '▶️ Doskani ochish') => Markup.button.webApp(text, `${publicUrl}/app/?kunlik=${r.id}`);
  const dailyRows = [Object.keys(kunlik.KINDS).map((kind) => btn(dailyName(kind), `ku:${kind}`))];
  async function showKunlik(ctx) {
    const list = await kunlik.list(ctx.from.id);
    const mine = list.filter((g) => g.state === 'mine').length;
    await ctx.reply(
      `📨 <b>Kunlik oʻyin: albatta odam bilan</b>\n\nHar yurishga <b>1 kun</b> vaqt. Raqib hozir onlayn boʻlmasa ham oʻynaysiz: u yursa, sizga yozaman.\n` +
        quote(list.length ? `Oʻyinlaringiz: <b>${list.filter((g) => g.state !== 'done').length}</b>${mine ? `\n⏳ Navbat sizda: <b>${mine}</b>` : ''}` : `Bir vaqtda ${kunlik.MOST} ta oʻyin boʻladi. Gʻalaba: +${rewards.PAY.win.coins} 🪙`) + '\n\nYangi oʻyin boshlash 👇',
      html(Markup.inlineKeyboard([...dailyRows, ...(list.length ? [[clubButton(mine ? `⏳ Navbat sizda (${mine})` : '📋 Oʻyinlarim', 'kunlik')]] : [])]))
    );
  }
  onMenu(MENU.KUNLIK, showKunlik);
  bot.action(/^ku:(chess|checkers)$/, async (ctx) => {
    const kind = ctx.match[1];
    const { state } = await kunlik.find(ctx.user, kind);
    if (state === 'started') return; // xabarni quyidagi 'start' yuboradi
    await ctx.reply(
      state === 'full' ? `Birdaniga ${kunlik.MOST} ta kunlik oʻyin boʻladi. Avval bittasini tugating.`
        : `📨 <b>${dailyName(kind)}: joyingiz tayyor</b>\n\n${quote('Kimdir qoʻshilishi bilan yozaman. Kutib oʻtirmang, boshqa oʻyin oʻynab turing.')}`,
      html(Markup.inlineKeyboard([[clubButton('📋 Oʻyinlarim', 'kunlik')]]))
    );
  });
  // Har oʻyinda bitta "navbat sizda" xabari turadi: yangisi kelsa eskisi oʻchadi.
  const dailyTold = new Map();
  async function tellDaily(r, id, text, button) {
    const key = `${r.id}:${id}`;
    const old = dailyTold.get(key);
    dailyTold.delete(key);
    if (old) bot.telegram.deleteMessage(id, old).catch(() => {});
    const m = await send(id, text, Markup.inlineKeyboard([[button]]));
    if (m && r.status === 'active') dailyTold.set(key, m.message_id);
  }
  const rivalName = async (r, c) => esc((await db.getUser(kunlik.idOf(r, c === 'w' ? 'b' : 'w'))).name);
  const daily24 = (fn) => (...args) => fn(...args).catch((e) => console.error('Kunlik oʻyin xabari ketmadi:', e.message));
  kunlik.events.on('start', daily24(async (r) => {
    for (const c of ['w', 'b']) {
      const id = kunlik.idOf(r, c);
      await tellDaily(r, id, `📨 <b>Raqib topildi!</b>\n\n<b>${dailyName(r.kind)}</b>, kunlik oʻyin\n${quote(`🆚 Raqib: <b>${await rivalName(r, c)}</b>\n🎨 Siz: ${SIDES[c]}\n⏳ Har yurishga 1 kun`)}\n\n${c === 'w' ? '<b>Birinchi siz yurasiz</b> 👇' : 'Birinchi raqib yuradi, keyin sizga yozaman.'}`, dailyButton(r));
    }
  }));
  kunlik.events.on('turn', daily24(async (r) => {
    const c = kunlik.turnOf(r);
    const id = kunlik.idOf(r, c);
    if (kunlik.online(r.id, id)) return;
    await tellDaily(r, id, `${kunlik.KINDS[r.kind][0]} <b>${await rivalName(r, c)} yurdi, navbat sizda!</b>\n${quote('Kunlik oʻyin: yurishga 1 kun vaqtingiz bor.')}`, dailyButton(r, '▶️ Yurish'));
  }));
  kunlik.events.on('warn', daily24(async (r) => {
    const c = kunlik.turnOf(r);
    const hours = Math.max(1, Math.round((r.turn_at + kunlik.TURN_MS - Date.now()) / 3600e3));
    await tellDaily(r, kunlik.idOf(r, c), `⏰ <b>${await rivalName(r, c)} yurishingizni kutyapti</b>\n${quote(`${dailyName(r.kind)}: ${hours} soat qoldi. Yurmasangiz, magʻlubiyat boʻladi.`)}`, dailyButton(r, '▶️ Yurish'));
  }));
  kunlik.events.on('end', daily24(async (r, got) => {
    for (const c of ['w', 'b']) {
      const id = kunlik.idOf(r, c);
      const head = r.status === 'cancelled' ? '🚫 Oʻyin bekor qilindi' : !r.winner ? '🤝 Durang' : r.winner === c ? '🏆 Siz yutdingiz!' : '😔 Siz yutqazdingiz';
      const why = r.reason === 'vaqt' ? '1 kun ichida yurilmadi' : REASONS[r.reason] || r.reason;
      await tellDaily(r, id, `<b>${head}</b> (${why})\n\n${quote(`📨 Kunlik ${dailyName(r.kind)}\n🆚 Raqib: <b>${await rivalName(r, c)}</b>${rewards.text(got?.[c])}`)}`, btn(`📨 Yangi kunlik ${dailyName(r.kind)}`, `ku:${r.kind}`));
    }
  }));

  // ---------- Ustozlar yoʻli, viloyatlar jangi ----------

  onMenu(MENU.USTOZ, async (ctx) => {
    const [chess, checkers] = await Promise.all(['chess', 'checkers'].map((k) => ustoz.at(ctx.from.id, k)));
    await ctx.reply(`🏅 <b>Ustozlar yoʻli</b>\n\n${ustoz.STEPS} ta kompyuter raqib 🤖, har biri oldingisidan kuchliroq. Yutsangiz, keyingisi ochiladi.\n${quote(`♟ Shaxmat: <b>${chess}/${ustoz.STEPS}</b>\n⚫ Shashka: <b>${checkers}/${ustoz.STEPS}</b>\n🎁 Oxirgi ustozni yengganga ${rewards.nameOf(...ustoz.LAST)}`)}`,
      html(Markup.inlineKeyboard([[clubButton('▶️ Yoʻlga chiqish', 'yol')]])));
  });
  onMenu(MENU.JANG, async (ctx) => {
    const v = await viloyat.view(ctx.user);
    const top = v.board.filter((r) => r.points).slice(0, 5).map((r) => `${MEDALS[r.place - 1] || `${r.place}.`} ${r.name} - ${r.points}`).join('\n');
    const mine = v.mine && v.board.find((r) => r.name === v.mine);
    await ctx.reply(`🗺 <b>Viloyatlar jangi</b>\n\nHar gʻalabangiz viloyatingizga ochko beradi. Dushanba kuni eng kuchli viloyat chiqadi.\n${quote(top || 'Bu hafta hali ochko yoʻq. Viloyatingizga birinchi ochkoni siz bering!')}\n\n${mine ? `Siz: <b>${v.mine}</b>, ${mine.place}-oʻrin. Oʻzingiz ${v.my} ochko berdingiz.` : 'Avval viloyatingizni tanlang 👇'}`,
      html(Markup.inlineKeyboard([[clubButton(mine ? '🗺 Jadvalni ochish' : '📍 Viloyatimni tanlash', 'jang')], [btn(MENU.HUMAN, 'odam')]])));
  });
  const jangSay = ({ first, table, people }) =>
    sendAll(people.map((p) => p.id), (id) => {
      const p = people.find((x) => x.id === id);
      const won = p.region === first;
      return [
        `🗺 <b>Viloyatlar jangi tugadi!</b>\n\n🏆 Gʻolib: <b>${first}</b>\n${quote(table.slice(0, 3).map((r, i) => `${MEDALS[i]} ${r.region} - ${r.points}`).join('\n'))}\n\n${won ? 'Bu sizning gʻalabangiz ham!' : `<b>${p.region}</b> ${p.place}-oʻrinda. Bu hafta oʻch olamizmi?`}${p.prize ? `\n🎁 Sizga sovrin: <b>+${p.prize} 🪙</b>` : ''}`,
        Markup.inlineKeyboard([clubButton('🗺 Yangi hafta jadvali', 'jang')]),
      ];
    });

  // ---------- Raqib topish ----------

  async function search(ctx, kind) {
    const result = await lobby.search(ctx.from.id, kind);
    if (result === 'playing') return sayPlaying(ctx);
    if (result === 'waiting') {
      await picture(ctx.from.id, katalog.imgOf(kind),
        `🔎 <b>${GAME[kind]}: raqib qidirilmoqda...</b>\n\n${katalog.info(kind).about}\n\n${quote('Onlayn odamlarga ham yozaman. 10 soniyada odam topilmasa, kompyuter raqib 🤖 qoʻshaman.')}\n\nKutmasdan u bilan boshlash ham mumkin 👇`,
        Markup.inlineKeyboard([
          Object.entries(LEVELS).map(([level, text]) => btn(text, `bot:${kind}:${level}`)),
          [watchButton('👀 Kutguncha oʻyin koʻrish')],
          ...(Object.hasOwn(kunlik.KINDS, kind) ? [[btn('📨 Kunlik oʻyin: albatta odam bilan', `ku:${kind}`)]] : []),
          [btn('✖️ Bekor qilish', 'stop')],
        ])
      );
    }
  }

  for (const kind of Object.keys(GAME)) onMenu(GAME[kind], (ctx) => search(ctx, kind));

  const anyone = async (ctx) => {
    const { state, table, kind } = await katalog.anyone(ctx.user);
    return kind ? search(ctx, kind) : table ? sayTable(ctx, { state, table }) : sayPlaying(ctx);
  };
  bot.action('odam', anyone);
  onMenu(MENU.HUMAN, anyone);
  bot.action(new RegExp(`^find:(${KIND})$`), (ctx) => search(ctx, ctx.match[1]));

  bot.action(new RegExp(`^bot:(${KIND}):(easy|medium|hard)$`), async (ctx) => {
    await dropButtons(ctx);
    if ((await lobby.withRobot(ctx.from.id, ctx.match[1], ctx.match[2])) === 'playing') await sayPlaying(ctx);
  });

  bot.action('stop', async (ctx) => {
    await lobby.cancel(ctx.from.id);
    // Qidiruv xabari rasmli: rasm ketmagan boʻlsa oddiy matn.
    await (ctx.callbackQuery.message?.photo ? ctx.editMessageCaption('Qidiruv bekor qilindi.') : ctx.editMessageText('Qidiruv bekor qilindi.')).catch(() => {});
  });

  // ---------- Oʻyin oynasini yopib ketganlar ----------

  const roomName = (r) => (r.seats ? `${r.rules.icon} ${r.rules.name}` : GAME[r.kind]);
  const roomButton = (r) => (r.seats ? Markup.inlineKeyboard([partyButton(r, '▶️ Davom ettirish')]) : boardButton(r));
  const replay = (r) => Markup.inlineKeyboard([[btn('🔁 Yana oʻynash', r.seats ? `pt:${r.kind}:${r.size}:1` : `find:${r.kind}`)], [btn('🎮 Boshqa oʻyin', 'menu')]]);
  const leftText = (r, how) => ({
    closed: `🚪 <b>${roomName(r)}</b>\nOʻyindan chiqdingiz, oʻyin yopildi.`,
    left: `🚪 <b>${roomName(r)}</b>\nStoldan chiqdingiz. Oʻrningizga hech kim oʻynamaydi.`,
  }[how]);
  away.setSay({
    warn: (id, r, sec) =>
      send(id, `🚪 <b>Oʻyindan chiqdingizmi?</b>\n\n${roomName(r)}: ${sec} soniyada qaytmasangiz, ${away.solo(r) ? 'oʻyin yopiladi' : r.seats ? 'stoldan chiqasiz' : 'yutqazgan boʻlasiz'}.`,
        Markup.inlineKeyboard([[roomButton(r).reply_markup.inline_keyboard[0][0]], [btn('🚪 Ha, chiqdim', `out:${r.id}`)]])),
    over: (id, r, how, message) => {
      if (how === 'closed' && !r.seats) askLater(id, r.kind);
      const text = leftText(r, how);
      if (!text) return message && bot.telegram.editMessageReplyMarkup(id, message, undefined, undefined).catch(() => {}); // natijasi alohida keladi
      return message ? bot.telegram.editMessageText(id, message, undefined, text, html(replay(r))).catch(() => {}) : send(id, text, replay(r));
    },
  });
  bot.action(/^out:(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    const room = games.get(ctx.match[1]) || party.get(ctx.match[1]);
    const how = room && (await away.quit(room, ctx.from.id));
    if (!how) return ctx.reply('Bu oʻyin allaqachon tugagan 👇', menuOf(ctx.from.id));
    if (how === 'closed' && !room.seats) askLater(ctx.from.id, room.kind);
    if (how !== 'lost') await ctx.reply(leftText(room, how), html(replay(room)));
  });

  // ---------- Robot bilan oʻynayotganga jonli raqib ----------

  swap.setSay({
    ask: (id, r) =>
      send(id, `🎉 <b>Jonli raqib bor!</b>\n\n${roomName(r)}: robot oʻrniga u bilan 0 dan oʻynaysizmi?`,
        Markup.inlineKeyboard([[btn('✅ Ha, oʻynayman', `vs:${r.id}:1`)], [btn('🤖 Robot bilan qolaman', `vs:${r.id}:0`)]])),
    over: (id, r) => send(id, '😔 Raqib javob bermadi. Oʻyiningiz robot bilan davom etadi, yana kimdir kelsa aytaman.', roomButton(r)),
  });
  bot.action(/^vs:(\w+):([01])$/, async (ctx) => {
    await dropButtons(ctx);
    const room = games.get(ctx.match[1]) || party.get(ctx.match[1]);
    const yes = ctx.match[2] === '1';
    const res = room ? await swap.answer(room, ctx.from.id, yes) : 'late';
    if (res === 'wait') return ctx.reply('⏳ Zoʻr! Raqib ham rozi boʻlsa, darrov ulayman.');
    if (res === 'late' || (yes && !res)) return ctx.reply('Raqib boshqa oʻyinga kirib ketdi.', menuOf(ctx.from.id));
    if (!yes) return ctx.reply('👌 Yaxshi, robot bilan davom etasiz.', room && (await roomButton(room)));
  });

  // ---------- Onlayn odamlarga taklif ----------

  const callName = (c) => (c.table ? `${c.table.rules.icon} ${c.table.rules.name}` : GAME[c.kind]);
  const callAgain = (c) => btn('🎮 Men ham oʻynayman', c.table ? `pk:${c.kind}` : `find:${c.kind}`);
  call.setSay({
    ask: (id, c) =>
      send(id, `🎮 <b>${callName(c)}</b>\n\n${c.table ? `Stolda boʻsh joy bor (${c.table.size} kishilik)` : 'Bir oʻyinchi raqib qidiryapti'}. Oʻynaysizmi?`,
        Markup.inlineKeyboard([[btn('✅ Oʻynayman', `cy:${c.code}:${c.kind}:${c.table?.size || 0}`), btn('✖️ Hozir emas', `cx:${c.code}`)], [btn('🔕 Taklif kelmasin', 'calls:1')]])),
    over: (id, message, c) =>
      bot.telegram.editMessageText(id, message, undefined, `🎮 <b>${callName(c)}</b>\nIstalgan payt oʻynashingiz mumkin 👇`, html(Markup.inlineKeyboard([callAgain(c)]))).catch(() => {}),
  });
  const gatherSay = (id, kind, size, { gift, back }) => {
    const { icon, name } = party.KINDS[kind];
    if (back) {
      return send(id, `👋 <b>Sizsiz zerikdik!</b>\n\n🎁 Sizni <b>+${gather.BACK} 🪙</b> kutyapti.\n${quote(`Bugungi oʻyin: ${icon} ${name}. Hozir hammani shunga chaqiryapman.`)}`,
        Markup.inlineKeyboard([[btn(`🎁 +${gather.BACK} 🪙 olish`, 'back')], [btn(`${icon} Oʻynash`, `pt:${kind}:${size}:1`)], [btn('🔕 Taklif kelmasin', 'calls:1')]]));
    }
    const chest = gift && rewards.chestAfter(gift.days);
    const soon = chest ? `\n🧰 Sandiqqa ${chest.day - gift.days} kun qoldi: ${chest.item}` : '';
    const prize = !gift ? '' : gift.days > 1
      ? `\n\n🔥 ${gift.days} kunlik olovingiz oʻchib qolmasin: bugun <b>+${gift.coins} 🪙</b>`
      : `\n\n🎁 Bugungi sovgʻangizni olmadingiz: <b>+${gift.coins} 🪙</b>`;
    return send(id, `🎉 <b>Birga oʻynaymiz!</b>\n\nBugungi oʻyin: ${icon} <b>${name}</b>\n${quote(`Har kuni ${gather.START} da hammani bitta oʻyinga chaqiraman, shunda jonli raqib koʻproq boʻladi.`)}${prize}${soon}`,
      Markup.inlineKeyboard([[btn('✅ Qoʻshilish', `pt:${kind}:${size}:1`)], ...(gift ? [[btn(`🎁 +${gift.coins} 🪙 olish`, 'gift')]] : []), [btn('🔕 Taklif kelmasin', 'calls:1')]]));
  };
  bot.action(/^cy:(\w+?)(?::([a-z]+):(\d+))?$/, async (ctx) => {
    await dropButtons(ctx);
    const seat = party.activeOf(ctx.from.id);
    if (games.activeOf(ctx.from.id)) return sayPlaying(ctx);
    if (seat) return sayTable(ctx, { state: 'seated', table: seat });
    const c = call.take(ctx.from.id, ctx.match[1]);
    if (c?.table) {
      const result = await party.join(ctx.from.id, c.table.id);
      if (result.state !== 'gone') return sayTable(ctx, result);
      // Oʻyin robot bilan boshlanib ketgan: robotning joyi shu odamga.
      const { state, table } = await party.replace(ctx.from.id, c.table.id);
      if (state === 'ok') return ctx.reply(`🎮 <b>${callName(c)}: joyingiz tayyor!</b>\n${quote(party.present(table).length < 2 ? 'Raqibingiz kutyapti. Kirishingiz bilan oʻyin 0 dan boshlanadi.' : 'Oʻyin boshlangan, hozir oʻrningizga kompyuter yurib turibdi. Kirsangiz, oʻzingiz davom ettirasiz.')}`, html(Markup.inlineKeyboard([partyButton(table, '▶️ Oʻyinga kirish')])));
      if (state !== 'gone') return sayTable(ctx, { state, table });
    } else if (c) {
      const state = await lobby.meet(ctx.from.id, c.host, c.kind);
      if (state === 'playing') return sayPlaying(ctx);
      if (state === 'started') return;
    }
    // Raqib band boʻlib qolgan: quruq qaytarmaymiz, darrov boshqa raqib qidiramiz.
    const [, , kind, size] = ctx.match;
    if (Object.hasOwn(GAME, kind || '')) return search(ctx, kind);
    if (party.KINDS[kind]?.sizes.includes(Number(size))) return sayTable(ctx, await party.find(ctx.from.id, kind, Number(size)));
    return ctx.reply('Raqib band boʻlib qoldi. Oʻyinni tanlang, yangisini topaman 👇', menuOf(ctx.from.id));
  });
  bot.action(/^cx:(\w+)$/, async (ctx) => {
    call.take(ctx.from.id, ctx.match[1]);
    call.rest(ctx.from.id);
    await ctx.editMessageText('👌 Yaxshi, bir soat bezovta qilmayman.').catch(() => {});
  });
  const callsButton = (u) => btn(u.call_off ? '🔔 Oʻyin takliflarini yoqish' : '🔕 Oʻyin takliflarini oʻchirish', `calls:${u.call_off ? 0 : 1}`);
  bot.action(/^calls:([01])$/, async (ctx) => {
    await dropButtons(ctx);
    const off = Number(ctx.match[1]);
    await db.setUser(ctx.from.id, { call_off: off });
    await ctx.reply(off ? '🔕 Oʻyin takliflari endi kelmaydi. Profil boʻlimidan qayta yoqasiz.' : '🔔 Kimdir raqib qidirsa, sizga yozaman.', html(Markup.inlineKeyboard([callsButton({ call_off: off })])));
  });

  onMenu(MENU.TOUR, showTour);
  bot.action(/^pt:(?:([a-z]+):)?(\d+):([01])$/, async (ctx) => {
    const kind = ctx.match[1] || 'durak'; // eski xabarlardagi tugmalarda o'yin nomi yo'q
    const size = Number(ctx.match[2]);
    if (!Object.hasOwn(party.KINDS, kind) || !party.KINDS[kind].sizes.includes(size)) return;
    await sayTable(ctx, await (ctx.match[3] === '1' ? party.find : party.create)(ctx.from.id, kind, size));
  });
  const showKind = (ctx, kind) => {
    const { icon, name, about } = party.KINDS[kind];
    return picture(ctx.from.id, katalog.imgOf(`p:${kind}`), `${icon} <b>${name}</b>\n\n${quote(about)}\n\n🎲 Tasodifiy odamlar bilan yoki 👫 doʻstlaringizni chaqirib oʻynang.`, partySizes(kind));
  };
  bot.action(/^pk:([a-z]+)$/, (ctx) => Object.hasOwn(party.KINDS, ctx.match[1]) && showKind(ctx, ctx.match[1]));
  for (const kind of Object.keys(party.KINDS)) {
    onMenu(partyLabel(kind), (ctx) => {
      const t = party.activeOf(ctx.from.id);
      return t ? sayTable(ctx, { state: 'seated', table: t }) : showKind(ctx, kind);
    });
  }
  bot.action('ptleave', async (ctx) => {
    await dropButtons(ctx);
    const was = party.activeOf(ctx.from.id);
    await party.leave(ctx.from.id);
    await ctx.reply(was ? 'Stoldan chiqdingiz.' : 'Siz hech qaysi stolda emassiz.', menuOf(ctx.from.id));
  });

  // Rasmli menyu: har bir oʻyin oʻz ekrani bilan koʻrinadi.
  const showGames = (ctx) => picture(ctx.from.id, 'oyinlar', `🎮 <b>${katalog.COUNT} xil oʻyin, hammasi rasmi bilan</b>\n\n${quote('Rasmga qarab tanlaysiz: qanday oʻyin ekani va nima qilinishi yozilgan.')}`,
    Markup.inlineKeyboard([[gamesButton('🎮 Rasmli menyuni ochish')], [btn(MENU.HUMAN, 'odam')], ...pairs([katalog.TOP, ...katalog.LIST].map(({ key, title }) => gamesButton(title, key)))]));
  onMenu(MENU.GAMES, showGames);
  onMenu('/oyinlar', showGames);
  for (const key of ['top', ...katalog.GROUPS.map(([k]) => k)]) {
    const g = groupOf(key);
    onMenu(headOf(g), (ctx) => picture(ctx.from.id, `tur-${key}`, `<b>${g.title}</b>\n${g.note}\n\n${quote(g.games.map((x) => `${x.icon} <b>${x.name}</b>: ${x.what}`).join('\n'))}`,
      Markup.inlineKeyboard([[gamesButton('🖼 Rasmlari bilan ochish', key)]])));
  }

  const showParty = (ctx) => {
    const t = party.activeOf(ctx.from.id);
    if (t) return sayTable(ctx, { state: 'seated', table: t });
    return picture(ctx.from.id, 'davra', '🎉 <b>Davra oʻyinlari</b>\n\nBitta stolda bir necha kishi.\nQaysi birini oʻynaymiz? 👇', partyKinds());
  };
  onMenu(MENU.PARTY, showParty);
  onMenu('👥 3-4 kishilik durak', showParty); // eski klaviatura
  bot.action('pk', showParty);
  // Bir kishilik o'yinlar raqibsiz: tugma to'g'ridan-to'g'ri o'yinni ochadi.
  const showSolo = (ctx) =>
    picture(ctx.from.id, 'yakka', `🌸 <b>Bir kishilik oʻyinlar</b>\n\nRaqib kutmaysiz, xohlagan vaqtda oʻynaysiz.\n${quote(`Har bosqichga +${yakka.WIN} 🪙, har oʻninchisiga +${yakka.TENTH} 🪙\n🐱 Mushukchangizni har kuni boqing`)}`,
      Markup.inlineKeyboard(pairs(yakka.KINDS.map((kind) => Markup.button.webApp(yakka.NAMES[kind].join(' '), `${publicUrl}/app/yakka?g=${kind}`)))));
  onMenu(MENU.SOLO, showSolo);
  onMenu('/yakka', showSolo);
  onMenu(MENU.COUPLE, showCouple);
  onMenu('/uy', showCouple);
  onMenu(MENU.PUZZLE, async (ctx) => {
    const p = await puzzle.view(ctx.from.id);
    await picture(ctx.from.id, 'jumboq',
      p.solved
        ? `✅ <b>Bugungi jumboqni yechgansiz!</b>\n${quote(`🔥 Ketma-ket: <b>${p.streak} kun</b>\nErtaga yangisi chiqadi.`)}`
        : `♟ <b>Kunlik jumboq</b>\n\nBitta yurishda mot qiling.\n${quote(`🎁 Birinchi urinishda topsangiz: <b>+${p.prize[0]} 🪙</b>${p.streak ? `\n🔥 Ketma-ket ${p.streak} kun, uzib qoʻymang!` : ''}`)}`,
      Markup.inlineKeyboard([clubButton(p.solved ? '👀 Yechimni koʻrish' : '🧩 Yechish', 'puzzle')])
    );
  });
  onMenu(MENU.GIFT, showGift);
  onMenu('🎁 Kunlik sovgʻa', showGift); // eski klaviatura
  bot.action('gift', showGift);
  bot.action('back', async (ctx) => {
    const coins = await gather.welcome(ctx.from.id);
    await ctx.reply(coins ? `🎁 <b>+${coins} 🪙</b> hisobingizga tushdi. Xush kelibsiz! Oʻyinni tanlang 👇` : 'Bu sovgʻani olgansiz ✅', html(menuOf(ctx.from.id)));
  });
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
  bot.action(/^f([yn]):(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    const from = idFrom(ctx.match[2]);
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
        ? `✅ <b>Siz turnirdasiz!</b>\n${quote('Boʻsh raqib chiqishi bilan oʻyin boshlanadi, chiqmasa kompyuter 🤖 bilan oʻynaysiz.')}`
        : `✅ <b>Yozildingiz!</b>\n${quote(`${t.today ? 'Bugun' : 'Ertaga'} ${tour.START} da kutamiz. 15 daqiqa oldin eslataman.`)}`,
      html(t.live ? tourButtons : {})
    );
  });

  bot.action('tleave', async (ctx) => {
    await dropButtons(ctx);
    await tour.leave(ctx.from.id);
    await ctx.reply('Turnirda sizga yangi oʻyin berilmaydi. Qaytmoqchi boʻlsangiz:', joinButton);
  });

  bot.action('ttable', async (ctx) => {
    await ctx.reply(`📊 <b>Turnir jadvali</b>\n\n${quote(tourTable(await tour.table(tour.currentDay()), ctx.from.id))}`, html());
  });

  bot.action(/^tbell:([01])$/, async (ctx) => {
    await dropButtons(ctx);
    const on = Number(ctx.match[1]);
    await db.setUser(ctx.from.id, { tour_notify: on });
    await ctx.reply(on ? '🔔 Har kuni turnirdan 15 daqiqa oldin eslataman.' : '🔕 Eslatma oʻchirildi.');
  });

  onMenu(MENU.FRIEND, (ctx) =>
    ctx.reply(
      `👫 <b>Doʻst bilan oʻyin</b>\n${quote('Oʻyinni tanlang, sizga taklif havolasini beraman. Uni doʻstingizga yuborasiz.')}`,
      html(Markup.inlineKeyboard(pairs(katalog.topFirst([...Object.keys(GAME), ...Object.keys(party.KINDS).map((k) => `p:${k}`)])
        .map((id) => btn(labelOf(id), id.startsWith('p:') ? `pk:${id.slice(2)}` : `inv:${id}`)))))
    )
  );

  onMenu(MENU.LOCAL, (ctx) => {
    const open = (kind) => Markup.button.webApp(GAME[kind], `${publicUrl}/app/?local=${kind}`);
    return ctx.reply(
      `📱 <b>Bitta telefonda</b>\n${quote('Ikki kishi navbatma-navbat oʻynaydi, vaqt va reytingsiz.')}\n\nOʻyinni tanlang 👇`,
      html(Markup.inlineKeyboard(pairs(katalog.topFirst(Object.keys(GAME)).filter((kind) => !KINDS[kind].hidden).map(open))))
    );
  });

  bot.action(new RegExp(`^inv:(${KIND})$`), async (ctx) => {
    const kind = ctx.match[1];
    const link = `https://t.me/${ctx.me}?start=g_${await lobby.invite(ctx.from.id, kind)}`;
    const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(`${GAME[kind]} o'ynaymizmi?`)}`;
    await ctx.reply(
      `<b>${GAME[kind]}: taklif tayyor!</b>\n\nShu havolani doʻstingizga yuboring:\n${link}\n\n${quote('⏳ 24 soat amal qiladi.')}`,
      html({ ...Markup.inlineKeyboard([Markup.button.url('📤 Yuborish', share)]), link_preview_options: { is_disabled: true } })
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
    let text = `<b>🏆 Haftalik liga</b>\n${quote(`${top.map((r) => `${MEDALS[r.place - 1] || `${r.place}.`} ${r.icon} ${esc(r.name)} - <b>${r.points}</b>`).join('\n') || 'Bu hafta hali hech kim ochko olmadi. Birinchi boʻling!'}${mine && mine.place > 10 ? `\n...\n${mine.place}. Siz - <b>${mine.points}</b>` : ''}`)}\n\n`;
    for (const kind of Object.keys(GAME)) {
      const rows = await db.all(
        `SELECT name, ${kind} AS r FROM oyin_users u WHERE banned = 0
           AND EXISTS (SELECT 1 FROM oyin_games g WHERE g.kind = ? AND g.status = 'done' AND min(g.white, g.black) > 0 AND (g.white = u.id OR g.black = u.id))
         ORDER BY ${kind} DESC LIMIT 5`,
        kind
      );
      if (rows.length) text += `<b>${GAME[kind]}</b>\n${quote(rows.map((u, i) => `${MEDALS[i] || `${i + 1}.`} ${esc(u.name)} - <b>${u.r}</b>`).join('\n'))}\n\n`;
    }
    await ctx.reply(text, html(Markup.inlineKeyboard([clubButton('🏆 Liga va sovrinlar', 'league')])));
  });

  // ---------- Tanishuv anketasi ----------

  // Hali o'ynalmagan o'yinlar (1200) ko'rsatilmaydi.
  const ratings = (u) =>
    Object.keys(GAME).filter((k) => u[k] !== 1200).map((k) => `${GAME[k].split(' ')[0]} ${u[k]}`).join(' · ') || '🎮 Reyting: 1200';

  const card = (u) =>
    `<b>${esc(u.name)}</b>${u.verified ? ' ✅' : ''}, ${u.age} yosh\n${GENDERS[u.gender]} · 📍 ${esc(u.city)}\n${ratings(u)}${u.about && !aloqa.contact(u.about) ? `\n\n${quote(esc(u.about))}` : ''}`;

  const sendCard = (id, u, text, extra) =>
    u.photo
      ? bot.telegram.sendPhoto(id, u.photo, html({ caption: text, ...extra })).catch((e) => console.error('Anketa ketmadi:', e.message))
      : send(id, text, extra);

  const choices = (prefix, map) => Markup.inlineKeyboard(Object.entries(map).map(([k, v]) => btn(v, `${prefix}:${k}`)));

  const QUESTIONS = {
    age: (ctx) => ctx.reply(`🎂 <b>Yoshingiz nechada?</b>\nRaqam bilan yozing, masalan: 21\n\n${quote('Tanishuv boʻlimi faqat 18 yoshdan kattalar uchun.')}`, html()),
    gender: (ctx) => ctx.reply('👤 <b>Jinsingiz?</b>', html(choices('gender', GENDERS))),
    want: (ctx) => ctx.reply('💘 <b>Kimlar bilan tanishmoqchisiz?</b>', html(choices('want', WANTS))),
    city: (ctx) => ctx.reply('📍 <b>Qaysi viloyatdansiz?</b>', html(Markup.inlineKeyboard(region.LIST.map((x, i) => btn(x, `reg:${i}`)), { columns: 2 }))),
    about: (ctx) => ctx.reply('✍️ <b>Oʻzingiz haqingizda qisqacha yozing</b>\n300 belgigacha.', html()),
    sub_age: (ctx) => ctx.reply(AGE_TEXT, html()),
    age_only: (ctx) => ctx.reply(AGE_TEXT, html()),
    receipt: (ctx) => ctx.reply('📷 Toʻlov cheki skrinshotini rasm qilib yuboring. Fikringizdan qaytsangiz, menyudan boshqa boʻlimni tanlang.'),
    avatar: (ctx) => ctx.reply('📷 Doskada koʻrinadigan rasmingizni yuboring:'),
    avatar_age: (ctx) => ctx.reply(`🎂 <b>Yoshingiz nechada?</b>\nRaqam bilan yozing, masalan: 21\n\n${quote('Rasm qoʻyish 18 yoshdan ochiq.')}`, html()),
    photo: (ctx) => ctx.reply('📷 <b>Rasmingizni yuboring</b>', html(Markup.inlineKeyboard([btn('Oʻtkazib yuborish', 'nophoto')]))),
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
    await games.refresh(ctx.from.id);
    await ctx.reply('✅ <b>Anketangiz tayyor!</b>\nEndi boshqalarga koʻrinadi.', html(menuOf(ctx.from.id)));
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

  bot.action(/^reg:(\d+)$/, async (ctx) => {
    const where = region.LIST[ctx.match[1]];
    if (ctx.user.step !== 'city' || !where) return;
    await dropButtons(ctx);
    await ask(ctx, 'about', { city: where, region: where });
  });

  // Admin tayyorlagan anketaga egasining javobi.
  bot.action(/^dr:(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    if (isAdmin(ctx.from.id) || minor(ctx.user) || hasForm(ctx.user)) return undefined;
    const d = await drafts.agree(ctx.match[1], ctx.from.id);
    if (!d) return ctx.reply(DRAFT_GONE);
    for (const id of adminIds) await adminTools.draftCard(id, d);
    return ctx.reply('✅ Rahmat! Admin koʻrib chiqadi, tayyor boʻlsa sizga yozamiz.');
  });
  bot.action(/^drno:(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    await drafts.drop(ctx.match[1]);
    await ctx.reply('Anketa oʻchirildi.', menuOf(ctx.from.id));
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
      [btn('❤️ Tanishish', `like:${seal(id)}`), btn('➡️ Keyingisi', `skip:${seal(id)}`)],
      [btn('🚫 Shikoyat', `rep:${seal(id)}`)],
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
    const buttons = likeButtons(u.id);
    return sendCard(ctx.from.id, u, card(u), { ...buttons, protect_content: true }); // saqlab va uzatib boʻlmaydi
  }

  // Natija: 'match' | 'liked' | 'repeat' | 'gone'
  async function like(me, id, sup = false) {
    const u = await db.getUser(id);
    if (!u || !u.visible || u.banned || u.gone || (await db.blocked(me.id, id))) return 'gone';
    const before = await db.one('SELECT val FROM oyin_likes WHERE from_id = ? AND to_id = ?', me.id, id);
    if (before?.val === 1) return 'repeat';
    if (!(await subs.useLike(me.id))) return 'limit';
    await db.run('INSERT OR REPLACE INTO oyin_likes VALUES (?, ?, 1)', me.id, id);
    if (await db.one('SELECT 1 FROM oyin_likes WHERE from_id = ? AND to_id = ? AND val = 1', id, me.id)) {
      // Telegram profili hech kimga ko'rsatilmaydi: suhbat ilova ichida.
      const tell = (to, x) =>
        send(to, `🎉 Siz va <b>${esc(x.name)}</b> bir-biringizga yoqdingiz!\n${quote('🔐 Telefon, manzil va karta raqamingizni yozmang\n✅ Suhbatga ruxsat bering: ikkalangiz ham bersangiz, yozishasiz')}`, Markup.inlineKeyboard([loveButton('🔐 Ruxsat berish', `?chat=${seal(x.id)}`)]));
      await tell(me.id, u);
      await tell(id, me);
      return 'match';
    }
    // Rasm Telegramga yuborilmaydi: uni faqat ilovada koʻradi.
    const { inline_keyboard: rows } = likeButtons(me.id).reply_markup;
    await send(id, `${sup ? '⭐ <b>Super like!</b> Siz juda yoqib qoldingiz' : '💌 <b>Siz bilan tanishmoqchi</b>'}:\n\n${card(me)}`, Markup.inlineKeyboard([...rows, [loveButton(me.photo ? '🖼 Rasmini ilovada koʻrish' : '💘 Ilovada koʻrish', '?tab=matches')]]));
    return 'liked';
  }

  const LIKE_TEXT = {
    liked: '❤️ Yuborildi. U ham yoqtirsa, ruxsat berib yozishasiz.',
    repeat: 'Siz allaqachon taklif yuborgansiz, javobni kuting.',
    gone: 'Bu anketa endi mavjud emas.',
    limit: `🔒 ${subs.FREE_LIKES} ta bepul ❤️ tugadi. Obuna bilan ❤️ cheksiz:\n${subs.LIST}`,
  };
  const tellLike = (ctx, text) => text && ctx.reply(text, text === LIKE_TEXT.limit ? buyButton : undefined);

  onMenu(MENU.DATING, (ctx) =>
    picture(ctx.from.id, 'tanishuv',
      `💘 <b>Tanishuv</b> (18+)\n\n${quote('👀 Anketalarni suring\n❤️ Yoqqanini belgilang\n🔐 Ikkalangizga ham yoqsa, ruxsat berib yozishasiz')}\n\n<i>Telegram profilingiz hech kimga koʻrinmaydi.</i>`,
      Markup.inlineKeyboard([[loveButton('💘 Tanishuvni ochish')], [btn('👤 Botning oʻzida koʻrish', 'datebot')]])
    )
  );

  bot.action('datebot', async (ctx) => {
    if (await canDate(ctx)) await browse(ctx);
  });

  bot.action(/^like:(\w+)$/, async (ctx) => {
    if (!(await canDate(ctx))) return;
    await dropButtons(ctx);
    const result = await like(ctx.user, idFrom(ctx.match[1]));
    await tellLike(ctx, LIKE_TEXT[result]);
    if (result === 'limit') return;
    if (!live.partnerOf(ctx.from.id)) await browse(ctx);
  });

  bot.action(/^skip:(\w+)$/, async (ctx) => {
    if (!(await canDate(ctx))) return;
    await dropButtons(ctx);
    await db.run('INSERT OR IGNORE INTO oyin_likes VALUES (?, ?, -1)', ctx.from.id, idFrom(ctx.match[1]));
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

  const writeHint = (u, peer) => {
    if (subs.writesFree(u)) return 'Matn, ovozli xabar yoki stiker yuboring';
    if (subs.msgsLeft(u, peer)) return `${subs.msgsLeft(u, peer)} ta xabar bepul, keyin obuna bilan (${subs.FROM})`;
    return `Xabar yozish - obuna bilan (${subs.FROM})`;
  };

  async function goLive(ctx) {
    if (!(await canDate(ctx))) return;
    const { state, partner } = await live.start(ctx.user);
    if (state === 'chatting') {
      await ctx.reply('Siz hozir suhbatdasiz. Yozavering 👇', liveMenu);
    } else if (state === 'waiting') {
      await ctx.reply(
        `📡 <b>Siz efirdasiz!</b>\n${quote('Mos suhbatdosh kirishi bilan ulayman (10 daqiqagacha).')}`,
        html(Markup.inlineKeyboard([btn('✖️ Efirdan chiqish', 'livestop')]))
      );
    } else {
      for (const [id, u] of [[ctx.from.id, partner], [partner.id, ctx.user]]) {
        await send(
          id,
          `📡 <b>Suhbatdosh topildi!</b>\n\n${card(u)}\n\n💬 ${writeHint(id === partner.id ? partner : ctx.user, u)}\n💘 Oʻyinga chaqiring\n❤️ Ikkalangiz ham bossangiz, ilovada suhbat ochiladi\n\n` +
            '<i>Telegram profilingiz koʻrinmaydi. Shikoyat qilinsa, soʻnggi xabarlar adminga boradi.</i>',
          liveMenu
        );
      }
    }
  }

  onMenu(MENU.LIVE, async (ctx) => {
    if (!(await canDate(ctx))) return;
    if (live.partnerOf(ctx.from.id)) return goLive(ctx);
    await picture(ctx.from.id, 'efir',
      `📡 <b>Efirda tanishish</b> (18+)\n\n${quote('🔴 <b>Video efir</b>\nOʻzingiz efir qilasiz yoki efirdagilarni birma-bir koʻrasiz. Yoqmasa, keyingisiga oʻtasiz.\n\n💬 <b>Yozishib tanishish</b>\nBot sizni onlayn odam bilan ulaydi.')}`,
      Markup.inlineKeyboard([[loveButton('🔴 Video efir', '?tab=live')], [btn('💬 Yozishib tanishish', 'live')]])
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
      `💘 <b>Nima oʻynaysiz?</b>\n${quote('Yutqazgan yutganning savoliga javob beradi.')}`,
      html(gameButtons('duel'))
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
      `💘 <b>${esc(ctx.user.name)}</b> sizni oʻyinga chaqiryapti: ${GAME[kind]}\n${quote('Yutqazgan yutganning savoliga javob beradi!')}`,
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
    await ctx.editMessageText(text, html(buttons)).catch(() => {});
  });

  bot.action(/^q:(\d+)$/, async (ctx) => {
    await dropButtons(ctx);
    const question = DUEL_QUESTIONS[ctx.match[1]];
    const partner = live.partnerOf(ctx.from.id);
    if (!question || !live.takeAsk(ctx.from.id)) return ctx.reply('Bu savol eskirgan.');
    live.note(ctx.from.id, `[savol] ${question}`);
    live.allowAnswer(partner);
    await send(partner, `❓ <b>${esc(ctx.user.name)} soʻrayapti:</b>\n\n${quote(question)}\n\nJavobingizni yozing yoki ovozli yuboring 👇`, liveMenu);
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
    if (id === ctx.from.id || !(await db.getUser(id))) return;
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

  bot.action(/^rep:(\w+)$/, async (ctx) => {
    await dropButtons(ctx);
    await report(ctx, idFrom(ctx.match[1]), 'Anketa');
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
    like, payCards, quitLive, befriend, askRematch, checkers: adminIds.length, friendsNow, callToGame, callToTable, link: botLink, coupleNews, coupleAsk: (me, id) => askCouple(id, me),
    report: (me, id, note) => report(asCtx(me), id, note),
    goLive: (me) => goLive(asCtx(me)),
    notifyMessage: (me, id, sealed, kind) =>
      send(id, kind === 'game' ? `🎲 <b>${esc(me.name)}</b> sizni oʻyinga chaqiryapti!` : kind === 'voice' ? `🎤 <b>${esc(me.name)}</b> sizga ovozli xabar yubordi.` : kind === 'pic' ? `📷 <b>${esc(me.name)}</b> sizga rasm yubordi.` : kind === 'allowed' ? `🔐 <b>${esc(me.name)}</b> siz bilan suhbatga ruxsat berdi. Siz ham ruxsat bersangiz, yozishasiz.` : kind === 'opened' ? `✅ <b>${esc(me.name)}</b> ham ruxsat berdi. Endi yozishsangiz boʻladi!` : `💬 <b>${esc(me.name)}</b> sizga yozdi.`,
        Markup.inlineKeyboard([loveButton('Ochish', `?chat=${sealed}`)])),
    // Ilovadan kelgan chek: Telegramga yuklab file_id olinadi va adminlarga ko'rsatiladi.
    submitReceipt: async (me, buffer, { pdf, uniqueId, gift, peerId, days, top }) => {
      const m = pdf
        ? await bot.telegram.sendDocument(me.id, { source: buffer, filename: 'chek.pdf' }, { disable_notification: true, caption: 'Yuborgan chekingiz' })
        : await bot.telegram.sendPhoto(me.id, { source: buffer }, { disable_notification: true, caption: 'Yuborgan chekingiz' });
      const fileId = pdf ? m.document.file_id : m.photo.at(-1).file_id;
      const r = await subs.addReceipt(me.id, { fileId, uniqueId, kind: pdf ? 'document' : 'photo', gift, peerId, days, top });
      if (waitsReceipt(me)) await db.setUser(me.id, { step: null });
      return openReceipt(r);
    },
    // Selfi adminga anketadagi rasmlar bilan birga boradi, boshqa hech kimga ko'rsatilmaydi.
    submitSelfie: async (me, buffer) => {
      const check = await match.submitCheck(me.id, await social.savePhoto(me.id, buffer));
      if (!check) return;
      const auto = await match.autoCheck(check, me);
      if (auto) await send(me.id, '✅ Anketangizga ✓ belgisi qoʻyildi! Admin selfingizni keyin koʻradi: rasmingizga mos kelmasa, belgi olinadi.');
      await showCheck({ ...check, status: auto ? 'auto' : 'pending' }, adminIds);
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
    showPics: async (files) => {
      for (const id of adminIds) for (const f of files) await bot.telegram.sendPhoto(id, f, { caption: '🚨 Shikoyatdagi rasm' }).catch((e) => console.error('Rasm ketmadi:', e.message));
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
    const caption = `🪪 <b>Tasdiqlash №${c.id}</b>\n${adminLink(u)} (<code>${u.id}</code>), ${GENDERS[u.gender]}, ${u.age} yosh\nSoʻralgan holat: ${c.pose}\n\n${c.status === 'auto' ? '✓ belgisi avtomatik berildi. ' : ''}Shu selfi yuqoridagi anketa rasmidagi odammi va holat toʻgʻrimi?`;
    for (const id of ids) {
      const fail = (e) => console.error(`Selfi ketmadi (${id}):`, e.message);
      await bot.telegram.sendPhoto(id, u.photo, { caption: 'Anketadagi rasm' }).catch(fail);
      await bot.telegram.sendPhoto(id, c.file_id, html({ caption, ...Markup.inlineKeyboard(c.status === 'auto' ? [btn('👍 Toʻgʻri', `vok:${c.id}`), btn('❌ Belgini olish', `vno:${c.id}`)] : [btn('✅ Tasdiqlash', `vok:${c.id}`), btn('❌ Rad etish', `vno:${c.id}`)]) })).catch(fail);
    }
  }
  bot.action(/^v(ok|no):(\d+)$/, async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    await dropButtons(ctx);
    const ok = ctx.match[1] === 'ok';
    const had = (await db.one('SELECT u.verified FROM oyin_checks c JOIN oyin_users u ON u.id = c.user_id WHERE c.id = ?', Number(ctx.match[2])))?.verified;
    const c = await match.decideCheck(Number(ctx.match[2]), ok);
    if (!c) return ctx.reply('Bu soʻrov koʻrib chiqilgan yoki odam rasmini almashtirgan.');
    // Belgisi allaqachon bor odamga ikkinchi marta yozilmaydi.
    if (!ok || !had) await send(c.user_id, ok
      ? '✅ Tasdiqlandingiz! Anketangizda endi «haqiqiy odam» belgisi turadi.'
      : '❌ Selfi tasdiqlanmadi. Yuzingiz aniq koʻrinsin, soʻralgan holatda va anketadagi rasm oʻzingizniki boʻlsin. 10 daqiqadan keyin qayta yuborsangiz boʻladi.',
    Markup.inlineKeyboard([loveButton('💘 Profilni ochish', '?tab=profile')]));
    love.events.emit('check', c.user_id);
    return ctx.reply(`Tasdiqlash №${c.id}: ${ok ? 'belgi berildi' : 'belgi yoʻq, rad etildi'}.`);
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
      stream.stop(id);
    }
    await games.refresh(id); // ochiq oynalari ham yopiladi
    await ctx.reply(`${id}: ${banned ? 'bloklandi' : 'blokdan chiqarildi'}.`);
  }

  bot.action(/^ban:(\d+)$/, (ctx) => setBan(ctx, Number(ctx.match[1]), true));
  bot.hears(/^\/(ban|unban) (\d+)$/, (ctx) => setBan(ctx, Number(ctx.match[2]), ctx.match[1] === 'ban'));

  const adminTools = admin.setup(bot, { Markup, btn, esc, html, day, isAdmin, onMenu, adminLink, setBan, giveSub, showReceipts, showChecks, adminIds, link: botLink, sendCard, openDraft });

  // ---------- Doskadagi rasm ----------

  bot.action('avatar', async (ctx) => {
    const u = ctx.user;
    await ctx.reply(
      `🖼️ <b>Oʻyin paytida ismingiz yonida nima koʻrinsin?</b>\n\n${quote('Rasm faqat ikkala oʻyinchi ham 18+ boʻlsa koʻrinadi, aks holda figura chiqadi.')}`,
      html(Markup.inlineKeyboard([
        [btn('👦 Odamcha', 'fig:m'), btn('👧 Qizcha', 'fig:f')],
        [btn('📷 Rasm qoʻyish', 'avset')],
        ...(u.avatar ? [[btn('🗑 Rasmni olib tashlash', 'avdel')]] : []),
      ]))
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
    const sub = subs.active(u) ? `💬 Obuna: ${day(u.sub_until)} gacha` : `💬 Obuna yoʻq. Bepul qoldi: ❤️ ${subs.likesLeft(u)} ta, xabar ${subs.girl(u) ? 'cheksiz' : `${subs.msgsLeft(u)} ta`}`;
    const buy = [btn(subs.active(u) ? '💬 Obunani uzaytirish' : `💬 Obuna - ${subs.FROM}`, 'buy')];
    const lvl = rewards.level(u.xp);
    const got = (await rewards.badges(u)).filter((b) => b.got).map((b) => b.icon).join(' ');
    const stats = `${lvl.icon} ${lvl.name} · ${u.coins} 🪙${got ? ` · ${got}` : ''}\n${sub}\n${crowns ? `👑 Kun chempioni: ${crowns} marta\n` : ''}🏆 ${u.wins} gʻalaba · ${u.losses} magʻlubiyat · ${u.draws} durang`;
    if (!hasForm(u)) {
      return ctx.reply(
        `👤 <b>${esc(u.name)}</b>\n${ratings(u)}\n\n${quote(stats)}`,
        html(Markup.inlineKeyboard([buy, [btn('🖼️ Doskadagi rasm', 'avatar')], [callsButton(u)], [btn("📝 Tanishuv anketasini to'ldirish", 'edit')]]))
      );
    }
    return sendCard(
      u.id, u, `${card(u)}\n\n${quote(stats)}\n${u.visible ? '👁 Anketa koʻrinadi' : '🙈 Anketa yashirilgan'}`,
      Markup.inlineKeyboard([
        [btn("✏️ O'zgartirish", 'edit'), u.visible ? btn('🙈 Yashirish', 'hide') : btn('👁 Koʻrsatish', 'show')],
        buy,
        ...(u.gender === 'm' ? [[btn(subs.onTop(u) ? `🚀 Birinchi chiqyapsiz: ${day(u.top_until)} gacha` : `🚀 Birinchi chiqish - ${subs.TOP.price}`, 'top')]] : []),
        [btn('🖼️ Doskadagi rasm', 'avatar')],
        [callsButton(u)],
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
    await db.setUser(id, { ...keep, gender: null, want: null, city: null, about: null, goal: null, interests: null, quiz: null, verified: 0, photo: null, avatar: null, visible: 0, step: null, named: 0 });
    await db.run('DELETE FROM oyin_likes WHERE from_id = ? OR to_id = ?', id, id);
    await db.run('DELETE FROM oyin_messages WHERE a = ? OR b = ?', id, id);
    await db.run('DELETE FROM oyin_allows WHERE user_id = ? OR peer_id = ?', id, id);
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
    if (text && aloqa.leaks(`jonli:${ctx.from.id}`, text)) return ctx.reply(aloqa.TEXT);
    // Obunachining javob huquqi sarflanmaydi; obunasizda avval o'yin javobi, keyin bepul xabar.
    const answer = !subs.writesFree(ctx.user) && live.takeAnswer(ctx.from.id);
    const peer = !answer && (await db.getUser(partner));
    if (!answer && !(await subs.useMsg(ctx.from.id, peer))) return paywall(ctx, peer);
    live.note(ctx.from.id, text || (voice ? '[ovozli xabar]' : '[stiker]'));
    try {
      // Matn ism bilan boradi - bot xabariga o'xshatib yozib bo'lmaydi.
      if (text) await bot.telegram.sendMessage(partner, `<b>${esc(ctx.user.name)}:</b> ${esc(cut(text, 3500))}`, html({ link_preview_options: { is_disabled: true } }));
      else await bot.telegram.copyMessage(partner, ctx.chat.id, ctx.message.message_id);
    } catch (e) {
      if (e.response?.error_code !== 403) {
        console.error('Efir xabari ketmadi:', e.message);
        if (!answer && !subs.writesFree(ctx.user)) await subs.refundMsg(ctx.from.id);
        return ctx.reply('Xabar yetib bormadi, qayta yuboring.');
      }
      await quitLive(ctx.from.id);
      return ctx.reply('Suhbatdosh botdan chiqib ketgan. Suhbat tugadi.', menuOf(ctx.from.id));
    }
  });

  bot.on('photo', async (ctx) => {
    if (waitsReceipt(ctx.user)) return takeReceipt(ctx, ctx.message.photo.at(-1), 'photo');
    if (ctx.user.step === 'adm_form' && isAdmin(ctx.from.id)) return adminTools.saveForm(ctx, ctx.message.caption, ctx.message.photo.at(-1).file_id);
    if (ctx.user.step === 'avatar') {
      // Doskada kichik chiqadi - katta nusxasi shart emas.
      const size = ctx.message.photo.find((p) => p.width >= 200) || ctx.message.photo.at(-1);
      await db.setUser(ctx.from.id, { avatar: size.file_id, step: null });
      await ctx.reply('✅ Rasm qoʻyildi! Keyingi oʻyindan boshlab doskada koʻrinadi.', menuOf(ctx.from.id));
    }
    if (ctx.user.step === 'photo') await finishForm(ctx, ctx.message.photo.at(-1).file_id);
  });

  bot.on('document', async (ctx) => {
    if (!waitsReceipt(ctx.user)) return;
    const doc = ctx.message.document;
    if (!/^image\/|^application\/pdf$/.test(doc.mime_type || '')) return ctx.reply('Chekni rasm yoki PDF qilib yuboring.');
    await takeReceipt(ctx, doc, 'document');
  });

  bot.on('text', async (ctx) => {
    const text = ctx.message.text.trim();
    const step = ctx.user.step;
    if (step === 'adm_form' && isAdmin(ctx.from.id) && !text.startsWith('/')) return adminTools.saveForm(ctx, text);
    if (step === 'adm_src' && isAdmin(ctx.from.id) && !text.startsWith('/')) return adminTools.saveSource(ctx, text);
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
    if (step === 'city') return region.find(text) ? ask(ctx, 'about', { city: text.slice(0, 40) }) : QUESTIONS.city(ctx);
    if (step === 'about' && aloqa.contact(text)) return ctx.reply('🔒 Telefon raqam, Telegram yoki Instagram niki va havolasiz yozing.');
    if (step === 'about') return ask(ctx, 'photo', { about: text.slice(0, 300) });
    if (step) return QUESTIONS[step.split(':')[0]](ctx);
    return ctx.reply('Menyudan tanlang 👇', menuOf(ctx.from.id));
  });

  return { adminCommands: adminTools.commands, bot, closeStale, gatherSay, tourSay, leagueSay, jangSay, girlsSay, topSay, writeHelp, setAge, social };
}

module.exports = { createBot };
