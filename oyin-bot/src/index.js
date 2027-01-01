require('dotenv').config();
const db = require('./db');
const games = require('./games');
const lobby = require('./lobby');
const swap = require('./swap');
const away = require('./away');
const tour = require('./tour');
const live = require('./live');
const robot = require('./robot');
const kunlik = require('./kunlik');
const viloyat = require('./viloyat');
const rewards = require('./rewards');
const party = require('./party');
const daily = require('./daily');
const stream = require('./stream');
const call = require('./call');
const gone = require('./gone');
const awake = require('./awake');
const leavers = require('./leavers');
const why = require('./why');
const gather = require('./gather');
const girls = require('./girls');
const elon = require('./elon');
const nazorat = require('./nazorat');
const sevimli = require('./sevimli');
const { patient } = require('./net');
const { hmac } = require('./secret');
const { createBot } = require('./bot');
const { createServer } = require('./web');

const token = process.env.BOT_TOKEN;
const publicUrl = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
if (!token || !publicUrl.startsWith('https://')) {
  console.error('BOT_TOKEN va PUBLIC_URL (https://...) kerak. .env.example ga qarang.');
  process.exit(1);
}
const adminIds = (process.env.ADMIN_IDS || '').split(',').map(Number).filter(Boolean);

// Bot sahifasidagi tavsif. Egasi BotFather'da oʻzi yozgan boʻlsa, tegilmaydi; oʻzimiz yozgani oʻyin qoʻshilsa yangilanadi.
const GAMES = 53;
const stale = (text) => !text || (/^🎮 \d+ xil oʻyin/.test(text) && !text.startsWith(`🎮 ${GAMES} `));
async function describe(bot) {
  const api = (method, data) => bot.telegram.callApi(method, data);
  if (stale((await api('getMyDescription', {})).description)) {
    await api('setMyDescription', { description: `🎮 ${GAMES} xil oʻyin bitta botda!\n\n♟ Shaxmat, shashka, nardi, durak, domino\n🎉 Mafiya, ludo, krokodil, billiard\n🏎 Mashina poygasi, 🥊 boks, 🏀 basketbol\n🏒 Aeroxokkey, 💣 bombachi, 🎯 tanklar\n🏁 Sharlar poygasi, 🟦 kubiklar, 🐍 ilonlar, ⚽️ penalti\n🍉 Meva qoʻshish, 🎈 pufakchalar, 🔠 harflardan soʻz, ☕️ kafe\n🐱 Mushukcha, 💄 makiyaj\n👗 Moda, 🛋️ uy dizayni, 🕵️ detektiv\n💞 Juftlar uchun umumiy uy\n🏆 Reyting, haftalik liga va kechki turnir\n🎁 Har kuni sovgʻa va jumboq\n\nBoshlash uchun START ni bosing 👇` });
  }
  if (stale((await api('getMyShortDescription', {})).short_description)) {
    await api('setMyShortDescription', { short_description: `🎮 ${GAMES} xil oʻyin: shaxmat, nardi, durak, mafiya, ludo. Jonli raqib yoki doʻst bilan oʻynang!` });
  }
}

// Bitta kutilmagan xato hammaning oʻyinini toʻxtatmasin.
process.on('unhandledRejection', (e) => console.error('Ushlanmagan xato:', e));

