// Nazorat: server va baza (Turso) limitga yaqinlashsa, adminga oʻzi yozadi. Faqat jami sonlar sanaladi, odamlar emas.

const CPU = Number(process.env.CPU_LIMIT) || 0.5; // Render tarifi: yarim yadro
const RAM = (Number(process.env.RAM_LIMIT_MB) || 512) * 1024 * 1024;
const FREE_GB = 5; // Render bepul trafigi, keyingisi pullik
const GB_USD = 0.15;
const TURSO = { read: 500e6, write: 10e6, size: 5 * 1024 ** 3 }; // Turso bepul tarifi: bittasi tugasa baza toʻxtaydi
const STEP = 5 * 60 * 1000;
const PART = [0.5, 0.8, 0.95];
const MONEY = [10, 20, 50, 100, 200, 400, 800]; // GB

const sum = { read: 0, write: 0, out: 0 }; // shu oyda
const now = { cpu: 0, ram: 0, open: 0, size: 0 };

// Baza har javobda nechta qator oʻqilgani va yozilganini aytadi, lekin kutubxona uni tashlab yuboradi. Shu yerda ushlab qolinadi.
const heavy = new Map(); // soʻrov matni -> [oʻqilgan qator, necha marta]. Qiymatlari (ism, ID) saqlanmaydi.
const textOf = (body) => {
  const { stmt, batch } = JSON.parse(body).requests?.[0] || {};
  return (stmt || batch?.steps?.[0]?.stmt)?.sql?.replace(/\s+/g, ' ').slice(0, 160) || null;
};
async function listen(...args) {
  const asked = args[0]?.clone ? await args[0].clone().text().then(textOf).catch(() => null) : null;
  const res = await fetch(...args);
  const body = await res.text();
  let read = 0;
  for (const [, n] of body.matchAll(/"rows_read":\s*(\d+)/g)) read += Number(n);
  sum.read += read;
  if (asked) {
    const [all, n] = heavy.get(asked) || [0, 0];
    heavy.set(asked, [all + read, n + 1]);
  }
  for (const [, n] of body.matchAll(/"rows_written":\s*(\d+)/g)) sum.write += Number(n);
  return new Response(body, { status: res.status, statusText: res.statusText, headers: { 'Content-Type': res.headers.get('content-type') || 'text/plain' } });
}
// Oxirgi marta soʻralgandan beri eng koʻp oʻqigan soʻrovlar.
function top(k = 8) {
  const list = [...heavy].sort((a, b) => b[1][0] - a[1][0]).slice(0, k).map(([sql, [read, n]]) => `${read} qator, ${n} marta: ${sql}`);
  heavy.clear();
  return list;
}

// Server tashqariga yuborgan baytlar.
const sockets = new Map();
function sent(s) {
  const all = s.bytesWritten || 0;
  sum.out += all - (sockets.get(s) || 0);
  sockets.set(s, all);
}
function track(server) {
  server.on('connection', (s) => {
    sockets.set(s, 0);
    s.on('close', () => {
      sent(s);
      sockets.delete(s);
    });
  });
}

const million = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} mln` : `${Math.round(n / 1000)} ming`);
const gb = (n) => (n / 1024 ** 3).toFixed(2);
const pct = (x) => `${Math.round(x * 100)}%`;
const cost = (out) => Math.max(0, out / 1024 ** 3 - FREE_GB) * GB_USD;

// Qaysi ogohlantirishlar vaqti keldi: [kalit, matn]. Oylik hisobda faqat eng yuqori oʻtilgan pogʻona aytiladi.
function signs(s) {
  const list = [];
  const top = (steps, x) => steps.filter((k) => x >= k).pop();
  for (const [key, title, show] of [['read', 'oʻqish', million], ['write', 'yozish', million], ['size', 'joy', (n) => `${gb(n)} GB`]]) {
    const at = top(PART, s[key] / TURSO[key]);
    if (at) {
      list.push([`${key}:${at}`, `${at >= 0.8 ? '🚨' : '⚠️'} Baza (Turso): bepul ${title} ${pct(s[key] / TURSO[key])} ishlatildi (${show(s[key])} / ${show(TURSO[key])}).\n` +
        (at >= 0.8 ? 'Tugasa baza toʻxtaydi va bot ishlamay qoladi. turso.tech saytida tarifni oshiring.' : 'Hozircha yetadi, lekin kuzatib boring.')]);
    }
  }
  const at = top(MONEY, s.out / 1024 ** 3);
  if (at) list.push([`out:${at}`, `💵 Trafik shu oyda ${gb(s.out)} GB boʻldi. Bepuli ${FREE_GB} GB, qolgani uchun Render taxminan $${cost(s.out).toFixed(1)} qoʻshadi.`]);
  if (s.busy >= 2) list.push(['cpu', `🚨 Server juda band: protsessor ${pct(s.cpu)}. Oʻyinlar qotishi mumkin. Tez-tez takrorlansa, Render'da tarifni bir pogʻona oshiring.`]);
  if (s.ram > 0.8 * RAM) list.push(['ram', `🚨 Server xotirasi toʻlyapti: ${pct(s.ram / RAM)}. Toʻlib qolsa bot oʻzi qayta yonadi, oʻyinlar uzilishi mumkin.`]);
  return list;
}

