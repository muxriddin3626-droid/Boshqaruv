// Oʻyin holati har safar toʻliq emas, faqat oʻzgargan qismi bilan yuboriladi: trafik bir necha barobar kamayadi.
// Xabar: { t, g, f: 1, x } - g oʻzgargan kalitlar, x yoʻqolganlari. Telefonda public/farq.js yigʻib oladi.
// ws.thin - telefon buni tushunadi (ulanganda d: 1 yuborgan). Eski sahifa ochiq qolgan boʻlsa toʻliq ketadi.
function pack(ws, data) {
  if (!ws.thin || !data.g) return JSON.stringify(data);
  const all = (ws.known ||= {});
  const was = all[data.t];
  const now = {};
  const news = [];
  for (const [key, value] of Object.entries(data.g)) {
    const text = JSON.stringify(value);
    if (text === undefined) continue;
    now[key] = text;
    if (was?.[key] !== text) news.push(`${JSON.stringify(key)}:${text}`);
  }
  all[data.t] = now;
  const rest = { ...data, g: undefined };
  if (was) {
    rest.f = 1;
    const lost = Object.keys(was).filter((key) => !(key in now));
    if (lost.length) rest.x = lost;
  }
  return `{"g":{${news.join()}},${JSON.stringify(rest).slice(1)}`;
}

module.exports = { pack };
