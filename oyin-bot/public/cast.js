// Jonli video efir: efir qilish va efirlarni birma-bir ko'rish (WebRTC, video telefondan telefonga boradi).
const FAIL_MS = 14000;

export function makeCast({ el, act, api, ask, toast, picture, title, openLayer, closeLayer, send, onLike, onPay }) {
  let now = null; // { role, pcs, video, ... } - ochiq ekran
  const tell = (a, data = {}) => send({ t: 'cast', a, ...data });
  const btn = (cls, text, label, fn) => el('button', { className: cls, type: 'button', ariaLabel: label, onclick: fn }, text);

  // ---------- Umumiy ----------

  function screen(role, ...kids) {
    const video = el('video', { autoplay: true, playsInline: true });
    video.setAttribute('playsinline', '');
    const chat = el('div', { className: 'lines', role: 'log' });
    const note = el('div', { className: 'note' });
    const n = el('span', { className: 'chip' }, '👁 0');
    now = { role, video, chat, note, n, pcs: new Map() };
    const box = el('div', { className: 'cast' }, video, note, el('div', { className: 'shadow' }), ...kids.map((k) => (typeof k === 'function' ? k(now) : k)));
    now.box = box;
    openLayer('', box);
    return now;
  }

  function line(m) {
    const mine = now;
    const row = el('p', {}, el('b', {}, m.name), ` ${m.text}`);
    if (m.peer) {
      row.onclick = async () => (await ask(`${m.name} efirdan chiqarilib, bloklansinmi?`)) && now === mine && tell('kick', { peer: m.peer });
    }
    now.chat.append(row);
    while (now.chat.children.length > 6) now.chat.firstChild.remove();
    setTimeout(() => row.remove(), 15000);
  }
  function heart() {
    const h = el('i', { className: 'fly-heart', style: `right:${16 + Math.random() * 46}px` }, '❤️');
    now.box.append(h);
    setTimeout(() => h.remove(), 1900);
  }

  function connection(config, peer) {
    const pc = new RTCPeerConnection(config);
    const entry = { pc, early: [] };
    pc.onicecandidate = (e) => e.candidate && tell('sig', { peer, data: { candidate: e.candidate } });
    now.pcs.set(peer, entry);
    return entry;
  }
  async function signal(entry, data) {
    const { pc, early } = entry;
    if (data.candidate) {
      if (!pc.remoteDescription) return early.push(data.candidate);
      return pc.addIceCandidate(data.candidate);
    }
    await pc.setRemoteDescription(data.sdp);
    for (const c of early.splice(0)) await pc.addIceCandidate(c);
    if (data.sdp.type !== 'offer') return undefined;
    await pc.setLocalDescription(await pc.createAnswer());
    return tell('sig', { data: { sdp: pc.localDescription } });
  }
  const drop = () => {
    for (const { pc } of now?.pcs.values() || []) pc.close();
    now?.pcs.clear();
    clearTimeout(now?.timer);
  };

  // Oyna yopildi: kamera ham, ulanishlar ham o'chadi.
  function shut() {
    if (!now) return;
    drop();
    now.media?.getTracks().forEach((t) => t.stop());
    now.lock?.release?.().catch(() => {});
    now = null;
    tell('leave');
  }
  const leave = () => {
    shut();
    closeLayer();
  };

  // ---------- Efir qilish ----------

  const camera = (facing) =>
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 20, max: 24 } },
      audio: { echoCancellation: true, noiseSuppression: true },
    });

  async function host() {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) throw new Error('Bu telefonda efir qilib boʻlmaydi. Telegramni yangilab koʻring.');
    const media = await camera('user').catch(() => {
      throw new Error('Kamera yoki mikrofonga ruxsat berilmadi. Telefon sozlamalaridan Telegramga ruxsat bering.');
    });
    const go = el('div', { className: 'ready stack' },
      el('b', {}, 'Efirga tayyormisiz?'),
      el('p', { className: 'hint' }, 'Sizni tanishuvdagi istalgan 18+ odam koʻrishi mumkin. Yalangʻochlik, haqorat va bolalarni koʻrsatish taqiqlanadi: 3 ta shikoyatda efir oʻchadi.'),
      btn('btn main wide', '🔴 Efirni boshlash', 'Efirni boshlash', () => {
        go.hidden = true;
        s.wanted = true;
        s.note.textContent = 'Boshlanmoqda...';
        tell('start');
      }));
    const s = screen('host', (x) => el('div', { className: 'bar-top' }, x.badge = el('span', { className: 'chip on-air', hidden: true }, '🔴 EFIRDA'), x.n, el('span', { className: 'gap' }), btn('icon', '✕', 'Efirni tugatish', async () => {
      if (!s.live || (await ask('Efirni tugatasizmi?'))) leave();
    })), (x) => el('div', { className: 'low' }, x.chat, el('div', { className: 'tools' },
      btn('icon', '🔄', 'Kamerani almashtirish', act(flip)),
      x.mic = btn('icon', '🎙', 'Mikrofon', () => {
        const track = s.media.getAudioTracks()[0];
        track.enabled = !track.enabled;
        s.mic.textContent = track.enabled ? '🎙' : '🔇';
      }))), go);
    Object.assign(s, { media, facing: 'user' });
    s.video.muted = true;
    s.video.classList.add('mirror');
    s.video.srcObject = media;
  }

  async function flip() {
    const s = now;
    const facing = s.facing === 'user' ? 'environment' : 'user';
    const old = s.media.getVideoTracks()[0];
    old.stop(); // ko'p telefon ikkala kamerani birga ocholmaydi
    const get = (f) => navigator.mediaDevices.getUserMedia({ video: { facingMode: f, width: { ideal: 640 }, height: { ideal: 480 } } });
    const got = await get(facing).then((m) => ((s.facing = facing), m), () => get(s.facing));
    const track = got.getVideoTracks()[0];
    if (now !== s) return track.stop();
    s.media.removeTrack(old);
    s.media.addTrack(track);
    s.video.srcObject = s.media;
    s.video.classList.toggle('mirror', s.facing === 'user');
    for (const { pc } of s.pcs.values()) pc.getSenders().find((x) => x.track?.kind !== 'audio')?.replaceTrack(track);
    return undefined;
  }

  // Tomoshabin ko'paysa, har biriga kamroq uzatiladi - telefon interneti yetsin.
  function share() {
    const kbps = Math.max(180, Math.min(600, 1500 / Math.max(1, now.pcs.size)));
    for (const { pc } of now.pcs.values()) {
      const sender = pc.getSenders().find((x) => x.track?.kind === 'video');
      const p = sender?.getParameters();
      if (!p?.encodings?.length) continue;
      p.encodings[0].maxBitrate = kbps * 1000;
      sender.setParameters(p).catch(() => {});
    }
  }

  async function serve(peer) {
    const s = now;
    const { pc } = connection(s.config, peer);
    for (const track of s.media.getTracks()) pc.addTrack(track, s.media);
    await pc.setLocalDescription(await pc.createOffer());
    tell('sig', { peer, data: { sdp: pc.localDescription } });
    share();
  }

  // ---------- Ko'rish ----------

  function watch(id) {
    if (!window.RTCPeerConnection) throw new Error('Bu telefonda efir koʻrib boʻlmaydi. Telegramni yangilab koʻring.');
    const s = screen('view', (x) => el('div', { className: 'bar-top' }, x.who = el('div', { className: 'who' }), x.n, btn('icon', '🚫', 'Shikoyat', act(complain)), btn('icon', '✕', 'Yopish', leave)),
      (x) => el('div', { className: 'low' }, x.chat, x.quick = el('div', { className: 'quick' }), el('div', { className: 'tools' },
        x.form = el('form', { onsubmit: (e) => {
          e.preventDefault();
          const input = e.target.firstChild;
          if (input.value.trim()) tell('say', { text: input.value });
          input.value = '';
        } }, el('input', { className: 'field', maxLength: 120, placeholder: 'Yozish...', ariaLabel: 'Efirga yozish', autocomplete: 'off' })),
        btn('icon', '❤️', 'Yurak yuborish', () => {
          heart();
          tell('heart');
        }),
        x.like = btn('icon', '💘', 'Tanishmoqchiman', act(async () => {
          await onLike(s.person);
          s.like.disabled = true;
        })),
        btn('btn main', 'Keyingisi ›', 'Keyingi efir', () => skip()))));
    let y = null;
    s.box.addEventListener('pointerdown', (e) => (y = e.target.closest('button,input') ? null : [e.clientX, e.clientY]));
    s.box.addEventListener('pointerup', (e) => {
      if (y && (y[1] - e.clientY > 70 || Math.abs(y[0] - e.clientX) > 90)) skip();
      y = null;
    });
    s.box.classList.add('idle');
    s.note.replaceChildren(el('div', { className: 'spin' }));
    tell('next', { id });
  }
  function skip(id) {
    drop();
    now.person = null;
    now.video.srcObject = null;
    now.chat.replaceChildren();
    now.box.classList.add('idle');
    now.note.replaceChildren(el('div', { className: 'spin' }), 'Keyingi efir...');
    tell('next', { id });
  }

  function show(msg) {
    const s = now;
    drop();
    s.person = msg.person;
    s.like.disabled = false;
    s.box.classList.remove('idle');
    s.who.replaceChildren(el('div', { className: 'ava' }, picture(msg.person)), el('div', {}, el('b', {}, title(msg.person)), el('small', {}, msg.person.city)));
    s.quick.replaceChildren(...msg.phrases.map((text) => btn('chip', text, text, () => tell('say', { text }))));
    s.note.replaceChildren(el('div', { className: 'spin' }), 'Ulanmoqda...');
    const { pc } = connection(msg.config, '');
    pc.ontrack = (e) => {
      if (s.video.srcObject === e.streams[0]) return;
      s.video.srcObject = e.streams[0];
      s.video.muted = false;
      s.video.play().catch(() => {
        // Telefon ovozli videoni o'zi boshlamadi: ovozsiz boshlanadi.
        s.video.muted = true;
        s.video.play().catch(() => {});
        s.note.replaceChildren(btn('btn', '🔊 Ovozni yoqish', 'Ovozni yoqish', () => {
          s.video.muted = false;
          s.note.replaceChildren();
        }));
      });
    };
    const lost = () => {
      if (now !== s || s.pcs.get('')?.pc !== pc) return;
      toast('Bu efirga ulanib boʻlmadi, keyingisiga oʻtdik.');
      skip();
    };
    s.timer = setTimeout(() => pc.connectionState !== 'connected' && lost(), FAIL_MS);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected' && !s.video.muted) s.note.replaceChildren();
      if (pc.connectionState === 'failed') lost();
    };
  }

  function none(only) {
    drop();
    now.box.classList.add('idle');
    now.who.replaceChildren();
    now.note.replaceChildren(el('div', { className: 'big' }, '📡'), only ? 'Boshqa efir hozircha yoʻq.' : 'Hozir hech kim efirda emas.', el('small', {}, 'Kimdir efir boshlasa, sizni oʻzim ulayman.'),
      ...(only ? [btn('btn', '↩️ Oldingisiga qaytish', 'Oldingisiga qaytish', () => skip())] : []),
      btn('btn main', '🔴 Oʻzim efir qilaman', 'Oʻzim efir qilaman', act(async () => {
        shut();
        await host();
      })));
  }

  async function complain() {
    const { person, video } = now;
    if (!person || !(await ask(`${person.name} ustidan shikoyat qilasizmi? Ekrandagi kadr adminga boradi.`))) return;
    let shot = new Blob([], { type: 'image/jpeg' });
    if (video.videoWidth) {
      const c = Object.assign(document.createElement('canvas'), { width: video.videoWidth, height: video.videoHeight });
      c.getContext('2d').drawImage(video, 0, 0);
      shot = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.7));
    }
    await api('snap', shot, { 'X-Peer': person.id });
    toast('Shikoyat yuborildi. Bu odam sizga boshqa chiqmaydi.');
    if (now?.person === person) skip();
  }

  // ---------- Serverdan kelgan xabarlar ----------

  async function on(m) {
    if (m.a === 'over') {
      if (now?.role === 'host') leave();
      toast(`${m.text} 👁 ${m.total} tomoshabin, ❤️ ${m.hearts}`);
      return;
    }
    if (!now) return;
    const s = now;
    if (m.a === 'count') s.n.textContent = `👁 ${m.n}`;
    if (m.a === 'say') line(m);
    if (m.a === 'heart') heart();
    if (m.a === 'pay') onPay();
    if (m.a === 'hint') toast(m.text);
    if (m.a === 'error') {
      toast(m.text);
      leave();
    }
    if (s.role === 'host') {
      if (m.a === 'live') {
        s.live = true;
        s.config = m.config;
        s.badge.hidden = false;
        s.note.replaceChildren();
        s.lock = await navigator.wakeLock?.request('screen').catch(() => null);
      }
      if (m.a === 'viewer') await serve(m.peer);
      if (m.a === 'gone') {
        s.pcs.get(m.peer)?.pc.close();
        s.pcs.delete(m.peer);
        share();
      }
    } else {
      if (m.a === 'watch') show(m);
      if (m.a === 'none') none(m.only);
      if (m.a === 'end') skip();
    }
    if (m.a === 'sig') {
      const entry = s.pcs.get(m.peer || '');
      if (entry) await signal(entry, m.data);
    }
  }
  // Aloqa uzilib qaytdi: server eski efirni unutgan, qaytadan boshlanadi.
  function back() {
    if (!now) return;
    if (now.role === 'view') skip();
    else if (now.wanted) {
      drop();
      tell('start');
    }
  }
  document.addEventListener('visibilitychange', () => now?.live && tell('away', { on: document.hidden }));

  return { host, watch, on: (m) => on(m).catch((e) => console.error(e)), back, shut, open: () => Boolean(now) };
}
