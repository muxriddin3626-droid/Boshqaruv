// To'lov oynasi: karta raqami, nusxa olish va chekni shu yerning o'zidan yuborish.
// Tanishuv ilovasi ham, o'yin doskasi ham shu oynani ochadi.
const tg = window.Telegram?.WebApp;
const MAX = 5 * 1024 * 1024;

const CSS = `
.pay-shade { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; justify-content: flex-end; background: rgba(4, 4, 14, .8); }
.pay { width: 100%; max-width: 560px; max-height: 92%; overflow-y: auto; margin: 0 auto; padding: 20px 16px calc(20px + env(safe-area-inset-bottom)); border-radius: 24px 24px 0 0; background: #17172e; color: #f6f4ff; font: 16px/1.4 Nunito, system-ui, sans-serif; display: grid; gap: 12px; box-sizing: border-box; }
.pay h2, .pay p { margin: 0; }
.pay h2 { font-size: 21px; }
.pay .sum { font-size: 28px; font-weight: 700; }
.pay .dim { color: #a5a3c4; font-size: 14px; }
.pay .bank { padding: 16px; border-radius: 18px; background: linear-gradient(135deg, #7a2d8f, #c22f6d); color: #fff; display: grid; gap: 6px; }
.pay .num { font: 600 21px/1.3 ui-monospace, monospace; white-space: nowrap; user-select: all; }
.pay button { min-height: 48px; padding: 10px 16px; border-radius: 14px; border: 1px solid #3a3a60; background: #24244a; color: inherit; font: 600 16px/1.3 Nunito, system-ui, sans-serif; cursor: pointer; }
.pay .bank button { min-height: 44px; margin-top: 4px; background: rgba(255, 255, 255, .16); border-color: rgba(255, 255, 255, .3); }
.pay button.main { background: #ff3f86; border-color: #ff3f86; color: #fff; }
.pay button:disabled { opacity: .55; }
.pay .bad { color: #ff9b9b; }
.pay .big { font-size: 48px; line-height: 1; }
.pay input[type=number] { min-height: 48px; padding: 8px 14px; border: 1px solid rgba(255, 255, 255, .25); border-radius: 12px; background: rgba(255, 255, 255, .06); color: inherit; font: inherit; }
.pay .plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pay .plans button { display: grid; gap: 2px; padding: 12px 4px; text-align: center; font-size: 14px; }
.pay .plans b { font-size: 19px; }
.pay .plans [aria-pressed=true] { border-color: #ff3f86; box-shadow: inset 0 0 0 1px #ff3f86; background: #4a1f45; }
.pay img { max-height: 130px; max-width: 100%; border-radius: 12px; justify-self: center; }
`;

const tag = (name, text = '', cls = '') => Object.assign(document.createElement(name), { textContent: text, className: cls });

async function call(name, body, headers = {}) {
  let res;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 90000); // sekin internetda ham "Yuborilmoqda" qotib qolmasin
  try {
    res = await fetch(`../api/${name}`, { method: 'POST', headers: { 'X-Init-Data': tg?.initData || '', ...headers }, body, signal: stop.signal });
  } catch {
    throw new Error(stop.signal.aborted ? "Internet sekin, yuborib bo'lmadi. Qayta urinib ko'ring." : "Internet aloqasi yo'q.");
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Xatolik yuz berdi.');
  return data;
}

// Chek imkon qadar o'zgarmasdan ketadi - aks holda takroriy chekni aniqlab bo'lmaydi.
async function prepare(file) {
  if (/^(image\/(jpeg|png)|application\/pdf)$/.test(file.type) && file.size <= MAX) return file;
  if (file.type === 'application/pdf') throw new Error('PDF juda katta (5 MB gacha).');
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error("Bu faylni ochib bo'lmadi. Chekni rasm yoki PDF qilib tanlang.");
  });
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((done) => c.toBlob(done, 'image/jpeg', 0.9));
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
}

let opened = null;
export const closePay = () => {
  opened?.remove();
  opened = null;
};