const text = () => `📊 <b>Server va baza</b>\n\n<b>Server (Render)</b>\n⚙️ Protsessor: ${pct(now.cpu)}\n🧠 Xotira: ${Math.round(process.memoryUsage().rss / 1048576)} / ${RAM / 1048576} MB\n🔌 Ochiq oynalar: ${now.open}\n` +
  `🌐 Trafik shu oyda: ${gb(sum.out)} GB (bepuli ${FREE_GB} GB)\n\n<b>Baza (Turso), shu oyda</b>\n📖 Oʻqish: ${million(sum.read)} / ${million(TURSO.read)}\n✍️ Yozish: ${million(sum.write)} / ${million(TURSO.write)}\n` +
  `💾 Joy: ${gb(now.size)} / 5 GB\n\n<i>Limitga yaqinlashsa oʻzim yozaman. Bu taxminiy hisob, aniq raqam Render va Turso saytida.</i>`;

const monthOf = (ms) => new Date(ms).toISOString().slice(0, 7);

// say(matn) - adminga yozadi, yetsa true. open() - nechta oyna ochiq.
function create(db, say, open = () => 0) {
  const said = new Map(); // band yoki xotira ogohlantirishi 6 soatda bir marta
  let [last, at, busy, month, kept] = [process.cpuUsage(), Date.now(), 0, '', { said: [] }];

  async function tick(ms = Date.now()) {
    for (const s of sockets.keys()) sent(s);
    const m = monthOf(ms);
    if (month !== m) {
      // Bot qayta yonganda oldingi hisob bazadan olinadi, yangi oyda 0 dan boshlanadi.
      const row = await db.one('SELECT value FROM oyin_settings WHERE key = ?', `sarf:${m}`);
      kept = row ? JSON.parse(row.value) : { said: [] };
      for (const k of Object.keys(sum)) sum[k] = (month ? 0 : sum[k]) + (kept[k] || 0);
      month = m;
    }
    const used = process.cpuUsage(last);
    now.cpu = (used.user + used.system) / 1000 / Math.max(1000, ms - at) / CPU;
    [last, at] = [process.cpuUsage(), ms];
    busy = now.cpu > 0.75 ? busy + 1 : 0;
    now.ram = process.memoryUsage().rss;
    now.open = open();
    const page = await db.one('SELECT p.page_count * s.page_size AS n FROM pragma_page_count() p, pragma_page_size() s').catch(() => null);
    if (page) now.size = Number(page.n);
    for (const [key, words] of signs({ ...sum, ...now, busy })) {
      const monthly = key.includes(':');
      if (monthly ? kept.said.includes(key) : ms - (said.get(key) || 0) < 6 * 3600e3) continue;
      if (!(await say(words))) continue; // yetib bormadi: keyingi safar yana urinadi
      if (monthly) kept.said.push(key);
      else said.set(key, ms);
    }
    await db.run('INSERT OR REPLACE INTO oyin_settings (key, value) VALUES (?, ?)', `sarf:${m}`, JSON.stringify({ ...sum, said: kept.said }));
  }
  return { tick };
}

module.exports = { listen, top, track, create, signs, text, sum, now, STEP };
