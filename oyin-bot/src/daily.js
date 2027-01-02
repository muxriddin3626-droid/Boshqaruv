// Kunlik topshiriqlar: har kuni har kimga 3 ta, hammasi bajarilsa - sandiq.
const crypto = require('crypto');
const db = require('./db');
const friends = require('./friends');
const party = require('./party');
const starter = require('./starter');
const { shuffle } = require('./dice');
const { dayOf, DAY_MS } = require('./rewards');

// kalit: [belgi, matn, nimani sanaydi, nechta, tanga]
const GAMES = {
  chess: ['♟', 'Shaxmat'], checkers: ['⚫', 'Shashka'], four: ['🔴', 'Toʻrtta qator'], nardi: ['🎲', 'Nardi'],
  domino: ['🧩', 'Domino'], sea: ['🚢', 'Dengiz jangi'], gomoku: ['❌', 'Besh qator'], durak: ['🃏', 'Durak'],
  ...Object.fromEntries(Object.entries(party.KINDS).filter(([k]) => k !== 'durak').map(([k, r]) => [k, [r.icon, r.name]])),
};
const POOL = {
  play3: ['🎮', '3 ta oʻyin oʻynang', 'play', 3, 20],
  win1: ['🏆', '1 marta yuting', 'win', 1, 20],
  win2: ['🏆', '2 marta yuting', 'win', 2, 30],
  human1: ['👤', 'Jonli odam bilan 1 ta oʻyin oʻynang', 'human', 1, 25],
  human2: ['👥', 'Jonli odamlar bilan 2 ta oʻyin oʻynang', 'human', 2, 35],
  party1: ['🎉', '1 ta davra oʻyini oʻynang', 'party', 1, 25],
  kinds2: ['🎨', '2 xil oʻyin oʻynang', 'kinds', 2, 25],
  friend1: ['🤝', 'Doʻstingiz bilan oʻynang', 'friend', 1, 40],
  call1: ['📣', 'Doʻstingizni oʻyinga chaqiring', 'call', 1, 20],
  ...Object.fromEntries(Object.entries(GAMES).map(([k, [icon, name]]) => [`k:${k}`, [icon, `${name} oʻynang`, `k:${k}`, 1, 20]])),
};
const FIRST = ['play3', 'win1', 'win2'];
const SECOND = ['human1', 'human2', 'party1', 'kinds2'];
const CHEST = [40, 50, 60, 70, 80, 100];

// Bugungi ro'yxat birinchi ko'rilganda tanlanadi va kun davomida o'zgarmaydi.
async function rowOf(id, day) {
  const row = await db.one('SELECT * FROM oyin_quests WHERE user_id = ? AND day = ?', id, day);
  if (row) return row;
  const third = [...Object.keys(GAMES).map((k) => `k:${k}`)];
  // Do'sti yo'q odamga bajarib bo'lmaydigan topshiriq berilmaydi.
  if ((await friends.list(id)).length) third.push('friend1', 'call1', 'friend1', 'call1');
  const keys = [FIRST, SECOND, third].map((g, i) => shuffle(`${day}:${id}:${i}`, g)[0]).join('|');
  await db.run('INSERT OR IGNORE INTO oyin_quests (user_id, day, keys) VALUES (?, ?, ?)', id, day, keys);
  return db.one('SELECT * FROM oyin_quests WHERE user_id = ? AND day = ?', id, day);
}

async function quests(id, now = Date.now()) {
  const day = dayOf(now);
  const row = await rowOf(id, day);
  const n = Object.fromEntries((await db.all('SELECT what, n FROM oyin_daily WHERE user_id = ? AND day = ?', id, day)).map((r) => [r.what, r.n]));
  n.kinds = Object.keys(n).filter((k) => k.startsWith('k:')).length;
  const got = row.claimed.split('|');
  const list = row.keys.split('|').filter((k) => POOL[k]).map((key) => {
    const [icon, title, what, need, coins] = POOL[key];
    return { key, icon, title, need, have: Math.min(need, n[what] || 0), coins, done: (n[what] || 0) >= need, got: got.includes(key) };
  });
  const left = list.filter((q) => !q.got).length;
  return { list, chest: { ready: !left && !got.includes('chest'), got: got.includes('chest'), max: CHEST.at(-1) } };
}

// Sanoqlarni oshiradi. Natija: shu bilan bajarilgan topshiriqlar.
async function note(id, whats, now = Date.now()) {
  const before = (await quests(id, now)).list;
  await db.batch(whats.map((what) => ({
    sql: 'INSERT INTO oyin_daily (user_id, day, what, n) VALUES (?, ?, ?, 1) ON CONFLICT(user_id, day, what) DO UPDATE SET n = n + 1',
    args: [id, dayOf(now), what],
  })));
  const after = (await quests(id, now)).list;
  return after.filter((q, i) => q.done && !before[i].done);
}

// Natija: berilgan tanga yoki null.
async function claim(id, key, now = Date.now()) {
  const { list, chest } = await quests(id, now);
  const q = list.find((x) => x.key === key);
  const coins = key === 'chest' ? chest.ready && CHEST[crypto.randomInt(CHEST.length)] : q?.done && !q.got && q.coins;
  if (!coins) return null;
  const done = await db.all(
    "UPDATE oyin_quests SET claimed = claimed || ?1 || '|' WHERE user_id = ?2 AND day = ?3 AND instr('|' || claimed, '|' || ?1 || '|') = 0 RETURNING day",
    key, id, dayOf(now)
  );
  if (!done.length) return null;
  await db.run('UPDATE oyin_users SET coins = coins + ? WHERE id = ?', coins, id);
  return coins;
}

// Tugagan o'yin: people - [{ id, win }], faqat haqiqatan o'ynagan odamlar. Natija: id -> bajarilganlar.
async function played(kind, people, isParty = false) {
  const res = {};
  for (const { id, win } of people) {
    const rivals = people.filter((p) => p.id !== id);
    let mate = false;
    for (const r of rivals) mate ||= await friends.are(id, r.id);
    res[id] = await note(id, ['play', `k:${kind}`, win && 'win', rivals.length && 'human', isParty && 'party', mate && 'friend'].filter(Boolean));
    const gift = await starter.played(id);
    if (gift) res[id].push({ say: gift });
    await friends.settle(id);
  }
  return res;
}

const text = (list) => (list?.length ? `\n${list.map((q) => q.say || `🎯 Topshiriq bajarildi: ${q.title}`).join('\n')}` : '');

const clean = (now = Date.now()) =>
  db.batch(['oyin_daily', 'oyin_quests'].map((t) => ({ sql: `DELETE FROM ${t} WHERE day < ?`, args: [dayOf(now - 7 * DAY_MS)] })));

function methods(fail) {
  return {
    quests: (me) => quests(me.id),
    async quest(me, { key }) {
      const coins = await claim(me.id, String(key));
      if (!coins) fail('Bu mukofot hali tayyor emas yoki olingan.');
      return { coins, total: (await db.getUser(me.id)).coins, quests: await quests(me.id) };
    },
  };
}

friends.events.on('call', (id) => note(id, ['call']).catch((e) => console.error('Topshiriq yozilmadi:', e.message)));

module.exports = { GAMES, quests, note, played, claim, text, clean, methods, POOL };
