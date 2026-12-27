// Himoya: sahifa sarlavhalari va juda ko'p so'rov yuboradiganlarni to'xtatish.

// Sahifaga faqat o'zimizning va Telegramning kodi yuklanadi, uni faqat Telegram o'z ichida ko'rsata oladi.
const POLICY = (host) => [
  "default-src 'self'", "script-src 'self' https://telegram.org", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "media-src 'self' data: blob:", `connect-src 'self' blob:${host ? ` wss://${host}` : ''}`,
  "object-src 'none'", "base-uri 'none'", "form-action 'none'", 'frame-ancestors https://telegram.org https://*.telegram.org',
].join('; ');

function headers(req, res) {
  const host = /^[\w.-]+(:\d+)?$/.test(req.headers.host || '') ? req.headers.host : '';
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  res.setHeader('Content-Security-Policy', POLICY(host));
}

// Bitta kalitga (odam yoki ulanish) `ms` ichida ko'pi bilan `max` ta. Natija: shu oraliqda nechanchisi, chegaradan oshsa 0.
function limiter(max, ms) {
  const seen = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, x] of seen) if (x.until <= now) seen.delete(key);
  }, Math.max(ms, 1000)).unref();
  return (key) => {
    const now = Date.now();
    let x = seen.get(key);
    if (!x || x.until <= now) seen.set(key, (x = { n: 0, until: now + ms }));
    x.n++;
    return x.n > max ? 0 : x.n;
  };
}

module.exports = { headers, limiter };
