// Render'ning bepul tarifi 15 daqiqa so'rovsiz qolgan saytni uxlatadi. Sayt har 10 daqiqada o'z manziliga bitta kichik so'rov yuborib, uyg'oq turadi.
// Bepul soat (oyiga 750) hisobdagi hamma bepul xizmatlarga umumiy, shuning uchun muddati bor. Uzaytirish: UYGOQ_GACHA=2027-02-01; o'chirish: UYGOQ_GACHA=0
const GACHA = '2027-01-13';
function start(env = process.env, every = 10 * 60e3, now = Date.now) {
  const site = (env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
  const end = Date.parse(env.UYGOQ_GACHA === '0' ? '' : env.UYGOQ_GACHA || GACHA);
  if (!site || !(now() < end)) return null;
  const t = setInterval(() => {
    if (now() >= end) return clearInterval(t);
    fetch(`${site}/index.css`, { method: 'HEAD', signal: AbortSignal.timeout(30e3) }).catch((e) => console.error('Uyg\'oq tutish:', e.message));
  }, every);
  t.unref();
  console.log(`Uyg'oq tutiladi: ${new Date(end).toISOString().slice(0, 10)} gacha`);
  return t;
}
module.exports = { start };
