// Natijani ulashish: rasm telefonda chiziladi, do'stga yoki Storyga yuboriladi.
const tg = window.Telegram?.WebApp;
const W = 1080;

async function call(name, body, headers = {}) {
  const res = await fetch(`../api/${name}`, { method: 'POST', body, headers: { 'X-Init-Data': tg?.initData || '', ...headers } }).catch(() => null);
  const data = await res?.json().catch(() => ({}));
  if (!res?.ok) throw new Error(data?.error || "Internet aloqasi yo'q.");
  return data;
}

// Matn sig'maguncha kichraytiriladi.
function fit(ctx, text, y, size, color, weight = 800) {
  do ctx.font = `${weight} ${size}px Nunito, system-ui, sans-serif`;
  while (ctx.measureText(text).width > W - 120 && (size -= 4) > 24);
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y);
}

export function drawCard({ icon, name, title, line, dare, bot }, H) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, '#6a3df0');
  bg.addColorStop(0.55, '#3a1d8f');
  bg.addColorStop(1, '#160a45');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H * 0.36);
  for (let i = 0; i < 18; i++) {
    ctx.rotate(Math.PI / 9);
    ctx.fillStyle = 'rgba(255, 255, 255, .055)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-H * 0.09, -H);
    ctx.lineTo(H * 0.09, -H);
    ctx.fill();
  }
  ctx.restore();
  const paint = ['#ffd54f', '#ff7a59', '#5ee6a8', '#6fc3ff', '#ff8ad0'];
  for (let i = 0; i < 46; i++) {
    const [a, b] = [(i * 0.618034) % 1, (i * 0.381966 + 0.13 * (i % 5)) % 1];
    ctx.save();
    ctx.translate(a * W, b * H);
    ctx.rotate(i);
    ctx.fillStyle = paint[i % 5];
    ctx.globalAlpha = Math.abs(a - 0.5) > 0.36 || b < 0.1 || b > 0.93 ? 0.95 : 0.12;
    ctx.fillRect(-9, -15, 18, 30);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const y = H * 0.27;
  ctx.font = `${H > 1200 ? 300 : 210}px Nunito, system-ui, sans-serif`;
  ctx.fillStyle = '#fff';
  ctx.fillText(icon, W / 2, y);
  const step = H > 1200 ? 1 : 0.8;
  const from = y + (H > 1200 ? 280 : 200);
  fit(ctx, title, from, 150 * step, '#ffd54f', 900);
  fit(ctx, name, from + 135 * step, 74 * step, '#fff');
  fit(ctx, line, from + 230 * step, 50 * step, '#d9ceff', 600);
  const box = from + 330 * step;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(110, box, W - 220, 130 * step, 65 * step);
  ctx.fill();
  fit(ctx, dare, box + 68 * step, 58 * step, '#3a1d8f');
  fit(ctx, `Telegramda: @${bot}`, H > 1200 ? H - 330 : H - 75, 46 * step + 4, '#fff', 700);
  return c;
}

const el = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const blob = (canvas) => new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.86));

// info: { kind, icon, name, title, line, dare }
export async function openShare(info) {
  if (document.querySelector('.share')) return;
  const box = el('dialog', 'share');
  box.ariaLabel = 'Natijani ulashish';
  const pic = el('div', 'share-pic', '⏳');
  const note = el('p', 'share-note');
  const friend = el('button', 'share-main', '👥 Doʻstga yuborish');
  const story = el('button', 'share-story', '📸 Storyga qoʻyish');
  const close = el('button', 'share-x', '✕');
  close.ariaLabel = 'Yopish';
  for (const b of [friend, story, close]) b.type = 'button';
  story.hidden = !(tg?.shareToStory && tg.isVersionAtLeast?.('7.8'));
  friend.disabled = story.disabled = true;
  close.onclick = () => box.close();
  box.onclose = () => box.remove();
  box.append(close, pic, friend, story, note);
  document.body.append(box);
  box.showModal();

  let link;
  try {
    ({ link } = await call('sharelink', JSON.stringify({ kind: info.kind })));
  } catch (e) {
    pic.textContent = '';
    note.textContent = e.message;
    return;
  }
  // Rasm shrift yuklangandan keyin chiziladi.
  await Promise.all([600, 900].map((w) => document.fonts?.load(`${w} 40px Nunito`, 'Oʻ'))).catch(() => {});
  const card = { ...info, bot: link.split('/')[3].split('?')[0] };
  pic.replaceChildren(drawCard(card, W));
  friend.disabled = story.disabled = false;

  const busy = (b, fn) => async () => {
    b.disabled = true;
    note.textContent = '';
    try {
      await fn();
    } catch (e) {
      note.textContent = e.message;
    }
    b.disabled = false;
  };
  const plain = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(`${info.icon} ${info.name}: ${info.title} ${info.dare}`)}`;
    if (tg?.initData && tg.openTelegramLink) tg.openTelegramLink(url);
    else open(url);
  };
  friend.onclick = busy(friend, async () => {
    // Rasmli xabar yangi Telegramda ishlaydi, bo'lmasa oddiy havola ketadi.
    if (!tg?.shareMessage || !tg.isVersionAtLeast?.('8.0')) return plain();
    const { prepared } = await call('card', await blob(drawCard(card, W)), { 'X-Kind': info.kind }).catch(() => ({}));
    if (!prepared) return plain();
    tg.shareMessage(prepared, (sent) => sent && (note.textContent = 'Yuborildi ✅'));
  });
  story.onclick = busy(story, async () => {
    const { photo } = await call('card', await blob(drawCard(card, 1920)), { 'X-Kind': info.kind, 'X-Story': '1' });
    const premium = tg.initDataUnsafe?.user?.is_premium;
    tg.shareToStory(photo, { text: `${info.dare} ${link}`.slice(0, 200), ...(premium && { widget_link: { url: link, name: 'Oʻynash' } }) });
  });
}
