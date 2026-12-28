// Suratdan orqa fonni olish: MODNet modeli (Apache-2.0) mijozning o'z brauzerida ishlaydi, surat hech qayerga yuborilmaydi
(function () {
  'use strict';
  let ready;
  function start() {
    ready ||= new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = '/ai/ort.wasm.min.js';
      s.onload = ok;
      s.onerror = no;
      document.head.append(s);
    }).then(() => {
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = '/ai/';
      return ort.InferenceSession.create('/ai/modnet.onnx', { executionProviders: ['wasm'] });
    }).catch((e) => {
      ready = null; // aloqa uzilgan bo'lsa, keyingi safar qayta yuklanadi
      throw e;
    });
    return ready;
  }

  // src: surat manzili; natija: faqat odamlar qolgan shaffof surat (data URL), odam topilmasa null
  async function cut(src) {
    const [net, img] = await Promise.all([start(), Dala.load(src)]);
    const W = img.naturalWidth, H = img.naturalHeight;
    const k = 512 / Math.min(W, H);
    const w = Math.min(1024, Math.round((W * k) / 32) * 32), h = Math.min(1024, Math.round((H * k) / 32) * 32);
    let c = Dala.canvas(w, h), g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h);
    const x = new Float32Array(w * h * 3);
    for (let i = 0; i < w * h; i++) for (let j = 0; j < 3; j++) x[j * w * h + i] = px.data[i * 4 + j] / 127.5 - 1;
    const out = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, h, w]) });
    const a = out[net.outputNames[0]].data;

    // Chetdagi yorug' hoshiya qolmasligi uchun niqob biroz toraytiriladi
    let sum = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let i = 0; i < w * h; i++) {
      const v = Math.min(1, Math.max(0, (a[i] - 0.18) / 0.76));
      px.data[i * 4 + 3] = v * 255;
      if (v < 0.5) continue;
      sum++;
      x0 = Math.min(x0, i % w);
      x1 = Math.max(x1, i % w);
      y0 = Math.min(y0, (i / w) | 0);
      y1 = Math.max(y1, (i / w) | 0);
    }
    if (sum < w * h * 0.03) return null;
    g.putImageData(px, 0, 0);
    const mask = c;
    x0 = (Math.max(0, x0 - 3) / w) * W;
    x1 = (Math.min(w, x1 + 4) / w) * W;
    y0 = (Math.max(0, y0 - 3) / h) * H;
    y1 = (Math.min(h, y1 + 4) / h) * H;
    for (let s = Math.min(1, 1000 / (y1 - y0)); s > 0.15; s *= 0.8) {
      c = Dala.canvas(Math.round((x1 - x0) * s), Math.round((y1 - y0) * s));
      g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      const put = (i, q, r) => g.drawImage(i, x0 * q, y0 * r, (x1 - x0) * q, (y1 - y0) * r, 0, 0, c.width, c.height);
      put(mask, w / W, h / H);
      g.globalCompositeOperation = 'source-in';
      put(img, 1, 1);
      const url = c.toDataURL('image/webp', 0.86); // Safari webp yozolmaydi: PNG qaytaradi, u og'irroq
      if (url.length < 1_900_000) return url;
    }
    return null;
  }
  window.Cut = { cut };
})();
