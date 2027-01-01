// Baza: taklifnomalar, suratlar, anketa javoblari va tilaklar. Lokal fayl yoki Turso.
const path = require('path');
const { createClient } = require('@libsql/client');

const url = process.env.TURSO_DATABASE_URL || `file:${process.env.DB_PATH || path.join(__dirname, '..', 'taklifnoma.db')}`;
const authToken = process.env.TURSO_AUTH_TOKEN;
const client = createClient(authToken ? { url, authToken } : { url });

const ready = client.batch(
  [
    `CREATE TABLE IF NOT EXISTS invitations (
      slug TEXT PRIMARY KEY, key_hash TEXT NOT NULL, data TEXT NOT NULL,
      photo BLOB, photo_type TEXT,
      status TEXT NOT NULL DEFAULT 'draft', contact TEXT NOT NULL DEFAULT '', receipt BLOB, receipt_type TEXT, paid_at INTEGER,
      updated_at INTEGER NOT NULL, created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS rsvps (
      id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
      attend INTEGER NOT NULL, prefs TEXT NOT NULL, created_at INTEGER NOT NULL,
      guests INTEGER NOT NULL DEFAULT 1
    )`,
    `CREATE TABLE IF NOT EXISTS wishes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, name TEXT NOT NULL, text TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS music (
      slug TEXT PRIMARY KEY, data BLOB NOT NULL, rights_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    )`,
    'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS bot_chats (slug TEXT NOT NULL, chat TEXT NOT NULL, PRIMARY KEY (slug, chat))', // Telegram xabar oladiganlar
    // Kirganlar: who - brauzerning tasodifiy raqami, page - / /yangi /tabrik, d:dizayn, m:maktub, t:taklifnoma
    'CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, page TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 1, at INTEGER NOT NULL, PRIMARY KEY (day, page, who))',
    // Mijozlar fikri: bitta taklifnomadan bitta. holat: new (admin ko'rmagan), ok (saytda turibdi), no (yashirilgan)
    "CREATE TABLE IF NOT EXISTS fikrlar (slug TEXT PRIMARY KEY, name TEXT NOT NULL, text TEXT NOT NULL, baho INTEGER NOT NULL, holat TEXT NOT NULL DEFAULT 'new', created_at INTEGER NOT NULL)",
    // Shashka va shaxmat: yurish - yozuvlar ro'yxati (taxta.js), taslim - 0 yuborgan, 1 oluvchi
    'CREATE TABLE IF NOT EXISTS oyinlar (slug TEXT PRIMARY KEY, tur TEXT NOT NULL, partiya INTEGER NOT NULL, yurish TEXT NOT NULL, n INTEGER NOT NULL, taslim INTEGER, at INTEGER NOT NULL)',
    // O'yin tagidagi yozishma: kim - 0 yuborgan, 1 oluvchi
    'CREATE TABLE IF NOT EXISTS yozishma (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, kim INTEGER NOT NULL, matn TEXT NOT NULL, at INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS yozishma_slug ON yozishma (slug, id)',
    'CREATE INDEX IF NOT EXISTS rsvps_slug ON rsvps (slug)',
    'CREATE INDEX IF NOT EXISTS visits_page ON visits (page, who)',
    'CREATE INDEX IF NOT EXISTS wishes_slug ON wishes (slug)',
  ],
  'write'
).then(async () => { // avvalroq yaratilgan bazaga yangi ustun
  const { rows } = await client.execute('PRAGMA table_info(rsvps)');
  if (!rows.some((r) => r.name === 'guests')) await client.execute('ALTER TABLE rsvps ADD COLUMN guests INTEGER NOT NULL DEFAULT 1');
  const inv = await client.execute('PRAGMA table_info(invitations)');
  if (!inv.rows.some((r) => r.name === 'muddat')) await client.execute('ALTER TABLE invitations ADD COLUMN muddat INTEGER'); // ikki kishilik o'yinlar shu vaqtgacha ochiq
});

const run = async (sql, args = []) => {
  await ready;
  return client.execute({ sql, args });
};
module.exports = { ready, run, all: async (s, a) => (await run(s, a)).rows, get: async (s, a) => (await run(s, a)).rows[0] };