async function main() {
  await db.ready;
  const { adminCommands, bot, closeStale, gatherSay, tourSay, leagueSay, jangSay, girlsSay, topSay, writeHelp, setAge, social } = createBot({ token, publicUrl, adminIds, apiRoot: process.env.TELEGRAM_API_ROOT });
  await call.init();
  await gather.init();
  await robot.init();
  await games.restore();
  await party.restore();
  await daily.clean();
  await live.restore();
  bot.botInfo = await patient(() => bot.telegram.getMe());
  const webhook = await bot.createWebhook({ domain: publicUrl, secret_token: hmac('webhook').toString('hex') });
  await bot.telegram.setChatMenuButton({
    menuButton: { type: 'web_app', text: '💘 Tanishuv', web_app: { url: `${publicUrl}/app/love` } },
  });
  const commands = [
    { command: 'start', description: '🏠 Bosh menyu' },
    { command: 'oyinlar', description: '🎮 Hamma oʻyinlar, rasmli menyu' },
    { command: 'yakka', description: '🌸 Bir kishilik oʻyinlar' },
    { command: 'uy', description: '🏡 Bizning uyimiz (juftlar uchun)' },
    { command: 'dostlar', description: '🤝 Doʻstlarim' },
    { command: 'vazifa', description: '🎯 Kunlik topshiriqlar' },
    { command: 'help', description: '❓ Yordam va qoidalar' },
    { command: 'tolov', description: '💳 Toʻlov boʻyicha yordam' },
  ];
  await bot.telegram.setMyCommands(commands);
  await adminCommands(commands);

  await bot.telegram.setMyCommands([{ command: 'oyin', description: 'Guruhda oʻyin boshlash' }], { scope: { type: 'all_group_chats' } });

  await describe(bot).catch((e) => console.error('Bot tavsifi yozilmadi:', e.message));

  setInterval(games.sweep, 1000);
  // Hafta almashgandagina tekshiriladi: har 5 soniyada oʻqilsa, eski haftalar Turso limitini yeb qoʻyadi.
  let closed = null;
  const closeWeeks = async () => {
    const week = rewards.weekOf(Date.now());
    if (closed === week) return;
    try {
      await rewards.closeWeeks(leagueSay);
      await viloyat.close(async (x) => void jangSay(x).catch((e) => console.error('Viloyatlar jangi eʼloni ketmadi:', e.message)));
      closed = week;
    } catch (e) {
      console.error('Hafta yakunlanmadi:', e.message); // keyingi aylanishda yana urinadi
    }
  };
  const fillQueue = async () => {
    await lobby.addRobots().catch((e) => console.error('Navbat xatosi:', e.message));
    await closeStale().catch((e) => console.error('Efir xatosi:', e.message));
    await tour.tick(tourSay).catch((e) => console.error('Turnir xatosi:', e.message));
    await closeWeeks();
    setTimeout(fillQueue, 5000);
  };
  fillQueue();
  setInterval(() => party.sweep().catch((e) => console.error('Stol xatosi:', e.message)), 1000);
  setInterval(() => away.tick(), 2000);
  setInterval(() => kunlik.tick().catch((e) => console.error('Kunlik oʻyin xatosi:', e.message)), 60 * 1000);
  const swapMs = Number(process.env.SWAP_MS ?? 3000); // testlarda 0: oʻchiq
  if (swapMs) setInterval(() => swap.tick(), swapMs);
  // Koʻp odamga yozadi, shuning uchun navbatlarni toʻxtatmasdan alohida yuradi.
  setInterval(() => gather.tick(gatherSay).then((n) => n !== null && console.log(`Birga oʻynash: ${n} kishiga yozildi`)).catch((e) => console.error('Birga oʻynash xatosi:', e.message)), 30000);

  // Qizlarga bir martalik xabar: kunduzi yuboriladi, tugagach boshqa ishlamaydi.
  let telling = false;
  const tellGirls = async () => {
    if (telling) return;
    telling = true;
    await girls.tell(girlsSay).then((n) => n !== null && console.log(`Qizlarga xabar: ${n} kishiga yetdi`)).catch((e) => console.error('Qizlarga xabar xatosi:', e.message));
    await elon.once(elon.TOP, topSay).then((n) => n !== null && console.log(`Birinchi chiqish xabari: ${n} yigitga yetdi`)).catch((e) => console.error('Birinchi chiqish xabari xatosi:', e.message));
    telling = false;
  };
  tellGirls();
  setInterval(tellGirls, 10 * 60 * 1000);

  const loadPhoto = async (fileId) => {
    const res = await fetch(await bot.telegram.getFileLink(fileId), { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`rasm: ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  };

  const port = process.env.PORT || 3000;
  const server = createServer({ token, webhook, loadPhoto, writeHelp, setAge, social });
  server.listen(port, () => console.log(`Bot ishga tushdi: @${bot.botInfo.username}, port ${port}`));

  awake.start(publicUrl);

  // Server yoki baza limitga yaqinlashsa adminga yoziladi.
  const warn = async (words) => (await Promise.all(adminIds.map((id) => bot.telegram.sendMessage(id, words).then(() => true, () => false)))).some(Boolean);
  const watch = nazorat.create(db, warn, () => server.windows());
  const check = () => watch.tick().catch((e) => console.error('Nazorat xatosi:', e.message));
  setInterval(check, nazorat.STEP);
  const loud = () => nazorat.top().forEach((x) => console.log('Baza sarfi:', x));
  setTimeout(loud, 6 * 60 * 1000);
  setInterval(loud, 60 * 60 * 1000);
  setTimeout(() => check().then(() => console.log('Sarf:', JSON.stringify({ ...nazorat.sum, ...nazorat.now }))), 60 * 1000);
  gone.check(bot.telegram).then((n) => n !== null && console.log(`Botni bloklab ketganlar tekshirildi: ${n} kishi yashirildi`)).catch((e) => console.error('Bloklaganlar tekshirilmadi:', e.message));

  // Faqat jami sonlar: ism ham, ID ham yozilmaydi.
  leavers.stats().then((s) => console.log('Ketganlar hisobi:', JSON.stringify(s))).catch((e) => console.error('Ketganlar hisoblanmadi:', e.message));

  why.stats().then((s) => console.log('Nima yoqmadi:', JSON.stringify(s))).catch((e) => console.error('Javoblar hisoblanmadi:', e.message));
  sevimli.stats().then((s) => console.log('Sevimli oʻyinlar:', JSON.stringify(s))).catch((e) => console.error('Sevimli oʻyinlar hisoblanmadi:', e.message));
  leavers.deep().then((s) => console.log('Ketish oldidan:', JSON.stringify(s))).catch((e) => console.error('Ketish oldidan hisoblanmadi:', e.message));

  // Sozlamalar ahvoli log'da ko'rinib tursin (maxfiy qiymatlar yozilmaydi).
  console.log('Video efir:', await stream.check());
  if (!process.env.TURSO_DATABASE_URL) console.warn('DIQQAT: doimiy baza (Turso) ulanmagan, bot qayta ishga tushsa hamma maʼlumot oʻchadi.');
  if (!adminIds.length) console.warn('DIQQAT: ADMIN_IDS yozilmagan, shikoyat va cheklar hech kimga bormaydi.');
}

main().catch((e) => {
  console.error('Bot ishga tushmadi:', e.message);
  process.exit(1);
});
