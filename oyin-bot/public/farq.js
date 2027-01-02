// Server oʻyin holatining faqat oʻzgargan qismini yuboradi (src/farq.js). Shu yerda toʻliq holat yigʻiladi.
const known = {};
export function unpack(text) {
  const msg = JSON.parse(text);
  if (!msg.g) return msg;
  const all = msg.f ? { ...known[msg.t], ...msg.g } : msg.g;
  for (const key of msg.x || []) delete all[key];
  known[msg.t] = all;
  msg.g = JSON.parse(JSON.stringify(all)); // ekran oʻz nusxasini oʻzgartirsa, asli buzilmaydi
  return msg;
}