// what: {} - obuna, { gift, id } - sovg'a, { top: true } - birinchi chiqish. Xato bo'lsa (yosh, suhbat yo'q) istisno tashlaydi.
export async function openPay(what = {}) {
  const info = await call('pay', JSON.stringify(what));
  closePay();
  if (!document.getElementById('pay-css')) document.head.append(Object.assign(tag('style', CSS), { id: 'pay-css' }));
  const shade = tag('div', '', 'pay-shade');
  const box = tag('div', '', 'pay');
  box.setAttribute('role', 'dialog');
  shade.append(box);
  opened = shade;
  const close = tag('button', 'Yopish');
  close.type = 'button';
  close.onclick = closePay;

  const waiting = () => box.replaceChildren(tag('div', '⏳', 'big'), tag('h2', 'Chekingiz tekshirilmoqda'),
    tag('p', "Admin pul tushganini ko'rib ruxsat beradi, shu yerda va botda xabar chiqadi.", 'dim'), close);

  const done = () => box.replaceChildren(tag('div', '✅', 'big'), tag('h2', what.gift ? "Sovg'a yetkazildi!" : what.top ? 'Anketangiz birinchi chiqadi!' : 'Obuna ochildi!'),
    tag('p', "Admin to'lovni keyin tekshiradi. Pul tushmagan bo'lsa, bekor qilinadi.", 'dim'), close);

  // Yosh kiritilmagan: shu oynaning o'zida bir marta so'raladi.
  const askAge = () => {
    const years = Object.assign(tag('input'), { type: 'number', inputMode: 'numeric', min: 7, max: 99, placeholder: 'Masalan: 21', ariaLabel: 'Yoshingiz' });
    const next = tag('button', 'Davom etish', 'main');
    next.type = 'button';
    const note = tag('p', '', 'bad');
    note.setAttribute('role', 'alert');
    next.onclick = async () => {
      next.disabled = true;
      try {
        const { ok } = await call('age', JSON.stringify({ age: Number(years.value) }));
        if (ok) return await openPay(what);
        box.replaceChildren(tag('div', '🙂', 'big'), tag('h2', 'Obuna siz uchun hali ochilmagan'), tag('p', "Bepul stiker va iboralar har yangi o'yinda qaytadan beriladi.", 'dim'), close);
      } catch (e) {
        note.textContent = e.message;
        next.disabled = false;
      }
      return null;
    };
    box.replaceChildren(tag('h2', 'Yoshingiz nechada?'), tag('p', "Bir marta so'raladi.", 'dim'), years, note, next, close);
  };

  if (info.needAge) askAge();
  else if (info.pending) waiting();
  else {
    const several = info.cards.length > 1;
    const banks = info.cards.map((c) => {
      const bank = tag('div', '', 'bank');
      const copyB = tag('button', '📋 Karta raqamidan nusxa olish');
      copyB.type = 'button';
      copyB.onclick = async () => {
        await copy(c.number);
        copyB.textContent = '✅ Nusxa olindi';
      };
      bank.append(tag('b', c.brand), tag('span', c.number.replace(/(\d{4})(?=\d)/g, '$1 '), 'num'), tag('span', c.owner), copyB);
      return bank;
    });
    const file = Object.assign(tag('input'), { type: 'file', accept: 'image/*,application/pdf', hidden: true });
    const pick = tag('button', '📸 Chekni tanlash', 'main');
    pick.type = 'button';
    pick.onclick = () => file.click();
    const note = tag('p', '', 'bad');
    note.setAttribute('role', 'alert');
    const preview = tag('div');
    preview.style.display = 'grid';
    const sendB = tag('button', '✅ Chekni yuborish', 'main');
    sendB.type = 'button';
    sendB.hidden = true;
    file.onchange = () => {
      const f = file.files[0];
      if (!f) return;
      note.textContent = '';
      preview.replaceChildren(f.type.startsWith('image/') ? Object.assign(tag('img'), { src: URL.createObjectURL(f), alt: 'Tanlangan chek' }) : tag('p', `📄 ${f.name}`));
      pick.textContent = '🔄 Boshqasini tanlash';
      pick.className = '';
      sendB.hidden = false;
      // "Yuborish" tugmasi ekrandan pastda qolib ketmasin.
      const down = () => sendB.scrollIntoView({ block: 'center' });
      const img = preview.querySelector('img');
      if (img) img.onload = down;
      down();
    };
    sendB.onclick = async () => {
      const lock = (on) => [sendB, pick, ...plans.children].forEach((b) => (b.disabled = on));
      lock(true);
      sendB.textContent = 'Yuborilmoqda...';
      note.textContent = '';
      try {
        const res = await call('receipt', await prepare(file.files[0]), what.gift ? { 'X-Gift': what.gift, 'X-Peer': what.id } : what.top ? { 'X-Top': '1' } : { 'X-Days': days });
        if (res.opened) done();
        else waiting();
      } catch (e) {
        note.textContent = e.message;
        sendB.textContent = '✅ Chekni yuborish';
        lock(false);
      }
    };
    // Obuna muddati: tanlangani bo'yicha summa va kun o'zgaradi.
    let days = null;
    const step = tag('p');
    const say = (price) => step.replaceChildren(several ? '1. Shu kartalardan biriga ' : '1. Shu kartaga ', tag('b', price), " o'tkazing:");
    const plans = tag('div', '', 'plans');
    const choose = (p) => {
      days = p.days;
      say(p.price);
      [...plans.children].forEach((b) => b.setAttribute('aria-pressed', b.value === String(days)));
    };
    for (const p of info.plans || []) {
      const b = Object.assign(tag('button'), { type: 'button', value: p.days, onclick: () => choose(p) });
      b.append(tag('b', `${p.days} kun`), tag('span', p.price));
      plans.append(b);
    }
    if (info.plans) choose(info.plans[0]);
    else say(info.price);
    box.replaceChildren(tag('h2', info.title), info.plans ? plans : tag('div', info.price, 'sum'), tag('p', info.note, 'dim'), step, ...banks, tag('p', '2. Chek skrinshotini yuboring, darrov ochiladi:'), file, preview, pick, sendB, note, close);
  }
  document.body.append(shade);
}
