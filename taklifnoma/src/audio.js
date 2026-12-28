// Ovoz faylini Range bilan beradi: iPhone (Safari) busiz musiqani chalmaydi.
function sendAudio(req, res, buf, headers) {
  const base = { ...headers, 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  let from = 0, to = buf.length - 1, status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) {
      from = Number(m[1]);
      if (m[2]) to = Math.min(to, Number(m[2]));
    } else from = Math.max(0, buf.length - Number(m[2]));
    if (from > to) {
      res.writeHead(416, { ...base, 'Content-Range': `bytes */${buf.length}` });
      return res.end();
    }
    status = 206;
    base['Content-Range'] = `bytes ${from}-${to}/${buf.length}`;
  }
  res.writeHead(status, { ...base, 'Content-Length': to - from + 1 });
  res.end(req.method === 'HEAD' ? undefined : buf.subarray(from, to + 1));
}

// Yuklangan qo'shiqlar uchun kichik kesh: bitta mehmon bir necha bo'lak so'raydi, bazaga har safar bormaymiz
const cache = new Map();
function remember(key, buf) {
  cache.delete(key);
  cache.set(key, buf);
  if (cache.size > 8) cache.delete(cache.keys().next().value);
  return buf;
}
module.exports = { sendAudio, cached: (k) => cache.get(k), remember };
